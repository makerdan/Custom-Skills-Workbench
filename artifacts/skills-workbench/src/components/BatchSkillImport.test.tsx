import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';

const mocks = vi.hoisted(() => ({
  analyze: vi.fn(),
  requestUpload: vi.fn(),
  createSkill: vi.fn(),
  readZip: vi.fn(),
  pendingUploads: new Map<string, any>(),
  grantNumber: 0,
}));

vi.mock('@workspace/replit-auth-web', () => ({
  useAuth: () => ({
    isLoading: false, isAuthenticated: true,
    user: { id: 'test-user' }, login: vi.fn(), logout: vi.fn(),
  }),
}));

vi.mock('@/lib/skillZip', async importOriginal => ({
  ...await importOriginal<typeof import('@/lib/skillZip')>(),
  readZipTextFiles: mocks.readZip,
}));

vi.mock('@/lib/skillUploadRecovery', async importOriginal => {
  const actual = await importOriginal<typeof import('@/lib/skillUploadRecovery')>();
  return {
    ...actual,
    savePendingSkillUpload: vi.fn(async (record: any) => { mocks.pendingUploads.set(record.key, record); }),
    replacePendingSkillUpload: vi.fn(async (record: any, previousObjectPath: string) => {
      mocks.pendingUploads.delete(`test-user\u001f${previousObjectPath}`);
      mocks.pendingUploads.set(record.key, record);
    }),
    listPendingSkillUploads: vi.fn(async (userId: string) =>
      [...mocks.pendingUploads.values()].filter(record => record.userId === userId && record.expiresAt > Date.now())),
    removePendingSkillUpload: vi.fn(async (userId: string, objectPath: string) => {
      mocks.pendingUploads.delete(`${userId}\u001f${objectPath}`);
    }),
  };
});

vi.mock('@workspace/api-client-react', async importOriginal => ({
  ...await importOriginal<typeof import('@workspace/api-client-react')>(),
  useListSkills: () => ({ data: { skills: [] }, isLoading: false, isError: false }),
  useCreateSkill: () => ({ mutateAsync: mocks.createSkill, isPending: false }),
  useCreateSkillVersion: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useRequestUploadUrl: () => ({ mutateAsync: mocks.requestUpload, isPending: false }),
  useAnalyzeSkillDescription: () => ({ mutateAsync: mocks.analyze, isPending: false }),
}));

import App from '../App';
import { ApiError } from '../../../../lib/api-client-react/src/custom-fetch';

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: Error) => void;
  const promise = new Promise<T>((res, rej) => { resolve = res; reject = rej; });
  return { promise, resolve, reject };
}

function nextGrant() {
  const id = `${(++mocks.grantNumber).toString(16).padStart(8, '0')}-1111-4111-8111-000000000001`;
  const scope = 'b'.repeat(64);
  return {
    uploadURL: `/api/storage/uploads/${scope}/${id}`,
    objectPath: `/objects/uploads/${scope}/${id}`,
  };
}

function openBatch(count = 1) {
  window.history.replaceState({}, '', '/skills');
  render(<App/>);
  fireEvent.click(screen.getByTestId('button-toggle-bulk-import'));
  fireEvent.change(screen.getByTestId('input-batch-skill-zips'), {
    target: { files: Array.from({ length: count }, (_, i) =>
      new File(['zip'], `skill-${i}.zip`, { type: 'application/zip' })) },
  });
  return screen.getByTestId('panel-batch-skill-import');
}

function expectProtected(panel: HTMLElement) {
  for (const id of [
    'button-toggle-bulk-import', 'button-create-skill', 'button-create-first-skill',
    'button-close-batch-import', 'button-cancel-batch-import',
  ]) {
    const button = screen.getByTestId(id);
    expect(button).toHaveProperty('disabled', true);
    fireEvent.click(button);
    // Identity matters: a fresh mount would lose pending rows and feedback.
    expect(screen.getByTestId('panel-batch-skill-import')).toBe(panel);
    expect(screen.queryByTestId('form-create-skill')).toBeNull();
  }
}

async function expectIdle() {
  await waitFor(() => {
    expect(screen.getByTestId('button-toggle-bulk-import')).toHaveProperty('disabled', false);
    expect(screen.getByTestId('button-create-skill')).toHaveProperty('disabled', false);
    expect(screen.getByTestId('button-close-batch-import')).toHaveProperty('disabled', false);
  });
}

describe('batch import visibility through page controls', () => {
  beforeEach(() => {
    mocks.pendingUploads.clear();
    mocks.grantNumber = 0;
    mocks.readZip.mockReset().mockResolvedValue([{ path: 'SKILL.md', content: '# Skill' }]);
    mocks.analyze.mockReset();
    mocks.requestUpload.mockReset().mockImplementation(async () => nextGrant());
    mocks.createSkill.mockReset().mockResolvedValue({});
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true }));
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    window.history.replaceState({}, '', '/');
  });

  it.each(['success', 'failure'] as const)(
    'keeps row analysis visible until %s, then allows the new-skill form',
    async outcome => {
      const analysis = deferred<{ description: string }>();
      mocks.analyze.mockReturnValueOnce(analysis.promise);
      const panel = openBatch();
      fireEvent.click(screen.getByRole('button', { name: 'Auto-Analyze' }));
      await waitFor(() => expect(mocks.analyze).toHaveBeenCalledOnce());
      expectProtected(panel);
      expect(screen.getByRole('button', { name: 'Analyzing…' })).toBeTruthy();

      await act(async () => {
        if (outcome === 'success') analysis.resolve({ description: 'Analyzed description' });
        else analysis.reject(new Error('Analysis unavailable.'));
      });
      await expectIdle();
      expect(screen.getByTestId('panel-batch-skill-import')).toBe(panel);
      if (outcome === 'success') {
        expect(screen.getByTestId(/^input-batch-description-/)).toHaveProperty('value', 'Analyzed description');
      } else {
        expect(screen.getByText('Analysis unavailable.')).toBeTruthy();
      }
      fireEvent.click(screen.getByTestId('button-create-skill'));
      expect(screen.queryByTestId('panel-batch-skill-import')).toBeNull();
      expect(screen.getByTestId('form-create-skill')).toBeTruthy();
    },
  );

  it('keeps bulk analysis protected after one row settles until the last row finishes', async () => {
    const first = deferred<{ description: string }>();
    const last = deferred<{ description: string }>();
    mocks.analyze.mockReturnValueOnce(first.promise).mockReturnValueOnce(last.promise);
    const panel = openBatch(2);
    fireEvent.click(screen.getByTestId('button-analyze-all-descriptions'));
    await waitFor(() => expect(mocks.analyze).toHaveBeenCalledTimes(2));
    expectProtected(panel);
    await act(async () => first.resolve({ description: 'First description' }));
    expect(screen.getByTestId('status-batch-progress').textContent).toContain('1 of 2 complete');
    expectProtected(panel);
    await act(async () => last.resolve({ description: 'Last description' }));
    await expectIdle();
    fireEvent.click(screen.getByTestId('button-toggle-bulk-import'));
    expect(screen.queryByTestId('panel-batch-skill-import')).toBeNull();
  });

  it.each(['success', 'failure'] as const)(
    'keeps upload progress and final %s feedback visible until the import settles',
    async outcome => {
      const upload = deferred<{ ok: boolean }>();
      const save = deferred<object>();
      vi.mocked(fetch).mockReturnValueOnce(upload.promise as Promise<Response>);
      mocks.createSkill.mockReturnValueOnce(save.promise);
      const panel = openBatch();
      fireEvent.click(screen.getByTestId('button-submit-batch-import'));
      await waitFor(() => expect(fetch).toHaveBeenCalledOnce());
      expectProtected(panel);
      expect(screen.getByTestId('status-batch-progress').textContent).toContain('Importing');
      expect(screen.getByLabelText('Import progress 66%')).toBeTruthy();
      await act(async () => upload.resolve({ ok: true }));
      await waitFor(() => expect(mocks.createSkill).toHaveBeenCalledOnce());
      expectProtected(panel);
      expect(screen.getByLabelText('Import progress 88%')).toBeTruthy();
      await act(async () => {
        if (outcome === 'success') save.resolve({});
        else save.reject(new Error('Could not save skill.'));
      });
      await expectIdle();
      expect(screen.getByTestId('panel-batch-skill-import')).toBe(panel);
      expect(screen.getByTestId('status-batch-progress').textContent).toContain(
        outcome === 'success' ? '1 saved, 0 failed' : '0 saved, 1 failed',
      );
      if (outcome === 'failure') expect(screen.getByText('Could not save skill.')).toBeTruthy();
      fireEvent.click(screen.getByTestId('button-toggle-bulk-import'));
      expect(screen.queryByTestId('panel-batch-skill-import')).toBeNull();
    },
  );

  it('preserves idle header toggling and both importer close buttons', () => {
    openBatch();
    for (const id of ['button-close-batch-import', 'button-cancel-batch-import', 'button-toggle-bulk-import']) {
      fireEvent.click(screen.getByTestId(id));
      expect(screen.queryByTestId('panel-batch-skill-import')).toBeNull();
      fireEvent.click(screen.getByTestId('button-toggle-bulk-import'));
      expect(screen.getByTestId('panel-batch-skill-import')).toBeTruthy();
    }
    fireEvent.click(screen.getByTestId('button-create-skill'));
    expect(screen.queryByTestId('panel-batch-skill-import')).toBeNull();
    expect(screen.getByTestId('form-create-skill')).toBeTruthy();
  });

  it('R1/R2 batch preflight displays strict rejection before any grant, transfer or persistence', async () => {
    const message = '__MACOSX/.DS_Store cannot be included: .ds_store is not an accepted file type. Remove macOS metadata and rebuild the ZIP.';
    mocks.readZip.mockRejectedValueOnce(new Error(message));
    const panel = openBatch();
    expect(panel.textContent).toContain('valid UTF-8 text without NUL bytes');
    fireEvent.click(screen.getByTestId('button-submit-batch-import'));
    expect((await screen.findByTestId(/^status-row-error-/)).textContent).toContain(message);
    await expectIdle();
    expect(mocks.requestUpload).not.toHaveBeenCalled();
    expect(fetch).not.toHaveBeenCalled();
    expect(mocks.createSkill).not.toHaveBeenCalled();
    expect(screen.getByTestId(/^input-batch-version-/)).toHaveProperty('value', '1.0.0');
  });

  it('R2 batch API rejections use actionable prose, not transport boilerplate', async () => {
    const message = 'notes.md cannot be included: its text contains NUL bytes. Remove it and rebuild the ZIP.';
    mocks.createSkill.mockRejectedValueOnce(new ApiError(
      new Response(null, { status: 400 }), { error: message },
      { method: 'POST', url: '/api/skills' },
    ));
    openBatch();
    fireEvent.click(screen.getByTestId('button-submit-batch-import'));
    const alert = await screen.findByTestId(/^status-row-error-/);
    expect(alert.textContent).toContain(message);
    expect(alert.textContent).not.toContain('HTTP');
    await expectIdle();
  });

  it('R3 retries a committed batch row with the same path and skips the row already saved', async () => {
    const persisted = new Map<string, any>();
    const firstAttempts = new Map<string, number>();
    mocks.requestUpload.mockImplementation(async () => nextGrant());
    mocks.createSkill.mockImplementation(async ({ data }) => {
      const existing = persisted.get(data.objectPath);
      if (existing) return existing;
      const saved = { id: `saved-${persisted.size + 1}`, data: structuredClone(data) };
      persisted.set(data.objectPath, saved);
      const count = (firstAttempts.get(data.fileName) ?? 0) + 1;
      firstAttempts.set(data.fileName, count);
      if (data.fileName === 'skill-1.zip' && count === 1) {
        throw new Error('The row response was lost.');
      }
      return saved;
    });

    const panel = openBatch(2);
    fireEvent.click(screen.getByTestId('button-submit-batch-import'));
    const row0 = screen.getAllByTestId(/^row-batch-skill-/).find(node =>
      within(node).getByTestId(/^text-batch-file-/).textContent === 'skill-0.zip',
    )!;
    await waitFor(() => {
      expect(within(row0).getByTestId(/^status-batch-row-/).getAttribute('data-status')).toBe('saved');
      expect(screen.getAllByTestId(/^status-batch-row-/).some(node => node.getAttribute('data-status') === 'failed')).toBe(true);
    });
    const row1 = screen.getAllByTestId(/^row-batch-skill-/).find(node =>
      within(node).getByTestId(/^text-batch-file-/).textContent === 'skill-1.zip',
    )!;
    expect(within(row1).getByTestId(/^status-row-error-/).textContent).toContain('response was lost');
    expect(persisted.size).toBe(2);

    fireEvent.click(screen.getByTestId('button-submit-batch-import'));
    await waitFor(() => {
      expect(within(row1).getByTestId(/^status-batch-row-/).getAttribute('data-status')).toBe('saved');
      expect(within(row0).getByTestId(/^status-batch-row-/).getAttribute('data-status')).toBe('saved');
      expect(screen.getByTestId('status-batch-progress').textContent).toContain('1 saved, 0 failed');
    });
    expect(mocks.createSkill).toHaveBeenCalledTimes(3);
    const callsByFile = new Map<string, any[]>();
    for (const [call] of mocks.createSkill.mock.calls) {
      const calls = callsByFile.get(call.data.fileName) ?? [];
      calls.push(call);
      callsByFile.set(call.data.fileName, calls);
    }
    expect(callsByFile.get('skill-0.zip')).toHaveLength(1);
    expect(callsByFile.get('skill-1.zip')).toHaveLength(2);
    expect(callsByFile.get('skill-1.zip')![1]).toEqual(callsByFile.get('skill-1.zip')![0]);
    expect(mocks.requestUpload).toHaveBeenCalledTimes(2);
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(persisted.size).toBe(2);
    expect(screen.getByTestId('panel-batch-skill-import')).toBe(panel);
  });

  it('restores an uncertain batch row after remount and submits the same upload identity once', async () => {
    const saved = new Map<string, any>();
    let lostResponse = false;
    mocks.createSkill.mockImplementation(async ({ data }) => {
      const existing = saved.get(data.objectPath);
      if (existing) return existing;
      const result = { id: 'saved-batch-row', data: structuredClone(data) };
      saved.set(data.objectPath, result);
      if (!lostResponse) {
        lostResponse = true;
        throw new Error('The batch response was lost.');
      }
      return result;
    });
    const panel = openBatch();
    fireEvent.change(screen.getByTestId(/^input-batch-name-/), {
      target: { value: 'Recovered batch skill' },
    });
    fireEvent.change(screen.getByTestId(/^input-batch-description-/), {
      target: { value: 'Original batch details' },
    });
    fireEvent.click(screen.getByTestId('button-submit-batch-import'));
    await screen.findByText(/batch response was lost/i);
    expect(mocks.pendingUploads.size).toBe(1);
    const firstCall = mocks.createSkill.mock.calls[0][0];

    cleanup();
    window.history.replaceState({}, '', '/skills');
    render(<App/>);
    fireEvent.click(await screen.findByTestId('button-toggle-bulk-import'));
    const restoredPanel = await screen.findByTestId('panel-batch-skill-import');
    await waitFor(() => {
      expect(within(restoredPanel).getByTestId(/^input-batch-name-/)).toHaveProperty(
        'value',
        'Recovered batch skill',
      );
    });
    fireEvent.click(screen.getByTestId('button-submit-batch-import'));
    await waitFor(() => expect(mocks.pendingUploads.size).toBe(0));

    expect(mocks.createSkill).toHaveBeenCalledTimes(2);
    expect(mocks.createSkill.mock.calls[1][0]).toEqual(firstCall);
    expect(mocks.requestUpload).toHaveBeenCalledOnce();
    expect(fetch).toHaveBeenCalledOnce();
    expect(saved.size).toBe(1);
    expect(within(restoredPanel).getByTestId(/^status-batch-row-/).getAttribute('data-status')).toBe('saved');
    expect(within(restoredPanel).getByTestId(/^input-batch-description-/)).toHaveProperty(
      'value',
      'Original batch details',
    );
    expect(panel).not.toBe(restoredPanel);
  });

  it('blocks a changed batch row from using its uncertain upload until a separate save is chosen', async () => {
    const persisted = new Map<string, any>();
    mocks.requestUpload.mockImplementation(async () => nextGrant());
    let loseResponse = true;
    mocks.createSkill.mockImplementation(async ({ data }) => {
      if (persisted.has(data.objectPath)) return persisted.get(data.objectPath);
      const saved = { id: `saved-${persisted.size + 1}`, data: structuredClone(data) };
      persisted.set(data.objectPath, saved);
      if (loseResponse) {
        loseResponse = false;
        throw new Error('The row response was lost.');
      }
      return saved;
    });
    openBatch();
    fireEvent.click(screen.getByTestId('button-submit-batch-import'));
    const row = screen.getByTestId(/^row-batch-skill-/);
    await within(row).findByTestId(/^status-row-error-/);
    fireEvent.change(within(row).getByTestId(/^input-batch-name-/), {
      target: { value: 'Changed skill name' },
    });
    fireEvent.click(screen.getByTestId('button-submit-batch-import'));
    expect((await within(row).findByTestId(/^status-row-error-/)).textContent).toContain('Start a separate save');
    expect(within(row).getByTestId(/^button-start-new-batch-attempt-/)).toBeTruthy();
    expect(mocks.createSkill).toHaveBeenCalledOnce();
    expect(mocks.requestUpload).toHaveBeenCalledOnce();

    fireEvent.click(within(row).getByTestId(/^button-start-new-batch-attempt-/));
    await waitFor(() => {
      expect(within(row).getByTestId(/^status-row-error-/).textContent).toContain('earlier save may already');
    });
    fireEvent.click(screen.getByTestId('button-submit-batch-import'));
    await waitFor(() => expect(within(row).getByTestId(/^status-batch-row-/).getAttribute('data-status')).toBe('saved'));
    expect(mocks.createSkill).toHaveBeenCalledTimes(2);
    expect(mocks.createSkill.mock.calls[1][0].data.name).toBe('Changed skill name');
    expect(mocks.createSkill.mock.calls[1][0].data.objectPath).not.toBe(
      mocks.createSkill.mock.calls[0][0].data.objectPath,
    );
    expect(mocks.requestUpload).toHaveBeenCalledTimes(2);
    expect(persisted.size).toBe(2);
  });
});
