# Gestao Financeira Andrade Fartes

Aplicacao local para ingestao de documentos fiscais, contas a pagar e receber,
baixas, movimentacoes bancarias e conciliacao OFX.

## Requisitos

- Node.js 20 ou superior
- Docker Desktop

## Executar localmente

```powershell
Copy-Item .env.example .env
docker compose up -d
npm run db:migrate
npm run db:seed
npm run db:process-existing
npm run dev
```

Abra `http://localhost:3000`. O PostgreSQL deste projeto usa a porta `5433`
porque a porta padrao ja estava ocupada por outro PostgreSQL local.

## Testes e verificacoes

```powershell
npm test
npm run lint
npm run build
```

## Upload documental

`POST /api/intake` recebe `multipart/form-data`. Use o campo `files` para um ou
mais arquivos `.xml` ou `.pdf`.

```powershell
curl.exe -X POST -F "files=@C:\caminho\nota.xml" http://localhost:3000/api/intake
```

XML de NF-e 55 e NFS-e Nacional e extraido imediatamente. PDF e armazenado e
fica em `QUEUED` ate a chave da API externa ser configurada.

Depois da extracao XML, a aplicacao resolve a contraparte, cria a nota e gera o
titulo a pagar ou receber. Titulos sem vencimento ficam em `PENDING_DETAILS`.
Pelas telas de contas e possivel informar vencimento e registrar baixa; a baixa
gera tambem uma movimentacao bancaria manual conciliada.

## Integracao de IA

O adaptador externo permanece desativado enquanto a conta do Google AI Studio
estiver sem creditos. As variaveis reservadas sao `GEMINI_API_KEY` e
`GOOGLE_AI_MODEL`. Nenhuma chave deve ser versionada.

## Estrutura relevante

- `docs/architecture.md`: decisoes e invariantes do dominio.
- `src/lib/db/schema.ts`: schema relacional Drizzle/PostgreSQL.
- `src/lib/agents`: agentes de ingestao e extracao.
- `src/lib/parsers/xml`: parsers deterministas por familia fiscal.
- `src/types/finance.ts`: contratos tipados da pipeline.
- `drizzle`: migrations SQL versionadas.

Arquivos fiscais sao armazenados em `data/documents` e nao entram no Git.
