import { lazy, Suspense, useEffect, useState } from "react";
import { useEffects } from "@/design-system/effects/effects-provider";
import { useIsMobile } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";

const Spline = lazy(() => import("@splinetool/react-spline"));

interface SplineSceneProps {
  /** Spline scene URL. Without it only the poster shows, and the Spline library never loads. */
  sceneUrl?: string;
  poster?: string;
  posterAlt: string;
  className?: string;
}

function Poster({ poster, posterAlt }: { poster?: string; posterAlt: string }) {
  if (poster) return <img src={poster} alt={posterAlt} className="h-full w-full object-cover" loading="lazy" />;
  return <div role="img" aria-label={posterAlt} className="glow-warm h-full w-full bg-forest" />;
}

export function SplineScene({ sceneUrl, poster, posterAlt, className }: SplineSceneProps) {
  const { level, ready } = useEffects();
  const isMobile = useIsMobile();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const posterOnly = !sceneUrl || !mounted || !ready || (isMobile && level !== "full");
  const posterProps = poster ? { poster, posterAlt } : { posterAlt };

  return (
    <div className={cn("relative overflow-hidden rounded-xl", className)}>
      {posterOnly ? (
        <Poster {...posterProps} />
      ) : (
        <Suspense fallback={<Poster {...posterProps} />}>
          <Spline scene={sceneUrl} />
        </Suspense>
      )}
    </div>
  );
}
