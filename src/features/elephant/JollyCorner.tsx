import { useEffect, useRef } from "react";
import { JollyScene, type JollyHandle } from "@/design-system/3d/JollyScene";
import { jollyReaction } from "@/design-system/3d/jolly-protocol";
import { useEffects } from "@/design-system/effects/effects-provider";
import { isEnabled } from "@/lib/flags";
import type { WeSnapshot } from "./rules";

/** Big-screen mascot behind spline_jolly. Reads server snapshots only; never writes or delays game state. */
export function JollyCorner({ snap }: { snap: WeSnapshot }) {
  const { level, ready } = useEffects();
  const ref = useRef<JollyHandle>(null);
  const prev = useRef<WeSnapshot | null>(null);
  useEffect(() => {
    if (!ready) return;
    if (level === "minimal" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) { prev.current = snap; return; }
    const baseline = prev.current;
    let r = jollyReaction(baseline, snap);
    if (!baseline || baseline.game.id !== snap.game.id) {
      const key = `jg-jolly-greeted:${snap.game.id}`;
      // Only a first lobby visit greets. Refresh/reconnect never replays past game events.
      try { if (snap.game.status === "lobby" && !sessionStorage.getItem(key)) { r = "wave"; sessionStorage.setItem(key, "1"); } } catch { /* No durable greeting when storage is blocked. */ }
    }
    if (baseline?.game.id === snap.game.id && snap.game.version < baseline.game.version) return;
    prev.current = snap;
    if (!r) return;
    ref.current?.play(r);
  }, [snap, ready, level]);
  if (!isEnabled("spline_jolly") || level === "minimal") return null;
  return (
    <div aria-hidden className="pointer-events-none absolute bottom-[2vh] left-[2vh] z-10 w-[14vw] max-w-56">
      <JollyScene ref={ref} fallback="silent" />
    </div>
  );
}
