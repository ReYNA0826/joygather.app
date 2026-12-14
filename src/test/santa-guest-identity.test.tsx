import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SantaGuestPage } from '@/features/santa/GuestPages';

const TOKEN = 'a'.repeat(36);
const OTHER = 'b'.repeat(36);
const view = {
  group: {
    name: 'Team exchange', status: 'drawn', join_code: 'EXAMPLE', budget_min: null, budget_max: null, budget_max_note: null,
    currency: 'USD', exchange_at: null, signup_deadline: null, timezone: 'America/New_York',
  },
  me: 'Nancy', names: ['Nancy', 'Angelica'], wishlist: [], receiver: { name: 'Angelica', wishlist: [] },
};

vi.mock('@/app/language', () => ({ useLocalizedMeta: () => {} }));
vi.mock('@/design-system/effects/confetti', () => ({ useConfetti: () => () => {} }));
vi.mock('@/design-system/3d/GiftReveal', () => ({ GiftReveal: ({ fallbackContent }: { fallbackContent: React.ReactNode }) => <div>{fallbackContent}</div> }));
vi.mock('@/features/sharing/SharePanel', () => ({ SharePanel: () => null }));
vi.mock('@tanstack/react-router', () => ({ useNavigate: () => vi.fn(), Link: ({ children }: { children: React.ReactNode }) => <a>{children}</a> }));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'es' } }) }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { rpc: async () => ({ data: view, error: null }) } }));

afterEach(() => { cleanup(); localStorage.clear(); });
function mount(token = TOKEN) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  render(<QueryClientProvider client={client}><SantaGuestPage token={token} isNew={false} /></QueryClientProvider>);
}

describe('Secret Santa guest link: identity question', () => {
  it('asks who is opening the link and shows nothing personal before the answer', async () => {
    mount();
    await screen.findByRole('heading', { name: 'guest.identityTitle' });
    expect(screen.queryByText('Angelica')).toBeNull();
    expect(screen.queryByText('reveal.title')).toBeNull();
    expect(screen.queryByText('wishlist.mine')).toBeNull();
    expect(localStorage.getItem('jg-santa-guest:EXAMPLE')).toBeNull();
  });

  it('a person who says "not me" never sees the draw and the phone does not keep the link', async () => {
    mount();
    fireEvent.click(await screen.findByRole('button', { name: 'guest.identityNo' }));
    await screen.findByRole('heading', { name: 'guest.notYoursTitle' });
    expect(screen.queryByText('Angelica')).toBeNull();
    expect(localStorage.getItem('jg-santa-guest:EXAMPLE')).toBeNull();
  });

  it('after confirming, the draw is shown and the phone remembers the link without asking again', async () => {
    mount();
    fireEvent.click(await screen.findByRole('button', { name: 'guest.identityYes' }));
    await screen.findByText('reveal.title');
    expect(screen.getByText('Angelica')).toBeTruthy();
    expect(localStorage.getItem('jg-santa-guest:EXAMPLE')).toBe(TOKEN);
    cleanup();
    mount();
    await screen.findByText('reveal.title');
    expect(screen.queryByRole('heading', { name: 'guest.identityTitle' })).toBeNull();
  });

  it('confirming one link does not unlock a different link on the same phone', async () => {
    mount();
    fireEvent.click(await screen.findByRole('button', { name: 'guest.identityYes' }));
    await screen.findByText('reveal.title');
    cleanup();
    mount(OTHER);
    await screen.findByRole('heading', { name: 'guest.identityTitle' });
    expect(screen.queryByText('reveal.title')).toBeNull();
  });
});
