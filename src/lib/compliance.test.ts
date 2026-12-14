import {
  exportStatusTone,
  formatShortDate,
  obligationStatusMeta,
  taskStatusMeta,
} from "./compliance";

describe("compliance helpers (Specs 0017–0022)", () => {
  it("maps obligation effective statuses cleanly", () => {
    expect(obligationStatusMeta("applicable")).toEqual({ label: "Applicable", tone: "accent" });
    expect(obligationStatusMeta("conditional")).toEqual({ label: "Conditional", tone: "warning" });
    expect(obligationStatusMeta("exempt")).toEqual({ label: "Exempt", tone: "success" });
    expect(obligationStatusMeta("not_applicable")).toEqual({
      label: "Not applicable",
      tone: "neutral",
    });
  });

  it("prioritizes completed and overdue states for compliance tasks", () => {
    expect(taskStatusMeta("completed", true)).toEqual({ label: "Completed", tone: "success" });
    expect(taskStatusMeta("in_progress", true)).toEqual({ label: "Overdue", tone: "danger" });
    expect(taskStatusMeta("in_progress", false)).toEqual({
      label: "In progress",
      tone: "accent",
    });
    expect(taskStatusMeta("blocked", false)).toEqual({ label: "Blocked", tone: "warning" });
  });

  it("maps NDPA data export statuses and formats dates", () => {
    expect(exportStatusTone("ready")).toBe("success");
    expect(exportStatusTone("queued")).toBe("warning");
    expect(exportStatusTone("failed")).toBe("danger");
    expect(formatShortDate(null)).toBe("");
    expect(formatShortDate("2026-12-14T10:00:00Z")).toContain("2026");
  });
});
