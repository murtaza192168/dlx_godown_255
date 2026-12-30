import { describe, expect, it } from "vitest";
import { availableOn, balances, canCancel, monthRange, sheetRows, shiftDay, showQty, showSum, showWeight, withPacking } from "./stock";

const item = { id: "a", name: "Soy", pcsPerCase: 12, weight: 500, unit: "ml" };
const e = (id, type, date, pcs, more) => ({ id, itemId: "a", type, date, pcs, at: 0, ...more });
const book = [
  e("1", "in", "2026-12-01", 120),
  e("2", "out", "2026-12-03", 24),
  e("3", "in", "2026-12-05", 24),
  e("4", "out", "2026-12-06", 96),
  e("5", "out", "2026-12-06", 999, { cancelled: true }),
];

describe("stock", () => {
  it("shows full cases, and cases times pieces", () => {
    expect(showQty(12, 12)).toBe("1 case");
    expect(showQty(0, 12)).toBe("0 cases");
    expect(showSum(24, 12)).toBe("2 cases × 12 pcs = 24 pcs");
  });
  it("keeps each case size separate", () => {
    const big = { ...item, id: "b", pcsPerCase: 24 };
    expect(withPacking([item, big], item, 24)).toBe(big);
    expect(withPacking([item, big], item, 6)).toBeUndefined();
  });
  it("ignores cancelled entries", () => expect(balances(book)).toEqual({ a: 24 }));
  it("limits a backdated exit by later days", () => {
    expect(availableOn(book, "a", "2026-12-03")).toBe(24);
    expect(availableOn(book, "a", "2026-11-30")).toBe(0);
  });
  it("blocks cancelling an entry whose stock already left", () => {
    expect(canCancel(book, book[0])).toBe(false);
    expect(canCancel(book, book[2])).toBe(true);
    expect(canCancel(book, book[1])).toBe(true);
  });
  it("carries closing stock into the next day's opening", () => {
    const [day5] = sheetRows([item], book, "2026-12-05", "2026-12-05");
    const [day6] = sheetRows([item], book, "2026-12-06", "2026-12-06");
    expect(day5).toMatchObject({ opening: 96, in: 24, out: 0, closing: 120 });
    expect(day6).toMatchObject({ opening: day5.closing, out: 96, closing: 24 });
  });
  it("adds weights and dates correctly", () => {
    expect(showWeight(item, 12)).toBe("6 L");
    expect(showWeight({ ...item, weight: 2.5, unit: "kg" }, 3)).toBe("7.5 kg");
    expect(shiftDay("2026-12-31", 1)).toBe("2027-01-01");
    expect(monthRange("2028-02-10")).toEqual({ from: "2028-02-01", to: "2028-02-29" });
  });
});
