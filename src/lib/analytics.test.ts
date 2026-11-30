import {
  activityQuery,
  categoryLabel,
  formatDays,
  formatNaira,
  formatRetention,
  monthLabel,
  relativeTime,
} from "./analytics";

describe("analytics formatters", () => {
  it("formats retention and turnaround, with null as no data", () => {
    expect(formatRetention(66.7)).toBe("66.7%");
    expect(formatRetention(100)).toBe("100%");
    expect(formatRetention(null)).toBe("Not enough data");
    expect(formatDays(5)).toBe("5 days");
    expect(formatDays(2.5)).toBe("2.5 days");
    expect(formatDays(null)).toBe("No completed work yet");
  });
  it("formats naira from minor units", () => {
    expect(formatNaira(0)).toBe("₦0");
    expect(formatNaira(1250000)).toBe("₦12,500");
    expect(formatNaira(1250050)).toBe("₦12,500.50");
  });
  it("labels months and categories", () => {
    expect(monthLabel("2026-06")).toBe("Jun 2026");
    expect(monthLabel("bad")).toBe("bad");
    expect(categoryLabel("documents")).toBe("Documents");
    expect(categoryLabel("unknown")).toBe("Other");
  });
  it("builds the feed query", () => {
    expect(activityQuery({ period: "30d", category: "team", actorUserId: "u1" }, "c1")).toEqual({
      period: "30d",
      category: "team",
      actor_user_id: "u1",
      limit: 30,
      cursor: "c1",
    });
  });
  it("gives relative times", () => {
    const now = new Date("2026-11-30T12:00:00Z");
    expect(relativeTime("2026-11-30T11:55:00Z", now)).toBe("5 min ago");
    expect(relativeTime("2026-11-30T09:00:00Z", now)).toBe("3 h ago");
    expect(relativeTime("2026-11-28T12:00:00Z", now)).toBe("2 days ago");
    expect(relativeTime("2026-10-01T12:00:00Z", now)).toBe("1 Oct 2026");
  });
});
