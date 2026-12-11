import { describe, expect, it } from "vitest";
import { memoryPath, validateMemoryFile, MEMORY_MAX_BYTES } from "@/features/memories/api";
import { notificationText, unreadCount, type AppNotification } from "@/features/notifications/api";

const n = (p: Partial<AppNotification>): AppNotification => ({ id: "1", kind: "rsvp", celebration_id: "c", santa_group_id: null, data: {}, read_at: null, created_at: "2026-12-09T00:00:00Z", ...p });

describe("memories", () => {
  it("accepts only JPG, PNG or WebP up to 8 MB", () => {
    expect(validateMemoryFile({ type: "image/jpeg", size: 1000 })).toBeNull();
    expect(validateMemoryFile({ type: "image/gif", size: 1000 })).toBe("errType");
    expect(validateMemoryFile({ type: "image/png", size: MEMORY_MAX_BYTES + 1 })).toBe("errSize");
  });
  it("stores photos under celebration/author folders", () => {
    expect(memoryPath("cel", "usr", "image/webp")).toMatch(/^cel\/usr\/[0-9a-f-]{36}\.webp$/);
  });
});

describe("notifications", () => {
  it("describes each guest answer", () => {
    expect(notificationText(n({ data: { guest: "Ana", status: "yes", title: "Cena" } })).key).toBe("rsvp_yes");
    expect(notificationText(n({ data: { status: "no" } })).key).toBe("rsvp_no");
    expect(notificationText(n({ data: { status: "maybe" } })).key).toBe("rsvp_maybe");
    expect(notificationText(n({ kind: "memory" })).key).toBe("memory");
    expect(notificationText(n({ kind: "celebration_updated" })).key).toBe("celebration_updated");
  });
  it("counts only unread", () => {
    expect(unreadCount([n({}), n({ read_at: "x" })])).toBe(1);
  });
});
