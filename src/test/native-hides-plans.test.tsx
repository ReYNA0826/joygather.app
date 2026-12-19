import type { ComponentProps } from "react";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createInstance } from "i18next";
import { I18nextProvider, initReactI18next } from "react-i18next";
import app from "@/locales/es/app.json";
import billing from "@/locales/es/billing.json";
import common from "@/locales/es/common.json";
import landing from "@/locales/es/landing.json";
import { isNativeApp } from "@/lib/platform";

vi.mock("@tanstack/react-router", () => ({
  useHydrated: () => true,
  redirect: (opts: unknown) => ({ redirect: opts }),
  createFileRoute: () => (options: unknown) => ({ options }),
  Link: ({ to, ...props }: ComponentProps<"a"> & { to: string }) => <a href={to} {...props} />,
}));
vi.mock("@tanstack/react-query", () => ({ useQuery: () => ({ data: undefined }) }));
vi.mock("@tanstack/react-start", () => ({ useServerFn: () => vi.fn() }));
vi.mock("@/lib/billing.functions", () => ({ refreshBilling: vi.fn() }));
vi.mock("@/features/billing/PlansPage", () => ({ PlansPage: () => null }));
vi.mock("@/features/app/use-app-user", () => ({
  useAppUser: () => ({
    user: { id: "fixture-user", email: "fixture@example.com" },
    profile: { display_name: "Fixture" },
  }),
}));
vi.mock("@/features/app/profile", () => ({
  useUpdateProfile: () => ({ mutateAsync: vi.fn(), isPending: false }),
}));
vi.mock("@/app/language", () => ({
  useLocalizedMeta: () => {},
  useLanguage: () => ({ language: "es", setLanguage: vi.fn() }),
}));
vi.mock("@/design-system/effects/effects-provider", () => ({
  useEffects: () => ({ level: "full", setLevel: vi.fn() }),
}));
vi.mock("@/features/auth/AuthListener", () => ({ useSignOut: () => vi.fn() }));
vi.mock("@/features/account/AccountDataCard", () => ({ AccountDataCard: () => null }));
vi.mock("@/features/memories/CleanupStatus", () => ({ CleanupStatus: () => null }));
vi.mock("@/features/admin/api", () => ({
  adminRoleQuery: () => ({ queryKey: ["admin"], queryFn: async () => false }),
}));
vi.mock("@/features/landing/demos", () => ({
  CardDemo: () => null,
  GamesDemo: () => null,
  GivingTreeDemo: () => null,
  InvitationDemo: () => null,
  JollyDemo: () => null,
  PartyTvDemo: () => null,
  SecretSantaDemo: () => null,
  WhiteElephantDemo: () => null,
}));

import { ProfilePage } from "@/features/app/AccountPages";
import { PremiumNotice } from "@/features/billing/access";
import BelowFold from "@/features/landing/BelowFold";
import { Route as PlansRoute } from "@/routes/app/plans";

type CapWindow = { Capacitor?: { isNativePlatform?: () => boolean } };
const setNative = (value: boolean | undefined) => {
  if (value === undefined) delete (window as unknown as CapWindow).Capacitor;
  else (window as unknown as CapWindow).Capacitor = { isNativePlatform: () => value };
};

async function i18n() {
  const instance = createInstance();
  await instance.use(initReactI18next).init({
    lng: "es",
    defaultNS: "common",
    resources: { es: { app, billing, common, landing } },
    interpolation: { escapeValue: false },
  });
  return instance;
}
const beforeLoad = () =>
  (PlansRoute as unknown as { options: { beforeLoad: () => void } }).options.beforeLoad();

afterEach(() => {
  cleanup();
  setNative(undefined);
});

describe("isNativeApp", () => {
  it("is false in a browser without Capacitor, or when Capacitor says it is the web", () => {
    expect(isNativeApp()).toBe(false);
    setNative(false);
    expect(isNativeApp()).toBe(false);
  });
  it("is true inside the store app", () => {
    setNative(true);
    expect(isNativeApp()).toBe(true);
  });
});

describe.each([
  [false, "web"],
  [true, "native app"],
] as const)("Plans and Premium (%s → %s)", (native, _where) => {
  beforeEach(() => setNative(native));

  it(native ? "Profile has no way into Plans" : "Profile keeps its way into Plans", async () => {
    render(
      <I18nextProvider i18n={await i18n()}>
        <ProfilePage />
      </I18nextProvider>,
    );
    if (native) expect(screen.queryByRole("link", { name: billing.title })).toBeNull();
    else
      expect(screen.getByRole("link", { name: billing.title })).toHaveAttribute(
        "href",
        "/app/plans",
      );
  });

  it(
    native ? "the landing hides the pricing section" : "the landing keeps the pricing section",
    async () => {
      render(
        <I18nextProvider i18n={await i18n()}>
          <BelowFold />
        </I18nextProvider>,
      );
      if (native) {
        expect(screen.queryByRole("heading", { name: landing.pricing.title })).toBeNull();
        expect(screen.queryByRole("link", { name: landing.pricing.viewPlans })).toBeNull();
      } else
        expect(screen.getByRole("link", { name: landing.pricing.viewPlans })).toHaveAttribute(
          "href",
          "/app/plans",
        );
    },
  );

  it(
    native ? "Premium notices are neutral, without a Plans link" : "Premium notices link to Plans",
    async () => {
      render(
        <I18nextProvider i18n={await i18n()}>
          <PremiumNotice />
        </I18nextProvider>,
      );
      if (native) {
        expect(screen.getByRole("status")).toHaveTextContent(billing.nativeUnavailable);
        expect(screen.queryByRole("link")).toBeNull();
      } else
        expect(screen.getByRole("link", { name: billing.title })).toHaveAttribute(
          "href",
          "/app/plans",
        );
    },
  );

  it(native ? "/app/plans sends the app home" : "/app/plans opens on the web", () => {
    if (native) expect(beforeLoad).toThrow();
    else expect(beforeLoad).not.toThrow();
  });
});
