"use client";

import { useActionState } from "react";
import {
  registerSettlementAction,
  setDueDateAction,
  type FinanceActionState,
} from "@/app/actions";

const initialState: FinanceActionState = { ok: false, message: "" };

export function TransactionActions({
  transactionId,
  needsDueDate,
  remainingInput,
  accounts,
}: {
  transactionId: string;
  needsDueDate: boolean;
  remainingInput: string;
  accounts: Array<{ id: string; name: string }>;
}) {
  const [dueState, dueAction, duePending] = useActionState(
    setDueDateAction,
    initialState,
  );
  const [settlementState, settlementAction, settlementPending] = useActionState(
    registerSettlementAction,
    initialState,
  );
  const today = new Date().toISOString().slice(0, 10);

  return (
    <div className="flex flex-col gap-2">
      {needsDueDate && (
        <details className="group">
          <summary className="list-none text-xs font-semibold text-amber-700 hover:underline">
            Definir vencimento
          </summary>
          <form action={dueAction} className="mt-2 flex min-w-60 gap-2">
            <input type="hidden" name="transactionId" value={transactionId} />
            <input className="min-w-0 rounded-md border border-slate-300 px-2 py-1.5 text-xs" type="date" name="dueDate" required />
            <button disabled={duePending} className="rounded-md bg-[#102033] px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50">
              {duePending ? "Salvando" : "Salvar"}
            </button>
          </form>
          {dueState.message && <p className={`mt-1 text-xs ${dueState.ok ? "text-emerald-700" : "text-rose-700"}`}>{dueState.message}</p>}
        </details>
      )}

      {accounts.length > 0 && Number(remainingInput.replace(".", "").replace(",", ".")) > 0 && (
        <details className="group">
          <summary className="list-none text-xs font-semibold text-emerald-700 hover:underline">
            Registrar baixa
          </summary>
          <form action={settlementAction} className="mt-2 grid min-w-72 grid-cols-2 gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
            <input type="hidden" name="transactionId" value={transactionId} />
            <label className="col-span-2 text-xs text-slate-600">Conta
              <select className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2 py-1.5" name="accountId" required>
                {accounts.map((account) => <option key={account.id} value={account.id}>{account.name}</option>)}
              </select>
            </label>
            <label className="text-xs text-slate-600">Data
              <input className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1.5" type="date" name="settlementDate" defaultValue={today} required />
            </label>
            <label className="text-xs text-slate-600">Principal
              <input className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1.5" name="principal" defaultValue={remainingInput} inputMode="decimal" required />
            </label>
            <label className="text-xs text-slate-600">Juros
              <input className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1.5" name="interest" defaultValue="0,00" inputMode="decimal" />
            </label>
            <label className="text-xs text-slate-600">Multa
              <input className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1.5" name="penalty" defaultValue="0,00" inputMode="decimal" />
            </label>
            <label className="text-xs text-slate-600">Desconto
              <input className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1.5" name="discount" defaultValue="0,00" inputMode="decimal" />
            </label>
            <button disabled={settlementPending} className="self-end rounded-md bg-emerald-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50">
              {settlementPending ? "Registrando" : "Confirmar baixa"}
            </button>
          </form>
          {settlementState.message && <p className={`mt-1 text-xs ${settlementState.ok ? "text-emerald-700" : "text-rose-700"}`}>{settlementState.message}</p>}
        </details>
      )}
    </div>
  );
}
