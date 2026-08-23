import { describe, expect, it } from "vitest";
import { parseFiscalXml } from "./xml-document.parser";

const NATIONAL_NFSE_FIXTURE = `<?xml version="1.0" encoding="utf-8"?>
<NFSe versao="1.01" xmlns="http://www.sped.fazenda.gov.br/nfse">
  <infNFSe Id="NFS42024042200000000000000000000000007900000000000000">
    <nNFSe>79</nNFSe>
    <dhProc>2026-08-17T14:56:52-03:00</dhProc>
    <emit>
      <CNPJ>25330241000120</CNPJ>
      <xNome>FORNECEDOR DE TESTE LTDA</xNome>
    </emit>
    <valores>
      <vBC>2500.00</vBC>
      <vISSQN>50.00</vISSQN>
      <vTotalRet>153.75</vTotalRet>
      <vLiq>2346.25</vLiq>
    </valores>
    <DPS versao="1.01">
      <infDPS Id="DPS420240400000000000000000000000000000000001">
        <dhEmi>2026-08-17T14:56:34-03:00</dhEmi>
        <serie>900</serie>
        <toma>
          <CNPJ>65186307000174</CNPJ>
          <xNome>ANDRADE FARTES TI LTDA</xNome>
        </toma>
        <serv><cServ><xDescServ>Suporte tecnico em informatica</xDescServ></cServ></serv>
      </infDPS>
    </DPS>
  </infNFSe>
</NFSe>`;

const NFE_55_FIXTURE = `<?xml version="1.0" encoding="utf-8"?>
<nfeProc xmlns="http://www.portalfiscal.inf.br/nfe" versao="4.00">
  <NFe>
    <infNFe Id="NFe42260800000000000100550010000001231000001234" versao="4.00">
      <ide><serie>1</serie><nNF>123</nNF><dhEmi>2026-08-17T10:00:00-03:00</dhEmi></ide>
      <emit><CNPJ>25330241000120</CNPJ><xNome>FORNECEDOR LTDA</xNome></emit>
      <dest><CNPJ>65186307000174</CNPJ><xNome>ANDRADE FARTES TI LTDA</xNome></dest>
      <total><ICMSTot><vNF>100.10</vNF><vTotTrib>18.25</vTotTrib></ICMSTot></total>
      <cobr><dup><nDup>001</nDup><dVenc>2026-09-17</dVenc><vDup>100.10</vDup></dup></cobr>
    </infNFe>
  </NFe>
  <protNFe><infProt><chNFe>42260800000000000100550010000001231000001234</chNFe></infProt></protNFe>
</nfeProc>`;

describe("parseFiscalXml", () => {
  it("extracts the national NFS-e shape used by the supplied document", () => {
    const result = parseFiscalXml("document-79", NATIONAL_NFSE_FIXTURE);

    expect(result.documentType).toBe("NFSE_NATIONAL");
    expect(result.invoiceNumber).toBe("79");
    expect(result.series).toBe("900");
    expect(result.receiver.document).toBe("65186307000174");
    expect(result.totals).toEqual({
      grossCents: 250000n,
      netCents: 234625n,
      withheldCents: 15375n,
      taxesCents: 5000n,
    });
    expect(result.installments).toEqual([]);
    expect(JSON.stringify(result.rawMetadata)).not.toContain("X509Certificate");
  });

  it("extracts NF-e 55 installments", () => {
    const result = parseFiscalXml("nfe-document", NFE_55_FIXTURE);

    expect(result.documentType).toBe("NFE_55");
    expect(result.fiscalKey).toHaveLength(44);
    expect(result.installments).toEqual([
      {
        installmentNumber: 1,
        dueDate: "2026-09-17",
        amountCents: 10010n,
      },
    ]);
  });

  it("rejects unknown XML documents", () => {
    expect(() => parseFiscalXml("unknown", "<root />")).toThrow(
      "Supported XML formats",
    );
  });
});
