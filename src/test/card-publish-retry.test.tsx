import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CardEditorPage } from '@/features/cards/CardPages';

const service = vi.hoisted(() => ({ fail: 'publish', rpc: vi.fn() }));
const card = { id: 'card-test', owner_id: 'owner-test', published: null, draft: { template: 'envelope', scheme: 'emerald', accent: 'champagne', category: 'family', title: 'Initial title', message: 'A message', recipient: '', sender: '', mediaPath: '', mediaType: 'image' } };
vi.mock('@/features/cards/CardView', () => ({ CardView: () => null }));
vi.mock('@/features/sharing/SharePanel', () => ({ SharePanel: () => null }));
vi.mock('@/features/cards/cards.functions', () => ({ deleteCard: vi.fn(), duplicateCard: vi.fn(), readSharedCard: vi.fn() }));
vi.mock('@tanstack/react-start', () => ({ useServerFn: (fn: unknown) => fn }));
vi.mock('@tanstack/react-router', () => ({ useNavigate: () => vi.fn(), useBlocker: () => {}, Link: ({ children }: { children: React.ReactNode }) => <a>{children}</a> }));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'es' } }) }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: {
  from: () => { const chain = { select: () => chain, eq: () => chain, order: () => chain, single: async () => ({ data: card, error: null }), then: (resolve: (value: unknown) => unknown) => Promise.resolve({ data: [], error: null }).then(resolve) }; return chain; },
  rpc: async (name: string, args: unknown) => {
    service.rpc(name, args);
    if (service.fail === 'save' && name === 'mc_save' || service.fail === 'publish' && name === 'mc_publish') return { data: null, error: new Error('offline') };
    return { data: name === 'mc_save' ? 'card-test' : 'a'.repeat(64), error: null };
  },
} }));
afterEach(() => { cleanup(); localStorage.clear(); service.rpc.mockClear(); });
describe('Card editor retry uses the failed publish flow', () => {
  it.each(['save', 'publish'])('retries publication after a %s failure, keeping the latest design', async failure => {
    service.fail = failure;
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    client.setQueryData(['cards', 'card-test'], card);
    render(<QueryClientProvider client={client}><CardEditorPage id="card-test" /></QueryClientProvider>);
    fireEvent.change(screen.getByLabelText('titleField'), { target: { value: 'Latest design' } });
    fireEvent.click(screen.getByRole('button', { name: 'publish' }));
    await screen.findByRole('button', { name: 'retry' });
    if (failure === 'save') expect(service.rpc.mock.calls.map(call => call[0])).toEqual(['mc_save']);
    else expect(service.rpc.mock.calls.map(call => call[0])).toEqual(['mc_save', 'mc_publish']);
    service.fail = '';
    fireEvent.click(screen.getByRole('button', { name: 'retry' }));
    await waitFor(() => expect(service.rpc.mock.calls.filter(call => call[0] === 'mc_publish')).toHaveLength(failure === 'save' ? 1 : 2));
    expect(service.rpc.mock.calls.filter(call => call[0] === 'mc_save').at(-1)?.[1]).toEqual(expect.objectContaining({ _draft: expect.objectContaining({ title: 'Latest design' }) }));
  });
});