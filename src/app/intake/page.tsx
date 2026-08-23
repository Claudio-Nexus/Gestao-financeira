import { PageHeader } from "@/components/page-header";
import { UploadForm } from "@/components/upload-form";

export default function IntakePage() {
  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader eyebrow="Entrada documental" title="Importar documentos" description="XML de NF-e e NFS-e e processado sem IA. PDFs ficam preservados na fila enquanto a API externa nao esta disponivel." />
      <UploadForm />
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        {[['1','Validacao','Extensao, conteudo, tamanho e hash SHA-256.'],['2','Extracao','XML deterministico com valores em centavos.'],['3','Financeiro','Contraparte, nota e titulo sao criados de forma idempotente.']].map(([number,title,text]) => <div key={number} className="rounded-xl border border-slate-200 bg-white p-4"><span className="font-mono text-xs text-emerald-700">ETAPA {number}</span><h3 className="mt-2 font-semibold text-[#102033]">{title}</h3><p className="mt-1 text-sm leading-6 text-slate-500">{text}</p></div>)}
      </div>
    </div>
  );
}
