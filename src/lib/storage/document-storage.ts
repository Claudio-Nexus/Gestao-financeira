export interface StoredObject {
  path: string;
}

export interface DocumentStorage {
  write(path: string, content: Uint8Array): Promise<StoredObject>;
  read(path: string): Promise<Uint8Array>;
  remove(path: string): Promise<void>;
}
