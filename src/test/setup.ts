import "@testing-library/jest-dom/vitest";
import { vi } from "vitest";

// UI mutation tests simulate their own writes; server billing verification has dedicated tests.
vi.mock("@/lib/billing.functions", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/billing.functions")>()),
  refreshBilling: vi.fn().mockResolvedValue(undefined),
}));

Object.defineProperty(window, "scrollTo", {
  writable: true,
  value: () => {},
});

Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => {},
  }),
});
