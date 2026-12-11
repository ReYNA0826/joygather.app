import { expect, it } from "vitest";
import { languageSyncAction } from "@/features/app/preference-sync";
it("does not overwrite the saved Spanish preference with pre-hydration English", () => {
  expect(languageSyncAction("es", "en", "es")).toBe("wait");
  expect(languageSyncAction("es", "es", "es")).toBe("ready");
  expect(languageSyncAction(null, "es", "es")).toBe("none");
});
it("saves an intentional language change only after initial synchronization", () => {
  expect(languageSyncAction(null, "en", "es")).toBe("save");
  expect(languageSyncAction(null, "es", "en")).toBe("save");
});
