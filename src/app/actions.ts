"use server";

import { and, eq, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db/client";
import {
  bankTransactions,
  entities,
  financialAccounts,
  financialTransactions,
  reconciliationMatches,
  settlements,
} from "@/lib/db/schema";
import { brlStringToCents } from "@/lib/utils/currency";

export interface FinanceActionState {
  ok: boolean;
  message: string;
}

const idSchema = z.string().uuid();
const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export async function setDueDateAction(
  _previous: FinanceActionState,
  formData: FormData,
): Promise<FinanceActionState> {
  const parsed = z
    .object({ transactionId: idSchema, dueDate: dateSchema })
    .safeParse({
      transactionId: formData.get("transactionId"),
      dueDate: formData.get("dueDate"),
    });
  if (!parsed.success) return { ok: false, message: "Informe um vencimento valido." };

  await db
    .update(financialTransactions)
    .set({ status: "PENDING", dueDate: parsed.data.dueDate, updatedAt: new Date() })
    .where(eq(financialTransactions.id, parsed.data.transactionId));
  revalidateFinancePages();
  return { ok: true, message: "Vencimento salvo." };
}

export async function registerSettlementAction(
  _previous: FinanceActionState,
  formData: FormData,
): Promise<FinanceActionState> {
  const parsed = z
    .object({
      transactionId: idSchema,
      accountId: idSchema,
      settlementDate: dateSchema,
      principal: z.string().min(1),
      interest: z.string().optional(),
      penalty: z.string().optional(),
      discount: z.string().optional(),
    })
    .safeParse({
      transactionId: formData.get("transactionId"),
      accountId: formData.get("accountId"),
      settlementDate: formData.get("settlementDate"),
      principal: formData.get("principal"),
      interest: formData.get("interest") || undefined,
      penalty: formData.get("penalty") || undefined,
      discount: formData.get("discount") || undefined,
    });
  if (!parsed.success) return { ok: false, message: "Revise os dados da baixa." };

  try {
    const principal = brlStringToCents(parsed.data.principal);
    const interest = parsed.data.interest ? brlStringToCents(parsed.data.interest) : 0n;
    const penalty = parsed.data.penalty ? brlStringToCents(parsed.data.penalty) : 0n;
    const discount = parsed.data.discount ? brlStringToCents(parsed.data.discount) : 0n;
    if (principal <= 0n || interest < 0n || penalty < 0n || discount < 0n) {
      return { ok: false, message: "Os valores da baixa sao invalidos." };
    }
    const bankAmount = principal + interest + penalty - discount;
    if (bankAmount <= 0n) return { ok: false, message: "O valor movimentado deve ser positivo." };

    await db.transaction(async (tx) => {
      const [title] = await tx
        .select({
          id: financialTransactions.id,
          type: financialTransactions.type,
          description: financialTransactions.description,
          expectedAmountCents: financialTransactions.expectedAmountCents,
          entityName: entities.legalName,
        })
        .from(financialTransactions)
        .innerJoin(entities, eq(financialTransactions.entityId, entities.id))
        .where(eq(financialTransactions.id, parsed.data.transactionId))
        .limit(1);
      if (!title) throw new Error("Titulo nao encontrado");

      const [account] = await tx
        .select({ id: financialAccounts.id })
        .from(financialAccounts)
        .where(
          and(
            eq(financialAccounts.id, parsed.data.accountId),
            eq(financialAccounts.active, true),
          ),
        )
        .limit(1);
      if (!account) throw new Error("Conta financeira nao encontrada");

      const previous = await tx
        .select({ amount: settlements.principalAmountCents })
        .from(settlements)
        .where(
          and(
            eq(settlements.transactionId, title.id),
            isNull(settlements.reversedAt),
          ),
        );
      const alreadySettled = previous.reduce((total, item) => total + item.amount, 0n);
      const remaining = title.expectedAmountCents - alreadySettled;
      if (principal > remaining) throw new Error("A baixa excede o saldo do titulo");

      const [movement] = await tx
        .insert(bankTransactions)
        .values({
          accountId: account.id,
          source: "MANUAL",
          postedDate: parsed.data.settlementDate,
          amountCents: title.type === "PAYABLE" ? -bankAmount : bankAmount,
          description: `Baixa - ${title.entityName}`.slice(0, 500),
          memo: title.description,
        })
        .returning({ id: bankTransactions.id });
      const [settlement] = await tx
        .insert(settlements)
        .values({
          transactionId: title.id,
          settlementDate: parsed.data.settlementDate,
          principalAmountCents: principal,
          interestAmountCents: interest,
          penaltyAmountCents: penalty,
          discountAmountCents: discount,
        })
        .returning({ id: settlements.id });
      await tx.insert(reconciliationMatches).values({
        settlementId: settlement.id,
        bankTransactionId: movement.id,
        matchedAmountCents: bankAmount,
      });
      await tx
        .update(financialTransactions)
        .set({
          status:
            alreadySettled + principal === title.expectedAmountCents
              ? "SETTLED"
              : "PARTIALLY_SETTLED",
          updatedAt: new Date(),
        })
        .where(eq(financialTransactions.id, title.id));
    });

    revalidateFinancePages();
    return { ok: true, message: "Baixa e movimentacao registradas." };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Nao foi possivel registrar a baixa.",
    };
  }
}

function revalidateFinancePages(): void {
  revalidatePath("/");
  revalidatePath("/payables");
  revalidatePath("/receivables");
  revalidatePath("/movements");
}
