import type { GcCommand, GcComponent } from '@/design-system/3d/game-center-protocol';
import type { WeGame, WeTwist } from './rules';

/** Exact server values only: gift numbers are not door choices. */
export function variantCommand(tw: WeTwist): { component: GcComponent; command: GcCommand } | null {
  const value = tw.value;
  if (value === null || !Number.isInteger(value)) return null;
  if (tw.mode === 'magic_dice' && value >= 1 && value <= 6)
    return { component: 'MagicDice', command: { type: 'dice', payload: { value } } };
  if (tw.mode === 'magic_wheel' && value >= 0 && value <= 7)
    return { component: 'MagicWheel', command: { type: 'wheel', payload: { segment: value } } };
  return null;
}

/** First snapshot is a baseline, never a new roll. Observations are consumed even when 3D is unavailable. */
export class VariantCursor {
  private game: string | null = null;
  private version = -1;
  private seq = -1;
  observe(g: Pick<WeGame, 'id' | 'version' | 'last_twist'>): ReturnType<typeof variantCommand> {
    const seq = g.last_twist?.seq ?? 0;
    if (this.game !== g.id) {
      this.game = g.id; this.version = g.version; this.seq = seq; return null;
    }
    if (g.version < this.version || seq <= this.seq) return null;
    const newer = g.version > this.version;
    this.version = g.version; this.seq = seq;
    return newer && g.last_twist ? variantCommand(g.last_twist) : null;
  }
}

export const VARIANT_ANIMATION_TIMEOUT_MS = 12_000;