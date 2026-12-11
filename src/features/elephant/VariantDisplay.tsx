import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { GameCenterScene, type GameCenterHandle } from '@/design-system/3d/GameCenterScene';
import type { GcOutgoing } from '@/design-system/3d/game-center-protocol';
import { useEffects } from '@/design-system/effects/effects-provider';
import { DrawnWheel } from '@/features/party/WheelDisplay';
import { flags } from '@/lib/flags';
import type { WeGame, WeTwist } from './rules';
import { VariantCursor, variantCommand, VARIANT_ANIMATION_TIMEOUT_MS } from './variant-scene';
import { TwistText } from './Variants';

function DrawnResult({ tw }: { tw: WeTwist }) {
  const result = variantCommand(tw);
  if (result?.command.type === 'wheel') return <DrawnWheel segment={result.command.payload.segment} zeroBased />;
  if (result?.command.type === 'dice') return <svg viewBox="0 0 100 100" aria-hidden className="mx-auto h-28 w-28"><rect x="5" y="5" width="90" height="90" rx="8" className="fill-ivory stroke-champagne" strokeWidth="3"/><text x="50" y="68" textAnchor="middle" fontSize="52" className="fill-emerald-deep">{result.command.payload.value}</text></svg>;
  return null;
}

/** Static result always stays visible. The scene receives only an exact numeric outcome, never names or gifts. */
export function VariantDisplay({ g, tv = false, stale = false }: { g: WeGame; tv?: boolean; stale?: boolean }) {
  if (!g.mode || g.mode === 'classic') return null;
  return <VariantContent g={g} tv={tv} stale={stale} />;
}

function VariantContent({ g, tv, stale }: { g: WeGame; tv: boolean; stale: boolean }) {
  const { t } = useTranslation('elephant');
  const { level, ready } = useEffects();
  const [eligible, setEligible] = useState(false);
  useEffect(() => {
    const wide = window.matchMedia('(min-width: 768px)');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setEligible(wide.matches && !reduced.matches);
    update(); wide.addEventListener('change', update); reduced.addEventListener('change', update);
    return () => { wide.removeEventListener('change', update); reduced.removeEventListener('change', update); };
  }, []);
  const threeD = tv && !stale && eligible && ready && level === 'full' && flags.spline_game_center && (g.mode === 'magic_dice' || g.mode === 'magic_wheel');
  return <section data-testid="variant-result" data-outcome-seq={g.last_twist?.seq ?? 0} data-game-version={g.version} className="flex min-w-0 flex-wrap items-center gap-4 border-b border-champagne/40 py-[1vh]" aria-live="polite">
    <div className="min-w-0 flex-1">
      <p className={tv ? 'text-[2.2vh] text-champagne' : 'text-sm text-champagne'}>{t(`modes.${g.mode}.name`)}</p>
      {g.last_twist && <TwistText tw={g.last_twist} className={tv ? 'font-heading text-[3.6vh] leading-tight' : 'text-lg'} />}
      {g.mode === 'mystery_gifts' && <p className={tv ? 'text-[2vh] text-muted-foreground' : 'text-sm text-muted-foreground'}>{t('twist.noDoor')}</p>}
    </div>
    <div className={tv ? 'w-[22vh] shrink-0 [&_svg]:h-auto [&_svg]:max-w-full' : 'w-32 shrink-0 [&_svg]:h-auto [&_svg]:max-w-full'}>
      {threeD ? <LiveVariant key={`${g.id}:${g.mode}`} g={g} /> : g.last_twist ? <DrawnResult tw={g.last_twist} /> : null}
    </div>
  </section>;
}

function LiveVariant({ g }: { g: WeGame }) {
  const handle = useRef<GameCenterHandle>(null);
  const cursor = useRef(new VariantCursor());
  const framed = useRef(false);
  const show = useRef<GcOutgoing | null>(null);
  const animation = useRef<GcOutgoing | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [unavailable, setUnavailable] = useState(false);
  const [phase, setPhase] = useState('loading');
  const fail = () => { if (timer.current) clearTimeout(timer.current); animation.current = null; framed.current = false; setUnavailable(true); setPhase('fallback'); };
  useEffect(() => {
    const next = cursor.current.observe(g);
    if (!next || !framed.current || unavailable) return;
    if (animation.current) { fail(); return; }
    const sent = handle.current?.send(next.command);
    if (!sent) { fail(); return; }
    animation.current = sent; setPhase('animating');
    timer.current = setTimeout(fail, VARIANT_ANIMATION_TIMEOUT_MS);
  }, [g.id, g.version, g.last_twist?.seq, unavailable]);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  const tw = g.last_twist;
  const component = g.mode === 'magic_dice' ? 'MagicDice' : 'MagicWheel';
  useEffect(() => {
    if (phase !== 'ready') return;
    show.current = handle.current?.send({ type: 'show', payload: { component } }) ?? null;
    if (!show.current) { fail(); return; }
    timer.current = setTimeout(fail, VARIANT_ANIMATION_TIMEOUT_MS);
  }, [phase, component]);
  if (unavailable) return <div data-testid="variant-scene" data-phase="fallback">{tw && <DrawnResult tw={tw} />}</div>;
  return <div data-testid="variant-scene" data-phase={phase} className="relative">
    <div className={phase === 'animating' || phase === 'finished' ? 'opacity-100' : 'opacity-0'}><GameCenterScene ref={handle} onUnavailable={fail} onReady={() => {
      // A repeated ready must not replay a result or reset the observation baseline.
      framed.current = false;
      setPhase('ready');
    }} onEvent={event => {
      if (event.event === 'rejected') { fail(); return; }
      if (event.event !== 'animationDone') return;
      const pending = event.type === 'show' ? show.current : animation.current;
      if (!pending || event.id !== pending.id || event.seq !== pending.seq) return;
      if (event.type === 'show') { if (timer.current) clearTimeout(timer.current); framed.current = true; show.current = null; setPhase('framed'); }
      else { if (timer.current) clearTimeout(timer.current); animation.current = null; setPhase('finished'); }
    }} /></div>
    {tw && phase !== 'animating' && phase !== 'finished' && <div className="absolute inset-0 flex items-center justify-center"><DrawnResult tw={tw} /></div>}
  </div>;
}

