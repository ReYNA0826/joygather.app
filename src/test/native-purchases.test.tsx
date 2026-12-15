import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ComponentProps } from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createInstance } from "i18next";
import { I18nextProvider } from "react-i18next";
import es from "@/locales/es/billing.json";
import { PlansPage } from "@/features/billing/PlansPage";
import { resetNativePurchases } from "@/features/billing/native-purchases";

const mocks = vi.hoisted(() => ({ verify: vi.fn(), config: vi.fn() }));
vi.mock("@/lib/billing.functions", () => ({ getBillingConfig: mocks.config, refreshBilling: mocks.verify }));
vi.mock("@tanstack/react-start", () => ({ useServerFn: (fn: unknown) => fn }));
vi.mock("@tanstack/react-router", () => ({ Link: ({ to, ...props }: ComponentProps<"a"> & { to: string }) => <a href={to} {...props} /> }));
vi.mock("@/features/app/use-app-user", () => ({ useAppUser: () => ({ user: { id: "fixture-user" } }) }));
vi.mock("@/app/language", () => ({ useLocalizedMeta: () => {} }));
vi.mock("@/design-system/components/Festive", () => ({ Garland: () => null, GoldDivider: () => null, Sparkles: () => null }));

const annual = { identifier: "$rc_annual", product: { title: "Yearly", priceString: "$39.99" } };
const monthly = { identifier: "$rc_monthly", product: { title: "Monthly", priceString: "$4.99" } };
const nativePromise = vi.fn();

function installApp() {
  nativePromise.mockImplementation(async (_plugin: string, method: string) =>
    method === "getOfferings" ? { all: { default: { availablePackages: [annual, monthly] } } } : {});
  (window as unknown as { Capacitor?: unknown }).Capacitor = { isNativePlatform: () => true, getPlatform: () => "ios", nativePromise };
}
async function mount() {
  const i18n = createInstance(); await i18n.init({ lng: "es", resources: { es: { billing: es } }, interpolation: { escapeValue: false } });
  render(<I18nextProvider i18n={i18n}><QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><PlansPage /></QueryClientProvider></I18nextProvider>);
}
afterEach(() => { cleanup(); vi.clearAllMocks(); resetNativePurchases(); delete (window as unknown as { Capacitor?: unknown }).Capacitor; });

describe("store purchases inside the iOS / Android app", () => {
  it("uses the store key and the user's id, shows store prices and keeps buying off until the owner enables it", async () => {
    installApp();
    mocks.config.mockResolvedValue({ apiKey: "rcb_web", sandboxAllowed: false, nativeKeys: { ios: "appl_key", android: null }, nativePurchases: false });
    mocks.verify.mockResolvedValue({ verified: true, premium: false, expiresAt: null, managementUrl: null });
    await mount();
    expect(await screen.findByText("$39.99")).toBeVisible();
    expect(nativePromise).toHaveBeenCalledWith("Purchases", "configure", { apiKey: "appl_key", appUserID: "fixture-user" });
    expect(screen.getByText(es.storePaused)).toBeVisible();
    expect(screen.queryByText(es.checkoutPaused)).toBeNull();
    for (const button of screen.getAllByRole("button", { name: es.subscribe })) expect(button).toBeDisabled();
    expect(screen.getByRole("link", { name: es.termsLink })).toHaveAttribute("href", "/legal/terms");
    expect(screen.getByRole("link", { name: es.privacyLink })).toHaveAttribute("href", "/legal/privacy");
  });
  it("when enabled, buys the exact store package and then asks the server to verify", async () => {
    installApp();
    mocks.config.mockResolvedValue({ apiKey: null, sandboxAllowed: false, nativeKeys: { ios: "appl_key", android: null }, nativePurchases: true });
    mocks.verify.mockResolvedValueOnce({ verified: true, premium: false, expiresAt: null, managementUrl: null }).mockResolvedValue({ verified: true, premium: true, expiresAt: null, managementUrl: null });
    await mount();
    await screen.findByText("$39.99");
    const buttons = screen.getAllByRole("button", { name: es.subscribe });
    expect(buttons).toHaveLength(2);
    fireEvent.click(buttons[1] as HTMLElement); // monthly first, annual second
    await waitFor(() => expect(nativePromise).toHaveBeenCalledWith("Purchases", "purchasePackage", { aPackage: annual }));
    expect(await screen.findByText(es.activeTitle)).toBeVisible();
    expect(mocks.verify.mock.calls.length).toBeGreaterThanOrEqual(2);
  });
  it("after a purchase the result is brought on screen, so the buyer is not left looking at the same buttons", async () => {
    installApp();
    const scrollIntoView = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoView;
    mocks.config.mockResolvedValue({ apiKey: null, sandboxAllowed: false, nativeKeys: { ios: "appl_key", android: null }, nativePurchases: true });
    mocks.verify.mockResolvedValue({ verified: true, premium: false, expiresAt: null, managementUrl: null });
    await mount();
    await screen.findByText("$39.99");
    expect(scrollIntoView).not.toHaveBeenCalled();
    fireEvent.click(screen.getAllByRole("button", { name: es.subscribe })[0] as HTMLElement);
    const notice = await screen.findByText(es.pendingVerification);
    await waitFor(() => expect(scrollIntoView).toHaveBeenCalled());
    expect(scrollIntoView.mock.contexts[0]).toBe(notice);
    delete (Element.prototype as { scrollIntoView?: unknown }).scrollIntoView;
  });
  it("a cancelled store purchase shows no error", async () => {
    installApp();
    nativePromise.mockImplementation(async (_plugin: string, method: string) => {
      if (method === "getOfferings") return { all: { default: { availablePackages: [monthly] } } };
      if (method === "purchasePackage") throw Object.assign(new Error("cancelled"), { code: "1" });
      return {};
    });
    mocks.config.mockResolvedValue({ apiKey: null, sandboxAllowed: false, nativeKeys: { ios: "appl_key", android: null }, nativePurchases: true });
    mocks.verify.mockResolvedValue({ verified: true, premium: false, expiresAt: null, managementUrl: null });
    await mount();
    fireEvent.click(await screen.findByRole("button", { name: es.subscribe }));
    await waitFor(() => expect(nativePromise).toHaveBeenCalledWith("Purchases", "purchasePackage", { aPackage: monthly }));
    await waitFor(() => expect(screen.getByRole("button", { name: es.subscribe })).not.toBeDisabled());
    expect(screen.queryByText(es.purchaseError)).toBeNull();
  });
  it("registers a brand-new account with the store before asking the server to verify", async () => {
    installApp();
    const order: string[] = [];
    nativePromise.mockImplementation(async (_plugin: string, method: string) => {
      order.push(method);
      return method === "getOfferings" ? { all: { default: { availablePackages: [monthly] } } } : {};
    });
    mocks.config.mockResolvedValue({ apiKey: null, sandboxAllowed: false, nativeKeys: { ios: "appl_key", android: null }, nativePurchases: true });
    mocks.verify.mockImplementation(async () => { order.push("verify"); return { verified: true, premium: false, expiresAt: null, managementUrl: null }; });
    await mount();
    await screen.findByText("$4.99");
    expect(order.indexOf("configure")).toBe(0);
    expect(order.indexOf("getCustomerInfo")).toBeGreaterThan(0);
    expect(order.indexOf("getCustomerInfo")).toBeLessThan(order.indexOf("verify"));
  });
  it("still shows the store prices when the server check fails, with buying held until a retry", async () => {
    installApp();
    mocks.config.mockResolvedValue({ apiKey: null, sandboxAllowed: false, nativeKeys: { ios: "appl_key", android: null }, nativePurchases: true });
    mocks.verify.mockRejectedValue(new Error("server down"));
    await mount();
    expect(await screen.findByText("$39.99")).toBeVisible();
    expect(screen.getByText(es.verificationError)).toBeVisible();
    for (const button of screen.getAllByRole("button", { name: es.subscribe })) expect(button).toBeDisabled();
  });
  it("when the store does not hand over the plans, says so with the reason and offers a retry", async () => {
    installApp();
    nativePromise.mockImplementation(async (_plugin: string, method: string) => {
      if (method === "getOfferings") throw Object.assign(new Error("None of the products registered could be fetched"), { code: "23" });
      return {};
    });
    mocks.config.mockResolvedValue({ apiKey: null, sandboxAllowed: false, nativeKeys: { ios: "appl_key", android: null }, nativePurchases: true });
    mocks.verify.mockResolvedValue({ verified: true, premium: false, expiresAt: null, managementUrl: null });
    await mount();
    expect(await screen.findByText(es.loadError)).toBeVisible();
    expect(screen.getByText(/offerings · 23 · None of the products/)).toBeVisible();
    expect(screen.getByRole("button", { name: es.retry })).toBeVisible();
  });
  it("a store call that never answers ends in the retry screen instead of loading forever", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      installApp();
      nativePromise.mockImplementation(() => new Promise(() => undefined));
      mocks.config.mockResolvedValue({ apiKey: null, sandboxAllowed: false, nativeKeys: { ios: "appl_key", android: null }, nativePurchases: true });
      await mount();
      await waitFor(() => expect(nativePromise).toHaveBeenCalledWith("Purchases", "configure", { apiKey: "appl_key", appUserID: "fixture-user" }));
      await vi.advanceTimersByTimeAsync(10_500);
      expect(await screen.findByText(es.loadError)).toBeVisible();
      expect(screen.getByText(/configure · timeout/)).toBeVisible();
    } finally { vi.useRealTimers(); }
  });
  it("without a store key the app says payments are not set up, and never falls back to the web checkout", async () => {
    installApp();
    mocks.config.mockResolvedValue({ apiKey: "rcb_web", sandboxAllowed: false, nativeKeys: { ios: null, android: null }, nativePurchases: true });
    await mount();
    expect(await screen.findByText(es.notConfigured)).toBeVisible();
    expect(nativePromise).not.toHaveBeenCalled();
  });
});
