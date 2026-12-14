import {
  formatBpsPercent,
  formatNgnMinor,
  isValidNuban,
  normalizeWholesaleCode,
} from "./economics";

describe("economics & marketplace mobile helpers (Specs 0023–0034)", () => {
  it("formats Naira minor units cleanly", () => {
    expect(formatNgnMinor(0)).toBe("₦0");
    expect(formatNgnMinor(7500000)).toBe("₦75,000");
    expect(formatNgnMinor(18000000)).toBe("₦180,000");
  });

  it("formats basis-point percentages cleanly", () => {
    expect(formatBpsPercent(0)).toBe("0%");
    expect(formatBpsPercent(1500)).toBe("15%");
    expect(formatBpsPercent(750)).toBe("7.50%");
  });

  it("normalizes wholesale seat codes and validates 10-digit NUBAN numbers", () => {
    expect(normalizeWholesaleCode(" chws-ab12-cd34 ")).toBe("CHWS-AB12-CD34");
    expect(isValidNuban("0123456789")).toBe(true);
    expect(isValidNuban("12345")).toBe(false);
    expect(isValidNuban("012345678a")).toBe(false);
  });
});
