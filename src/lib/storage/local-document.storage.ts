import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import type { DocumentStorage, StoredObject } from "./document-storage";

export class LocalDocumentStorage implements DocumentStorage {
  private readonly absoluteRoot: string;

  constructor(root = process.env.DOCUMENT_STORAGE_ROOT ?? "./data/documents") {
    this.absoluteRoot = path.resolve(root);
  }

  async write(relativePath: string, content: Uint8Array): Promise<StoredObject> {
    const absolutePath = this.resolveSafePath(relativePath);
    await mkdir(path.dirname(absolutePath), { recursive: true });
    await writeFile(absolutePath, content, { flag: "wx" });
    return { path: relativePath.replaceAll("\\", "/") };
  }

  async read(relativePath: string): Promise<Uint8Array> {
    return readFile(this.resolveSafePath(relativePath));
  }

  async remove(relativePath: string): Promise<void> {
    await rm(this.resolveSafePath(relativePath), { force: true });
  }

  private resolveSafePath(relativePath: string): string {
    const absolutePath = path.resolve(this.absoluteRoot, relativePath);
    const relativeToRoot = path.relative(this.absoluteRoot, absolutePath);
    if (relativeToRoot.startsWith("..") || path.isAbsolute(relativeToRoot)) {
      throw new Error("Storage path escapes the configured document root");
    }
    return absolutePath;
  }
}
