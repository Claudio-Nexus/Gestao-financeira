const XML_DECIMAL_PATTERN = /^(-?)(\d+)(?:\.(\d{1,2}))?$/;

export function decimalStringToCents(value: string): bigint {
  const normalized = value.trim();
  const match = XML_DECIMAL_PATTERN.exec(normalized);

  if (!match) {
    throw new Error(`Invalid decimal money value: ${value}`);
  }

  const [, sign, units, fraction = ""] = match;
  const cents = BigInt(units) * 100n + BigInt(fraction.padEnd(2, "0"));
  return sign === "-" ? -cents : cents;
}

export function brlStringToCents(value: string): bigint {
  const normalized = value
    .replace(/R\$/gi, "")
    .replace(/\s/g, "")
    .replace(/\./g, "")
    .replace(",", ".");
  return decimalStringToCents(normalized);
}

export function formatCentsAsBRL(amountCents: bigint): string {
  const negative = amountCents < 0n;
  const absolute = negative ? -amountCents : amountCents;
  const units = absolute / 100n;
  const cents = (absolute % 100n).toString().padStart(2, "0");
  const groupedUnits = units.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${negative ? "-" : ""}R$ ${groupedUnits},${cents}`;
}
