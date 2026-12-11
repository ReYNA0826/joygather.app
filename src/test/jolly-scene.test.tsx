import { act, cleanup, render } from '@testing-library/react';
import { createRef, StrictMode, useEffect } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { JollyHandle } from '@/design-system/3d/JollyScene';
const mock = vi.hoisted(() => ({ post: vi.fn(), phase: 'loading', level: 'full', reduced: false, message: null as null | ((event: MessageEvent, frame: Window) => void) }));
vi.mock('@/design-system/3d/use-spline-frame', () => ({ useSplineFrame: (opts: { onMessage: (event: MessageEvent, frame: Window) => void }) => {
  mock.message = opts.onMessage;
  return { phase: mock.phase, level: mock.level, post: mock.post, boxRef: { current: null }, frameRef: { current: null }, mounted: true, src: null, attempt: 0, retry: vi.fn() };
} }));
import { JollyScene } from '@/design-system/3d/JollyScene';
function event(data: object) {
  const frame = {} as Window; mock.message?.({ origin: window.location.origin, source: frame, data: { channel: 'joygather', ...data } } as MessageEvent, frame);
}
beforeEach(() => {
  mock.phase = 'loading'; mock.level = 'full'; mock.reduced = false; mock.post.mockClear(); vi.useFakeTimers();
  vi.spyOn(window, 'matchMedia').mockImplementation(query => ({ matches: mock.reduced, media: query, onchange: null, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {}, dispatchEvent: () => true }));
});
afterEach(() => { cleanup(); vi.useRealTimers(); vi.restoreAllMocks(); });
describe('Jolly adapter integration with mock frame (not actual Spline)', () => {
  it('keeps a parent-requested initial wave through development effect replay', () => {
    const ref = createRef<JollyHandle>();
    function Parent() { useEffect(() => { ref.current?.play('wave'); }, []); return <JollyScene ref={ref} />; }
    render(<StrictMode><Parent /></StrictMode>); expect(mock.post).not.toHaveBeenCalled();
    act(() => { event({ event: 'ready', animations: ['wave'], missing: [] }); });
    expect(mock.post).toHaveBeenCalledTimes(1); expect(mock.post).toHaveBeenLastCalledWith(expect.objectContaining({ name: 'wave' }));
  });
  it('sends the pre-ready wave exactly once and correlates completion before pending victory', () => {
    const ref = createRef<JollyHandle>(); render(<JollyScene ref={ref} />);
    act(() => { expect(ref.current?.play('wave')).toBe(true); }); expect(mock.post).not.toHaveBeenCalled();
    act(() => { event({ event: 'ready', animations: ['wave','victory'], missing: [] }); });
    expect(mock.post).toHaveBeenCalledTimes(1); const first = mock.post.mock.calls[0]?.[0] as { id: string };
    act(() => { event({ event: 'ready', animations: [], missing: [] }); ref.current?.play('victory'); event({ event: 'animationEnd', name: 'wave', id: 'other' }); });
    expect(mock.post).toHaveBeenCalledTimes(1);
    act(() => { event({ event: 'animationEnd', name: 'wave', id: first.id }); }); expect(mock.post).toHaveBeenCalledTimes(2);
    expect(mock.post).toHaveBeenLastCalledWith(expect.objectContaining({ name: 'victory' }));
  });
  it('timeout drops the backlog and a new reaction can still run', () => {
    mock.phase = 'ready'; const ref = createRef<JollyHandle>(); render(<JollyScene ref={ref} />);
    act(() => { ref.current?.play('wave'); ref.current?.play('steal'); vi.advanceTimersByTime(8001); });
    expect(mock.post).toHaveBeenCalledTimes(1); act(() => { ref.current?.play('victory'); }); expect(mock.post).toHaveBeenCalledTimes(2);
  });
  it.each(['minimal', 'reduced'])('never plays with %s, even on ready', mode => {
    mock.level = mode === 'minimal' ? 'minimal' : 'full'; mock.reduced = mode === 'reduced';
    const ref = createRef<JollyHandle>(); render(<JollyScene ref={ref} />);
    act(() => { expect(ref.current?.play('wave')).toBe(false); event({ event: 'ready' }); }); expect(mock.post).not.toHaveBeenCalled();
  });
});