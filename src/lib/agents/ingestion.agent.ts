import { createHash } from "node:crypto";
import path from "node:path";
import { fileTypeFromBuffer } from "file-type";
import type { DocumentRepository } from "@/lib/repositories/document.repository";
import type { DocumentStorage } from "@/lib/storage/document-storage";
import type { DocumentFileType, DocumentStoredEvent } from "@/types/finance";

export class IngestionError extends Error {
  constructor(
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "IngestionError";
  }
}

export interface IngestionInput {
  content: Uint8Array;
  originalFilename: string;
  claimedMimeType?: string;
}

interface DetectedFile {
  fileType: DocumentFileType;
  mimeType: "application/xml" | "application/pdf";
  extension: "xml" | "pdf";
}

export class IngestionAgent {
  constructor(
    private readonly repository: DocumentRepository,
    private readonly storage: DocumentStorage,
    private readonly maxUploadBytes = Number(
      process.env.MAX_UPLOAD_BYTES ?? 15 * 1024 * 1024,
    ),
    private readonly now: () => Date = () => new Date(),
  ) {}

  async execute(input: IngestionInput): Promise<DocumentStoredEvent> {
    if (input.content.byteLength === 0) {
      throw new IngestionError("EMPTY_FILE", "The uploaded file is empty");
    }
    if (input.content.byteLength > this.maxUploadBytes) {
      throw new IngestionError(
        "FILE_TOO_LARGE",
        `The upload exceeds the ${this.maxUploadBytes} byte limit`,
      );
    }

    const detected = await detectFile(input.content, input.originalFilename);
    const hash = createHash("sha256").update(input.content).digest("hex");
    const duplicate = await this.repository.findByHash(hash);
    if (duplicate) {
      throw new IngestionError(
        "DUPLICATE_FILE",
        `This file was already stored as document ${duplicate.id}`,
      );
    }

    const date = this.now();
    const storagePath = [
      "raw",
      String(date.getUTCFullYear()),
      String(date.getUTCMonth() + 1).padStart(2, "0"),
      `${hash}.${detected.extension}`,
    ].join("/");

    await this.storage.write(storagePath, input.content);
    try {
      const record = await this.repository.create({
        originalFilename: path.basename(input.originalFilename),
        fileType: detected.fileType,
        mimeType: detected.mimeType,
        sizeBytes: BigInt(input.content.byteLength),
        storagePath,
        fileHashSha256: hash,
      });
      return {
        eventName: "DOCUMENT_STORED",
        documentId: record.id,
        storagePath,
        fileType: detected.fileType,
        mimeType: detected.mimeType,
        fileHash: hash,
        sizeBytes: BigInt(input.content.byteLength),
      };
    } catch (error) {
      await this.storage.remove(storagePath);
      throw error;
    }
  }
}

async function detectFile(
  content: Uint8Array,
  originalFilename: string,
): Promise<DetectedFile> {
  const extension = path.extname(originalFilename).toLowerCase();
  const binaryType = await fileTypeFromBuffer(content);

  if (binaryType?.mime === "application/pdf" && extension === ".pdf") {
    return { fileType: "PDF", mimeType: "application/pdf", extension: "pdf" };
  }

  const start = new TextDecoder("utf-8", { fatal: false })
    .decode(content.slice(0, 4096))
    .replace(/^\uFEFF/, "")
    .trimStart();
  if (
    extension === ".xml" &&
    (start.startsWith("<?xml") || /^<[A-Za-z_][\w:.-]*(?:\s|>)/.test(start))
  ) {
    return { fileType: "XML", mimeType: "application/xml", extension: "xml" };
  }

  throw new IngestionError(
    "UNSUPPORTED_FILE_TYPE",
    "Only genuine .xml and .pdf files are accepted",
  );
}
