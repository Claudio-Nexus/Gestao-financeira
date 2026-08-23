import type { CanonicalDocumentData, CanonicalInstallment } from "@/types/finance";
import {
  arrayOf,
  asRecord,
  dateOnly,
  money,
  optionalMoney,
  optionalRecord,
  optionalText,
  requiredText,
  stripDigitalSignatureMetadata,
  type XmlRecord,
} from "./common";

export function parseNfe55(
  documentId: string,
  documentRoot: XmlRecord,
): CanonicalDocumentData {
  const nfe = optionalRecord(documentRoot.NFe) ?? documentRoot;
  const info = asRecord(nfe.infNFe, "NFe.infNFe");
  const ide = asRecord(info.ide, "NFe.infNFe.ide");
  const emitter = asRecord(info.emit, "NFe.infNFe.emit");
  const receiver = asRecord(info.dest, "NFe.infNFe.dest");
  const total = asRecord(info.total, "NFe.infNFe.total");
  const icmsTotal = asRecord(total.ICMSTot, "NFe.infNFe.total.ICMSTot");
  const billing = optionalRecord(info.cobr);
  const protocol = optionalRecord(documentRoot.protNFe);
  const protocolInfo = protocol ? optionalRecord(protocol.infProt) : undefined;
  const id = requiredText(info["@_Id"], "NFe.infNFe.@_Id");

  const installments: CanonicalInstallment[] = arrayOf(
    billing?.dup as XmlRecord | XmlRecord[] | undefined,
  ).map((item, index) => {
    const installment = asRecord(item, `NFe installment ${index + 1}`);
    const rawNumber = optionalText(installment.nDup);
    return {
      installmentNumber: rawNumber ? Number.parseInt(rawNumber, 10) || index + 1 : index + 1,
      dueDate: dateOnly(installment.dVenc, `NFe installment ${index + 1} due date`),
      amountCents: money(installment.vDup, `NFe installment ${index + 1} amount`),
    };
  });

  return {
    documentId,
    documentType: "NFE_55",
    fiscalKey: optionalText(protocolInfo?.chNFe) ?? id.replace(/^NFe/, ""),
    invoiceNumber: requiredText(ide.nNF, "NFe.infNFe.ide.nNF"),
    series: optionalText(ide.serie) ?? null,
    issueDate: dateOnly(ide.dhEmi ?? ide.dEmi, "NFe issue date"),
    emitter: {
      document: requiredText(emitter.CNPJ ?? emitter.CPF, "NFe emitter document"),
      name: requiredText(emitter.xNome, "NFe emitter name"),
      tradeName: optionalText(emitter.xFant) ?? null,
      address: optionalRecord(emitter.enderEmit),
    },
    receiver: {
      document: requiredText(receiver.CNPJ ?? receiver.CPF ?? receiver.idEstrangeiro, "NFe receiver document"),
      name: requiredText(receiver.xNome, "NFe receiver name"),
      email: optionalText(receiver.email) ?? null,
      address: optionalRecord(receiver.enderDest),
    },
    totals: {
      grossCents: money(icmsTotal.vNF, "NFe gross amount"),
      netCents: money(icmsTotal.vNF, "NFe net amount"),
      withheldCents: 0n,
      taxesCents: optionalMoney(icmsTotal.vTotTrib),
    },
    installments,
    rawDescription: null,
    extractionConfidenceBps: 10_000,
    rawMetadata: stripDigitalSignatureMetadata(info) as Record<string, unknown>,
  };
}
