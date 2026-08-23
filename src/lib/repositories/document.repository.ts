import { eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { documents } from "@/lib/db/schema";
import type {
  DocumentFileType,
  SerializedCanonicalDocumentData,
} from "@/types/finance";

export interface StoredDocumentRecord {
  id: string;
  originalFilename: string;
  fileType: DocumentFileType;
  mimeType: string;
  sizeBytes: bigint;
  storagePath: string;
  fileHashSha256: string;
}

export interface CreateDocumentInput {
  originalFilename: string;
  fileType: DocumentFileType;
  mimeType: "application/xml" | "application/pdf";
  sizeBytes: bigint;
  storagePath: string;
  fileHashSha256: string;
}

export interface DocumentRepository {
  findByHash(hash: string): Promise<StoredDocumentRecord | null>;
  create(input: CreateDocumentInput): Promise<StoredDocumentRecord>;
  markExtracting(documentId: string): Promise<void>;
  markExtracted(
    documentId: string,
    confidenceBps: number,
    extraction: SerializedCanonicalDocumentData,
  ): Promise<void>;
  markError(documentId: string, code: string, message: string): Promise<void>;
}

export class DrizzleDocumentRepository implements DocumentRepository {
  async findByHash(hash: string): Promise<StoredDocumentRecord | null> {
    const [record] = await db
      .select({
        id: documents.id,
        originalFilename: documents.originalFilename,
        fileType: documents.fileType,
        mimeType: documents.mimeType,
        sizeBytes: documents.sizeBytes,
        storagePath: documents.storagePath,
        fileHashSha256: documents.fileHashSha256,
      })
      .from(documents)
      .where(eq(documents.fileHashSha256, hash))
      .limit(1);
    return record ?? null;
  }

  async create(input: CreateDocumentInput): Promise<StoredDocumentRecord> {
    const [record] = await db.insert(documents).values(input).returning({
      id: documents.id,
      originalFilename: documents.originalFilename,
      fileType: documents.fileType,
      mimeType: documents.mimeType,
      sizeBytes: documents.sizeBytes,
      storagePath: documents.storagePath,
      fileHashSha256: documents.fileHashSha256,
    });
    return record;
  }

  async markExtracting(documentId: string): Promise<void> {
    await db
      .update(documents)
      .set({ status: "EXTRACTING", updatedAt: new Date() })
      .where(eq(documents.id, documentId));
  }

  async markExtracted(
    documentId: string,
    confidenceBps: number,
    extraction: SerializedCanonicalDocumentData,
  ): Promise<void> {
    await db
      .update(documents)
      .set({
        status: "EXTRACTED",
        extractionConfidenceBps: confidenceBps,
        rawExtraction: extraction as unknown as Record<string, unknown>,
        errorCode: null,
        errorMessage: null,
        updatedAt: new Date(),
      })
      .where(eq(documents.id, documentId));
  }

  async markError(documentId: string, code: string, message: string): Promise<void> {
    await db
      .update(documents)
      .set({
        status: "ERROR",
        errorCode: code,
        errorMessage: message,
        updatedAt: new Date(),
      })
      .where(eq(documents.id, documentId));
  }
}
