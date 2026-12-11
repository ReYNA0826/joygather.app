import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createInstance } from "i18next";
import { I18nextProvider } from "react-i18next";
import es from "@/locales/es/billing.json";
import en from "@/locales/en/billing.json";
import { PlansPage } from "@/features/billing/PlansPage";
const mocks = vi.hoisted(() => ({ verify: vi.fn() }));
vi.mock("@/lib/billing.functions", () => ({ getBillingConfig: async () => ({ apiKey: null, sandboxAllowed: false }), refreshBilling: mocks.verify }));
vi.mock("@tanstack/react-start", () => ({ useServerFn: (fn: unknown) => fn }));
vi.mock("@tanstack/react-router", () => ({ Link: ({ to, children }: { to: string; children?: unknown }) => <a href={to}>{children as never}</a> }));
vi.mock("@/features/app/use-app-user", () => ({ useAppUser: () => ({ user: { id: "fixture-user" } }) }));
vi.mock("@/app/language", () => ({ useLocalizedMeta: () => {} }));
afterEach(() => { cleanup(); vi.clearAllMocks(); });
async function mount() {
  const i18n = createInstance(); await i18n.init({ lng: "es", fallbackLng: "es", resources: { es: { billing: es }, en: { billing: en } }, interpolation: { escapeValue: false } });
  render(<I18nextProvider i18n={i18n}><QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><PlansPage /></QueryClientProvider></I18nextProvider>);
  return i18n;
}
describe("manual restoration with real bilingual rendering", () => {
  it("changes a single provider error from Spanish to English without reload", async () => {
    mocks.verify.mockResolvedValue({ verified: false, premium: false, expiresAt: null, managementUrl: null }); const i18n = await mount();
    fireEvent.click(screen.getByRole("button", { name: es.refreshStatus }));
    expect(await screen.findByRole("alert")).toHaveTextContent(es.verificationError); expect(screen.getAllByText(es.verificationError)).toHaveLength(1);
    await act(() => i18n.changeLanguage("en"));
    expect(screen.getByRole("alert")).toHaveTextContent(en.verificationError); expect(screen.getAllByText(en.verificationError)).toHaveLength(1); expect(screen.queryByText(es.verificationError)).toBeNull();
  });
  it("a successful retry replaces the previous error, not appends it", async () => {
    mocks.verify.mockResolvedValueOnce({ verified: false, premium: false, expiresAt: null, managementUrl: null }).mockResolvedValueOnce({ verified: true, premium: true, expiresAt: null, managementUrl: "https://billing.revenuecat.com/subscription" }); await mount();
    fireEvent.click(screen.getByRole("button", { name: es.refreshStatus })); await screen.findByRole("alert");
    fireEvent.click(screen.getByRole("button", { name: es.refreshStatus })); await screen.findByText(es.restorePremium);
    expect(screen.queryByRole("alert")).toBeNull(); expect(screen.queryByText(es.verificationError)).toBeNull();
    expect(screen.getByRole("link", { name: es.manage })).toHaveAttribute("rel", "noopener noreferrer");
  });
  it("only confirmed empty evidence reports Free, with no cancellation link", async () => {
    mocks.verify.mockResolvedValue({ verified: true, premium: false, expiresAt: null, managementUrl: null }); await mount();
    fireEvent.click(screen.getByRole("button", { name: es.refreshStatus })); await screen.findByText(es.restoreFree);
    expect(screen.queryByRole("link", { name: es.manage })).toBeNull();
  });
  it("pending disables the button and rejects a second click until the server returns", async () => {
    let finish: ((value: unknown) => void) | undefined; mocks.verify.mockReturnValue(new Promise((resolve) => { finish = resolve; })); const i18n = await mount();
    const button = screen.getByRole("button", { name: es.refreshStatus });
    act(() => { fireEvent.click(button); fireEvent.click(button); });
    expect(button).toBeDisabled(); expect(mocks.verify).toHaveBeenCalledTimes(1); expect(screen.getByRole("status")).toHaveTextContent(es.restoring);
    await act(() => i18n.changeLanguage("en")); expect(screen.getByRole("status")).toHaveTextContent(en.restoring);
    await act(async () => finish?.({ verified: true, premium: true, expiresAt: null, managementUrl: "javascript:alert(1)" }));
    await screen.findByText(en.restorePremium); expect(button).not.toBeDisabled(); expect(screen.queryByRole("link", { name: en.manage })).toBeNull();
  });
  it("mismatch stays distinct from a provider failure and translates on language change", async () => {
    mocks.verify.mockResolvedValue({ verified: false, premium: false, expiresAt: null, managementUrl: null, reason: "environmentMismatch" }); const i18n = await mount();
    fireEvent.click(screen.getByRole("button", { name: es.refreshStatus })); expect(await screen.findByRole("alert")).toHaveTextContent(es.environmentMismatch);
    await act(() => i18n.changeLanguage("en")); expect(screen.getByRole("alert")).toHaveTextContent(en.environmentMismatch); expect(screen.queryByText(en.verificationError)).toBeNull();
  });
});
