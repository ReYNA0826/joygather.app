import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Pine sprig drawn from strokes: a curved stem with needles, holly berries and a small gold star. */
function PineSprig({ className, flip = false }: { className?: string; flip?: boolean }) {
  const needles: ReactNode[] = [];
  // Three stems fanning out from the corner; each carries needles on both sides.
  const stems = [
    { x0: 0, y0: 6, x1: 210, y1: 44, n: 26 },
    { x0: 0, y0: 0, x1: 150, y1: 96, n: 20 },
    { x0: 0, y0: 14, x1: 250, y1: 4, n: 28 },
  ];
  stems.forEach((s, si) => {
    const dx = s.x1 - s.x0;
    const dy = s.y1 - s.y0;
    const len = Math.hypot(dx, dy);
    const ux = dx / len;
    const uy = dy / len;
    for (let i = 2; i < s.n; i++) {
      const t = i / s.n;
      const px = s.x0 + dx * t;
      const py = s.y0 + dy * t + Math.sin(t * Math.PI) * 6;
      const l = 22 * (1 - t * 0.55);
      for (const side of [-1, 1]) {
        const ax = ux * 0.75 - uy * side * 0.66;
        const ay = uy * 0.75 + ux * side * 0.66;
        // Rounded so the server and the browser print the same numbers.
        const r = (n: number) => Math.round(n * 10) / 10;
        needles.push(<line key={`${si}-${i}-${side}`} x1={r(px)} y1={r(py)} x2={r(px + ax * l)} y2={r(py + ay * l)} />);
      }
    }
  });
  return (
    <svg viewBox="0 0 270 130" aria-hidden="true" focusable="false" className={cn("festive-sprig", className)} style={flip ? { transform: "scaleX(-1)" } : undefined}>
      <g stroke="var(--pine)" strokeWidth="2.4" strokeLinecap="round" fill="none">{needles}</g>
      <g stroke="var(--pine-light)" strokeWidth="1.2" strokeLinecap="round" fill="none" opacity=".55" transform="translate(1.5 -1.5)">{needles.filter((_, i) => i % 3 === 0)}</g>
      <g>
        <circle cx="62" cy="40" r="7.5" fill="var(--ruby)" /><circle cx="75" cy="49" r="6.5" fill="var(--ruby-deep)" /><circle cx="59" cy="54" r="6" fill="var(--ruby)" />
        <circle cx="59.5" cy="37.5" r="2" fill="var(--ivory)" opacity=".7" /><circle cx="57" cy="52" r="1.6" fill="var(--ivory)" opacity=".6" />
        <circle cx="150" cy="22" r="5.5" fill="var(--ruby)" /><circle cx="160" cy="29" r="4.5" fill="var(--ruby-deep)" />
        <path d="m118 62 3.4 7 7.6 1-5.6 5.2 1.5 7.6-6.9-3.8-6.9 3.8 1.5-7.6-5.6-5.2 7.6-1z" fill="var(--gold)" />
      </g>
    </svg>
  );
}

/**
 * String lights with pine sprigs in the top corners. Purely decorative; bulbs only twinkle at the
 * Full effects level (see `.festive-lights-glow` in styles.css).
 */
export function Garland({ className, sprigs = true }: { className?: string; sprigs?: boolean }) {
  return (
    <div aria-hidden="true" className={cn("festive-garland", className)}>
      <div className="festive-lights" />
      <div className="festive-lights-glow" />
      <div className="festive-lights-glow festive-lights-glow-b" />
      {sprigs && <><PineSprig className="left-0" /><PineSprig className="right-0" flip /></>}
    </div>
  );
}

/** Four-point sparkles scattered behind a block; positions are fixed so server and browser agree. */
const SPARKS: { x: number; y: number; s: number; d: number }[] = [
  { x: 6, y: 18, s: 14, d: 0 }, { x: 18, y: 72, s: 9, d: 1.2 }, { x: 34, y: 8, s: 8, d: 2.1 },
  { x: 52, y: 88, s: 11, d: 0.6 }, { x: 68, y: 14, s: 10, d: 1.7 }, { x: 83, y: 64, s: 15, d: 0.3 },
  { x: 94, y: 28, s: 8, d: 2.6 }, { x: 44, y: 46, s: 7, d: 3.1 },
];
export function Sparkles({ className }: { className?: string }) {
  return (
    <div aria-hidden="true" className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}>
      {SPARKS.map((p, i) => (
        <svg key={i} viewBox="0 0 24 24" className="festive-spark" style={{ left: `${p.x}%`, top: `${p.y}%`, width: p.s, height: p.s, animationDelay: `${p.d}s` } as CSSProperties}>
          <path d="M12 0c1 7 4 10 12 12-8 2-11 5-12 12-1-7-4-10-12-12 8-2 11-5 12-12z" fill="var(--gold-light)" />
        </svg>
      ))}
    </div>
  );
}

/** Thin gold rule with a centre star, used under headings. */
export function GoldDivider({ className }: { className?: string }) {
  return (
    <div aria-hidden="true" className={cn("gold-divider", className)}>
      <span /><svg viewBox="0 0 24 24" width="14" height="14"><path d="M12 0c1 7 4 10 12 12-8 2-11 5-12 12-1-7-4-10-12-12 8-2 11-5 12-12z" fill="var(--gold)" /></svg><span />
    </div>
  );
}
