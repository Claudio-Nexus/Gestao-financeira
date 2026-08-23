CREATE TYPE "public"."account_type" AS ENUM('CHECKING', 'SAVINGS', 'CASH', 'OTHER');--> statement-breakpoint
CREATE TYPE "public"."audit_severity" AS ENUM('INFO', 'WARNING', 'ERROR');--> statement-breakpoint
CREATE TYPE "public"."audit_status" AS ENUM('OPEN', 'RESOLVED');--> statement-breakpoint
CREATE TYPE "public"."bank_entry_source" AS ENUM('OFX', 'MANUAL');--> statement-breakpoint
CREATE TYPE "public"."category_type" AS ENUM('INCOME', 'EXPENSE');--> statement-breakpoint
CREATE TYPE "public"."document_file_type" AS ENUM('XML', 'PDF');--> statement-breakpoint
CREATE TYPE "public"."document_status" AS ENUM('QUEUED', 'EXTRACTING', 'EXTRACTED', 'PENDING_HUMAN_REVIEW', 'PROCESSED', 'ERROR');--> statement-breakpoint
CREATE TYPE "public"."entity_type" AS ENUM('CLIENT', 'SUPPLIER', 'BOTH');--> statement-breakpoint
CREATE TYPE "public"."fiscal_document_type" AS ENUM('NFE_55', 'NFSE_NATIONAL', 'NFSE_MUNICIPAL', 'RECEIPT', 'BOLETO', 'OTHER');--> statement-breakpoint
CREATE TYPE "public"."import_status" AS ENUM('PROCESSING', 'PROCESSED', 'ERROR');--> statement-breakpoint
CREATE TYPE "public"."transaction_status" AS ENUM('PENDING_DETAILS', 'PENDING', 'PARTIALLY_SETTLED', 'SETTLED', 'OVERDUE', 'CANCELLED');--> statement-breakpoint
CREATE TYPE "public"."transaction_type" AS ENUM('PAYABLE', 'RECEIVABLE');--> statement-breakpoint
CREATE TABLE "audit_findings" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"document_id" uuid,
	"invoice_id" uuid,
	"code" varchar(64) NOT NULL,
	"severity" "audit_severity" NOT NULL,
	"status" "audit_status" DEFAULT 'OPEN' NOT NULL,
	"message" text NOT NULL,
	"details" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"resolved_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "bank_transactions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"account_id" uuid NOT NULL,
	"ofx_import_id" uuid,
	"source" "bank_entry_source" NOT NULL,
	"external_id" varchar(255),
	"posted_date" date NOT NULL,
	"amount_cents" bigint NOT NULL,
	"description" varchar(500) NOT NULL,
	"memo" text,
	"raw_metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "categories" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(100) NOT NULL,
	"type" "category_type" NOT NULL,
	"parent_id" uuid,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "company_profile" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"normalized_document" varchar(14) NOT NULL,
	"legal_name" varchar(255) NOT NULL,
	"trade_name" varchar(255),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "company_profile_normalized_document_unique" UNIQUE("normalized_document")
);
--> statement-breakpoint
CREATE TABLE "documents" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"original_filename" varchar(255) NOT NULL,
	"file_type" "document_file_type" NOT NULL,
	"mime_type" varchar(100) NOT NULL,
	"size_bytes" bigint NOT NULL,
	"storage_path" varchar(500) NOT NULL,
	"file_hash_sha256" varchar(64) NOT NULL,
	"status" "document_status" DEFAULT 'QUEUED' NOT NULL,
	"extraction_confidence_bps" integer,
	"raw_extraction" jsonb,
	"error_code" varchar(64),
	"error_message" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "entities" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"type" "entity_type" DEFAULT 'SUPPLIER' NOT NULL,
	"normalized_document" varchar(32) NOT NULL,
	"legal_name" varchar(255) NOT NULL,
	"trade_name" varchar(255),
	"email" varchar(255),
	"phone" varchar(50),
	"address" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "financial_accounts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(100) NOT NULL,
	"type" "account_type" DEFAULT 'CHECKING' NOT NULL,
	"bank_code" varchar(16),
	"branch" varchar(32),
	"account_number" varchar(64),
	"initial_balance_cents" bigint DEFAULT 0 NOT NULL,
	"initial_balance_date" date,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "financial_transactions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"invoice_id" uuid,
	"entity_id" uuid NOT NULL,
	"category_id" uuid,
	"type" "transaction_type" NOT NULL,
	"status" "transaction_status" DEFAULT 'PENDING_DETAILS' NOT NULL,
	"description" varchar(255) NOT NULL,
	"installment_number" integer DEFAULT 1 NOT NULL,
	"total_installments" integer DEFAULT 1 NOT NULL,
	"due_date" date,
	"expected_amount_cents" bigint NOT NULL,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "invoice_documents" (
	"invoice_id" uuid NOT NULL,
	"document_id" uuid NOT NULL,
	"is_primary" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "invoice_documents_invoice_id_document_id_pk" PRIMARY KEY("invoice_id","document_id")
);
--> statement-breakpoint
CREATE TABLE "invoices" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"entity_id" uuid NOT NULL,
	"document_type" "fiscal_document_type" NOT NULL,
	"direction" "transaction_type" NOT NULL,
	"fiscal_key" varchar(64),
	"number" varchar(64) NOT NULL,
	"series" varchar(32),
	"issue_date" date NOT NULL,
	"gross_amount_cents" bigint NOT NULL,
	"net_amount_cents" bigint NOT NULL,
	"withheld_amount_cents" bigint DEFAULT 0 NOT NULL,
	"taxes_amount_cents" bigint DEFAULT 0 NOT NULL,
	"raw_metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ofx_imports" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"account_id" uuid NOT NULL,
	"filename" varchar(255) NOT NULL,
	"file_hash_sha256" varchar(64) NOT NULL,
	"status" "import_status" DEFAULT 'PROCESSING' NOT NULL,
	"period_start" date,
	"period_end" date,
	"imported_count" integer DEFAULT 0 NOT NULL,
	"skipped_count" integer DEFAULT 0 NOT NULL,
	"error_message" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "reconciliation_matches" (
	"settlement_id" uuid NOT NULL,
	"bank_transaction_id" uuid NOT NULL,
	"matched_amount_cents" bigint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "reconciliation_matches_settlement_id_bank_transaction_id_pk" PRIMARY KEY("settlement_id","bank_transaction_id")
);
--> statement-breakpoint
CREATE TABLE "settlements" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"transaction_id" uuid NOT NULL,
	"settlement_date" date NOT NULL,
	"principal_amount_cents" bigint NOT NULL,
	"interest_amount_cents" bigint DEFAULT 0 NOT NULL,
	"penalty_amount_cents" bigint DEFAULT 0 NOT NULL,
	"discount_amount_cents" bigint DEFAULT 0 NOT NULL,
	"notes" text,
	"reversed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "audit_findings" ADD CONSTRAINT "audit_findings_document_id_documents_id_fk" FOREIGN KEY ("document_id") REFERENCES "public"."documents"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "audit_findings" ADD CONSTRAINT "audit_findings_invoice_id_invoices_id_fk" FOREIGN KEY ("invoice_id") REFERENCES "public"."invoices"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bank_transactions" ADD CONSTRAINT "bank_transactions_account_id_financial_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."financial_accounts"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bank_transactions" ADD CONSTRAINT "bank_transactions_ofx_import_id_ofx_imports_id_fk" FOREIGN KEY ("ofx_import_id") REFERENCES "public"."ofx_imports"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "categories" ADD CONSTRAINT "categories_parent_id_categories_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."categories"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "financial_transactions" ADD CONSTRAINT "financial_transactions_invoice_id_invoices_id_fk" FOREIGN KEY ("invoice_id") REFERENCES "public"."invoices"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "financial_transactions" ADD CONSTRAINT "financial_transactions_entity_id_entities_id_fk" FOREIGN KEY ("entity_id") REFERENCES "public"."entities"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "financial_transactions" ADD CONSTRAINT "financial_transactions_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invoice_documents" ADD CONSTRAINT "invoice_documents_invoice_id_invoices_id_fk" FOREIGN KEY ("invoice_id") REFERENCES "public"."invoices"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invoice_documents" ADD CONSTRAINT "invoice_documents_document_id_documents_id_fk" FOREIGN KEY ("document_id") REFERENCES "public"."documents"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invoices" ADD CONSTRAINT "invoices_entity_id_entities_id_fk" FOREIGN KEY ("entity_id") REFERENCES "public"."entities"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ofx_imports" ADD CONSTRAINT "ofx_imports_account_id_financial_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."financial_accounts"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reconciliation_matches" ADD CONSTRAINT "reconciliation_matches_settlement_id_settlements_id_fk" FOREIGN KEY ("settlement_id") REFERENCES "public"."settlements"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reconciliation_matches" ADD CONSTRAINT "reconciliation_matches_bank_transaction_id_bank_transactions_id_fk" FOREIGN KEY ("bank_transaction_id") REFERENCES "public"."bank_transactions"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "settlements" ADD CONSTRAINT "settlements_transaction_id_financial_transactions_id_fk" FOREIGN KEY ("transaction_id") REFERENCES "public"."financial_transactions"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "audit_findings_status_idx" ON "audit_findings" USING btree ("status");--> statement-breakpoint
CREATE UNIQUE INDEX "bank_transactions_account_external_uidx" ON "bank_transactions" USING btree ("account_id","external_id");--> statement-breakpoint
CREATE INDEX "bank_transactions_posted_date_idx" ON "bank_transactions" USING btree ("posted_date");--> statement-breakpoint
CREATE INDEX "categories_parent_idx" ON "categories" USING btree ("parent_id");--> statement-breakpoint
CREATE UNIQUE INDEX "documents_hash_uidx" ON "documents" USING btree ("file_hash_sha256");--> statement-breakpoint
CREATE INDEX "documents_status_idx" ON "documents" USING btree ("status");--> statement-breakpoint
CREATE UNIQUE INDEX "entities_document_uidx" ON "entities" USING btree ("normalized_document");--> statement-breakpoint
CREATE INDEX "financial_transactions_due_date_idx" ON "financial_transactions" USING btree ("due_date");--> statement-breakpoint
CREATE INDEX "financial_transactions_status_idx" ON "financial_transactions" USING btree ("status");--> statement-breakpoint
CREATE INDEX "financial_transactions_entity_idx" ON "financial_transactions" USING btree ("entity_id");--> statement-breakpoint
CREATE UNIQUE INDEX "invoices_type_fiscal_key_uidx" ON "invoices" USING btree ("document_type","fiscal_key");--> statement-breakpoint
CREATE INDEX "invoices_entity_idx" ON "invoices" USING btree ("entity_id");--> statement-breakpoint
CREATE INDEX "invoices_issue_date_idx" ON "invoices" USING btree ("issue_date");--> statement-breakpoint
CREATE UNIQUE INDEX "ofx_imports_account_hash_uidx" ON "ofx_imports" USING btree ("account_id","file_hash_sha256");--> statement-breakpoint
CREATE INDEX "settlements_transaction_idx" ON "settlements" USING btree ("transaction_id");