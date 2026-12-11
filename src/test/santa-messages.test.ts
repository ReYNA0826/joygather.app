import { describe, expect, it } from "vitest";
import { messageProblem } from "@/features/santa/messages";
describe("Secret Santa message text rules (mirror of ss_msg_send)", () => {
  it("rejects empty, too long and markup", () => {
    expect(messageProblem("   ")).toBe("empty");
    expect(messageProblem("a".repeat(1001))).toBe("too_long");
    expect(messageProblem("hola <script>")).toBe("html");
  });
  it("accepts plain text up to 1000 characters", () => {
    expect(messageProblem("¡Feliz Navidad! 3 < 5")).toBeNull();
    expect(messageProblem("a".repeat(1000))).toBeNull();
  });
});
