"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { FileUp, LoaderCircle } from "lucide-react";

interface IntakeResult {
  filename: string;
  status: string;
  message?: string;
  error?: { code: string; message: string };
}

export function UploadForm() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState(false);
  const [results, setResults] = useState<IntakeResult[]>([]);

  async function submit(formData: FormData) {
    setPending(true);
    setResults([]);
    try {
      const response = await fetch("/api/intake", { method: "POST", body: formData });
      const body = (await response.json()) as { results?: IntakeResult[] };
      setResults(body.results ?? []);
      if (inputRef.current) inputRef.current.value = "";
      router.refresh();
    } catch {
      setResults([{ filename: "Upload", status: "ERROR", error: { code: "NETWORK", message: "Nao foi possivel enviar os arquivos." } }]);
    } finally {
      setPending(false);
    }
  }

  return (
    <div>
      <form action={submit} className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-emerald-100 text-emerald-700"><FileUp size={26} /></div>
        <h2 className="mt-5 text-lg font-semibold text-[#102033]">Selecione XMLs ou PDFs</h2>
        <p className="mt-2 text-sm text-slate-500">Ate 15 MB por arquivo. XML sera processado imediatamente.</p>
        <input ref={inputRef} className="mx-auto mt-6 block max-w-full rounded-lg border border-slate-200 bg-slate-50 p-2 text-sm" type="file" name="files" accept=".xml,.pdf,application/xml,application/pdf" multiple required />
        <button type="submit" disabled={pending} className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#102033] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-700 disabled:opacity-60">
          {pending ? <LoaderCircle className="animate-spin" size={17} /> : <FileUp size={17} />}
          {pending ? "Processando..." : "Importar documentos"}
        </button>
      </form>

      {results.length > 0 && (
        <div className="mt-5 space-y-2">
          {results.map((result, index) => (
            <div key={`${result.filename}-${index}`} className={`rounded-xl border p-4 text-sm ${result.status === "ERROR" ? "border-rose-200 bg-rose-50 text-rose-800" : "border-emerald-200 bg-emerald-50 text-emerald-800"}`}>
              <strong>{result.filename}</strong>: {result.error?.message ?? result.message ?? (result.status === "PROCESSED" ? "Documento processado e titulo gerado." : result.status)}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
