import type { ComponentProps, ComponentType } from "react";
import { createInstance } from "i18next";
import { I18nextProvider, initReactI18next } from "react-i18next";
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import es from "@/locales/es/legal.json";
import en from "@/locales/en/legal.json";
import esCommon from "@/locales/es/common.json";
import enCommon from "@/locales/en/common.json";
import { LEGAL_LAST_UPDATED } from "@/features/legal/config";

vi.mock("@tanstack/react-router", async (original) => ({ ...(await original<typeof import("@tanstack/react-router")>()), Link: ({ to, ...props }: ComponentProps<"a"> & { to: string }) => <a href={to} {...props} /> }));
vi.mock("@/app/layouts/ComingSoonPage", () => ({ ComingSoonPage: () => { throw new Error("Legal pages must not use ComingSoonPage"); } }));
vi.mock("@/app/layouts/HeaderControls", () => ({ LanguageSelector: () => null }));
vi.mock("@/app/layouts/SiteHeader", () => ({ Wordmark: () => <span>JoyGather</span> }));
import { Route as Privacy } from "@/routes/legal/privacy";
import { Route as Terms } from "@/routes/legal/terms";
import { SiteFooter } from "@/app/layouts/SiteFooter";
import { GuestFooter } from "@/app/layouts/GuestFooter";

afterEach(cleanup);
describe.each(["es", "en"] as const)("legal templates (%s)", (language) => {
  const copy = language === "es" ? es : en;
  async function mount(Component: ComponentType) {
    const i18n = createInstance();
    await i18n.use(initReactI18next).init({ lng: language, defaultNS: "common", resources: { es: { legal: es, common: esCommon }, en: { legal: en, common: enCommon } }, interpolation: { escapeValue: false } });
    render(<I18nextProvider i18n={i18n}><Component /></I18nextProvider>);
  }
  it.each(["privacy", "terms"] as const)("%s route renders a full translated draft, date and review banner", async (page) => {
    const route = page === "privacy" ? Privacy : Terms;
    const Component = route.options.component;
    if (!Component) throw new Error("Missing legal route component");
    await mount(Component as ComponentType);
    expect(screen.getByRole("heading", { level: 1, name: copy[page].title })).toBeVisible();
    expect(screen.getByRole("complementary", { name: copy.draft })).toBeVisible();
    expect(screen.getByText(copy.updated.replace("{{date}}", LEGAL_LAST_UPDATED))).toBeVisible();
    expect(screen.getAllByRole("heading", { level: 2 })).toHaveLength(copy[page].sections.length);
    expect(screen.getByText(copy[page].intro)).toBeVisible();
    expect(document.body.textContent).not.toMatch(/Próximamente|Coming soon|legal\.privacy|legal\.terms/);
    expect(document.body.textContent).toContain("[EMAIL DE CONTACTO]");
    expect(document.body.textContent).toContain("[NOMBRE LEGAL DE LA EMPRESA]");
    expect(document.body.textContent).toContain("[ESTADO/PAÍS]");
    if (page === "privacy") expect(screen.getByRole("link", { name: copy.lovablePrivacyLink })).toHaveAttribute("href", "https://lovable.dev/privacy");
  });
  it.each([SiteFooter, GuestFooter])("existing footer links target the real legal routes", async (Component) => {
    await mount(Component);
    const nav = screen.getByRole("navigation");
    expect(within(nav).getByRole("link", { name: language === "es" ? esCommon.footer.privacy : enCommon.footer.privacy })).toHaveAttribute("href", "/legal/privacy");
    expect(within(nav).getByRole("link", { name: language === "es" ? esCommon.footer.terms : enCommon.footer.terms })).toHaveAttribute("href", "/legal/terms");
  });
});