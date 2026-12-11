import { describe, expect, it } from "vitest";
import { parseAdminOverview } from "@/features/admin/api";

const valid = {
  totals: { accounts: 3, celebrations: 2, guests: 8, publishedInvitations: 1, cards: 4, santaGroups: 1, elephantGames: 2 },
  accounts: [{ id: "c40eb828-883b-46be-8107-dbd2a23689ae", name: "Owner", createdAt: "2026-12-09T00:00:00Z", roles: ["admin"] }],
  celebrations: [{ id: "b1d1f77b-76e1-4d77-a88a-cf9f468c43a7", title: "Dinner", startsAt: "2026-12-24T23:00:00Z", createdAt: "2026-12-09T00:00:00Z", ownerName: "Owner" }],
};

describe("administration overview", () => {
  it("accepts real aggregate and recent-activity data", () => {
    expect(parseAdminOverview(valid).totals.accounts).toBe(3);
    expect(parseAdminOverview(valid).accounts[0]?.roles).toEqual(["admin"]);
  });
  it("rejects missing totals instead of displaying invented numbers", () => {
    expect(() => parseAdminOverview({ ...valid, totals: { ...valid.totals, accounts: null } })).toThrow("invalid_admin_overview");
  });
  it("rejects negative counts", () => {
    expect(() => parseAdminOverview({ ...valid, totals: { ...valid.totals, guests: -1 } })).toThrow("invalid_admin_overview");
  });
});
