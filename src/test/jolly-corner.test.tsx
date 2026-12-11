import { cleanup, render } from '@testing-library/react';
import { forwardRef, useImperativeHandle } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { WeSnapshot } from '@/features/elephant/rules';
const mock = vi.hoisted(() => ({ play: vi.fn(), level: 'full', ready: true, reduced: false }));
vi.mock('@/design-system/effects/effects-provider', () => ({ useEffects: () => ({ level: mock.level, ready: mock.ready }) }));
vi.mock('@/design-system/3d/JollyScene', () => ({ JollyScene: forwardRef(function Scene(_, ref) { useImperativeHandle(ref, () => ({ play: mock.play })); return null; }) }));
import { JollyCorner } from '@/features/elephant/JollyCorner';
const base: WeSnapshot = { server_now: '', me: null, events: [], gifts: [], players: [], game: { id: 'temporary', status: 'lobby', version: 1 } as WeSnapshot['game'] };
beforeEach(() => { sessionStorage.clear(); mock.play.mockReset(); mock.level = 'full'; mock.ready = true; mock.reduced = false;
  vi.spyOn(window, 'matchMedia').mockImplementation(query => ({ matches: mock.reduced, media: query, onchange: null, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {}, dispatchEvent: () => true })); });
afterEach(() => { cleanup(); vi.restoreAllMocks(); });
describe('Jolly snapshot reactions (mock scene, not end-to-end)', () => {
  it('greets once in the initial lobby and does not repeat on refresh', () => {
    const view = render(<JollyCorner snap={base} />); expect(mock.play).toHaveBeenCalledWith('wave');
    view.rerender(<JollyCorner snap={{ ...base }} />); expect(mock.play).toHaveBeenCalledTimes(1);
    view.unmount(); render(<JollyCorner snap={base} />); expect(mock.play).toHaveBeenCalledTimes(1);
  });
  it('waits for effects hydration and then retains the initial greeting', () => {
    mock.ready = false; const view = render(<JollyCorner snap={base} />); expect(mock.play).not.toHaveBeenCalled();
    mock.ready = true; view.rerender(<JollyCorner snap={base} />); expect(mock.play).toHaveBeenCalledWith('wave');
  });
  it('reacts once to a player joining and ignores old snapshots', () => {
    const view = render(<JollyCorner snap={base} />); mock.play.mockClear();
    const joined = { ...base, game: { ...base.game, version: 2 }, players: [{ id: 'p', name: 'Example', seat: null, connected: true }] };
    view.rerender(<JollyCorner snap={joined} />); expect(mock.play).toHaveBeenCalledTimes(1); expect(mock.play).toHaveBeenCalledWith('wave');
    view.rerender(<JollyCorner snap={base} />); view.rerender(<JollyCorner snap={joined} />); expect(mock.play).toHaveBeenCalledTimes(1);
  });
  it.each(['minimal', 'reduced'])('does not send movements with %s', mode => {
    mock.level = mode === 'minimal' ? 'minimal' : 'full'; mock.reduced = mode === 'reduced';
    const view = render(<JollyCorner snap={base} />); view.rerender(<JollyCorner snap={{ ...base, game: { ...base.game, status: 'finished', version: 2 } }} />); expect(mock.play).not.toHaveBeenCalled();
  });
  it('does not play historical victory when loading an already finished game', () => {
    render(<JollyCorner snap={{ ...base, game: { ...base.game, status: 'finished' } }} />); expect(mock.play).not.toHaveBeenCalled();
  });
});