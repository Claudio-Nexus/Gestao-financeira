import { FileText } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { getDocuments } from "@/lib/queries/finance";

export const dynamic = "force-dynamic";

export default async function DocumentsPage() {
  const items = await getDocuments();
  return <div><PageHeader eyebrow="Auditoria" title="Documentos" description="Originais recebidos, estado da pipeline e nivel de confianca da extracao." />
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      {items.length === 0 ? <p className="p-10 text-center text-sm text-slate-500">Nenhum documento importado.</p> : <ul className="divide-y divide-slate-100">{items.map((item) => <li key={item.id} className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between"><div className="flex items-center gap-3"><span className="grid size-10 place-items-center rounded-lg bg-slate-100 text-slate-600"><FileText size={19} /></span><div><p className="font-medium text-[#102033]">{item.filename}</p><p className="mt-1 text-xs text-slate-500">{item.fileType} · {new Intl.DateTimeFormat('pt-BR',{dateStyle:'short',timeStyle:'short'}).format(item.createdAt)}</p></div></div><div className="flex items-center gap-3"><span className="text-xs text-slate-500">{item.confidenceBps ? `${(item.confidenceBps / 100).toFixed(0)}% confiança` : 'Aguardando extracao'}</span><StatusBadge status={item.status} /></div></li>)}</ul>}
    </div>
  </div>;
}
