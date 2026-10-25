import { once } from 'node:events';
import { Readable } from 'node:stream';
import { finished, pipeline } from 'node:stream/promises';
import {
  RequestUploadUrlBody,
  RequestUploadUrlResponse,
} from '@workspace/api-zod';
import { Router, type IRouter, type Request, type Response } from 'express';

import { ObjectPermission } from '../lib/objectAcl';
import {
  ObjectNotFoundError,
  ObjectStorageService,
} from '../lib/objectStorage';

const MAX_ZIP_BYTES = 20 * 1024 * 1024;

/**
 * Read once before committing headers: pipeline destroys its destination on an
 * error, which would prevent a safe JSON response for an initial read failure.
 * After the first write, pipeline owns backpressure, errors and completion.
 */
async function sendObjectResponse(res: Response, response: globalThis.Response): Promise<void> {
  const source = response.body
    ? Readable.fromWeb(response.body as ReadableStream<Uint8Array>)
    : undefined;
  const abort = new AbortController();
  const forwardedHeaders: string[] = [];
  const cancel = () => {
    abort.abort();
    source?.destroy();
  };
  const sourceFailed = () => abort.abort();
  source?.once('error', sourceFailed);
  res.once('close', cancel);
  res.on('error', cancel);
  try {
    if (res.destroyed) return;
    const iterator = source?.[Symbol.asyncIterator]();
    const first = iterator ? await iterator.next() : undefined;
    if (res.destroyed) return;

    res.status(response.status);
    response.headers.forEach((value, key) => {
      res.setHeader(key, value);
      forwardedHeaders.push(key);
    });
    if (iterator && first && !first.done) {
      if (!res.write(first.value)) {
        await once(res, 'drain', { signal: abort.signal });
      }
      await pipeline(Readable.from(iterator), res, { signal: abort.signal });
    } else {
      const completion = finished(res, { cleanup: true });
      res.end();
      await completion;
    }
  } catch (error) {
    if (!res.headersSent) {
      for (const key of forwardedHeaders) res.removeHeader(key);
    }
    throw error;
  } finally {
    res.off('close', cancel);
    res.off('error', cancel);
    source?.off('error', sourceFailed);
    source?.destroy();
  }
}

function hasAuthenticatedSession(
  req: Request,
): req is Request & {
  isAuthenticated: () => boolean;
  user: Express.User;
} {
  if (
    !('isAuthenticated' in req) ||
    typeof req.isAuthenticated !== 'function'
  ) {
    return false;
  }

  return req.isAuthenticated();
}

/**
 * POST /storage/uploads/request-url
 *
 * Request a presigned URL for file upload.
 * The client sends JSON metadata (name, size, contentType) — NOT the file.
 * Then uploads the file directly to the returned presigned URL.
 * Requires auth middleware so public callers cannot mint write-capable URLs.
 */
export function createStorageRouter(
  objectStorageService: ObjectStorageService = new ObjectStorageService(),
): IRouter {
  const router: IRouter = Router();

  router.post(
    '/storage/uploads/request-url',
    async (req: Request, res: Response) => {
    if (!hasAuthenticatedSession(req)) {
      res.status(401).json({ error: 'Unauthorized' });

      return;
    }

    const parsed = RequestUploadUrlBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Missing or invalid required fields' });
      return;
    }

    try {
      const { name, size, contentType } = parsed.data;
      if (
        size > MAX_ZIP_BYTES ||
        !name.toLowerCase().endsWith('.zip') ||
        contentType !== 'application/zip'
      ) {
        res.status(400).json({
          error: 'Upload a ZIP file no larger than 20 MB.',
        });
        return;
      }

      const uploadURL = await objectStorageService.getObjectEntityUploadURL(
        req.user.id,
      );
      const objectPath =
        objectStorageService.normalizeObjectEntityPath(uploadURL);

      res.json(
        RequestUploadUrlResponse.parse({
          uploadURL,
          objectPath,
          metadata: { name, size, contentType },
        }),
      );
    } catch (error) {
      req.log.error({ err: error }, 'Error generating upload URL');
      res.status(500).json({ error: 'Failed to generate upload URL' });
    }
    },
  );

/**
 * GET /storage/public-objects/*
 *
 * Serve public assets from PUBLIC_OBJECT_SEARCH_PATHS.
 * These are unconditionally public — no authentication or ACL checks.
 * IMPORTANT: Always provide this endpoint when object storage is set up.
 */
  router.get(
    '/storage/public-objects/*filePath',
    async (req: Request, res: Response) => {
    try {
      const raw = req.params.filePath;
      const filePath = Array.isArray(raw) ? raw.join('/') : raw;
      const file = await objectStorageService.searchPublicObject(filePath);
      if (!file) {
        res.status(404).json({ error: 'File not found' });
        return;
      }

      const response = await objectStorageService.downloadObject(file);
      await sendObjectResponse(res, response);
    } catch (error) {
      // Provider errors can contain signed URLs or private object names.
      req.log.error({ failure: 'object_download' }, 'Error serving public object');
      if (res.destroyed || res.writableEnded) return;
      if (res.headersSent) {
        res.destroy();
        return;
      }
      res.status(500).json({ error: 'Failed to serve public object' });
    }
    },
  );

/**
 * GET /storage/objects/*
 *
 * Serve object entities from PRIVATE_OBJECT_DIR.
 * These are served from a separate path from /public-objects and can optionally
 * be protected with authentication or ACL checks based on the use case.
 */
  router.get('/storage/objects/*path', async (req: Request, res: Response) => {
  if (!hasAuthenticatedSession(req)) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }
  try {
    const raw = req.params.path;
    const wildcardPath = Array.isArray(raw) ? raw.join('/') : raw;
    const objectPath = `/objects/${wildcardPath}`;
    const objectFile =
      await objectStorageService.getObjectEntityFile(objectPath);
    const canAccess = await objectStorageService.canAccessObjectEntity({
      userId: req.user.id,
      objectFile,
      requestedPermission: ObjectPermission.READ,
    });
    if (!canAccess) {
      res.status(403).json({ error: 'Forbidden' });
      return;
    }

    const response = await objectStorageService.downloadObject(objectFile);
    await sendObjectResponse(res, response);
  } catch (error) {
    if (error instanceof ObjectNotFoundError) {
      req.log.warn({ failure: 'object_not_found' }, 'Object not found');
    } else {
      req.log.error({ failure: 'object_download' }, 'Error serving object');
    }
    if (res.destroyed || res.writableEnded) return;
    if (res.headersSent) {
      res.destroy();
      return;
    }
    if (error instanceof ObjectNotFoundError) {
      res.status(404).json({ error: 'Object not found' });
      return;
    }
    res.status(500).json({ error: 'Failed to serve object' });
  }
  });

  return router;
}

export default createStorageRouter();
