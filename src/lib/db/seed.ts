import { companyProfile, financialAccounts } from "./schema";
import { closeDatabase, db } from "./client";

const normalizedDocument = process.env.COMPANY_DOCUMENT ?? "65186307000174";

async function main(): Promise<void> {
  try {
    await db
      .insert(companyProfile)
      .values({
        normalizedDocument,
        legalName: "ANDRADE FARTES TI LTDA",
      })
      .onConflictDoUpdate({
        target: companyProfile.normalizedDocument,
        set: {
          legalName: "ANDRADE FARTES TI LTDA",
          updatedAt: new Date(),
        },
      });
    console.log(`Company profile ready for CNPJ ${normalizedDocument}`);

    const [account] = await db.select().from(financialAccounts).limit(1);
    if (!account) {
      await db.insert(financialAccounts).values({
        name: "Conta principal",
        type: "CHECKING",
        initialBalanceCents: 0n,
        initialBalanceDate: new Date().toISOString().slice(0, 10),
      });
      console.log("Default financial account created");
    }
  } finally {
    await closeDatabase();
  }
}

void main();
