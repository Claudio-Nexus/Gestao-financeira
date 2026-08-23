import { PageHeader } from "@/components/page-header";
import { TransactionTable } from "@/components/transaction-table";
import { getAccounts, getTransactions } from "@/lib/queries/finance";

export const dynamic = "force-dynamic";

export default async function ReceivablesPage() {
  const [transactions, accounts] = await Promise.all([getTransactions("RECEIVABLE"), getAccounts()]);
  return <div><PageHeader eyebrow="Entradas" title="Contas a receber" description="Recebiveis gerados quando a Andrade figura como prestadora ou emitente do documento." /><TransactionTable transactions={transactions} accounts={accounts} /></div>;
}
