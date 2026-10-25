import { createHash, randomUUID } from 'crypto';
import { Readable } from 'stream';
import { File, Storage } from '@google-cloud/storage';
import { MAX_ZIP_BYTES, UPLOAD_RETENTION_MS, UploadValidationError } from './skillArchive';

import {
  canAccessObject,
  getObjectAclPolicy,
  ObjectAclPolicy,
  ObjectOwnershipError,
  ObjectPermission,
  setObjectAclPolicy,
} from './objectAcl';

// Replit object-storage credential sidecar; this is not a project service listener.
const REPLIT_SIDECAR_ENDPOINT = 'http://127.0.0.1:1106';

function getOwnerScope(userId: string): string {
  return createHash('sha256').update(userId).digest('hex');
}

export const objectStorageClient = new Storage({
  credentials: {
    audience: 'replit',
    subject_token_type: 'access_token',
    token_url: `${REPLIT_SIDECAR_ENDPOINT}/token`,
    type: 'external_account',
    credential_source: {
      url: `${REPLIT_SIDECAR_ENDPOINT}/credential`,
      format: {
        type: 'json',
        subject_token_field_name: 'access_token',
      },
    },
    universe_domain: 'googleapis.com',
  },
  projectId: '',
});

export class ObjectNotFoundError extends Error {
  constructor() {
    super('Object not found');
    this.name = 'ObjectNotFoundError';
    Object.setPrototypeOf(this, ObjectNotFoundError.prototype);
  }
}

export class SharedObjectAccessError extends Error {
  constructor() {
    super('Shared object is unavailable');
    this.name = 'SharedObjectAccessError';
    Object.setPrototypeOf(this, SharedObjectAccessError.prototype);
  }
}

export class ObjectStorageService {
  constructor(
    private readonly storageClient: Storage = objectStorageClient,
  ) {}

  private entity(path: string): File {
    const { bucketName, objectName } = parseObjectPath(
      `${this.getPrivateObjectDir().replace(/\/+$/, '')}/${path.replace(/^\/objects\//, '')}`,
    );
    return this.storageClient.bucket(bucketName).file(objectName);
  }

  private assertUploadOwner(path: string, owner: string): void {
    if (!new RegExp(`^/objects/uploads/${getOwnerScope(owner)}/[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$`).test(path)) {
      throw new ObjectOwnershipError();
    }
  }

  /** Durable, owner-bound grant. No cloud write authority is sent to callers. */
  async createSkillUpload(owner: string, size: number): Promise<{ uploadURL: string; objectPath: string }> {
    const objectPath = `/objects/uploads/${getOwnerScope(owner)}/${randomUUID()}`;
    await this.entity(`${objectPath}.session`).save(Buffer.alloc(0), {
      resumable: false, timeout: 30_000, preconditionOpts: { ifGenerationMatch: 0 },
      metadata: { metadata: { owner, size: String(size), expires: String(Date.now() + 900_000) } },
    });
    return { objectPath, uploadURL: `/api/storage/uploads/${objectPath.slice('/objects/uploads/'.length)}` };
  }

  async checkSkillUpload(path: string, owner: string): Promise<number> {
    this.assertUploadOwner(path, owner);
    const [session] = await this.entity(`${path}.session`).getMetadata().catch(error => {
      if ((error as { code?: number }).code === 404) throw new UploadValidationError('Upload session not found. Request a new upload URL.');
      throw error;
    });
    const meta = session.metadata;
    if (meta?.owner !== owner) throw new ObjectOwnershipError();
    if (!Number.isFinite(Number(meta.expires)) || Number(meta.expires) <= Date.now()) {
      throw new UploadValidationError('Upload expired. Request a new upload URL.');
    }
    return Number(meta.size);
  }

  async acceptSkillUpload(path: string, owner: string, bytes: Buffer): Promise<void> {
    const size = await this.checkSkillUpload(path, owner);
    if (bytes.length > MAX_ZIP_BYTES || bytes.length !== size) {
      throw new UploadValidationError('ZIP byte count differs from the declared size or exceeds 20 MB.');
    }
    const digest = createHash('sha256').update(bytes).digest('hex');
    const file = this.entity(path);
    try {
      await file.save(bytes, {
        resumable: false, timeout: 30_000, preconditionOpts: { ifGenerationMatch: 0 },
        metadata: { contentType: 'application/zip', metadata: { owner, digest, state: 'staged' } },
      });
    } catch (error) {
      if ((error as { code?: number }).code !== 412) throw error;
      const [existing] = await file.getMetadata();
      if (existing.metadata?.owner !== owner || existing.metadata?.digest !== digest) {
        throw new UploadValidationError('This upload already contains different bytes. Request a new upload URL.');
      }
    }
  }

  /** Read a fixed generation, never a metadata/read race against latest bytes.
   * Legacy live PUT grants may still target staging; they cannot target approved.
   */
  async readSkillUpload(path: string, owner: string): Promise<Buffer> {
    this.assertUploadOwner(path, owner);
    const file = await this.getObjectEntityFile(path);
    const [metadata] = await file.getMetadata();
    const policy = await getObjectAclPolicy(file);
    if ((policy && policy.owner !== owner) || (metadata.metadata?.owner && metadata.metadata.owner !== owner)) {
      throw new ObjectOwnershipError();
    }
    const age = Date.now() - new Date(metadata.timeCreated ?? '').getTime();
    if (!Number.isFinite(age) || age >= UPLOAD_RETENTION_MS) {
      throw new UploadValidationError('Upload expired. Upload the ZIP again.');
    }
    if (!metadata.generation) throw new Error('Storage did not return a generation');
    if (Number(metadata.size) > MAX_ZIP_BYTES) throw new UploadValidationError('Upload a ZIP file no larger than 20 MB.');
    const fixed = file.bucket.file(file.name, { generation: metadata.generation });
    const source = fixed.createReadStream();
    const timer = setTimeout(() => source.destroy(new Error('Storage read timed out')), 30_000);
    const chunks: Buffer[] = [];
    let size = 0;
    try {
      for await (const chunk of source) {
        const buffer = Buffer.from(chunk);
        size += buffer.length;
        if (size > MAX_ZIP_BYTES) throw new UploadValidationError('Upload a ZIP file no larger than 20 MB.');
        chunks.push(buffer);
      }
      if (size !== Number(metadata.size)) throw new Error('Storage byte count mismatch');
      return Buffer.concat(chunks, size);
    } finally {
      clearTimeout(timer);
      source.destroy();
    }
  }

  async freezeSkillUpload(path: string, owner: string, bytes: Buffer): Promise<string> {
    this.assertUploadOwner(path, owner);
    const approved = path.replace('/uploads/', '/approved/');
    const digest = createHash('sha256').update(bytes).digest('hex');
    const file = this.entity(approved);
    try {
      await file.save(bytes, {
        resumable: false, timeout: 30_000, preconditionOpts: { ifGenerationMatch: 0 },
        metadata: {
          contentType: 'application/zip',
          metadata: {
            digest, state: 'verified',
            'custom:aclPolicy': JSON.stringify({ owner, visibility: 'private' }),
          },
        },
      });
    } catch (error) {
      if ((error as { code?: number }).code !== 412) throw error;
      const [existing] = await file.getMetadata();
      const policy = await getObjectAclPolicy(file);
      if (existing.metadata?.digest !== digest || policy?.owner !== owner ||
          existing.metadata?.state !== 'verified') {
        throw new UploadValidationError('The upload changed after finalization. Upload it again.');
      }
      if (Date.now() - new Date(existing.timeCreated ?? '').getTime() >= UPLOAD_RETENTION_MS) {
        throw new UploadValidationError('Finalization expired. Upload the ZIP again.');
      }
    }
    return approved;
  }

  getPublicObjectSearchPaths(): Array<string> {
    const pathsStr = process.env.PUBLIC_OBJECT_SEARCH_PATHS || '';
    const paths = Array.from(
      new Set(
        pathsStr
          .split(',')
          .map((path) => path.trim())
          .filter((path) => path.length > 0),
      ),
    );
    if (paths.length === 0) {
      throw new Error(
        "PUBLIC_OBJECT_SEARCH_PATHS not set. Create a bucket in 'Object Storage' " +
          'tool and set PUBLIC_OBJECT_SEARCH_PATHS env var (comma-separated paths).',
      );
    }
    return paths;
  }

  getPrivateObjectDir(): string {
    const dir = process.env.PRIVATE_OBJECT_DIR || '';
    if (!dir) {
      throw new Error(
        "PRIVATE_OBJECT_DIR not set. Create a bucket in 'Object Storage' " +
          'tool and set PRIVATE_OBJECT_DIR env var.',
      );
    }
    return dir;
  }

  async searchPublicObject(filePath: string): Promise<File | null> {
    for (const searchPath of this.getPublicObjectSearchPaths()) {
      const fullPath = `${searchPath}/${filePath}`;

      const { bucketName, objectName } = parseObjectPath(fullPath);
      const bucket = this.storageClient.bucket(bucketName);
      const file = bucket.file(objectName);

      const [exists] = await file.exists();
      if (exists) {
        return file;
      }
    }

    return null;
  }

  async downloadObject(
    file: File,
    cacheTtlSec: number = 3600,
  ): Promise<Response> {
    const [metadata] = await file.getMetadata();
    const aclPolicy = await getObjectAclPolicy(file);
    const isPublic = aclPolicy?.visibility === 'public';

    const nodeStream = file.createReadStream();
    const webStream = Readable.toWeb(nodeStream) as ReadableStream;

    const headers: Record<string, string> = {
      'Content-Type':
        (metadata.contentType as string) || 'application/octet-stream',
      'Cache-Control': `${isPublic ? 'public' : 'private'}, max-age=${cacheTtlSec}`,
    };
    if (metadata.size) {
      headers['Content-Length'] = String(metadata.size);
    }

    return new Response(webStream, { headers });
  }

  async downloadPrivateObjectEntity(
    objectPath: string,
    expectedOwnerId: string,
  ): Promise<Response> {
    const objectFile = await this.getObjectEntityFile(objectPath);
    const policy = await getObjectAclPolicy(objectFile);
    if (
      !policy ||
      policy.owner !== expectedOwnerId ||
      policy.visibility !== 'private'
    ) {
      throw new SharedObjectAccessError();
    }

    const response = await this.downloadObject(objectFile, 0);
    const headers = new Headers(response.headers);
    headers.set('Cache-Control', 'private, no-store');
    headers.set('Content-Type', 'application/zip');
    return new Response(response.body, {
      status: response.status,
      headers,
    });
  }

  async getObjectEntityFile(objectPath: string): Promise<File> {
    if (!objectPath.startsWith('/objects/')) {
      throw new ObjectNotFoundError();
    }

    const parts = objectPath.slice(1).split('/');
    if (parts.length < 2) {
      throw new ObjectNotFoundError();
    }

    const entityId = parts.slice(1).join('/');
    let entityDir = this.getPrivateObjectDir();
    if (!entityDir.endsWith('/')) {
      entityDir = `${entityDir}/`;
    }
    const objectEntityPath = `${entityDir}${entityId}`;
    const { bucketName, objectName } = parseObjectPath(objectEntityPath);
    const bucket = this.storageClient.bucket(bucketName);
    const objectFile = bucket.file(objectName);
    const [exists] = await objectFile.exists();
    if (!exists) {
      throw new ObjectNotFoundError();
    }
    return objectFile;
  }

  async listSkillUploadObjects(): Promise<
    Array<{ objectPath: string; createdAt: Date }>
  > {
    const privateObjectDir = this.getPrivateObjectDir().replace(/\/+$/, '');
    const { bucketName, objectName: rootPrefix } = parseObjectPath(`${privateObjectDir}/`);
    const bucket = this.storageClient.bucket(bucketName);
    const listings = await Promise.all(['uploads/', 'approved/'].map(
      prefix => bucket.getFiles({ prefix: `${rootPrefix}${prefix}` }),
    ));
    const files = listings.flatMap(([files]) => files);

    return (
      await Promise.all(
        files.map(async (file) => {
          const relativePath = file.name.slice(rootPrefix.length);
          if (
            !/^(?:uploads|approved)\/[a-f0-9]{64}\/[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}(?:\.session)?$/i.test(
              relativePath,
            )
          ) {
            return null;
          }

          let timeCreated = file.metadata?.timeCreated;
          if (!timeCreated) {
            const [metadata] = await file.getMetadata();
            timeCreated = metadata.timeCreated;
          }
          if (typeof timeCreated !== 'string') {
            return null;
          }

          const createdAt = new Date(timeCreated);
          if (!Number.isFinite(createdAt.getTime())) {
            return null;
          }

          return {
            objectPath: `/objects/${relativePath}`,
            createdAt,
          };
        }),
      )
    ).filter(
      (upload): upload is { objectPath: string; createdAt: Date } =>
        upload !== null,
    );
  }

  async deleteSkillUploadObject(objectPath: string): Promise<void> {
    const match = objectPath.match(
      /^\/objects\/((?:uploads|approved)\/[a-f0-9]{64}\/[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}(?:\.session)?)$/i,
    );
    if (!match) {
      throw new Error('Refusing to delete an object outside skill uploads');
    }

    const privateObjectDir = this.getPrivateObjectDir().replace(/\/+$/, '');
    const { bucketName, objectName } = parseObjectPath(
      `${privateObjectDir}/${match[1]}`,
    );
    await this.storageClient
      .bucket(bucketName)
      .file(objectName)
      .delete({ ignoreNotFound: true });
  }

  normalizeObjectEntityPath(rawPath: string): string {
    if (!rawPath.startsWith('https://storage.googleapis.com/')) {
      return rawPath;
    }

    const url = new URL(rawPath);
    const rawObjectPath = url.pathname;

    let objectEntityDir = this.getPrivateObjectDir();
    if (!objectEntityDir.endsWith('/')) {
      objectEntityDir = `${objectEntityDir}/`;
    }

    if (!rawObjectPath.startsWith(objectEntityDir)) {
      return rawObjectPath;
    }

    const entityId = rawObjectPath.slice(objectEntityDir.length);
    return `/objects/${entityId}`;
  }

  async trySetObjectEntityAclPolicy(
    rawPath: string,
    aclPolicy: ObjectAclPolicy,
  ): Promise<string> {
    const normalizedPath = this.normalizeObjectEntityPath(rawPath);
    if (!normalizedPath.startsWith('/')) {
      return normalizedPath;
    }

    const objectFile = await this.getObjectEntityFile(normalizedPath);
    const currentPolicy = await getObjectAclPolicy(objectFile);
    if (currentPolicy && currentPolicy.owner !== aclPolicy.owner) {
      throw new ObjectOwnershipError();
    }
    if (
      !currentPolicy &&
      !new RegExp(
        `^/objects/uploads/${getOwnerScope(aclPolicy.owner)}/[a-f0-9-]{36}$`,
        'i',
      ).test(normalizedPath)
    ) {
      throw new ObjectOwnershipError();
    }

    await setObjectAclPolicy(objectFile, aclPolicy);
    return normalizedPath;
  }

  async canAccessObjectEntity({
    userId,
    objectFile,
    requestedPermission,
  }: {
    userId?: string;
    objectFile: File;
    requestedPermission?: ObjectPermission;
  }): Promise<boolean> {
    return canAccessObject({
      userId,
      objectFile,
      requestedPermission: requestedPermission ?? ObjectPermission.READ,
    });
  }
}

function parseObjectPath(path: string): {
  bucketName: string;
  objectName: string;
} {
  if (!path.startsWith('/')) {
    path = `/${path}`;
  }
  const pathParts = path.split('/');
  if (pathParts.length < 3) {
    throw new Error('Invalid path: must contain at least a bucket name');
  }

  const bucketName = pathParts[1];
  const objectName = pathParts.slice(2).join('/');

  return {
    bucketName,
    objectName,
  };
}

