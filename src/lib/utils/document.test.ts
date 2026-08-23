import { describe, expect, it } from "vitest";
import { isValidCnpj, normalizeTaxId } from "./document";

describe("tax document helpers", () => {
  it("normalizes and validates the configured company CNPJ", () => {
    expect(normalizeTaxId("65.186.307/0001-74")).toBe("65186307000174");
    expect(isValidCnpj("65.186.307/0001-74")).toBe(true);
  });

  it("rejects an incomplete CNPJ", () => {
    expect(isValidCnpj("6518630700174")).toBe(false);
  });
});
