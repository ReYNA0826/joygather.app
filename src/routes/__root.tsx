import type { QueryClient } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  useRouterState,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { AppProviders } from "@/app/providers";
import { SiteHeader } from "@/app/layouts/SiteHeader";
import { isElephantGuestPath } from "@/lib/guest-path";
import { SiteFooter } from "@/app/layouts/SiteFooter";
import { GuestFooter } from "@/app/layouts/GuestFooter";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    // Replace these placeholders with the app's name and description when first building the app.
    // Each content route, / included, must still set its own head(). Never add og:image or
    // twitter:image here: every page without its own would inherit the root's preview image.
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "JoyGather" },
      { name: "description", content: "Celebremos juntos. Recordemos para siempre. / Celebrate together. Remember forever." },
      { property: "og:title", content: "JoyGather" },
      { property: "og:description", content: "Celebremos juntos. Recordemos para siempre. / Celebrate together. Remember forever." },
      { property: "og:type", content: "website" },
      { property: "og:site_name", content: "JoyGather" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "theme-color", content: "#103B30" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
      { rel: "apple-touch-icon", href: "/icons/apple-touch-icon.png" },
      { rel: "manifest", href: "/manifest.webmanifest" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,500;0,600;1,500&family=Plus+Jakarta+Sans:wght@400;500;600&display=swap",
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="es">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  // The signed-in app area has its own shell (sidebar / bottom nav).
  const inApp = useRouterState({ select: (s) => s.location.pathname === "/app" || s.location.pathname.startsWith("/app/") });
  const guest = useRouterState({ select: (s) => isElephantGuestPath(s.location.pathname) });
  // The White Elephant big screen is a full-bleed TV view without site chrome.
  const bare = useRouterState({ select: (s) => /^\/(we|trivia|bingo|party)\/screen\//.test(s.location.pathname) || s.location.pathname.startsWith("/c/") });
  // Trivia, Bingo and Party TV screens are rem-based: scale the root size with the viewport so text stays legible from a sofa on 1080p TVs.
  const tvScale = useRouterState({ select: (s) => /^\/(trivia|bingo|party)\/screen\//.test(s.location.pathname) });
  useEffect(() => {
    if (!tvScale) return;
    const root = document.documentElement;
    root.style.fontSize = "clamp(16px, 1.45vw, 30px)";
    return () => { root.style.fontSize = ""; };
  }, [tvScale]);


  return (
    <AppProviders queryClient={queryClient}>
      {!inApp && !bare && <SiteHeader guest={guest} />}
      <main id="main">
        {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
        <Outlet />
      </main>
      {!inApp && !bare && !guest && <SiteFooter />}
      {guest && <GuestFooter />}
    </AppProviders>
  );
}
