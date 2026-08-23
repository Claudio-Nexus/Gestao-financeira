import type { DocumentRepository } from "@/lib/repositories/document.repository";
import type { DocumentStorage } from "@/lib/storage/document-storage";
import { parseFiscalXml } from "@/lib/parsers/xml/xml-document.parser";
import {
  serializeCanonicalDocument,
  type CanonicalDocumentData,
  type DocumentStoredEvent,
} from "@/types/finance";
import { DocumentExtractionError } from "@/lib/parsers/xml/common";

export interface PdfDocumentExtractor {
  extract(documentId: string, pdf: Uint8Array): Promise<CanonicalDocumentData>;
}

export class ExtractionAgent {
  constructor(
    private readonly repository: DocumentRepository,
    private readonly storage: DocumentStorage,
    private readonly pdfExtractor?: PdfDocumentExtractor,
  ) {}

  async execute(event: DocumentStoredEvent): Promise<CanonicalDocumentData> {
    await this.repository.markExtracting(event.documentId);
    try {
      const content = await this.storage.read(event.storagePath);
      const extracted =
        event.fileType === "XML"
          ? parseFiscalXml(event.documentId, content)
          : await this.extractPdf(event.documentId, content);
      await this.repository.markExtracted(
        event.documentId,
        extracted.extractionConfidenceBps,
        serializeCanonicalDocument(extracted),
      );
      return extracted;
    } catch (error) {
      const code =
        error instanceof DocumentExtractionError
          ? error.code
          : "DOCUMENT_EXTRACTION_FAILED";
      const message = error instanceof Error ? error.message : "Unknown extraction error";
      await this.repository.markError(event.documentId, code, message);
      throw error;
    }
  }

  private extractPdf(
    documentId: string,
    content: Uint8Array,
  ): Promise<CanonicalDocumentData> {
    if (!this.pdfExtractor) {
      throw new DocumentExtractionError(
        "PDF_EXTRACTOR_NOT_CONFIGURED",
        "PDF extraction requires a configured external extractor",
      );
    }
    return this.pdfExtractor.extract(documentId, content);
  }
}
