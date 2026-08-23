import { isNotNull } from "drizzle-orm";
import { FinancialAgent } from "@/lib/agents/financial.agent";
import { deserializeCanonicalDocument, type SerializedCanonicalDocumentData } from "@/types/finance";
import { closeDatabase, db } from "./client";
import { documents } from "./schema";

async function main(): Promise<void> {
  try {
    const extracted = await db
      .select({ id: documents.id, rawExtraction: documents.rawExtraction })
      .from(documents)
      .where(isNotNull(documents.rawExtraction));
    const agent = new FinancialAgent();
    let processed = 0;

    for (const item of extracted) {
      if (!item.rawExtraction) continue;
      const canonical = deserializeCanonicalDocument(
        item.rawExtraction as unknown as SerializedCanonicalDocumentData,
      );
      await agent.execute({ ...canonical, documentId: item.id });
      processed += 1;
    }

    console.log(`Processed ${processed} extracted document(s)`);
  } finally {
    await closeDatabase();
  }
}

void main();
