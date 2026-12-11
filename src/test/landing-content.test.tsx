import type { ComponentProps } from "react";
import { createInstance } from "i18next";
import { I18nextProvider, initReactI18next } from "react-i18next";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import es from "@/locales/es/landing.json";
import en from "@/locales/en/landing.json";
import esCommon from "@/locales/es/common.json";
import enCommon from "@/locales/en/common.json";

vi.mock("@tanstack/react-router", () => ({ useHydrated: () => true, Link: ({ to, ...props }: ComponentProps<"a"> & { to: string }) => <a href={to} {...props} /> }));
vi.mock("@/features/landing/demos", () => ({ CardDemo: () => null, GamesDemo: () => null, GivingTreeDemo: () => null, InvitationDemo: () => null, JollyDemo: () => null, PartyTvDemo: () => null, SecretSantaDemo: () => null, WhiteElephantDemo: () => null }));
import BelowFold from "@/features/landing/BelowFold";

afterEach(cleanup);
const entries = [
  ["invitations", "/app/celebrations/new"], ["secretSanta", "/app/secret-santa"],
  ["whiteElephant", "/app/white-elephant"], ["cards", "/app/cards"],
  ["games", "/app/games"], ["partyTv", "/app/party-tv"],
  ["givingTree", "/app/wishes"], ["albums", "/app/memories"],
] as const;

describe.each(["es", "en"] as const)("landing availability (%s)", (language) => {
  const copy = language === "es" ? es : en;
  async function mount() {
    const i18n = createInstance();
    await i18n.use(initReactI18next).init({ lng: language, resources: { es: { landing: es, common: esCommon }, en: { landing: en, common: enCommon } }, defaultNS: "common", interpolation: { escapeValue: false } });
    render(<I18nextProvider i18n={i18n}><BelowFold /></I18nextProvider>);
    return i18n;
  }
  it.each(entries)("%s has its working entry link, not a coming-soon badge", async (id, path) => {
    const i18n = await mount();
    const article = screen.getByRole("article", { name: copy.experiences[id].title });
    expect(within(article).getByRole("link", { name: copy.experiences[id].cta })).toHaveAttribute("href", path);
    expect(within(article).queryByText(i18n.t("badges.comingSoon"))).toBeNull();
    expect(article.textContent).not.toMatch(/Próximamente|Coming soon/);
  });
  it("keeps only conversational Jolly coming soon, without an actionable assistant link", async () => {
    await mount();
    const article = screen.getByRole("article", { name: copy.experiences.jolly.title });
    expect(article.textContent).toMatch(/Próximamente|Coming soon/);
    expect(within(article).queryByRole("link")).toBeNull();
    expect(article.textContent).toMatch(/mascota|mascot/);
  });
  it("answers yes to creating a celebration and distinguishes Secret Santa accounts", async () => {
    await mount();
    const create = copy.faq.items[3]; const guest = copy.faq.items[0];
    if (!create || !guest) throw new Error("Missing FAQ items");
    fireEvent.click(screen.getByRole("button", { name: create.q }));
    expect(screen.getByText(create.a)).toBeVisible();
    expect(create.a).toMatch(/^(Sí|Yes)/);
    fireEvent.click(screen.getByRole("button", { name: guest.q }));
    expect(screen.getByText(guest.a)).toBeVisible();
    expect(guest.a).toMatch(/Amigo Secreto requiere una cuenta|Secret Santa requires an account/);
  });
  it("shows actual Free limits, a plans link, and paused Premium without prices", async () => {
    await mount();
    expect(screen.getByRole("link", { name: copy.pricing.viewPlans })).toHaveAttribute("href", "/app/plans");
    expect(screen.getByRole("link", { name: copy.pricing.startFree })).toHaveAttribute("href", "/app/celebrations/new");
    expect(screen.getByText(copy.pricing.features[0] ?? "missing")).toHaveTextContent("1");
    expect(screen.getByText(copy.pricing.features[1] ?? "missing")).toHaveTextContent("4");
    expect(screen.getByText(copy.pricing.features[4] ?? "missing")).toHaveTextContent("3");
    expect(screen.getByText(copy.pricing.premiumAvailability)).toHaveTextContent(/pausadas|paused/);
    expect(screen.getByText(copy.pricing.premiumBody)).toHaveTextContent("30");
    expect(document.body.textContent).not.toMatch(/\$4\.99|\$29\.99/);
  });
});