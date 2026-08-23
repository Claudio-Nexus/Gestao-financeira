import { Landmark } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { getMovements } from "@/lib/queries/finance";
import { formatCentsAsBRL } from "@/lib/utils/currency";

export const dynamic = "force-dynamic";

export default async function MovementsPage() {
  const items = await getMovements();
  return <div><PageHeader eyebrow="Caixa" title="Movimentacoes" description="Lancamentos bancarios manuais gerados pelas baixas. A importacao OFX entrara nesta mesma lista." />
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">{items.length === 0 ? <p className="p-10 text-center text-sm text-slate-500">Nenhuma movimentacao registrada.</p> : <ul className="divide-y divide-slate-100">{items.map((item) => <li key={item.id} className="flex items-center justify-between gap-4 p-5"><div className="flex min-w-0 items-center gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-lg bg-blue-100 text-blue-700"><Landmark size={18} /></span><div className="min-w-0"><p className="truncate font-medium text-[#102033]">{item.description}</p><p className="mt-1 text-xs text-slate-500">{item.accountName} · {new Intl.DateTimeFormat('pt-BR',{timeZone:'UTC'}).format(new Date(`${item.postedDate}T00:00:00Z`))} · {item.source}</p></div></div><strong className={`shrink-0 font-mono ${item.amountCents < 0n ? 'text-rose-700' : 'text-emerald-700'}`}>{formatCentsAsBRL(item.amountCents)}</strong></li>)}</ul>}</div>
  </div>;
}
