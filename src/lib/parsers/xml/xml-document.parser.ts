import { XMLParser, XMLValidator } from "fast-xml-parser";
import type { CanonicalDocumentData } from "@/types/finance";
import { asRecord, DocumentExtractionError, optionalRecord } from "./common";
import { parseNfe55 } from "./nfe55.parser";
import { parseNationalNfse } from "./nfse-national.parser";

const parser = new XMLParser({
  ignoreAttributes: false,
  removeNSPrefix: true,
  parseTagValue: false,
  parseAttributeValue: false,
  trimValues: true,
});

export function parseFiscalXml(
  documentId: string,
  xml: string | Uint8Array,
): CanonicalDocumentData {
  const source = typeof xml === "string" ? xml : new TextDecoder("utf-8").decode(xml);
  const validation = XMLValidator.validate(source);
  if (validation !== true) {
    throw new DocumentExtractionError(
      "INVALID_XML",
      `Invalid XML near line ${validation.err.line}: ${validation.err.msg}`,
    );
  }

  const parsed = asRecord(parser.parse(source), "XML root");
  const nfse = optionalRecord(parsed.NFSe);
  if (nfse) return parseNationalNfse(documentId, nfse);

  const nfeProcess = optionalRecord(parsed.nfeProc);
  if (nfeProcess) return parseNfe55(documentId, nfeProcess);

  const nfe = optionalRecord(parsed.NFe);
  if (nfe) return parseNfe55(documentId, { NFe: nfe });

  throw new DocumentExtractionError(
    "UNSUPPORTED_XML_DOCUMENT",
    "Supported XML formats are NF-e model 55 and the national NFS-e standard",
  );
}
