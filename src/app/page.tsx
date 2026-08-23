import Link from "next/link";
import { AlertCircle, ArrowDownRight, ArrowUpRight, Landmark, UploadCloud } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { TransactionTable } from "@/components/transaction-table";
import { getDashboardData } from "@/lib/queries/finance";
import { formatCentsAsBRL } from "@/lib/utils/currency";

export const dynamic = "force-dynamic";

export default async function Home() {
  const data = await getDashboardData();
  const cards = [
    { label: "A pagar em aberto", value: formatCentsAsBRL(data.payableCents), icon: ArrowUpRight, color: "text-rose-700 bg-rose-100" },
    { label: "A receber em aberto", value: formatCentsAsBRL(data.receivableCents), icon: ArrowDownRight, color: "text-emerald-700 bg-emerald-100" },
    { label: "Movimento liquido", value: formatCentsAsBRL(data.cashMovementCents), icon: Landmark, color: "text-blue-700 bg-blue-100" },
    { label: "Pendencias de dados", value: String(data.incompleteTitles), icon: AlertCircle, color: "text-amber-700 bg-amber-100" },
  ];

  return (
    <div>
      <PageHeader
        eyebrow="Painel financeiro"
        title="Visao geral"
        description="Valores reais do PostgreSQL, atualizados a partir dos documentos e das baixas registradas."
        action={<Link href="/intake" className="inline-flex items-center gap-2 rounded-lg bg-[#102033] px-4 py-2.5 text-sm font-semibold text-white"><UploadCloud size={17} />Importar</Link>}
      />
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(({ label, value, icon: Icon, color }) => (
          <article key={label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className={`grid size-9 place-items-center rounded-lg ${color}`}><Icon size={18} /></div>
            <p className="mt-5 text-sm text-slate-500">{label}</p>
            <p className="mt-1 text-2xl font-semibold tracking-tight text-[#102033]">{value}</p>
          </article>
        ))}
      </section>
      <section className="mt-8">
        <div className="mb-4 flex items-end justify-between"><div><h2 className="text-xl font-semibold text-[#102033]">Titulos recentes</h2><p className="mt-1 text-sm text-slate-500">{data.processedDocuments} documento(s) processado(s), {data.queuedDocuments} na fila.</p></div><Link href="/payables" className="text-sm font-semibold text-emerald-700 hover:underline">Ver contas</Link></div>
        <TransactionTable transactions={data.recentTransactions} interactive={false} />
      </section>
    </div>
  );
}
