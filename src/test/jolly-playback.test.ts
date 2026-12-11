import { describe, expect, it, vi } from 'vitest';
import { JollyPlayback } from '@/design-system/3d/jolly-playback';
import type { JollyOutgoing } from '@/design-system/3d/jolly-protocol';

describe('Jolly bounded playback', () => {
  it('keeps a reaction before ready and sends it once despite repeated ready', () => {
    const send = vi.fn(); const queue = new JollyPlayback(send);
    queue.request('wave'); expect(send).not.toHaveBeenCalled(); queue.setReady(true); queue.setReady(true);
    expect(send).toHaveBeenCalledTimes(1); expect(send).toHaveBeenLastCalledWith(expect.objectContaining({ type: 'play', name: 'wave' }));
  });
  it('keeps only the latest pertinent reaction, preserving victory', () => {
    const messages: JollyOutgoing[] = []; const queue = new JollyPlayback(message => messages.push(message));
    queue.request('wave'); queue.request('giftOpen'); queue.request('steal'); queue.setReady(true);
    expect(messages).toHaveLength(1); expect(messages[0]).toMatchObject({ name: 'steal' });
    queue.request('dance'); queue.request('victory'); queue.request('wave');
    const active = messages[0]; if (!active || !('id' in active)) throw new Error('missing active command');
    expect(queue.finish('wrong')).toBe(false); expect(messages).toHaveLength(1);
    expect(queue.finish(active.id)).toBe(true); expect(messages).toHaveLength(2); expect(messages[1]).toMatchObject({ name: 'victory' });
  });
  it('expires pending reactions and never replays interrupted commands on reconnect', () => {
    let now = 0; const send = vi.fn(); const queue = new JollyPlayback(send, () => now);
    queue.request('wave'); now = 15001; queue.setReady(true); expect(send).not.toHaveBeenCalled();
    queue.request('giftOpen'); expect(send).toHaveBeenCalledTimes(1); queue.setReady(false); queue.setReady(true); expect(send).toHaveBeenCalledTimes(1);
  });
  it('clear prevents delayed playback after failure or motion suppression', () => {
    const send = vi.fn(); const queue = new JollyPlayback(send); queue.request('wave'); queue.clear(); queue.setReady(true); expect(send).not.toHaveBeenCalled();
  });
  it('timeout/rejection cancels backlog but does not disable future fresh reactions', () => {
    const send = vi.fn(); const queue = new JollyPlayback(send); queue.setReady(true); queue.request('wave'); queue.request('steal'); queue.cancel();
    expect(send).toHaveBeenCalledTimes(1); queue.request('victory'); expect(send).toHaveBeenCalledTimes(2); expect(send).toHaveBeenLastCalledWith(expect.objectContaining({ name: 'victory' }));
  });
});