import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { forwardRef, useImperativeHandle } from 'react';
import type { GameCenterProps } from '@/design-system/3d/GameCenterScene';
import type { GcCommand } from '@/design-system/3d/game-center-protocol';
import type { WeGame } from '@/features/elephant/rules';

const scene = vi.hoisted(() => ({ props: null as GameCenterProps | null, send: vi.fn(), level: 'full', wide: true, reduced: false, n: 0 }));
vi.mock('@/design-system/effects/effects-provider', () => ({ useEffects: () => ({ level: scene.level, ready: true }) }));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string, args?: { value?: number }) => `${key}${args?.value ?? ''}` }) }));
vi.mock('@/features/billing/access', () => ({ useBillingAccess: () => ({ data: { premium: true } }) }));
vi.mock('@/design-system/3d/GameCenterScene', () => ({ GameCenterScene: forwardRef(function FakeScene(props: GameCenterProps, ref) {
  scene.props = props; useImperativeHandle(ref, () => ({ send: scene.send })); return <div data-testid="mock-scene" />;
}) }));
import { VariantDisplay } from '@/features/elephant/VariantDisplay';

const game: WeGame = { id: 'isolated', name: 'Not sent to scene', mode: 'magic_dice', status: 'playing', version: 3, last_twist: null,
  join_code: null, screen_code: null, budget_min: null, budget_max: null, currency: 'USD', max_players: 4, gift_count: 4, max_steals: 2,
  turn_seconds: 60, final_swap: true, order_mode: 'random', current_player_id: null, turn_deadline: null, paused_from: null, paused_remaining_ms: null,
  last_steal_gift: null, last_steal_from: null, last_steal_by: null };
const outcome: WeGame = { ...game, version: 4, last_twist: { mode: 'magic_dice', value: 4, effect: 'mystery', gift: 9, seq: 1 } };
beforeEach(() => {
  scene.level = 'full'; scene.wide = true; scene.reduced = false; scene.props = null; scene.n = 0;
  scene.send.mockImplementation((command: GcCommand) => ({ channel: 'joygather', ...command, id: `test-${++scene.n}`, seq: scene.n }));
  vi.spyOn(window, 'matchMedia').mockImplementation(query => ({ matches: query.includes('min-width') ? scene.wide : scene.reduced, media: query, onchange: null,
    addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {}, dispatchEvent: () => true }));
});
afterEach(() => { cleanup(); scene.send.mockReset(); vi.restoreAllMocks(); vi.useRealTimers(); });
const ready = () => act(() => scene.props?.onReady?.({ event: 'ready', version: '1.1', components: ['MagicDice'], types: ['dice'] }));
const framed = () => act(() => scene.props?.onEvent?.({ event: 'animationDone', type: 'show', id: 'test-1', seq: 1 }));

describe('White Elephant display adapter integration (mock scene, not end-to-end)', () => {
  it('frames after ready, sends a new exact result once, and accepts only its matching completion', () => {
    const view = render(<VariantDisplay g={game} tv />); ready();
    expect(scene.send).toHaveBeenCalledWith({ type: 'show', payload: { component: 'MagicDice' } });
    framed(); view.rerender(<VariantDisplay g={outcome} tv />);
    expect(scene.send).toHaveBeenLastCalledWith({ type: 'dice', payload: { value: 4 } });
    act(() => scene.props?.onEvent?.({ event: 'animationDone', type: 'dice', id: 'wrong', seq: 2 }));
    expect(screen.getByTestId('variant-scene')).toHaveAttribute('data-phase', 'animating');
    act(() => scene.props?.onEvent?.({ event: 'animationDone', type: 'dice', id: 'test-2', seq: 2 }));
    expect(screen.getByTestId('variant-scene')).toHaveAttribute('data-phase', 'finished');
    view.rerender(<VariantDisplay g={{ ...outcome }} tv />); ready();
    expect(scene.send.mock.calls.filter(([c]) => (c as GcCommand).type === 'dice')).toHaveLength(1);
  });
  it('reload baseline is visible but never animated', () => {
    render(<VariantDisplay g={outcome} tv />); ready(); framed();
    expect(scene.send.mock.calls.filter(([c]) => (c as GcCommand).type === 'dice')).toHaveLength(0);
    expect(screen.getByTestId('variant-result')).toHaveAttribute('data-outcome-seq', '1');
  });
  it('falls back when framing or an animation times out without changing the result', () => {
    vi.useFakeTimers(); render(<VariantDisplay g={outcome} tv />); ready();
    act(() => vi.advanceTimersByTime(12000));
    expect(screen.queryByTestId('mock-scene')).toBeNull();
    expect(screen.getByTestId('variant-result')).toHaveAttribute('data-game-version', '4');
  });
  it('never blocks the result when loading fails', () => {
    render(<VariantDisplay g={outcome} tv />); act(() => scene.props?.onUnavailable?.());
    expect(screen.queryByTestId('mock-scene')).toBeNull(); expect(screen.getByTestId('variant-result')).toHaveAttribute('data-outcome-seq', '1');
  });
  it('an unfinished roll times out without retrying or selecting another result', () => {
    vi.useFakeTimers(); const view = render(<VariantDisplay g={game} tv />); ready(); framed();
    view.rerender(<VariantDisplay g={outcome} tv />);
    expect(scene.send).toHaveBeenLastCalledWith({ type: 'dice', payload: { value: 4 } });
    act(() => vi.advanceTimersByTime(12000));
    expect(screen.getByTestId('variant-scene')).toHaveAttribute('data-phase', 'fallback');
    expect(scene.send.mock.calls.filter(([c]) => (c as GcCommand).type === 'dice')).toHaveLength(1);
    expect(screen.getByTestId('variant-result')).toHaveAttribute('data-outcome-seq', '1');
  });
  it.each(['soft', 'minimal', 'mobile', 'reduced'])('keeps %s in drawn mode', setting => {
    scene.level = setting === 'soft' || setting === 'minimal' ? setting : 'full'; scene.wide = setting !== 'mobile'; scene.reduced = setting === 'reduced';
    render(<VariantDisplay g={outcome} tv />); expect(screen.queryByTestId('mock-scene')).toBeNull(); expect(scene.send).not.toHaveBeenCalled();
  });
  it('mystery gifts and left/right story never send doors or invented outcomes', () => {
    const view = render(<VariantDisplay g={{ ...outcome, mode: 'mystery_gifts', last_twist: { ...outcome.last_twist, mode: 'mystery_gifts', value: null, gift: 9, seq: 1, effect: 'mystery' } }} tv />);
    expect(screen.queryByTestId('mock-scene')).toBeNull();
    view.rerender(<VariantDisplay g={{ ...outcome, mode: 'left_right_story', last_twist: { mode: 'left_right_story', value: null, gift: null, seq: 2, effect: 'pass_left' } }} tv />);
    expect(scene.send).not.toHaveBeenCalled();
  });
});