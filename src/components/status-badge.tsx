const styles: Record<string, string> = {
  PROCESSED: "bg-emerald-100 text-emerald-800",
  EXTRACTED: "bg-blue-100 text-blue-800",
  QUEUED: "bg-amber-100 text-amber-800",
  PENDING_HUMAN_REVIEW: "bg-orange-100 text-orange-800",
  ERROR: "bg-rose-100 text-rose-800",
  PENDING_DETAILS: "bg-amber-100 text-amber-800",
  PENDING: "bg-blue-100 text-blue-800",
  PARTIALLY_SETTLED: "bg-violet-100 text-violet-800",
  SETTLED: "bg-emerald-100 text-emerald-800",
  OVERDUE: "bg-rose-100 text-rose-800",
  CANCELLED: "bg-slate-200 text-slate-700",
};

const labels: Record<string, string> = {
  PROCESSED: "Processado",
  EXTRACTED: "Extraido",
  QUEUED: "Na fila",
  PENDING_HUMAN_REVIEW: "Revisao",
  ERROR: "Erro",
  PENDING_DETAILS: "Faltam dados",
  PENDING: "Em aberto",
  PARTIALLY_SETTLED: "Baixa parcial",
  SETTLED: "Pago",
  OVERDUE: "Vencido",
  CANCELLED: "Cancelado",
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${styles[status] ?? "bg-slate-100 text-slate-700"}`}>
      {labels[status] ?? status}
    </span>
  );
}
