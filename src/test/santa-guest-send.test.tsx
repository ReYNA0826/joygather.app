import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SantaGroupPage } from '@/features/santa/SantaPages';
import type { Group, Participant } from '@/features/santa/api';

const NANCY = 'a'.repeat(36);
const ANGELICA = 'b'.repeat(36);

vi.mock('@/features/app/use-app-user', () => ({ useAppUser: () => ({ user: { id: 'owner' } }) }));
vi.mock('@/app/language', () => ({ useLocalizedMeta: () => {} }));
vi.mock('@/design-system/effects/confetti', () => ({ useConfetti: () => () => {} }));
vi.mock('@/design-system/3d/GiftReveal', () => ({ GiftReveal: () => null }));
vi.mock('@/features/sharing/SharePanel', () => ({ SharePanel: () => null }));
vi.mock('@tanstack/react-router', () => ({ useNavigate: () => vi.fn(), Link: ({ children }: { children: React.ReactNode }) => <a>{children}</a> }));
vi.mock('react-i18next', () => ({ useTranslation: () => ({
  t: (key: string, opts?: Record<string, unknown>) => (opts && typeof opts['name'] === 'string' ? `${key}|${opts['name']}` : key),
  i18n: { language: 'es' },
}) }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { from: (table: string) => {
  const data = table === 'ss_groups' ? group : table === 'ss_participants' ? participants : [];
  const chain = { select: () => chain, eq: () => chain, order: () => chain, retry: () => chain,
    maybeSingle: async () => ({ data: table === 'ss_groups' ? group : null, error: null }),
    single: async () => ({ data: { id: 'group-1' }, error: null }),
    then: (resolve: (value: unknown) => unknown) => Promise.resolve({ data, error: null }).then(resolve),
  }; return chain;
}, rpc: async (fn: string) => ({ data: fn === 'ss_guest_links' ? { p1: NANCY, p2: ANGELICA } : null, error: null }) } }));

const group: Group = {
  id: 'group-1', owner_id: 'owner', name: 'Team exchange', status: 'drawn', celebration_id: null,
  budget_min: null, budget_max: null, budget_max_note: null, currency: 'USD', timezone: 'America/New_York',
  exchange_at: null, signup_deadline: null, join_code: 'EXAMPLE', drawn_at: '2026-12-13T00:00:00Z',
  created_at: '2026-12-01T00:00:00Z', updated_at: '2026-12-01T00:00:00Z',
};
const participants: Participant[] = [
  { id: 'p1', group_id: 'group-1', user_id: 'g1', display_name: 'Nancy', created_at: '2026-12-02T00:00:00Z' },
  { id: 'p2', group_id: 'group-1', user_id: 'g2', display_name: 'Angelica', created_at: '2026-12-03T00:00:00Z' },
  { id: 'p3', group_id: 'group-1', user_id: 'owner', display_name: 'Owner', created_at: '2026-12-01T00:00:00Z' },
];
afterEach(() => cleanup());
function mount() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  render(<QueryClientProvider client={client}><SantaGroupPage id="group-1" /></QueryClientProvider>);
}
const whatsapp = () => decodeURIComponent(screen.getByRole('link', { name: /share\.whatsapp/ }).getAttribute('href') ?? '');

describe('Secret Santa organizer: sending each guest their own link', () => {
  it('offers "send" only for guests without an account', async () => {
    mount();
    await screen.findByRole('button', { name: 'guest.sendLink Nancy' });
    expect(screen.getByRole('button', { name: 'guest.sendLink Angelica' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'guest.sendLink Owner' })).toBeNull();
  });

  it("the message carries that person's name together with their own link", async () => {
    mount();
    fireEvent.click(await screen.findByRole('button', { name: 'guest.sendLink Nancy' }));
    expect(whatsapp()).toContain('guest.sendMessage|Nancy');
    expect(whatsapp()).toContain(`/santa/me/${NANCY}`);
    expect(whatsapp()).not.toContain(ANGELICA);
  });

  it('opening another row switches to that person: name and link never mix', async () => {
    mount();
    fireEvent.click(await screen.findByRole('button', { name: 'guest.sendLink Nancy' }));
    fireEvent.click(screen.getByRole('button', { name: 'guest.sendLink Angelica' }));
    expect(screen.getAllByRole('link', { name: /share\.whatsapp/ })).toHaveLength(1);
    expect(whatsapp()).toContain('guest.sendMessage|Angelica');
    expect(whatsapp()).toContain(`/santa/me/${ANGELICA}`);
    expect(whatsapp()).not.toContain(NANCY);
  });
});
