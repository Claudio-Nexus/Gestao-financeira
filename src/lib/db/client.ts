import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

const connectionString =
  process.env.DATABASE_URL ??
  "postgresql://finance:finance@localhost:5433/finance";

const globalForDatabase = globalThis as typeof globalThis & {
  financePool?: Pool;
};

const pool =
  globalForDatabase.financePool ??
  new Pool({
    connectionString,
    max: 10,
  });

if (process.env.NODE_ENV !== "production") {
  globalForDatabase.financePool = pool;
}

export const db = drizzle(pool, { schema });

export async function closeDatabase(): Promise<void> {
  await pool.end();
}
