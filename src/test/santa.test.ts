import { describe, expect, it } from "vitest";
import { groupRuleProblem } from "@/features/santa/schema";

const base = { budget_min: "", budget_max: "", exchange_date: "", exchange_time: "", deadline_date: "", deadline_time: "", timezone: "America/New_York" };
describe("Secret Santa group rules", () => {
  it("minimum budget cannot exceed maximum", () => {
    expect(groupRuleProblem({ ...base, budget_min: "30", budget_max: "20" })?.message).toBe("budgetOrder");
    expect(groupRuleProblem({ ...base, budget_min: "20", budget_max: "20" })).toBeNull();
  });
  it("sign-up deadline must be before the exchange", () => {
    expect(groupRuleProblem({ ...base, exchange_date: "2027-12-24", deadline_date: "2027-12-24", deadline_time: "20:00", exchange_time: "19:00" })?.message).toBe("deadlineOrder");
    expect(groupRuleProblem({ ...base, exchange_date: "2027-12-24", deadline_date: "2027-12-20" })).toBeNull();
  });
});
