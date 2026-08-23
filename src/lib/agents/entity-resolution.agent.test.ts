import { describe, expect, it } from "vitest";
import type { CanonicalDocumentData } from "@/types/finance";
import { EntityResolutionAgent } from "./entity-resolution.agent";

const canonical = {
  emitter: { document: "25330241000120", name: "BLUEPARTNER SOLUCOES EM TI LTDA" },
  receiver: { document: "65186307000174", name: "ANDRADE FARTES TI LTDA" },
} as CanonicalDocumentData;

describe("EntityResolutionAgent", () => {
  it("classifies the supplied NFS-e as payable", () => {
    const result = new EntityResolutionAgent().resolve(canonical, "65.186.307/0001-74");
    expect(result.direction).toBe("PAYABLE");
    expect(result.counterparty.document).toBe("25330241000120");
    expect(result.counterpartyType).toBe("SUPPLIER");
  });

  it("classifies an emitted document as receivable", () => {
    const result = new EntityResolutionAgent().resolve(
      { ...canonical, emitter: canonical.receiver, receiver: canonical.emitter },
      "65186307000174",
    );
    expect(result.direction).toBe("RECEIVABLE");
    expect(result.counterpartyType).toBe("CLIENT");
  });
});
