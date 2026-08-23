# Arquitetura do sistema financeiro

## Escopo

Aplicacao local, de usuario unico, para a empresa Andrade Fartes TI LTDA
(CNPJ `65186307000174`). O sistema ingere documentos existentes e nao emite
notas fiscais.

## Pipeline documental

1. `IngestionAgent` valida o binario, calcula SHA-256, armazena o original e
   registra `documents`.
2. `ExtractionAgent` escolhe um extrator por formato e produz o contrato
   `CanonicalDocumentData`.
3. A chave fiscal associa XML e PDF diferentes a uma unica `invoice`.
4. A posicao do CNPJ da empresa determina `PAYABLE` ou `RECEIVABLE`.
5. Titulos sem vencimento ficam em `PENDING_DETAILS` e nao entram na projecao
   de caixa ate a data ser informada.
6. Baixas sao registradas separadamente dos titulos e podem ser conciliadas
   com movimentacoes bancarias importadas via OFX.

## Fluxo operacional atual

- XML aceito e processado ate a criacao idempotente do titulo.
- Vencimento ausente exige preenchimento manual.
- Baixa total ou parcial cria `settlements`, `bank_transactions` e
  `reconciliation_matches` na mesma transacao de banco.
- PDF e preservado em `QUEUED`; a extracao externa fica desacoplada enquanto o
  provedor de IA nao estiver operacional.

## Regras invariantes

- Valores monetarios usam `BIGINT` no PostgreSQL e `bigint` no dominio.
- APIs serializam centavos como strings decimais.
- Nenhuma IA pode inventar vencimento ou outro dado ausente.
- O XML e a fonte preferida; PDF pesquisavel vem em seguida; visao/OCR e o
  ultimo extrator automatico.
- Arquivos sao deduplicados por SHA-256. Documentos fiscais sao deduplicados
  por tipo e chave fiscal.
- Os arquivos locais ficam fora do Git e sao acessados por uma interface de
  storage substituivel.

## Documentos inicialmente suportados

- NF-e modelo 55 (XML SEFAZ).
- NFS-e Padrao Nacional, incluindo a versao 1.01 do exemplo fornecido.
- PDF pesquisavel, com fallback multimodal a ser configurado por API externa.
- OFX para importacao de movimentacoes bancarias.
