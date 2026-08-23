import { describe, expect, it } from "vitest";
import {
  brlStringToCents,
  decimalStringToCents,
  formatCentsAsBRL,
} from "./currency";

describe("currency helpers", () => {
  it("converts XML decimals without floating point", () => {
    expect(decimalStringToCents("2500.00")).toBe(250000n);
    expect(decimalStringToCents("2346.25")).toBe(234625n);
    expect(decimalStringToCents("-0.01")).toBe(-1n);
  });

  it("converts and formats Brazilian currency", () => {
    expect(brlStringToCents("R$ 2.346,25")).toBe(234625n);
    expect(formatCentsAsBRL(234625n)).toBe("R$ 2.346,25");
  });

  it("rejects fractions smaller than one cent", () => {
    expect(() => decimalStringToCents("1.001")).toThrow();
  });
});
