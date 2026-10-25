import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';

vi.mock('@workspace/replit-auth-web', () => ({
  useAuth: () => ({ isLoading: false, isAuthenticated: true, user: { id: 'query-owner' }, login: vi.fn(), logout: vi.fn() }),
}));
import App from '../App';

afterEach(() => { cleanup(); vi.unstubAllGlobals(); window.history.replaceState({}, '', '/'); });

it('R1-R3 uses generated hooks and real query refetch/remount to persist both fields and remove a deleted skill', async () => {
  const id = '10000000-0000-4000-8000-000000000001';
  const versionId = '20000000-0000-4000-8000-000000000002';
  const version = { id: versionId, versionLabel: '1.0', fileName: 'sample.zip', fileCount: 1, filePaths: ['SKILL.md'], uploadedAt: '2026-01-01T00:00:00Z' };
  let skills = [{
    id, name: 'Lifecycle skill', description: 'Original description', isPublic: false,
    category: null, language: null, framework: null, useCase: null, tags: [],
    creatorLabel: null, publishedAt: null, currentVersionId: versionId,
    versions: [version], createdAt: '2026-01-01T00:00:00Z',
  }];
  const requests: string[] = [];
  vi.stubGlobal('fetch', vi.fn(async (url: string, init?: RequestInit) => {
    const method = init?.method ?? 'GET';
    requests.push(`${method} ${url}`);
    const json = (value: unknown) => new Response(JSON.stringify(value), { headers: { 'content-type': 'application/json' } });
    if (url === `/api/skills/${id}` && method === 'PATCH') {
      skills[0] = { ...skills[0], ...JSON.parse(String(init?.body)) };
      return json(skills[0]);
    }
    if (url === `/api/skills/${id}` && method === 'DELETE') {
      skills = [];
      return new Response(null, { status: 204 });
    }
    if (url === '/api/skills') return json({ skills: structuredClone(skills) });
    if (url === `/api/skills/${id}/versions`) return json({ versions: [version] });
    if (url === `/api/skills/${id}/shares`) return json({ shares: [] });
    if (url.startsWith('/api/skills/public')) return json({ skills: [], total: 0 });
    if (url === '/api/conversations') return json({ conversations: [] });
    if (url.includes('summary')) return json({ skillCount: skills.length, versionCount: skills.length });
    throw new Error(`Unexpected request ${method} ${url}`);
  }));
  window.history.replaceState({}, '', '/skills');
  let view = render(<App/>);
  await screen.findByTestId(`card-skill-${id}`);
  fireEvent.click(screen.getByTestId(`button-edit-skill-details-${id}`));
  const name = await screen.findByTestId(`input-edit-skill-name-${id}`);
  await waitFor(() => expect(document.activeElement).toBe(name));
  fireEvent.change(name, { target: { value: 'Persisted name' } });
  fireEvent.change(screen.getByTestId(`input-edit-skill-description-${id}`), { target: { value: 'Persisted description' } });
  fireEvent.click(screen.getByTestId(`arrow-skill-${id}`));
  fireEvent.click(screen.getByTestId(`button-edit-skill-details-${id}`));
  expect(screen.getByTestId(`input-edit-skill-name-${id}`)).toHaveProperty('value', 'Persisted name');
  fireEvent.submit(screen.getByTestId(`form-edit-skill-details-${id}`));
  await screen.findByText('Skill details saved.');
  expect(screen.getByTestId(`text-skill-name-${id}`).textContent).toBe('Persisted name');
  view.unmount();
  view = render(<App/>);
  fireEvent.click(await screen.findByTestId(`button-edit-skill-details-${id}`));
  expect(await screen.findByTestId(`input-edit-skill-name-${id}`)).toHaveProperty('value', 'Persisted name');
  expect(screen.getByTestId(`input-edit-skill-description-${id}`)).toHaveProperty('value', 'Persisted description');
  fireEvent.click(screen.getByTestId(`button-cancel-edit-details-${id}`));
  fireEvent.click(screen.getByTestId(`button-delete-skill-${id}`));
  fireEvent.click(screen.getByTestId(`button-confirm-delete-skill-${id}`));
  await waitFor(() => expect(screen.queryByTestId(`card-skill-${id}`)).toBeNull());
  view.unmount();
  render(<App/>);
  await screen.findByTestId('empty-skills');
  expect(requests.filter(value => value === `DELETE /api/skills/${id}`)).toHaveLength(1);
  expect(requests.filter(value => value === '/api/skills')).toHaveLength(0);
  expect(requests.filter(value => value === 'GET /api/skills').length).toBeGreaterThan(1);
});
