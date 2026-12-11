import { describe, expect, it, vi } from 'vitest';
import { OrderedDraft } from '@/lib/ordered-draft';

function deferred() {
  let resolve = () => {};
  const promise = new Promise<void>(r => { resolve = r; });
  return { promise, resolve };
}
describe('Ordered editor writes', () => {
  it('does not start a newer write before an older response completes', async () => {
    const first = deferred();
    const writes: string[] = [];
    const draft = new OrderedDraft('initial', async value => { writes.push(value); if (value === 'old') await first.promise; });
    draft.update('old'); const old = draft.flush();
    await Promise.resolve(); await Promise.resolve();
    draft.update('new'); const latest = draft.flush();
    expect(writes).toEqual(['old']);
    first.resolve(); await old;
    await latest;
    expect(writes).toEqual(['old', 'new']);
    expect(draft.value).toBe('new'); expect(draft.dirty).toBe(false);
  });
  it('an old response cannot mark a more recent unsaved design as saved', async () => {
    const slow = deferred();
    const draft = new OrderedDraft('initial', () => slow.promise);
    draft.update('old'); const save = draft.flush();
    draft.update('latest'); slow.resolve(); await save;
    expect(draft.value).toBe('latest'); expect(draft.dirty).toBe(true);
  });
  it('publication saves its exact snapshot before publishing, after older writes', async () => {
    const slow = deferred(); const calls: string[] = [];
    const draft = new OrderedDraft('initial', async value => { calls.push(`save:${value}`); if (value === 'old') await slow.promise; });
    draft.update('old'); const old = draft.flush();
    draft.update('published'); const publish = draft.afterSave(async value => { calls.push(`publish:${value}`); });
    await Promise.resolve(); await Promise.resolve();
    expect(calls).toEqual(['save:old']);
    slow.resolve(); await old; await publish;
    expect(calls).toEqual(['save:old', 'save:published', 'publish:published']);
  });
  it('failed save prevents publication and can be retried without losing the latest value', async () => {
    const write = vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValue(undefined);
    const publish = vi.fn().mockResolvedValue(undefined);
    const draft = new OrderedDraft<string>('initial', write); draft.update('latest');
    await expect(draft.afterSave(publish)).rejects.toThrow('offline');
    expect(publish).not.toHaveBeenCalled(); expect(draft.error).toBe(true); expect(draft.dirty).toBe(true);
    await draft.afterSave(publish);
    expect(write.mock.calls.map(call => call[0])).toEqual(['latest', 'latest']);
    expect(publish).toHaveBeenCalledWith('latest'); expect(draft.error).toBe(false);
  });
  it('leaving drains a last edit made while waiting for a slow response', async () => {
    const slow = deferred(); const writes: string[] = [];
    const draft = new OrderedDraft('initial', async value => { writes.push(value); if (value === 'first') await slow.promise; });
    draft.update('first'); const leave = draft.leave();
    await Promise.resolve(); await Promise.resolve();
    draft.update('last'); slow.resolve(); await leave;
    expect(writes).toEqual(['first', 'last']); expect(draft.dirty).toBe(false);
  });
  it('failed departure stays unsaved until retry succeeds', async () => {
    const write = vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValue(undefined);
    const draft = new OrderedDraft<string>('initial', write); draft.update('last');
    await expect(draft.leave()).rejects.toThrow('offline'); expect(draft.dirty).toBe(true);
    await draft.leave(); expect(draft.dirty).toBe(false);
  });
});