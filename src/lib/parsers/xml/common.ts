import { decimalStringToCents } from "@/lib/utils/currency";

export type XmlRecord = Record<string, unknown>;

export class DocumentExtractionError extends Error {
  constructor(
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "DocumentExtractionError";
  }
}

export function asRecord(value: unknown, field: string): XmlRecord {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new DocumentExtractionError("INVALID_XML_STRUCTURE", `Missing object: ${field}`);
  }
  return value as XmlRecord;
}

export function optionalRecord(value: unknown): XmlRecord | undefined {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as XmlRecord)
    : undefined;
}

export function requiredText(value: unknown, field: string): string {
  const result = optionalText(value);
  if (!result) {
    throw new DocumentExtractionError("MISSING_REQUIRED_FIELD", `Missing field: ${field}`);
  }
  return result;
}

export function optionalText(value: unknown): string | undefined {
  if (typeof value === "string" || typeof value === "number") {
    const result = String(value).trim();
    return result || undefined;
  }
  return undefined;
}

export function money(value: unknown, field: string): bigint {
  return decimalStringToCents(requiredText(value, field));
}

export function optionalMoney(value: unknown): bigint {
  const result = optionalText(value);
  return result ? decimalStringToCents(result) : 0n;
}

export function dateOnly(value: unknown, field: string): string {
  const result = requiredText(value, field).slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(result)) {
    throw new DocumentExtractionError("INVALID_DATE", `Invalid date in ${field}`);
  }
  return result;
}

export function arrayOf<T>(value: T | T[] | undefined): T[] {
  if (value === undefined) return [];
  return Array.isArray(value) ? value : [value];
}

const SIGNATURE_KEYS = new Set([
  "Signature",
  "SignedInfo",
  "SignatureValue",
  "KeyInfo",
  "X509Certificate",
]);

export function stripDigitalSignatureMetadata(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(stripDigitalSignatureMetadata);
  if (!value || typeof value !== "object") return value;

  return Object.fromEntries(
    Object.entries(value as XmlRecord)
      .filter(([key]) => !SIGNATURE_KEYS.has(key))
      .map(([key, child]) => [key, stripDigitalSignatureMetadata(child)]),
  );
}
