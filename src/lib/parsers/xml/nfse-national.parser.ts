import type { CanonicalDocumentData } from "@/types/finance";
import {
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

export function parseNationalNfse(
  documentId: string,
  nfseRoot: XmlRecord,
): CanonicalDocumentData {
  const info = asRecord(nfseRoot.infNFSe, "NFSe.infNFSe");
  const emitter = asRecord(info.emit, "NFSe.infNFSe.emit");
  const dps = asRecord(info.DPS, "NFSe.infNFSe.DPS");
  const dpsInfo = asRecord(dps.infDPS, "NFSe.infNFSe.DPS.infDPS");
  const receiver = asRecord(dpsInfo.toma, "NFSe.infNFSe.DPS.infDPS.toma");
  const values = asRecord(info.valores, "NFSe.infNFSe.valores");
  const service = optionalRecord(dpsInfo.serv);
  const serviceCode = service ? optionalRecord(service.cServ) : undefined;
  const id = requiredText(info["@_Id"], "NFSe.infNFSe.@_Id");

  return {
    documentId,
    documentType: "NFSE_NATIONAL",
    fiscalKey: id.replace(/^NFS/, ""),
    invoiceNumber: requiredText(info.nNFSe, "NFSe.infNFSe.nNFSe"),
    series: optionalText(dpsInfo.serie) ?? null,
    issueDate: dateOnly(info.dhProc ?? dpsInfo.dhEmi, "NFSe issue date"),
    emitter: {
      document: requiredText(emitter.CNPJ ?? emitter.CPF, "NFSe emitter document"),
      name: requiredText(emitter.xNome, "NFSe emitter name"),
      email: optionalText(emitter.email) ?? null,
      phone: optionalText(emitter.fone) ?? null,
      address: optionalRecord(emitter.enderNac),
    },
    receiver: {
      document: requiredText(receiver.CNPJ ?? receiver.CPF ?? receiver.NIF, "NFSe receiver document"),
      name: requiredText(receiver.xNome, "NFSe receiver name"),
      email: optionalText(receiver.email) ?? null,
      phone: optionalText(receiver.fone) ?? null,
      address: optionalRecord(receiver.end),
    },
    totals: {
      grossCents: money(values.vBC, "NFSe gross amount"),
      netCents: money(values.vLiq, "NFSe net amount"),
      withheldCents: optionalMoney(values.vTotalRet),
      taxesCents: optionalMoney(values.vISSQN),
    },
    installments: [],
    rawDescription: optionalText(serviceCode?.xDescServ) ?? null,
    extractionConfidenceBps: 10_000,
    rawMetadata: stripDigitalSignatureMetadata(info) as Record<string, unknown>,
  };
}
