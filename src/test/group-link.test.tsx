import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GroupInvitePage } from '@/features/invite/GroupInvitePage';
import { GroupLinkPanel } from '@/features/celebrations/GroupLinkPanel';
import { groupRsvpSchema } from '@/features/celebrations/schema';

const GROUP = 'a'.repeat(48);
const PERSONAL = 'b'.repeat(64);
const db = vi.hoisted(() => ({
  rpc: vi.fn(),
  link: null as null | { token: string; active: boolean; max_plus_ones: number; max_guests: number | null; used: number },
  submitResult: { result: 'ok', token: 'b'.repeat(64) } as Record<string, string>,
}));

vi.mock('@/design-system/effects/confetti', () => ({ useConfetti: () => () => {} }));
vi.mock('@/features/sharing/SharePanel', () => ({ SharePanel: ({ url }: { url: string }) => <p data-testid="share-url">{url}</p> }));
vi.mock('@tanstack/react-router', () => ({
  Link: ({ children, params }: { children: React.ReactNode; params?: { token?: string } }) => <a href={params?.token ? `/i/${params.token}` : '/'}>{children}</a>,
}));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'es' } }) }));
vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    rpc: async (name: string, args: Record<string, unknown>) => {
      db.rpc(name, args);
      if (name === 'get_group_invitation') return { data: {
        celebration: { title: 'Posada', celebration_type: 'christmas_party', starts_at: '2027-12-20T23:00:00Z', timezone: 'America/New_York',
          location_kind: 'in_person', location_text: 'Casa', location_url: null, description: null, cover_path: null, dress_code: null, agenda: [] },
        design: null, max_plus_ones: 2, full: false }, error: null };
      if (name === 'submit_group_rsvp') return { data: db.submitResult, error: null };
      if (name === 'gl_status') return { data: db.link, error: null };
      if (name === 'gl_create') { db.link = { token: 'c'.repeat(48), active: true, max_plus_ones: 0, max_guests: null, used: 0 }; return { data: db.link.token, error: null }; }
      return { data: null, error: null };
    },
  },
}));

afterEach(() => { cleanup(); db.rpc.mockClear(); db.link = null; db.submitResult = { result: 'ok', token: PERSONAL }; localStorage.clear(); });
const wrap = (ui: React.ReactNode) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
};

describe('group link: public page', () => {
  it('a visitor replies with their name and gets their personal link', async () => {
    wrap(<GroupInvitePage token={GROUP} />);
    await screen.findByRole('heading', { name: 'Posada' });
    fireEvent.change(screen.getByLabelText('groupInvite.name'), { target: { value: 'Ana Pérez' } });
    fireEvent.click(screen.getByRole('button', { name: 'rsvp.submit' }));
    await screen.findByText('groupInvite.repliedTitle');
    expect(db.rpc).toHaveBeenCalledWith('submit_group_rsvp', expect.objectContaining({ _token: GROUP, _name: 'Ana Pérez', _status: 'yes' }));
    expect(screen.getByRole('link', { name: 'groupInvite.openPersonal' })).toHaveAttribute('href', `/i/${PERSONAL}`);
    expect(localStorage.getItem(`jg-group-reply:${GROUP}`)).toBe(PERSONAL);
  });

  it('reopening the group link on the same device shows the earlier reply instead of a new form', async () => {
    localStorage.setItem(`jg-group-reply:${GROUP}`, PERSONAL);
    wrap(<GroupInvitePage token={GROUP} />);
    await screen.findByText('groupInvite.repliedTitle');
    expect(screen.queryByLabelText('groupInvite.name')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'groupInvite.another' }));
    expect(screen.getByLabelText('groupInvite.name')).toBeInTheDocument();
  });

  it('a name already used through the link is explained, not duplicated', async () => {
    db.submitResult = { result: 'taken' };
    wrap(<GroupInvitePage token={GROUP} />);
    await screen.findByRole('heading', { name: 'Posada' });
    fireEvent.change(screen.getByLabelText('groupInvite.name'), { target: { value: 'Ana' } });
    fireEvent.click(screen.getByRole('button', { name: 'rsvp.submit' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('groupInvite.taken');
    expect(localStorage.getItem(`jg-group-reply:${GROUP}`)).toBeNull();
  });

  it('the form requires a name', () => {
    const base = { status: 'yes', plus_ones: '0', dietary_notes: '', bringing: '', message: '', email: '', phone: '' };
    expect(groupRsvpSchema.safeParse({ ...base, name: '  ' }).success).toBe(false);
    expect(groupRsvpSchema.safeParse({ ...base, name: 'Ana', email: 'no-at' }).success).toBe(false);
    expect(groupRsvpSchema.safeParse({ ...base, name: 'Ana' }).success).toBe(true);
  });
});

describe('group link: host panel', () => {
  it('creates the link and then shows it ready to share', async () => {
    wrap(<GroupLinkPanel celebrationId="cel-1" title="Posada" />);
    fireEvent.click(await screen.findByRole('button', { name: 'groupLink.create' }));
    await waitFor(() => expect(db.rpc).toHaveBeenCalledWith('gl_create', { _celebration_id: 'cel-1' }));
    expect(await screen.findByTestId('share-url')).toHaveTextContent(`/g/${'c'.repeat(48)}`);
  });

  it('a link that is off is not offered for sharing', async () => {
    db.link = { token: 'c'.repeat(48), active: false, max_plus_ones: 0, max_guests: null, used: 4 };
    wrap(<GroupLinkPanel celebrationId="cel-1" title="Posada" />);
    await screen.findByText('groupLink.offBody');
    expect(screen.queryByTestId('share-url')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'groupLink.turnOn' }));
    await waitFor(() => expect(db.rpc).toHaveBeenCalledWith('gl_update', expect.objectContaining({ _celebration_id: 'cel-1', _active: true })));
  });
});
