import { and, count, eq } from "drizzle-orm";
import { FinancialAgent } from "@/lib/agents/financial.agent";
import { ReviewedExtractionProcessor } from "@/lib/agents/reviewed-extraction.processor";
import { DrizzleDocumentRepository } from "@/lib/repositories/document.repository";
import type { CanonicalDocumentData } from "@/types/finance";
import { closeDatabase, db } from "./client";
import { documents, financialTransactions, invoiceDocuments, invoices } from "./schema";

const FIXTURE_FILENAME = "79.pdf";

async function main(): Promise<void> {
  try {
    const [document] = await db
      .select({ id: documents.id })
      .from(documents)
      .where(
        and(
          eq(documents.fileType, "PDF"),
          eq(documents.originalFilename, FIXTURE_FILENAME),
        ),
      )
      .limit(1);

    if (!document) {
      throw new Error(`${FIXTURE_FILENAME} must be imported before running this fixture`);
    }

    // Development-only fixture, manually reviewed against the rendered PDF.
    // It represents the strict JSON contract expected from the future model.
    const canonical: CanonicalDocumentData = {
      documentId: document.id,
      documentType: "NFSE_NATIONAL",
      fiscalKey: "42024042225330241000120000000000007926086059575669",
      invoiceNumber: "79",
      series: "900",
      issueDate: "2026-08-17",
      emitter: {
        document: "25330241000120",
        name: "BLUEPARTNER SOLUCOES EM TI LTDA",
        email: "financeiro@bluepartner.com.br",
        phone: "47999950204",
        address: {
          street: "SAO PAULO",
          number: "600",
          complement: "SALA 05",
          district: "VICTOR KONDER",
          city: "Blumenau",
          state: "SC",
          postalCode: "89012000",
        },
      },
      receiver: {
        document: "65186307000174",
        name: "ANDRADE FARTES TI LTDA",
        email: "claudio.fartes@nexusdataanalytics.com.br",
        phone: "4197880145",
        address: {
          street: "PAIS LEME",
          number: "215",
          complement: "CONJ 1713",
          district: "PINHEIROS",
          city: "Sao Paulo",
          state: "SP",
          postalCode: "05424150",
        },
      },
      totals: {
        grossCents: 250000n,
        netCents: 234625n,
        withheldCents: 15375n,
        taxesCents: 5000n,
      },
      installments: [],
      rawDescription:
        "Suporte tecnico em informatica, inclusive instalacao, configuracao e manutencao de programas de computacao e bancos de dados. Valor: R$ 2.500,00.",
      extractionConfidenceBps: 10_000,
      rawMetadata: {
        source: "MANUALLY_REVIEWED_PDF_FIXTURE",
        fixtureFilename: FIXTURE_FILENAME,
        dpsNumber: "728",
        dpsSeries: "900",
        competenceDate: "2026-08-17",
      },
    };

    const processor = new ReviewedExtractionProcessor(
      new DrizzleDocumentRepository(),
      new FinancialAgent(),
    );
    const result = await processor.execute(document.id, canonical);

    const [[invoiceCount], [titleCount], [linkCount], [processedPdf]] = await Promise.all([
      db.select({ value: count() }).from(invoices),
      db.select({ value: count() }).from(financialTransactions),
      db.select({ value: count() }).from(invoiceDocuments),
      db
        .select({ status: documents.status })
        .from(documents)
        .where(eq(documents.id, document.id)),
    ]);

    console.log(
      JSON.stringify(
        {
          documentId: result.documentId,
          invoiceId: result.invoiceId,
          requiresDueDate: result.requiresDueDate,
          totalExpectedCents: result.totalExpectedCents.toString(),
          database: {
            invoices: invoiceCount.value,
            financialTitles: titleCount.value,
            documentLinks: linkCount.value,
            pdfStatus: processedPdf.status,
          },
        },
        null,
        2,
      ),
    );
  } finally {
    await closeDatabase();
  }
}

void main();
