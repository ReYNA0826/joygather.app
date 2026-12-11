import { useCallback } from "react";
import { useEffects } from "./effects-provider";

const PIECES = 60;

function burst(origin?: { x: number; y: number }) {
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  Object.assign(canvas.style, { position: "fixed", inset: "0", pointerEvents: "none", zIndex: "60" });
  document.body.appendChild(canvas);
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas.remove();
  const w = (canvas.width = window.innerWidth);
  const h = (canvas.height = window.innerHeight);
  const s = getComputedStyle(document.documentElement);
  const colors = ["--champagne", "--burgundy", "--ivory", "--snow"].map((v) => s.getPropertyValue(v).trim() || "#E9CA89");
  const ox = origin?.x ?? w / 2;
  const oy = origin?.y ?? h / 2;
  const pieces = Array.from({ length: PIECES }, (_, i) => {
    const angle = Math.random() * Math.PI * 2;
    const speed = 4 + Math.random() * 6;
    return {
      x: ox,
      y: oy,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 4,
      size: 4 + Math.random() * 5,
      rot: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 0.3,
      color: colors[i % colors.length] ?? "#E9CA89",
    };
  });
  const start = performance.now();
  const frame = (t: number) => {
    const elapsed = t - start;
    ctx.clearRect(0, 0, w, h);
    ctx.globalAlpha = Math.max(0, 1 - elapsed / 1800);
    for (const p of pieces) {
      p.vy += 0.18;
      p.vx *= 0.99;
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vr;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
      ctx.restore();
    }
    if (elapsed < 1800) requestAnimationFrame(frame);
    else canvas.remove();
  };
  requestAnimationFrame(frame);
}

/** Returns fire(): bursts confetti at Full level and returns false when effects don't allow it. */
export function useConfetti() {
  const { particles, play } = useEffects();
  return useCallback(
    (origin?: { x: number; y: number }) => {
      play("sparkle");
      if (!particles) return false;
      burst(origin);
      return true;
    },
    [particles, play],
  );
}
