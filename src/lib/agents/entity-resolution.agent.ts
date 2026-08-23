import { normalizeTaxId } from "@/lib/utils/document";
import type {
  CanonicalDocumentData,
  CanonicalParty,
  FinancialDirection,
} from "@/types/finance";

export interface ResolvedDocumentContext {
  direction: FinancialDirection;
  counterparty: CanonicalParty;
  counterpartyType: "CLIENT" | "SUPPLIER";
}

export class EntityResolutionError extends Error {
  constructor(
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "EntityResolutionError";
  }
}

export class EntityResolutionAgent {
  resolve(
    canonical: CanonicalDocumentData,
    companyDocument: string,
  ): ResolvedDocumentContext {
    const company = normalizeTaxId(companyDocument);
    const emitter = normalizeTaxId(canonical.emitter.document);
    const receiver = normalizeTaxId(canonical.receiver.document);

    if (emitter === company && receiver !== company) {
      return {
        direction: "RECEIVABLE",
        counterparty: canonical.receiver,
        counterpartyType: "CLIENT",
      };
    }

    if (receiver === company && emitter !== company) {
      return {
        direction: "PAYABLE",
        counterparty: canonical.emitter,
        counterpartyType: "SUPPLIER",
      };
    }

    throw new EntityResolutionError(
      "COMPANY_NOT_IDENTIFIED",
      "The configured company must be exactly one side of the fiscal document",
    );
  }
}
