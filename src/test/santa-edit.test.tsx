import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SantaGroupPage } from '@/features/santa/SantaPages';
import { groupFormValues } from '@/features/santa/group-form';
import { groupRow, type Group } from '@/features/santa/api';
import { groupSchema } from '@/features/santa/schema';

const session = vi.hoisted(() => ({ user: 'owner', status: 'open', update: vi.fn() }));
vi.mock('@/features/app/use-app-user', () => ({ useAppUser: () => ({ user: { id: session.user } }) }));
vi.mock('@/app/language', () => ({ useLocalizedMeta: () => {} }));
vi.mock('@/design-system/effects/confetti', () => ({ useConfetti: () => () => {} }));
vi.mock('@/design-system/3d/GiftReveal', () => ({ GiftReveal: () => null }));
vi.mock('@/features/sharing/SharePanel', () => ({ SharePanel: () => null }));
vi.mock('@tanstack/react-router', () => ({ useNavigate: () => vi.fn(), Link: ({ children }: { children: React.ReactNode }) => <a>{children}</a> }));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'es' } }) }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { from: (table: string) => {
  const data = table === 'ss_groups' ? { ...group, status: session.status } : [];
  const chain = { select: () => chain, eq: () => chain, order: () => chain, retry: () => chain,
    maybeSingle: async () => ({ data, error: null }),
    update: (value: unknown) => { session.update(value); return chain; },
    single: async () => ({ data: { id: 'group-1' }, error: null }),
    then: (resolve: (value: unknown) => unknown) => Promise.resolve({ data, error: null }).then(resolve),
  }; return chain;
}, rpc: async () => ({ data: null, error: null }) } }));

const group: Group = {
  id: 'group-1', owner_id: 'owner', name: 'Winter exchange', status: 'open', celebration_id: null,
  budget_min: 0, budget_max: 25, budget_max_note: null, currency: 'USD', timezone: 'America/New_York',
  exchange_at: '2026-12-25T17:00:00+00:00', signup_deadline: '2026-12-20T23:00:00+00:00',
  join_code: 'EXAMPLE', drawn_at: null, created_at: '2026-12-01T00:00:00Z', updated_at: '2026-12-01T00:00:00Z',
};
afterEach(() => { cleanup(); session.user = 'owner'; session.status = 'open'; session.update.mockClear(); });
function mount() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  render(<QueryClientProvider client={client}><SantaGroupPage id="group-1" /></QueryClientProvider>);
}
describe('Secret Santa organizer editor', () => {
  it('an organizer can edit an open group through the existing update hook', async () => {
    mount(); fireEvent.click(await screen.findByRole('button', { name: 'edit.open' }));
    fireEvent.change(screen.getByLabelText('create.name'), { target: { value: 'Updated exchange' } });
    fireEvent.click(screen.getByRole('button', { name: 'edit.save' }));
    await waitFor(() => expect(session.update).toHaveBeenCalledWith(expect.objectContaining({ name: 'Updated exchange', exchange_at: '2026-12-25T17:00:00.000Z', budget_min: 0 })));
  });
  it('preserves main support for editing after the draw without drawing again', async () => {
    session.status = 'drawn'; mount(); await screen.findByRole('heading', { name: 'Winter exchange' });
    fireEvent.click(screen.getByRole('button', { name: 'edit.open' }));
    fireEvent.change(screen.getByLabelText('create.name'), { target: { value: 'Updated drawn exchange' } });
    fireEvent.click(screen.getByRole('button', { name: 'edit.save' }));
    await waitFor(() => expect(session.update).toHaveBeenCalledWith(expect.objectContaining({ name: 'Updated drawn exchange' })));
  });
  it('does not offer group editing to a participant', async () => {
    session.user = 'participant'; mount(); await screen.findByRole('heading', { name: 'Winter exchange' });
    expect(screen.queryByRole('button', { name: 'edit.open' })).toBeNull(); expect(session.update).not.toHaveBeenCalled();
  });
  it('retains the existing budget and deadline constraints in the editor', () => {
    const values = groupFormValues(group);
    expect(groupSchema.safeParse({ ...values, budget_min: '30', budget_max: '25' }).success).toBe(false);
    expect(groupSchema.safeParse({ ...values, deadline_date: '2026-12-26' }).success).toBe(false);
  });
  it('round trips dates in the group timezone and preserves a zero budget', () => {
    const values = groupFormValues(group);
    expect(values.exchange_time).toBe('12:00'); expect(values.deadline_time).toBe('18:00'); expect(values.budget_min).toBe('0');
    expect(groupRow(values).exchange_at).toBe('2026-12-25T17:00:00.000Z');
    expect(groupRow(values).signup_deadline).toBe('2026-12-20T23:00:00.000Z');
  });
});