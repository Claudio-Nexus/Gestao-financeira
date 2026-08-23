import { formatCentsAsBRL } from "@/lib/utils/currency";
import type { TransactionListItem } from "@/lib/queries/finance";
import { StatusBadge } from "./status-badge";
import { TransactionActions } from "./transaction-actions";

function formatDate(value: string | null): string {
  if (!value) return "A definir";
  return new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC" }).format(
    new Date(`${value}T00:00:00Z`),
  );
}

function centsInput(value: bigint): string {
  const units = value / 100n;
  const cents = (value % 100n).toString().padStart(2, "0");
  return `${units},${cents}`;
}

export function TransactionTable({
  transactions,
  accounts = [],
  interactive = true,
}: {
  transactions: TransactionListItem[];
  accounts?: Array<{ id: string; name: string }>;
  interactive?: boolean;
}) {
  if (transactions.length === 0) {
    return <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">Nenhum titulo encontrado.</div>;
  }

  return (
    <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
      <table className="w-full min-w-[1050px] text-left text-sm">
        <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
          <tr><th className="px-5 py-3">Contraparte</th><th className="px-5 py-3">Documento</th><th className="px-5 py-3">Vencimento</th><th className="px-5 py-3">Status</th><th className="px-5 py-3 text-right">Valor</th><th className="px-5 py-3 text-right">Saldo</th>{interactive && <th className="px-5 py-3">Acoes</th>}</tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {transactions.map((item) => (
            <tr key={item.id} className="align-top hover:bg-slate-50/70">
              <td className="px-5 py-4"><strong className="block font-medium text-[#102033]">{item.entityName}</strong><span className="mt-1 block max-w-xs truncate text-xs text-slate-500">{item.description}</span></td>
              <td className="px-5 py-4 text-slate-600">{item.invoiceNumber ? `Nº ${item.invoiceNumber}` : "Manual"}</td>
              <td className={`px-5 py-4 ${item.dueDate ? "text-slate-700" : "font-medium text-amber-700"}`}>{formatDate(item.dueDate)}</td>
              <td className="px-5 py-4"><StatusBadge status={item.status} /></td>
              <td className="whitespace-nowrap px-5 py-4 text-right font-mono text-slate-600">{formatCentsAsBRL(item.expectedAmountCents)}</td>
              <td className="whitespace-nowrap px-5 py-4 text-right font-mono font-semibold text-[#102033]">{formatCentsAsBRL(item.remainingAmountCents)}</td>
              {interactive && <td className="px-5 py-4"><TransactionActions transactionId={item.id} needsDueDate={!item.dueDate} remainingInput={centsInput(item.remainingAmountCents)} accounts={accounts} /></td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
