import type { ReactNode } from 'react';
import { act, cleanup, renderHook } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { agendaQuery, tasksQuery, useDeleteAgenda, useDeleteTask, useUpdateTask } from '@/features/celebrations/api';
import { wishlistQuery, useDeleteWish } from '@/features/santa/api';

const db = vi.hoisted(() => ({ fail: false, empty: false, single: vi.fn() }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { from: () => {
  const result = () => ({ data: db.empty ? null : [], error: db.fail ? { message: 'network failed' } : null });
  const chain = {
    select: () => chain, eq: () => chain, order: () => chain, retry: () => chain, delete: () => chain, update: () => chain,
    single: async () => { db.single(); return db.empty ? { data: null, error: { message: 'zero rows' } } : result(); },
    then: (resolve: (value: ReturnType<typeof result>) => unknown) => Promise.resolve(result()).then(resolve),
  };
  return chain;
} } }));

afterEach(() => { cleanup(); db.fail = false; db.empty = false; db.single.mockClear(); });
describe('Agenda, tasks and wishlist failures', () => {
  it.each([
    ['agenda', (client: QueryClient) => client.fetchQuery({ ...agendaQuery('celebration-1'), retry: false })],
    ['tasks', (client: QueryClient) => client.fetchQuery({ ...tasksQuery('celebration-1'), retry: false })],
    ['wishlist', (client: QueryClient) => client.fetchQuery({ ...wishlistQuery('participant-1'), retry: false })],
  ] as const)('%s query distinguishes failure from empty and can be retried', async (_name, fetch) => {
    const client = new QueryClient(); db.fail = true;
    await expect(fetch(client)).rejects.toThrow('network failed');
    db.fail = false;
    expect(await fetch(client)).toEqual([]);
    client.clear();
  });
  it.each(['agenda', 'task-delete', 'task-update', 'wish'] as const)('%s write rejects zero affected rows and supports retry', async kind => {
    const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
    const { result } = renderHook(() => {
      const agenda = useDeleteAgenda('celebration-1'); const taskDelete = useDeleteTask('celebration-1');
      const taskUpdate = useUpdateTask('celebration-1'); const wish = useDeleteWish('participant-1');
      return { run: () => kind === 'agenda' ? agenda.mutateAsync('item-1') : kind === 'task-delete' ? taskDelete.mutateAsync('item-1') : kind === 'task-update' ? taskUpdate.mutateAsync({ id: 'item-1', done: true }) : wish.mutateAsync('item-1') };
    }, { wrapper });
    db.empty = true;
    await act(async () => { await expect(result.current.run()).rejects.toThrow('zero rows'); });
    expect(db.single).toHaveBeenCalledTimes(1);
    db.empty = false;
    await act(async () => { await expect(result.current.run()).resolves.toEqual([]); });
    expect(db.single).toHaveBeenCalledTimes(2);
    client.clear();
  });
});