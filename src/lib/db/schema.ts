import { sql } from "drizzle-orm";
import {
  bigint,
  bigserial,
  boolean,
  date,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";

const createdAt = timestamp("created_at", { withTimezone: true })
  .notNull()
  .defaultNow();
const updatedAt = timestamp("updated_at", { withTimezone: true })
  .notNull()
  .defaultNow();

export const entityTypeEnum = pgEnum("entity_type", ["CLIENT", "SUPPLIER", "BOTH"]);
export const categoryTypeEnum = pgEnum("category_type", ["INCOME", "EXPENSE"]);
export const accountTypeEnum = pgEnum("account_type", [
  "CHECKING",
  "SAVINGS",
  "CASH",
  "OTHER",
]);
export const documentFileTypeEnum = pgEnum("document_file_type", ["XML", "PDF"]);
export const documentStatusEnum = pgEnum("document_status", [
  "QUEUED",
  "EXTRACTING",
  "EXTRACTED",
  "PENDING_HUMAN_REVIEW",
  "PROCESSED",
  "ERROR",
]);
export const fiscalDocumentTypeEnum = pgEnum("fiscal_document_type", [
  "NFE_55",
  "NFSE_NATIONAL",
  "NFSE_MUNICIPAL",
  "RECEIPT",
  "BOLETO",
  "OTHER",
]);
export const transactionTypeEnum = pgEnum("transaction_type", [
  "PAYABLE",
  "RECEIVABLE",
]);
export const transactionStatusEnum = pgEnum("transaction_status", [
  "PENDING_DETAILS",
  "PENDING",
  "PARTIALLY_SETTLED",
  "SETTLED",
  "OVERDUE",
  "CANCELLED",
]);
export const bankEntrySourceEnum = pgEnum("bank_entry_source", ["OFX", "MANUAL"]);
export const importStatusEnum = pgEnum("import_status", [
  "PROCESSING",
  "PROCESSED",
  "ERROR",
]);
export const auditSeverityEnum = pgEnum("audit_severity", [
  "INFO",
  "WARNING",
  "ERROR",
]);
export const auditStatusEnum = pgEnum("audit_status", ["OPEN", "RESOLVED"]);

export const companyProfile = pgTable("company_profile", {
  id: uuid("id").primaryKey().defaultRandom(),
  normalizedDocument: varchar("normalized_document", { length: 14 })
    .notNull()
    .unique(),
  legalName: varchar("legal_name", { length: 255 }).notNull(),
  tradeName: varchar("trade_name", { length: 255 }),
  createdAt,
  updatedAt,
});

export const entities = pgTable(
  "entities",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    type: entityTypeEnum("type").notNull().default("SUPPLIER"),
    normalizedDocument: varchar("normalized_document", { length: 32 }).notNull(),
    legalName: varchar("legal_name", { length: 255 }).notNull(),
    tradeName: varchar("trade_name", { length: 255 }),
    email: varchar("email", { length: 255 }),
    phone: varchar("phone", { length: 50 }),
    address: jsonb("address").$type<Record<string, unknown>>().notNull().default({}),
    createdAt,
    updatedAt,
  },
  (table) => [uniqueIndex("entities_document_uidx").on(table.normalizedDocument)],
);

export const categories = pgTable(
  "categories",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: varchar("name", { length: 100 }).notNull(),
    type: categoryTypeEnum("type").notNull(),
    parentId: uuid("parent_id").references((): AnyPgColumn => categories.id, {
      onDelete: "set null",
    }),
    active: boolean("active").notNull().default(true),
    createdAt,
    updatedAt,
  },
  (table) => [index("categories_parent_idx").on(table.parentId)],
);

export const financialAccounts = pgTable("financial_accounts", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: varchar("name", { length: 100 }).notNull(),
  type: accountTypeEnum("type").notNull().default("CHECKING"),
  bankCode: varchar("bank_code", { length: 16 }),
  branch: varchar("branch", { length: 32 }),
  accountNumber: varchar("account_number", { length: 64 }),
  initialBalanceCents: bigint("initial_balance_cents", { mode: "bigint" })
    .notNull()
    .default(sql`0`),
  initialBalanceDate: date("initial_balance_date"),
  active: boolean("active").notNull().default(true),
  createdAt,
  updatedAt,
});

export const documents = pgTable(
  "documents",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    originalFilename: varchar("original_filename", { length: 255 }).notNull(),
    fileType: documentFileTypeEnum("file_type").notNull(),
    mimeType: varchar("mime_type", { length: 100 }).notNull(),
    sizeBytes: bigint("size_bytes", { mode: "bigint" }).notNull(),
    storagePath: varchar("storage_path", { length: 500 }).notNull(),
    fileHashSha256: varchar("file_hash_sha256", { length: 64 }).notNull(),
    status: documentStatusEnum("status").notNull().default("QUEUED"),
    extractionConfidenceBps: integer("extraction_confidence_bps"),
    rawExtraction: jsonb("raw_extraction").$type<Record<string, unknown>>(),
    errorCode: varchar("error_code", { length: 64 }),
    errorMessage: text("error_message"),
    createdAt,
    updatedAt,
  },
  (table) => [
    uniqueIndex("documents_hash_uidx").on(table.fileHashSha256),
    index("documents_status_idx").on(table.status),
  ],
);

export const invoices = pgTable(
  "invoices",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    entityId: uuid("entity_id")
      .notNull()
      .references(() => entities.id, { onDelete: "restrict" }),
    documentType: fiscalDocumentTypeEnum("document_type").notNull(),
    direction: transactionTypeEnum("direction").notNull(),
    fiscalKey: varchar("fiscal_key", { length: 64 }),
    number: varchar("number", { length: 64 }).notNull(),
    series: varchar("series", { length: 32 }),
    issueDate: date("issue_date").notNull(),
    grossAmountCents: bigint("gross_amount_cents", { mode: "bigint" }).notNull(),
    netAmountCents: bigint("net_amount_cents", { mode: "bigint" }).notNull(),
    withheldAmountCents: bigint("withheld_amount_cents", { mode: "bigint" })
      .notNull()
      .default(sql`0`),
    taxesAmountCents: bigint("taxes_amount_cents", { mode: "bigint" })
      .notNull()
      .default(sql`0`),
    rawMetadata: jsonb("raw_metadata").$type<Record<string, unknown>>().notNull().default({}),
    createdAt,
    updatedAt,
  },
  (table) => [
    uniqueIndex("invoices_type_fiscal_key_uidx").on(
      table.documentType,
      table.fiscalKey,
    ),
    index("invoices_entity_idx").on(table.entityId),
    index("invoices_issue_date_idx").on(table.issueDate),
  ],
);

export const invoiceDocuments = pgTable(
  "invoice_documents",
  {
    invoiceId: uuid("invoice_id")
      .notNull()
      .references(() => invoices.id, { onDelete: "cascade" }),
    documentId: uuid("document_id")
      .notNull()
      .references(() => documents.id, { onDelete: "restrict" }),
    isPrimary: boolean("is_primary").notNull().default(false),
    createdAt,
  },
  (table) => [primaryKey({ columns: [table.invoiceId, table.documentId] })],
);

export const financialTransactions = pgTable(
  "financial_transactions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    invoiceId: uuid("invoice_id").references(() => invoices.id, {
      onDelete: "set null",
    }),
    entityId: uuid("entity_id")
      .notNull()
      .references(() => entities.id, { onDelete: "restrict" }),
    categoryId: uuid("category_id").references(() => categories.id, {
      onDelete: "set null",
    }),
    type: transactionTypeEnum("type").notNull(),
    status: transactionStatusEnum("status").notNull().default("PENDING_DETAILS"),
    description: varchar("description", { length: 255 }).notNull(),
    installmentNumber: integer("installment_number").notNull().default(1),
    totalInstallments: integer("total_installments").notNull().default(1),
    dueDate: date("due_date"),
    expectedAmountCents: bigint("expected_amount_cents", { mode: "bigint" }).notNull(),
    notes: text("notes"),
    createdAt,
    updatedAt,
  },
  (table) => [
    index("financial_transactions_due_date_idx").on(table.dueDate),
    index("financial_transactions_status_idx").on(table.status),
    index("financial_transactions_entity_idx").on(table.entityId),
  ],
);

export const ofxImports = pgTable(
  "ofx_imports",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    accountId: uuid("account_id")
      .notNull()
      .references(() => financialAccounts.id, { onDelete: "restrict" }),
    filename: varchar("filename", { length: 255 }).notNull(),
    fileHashSha256: varchar("file_hash_sha256", { length: 64 }).notNull(),
    status: importStatusEnum("status").notNull().default("PROCESSING"),
    periodStart: date("period_start"),
    periodEnd: date("period_end"),
    importedCount: integer("imported_count").notNull().default(0),
    skippedCount: integer("skipped_count").notNull().default(0),
    errorMessage: text("error_message"),
    createdAt,
    updatedAt,
  },
  (table) => [
    uniqueIndex("ofx_imports_account_hash_uidx").on(
      table.accountId,
      table.fileHashSha256,
    ),
  ],
);

export const bankTransactions = pgTable(
  "bank_transactions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    accountId: uuid("account_id")
      .notNull()
      .references(() => financialAccounts.id, { onDelete: "restrict" }),
    ofxImportId: uuid("ofx_import_id").references(() => ofxImports.id, {
      onDelete: "set null",
    }),
    source: bankEntrySourceEnum("source").notNull(),
    externalId: varchar("external_id", { length: 255 }),
    postedDate: date("posted_date").notNull(),
    amountCents: bigint("amount_cents", { mode: "bigint" }).notNull(),
    description: varchar("description", { length: 500 }).notNull(),
    memo: text("memo"),
    rawMetadata: jsonb("raw_metadata").$type<Record<string, unknown>>().notNull().default({}),
    createdAt,
    updatedAt,
  },
  (table) => [
    uniqueIndex("bank_transactions_account_external_uidx").on(
      table.accountId,
      table.externalId,
    ),
    index("bank_transactions_posted_date_idx").on(table.postedDate),
  ],
);

export const settlements = pgTable(
  "settlements",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    transactionId: uuid("transaction_id")
      .notNull()
      .references(() => financialTransactions.id, { onDelete: "restrict" }),
    settlementDate: date("settlement_date").notNull(),
    principalAmountCents: bigint("principal_amount_cents", { mode: "bigint" }).notNull(),
    interestAmountCents: bigint("interest_amount_cents", { mode: "bigint" })
      .notNull()
      .default(sql`0`),
    penaltyAmountCents: bigint("penalty_amount_cents", { mode: "bigint" })
      .notNull()
      .default(sql`0`),
    discountAmountCents: bigint("discount_amount_cents", { mode: "bigint" })
      .notNull()
      .default(sql`0`),
    notes: text("notes"),
    reversedAt: timestamp("reversed_at", { withTimezone: true }),
    createdAt,
    updatedAt,
  },
  (table) => [index("settlements_transaction_idx").on(table.transactionId)],
);

export const reconciliationMatches = pgTable(
  "reconciliation_matches",
  {
    settlementId: uuid("settlement_id")
      .notNull()
      .references(() => settlements.id, { onDelete: "cascade" }),
    bankTransactionId: uuid("bank_transaction_id")
      .notNull()
      .references(() => bankTransactions.id, { onDelete: "restrict" }),
    matchedAmountCents: bigint("matched_amount_cents", { mode: "bigint" }).notNull(),
    createdAt,
  },
  (table) => [primaryKey({ columns: [table.settlementId, table.bankTransactionId] })],
);

export const auditFindings = pgTable(
  "audit_findings",
  {
    id: bigserial("id", { mode: "bigint" }).primaryKey(),
    documentId: uuid("document_id").references(() => documents.id, {
      onDelete: "cascade",
    }),
    invoiceId: uuid("invoice_id").references(() => invoices.id, {
      onDelete: "cascade",
    }),
    code: varchar("code", { length: 64 }).notNull(),
    severity: auditSeverityEnum("severity").notNull(),
    status: auditStatusEnum("status").notNull().default("OPEN"),
    message: text("message").notNull(),
    details: jsonb("details").$type<Record<string, unknown>>().notNull().default({}),
    resolvedAt: timestamp("resolved_at", { withTimezone: true }),
    createdAt,
  },
  (table) => [index("audit_findings_status_idx").on(table.status)],
);
