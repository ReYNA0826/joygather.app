import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { isPreviewHost, publicUrl, SITE_URL } from '@/lib/site';

const rpc = vi.hoisted(() => ({ calls: [] as { fn: string; args: unknown }[], next: [] as ({ data: unknown; error: { message: string } | null })[] }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { rpc: async (fn: string, args: unknown) => {
  rpc.calls.push({ fn, args });
  return (rpc.next.length > 1 ? rpc.next.shift() : rpc.next[0]) ?? { data: null, error: null };
} } }));
vi.mock('@/features/elephant/JollyCorner', () => ({ JollyCorner: () => null }));
vi.mock('@/features/elephant/Board', () => ({
  GiftBoard: () => <div>board</div>, TimerBadge: () => null, nameOf: () => 'Ana', useRemaining: () => 0,
}));
vi.mock('react-i18next', async (orig) => ({ ...(await orig<typeof import('react-i18next')>()), useTranslation: () => ({ t: (k: string) => k, i18n: { language: 'es' } }) }));

import { ScreenPage } from '@/features/elephant/ScreenPage';

const ok = (status = 'lobby') => ({ data: { server_now: new Date().toISOString(), game: { status, name: 'Oficina', join_code: 'ABC123', turn_seconds: 60, current_player_id: null }, players: [], gifts: [] }, error: null });
const fail = { data: null, error: { message: 'HTTP 503' } };
const mount = () => render(<QueryClientProvider client={new QueryClient()}><ScreenPage code="SCREEN1" /></QueryClientProvider>);

afterEach(() => { cleanup(); rpc.calls = []; rpc.next = []; });

describe('big-screen links open without a Lovable sign-in', () => {
  it('sends links made on a private Lovable preview to joygather.app (same backend and data)', () => {
    const origin = 'https://c793f54c-bc8d-440a-aa9d-4ec5baafaee9.lovableproject.com';
    expect(publicUrl('/we/screen/X?lang=en', { hostname: new URL(origin).hostname, origin })).toBe(`${SITE_URL}/we/screen/X?lang=en`);
    expect(isPreviewHost('id-preview-1--c793f54c-bc8d-440a-aa9d-4ec5baafaee9.lovable.app')).toBe(true);
    expect(isPreviewHost('x.lovableproject-dev.com')).toBe(true);
  });
  it('never trusts look-alike hosts and sends production to joygather.app', () => {
    for (const host of ['lovableproject.com.evil.com', 'evillovable.app', 'lovable.app', 'joygather.app', 'www.joygather.app']) expect(isPreviewHost(host)).toBe(false);
    expect(publicUrl('/we/screen/X', { hostname: 'lovableproject.com.evil.com', origin: 'https://lovableproject.com.evil.com' })).toBe(`${SITE_URL}/we/screen/X`);
  });
});

describe('big-screen states', () => {
  it('reads only through we_screen with the screen code', async () => {
    rpc.next = [ok()];
    mount();
    expect(await screen.findByText('board')).toBeTruthy();
    expect(rpc.calls[0]).toEqual({ fn: 'we_screen', args: { _code: 'SCREEN1' } });
  });
  it('shows "invalid link" only when the server returns no game', async () => {
    rpc.next = [{ data: null, error: null }];
    mount();
    expect(await screen.findByText('screen.invalid')).toBeTruthy();
    expect(screen.queryByText('screen.retry')).toBeNull();
  });
  it('a failed request offers Retry instead of "invalid", and a successful retry shows the screen', async () => {
    rpc.next = [fail, fail, ok()];
    mount();
    expect(await screen.findByText('screen.loadError', {}, { timeout: 4000 })).toBeTruthy();
    expect(screen.queryByText('screen.invalid')).toBeNull();
    fireEvent.click(screen.getByText('screen.retry'));
    expect(await screen.findByText('board')).toBeTruthy();
  });
  it('flags the last snapshot as out of date when a later refresh fails', async () => {
    rpc.next = [ok(), fail];
    mount();
    expect(await screen.findByText('board')).toBeTruthy();
    expect(await screen.findByText('screen.stale', {}, { timeout: 8000 })).toBeTruthy();
    expect(screen.getByRole('alert').textContent).toContain('screen.retry');
  }, 10000);
});
