import { describe, expect, it } from 'vitest';
import { VariantCursor, variantCommand } from '@/features/elephant/variant-scene';
import type { WeTwist } from '@/features/elephant/rules';

const tw = (mode: WeTwist['mode'], value: number | null, seq = 1): WeTwist => ({ mode, value, seq, effect: 'keep', gift: 9 });
describe('White Elephant server outcome adapter', () => {
  it('maps all six dice faces verbatim, and rejects out-of-range values', () => {
    for (let value = 1; value <= 6; value++) expect(variantCommand(tw('magic_dice', value))?.command).toEqual({ type: 'dice', payload: { value } });
    expect(variantCommand(tw('magic_dice', 0))).toBeNull(); expect(variantCommand(tw('magic_dice', 7))).toBeNull();
  });
  it('maps all eight wheel segments 0..7 without shifting the server result', () => {
    for (let segment = 0; segment < 8; segment++) expect(variantCommand(tw('magic_wheel', segment))?.command).toEqual({ type: 'wheel', payload: { segment } });
    expect(variantCommand(tw('magic_wheel', 8))).toBeNull();
  });
  it('never turns a mystery gift number into a door choice or invents a story animation', () => {
    expect(variantCommand(tw('mystery_gifts', 2))).toBeNull(); expect(variantCommand(tw('left_right_story', null))).toBeNull();
  });
  it('does not replay initial, duplicate, reconnect or stale snapshots', () => {
    const cursor = new VariantCursor();
    const state = { id: 'isolated-game', version: 3, last_twist: tw('magic_dice', 4) };
    expect(cursor.observe(state)).toBeNull(); expect(cursor.observe(state)).toBeNull();
    expect(cursor.observe({ ...state, version: 4, last_twist: tw('magic_dice', 6, 2) })?.command).toEqual({ type: 'dice', payload: { value: 6 } });
    expect(cursor.observe({ ...state, version: 4, last_twist: tw('magic_dice', 6, 2) })).toBeNull();
    expect(cursor.observe(state)).toBeNull();
    expect(new VariantCursor().observe({ ...state, version: 4, last_twist: tw('magic_dice', 6, 2) })).toBeNull();
  });
});