import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';

const mockApi = vi.hoisted(() => ({
  skills: [] as Array<any>,
  createConversation: vi.fn(),
  updateDetails: vi.fn(),
  updatePublication: vi.fn(),
  createVersion: vi.fn(),
  createSkill: vi.fn(),
  requestUpload: vi.fn(),
  deleteSkill: vi.fn(),
}));
const recovery = vi.hoisted(() => ({
  records: new Map<string, any>(),
  grantNumber: 0,
}));

vi.mock('@/lib/skillZip', () => ({
  readZipTextFiles: vi.fn().mockResolvedValue([{ path: 'SKILL.md', content: '# Skill' }]),
}));

vi.mock('@/lib/skillUploadRecovery', async importOriginal => {
  const actual = await importOriginal<typeof import('@/lib/skillUploadRecovery')>();
  return {
    ...actual,
    savePendingSkillUpload: vi.fn(async (record: any) => { recovery.records.set(record.key, record); }),
    replacePendingSkillUpload: vi.fn(async (record: any, previousObjectPath: string) => {
      recovery.records.delete(`test-user\u001f${previousObjectPath}`);
      recovery.records.set(record.key, record);
    }),
    listPendingSkillUploads: vi.fn(async (userId: string) =>
      [...recovery.records.values()].filter(record => record.userId === userId && record.expiresAt > Date.now())),
    removePendingSkillUpload: vi.fn(async (userId: string, objectPath: string) => {
      recovery.records.delete(`${userId}\u001f${objectPath}`);
    }),
  };
});

vi.mock('@workspace/replit-auth-web', () => ({
  useAuth: () => ({
    isLoading: false,
    isAuthenticated: true,
    user: { id: 'test-user', firstName: 'Test', email: 'test@example.test' },
    login: vi.fn(),
    logout: vi.fn(),
  }),
}));

vi.mock('@workspace/api-client-react', async importOriginal => {
  const actual = await importOriginal<typeof import('@workspace/api-client-react')>();
  const mutation = () => ({ mutateAsync: vi.fn().mockResolvedValue({}), isPending: false });
  const query = (data: unknown) => ({ data, isLoading: false, isError: false, refetch: vi.fn() });
  return {
    ...actual,
    useListSkills: () => query({ skills: mockApi.skills }),
    useListSkillVersions: (skillId: string) => query({
      versions: mockApi.skills.find(skill => skill.id === skillId)?.versions ?? [],
    }),
    useListSkillVersionShares: () => query({ shares: [] }),
    useCreateSkill: () => ({ mutateAsync: mockApi.createSkill, isPending: false }),
    useCreateSkillVersion: () => ({ mutateAsync: mockApi.createVersion, isPending: false }),
    useRequestUploadUrl: () => ({ mutateAsync: mockApi.requestUpload, isPending: false }),
    useUpdateSkillDetails: () => ({ mutateAsync: mockApi.updateDetails, isPending: false }),
    useDeleteSkill: () => ({ mutateAsync: mockApi.deleteSkill, isPending: false }),
    useUpdateSkillPublication: () => ({ mutateAsync: mockApi.updatePublication, isPending: false }),
    useCreateOrRegenerateSkillVersionShare: mutation,
    useRevokeSkillVersionShare: mutation,
    useGetWorkbenchSummary: () => query({ skillCount: mockApi.skills.length, versionCount: 0 }),
    useCreateConversation: () => ({ mutateAsync: mockApi.createConversation, isPending: false }),
    useContinueConversation: mutation,
    useBranchConversation: mutation,
    useDeleteConversation: mutation,
    useDuplicateConversation: mutation,
    useGetConversation: () => query(undefined),
    useListConversations: () => query({ conversations: [] }),
    useRenameConversation: mutation,
    useResetConversationContext: mutation,
    useListPublicSkills: () => query({ skills: [], total: 0 }),
    useGetSharedSkillVersion: () => query(undefined),
  };
});

import App from '../App';
import { readZipTextFiles } from '@/lib/skillZip';
import { ApiError } from '../../../../lib/api-client-react/src/custom-fetch';
import {
  makePendingSkillUploadRecord,
  partitionPendingSkillUploads,
} from '@/lib/skillUploadRecovery';

function nextGrant() {
  const id = `${(++recovery.grantNumber).toString(16).padStart(8, '0')}-1111-4111-8111-000000000001`;
  const scope = 'a'.repeat(64);
  return {
    uploadURL: `/api/storage/uploads/${scope}/${id}`,
    objectPath: `/objects/uploads/${scope}/${id}`,
  };
}

function makeVersion(id: string, versionLabel: string, uploadedAt: string) {
  return {
    id,
    versionLabel,
    fileName: `${id}.zip`,
    fileCount: 1,
    filePaths: ['README.md'],
    uploadedAt,
  };
}

function makeSkill({
  id,
  name,
  description,
  isPublic,
  createdAt,
}: {
  id: string;
  name: string;
  description: string;
  isPublic: boolean;
  createdAt: string;
}) {
  const older = makeVersion(`${id}-v1`, '1.0.0', '2026-01-01T00:00:00.000Z');
  const current = makeVersion(`${id}-v2`, '2.0.0', '2026-04-01T00:00:00.000Z');
  return {
    id,
    name,
    description,
    isPublic,
    category: null,
    language: null,
    framework: null,
    useCase: null,
    tags: [],
    creatorLabel: null,
    publishedAt: isPublic ? createdAt : null,
    currentVersionId: current.id,
    versions: [older, current],
    createdAt,
  };
}

function renderSkillsPage() {
  window.history.replaceState({}, '', '/skills');
  return render(<App/>);
}

describe('Skills library user flows', () => {
  beforeEach(() => {
    recovery.records.clear();
    recovery.grantNumber = 0;
    mockApi.skills = [
      makeSkill({
        id: 'zebra',
        name: 'Zebra Runner',
        description: 'Build orchestration pipelines',
        isPublic: true,
        createdAt: '2026-01-01T00:00:00.000Z',
      }),
      makeSkill({
        id: 'alpha',
        name: 'Alpha Helper',
        description: 'Database migration guidance',
        isPublic: false,
        createdAt: '2026-02-01T00:00:00.000Z',
      }),
      makeSkill({
        id: 'beta',
        name: 'Beta Helper',
        description: 'More orchestration advice',
        isPublic: true,
        createdAt: '2026-03-01T00:00:00.000Z',
      }),
    ];
    mockApi.createConversation.mockReset().mockResolvedValue({});
    mockApi.updateDetails.mockReset().mockResolvedValue({});
    mockApi.deleteSkill.mockReset().mockImplementation(async ({ skillId }) => {
      mockApi.skills = mockApi.skills.filter(skill => skill.id !== skillId);
    });
    mockApi.updatePublication.mockReset().mockResolvedValue({});
    mockApi.createVersion.mockReset().mockResolvedValue({});
    mockApi.createSkill.mockReset().mockResolvedValue({});
    vi.mocked(readZipTextFiles).mockReset().mockResolvedValue([{ path: 'SKILL.md', content: '# Skill' }]);
    mockApi.requestUpload.mockReset().mockImplementation(async () => nextGrant());
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true }));
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    cleanup();
    window.history.replaceState({}, '', '/');
  });

  it('searches by name and description, filters publication, sorts, switches layout, and resets empty results', () => {
    renderSkillsPage();
    expect(screen.getByTestId('skills-result-count').textContent).toContain('Showing 3 of 3 skills');

    const search = screen.getByTestId('input-search-skills');
    fireEvent.change(search, { target: { value: 'migration' } });
    expect(screen.getByTestId('card-skill-alpha')).toBeTruthy();
    expect(screen.queryByTestId('card-skill-zebra')).toBeNull();

    fireEvent.change(search, { target: { value: 'Zebra' } });
    expect(screen.getByTestId('card-skill-zebra')).toBeTruthy();
    expect(screen.queryByTestId('card-skill-alpha')).toBeNull();

    fireEvent.change(search, { target: { value: '' } });
    fireEvent.change(screen.getByTestId('select-skill-visibility'), { target: { value: 'public' } });
    expect(screen.getByTestId('skills-result-count').textContent).toContain('Showing 2 of 3 skills');
    fireEvent.change(screen.getByTestId('select-skill-visibility'), { target: { value: 'private' } });
    expect(screen.getByTestId('skills-result-count').textContent).toContain('Showing 1 of 3 skills');
    expect(screen.getByTestId('card-skill-alpha')).toBeTruthy();
    expect(screen.queryByTestId('card-skill-zebra')).toBeNull();
    fireEvent.change(screen.getByTestId('select-skill-visibility'), { target: { value: 'public' } });
    fireEvent.change(screen.getByTestId('select-skill-sort'), { target: { value: 'oldest' } });
    let names = within(screen.getByTestId('list-skills'))
      .getAllByTestId(/^text-skill-name-/)
      .map(element => element.textContent);
    expect(names).toEqual(['Zebra Runner', 'Beta Helper']);
    fireEvent.change(screen.getByTestId('select-skill-sort'), { target: { value: 'name' } });
    names = within(screen.getByTestId('list-skills'))
      .getAllByTestId(/^text-skill-name-/)
      .map(element => element.textContent);
    expect(names).toEqual(['Beta Helper', 'Zebra Runner']);

    fireEvent.click(screen.getByTestId('button-skills-grid-view'));
    expect(screen.getByTestId('button-skills-grid-view').getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByTestId('list-skills').getAttribute('data-view-mode')).toBe('grid');
    fireEvent.click(screen.getByTestId('button-skills-list-view'));
    expect(screen.getByTestId('list-skills').getAttribute('data-view-mode')).toBe('list');

    fireEvent.change(screen.getByTestId('input-search-skills'), { target: { value: 'README.md' } });
    expect(screen.getByTestId('empty-skill-results')).toBeTruthy();
    expect(screen.getByTestId('skills-result-count').textContent).toContain('Showing 0 of 3 skills');
    fireEvent.change(screen.getByTestId('input-search-skills'), { target: { value: 'no matching skill' } });
    expect(screen.getByTestId('empty-skill-results')).toBeTruthy();
    fireEvent.click(screen.getByTestId('button-reset-empty-skill-results'));
    expect(screen.getByTestId('skills-result-count').textContent).toContain('Showing 3 of 3 skills');
    expect(screen.getByTestId('select-skill-visibility')).toHaveProperty('value', 'all');
    expect(screen.getByTestId('select-skill-sort')).toHaveProperty('value', 'recent');
    expect(screen.getByTestId('list-skills').getAttribute('data-view-mode')).toBe('list');
  });

  it('R1 keeps empty-library creation modes exclusive when switching from idle bulk import', () => {
    mockApi.skills = [];
    renderSkillsPage();

    fireEvent.click(screen.getByTestId('button-toggle-bulk-import'));
    expect(screen.getByTestId('panel-batch-skill-import')).toBeTruthy();
    expect(screen.queryByTestId('form-create-skill')).toBeNull();

    fireEvent.click(screen.getByTestId('button-create-first-skill'));
    expect(screen.getByTestId('form-create-skill')).toBeTruthy();
    expect(screen.queryByTestId('panel-batch-skill-import')).toBeNull();

    fireEvent.click(screen.getByTestId('button-toggle-bulk-import'));
    expect(screen.getByTestId('panel-batch-skill-import')).toBeTruthy();
    expect(screen.queryByTestId('form-create-skill')).toBeNull();

    fireEvent.click(screen.getByTestId('button-create-skill'));
    expect(screen.getByTestId('form-create-skill')).toBeTruthy();
    expect(screen.queryByTestId('panel-batch-skill-import')).toBeNull();
  });

  it('opens and closes the matching skill details with accurate expanded state', async () => {
    renderSkillsPage();
    const card = screen.getByTestId('card-skill-alpha');
    const expand = within(card).getByRole('button', { name: 'Expand Alpha Helper details' });
    expect(expand.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(expand);

    const versionRow = await within(card).findByTestId('row-version-alpha-v2');
    expect(versionRow).toBeTruthy();
    expect(expand.getAttribute('aria-expanded')).toBe('true');
    expect(within(card).getByRole('region', { name: 'Alpha Helper details' })).toBeTruthy();

    fireEvent.click(within(card).getByRole('button', { name: 'Collapse Alpha Helper details' }));
    await waitFor(() => expect(expand.getAttribute('aria-expanded')).toBe('false'));
    expect(within(card).queryByRole('region', { name: 'Alpha Helper details' })).toBeNull();
  });

  it('R1/R2 reopens a collapsed editor without losing its draft and focuses the matching field in both layouts', async () => {
    renderSkillsPage();
    for (const layout of ['grid', 'list']) {
      fireEvent.click(screen.getByTestId(`button-skills-${layout}-view`));
      const card = screen.getByTestId('card-skill-alpha');
      fireEvent.click(within(card).getByTestId('button-edit-skill-details-alpha'));
      const input = await within(card).findByTestId('input-edit-skill-name-alpha');
      await waitFor(() => expect(document.activeElement).toBe(input));
      fireEvent.change(input, { target: { value: 'Kept draft' } });
      fireEvent.click(within(card).getByTestId('arrow-skill-alpha'));
      expect(within(card).getByTestId('button-expand-skill-alpha').getAttribute('aria-expanded')).toBe('false');
      expect(within(card).queryByRole('region')).toBeNull();
      fireEvent.click(within(card).getByTestId('button-edit-skill-details-alpha'));
      expect(within(card).getByTestId('input-edit-skill-name-alpha')).toHaveProperty('value', 'Kept draft');
      await waitFor(() => expect(document.activeElement).toBe(within(card).getByTestId('input-edit-skill-name-alpha')));
      fireEvent.click(screen.getByTestId('arrow-skill-beta'));
      expect(within(card).queryByRole('region')).toBeNull();
      expect(screen.getByTestId('arrow-skill-beta').classList.contains('rotate-180')).toBe(true);
      fireEvent.click(within(card).getByTestId('button-edit-skill-details-alpha'));
      expect(screen.getByTestId('arrow-skill-beta').classList.contains('rotate-180')).toBe(false);
      fireEvent.click(within(card).getByTestId('button-cancel-edit-details-alpha'));
    }
  });

  it('R3 names destructive effects, cancels without a request, retains errors and deletes only the chosen card once', async () => {
    renderSkillsPage();
    fireEvent.click(screen.getByTestId('button-delete-skill-alpha'));
    let dialog = screen.getByRole('alertdialog');
    expect(dialog.textContent).toContain('Alpha Helper');
    for (const effect of ['All versions', 'conversations and history', 'gallery listing', 'unlisted links', '30-day']) {
      expect(dialog.textContent).toContain(effect);
    }
    fireEvent.click(within(dialog).getByText('Cancel'));
    expect(mockApi.deleteSkill).not.toHaveBeenCalled();
    fireEvent.click(screen.getByTestId('button-delete-skill-alpha'));
    mockApi.deleteSkill.mockRejectedValueOnce(new Error('Temporary deletion failure'));
    fireEvent.click(screen.getByTestId('button-confirm-delete-skill-alpha'));
    expect((await screen.findByRole('alert')).textContent).toContain('Temporary deletion failure');
    expect(screen.getByTestId('card-skill-alpha')).toBeTruthy();
    let finish!: () => void;
    mockApi.deleteSkill.mockImplementationOnce(() => new Promise<void>(resolve => {
      finish = () => {
        mockApi.skills = mockApi.skills.filter(skill => skill.id !== 'alpha');
        resolve();
      };
    }));
    fireEvent.click(screen.getByTestId('button-confirm-delete-skill-alpha'));
    fireEvent.click(screen.getByTestId('button-confirm-delete-skill-alpha'));
    expect(mockApi.deleteSkill).toHaveBeenCalledTimes(2);
    expect(mockApi.deleteSkill).toHaveBeenLastCalledWith({ skillId: 'alpha' });
    dialog = screen.getByRole('alertdialog');
    expect(within(dialog).getByText('Cancel')).toHaveProperty('disabled', true);
    expect(screen.getByTestId('button-edit-skill-details-alpha').matches(':disabled')).toBe(true);
    finish();
    await waitFor(() => expect(screen.queryByTestId('card-skill-alpha')).toBeNull());
    expect(screen.getByTestId('card-skill-beta')).toBeTruthy();
    expect(screen.getByTestId('card-skill-zebra')).toBeTruthy();
    expect(screen.getByTestId('skills-result-count').textContent).toContain('2 of 2');
  });

  it('keeps version ZIPs, labels, errors and retry submissions tied to their skill', async () => {
    renderSkillsPage();
    const open = (id: string) => fireEvent.click(
      within(screen.getByTestId(`card-skill-${id}`)).getByRole('button', { name: /^Expand/ }),
    );
    const form = (id: string) => screen.getByTestId(`form-upload-version-${id}`);
    const draft = (id: string, label: string, fileName: string) => {
      fireEvent.change(screen.getByTestId(`input-version-label-${id}`), { target: { value: label } });
      fireEvent.change(screen.getByTestId(`input-zip-file-zip-${id}`), {
        target: { files: [new File(['zip'], fileName, { type: 'application/zip' })] },
      });
    };
    const submission = (skillId: string, versionLabel: string, fileName: string) => ({
      skillId,
      data: {
        versionLabel, fileName, objectPath: expect.any(String),
        files: [{ path: 'SKILL.md', content: '# Skill' }],
      },
    });

    open('alpha');
    draft('alpha', ' 3.0-alpha ', 'alpha-update.zip');
    open('beta');
    expect(screen.getByTestId('input-version-label-beta')).toHaveProperty('value', '1.1.0');
    expect(within(form('beta')).queryByTestId('text-selected-zip')).toBeNull();
    expect(within(form('beta')).queryByRole('alert')).toBeNull();
    fireEvent.submit(form('beta'));
    expect(mockApi.createVersion).not.toHaveBeenCalled();
    expect(within(form('beta')).getByRole('alert').textContent).toContain('Choose a ZIP archive');

    draft('beta', '4.0-beta', 'beta-update.zip');
    fireEvent.submit(form('beta'));
    await waitFor(() => expect(mockApi.createVersion).toHaveBeenCalledTimes(1));
    expect(mockApi.createVersion).toHaveBeenLastCalledWith(submission('beta', '4.0-beta', 'beta-update.zip'));
    await waitFor(() => expect(within(form('beta')).queryByTestId('text-selected-zip')).toBeNull());

    open('alpha');
    expect(screen.getByTestId('input-version-label-alpha')).toHaveProperty('value', ' 3.0-alpha ');
    expect(within(form('alpha')).getByTestId('text-selected-zip').textContent).toBe('alpha-update.zip');
    expect(within(form('alpha')).queryByRole('alert')).toBeNull();
    mockApi.createVersion.mockRejectedValueOnce(new Error('Alpha upload failed. Try again.'));
    fireEvent.submit(form('alpha'));
    await waitFor(() => expect(within(form('alpha')).getByRole('alert').textContent).toContain('Alpha upload failed.'));
    expect(mockApi.createVersion).toHaveBeenLastCalledWith(submission('alpha', '3.0-alpha', 'alpha-update.zip'));

    open('beta');
    expect(within(form('beta')).queryByRole('alert')).toBeNull();
    expect(within(form('beta')).queryByTestId('text-selected-zip')).toBeNull();
    fireEvent.click(screen.getByTestId('button-create-skill'));
    expect(within(screen.getByTestId('form-create-skill')).queryByRole('alert')).toBeNull();
    open('alpha');
    expect(within(form('alpha')).getByRole('alert').textContent).toContain('Alpha upload failed.');
    expect(within(form('alpha')).getByTestId('text-selected-zip').textContent).toBe('alpha-update.zip');
    fireEvent.submit(form('alpha'));
    await waitFor(() => expect(within(form('alpha')).queryByTestId('text-selected-zip')).toBeNull());
    expect(mockApi.createVersion).toHaveBeenCalledTimes(3);
    expect(mockApi.createVersion).toHaveBeenLastCalledWith(submission('alpha', '3.0-alpha', 'alpha-update.zip'));
    expect(within(form('alpha')).queryByRole('alert')).toBeNull();
  });

  it('R1 retries a committed initial skill with the same upload identity and matching payload', async () => {
    const persisted = new Map<string, any>();
    let loseFirstResponse = true;
    mockApi.createSkill.mockImplementation(async ({ data }) => {
      const existing = persisted.get(data.objectPath);
      if (existing) return existing;
      const saved = { id: 'saved-skill', data: structuredClone(data) };
      persisted.set(data.objectPath, saved);
      if (loseFirstResponse) {
        loseFirstResponse = false;
        throw new Error('The save response was lost.');
      }
      return saved;
    });
    renderSkillsPage();
    fireEvent.click(screen.getByTestId('button-create-skill'));
    fireEvent.change(screen.getByTestId('input-skill-name'), { target: { value: 'Retry-safe skill' } });
    fireEvent.change(screen.getByTestId('input-skill-description'), { target: { value: 'Saved once' } });
    fireEvent.change(screen.getByTestId('input-zip-file-zip-file'), {
      target: { files: [new File(['zip'], 'retry-safe.zip', { type: 'application/zip' })] },
    });
    const form = screen.getByTestId('form-create-skill');
    fireEvent.submit(form);
    expect((await within(form).findByRole('alert')).textContent).toContain('response was lost');
    expect(persisted.size).toBe(1);
    expect(screen.getByTestId('text-selected-zip').textContent).toBe('retry-safe.zip');

    fireEvent.submit(form);
    await waitFor(() => expect(screen.queryByTestId('form-create-skill')).toBeNull());
    expect(mockApi.createSkill).toHaveBeenCalledTimes(2);
    expect(mockApi.createSkill.mock.calls[1][0]).toEqual(mockApi.createSkill.mock.calls[0][0]);
    expect(mockApi.requestUpload).toHaveBeenCalledOnce();
    expect(fetch).toHaveBeenCalledOnce();
    expect(persisted.size).toBe(1);
    expect([...persisted.values()][0].data).toEqual(mockApi.createSkill.mock.calls[0][0].data);
  });

  it('R2 retries a committed version with its original upload path and submitted version payload', async () => {
    const persisted = new Map<string, any>();
    let loseFirstResponse = true;
    mockApi.createVersion.mockImplementation(async ({ skillId, data }) => {
      const existing = persisted.get(data.objectPath);
      if (existing) return existing;
      const saved = { id: data.objectPath.split('/').at(-1), skillId, data: structuredClone(data) };
      persisted.set(data.objectPath, saved);
      if (loseFirstResponse) {
        loseFirstResponse = false;
        throw new Error('The version response was lost.');
      }
      return saved;
    });
    renderSkillsPage();
    fireEvent.click(screen.getByTestId('button-expand-skill-alpha'));
    const form = screen.getByTestId('form-upload-version-alpha');
    fireEvent.change(screen.getByTestId('input-version-label-alpha'), { target: { value: '5.0-retry' } });
    fireEvent.change(screen.getByTestId('input-zip-file-zip-alpha'), {
      target: { files: [new File(['version zip'], 'retry-version.zip', { type: 'application/zip' })] },
    });
    fireEvent.submit(form);
    expect((await within(form).findByRole('alert')).textContent).toContain('version response was lost');
    expect(persisted.size).toBe(1);
    expect(within(form).getByTestId('text-selected-zip').textContent).toBe('retry-version.zip');

    fireEvent.submit(form);
    await waitFor(() => expect(within(form).queryByTestId('text-selected-zip')).toBeNull());
    expect(mockApi.createVersion).toHaveBeenCalledTimes(2);
    expect(mockApi.createVersion.mock.calls[1][0]).toEqual(mockApi.createVersion.mock.calls[0][0]);
    expect(mockApi.requestUpload).toHaveBeenCalledOnce();
    expect(fetch).toHaveBeenCalledOnce();
    expect(persisted.size).toBe(1);
    expect([...persisted.values()][0].data).toEqual(mockApi.createVersion.mock.calls[0][0].data);
  });

  it('R2 keeps overlapping committed version retries isolated between skills', async () => {
    const persisted = new Map<string, { id: string; skillId: string; data: any }>();
    const loseResponses = new Map<string, () => void>();
    const grants = new Map<string, { uploadURL: string; objectPath: string }>();
    mockApi.requestUpload.mockImplementation(async ({ data }) => {
      const grant = nextGrant();
      grants.set(data.name, grant);
      return grant;
    });
    vi.mocked(readZipTextFiles).mockImplementation(async file => [
      { path: 'SKILL.md', content: await file.text() },
    ]);
    mockApi.createVersion.mockImplementation(({ skillId, data }) => {
      const saved = persisted.get(data.objectPath);
      if (saved) return Promise.resolve(saved);

      const committed = {
        id: `version-${skillId}`,
        skillId,
        data: structuredClone(data),
      };
      persisted.set(data.objectPath, committed);
      return new Promise((_, reject) => {
        loseResponses.set(skillId, () => reject(new Error(`${skillId} version response was lost`)));
        if (loseResponses.size === 2) {
          for (const loseResponse of loseResponses.values()) loseResponse();
        }
      });
    });

    renderSkillsPage();
    const open = (id: string) => fireEvent.click(
      within(screen.getByTestId(`card-skill-${id}`)).getByRole('button', { name: /^Expand/ }),
    );
    const form = (id: string) => screen.getByTestId(`form-upload-version-${id}`);
    const draft = (id: string, label: string, file: File) => {
      fireEvent.change(screen.getByTestId(`input-version-label-${id}`), { target: { value: label } });
      fireEvent.change(screen.getByTestId(`input-zip-file-zip-${id}`), {
        target: { files: [file] },
      });
    };
    const alphaZip = new File(['alpha archive bytes'], 'alpha-retry.zip', { type: 'application/zip' });
    const betaZip = new File(['beta archive bytes'], 'beta-retry.zip', { type: 'application/zip' });

    open('alpha');
    draft('alpha', ' 3.0-alpha ', alphaZip);
    fireEvent.submit(form('alpha'));
    open('beta');
    draft('beta', ' 4.0-beta ', betaZip);
    fireEvent.submit(form('beta'));

    await waitFor(() => expect(mockApi.createVersion).toHaveBeenCalledTimes(2));
    open('alpha');
    expect((await within(form('alpha')).findByRole('alert')).textContent).toContain('alpha version response was lost');
    expect(within(form('alpha')).getByTestId('text-selected-zip').textContent).toBe('alpha-retry.zip');
    open('beta');
    expect((await within(form('beta')).findByRole('alert')).textContent).toContain('beta version response was lost');
    expect(within(form('beta')).getByTestId('text-selected-zip').textContent).toBe('beta-retry.zip');

    open('alpha');
    fireEvent.submit(form('alpha'));
    await waitFor(() => expect(within(form('alpha')).queryByTestId('text-selected-zip')).toBeNull());
    expect(mockApi.createVersion.mock.calls.filter(([input]) => input.skillId === 'alpha')).toHaveLength(2);
    expect(mockApi.createVersion.mock.calls.filter(([input]) => input.skillId === 'beta')).toHaveLength(1);
    expect(mockApi.createVersion.mock.calls.find(([input]) => input.skillId === 'alpha')?.[0])
      .toEqual(mockApi.createVersion.mock.calls.filter(([input]) => input.skillId === 'alpha')[1][0]);

    open('beta');
    expect(screen.getByTestId('input-version-label-beta')).toHaveProperty('value', ' 4.0-beta ');
    expect(within(form('beta')).getByTestId('text-selected-zip').textContent).toBe('beta-retry.zip');
    expect(within(form('beta')).getByRole('alert').textContent).toContain('beta version response was lost');
    fireEvent.submit(form('beta'));
    await waitFor(() => expect(within(form('beta')).queryByTestId('text-selected-zip')).toBeNull());

    const alphaCalls = mockApi.createVersion.mock.calls
      .map(([input]) => input)
      .filter(input => input.skillId === 'alpha');
    const betaCalls = mockApi.createVersion.mock.calls
      .map(([input]) => input)
      .filter(input => input.skillId === 'beta');
    expect(alphaCalls).toHaveLength(2);
    expect(betaCalls).toHaveLength(2);
    expect(alphaCalls[1]).toEqual(alphaCalls[0]);
    expect(betaCalls[1]).toEqual(betaCalls[0]);
    expect(alphaCalls[0].data).toMatchObject({
      versionLabel: '3.0-alpha',
      fileName: 'alpha-retry.zip',
      objectPath: grants.get('alpha-retry.zip')!.objectPath,
      files: [{ path: 'SKILL.md', content: 'alpha archive bytes' }],
    });
    expect(betaCalls[0].data).toMatchObject({
      versionLabel: '4.0-beta',
      fileName: 'beta-retry.zip',
      objectPath: grants.get('beta-retry.zip')!.objectPath,
      files: [{ path: 'SKILL.md', content: 'beta archive bytes' }],
    });
    expect([...persisted.values()].map(({ skillId }) => skillId).sort()).toEqual(['alpha', 'beta']);
    expect([...persisted.values()].find(({ skillId }) => skillId === 'alpha')?.data).toEqual(alphaCalls[0].data);
    expect([...persisted.values()].find(({ skillId }) => skillId === 'beta')?.data).toEqual(betaCalls[0].data);
    expect(mockApi.requestUpload).toHaveBeenCalledTimes(2);
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(vi.mocked(fetch).mock.calls.find(([url]) => url === grants.get('alpha-retry.zip')!.uploadURL)?.[1]?.body).toBe(alphaZip);
    expect(vi.mocked(fetch).mock.calls.find(([url]) => url === grants.get('beta-retry.zip')!.uploadURL)?.[1]?.body).toBe(betaZip);
    expect(persisted.size).toBe(2);
  });

  it.each(['create', 'version'] as const)(
    'restores an uncertain %s save after remount and replays its original identity',
    async operation => {
      const persisted = new Map<string, any>();
      let responseLost = false;
      const save = operation === 'create' ? mockApi.createSkill : mockApi.createVersion;
      save.mockImplementation(async (input: any) => {
        const existing = persisted.get(input.data.objectPath);
        if (existing) return existing;
        const result = { id: 'persisted-result', data: structuredClone(input.data) };
        persisted.set(input.data.objectPath, result);
        if (!responseLost) {
          responseLost = true;
          throw Object.assign(new Error('The save response was lost.'), { status: 503 });
        }
        return result;
      });
      const file = new File(['original archive'], `${operation}-refresh.zip`, { type: 'application/zip' });
      renderSkillsPage();
      if (operation === 'create') {
        fireEvent.click(screen.getByTestId('button-create-skill'));
        fireEvent.change(screen.getByTestId('input-skill-name'), { target: { value: 'Restored skill' } });
        fireEvent.change(screen.getByTestId('input-skill-description'), { target: { value: 'Exact details' } });
        fireEvent.change(screen.getByTestId('input-zip-file-zip-file'), { target: { files: [file] } });
      } else {
        fireEvent.click(screen.getByTestId('button-expand-skill-alpha'));
        fireEvent.change(screen.getByTestId('input-version-label-alpha'), { target: { value: '4.2-refresh' } });
        fireEvent.change(screen.getByTestId('input-zip-file-zip-alpha'), { target: { files: [file] } });
      }
      const initialForm = screen.getByTestId(operation === 'create' ? 'form-create-skill' : 'form-upload-version-alpha');
      fireEvent.submit(initialForm);
      expect((await within(initialForm).findByRole('alert')).textContent).toContain('response was lost');
      expect(recovery.records.size).toBe(1);
      const firstCall = save.mock.calls[0][0];
      const objectPath = firstCall.data.objectPath;
      const uploadId = objectPath.split('/').at(-1);

      cleanup();
      renderSkillsPage();
      const restoreButton = await screen.findByTestId(`button-restore-upload-${uploadId}`);
      fireEvent.click(restoreButton);
      const restoredForm = await screen.findByTestId(
        operation === 'create' ? 'form-create-skill' : 'form-upload-version-alpha',
      );
      await waitFor(() => {
        expect(screen.getByTestId(
          operation === 'create' ? 'input-skill-name' : 'input-version-label-alpha',
        )).toHaveProperty('value', operation === 'create' ? 'Restored skill' : '4.2-refresh');
      });
      fireEvent.submit(restoredForm);

      await waitFor(() => expect(recovery.records.size).toBe(0));
      expect(save).toHaveBeenCalledTimes(2);
      expect(save.mock.calls[1][0]).toEqual(firstCall);
      expect(mockApi.requestUpload).toHaveBeenCalledOnce();
      expect(fetch).toHaveBeenCalledOnce();
      expect(persisted.size).toBe(1);
    },
  );

  it('does not let changed details reuse a restored upload identity', async () => {
    mockApi.createSkill.mockRejectedValueOnce(
      Object.assign(new Error('The response was lost.'), { status: 503 }),
    ).mockResolvedValue({});
    renderSkillsPage();
    fireEvent.click(screen.getByTestId('button-create-skill'));
    fireEvent.change(screen.getByTestId('input-skill-name'), { target: { value: 'Original name' } });
    fireEvent.change(screen.getByTestId('input-zip-file-zip-file'), {
      target: { files: [new File(['original'], 'changed-details.zip', { type: 'application/zip' })] },
    });
    fireEvent.submit(screen.getByTestId('form-create-skill'));
    await screen.findByTestId('panel-upload-recovery');
    const originalPath = mockApi.createSkill.mock.calls[0][0].data.objectPath;
    cleanup();
    renderSkillsPage();
    fireEvent.click(await screen.findByTestId(`button-restore-upload-${originalPath.split('/').at(-1)}`));
    const form = await screen.findByTestId('form-create-skill');
    fireEvent.change(screen.getByTestId('input-skill-name'), { target: { value: 'Changed name' } });
    fireEvent.submit(form);

    expect((await within(form).findByRole('alert')).textContent).toContain('Start a separate save');
    expect(mockApi.createSkill).toHaveBeenCalledOnce();
    expect(mockApi.requestUpload).toHaveBeenCalledOnce();
  });

  it('mints a replacement identity only after the original save is confirmed unavailable', async () => {
    mockApi.createSkill
      .mockRejectedValueOnce(Object.assign(new Error('The first response was lost.'), { status: 503 }))
      .mockRejectedValueOnce(Object.assign(
        new Error('HTTP 400 Bad Request: This upload is no longer available. Request a new upload.'),
        { status: 400 },
      ))
      .mockResolvedValue({});
    renderSkillsPage();
    fireEvent.click(screen.getByTestId('button-create-skill'));
    fireEvent.change(screen.getByTestId('input-skill-name'), { target: { value: 'Recover after expiry' } });
    fireEvent.change(screen.getByTestId('input-zip-file-zip-file'), {
      target: { files: [new File(['original ZIP'], 'expired.zip', { type: 'application/zip' })] },
    });
    fireEvent.submit(screen.getByTestId('form-create-skill'));
    await screen.findByTestId('panel-upload-recovery');
    const oldPath = mockApi.createSkill.mock.calls[0][0].data.objectPath;

    cleanup();
    renderSkillsPage();
    fireEvent.click(await screen.findByTestId(`button-restore-upload-${oldPath.split('/').at(-1)}`));
    fireEvent.submit(await screen.findByTestId('form-create-skill'));
    await waitFor(() => expect(screen.queryByTestId('form-create-skill')).toBeNull());

    expect(mockApi.createSkill).toHaveBeenCalledTimes(3);
    expect(mockApi.createSkill.mock.calls[1][0].data.objectPath).toBe(oldPath);
    expect(mockApi.createSkill.mock.calls[2][0].data.objectPath).not.toBe(oldPath);
    expect(mockApi.createSkill.mock.calls[2][0].data.name).toBe('Recover after expiry');
    expect(mockApi.requestUpload).toHaveBeenCalledTimes(2);
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(recovery.records.size).toBe(0);
  });

  it('keeps recovery records private to their user and deletes expired records from the active set', () => {
    const file = new File(['archive'], 'scope.zip', { type: 'application/zip' });
    const pathA = nextGrant().objectPath;
    const pathB = nextGrant().objectPath;
    const expiredPath = nextGrant().objectPath;
    const now = 10_000;
    const records = [
      makePendingSkillUploadRecord({ userId: 'user-a', flow: 'create', file, intent: { name: 'A' }, files: [], objectPath: pathA, now }),
      makePendingSkillUploadRecord({ userId: 'user-b', flow: 'create', file, intent: { name: 'B' }, files: [], objectPath: pathB, now }),
      { ...makePendingSkillUploadRecord({ userId: 'user-a', flow: 'create', file, intent: { name: 'Expired' }, files: [], objectPath: expiredPath, now }), expiresAt: now },
    ];
    const selected = partitionPendingSkillUploads(records, 'user-a', now);
    expect(selected.active.map(record => record.userId)).toEqual(['user-a']);
    expect(selected.expiredKeys).toEqual([records[2].key]);
    expect(records[0]).not.toHaveProperty('uploadURL');
  });

  it('requires a separate attempt instead of reusing an uncertain create identity for changed details', async () => {
    const persisted = new Map<string, any>();
    let loseFirstResponse = true;
    mockApi.requestUpload.mockImplementation(async () => nextGrant());
    mockApi.createSkill.mockImplementation(async ({ data }) => {
      if (persisted.has(data.objectPath)) return persisted.get(data.objectPath);
      const saved = { id: `saved-${persisted.size + 1}`, data: structuredClone(data) };
      persisted.set(data.objectPath, saved);
      if (loseFirstResponse) {
        loseFirstResponse = false;
        throw new Error('The save response was lost.');
      }
      return saved;
    });
    renderSkillsPage();
    fireEvent.click(screen.getByTestId('button-create-skill'));
    fireEvent.change(screen.getByTestId('input-skill-name'), { target: { value: 'Original intent' } });
    fireEvent.change(screen.getByTestId('input-zip-file-zip-file'), {
      target: { files: [new File(['original'], 'original.zip', { type: 'application/zip' })] },
    });
    const form = screen.getByTestId('form-create-skill');
    fireEvent.submit(form);
    await within(form).findByRole('alert');

    fireEvent.change(screen.getByTestId('input-skill-name'), { target: { value: 'Changed intent' } });
    fireEvent.submit(form);
    expect((await within(form).findByRole('alert')).textContent).toContain('Start a separate save');
    expect(screen.getByTestId('button-start-new-create-attempt')).toBeTruthy();
    expect(mockApi.createSkill).toHaveBeenCalledOnce();
    expect(mockApi.requestUpload).toHaveBeenCalledOnce();

    fireEvent.click(screen.getByTestId('button-start-new-create-attempt'));
    expect((await within(form).findByRole('alert')).textContent).toContain('earlier save may already');
    fireEvent.submit(form);
    await waitFor(() => expect(screen.queryByTestId('form-create-skill')).toBeNull());
    expect(mockApi.createSkill).toHaveBeenCalledTimes(2);
    expect(mockApi.createSkill.mock.calls[1][0].data.name).toBe('Changed intent');
    expect(mockApi.createSkill.mock.calls[1][0].data.objectPath).not.toBe(
      mockApi.createSkill.mock.calls[0][0].data.objectPath,
    );
    expect(mockApi.requestUpload).toHaveBeenCalledTimes(2);
    expect(persisted.size).toBe(2);
  });

  it('retries an ambiguous ZIP transfer with the same URL and bytes', async () => {
    vi.mocked(fetch)
      .mockImplementationOnce(async () => { throw new TypeError('Connection closed before receipt.'); })
      .mockResolvedValue({ ok: true, status: 204 } as Response);
    renderSkillsPage();
    fireEvent.click(screen.getByTestId('button-create-skill'));
    fireEvent.change(screen.getByTestId('input-skill-name'), { target: { value: 'Transfer retry' } });
    fireEvent.change(screen.getByTestId('input-zip-file-zip-file'), {
      target: { files: [new File(['same bytes'], 'transfer.zip', { type: 'application/zip' })] },
    });
    const form = screen.getByTestId('form-create-skill');
    fireEvent.submit(form);
    expect((await within(form).findByRole('alert')).textContent).toContain('Connection closed');
    expect(mockApi.createSkill).not.toHaveBeenCalled();
    expect(mockApi.requestUpload).toHaveBeenCalledOnce();

    fireEvent.submit(form);
    await waitFor(() => expect(screen.queryByTestId('form-create-skill')).toBeNull());
    expect(mockApi.requestUpload).toHaveBeenCalledOnce();
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(vi.mocked(fetch).mock.calls[1][0]).toBe(vi.mocked(fetch).mock.calls[0][0]);
    expect(vi.mocked(fetch).mock.calls[1][1]?.body).toBe(vi.mocked(fetch).mock.calls[0][1]?.body);
    expect(mockApi.createSkill).toHaveBeenCalledOnce();
  });

  it('replaces a definitively rejected transfer session and keeps the same draft retryable', async () => {
    mockApi.requestUpload.mockImplementation(async () => nextGrant());
    vi.mocked(fetch)
      .mockResolvedValueOnce({ ok: false, status: 400 } as Response)
      .mockResolvedValue({ ok: true, status: 204 } as Response);
    renderSkillsPage();
    fireEvent.click(screen.getByTestId('button-create-skill'));
    fireEvent.change(screen.getByTestId('input-skill-name'), { target: { value: 'Fresh grant retry' } });
    fireEvent.change(screen.getByTestId('input-zip-file-zip-file'), {
      target: { files: [new File(['zip'], 'grant.zip', { type: 'application/zip' })] },
    });
    const form = screen.getByTestId('form-create-skill');
    fireEvent.submit(form);
    expect((await within(form).findByRole('alert')).textContent).toContain('ZIP upload did not finish');
    expect(mockApi.createSkill).not.toHaveBeenCalled();

    fireEvent.submit(form);
    await waitFor(() => expect(screen.queryByTestId('form-create-skill')).toBeNull());
    expect(mockApi.requestUpload).toHaveBeenCalledTimes(2);
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(mockApi.createSkill).toHaveBeenCalledOnce();
    const replacementGrant = await mockApi.requestUpload.mock.results[1].value;
    expect(mockApi.createSkill.mock.calls[0][0].data.objectPath).toBe(replacementGrant.objectPath);
  });

  it.each(['initial', 'version'])('R1/R3 %s preflight rejection retains draft, requests no grant/PUT, safely announces error, corrected selection saves once', async operation => {
    const message = 'assets/<img src=x onerror=alert(1)>.png cannot be included: .png is not an accepted file type. Remove it and rebuild the ZIP.';
    vi.mocked(readZipTextFiles).mockRejectedValueOnce(new Error(message));
    renderSkillsPage();
    if (operation === 'initial') {
      fireEvent.click(screen.getByTestId('button-create-skill'));
      fireEvent.change(screen.getByTestId('input-skill-name'), { target: { value: 'Kept skill' } });
      fireEvent.change(screen.getByTestId('input-skill-description'), { target: { value: 'Kept description' } });
    } else {
      fireEvent.click(screen.getByTestId('button-expand-skill-alpha'));
    }
    const form = screen.getByTestId(operation === 'initial' ? 'form-create-skill' : 'form-upload-version-alpha');
    const label = screen.getByTestId(operation === 'initial' ? 'input-skill-version' : 'input-version-label-alpha');
    const input = screen.getByTestId(operation === 'initial' ? 'input-zip-file-zip-file' : 'input-zip-file-zip-alpha');
    fireEvent.change(label, { target: { value: '3.7-kept' } });
    fireEvent.change(input, { target: { files: [new File(['invalid'], 'rejected.zip')] } });
    fireEvent.submit(form);
    const alert = await within(form).findByRole('alert');
    expect(alert.textContent).toBe(message);
    expect(alert.querySelector('img')).toBeNull();
    expect(label).toHaveProperty('value', '3.7-kept');
    expect(within(form).getByTestId('text-selected-zip').textContent).toBe('rejected.zip');
    expect(mockApi.requestUpload).not.toHaveBeenCalled();
    expect(fetch).not.toHaveBeenCalled();
    expect(mockApi.createSkill).not.toHaveBeenCalled();
    expect(mockApi.createVersion).not.toHaveBeenCalled();
    expect(form.textContent).toContain('valid UTF-8 text without NUL bytes');
    expect(form.textContent).toContain('.svelte');
    if (operation === 'initial') {
      expect(screen.getByTestId('input-skill-name')).toHaveProperty('value', 'Kept skill');
      expect(screen.getByTestId('input-skill-description')).toHaveProperty('value', 'Kept description');
    }
    fireEvent.change(input, { target: { files: [new File(['corrected'], 'corrected.zip')] } });
    await waitFor(() => expect(within(form).getByRole('button', { name: operation === 'initial' ? /Create skill/ : /Add version/ })).toHaveProperty('disabled', false));
    fireEvent.submit(form);
    const mutation = operation === 'initial' ? mockApi.createSkill : mockApi.createVersion;
    await waitFor(() => expect(mutation).toHaveBeenCalledOnce());
    expect(mutation.mock.calls[0][0].data.versionLabel).toBe('3.7-kept');
    expect(mutation.mock.calls[0][0].data.fileName).toBe('corrected.zip');
    expect(mockApi.requestUpload).toHaveBeenCalledOnce();
    expect(fetch).toHaveBeenCalledOnce();
    await waitFor(() => expect(screen.queryByTestId('status-upload-error')).toBeNull());
  });

  it('R2/R3 version finalization shows API prose without HTTP boilerplate, keeps draft, then accepts a corrected ZIP', async () => {
    const message = 'references/broken.md cannot be included: its text is not valid UTF-8. Save valid UTF-8 text without NUL bytes and rebuild the ZIP.';
    mockApi.createVersion.mockRejectedValueOnce(new ApiError(
      new Response(null, { status: 400, statusText: 'Bad Request' }),
      { error: message }, { method: 'POST', url: '/api/skills/alpha/versions' },
    ));
    renderSkillsPage();
    fireEvent.click(screen.getByTestId('button-expand-skill-alpha'));
    const form = screen.getByTestId('form-upload-version-alpha');
    fireEvent.change(screen.getByTestId('input-version-label-alpha'), { target: { value: '4.0' } });
    const input = screen.getByTestId('input-zip-file-zip-alpha');
    fireEvent.change(input, { target: { files: [new File(['bad'], 'bad.zip')] } });
    fireEvent.submit(form);
    expect((await within(form).findByRole('alert')).textContent).toBe(message);
    expect(within(form).getByTestId('text-selected-zip').textContent).toBe('bad.zip');
    expect(screen.getByTestId('input-version-label-alpha')).toHaveProperty('value', '4.0');
    fireEvent.change(input, { target: { files: [new File(['good'], 'fixed.zip')] } });
    await waitFor(() => expect(within(form).getByRole('button', { name: /Add version/ })).toHaveProperty('disabled', false));
    fireEvent.submit(form);
    await waitFor(() => expect(within(form).queryByTestId('text-selected-zip')).toBeNull());
    expect(mockApi.createVersion).toHaveBeenCalledTimes(2);
    expect(mockApi.createVersion.mock.calls[1][0].data).toMatchObject({ fileName: 'fixed.zip', versionLabel: '4.0' });
    expect(within(form).queryByRole('alert')).toBeNull();
  });

  it('opens the new composer with this skill and its current version without submitting', async () => {
    renderSkillsPage();
    fireEvent.click(screen.getByTestId('button-start-conversation-zebra'));

    await waitFor(() => expect(screen.getByTestId('select-skill')).toHaveProperty('value', 'zebra'));
    expect(screen.getByTestId('select-skill-version')).toHaveProperty('value', 'zebra-v2');
    expect(screen.getByTestId('input-question')).toHaveProperty('value', '');
    expect(screen.getByTestId('button-submit-question').hasAttribute('disabled')).toBe(true);
    expect(mockApi.createConversation).not.toHaveBeenCalled();
  });

  it('keeps edit feedback clear from collapsed and expanded cards and separates saved sharing state', async () => {
    renderSkillsPage();
    const card = screen.getByTestId('card-skill-alpha');
    expect(screen.getByTestId('status-gallery-public-alpha').textContent).toBe('Private');

    fireEvent.click(within(card).getByTestId('button-edit-skill-details-alpha'));
    let editForm = await within(card).findByTestId('form-edit-skill-details-alpha');
    const nameInput = within(editForm).getByTestId('input-edit-skill-name-alpha');
    fireEvent.change(nameInput, { target: { value: '   ' } });
    fireEvent.submit(editForm);
    expect((await within(editForm).findByRole('alert')).textContent).toContain('Skill name cannot be empty.');

    mockApi.updateDetails.mockRejectedValueOnce(new Error('Save failed.'));
    fireEvent.change(nameInput, { target: { value: 'Renamed but not saved' } });
    fireEvent.submit(editForm);
    await waitFor(() => expect(within(editForm).getByRole('alert').textContent).toContain('Save failed.'));
    expect(nameInput).toHaveProperty('value', 'Renamed but not saved');
    fireEvent.click(within(editForm).getByTestId('button-cancel-edit-details-alpha'));
    expect((await within(card).findByTestId('status-edit-skill-details-alpha')).textContent).toContain('Unsaved changes were discarded.');

    fireEvent.click(within(card).getByTestId('button-edit-skill-details-alpha'));
    editForm = await within(card).findByTestId('form-edit-skill-details-alpha');
    fireEvent.change(within(editForm).getByTestId('input-edit-skill-name-alpha'), { target: { value: 'Alpha Skill Updated' } });
    fireEvent.submit(editForm);
    await waitFor(() => expect(within(card).getByTestId('status-edit-skill-details-alpha').textContent).toContain('Skill details saved.'));
    expect(mockApi.updateDetails).toHaveBeenLastCalledWith({
      skillId: 'alpha',
      data: { name: 'Alpha Skill Updated', description: 'Database migration guidance' },
    });

    fireEvent.click(within(card).getByTestId('button-share-skill-alpha'));
    expect(screen.getByTestId('status-gallery-saved-alpha').textContent).toContain('Saved gallery status: Private');
    fireEvent.click(screen.getByTestId('checkbox-publish-skill-alpha'));
    expect(screen.getByTestId('status-gallery-draft-alpha').textContent).toContain('Current choice: Public · unsaved changes');
    expect(screen.getByTestId('status-gallery-saved-alpha').textContent).toContain('Saved gallery status: Private');

    const confirmDiscard = vi.spyOn(window, 'confirm').mockReturnValue(false);
    fireEvent.click(within(card).getByTestId('button-share-skill-alpha'));
    expect(confirmDiscard).toHaveBeenCalled();
    expect(screen.getByTestId('form-skill-publication-alpha')).toBeTruthy();
    confirmDiscard.mockReturnValue(true);
    fireEvent.click(within(card).getByTestId('button-share-skill-alpha'));
    expect(screen.queryByTestId('form-skill-publication-alpha')).toBeNull();
    confirmDiscard.mockRestore();

    fireEvent.click(within(card).getByTestId('button-share-current-alpha'));
    expect(screen.getByText('Unlisted version link')).toBeTruthy();
    const sharePanel = screen.getByRole('region', { name: 'Share version 2.0.0' });
    expect(sharePanel.classList.contains('relative')).toBe(true);
    expect(sharePanel.classList.contains('absolute')).toBe(false);
    expect(sharePanel.classList.contains('max-w-full')).toBe(true);
    expect(screen.getByText(/does not publish the skill to the gallery/)).toBeTruthy();
    expect(screen.getByTestId('status-gallery-public-alpha').textContent).toBe('Private');
  });
});
