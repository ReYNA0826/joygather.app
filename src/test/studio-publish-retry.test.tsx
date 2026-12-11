import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { StudioTab } from '@/features/invitations/StudioTab';
import { normalizeDesign, type InvitationDesign } from '@/features/invitations/design';
import type { Celebration } from '@/features/celebrations/api';

const service = vi.hoisted(() => ({ write: vi.fn() }));
const initial = normalizeDesign({ headline: 'Initial design' });
const celebration: Celebration = {
  id: 'studio-test', owner_id: 'owner-test', title: 'Test celebration', slug: 'test',
  timezone: 'America/New_York', starts_at: '2026-12-25T18:00:00Z',
  created_at: '2026-12-01T00:00:00Z', updated_at: '2026-12-01T00:00:00Z',
  budget_amount: null, budget_currency: 'USD', celebration_type: 'christmas', celebration_type_label: null,
  cover_path: null, description: null, dress_code: null, expected_guests: null,
  location_kind: 'physical', location_text: null, location_url: null,
  privacy: 'private', theme_slug: 'christmas',
};
vi.mock('@/features/invitations/InvitationCard', () => ({ InvitationCard: () => null }));
vi.mock('@tanstack/react-router', () => ({ useBlocker: () => {} }));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'es' } }) }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: {
  from: () => {
    const chain = {
      select: () => chain, eq: () => chain,
      maybeSingle: async () => ({ data: { draft: initial, published: null, published_at: null }, error: null }),
      upsert: (payload: unknown) => service.write(payload),
    };
    return chain;
  },
} }));

function openStudio() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  client.setQueryData(['celebration', celebration.id, 'design'], { draft: initial, published: null, publishedAt: null });
  render(<QueryClientProvider client={client}><StudioTab celebration={celebration} /></QueryClientProvider>);
  return client;
}
function edit(headline: string) {
  fireEvent.change(screen.getByLabelText('fields.headline'), { target: { value: headline } });
}
function sent() {
  return service.write.mock.calls.map(call => call[0] as { draft: InvitationDesign; published?: InvitationDesign });
}
beforeEach(() => { service.write.mockReset(); service.write.mockResolvedValue({ error: null }); });
afterEach(() => { cleanup(); localStorage.clear(); vi.useRealTimers(); });

describe('StudioTab retries only the failed operation', () => {
  it('retries publication after a successful save and failed publish, using the latest design without duplicate sends', async () => {
    service.write.mockResolvedValueOnce({ error: null }).mockResolvedValueOnce({ error: new Error('publish failed') });
    openStudio();
    edit('First design');
    fireEvent.click(screen.getByRole('button', { name: 'publish.action' }));
    await screen.findByRole('button', { name: 'requests.retry' });
    expect(sent().map(payload => Boolean(payload.published))).toEqual([false, true]);

    // Editing can clear the queue error, but must not erase the failed publish intent.
    edit('Latest design');
    let release: ((value: { error: null }) => void) | undefined;
    service.write.mockImplementationOnce(() => new Promise<{ error: null }>(resolve => { release = resolve; }));
    const retry = screen.getByRole('button', { name: 'requests.retry' });
    fireEvent.click(retry);
    fireEvent.click(retry);
    fireEvent.click(screen.getByRole('button', { name: 'publish.action' }));
    await waitFor(() => expect(service.write).toHaveBeenCalledTimes(3));
    expect(sent().at(-1)?.draft.headline).toBe('Latest design');
    await act(async () => { release?.({ error: null }); });
    await waitFor(() => expect(service.write).toHaveBeenCalledTimes(4));
    expect(sent().map(payload => Boolean(payload.published))).toEqual([false, true, false, true]);
    expect(sent().at(-1)?.published?.headline).toBe('Latest design');
    await waitFor(() => expect(screen.queryByRole('button', { name: 'requests.retry' })).not.toBeInTheDocument());
  });

  it('retries the full publish flow when its prerequisite save fails, and never publishes before saving', async () => {
    service.write.mockResolvedValueOnce({ error: new Error('save failed') });
    openStudio();
    edit('Latest design');
    fireEvent.click(screen.getByRole('button', { name: 'publish.action' }));
    const retry = await screen.findByRole('button', { name: 'requests.retry' });
    expect(sent().map(payload => Boolean(payload.published))).toEqual([false]);
    fireEvent.click(retry);
    await waitFor(() => expect(service.write).toHaveBeenCalledTimes(3));
    expect(sent().map(payload => Boolean(payload.published))).toEqual([false, false, true]);
    expect(sent().at(-1)?.published?.headline).toBe('Latest design');
    await waitFor(() => expect(screen.queryByRole('button', { name: 'requests.retry' })).not.toBeInTheDocument());
  });

  it('retries a failed autosave without publishing', async () => {
    vi.useFakeTimers();
    service.write.mockResolvedValueOnce({ error: new Error('autosave failed') });
    openStudio();
    edit('Autosaved design');
    await act(async () => { await vi.advanceTimersByTimeAsync(800); });
    expect(sent().map(payload => Boolean(payload.published))).toEqual([false]);
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'requests.retry' })); });
    expect(service.write).toHaveBeenCalledTimes(2);
    expect(sent().map(payload => Boolean(payload.published))).toEqual([false, false]);
    expect(sent().at(-1)?.draft.headline).toBe('Autosaved design');
    expect(screen.queryByRole('button', { name: 'requests.retry' })).not.toBeInTheDocument();
  });
});