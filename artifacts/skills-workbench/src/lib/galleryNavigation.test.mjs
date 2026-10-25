import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { createElement, useEffect } from 'react';

const authState = vi.hoisted(() => ({ isAuthenticated: true }));
const galleryRequests = vi.hoisted(() => []);
const galleryState = vi.hoisted(() => ({ total: 0 }));

vi.mock('@workspace/replit-auth-web', () => ({
  useAuth: () => ({
    isLoading: false,
    isAuthenticated: authState.isAuthenticated,
    user: authState.isAuthenticated ? { id: 'test-user', firstName: 'Test', email: 'test@example.test' } : null,
    login: vi.fn(),
    logout: vi.fn(),
  }),
}));

vi.mock('@workspace/api-client-react', async importOriginal => {
  const actual = await importOriginal();
  const query = data => ({ data, isLoading: false, isError: false, refetch: vi.fn() });
  const mutation = () => ({ mutateAsync: vi.fn().mockResolvedValue({}), isPending: false });

  return {
    ...actual,
    useListPublicSkills: params => {
      // Model the generated hook's parameter-key boundary, not render counts.
      const key = JSON.stringify(params);
      useEffect(() => { galleryRequests.push(JSON.parse(key)); }, [key]);
      return query({
        skills: galleryState.total ? [{
          name: params.q || 'All skills', description: 'Matching public skill',
          publishedAt: '2026-01-01T00:00:00Z', tags: [],
        }] : [],
        total: galleryState.total,
        pageSize: 24,
        facets: {
          categories: ['Development'], languages: ['TypeScript'], frameworks: ['React'],
          useCases: ['Testing'], creators: ['Creator'], tags: ['web'],
        },
      });
    },
    useListSkills: () => query({ skills: [] }),
    useCreateSkill: mutation,
    useCreateSkillVersion: mutation,
    useRequestUploadUrl: mutation,
  };
});

import App from '../App.tsx';

const expectedDestinations = ['/', '/skills', '/gallery', '/ask', '/questions'];

function openPath(path) {
  window.history.replaceState({}, '', path);
  return render(createElement(App));
}

describe('public Gallery navigation', () => {
  beforeEach(() => {
    authState.isAuthenticated = true;
    galleryRequests.length = 0;
    galleryState.total = 0;
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    window.history.replaceState({}, '', '/');
  });

  it('requests only the settled search, preserving immediate input and shareable URL state', () => {
    vi.useFakeTimers();
    galleryState.total = 72;
    openPath('/gallery?q=original&page=3');
    expect(galleryRequests).toEqual([{ q: 'original', sort: 'newest', page: '3' }]);
    const input = screen.getByTestId('input-gallery-search');
    for (const text of ['r', 're', 'rea', 'react']) {
      fireEvent.change(input, { target: { value: text } });
      act(() => { vi.advanceTimersByTime(50); });
      expect(input.value).toBe(text);
      expect(new URLSearchParams(window.location.search).get('q')).toBe(text);
      expect(new URLSearchParams(window.location.search).has('page')).toBe(false);
      expect(galleryRequests).toHaveLength(1);
    }
    act(() => { vi.advanceTimersByTime(249); });
    expect(galleryRequests).toHaveLength(1);
    act(() => { vi.advanceTimersByTime(1); });
    expect(galleryRequests).toEqual([
      { q: 'original', sort: 'newest', page: '3' },
      { q: 'react', sort: 'newest', page: '1' },
    ]);
    expect(within(screen.getByTestId('list-public-skills')).getByRole('heading', { name: 'react' })).toBeTruthy();
  });

  it('loads shared URL filters immediately and keeps facets, sort and pagination immediate', () => {
    vi.useFakeTimers();
    galleryState.total = 72;
    openPath('/gallery?q=shared&category=Development&language=TypeScript&framework=React&useCase=Testing&creator=Creator&tags=web&sort=oldest&days=30&page=2');
    expect(screen.getByTestId('input-gallery-search').value).toBe('shared');
    expect(galleryRequests).toEqual([{
      q: 'shared', category: 'Development', language: 'TypeScript', framework: 'React',
      useCase: 'Testing', creator: 'Creator', tags: 'web', sort: 'oldest', days: '30', page: '2',
    }]);
    fireEvent.click(screen.getByTestId('button-gallery-next'));
    expect(galleryRequests.at(-1).page).toBe('3');
    fireEvent.click(screen.getByTestId('button-gallery-previous'));
    expect(galleryRequests.at(-1).page).toBe('2');
    for (const [control, key, value] of [
      ['category', 'category', ''], ['language', 'language', ''],
      ['framework', 'framework', ''], ['useCase', 'useCase', ''],
      ['creator', 'creator', ''], ['sort', 'sort', 'newest'], ['days', 'days', '7'],
    ]) {
      const before = galleryRequests.length;
      fireEvent.change(screen.getByTestId(`select-gallery-${control}`), { target: { value } });
      expect(galleryRequests).toHaveLength(before + 1);
      expect(galleryRequests.at(-1)[key]).toBe(value || undefined);
      expect(galleryRequests.at(-1).page).toBe('1');
      expect(galleryRequests.at(-1).q).toBe('shared');
    }
    fireEvent.click(screen.getByTestId('button-gallery-tag-0'));
    expect(galleryRequests.at(-1).tags).toBeUndefined();
    fireEvent.click(screen.getByTestId('button-gallery-tag-0'));
    expect(galleryRequests.at(-1).tags).toBe('web');
  });

  it('applies pending text immediately with an explicit filter or page action', () => {
    vi.useFakeTimers();
    galleryState.total = 72;
    openPath('/gallery');
    fireEvent.change(screen.getByTestId('input-gallery-search'), { target: { value: 'new search' } });
    expect(galleryRequests).toHaveLength(1);
    fireEvent.change(screen.getByTestId('select-gallery-category'), { target: { value: 'Development' } });
    expect(galleryRequests.at(-1)).toEqual({ q: 'new search', category: 'Development', sort: 'newest', page: '1' });
    fireEvent.change(screen.getByTestId('input-gallery-search'), { target: { value: 'latest' } });
    fireEvent.click(screen.getByTestId('button-gallery-next'));
    expect(galleryRequests.at(-1)).toEqual({ q: 'latest', category: 'Development', sort: 'newest', page: '2' });
    const count = galleryRequests.length;
    act(() => { vi.advanceTimersByTime(500); });
    expect(galleryRequests).toHaveLength(count);
  });

  it.each(['button-clear-gallery-filters', 'button-clear-empty-gallery'])('cancels pending searches when clearing with %s', testId => {
    vi.useFakeTimers();
    openPath('/gallery?q=old');
    fireEvent.change(screen.getByTestId('input-gallery-search'), { target: { value: 'pending' } });
    fireEvent.click(screen.getByTestId(testId));
    expect(screen.getByTestId('input-gallery-search').value).toBe('');
    expect(window.location.search).toBe('');
    expect(galleryRequests.at(-1)).toEqual({ sort: 'newest', page: '1' });
    const count = galleryRequests.length;
    act(() => { vi.advanceTimersByTime(500); });
    expect(galleryRequests).toHaveLength(count);
  });

  it('restores history immediately without a pending timer overwriting it', () => {
    vi.useFakeTimers();
    openPath('/gallery?q=old');
    fireEvent.change(screen.getByTestId('input-gallery-search'), { target: { value: 'pending' } });
    act(() => {
      window.history.pushState({}, '', '/gallery?q=restored&sort=oldest&page=2');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    expect(screen.getByTestId('input-gallery-search').value).toBe('restored');
    expect(galleryRequests.at(-1)).toEqual({ q: 'restored', sort: 'oldest', page: '2' });
    const count = galleryRequests.length;
    act(() => { vi.advanceTimersByTime(500); });
    expect(galleryRequests).toHaveLength(count);
  });

  it('clears a pending timer on unmount', () => {
    vi.useFakeTimers();
    const view = openPath('/gallery');
    fireEvent.change(screen.getByTestId('input-gallery-search'), { target: { value: 'pending' } });
    view.unmount();
    expect(vi.getTimerCount()).toBe(0);
    act(() => { vi.advanceTimersByTime(500); });
    expect(galleryRequests).toEqual([{ sort: 'newest', page: '1' }]);
  });

  it('keeps all primary destinations available and marks Gallery active after navigating from the workspace', async () => {
    openPath('/skills');
    fireEvent.click(screen.getByTestId('link-nav-gallery'));

    let navigation = await screen.findByTestId('gallery-primary-navigation');
    expect(screen.getByRole('heading', { name: 'Find a skill for what you’re building.' })).toBeTruthy();
    expect(within(navigation).getAllByRole('link').map(link => link.getAttribute('href'))).toEqual(expectedDestinations);
    expect(within(navigation).getByTestId('link-gallery-nav-gallery').getAttribute('aria-current')).toBe('page');

    fireEvent.click(within(navigation).getByTestId('link-gallery-nav-skills'));
    expect(await screen.findByRole('heading', { name: 'Your skills.' })).toBeTruthy();

    fireEvent.click(screen.getByTestId('link-nav-gallery'));
    navigation = await screen.findByTestId('gallery-primary-navigation');
    expect(within(navigation).getByTestId('link-gallery-nav-gallery').getAttribute('aria-current')).toBe('page');
  });

  it('renders the public Gallery while signed out and keeps private destinations behind sign-in', async () => {
    authState.isAuthenticated = false;
    openPath('/gallery');

    let navigation = await screen.findByTestId('gallery-primary-navigation');
    expect(screen.getByRole('heading', { name: 'Find a skill for what you’re building.' })).toBeTruthy();
    expect(screen.queryByTestId('button-login')).toBeNull();
    expect(within(navigation).getAllByRole('link').map(link => link.getAttribute('href'))).toEqual(expectedDestinations);

    fireEvent.click(within(navigation).getByTestId('link-gallery-nav-skills'));
    expect(await screen.findByTestId('button-login')).toBeTruthy();
    fireEvent.click(screen.getByTestId('link-public-gallery'));

    navigation = await screen.findByTestId('gallery-primary-navigation');
    expect(screen.getByRole('heading', { name: 'Find a skill for what you’re building.' })).toBeTruthy();
    expect(within(navigation).getByTestId('link-gallery-nav-gallery').getAttribute('aria-current')).toBe('page');
  });
});
