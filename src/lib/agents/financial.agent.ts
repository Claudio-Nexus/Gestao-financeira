import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import {
  auditFindings,
  companyProfile,
  documents,
  entities,
  financialTransactions,
  invoiceDocuments,
  invoices,
} from "@/lib/db/schema";
import { normalizeTaxId } from "@/lib/utils/document";
import type {
  CanonicalDocumentData,
  TransactionsGeneratedEvent,
} from "@/types/finance";
import { EntityResolutionAgent } from "./entity-resolution.agent";

export class FinancialAgent {
  constructor(private readonly resolver = new EntityResolutionAgent()) {}

  async execute(
    canonical: CanonicalDocumentData,
  ): Promise<TransactionsGeneratedEvent> {
    const [company] = await db.select().from(companyProfile).limit(1);
    if (!company) throw new Error("Company profile is not configured");

    const context = this.resolver.resolve(canonical, company.normalizedDocument);
    const counterpartyDocument = normalizeTaxId(context.counterparty.document);

    return db.transaction(async (tx) => {
      const [existingEntity] = await tx
        .select()
        .from(entities)
        .where(eq(entities.normalizedDocument, counterpartyDocument))
        .limit(1);

      let entityId: string;
      if (existingEntity) {
        const nextType =
          existingEntity.type === context.counterpartyType || existingEntity.type === "BOTH"
            ? existingEntity.type
            : "BOTH";
        await tx
          .update(entities)
          .set({
            type: nextType,
            legalName: context.counterparty.name,
            tradeName: context.counterparty.tradeName ?? existingEntity.tradeName,
            email: context.counterparty.email ?? existingEntity.email,
            phone: context.counterparty.phone ?? existingEntity.phone,
            address: context.counterparty.address ?? existingEntity.address,
            updatedAt: new Date(),
          })
          .where(eq(entities.id, existingEntity.id));
        entityId = existingEntity.id;
      } else {
        const [createdEntity] = await tx
          .insert(entities)
          .values({
            type: context.counterpartyType,
            normalizedDocument: counterpartyDocument,
            legalName: context.counterparty.name,
            tradeName: context.counterparty.tradeName,
            email: context.counterparty.email,
            phone: context.counterparty.phone,
            address: context.counterparty.address ?? {},
          })
          .returning({ id: entities.id });
        entityId = createdEntity.id;
      }

      const existingInvoice = canonical.fiscalKey
        ? (
            await tx
              .select()
              .from(invoices)
              .where(
                and(
                  eq(invoices.documentType, canonical.documentType),
                  eq(invoices.fiscalKey, canonical.fiscalKey),
                ),
              )
              .limit(1)
          )[0]
        : undefined;

      const invoice =
        existingInvoice ??
        (
          await tx
            .insert(invoices)
            .values({
              entityId,
              documentType: canonical.documentType,
              direction: context.direction,
              fiscalKey: canonical.fiscalKey,
              number: canonical.invoiceNumber,
              series: canonical.series,
              issueDate: canonical.issueDate,
              grossAmountCents: canonical.totals.grossCents,
              netAmountCents: canonical.totals.netCents,
              withheldAmountCents: canonical.totals.withheldCents,
              taxesAmountCents: canonical.totals.taxesCents,
              rawMetadata: canonical.rawMetadata,
            })
            .returning()
        )[0];

      await tx
        .insert(invoiceDocuments)
        .values({
          invoiceId: invoice.id,
          documentId: canonical.documentId,
          isPrimary: true,
        })
        .onConflictDoNothing();

      const existingTitles = await tx
        .select({ id: financialTransactions.id })
        .from(financialTransactions)
        .where(eq(financialTransactions.invoiceId, invoice.id));

      let transactionIds = existingTitles.map((title) => title.id);
      const installmentsTotal = canonical.installments.reduce(
        (total, installment) => total + installment.amountCents,
        0n,
      );
      const mathematicalMismatch =
        canonical.installments.length > 0 &&
        installmentsTotal !== canonical.totals.netCents;

      if (transactionIds.length === 0) {
        const installments =
          canonical.installments.length > 0
            ? canonical.installments
            : [
                {
                  installmentNumber: 1,
                  dueDate: null,
                  amountCents: canonical.totals.netCents,
                },
              ];

        const createdTitles = await tx
          .insert(financialTransactions)
          .values(
            installments.map((installment) => ({
              invoiceId: invoice.id,
              entityId,
              type: context.direction,
              status:
                installment.dueDate && !mathematicalMismatch
                  ? ("PENDING" as const)
                  : ("PENDING_DETAILS" as const),
              description: `${canonical.documentType} ${canonical.invoiceNumber} - ${context.counterparty.name}`.slice(
                0,
                255,
              ),
              installmentNumber: installment.installmentNumber,
              totalInstallments: installments.length,
              dueDate: installment.dueDate,
              expectedAmountCents: installment.amountCents,
            })),
          )
          .returning({ id: financialTransactions.id });
        transactionIds = createdTitles.map((title) => title.id);
      }

      if (mathematicalMismatch) {
        await tx.insert(auditFindings).values({
          documentId: canonical.documentId,
          invoiceId: invoice.id,
          code: "INSTALLMENT_TOTAL_MISMATCH",
          severity: "ERROR",
          message: "The installment total differs from the invoice net amount",
          details: {
            installmentTotalCents: installmentsTotal.toString(),
            invoiceNetCents: canonical.totals.netCents.toString(),
          },
        });
      }

      await tx
        .update(documents)
        .set({
          status:
            mathematicalMismatch || canonical.extractionConfidenceBps < 9_500
              ? "PENDING_HUMAN_REVIEW"
              : "PROCESSED",
          updatedAt: new Date(),
        })
        .where(eq(documents.id, canonical.documentId));

      return {
        eventName: "TRANSACTIONS_GENERATED",
        documentId: canonical.documentId,
        invoiceId: invoice.id,
        entityId,
        transactionIds,
        totalExpectedCents: canonical.installments.length
          ? installmentsTotal
          : canonical.totals.netCents,
        extractionConfidenceBps: canonical.extractionConfidenceBps,
        requiresDueDate: canonical.installments.length === 0,
      };
    });
  }
}
