import type { Metadata } from "next";
import Link from "next/link";
import { Geist, Geist_Mono } from "next/font/google";
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  Building2,
  FileText,
  Landmark,
  LayoutDashboard,
  UploadCloud,
} from "lucide-react";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Andrade Financeiro",
  description: "Gestao financeira e documental da Andrade Fartes TI",
};

const navigation = [
  { href: "/", label: "Visao geral", icon: LayoutDashboard },
  { href: "/intake", label: "Importar", icon: UploadCloud },
  { href: "/documents", label: "Documentos", icon: FileText },
  { href: "/payables", label: "Contas a pagar", icon: ArrowUpFromLine },
  { href: "/receivables", label: "Contas a receber", icon: ArrowDownToLine },
  { href: "/movements", label: "Movimentacoes", icon: Landmark },
];

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${geistSans.variable} ${geistMono.variable}`}>
      <body className="min-h-screen bg-[#f5f6f2] text-slate-950 antialiased">
        <div className="min-h-screen lg:grid lg:grid-cols-[250px_1fr]">
          <aside className="border-b border-slate-800 bg-[#101c2c] px-5 py-5 text-white lg:sticky lg:top-0 lg:h-screen lg:border-b-0 lg:border-r">
            <Link href="/" className="flex items-center gap-3">
              <span className="grid size-10 place-items-center rounded-xl bg-emerald-400 text-[#101c2c]">
                <Building2 size={21} strokeWidth={2.4} />
              </span>
              <span>
                <strong className="block text-sm tracking-wide">ANDRADE FARTES</strong>
                <span className="text-xs text-slate-400">Financeiro local</span>
              </span>
            </Link>
            <nav className="mt-6 flex gap-2 overflow-x-auto pb-1 lg:mt-10 lg:flex-col lg:overflow-visible">
              {navigation.map(({ href, label, icon: Icon }) => (
                <Link
                  key={href}
                  href={href}
                  className="flex shrink-0 items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-slate-300 transition hover:bg-white/10 hover:text-white"
                >
                  <Icon size={18} />
                  {label}
                </Link>
              ))}
            </nav>
            <div className="mt-8 hidden rounded-xl border border-white/10 bg-white/5 p-4 lg:block">
              <p className="text-xs uppercase tracking-wider text-slate-500">Empresa</p>
              <p className="mt-2 text-sm font-medium">Andrade Fartes TI Ltda.</p>
              <p className="mt-1 font-mono text-xs text-slate-400">65.186.307/0001-74</p>
            </div>
          </aside>
          <main className="min-w-0 p-5 sm:p-8 lg:p-10">{children}</main>
        </div>
      </body>
    </html>
  );
}
