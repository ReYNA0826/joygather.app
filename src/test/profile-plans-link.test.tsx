import type { ComponentProps } from "react";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createInstance } from "i18next";
import { I18nextProvider } from "react-i18next";
import app from "@/locales/es/app.json";
import billing from "@/locales/es/billing.json";
import common from "@/locales/es/common.json";
import { ProfilePage } from "@/features/app/AccountPages";

vi.mock("@tanstack/react-router", () => ({ Link: ({ to, ...props }: ComponentProps<"a"> & { to: string }) => <a href={to} {...props} /> }));
vi.mock("@tanstack/react-query", () => ({ useQuery: () => ({ data: undefined }) }));
vi.mock("@/features/app/use-app-user", () => ({ useAppUser: () => ({ user: { id: "fixture-user", email: "fixture@example.com" }, profile: { display_name: "Fixture" } }) }));
vi.mock("@/features/app/profile", () => ({ useUpdateProfile: () => ({ mutateAsync: vi.fn(), isPending: false }) }));
vi.mock("@/app/language", () => ({ useLocalizedMeta: () => {}, useLanguage: () => ({ language: "es", setLanguage: vi.fn() }) }));
vi.mock("@/design-system/effects/effects-provider", () => ({ useEffects: () => ({ level: "full", setLevel: vi.fn() }) }));
vi.mock("@/features/auth/AuthListener", () => ({ useSignOut: () => vi.fn() }));
vi.mock("@/features/account/AccountDataCard", () => ({ AccountDataCard: () => null }));
vi.mock("@/features/memories/CleanupStatus", () => ({ CleanupStatus: () => null }));
vi.mock("@/features/admin/api", () => ({ adminRoleQuery: () => ({ queryKey: ["admin"], queryFn: async () => false }) }));

afterEach(cleanup);

describe("Profile tab", () => {
  it("offers a way into Plans, so nobody has to find the gear icon first", async () => {
    const i18n = createInstance();
    await i18n.init({ lng: "es", defaultNS: "common", resources: { es: { app, billing, common } }, interpolation: { escapeValue: false } });
    render(<I18nextProvider i18n={i18n}><ProfilePage /></I18nextProvider>);
    expect(screen.getByRole("heading", { name: billing.title })).toBeVisible();
    expect(screen.getByRole("link", { name: billing.title })).toHaveAttribute("href", "/app/plans");
  });
});
