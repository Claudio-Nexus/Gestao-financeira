import { NextResponse } from "next/server";
import { ExtractionAgent } from "@/lib/agents/extraction.agent";
import { IngestionAgent, IngestionError } from "@/lib/agents/ingestion.agent";
import { FinancialAgent } from "@/lib/agents/financial.agent";
import { DrizzleDocumentRepository } from "@/lib/repositories/document.repository";
import { LocalDocumentStorage } from "@/lib/storage/local-document.storage";
import { serializeCanonicalDocument } from "@/types/finance";

export const runtime = "nodejs";

export async function POST(request: Request): Promise<NextResponse> {
  const formData = await request.formData();
  const candidates = [...formData.getAll("files"), ...formData.getAll("file")];
  const files = candidates.filter((value): value is File => value instanceof File);

  if (files.length === 0) {
    return NextResponse.json(
      { error: { code: "FILES_REQUIRED", message: "Send one or more files" } },
      { status: 400 },
    );
  }

  const repository = new DrizzleDocumentRepository();
  const storage = new LocalDocumentStorage();
  const ingestion = new IngestionAgent(repository, storage);
  const extraction = new ExtractionAgent(repository, storage);
  const financial = new FinancialAgent();

  const results = [];
  for (const file of files) {
    try {
      const event = await ingestion.execute({
        content: new Uint8Array(await file.arrayBuffer()),
        originalFilename: file.name,
        claimedMimeType: file.type,
      });

      if (event.fileType === "PDF") {
        results.push({
          filename: file.name,
          documentId: event.documentId,
          status: "QUEUED",
          message: "Stored; external PDF extraction is pending configuration",
        });
        continue;
      }

      const canonical = await extraction.execute(event);
      const generated = await financial.execute(canonical);
      const responseData = serializeCanonicalDocument(canonical);
      results.push({
        filename: file.name,
        documentId: event.documentId,
        status: "PROCESSED",
        data: { ...responseData, rawMetadata: undefined },
        financial: {
          invoiceId: generated.invoiceId,
          entityId: generated.entityId,
          transactionIds: generated.transactionIds,
          totalExpectedCents: generated.totalExpectedCents.toString(),
          requiresDueDate: generated.requiresDueDate,
        },
      });
    } catch (error) {
      results.push({
        filename: file.name,
        status: "ERROR",
        error: {
          code: error instanceof IngestionError ? error.code : "INTAKE_FAILED",
          message: error instanceof Error ? error.message : "Unknown intake error",
        },
      });
    }
  }

  return NextResponse.json({ results }, { status: 202 });
}
