import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import { useEffects } from "./effects-provider";

const MAX_PARTICLES = 60;

type Variant = "snow" | "gold";

interface Particle {
  x: number;
  y: number;
  r: number;
  vy: number;
  vx: number;
  phase: number;
  alpha: number;
}

function ParticleCanvas({ variant, count }: { variant: Variant; count: number }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const parent = canvas?.parentElement;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !parent || !ctx) return;

    const styles = getComputedStyle(document.documentElement);
    const color = styles.getPropertyValue(variant === "snow" ? "--snow" : "--champagne").trim() || "#fff";
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    let width = 0;
    let height = 0;

    const resize = () => {
      width = parent.clientWidth;
      height = parent.clientHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(parent);

    const n = Math.min(count, MAX_PARTICLES);
    const particles: Particle[] = Array.from({ length: n }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: variant === "snow" ? 0.8 + Math.random() * 2 : 0.6 + Math.random() * 1.4,
      vy: variant === "snow" ? 0.25 + Math.random() * 0.6 : -0.05 - Math.random() * 0.15,
      vx: (Math.random() - 0.5) * 0.2,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.35 + Math.random() * 0.5,
    }));

    let raf = 0;
    let running = true;
    const tick = () => {
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = color;
      for (const p of particles) {
        p.phase += 0.01;
        p.y += p.vy;
        p.x += p.vx + Math.sin(p.phase) * 0.2;
        if (p.y > height + 4) p.y = -4;
        if (p.y < -4) p.y = height + 4;
        if (p.x > width + 4) p.x = -4;
        if (p.x < -4) p.x = width + 4;
        ctx.globalAlpha = variant === "gold" ? p.alpha * (0.6 + 0.4 * Math.sin(p.phase * 3)) : p.alpha;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      if (running) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    const onVisibility = () => {
      if (document.hidden) {
        running = false;
        cancelAnimationFrame(raf);
      } else if (!running) {
        running = true;
        raf = requestAnimationFrame(tick);
      }
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      running = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [variant, count]);

  return <canvas ref={ref} aria-hidden="true" className="pointer-events-none absolute inset-0" />;
}

interface LayerProps {
  count?: number;
  className?: string;
}

function ParticleLayer({ variant, count = 40, className }: LayerProps & { variant: Variant }) {
  const { ready, particles } = useEffects();
  if (!ready || !particles) return null;
  return (
    <div aria-hidden="true" className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}>
      <ParticleCanvas variant={variant} count={count} />
    </div>
  );
}

/** Gentle falling snow. Only renders at the Full effects level. Place inside a relative parent. */
export function SnowLayer(props: LayerProps) {
  return <ParticleLayer variant="snow" {...props} />;
}

/** Slowly rising, twinkling gold dust. Only renders at the Full effects level. */
export function GoldDust(props: LayerProps) {
  return <ParticleLayer variant="gold" {...props} count={props.count ?? 30} />;
}
