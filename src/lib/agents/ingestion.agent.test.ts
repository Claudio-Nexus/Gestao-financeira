import { describe, expect, it } from "vitest";
import type {
  CreateDocumentInput,
  DocumentRepository,
  StoredDocumentRecord,
} from "@/lib/repositories/document.repository";
import type { DocumentStorage } from "@/lib/storage/document-storage";
import { IngestionAgent } from "./ingestion.agent";

class MemoryRepository implements DocumentRepository {
  private record: StoredDocumentRecord | null = null;

  async findByHash(hash: string): Promise<StoredDocumentRecord | null> {
    return this.record?.fileHashSha256 === hash ? this.record : null;
  }

  async create(input: CreateDocumentInput): Promise<StoredDocumentRecord> {
    this.record = { id: "document-id", ...input };
    return this.record;
  }

  async markExtracting(): Promise<void> {}
  async markExtracted(): Promise<void> {}
  async markError(): Promise<void> {}
}

class MemoryStorage implements DocumentStorage {
  objects = new Map<string, Uint8Array>();

  async write(path: string, content: Uint8Array): Promise<{ path: string }> {
    this.objects.set(path, content);
    return { path };
  }

  async read(path: string): Promise<Uint8Array> {
    const value = this.objects.get(path);
    if (!value) throw new Error("Object not found");
    return value;
  }

  async remove(path: string): Promise<void> {
    this.objects.delete(path);
  }
}

describe("IngestionAgent", () => {
  it("stores a genuine XML in a deterministic path", async () => {
    const repository = new MemoryRepository();
    const storage = new MemoryStorage();
    const agent = new IngestionAgent(
      repository,
      storage,
      1024,
      () => new Date("2026-08-17T12:00:00Z"),
    );

    const result = await agent.execute({
      content: new TextEncoder().encode("<?xml version=\"1.0\"?><NFSe />"),
      originalFilename: "nota.xml",
    });

    expect(result.fileType).toBe("XML");
    expect(result.storagePath).toMatch(/^raw\/2026\/08\/[a-f0-9]{64}\.xml$/);
    expect(storage.objects.has(result.storagePath)).toBe(true);

    await expect(
      agent.execute({
        content: new TextEncoder().encode("<?xml version=\"1.0\"?><NFSe />"),
        originalFilename: "nota.xml",
      }),
    ).rejects.toMatchObject({ code: "DUPLICATE_FILE" });
  });

  it("rejects an extension that does not match the content", async () => {
    const agent = new IngestionAgent(new MemoryRepository(), new MemoryStorage());
    await expect(
      agent.execute({
        content: new TextEncoder().encode("<?xml version=\"1.0\"?><NFSe />"),
        originalFilename: "nota.pdf",
      }),
    ).rejects.toMatchObject({ code: "UNSUPPORTED_FILE_TYPE" });
  });
});
