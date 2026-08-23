import { PageHeader } from "@/components/page-header";
import { TransactionTable } from "@/components/transaction-table";
import { getAccounts, getTransactions } from "@/lib/queries/finance";

export const dynamic = "force-dynamic";

export default async function PayablesPage() {
  const [transactions, accounts] = await Promise.all([getTransactions("PAYABLE"), getAccounts()]);
  return <div><PageHeader eyebrow="Obrigacoes" title="Contas a pagar" description="Defina vencimentos ausentes e registre baixas totais ou parciais com movimentacao bancaria conciliada." /><TransactionTable transactions={transactions} accounts={accounts} /></div>;
}
