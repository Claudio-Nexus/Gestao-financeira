export type MoneyCents = bigint;
export type SerializedMoneyCents = string;
export type DocumentFileType = "XML" | "PDF";
export type FiscalDocumentType =
  | "NFE_55"
  | "NFSE_NATIONAL"
  | "NFSE_MUNICIPAL"
  | "RECEIPT"
  | "BOLETO"
  | "OTHER";
export type FinancialDirection = "PAYABLE" | "RECEIVABLE";

export interface DocumentStoredEvent {
  eventName: "DOCUMENT_STORED";
  documentId: string;
  storagePath: string;
  fileType: DocumentFileType;
  mimeType: "application/xml" | "application/pdf";
  fileHash: string;
  sizeBytes: bigint;
}

export interface CanonicalParty {
  document: string;
  name: string;
  tradeName?: string | null;
  email?: string | null;
  phone?: string | null;
  address?: Record<string, unknown>;
}

export interface CanonicalInstallment {
  installmentNumber: number;
  dueDate: string;
  amountCents: MoneyCents;
}

export interface CanonicalDocumentData {
  documentId: string;
  documentType: FiscalDocumentType;
  fiscalKey?: string | null;
  invoiceNumber: string;
  series?: string | null;
  issueDate: string;
  emitter: CanonicalParty;
  receiver: CanonicalParty;
  totals: {
    grossCents: MoneyCents;
    netCents: MoneyCents;
    withheldCents: MoneyCents;
    taxesCents: MoneyCents;
  };
  installments: CanonicalInstallment[];
  rawDescription?: string | null;
  extractionConfidenceBps: number;
  rawMetadata: Record<string, unknown>;
}

export interface EntityResolvedEvent {
  eventName: "ENTITY_RESOLVED";
  documentId: string;
  entityId: string;
  direction: FinancialDirection;
  documentType: FiscalDocumentType;
  canonicalData: CanonicalDocumentData;
}

export interface TransactionsGeneratedEvent {
  eventName: "TRANSACTIONS_GENERATED";
  documentId: string;
  invoiceId: string;
  entityId: string;
  transactionIds: string[];
  totalExpectedCents: MoneyCents;
  extractionConfidenceBps: number;
  requiresDueDate: boolean;
}

export interface SerializedCanonicalDocumentData
  extends Omit<CanonicalDocumentData, "totals" | "installments"> {
  totals: {
    grossCents: SerializedMoneyCents;
    netCents: SerializedMoneyCents;
    withheldCents: SerializedMoneyCents;
    taxesCents: SerializedMoneyCents;
  };
  installments: Array<
    Omit<CanonicalInstallment, "amountCents"> & {
      amountCents: SerializedMoneyCents;
    }
  >;
}

export function serializeCanonicalDocument(
  document: CanonicalDocumentData,
): SerializedCanonicalDocumentData {
  return {
    ...document,
    totals: {
      grossCents: document.totals.grossCents.toString(),
      netCents: document.totals.netCents.toString(),
      withheldCents: document.totals.withheldCents.toString(),
      taxesCents: document.totals.taxesCents.toString(),
    },
    installments: document.installments.map((installment) => ({
      ...installment,
      amountCents: installment.amountCents.toString(),
    })),
  };
}

export function deserializeCanonicalDocument(
  document: SerializedCanonicalDocumentData,
): CanonicalDocumentData {
  return {
    ...document,
    totals: {
      grossCents: BigInt(document.totals.grossCents),
      netCents: BigInt(document.totals.netCents),
      withheldCents: BigInt(document.totals.withheldCents),
      taxesCents: BigInt(document.totals.taxesCents),
    },
    installments: document.installments.map((installment) => ({
      ...installment,
      amountCents: BigInt(installment.amountCents),
    })),
  };
}
