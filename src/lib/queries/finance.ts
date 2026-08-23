import "server-only";

import { desc, eq, isNull } from "drizzle-orm";
import { db } from "@/lib/db/client";
import {
  bankTransactions,
  documents,
  entities,
  financialAccounts,
  financialTransactions,
  invoices,
  settlements,
} from "@/lib/db/schema";

export interface TransactionListItem {
  id: string;
  type: "PAYABLE" | "RECEIVABLE";
  status:
    | "PENDING_DETAILS"
    | "PENDING"
    | "PARTIALLY_SETTLED"
    | "SETTLED"
    | "OVERDUE"
    | "CANCELLED";
  description: string;
  entityName: string;
  invoiceNumber: string | null;
  issueDate: string | null;
  dueDate: string | null;
  expectedAmountCents: bigint;
  settledAmountCents: bigint;
  remainingAmountCents: bigint;
}

export async function getTransactions(
  type?: "PAYABLE" | "RECEIVABLE",
): Promise<TransactionListItem[]> {
  const baseQuery = db
    .select({
      id: financialTransactions.id,
      type: financialTransactions.type,
      status: financialTransactions.status,
      description: financialTransactions.description,
      entityName: entities.legalName,
      invoiceNumber: invoices.number,
      issueDate: invoices.issueDate,
      dueDate: financialTransactions.dueDate,
      expectedAmountCents: financialTransactions.expectedAmountCents,
    })
    .from(financialTransactions)
    .innerJoin(entities, eq(financialTransactions.entityId, entities.id))
    .leftJoin(invoices, eq(financialTransactions.invoiceId, invoices.id))
    .orderBy(desc(financialTransactions.createdAt));

  const titles = type
    ? await baseQuery.where(eq(financialTransactions.type, type))
    : await baseQuery;
  const settlementRows = await db
    .select({
      transactionId: settlements.transactionId,
      amount: settlements.principalAmountCents,
    })
    .from(settlements)
    .where(isNull(settlements.reversedAt));
  const settledByTitle = new Map<string, bigint>();
  for (const settlement of settlementRows) {
    settledByTitle.set(
      settlement.transactionId,
      (settledByTitle.get(settlement.transactionId) ?? 0n) + settlement.amount,
    );
  }

  return titles.map((title) => {
    const settledAmountCents = settledByTitle.get(title.id) ?? 0n;
    return {
      ...title,
      settledAmountCents,
      remainingAmountCents:
        title.expectedAmountCents > settledAmountCents
          ? title.expectedAmountCents - settledAmountCents
          : 0n,
    };
  });
}

export async function getDashboardData() {
  const [transactions, documentRows, movementRows] = await Promise.all([
    getTransactions(),
    db
      .select({ status: documents.status, fileType: documents.fileType })
      .from(documents),
    db.select({ amountCents: bankTransactions.amountCents }).from(bankTransactions),
  ]);

  const open = transactions.filter(
    (item) => !["SETTLED", "CANCELLED"].includes(item.status),
  );
  const sum = (items: TransactionListItem[]) =>
    items.reduce((total, item) => total + item.remainingAmountCents, 0n);

  return {
    payableCents: sum(open.filter((item) => item.type === "PAYABLE")),
    receivableCents: sum(open.filter((item) => item.type === "RECEIVABLE")),
    cashMovementCents: movementRows.reduce(
      (total, movement) => total + movement.amountCents,
      0n,
    ),
    incompleteTitles: open.filter((item) => item.status === "PENDING_DETAILS").length,
    processedDocuments: documentRows.filter((item) => item.status === "PROCESSED").length,
    queuedDocuments: documentRows.filter((item) => item.status === "QUEUED").length,
    recentTransactions: transactions.slice(0, 5),
  };
}

export async function getDocuments() {
  return db
    .select({
      id: documents.id,
      filename: documents.originalFilename,
      fileType: documents.fileType,
      status: documents.status,
      confidenceBps: documents.extractionConfidenceBps,
      errorCode: documents.errorCode,
      createdAt: documents.createdAt,
    })
    .from(documents)
    .orderBy(desc(documents.createdAt));
}

export async function getAccounts() {
  return db
    .select({ id: financialAccounts.id, name: financialAccounts.name })
    .from(financialAccounts)
    .where(eq(financialAccounts.active, true));
}

export async function getMovements() {
  return db
    .select({
      id: bankTransactions.id,
      postedDate: bankTransactions.postedDate,
      description: bankTransactions.description,
      amountCents: bankTransactions.amountCents,
      source: bankTransactions.source,
      accountName: financialAccounts.name,
    })
    .from(bankTransactions)
    .innerJoin(financialAccounts, eq(bankTransactions.accountId, financialAccounts.id))
    .orderBy(desc(bankTransactions.postedDate), desc(bankTransactions.createdAt));
}
