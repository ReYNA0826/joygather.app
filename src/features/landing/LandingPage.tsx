import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useHydrated } from "@tanstack/react-router";
import { useLocalizedMeta } from "@/app/language";
import { Hero } from "./Hero";

const BelowFold = lazy(() => import("./BelowFold"));

export function LandingPage() {
  const hydrated = useHydrated();
  const { t } = useTranslation("landing", hydrated ? {} : { lng: "es" });
  useLocalizedMeta(t("meta.title"), t("meta.description"));
  const sentinel = useRef<HTMLDivElement>(null);
  const [show, setShow] = useState(false);

  useEffect(() => {
    const el = sentinel.current;
    if (!el) return;
    // Load the rest when the visitor nears it, or when they jump to #experiences.
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) setShow(true);
    }, { rootMargin: "600px" });
    io.observe(el);
    if (window.location.hash) setShow(true);
    return () => io.disconnect();
  }, []);

  return (
    <>
      <Hero onExplore={() => setShow(true)} />
      <div ref={sentinel} />
      {show ? (
        <Suspense fallback={<div className="min-h-screen" />}>
          <BelowFold />
        </Suspense>
      ) : (
        <div id="experiences" className="min-h-screen" />
      )}
    </>
  );
}
