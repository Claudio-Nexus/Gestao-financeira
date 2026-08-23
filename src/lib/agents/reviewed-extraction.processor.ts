import type { DocumentRepository } from "@/lib/repositories/document.repository";
import {
  serializeCanonicalDocument,
  type CanonicalDocumentData,
  type TransactionsGeneratedEvent,
} from "@/types/finance";

export interface FinancialDocumentProcessor {
  execute(canonical: CanonicalDocumentData): Promise<TransactionsGeneratedEvent>;
}

/**
 * Accepts canonical data produced outside the application (for example by a
 * human reviewer or a development fixture) and sends it through the same
 * persistence and financial pipeline used after automatic extraction.
 */
export class ReviewedExtractionProcessor {
  constructor(
    private readonly repository: DocumentRepository,
    private readonly financialProcessor: FinancialDocumentProcessor,
  ) {}

  async execute(
    documentId: string,
    canonical: CanonicalDocumentData,
  ): Promise<TransactionsGeneratedEvent> {
    if (canonical.documentId !== documentId) {
      throw new Error("Canonical extraction belongs to a different document");
    }

    await this.repository.markExtracting(documentId);
    try {
      await this.repository.markExtracted(
        documentId,
        canonical.extractionConfidenceBps,
        serializeCanonicalDocument(canonical),
      );
      return await this.financialProcessor.execute(canonical);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown processing error";
      await this.repository.markError(
        documentId,
        "REVIEWED_EXTRACTION_PROCESSING_FAILED",
        message,
      );
      throw error;
    }
  }
}
