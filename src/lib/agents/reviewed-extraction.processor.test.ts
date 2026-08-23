import { describe, expect, it, vi } from "vitest";
import type { DocumentRepository } from "@/lib/repositories/document.repository";
import type { CanonicalDocumentData, TransactionsGeneratedEvent } from "@/types/finance";
import { ReviewedExtractionProcessor } from "./reviewed-extraction.processor";

const canonical: CanonicalDocumentData = {
  documentId: "document-79",
  documentType: "NFSE_NATIONAL",
  fiscalKey: "key-79",
  invoiceNumber: "79",
  issueDate: "2026-08-17",
  emitter: { document: "25330241000120", name: "BLUEPARTNER" },
  receiver: { document: "65186307000174", name: "ANDRADE FARTES TI LTDA" },
  totals: {
    grossCents: 250000n,
    netCents: 234625n,
    withheldCents: 15375n,
    taxesCents: 5000n,
  },
  installments: [],
  extractionConfidenceBps: 10_000,
  rawMetadata: { source: "reviewed" },
};

function repositoryMock(): DocumentRepository {
  return {
    findByHash: vi.fn(),
    create: vi.fn(),
    markExtracting: vi.fn(),
    markExtracted: vi.fn(),
    markError: vi.fn(),
  };
}

describe("ReviewedExtractionProcessor", () => {
  it("persists reviewed data before invoking the financial pipeline", async () => {
    const repository = repositoryMock();
    const generated: TransactionsGeneratedEvent = {
      eventName: "TRANSACTIONS_GENERATED",
      documentId: canonical.documentId,
      invoiceId: "invoice-79",
      entityId: "supplier",
      transactionIds: ["payable-79"],
      totalExpectedCents: 234625n,
      extractionConfidenceBps: 10_000,
      requiresDueDate: true,
    };
    const financialProcessor = { execute: vi.fn().mockResolvedValue(generated) };
    const processor = new ReviewedExtractionProcessor(repository, financialProcessor);

    await expect(processor.execute(canonical.documentId, canonical)).resolves.toEqual(generated);
    expect(repository.markExtracting).toHaveBeenCalledWith(canonical.documentId);
    expect(repository.markExtracted).toHaveBeenCalledWith(
      canonical.documentId,
      10_000,
      expect.objectContaining({
        documentId: canonical.documentId,
        totals: expect.objectContaining({ netCents: "234625" }),
      }),
    );
    expect(financialProcessor.execute).toHaveBeenCalledWith(canonical);
    expect(repository.markError).not.toHaveBeenCalled();
  });

  it("rejects data associated with another document", async () => {
    const repository = repositoryMock();
    const financialProcessor = { execute: vi.fn() };
    const processor = new ReviewedExtractionProcessor(repository, financialProcessor);

    await expect(processor.execute("another-document", canonical)).rejects.toThrow(
      "different document",
    );
    expect(repository.markExtracting).not.toHaveBeenCalled();
  });
});
