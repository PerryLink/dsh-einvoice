# dsh-einvoice

[![License](https://img.shields.io/badge/license-Apache%202.0-blue.svg)](LICENSE) [![DSH plugin](https://img.shields.io/badge/dsh--plugin-✅-green)](https://github.com/topics/dsh-plugin)

[中文](README.md) | [English](README-en.md) | [Español](README-es.md) | Português | [हिन्दी](README-hi.md)

Ingestão offline de faturas eletrônicas (`.ofd` / `.xml`), análise estruturada, deduplicação, fila de revisão, vínculo de notas vermelhas e azuis e arquivamento determinístico para DeepSeek Harness (DSH), com validação local de códigos GB 32100-2015 e EN 16931.

![dsh-einvoice tool card](docs/assets/dsh-einvoice-tool-card-2026-12-13.png)

## Visão geral

`dsh-einvoice` fornece 12 ferramentas locais de gestão de faturas cobrindo arquivos `.ofd` (tanto o layout legado `Attachs/original_invoice.xml` quanto o layout eletrônico `Tags/CustomTag.xml` + `ObjectRef`) e faturas `.xml` avulsas. Inclui ingestão idempotente por SHA-256, extração estruturada de 8 campos principais mais itens e trilhas de evidência, busca paginada, deduplicação, fila de revisão de anomalias, registro de recibos locais, vínculo de notas vermelhas, arquivamento/checagem/restauração determinística em ZIP e validação offline de identificadores fiscais GB 32100-2015 mod-31 e códigos EN 16931. Atualmente em `alpha` com conjuntos sintéticos públicos.

## Início rápido

1. Instale o plugin no seu workspace DSH:

```bash
pnpm add dsh-einvoice
```

2. Execute a amostra de início rápido incluída:

```bash
node samples/quickstart/run.mjs
```

3. Chame `invoice_ingest` para guardar originais `.ofd` / `.xml`, `invoice_parse` para extrair campos e evidências, e `invoice_dedup`, `invoice_review_queue` ou `invoice_archive` conforme necessário.

![dsh-einvoice quickstart example](docs/assets/quickstart.png)

## Recursos principais

- **Ingestão idempotente de originais**: `invoice_ingest` aceita arquivos `.ofd`/`.xml` de até 50 MB, deduplica por SHA-256 e grava originais com permissão `0600`.
- **Análise OFD / XML multilayout com evidência**: `invoice_parse` (`ofd-zip-xml@1`) trata anexos OFD legados, `CustomTag.xml` + `ObjectRef` e XML avulsos, retornando 8 campos principais, itens, `field_evidence` e `unknown_fields`.
- **Deduplicação, fila de revisão e vínculo de nota vermelha**: `invoice_dedup` detecta duplicatas por número da fatura ou ID fiscal do emissor + data + total; `invoice_review_queue` sinaliza `entity_mismatch` e `missing_buyer_tax_id`; `invoice_redlink` vincula notas vermelhas negativas à nota azul original (`E_INV_REDLINK_BOUND` em vínculo duplicado).
- **Arquivamento, checagem e restauração determinísticos**: `invoice_archive`, `invoice_check` e `invoice_restore` empacotam e verificam arquivos ZIP determinísticos com `manifest.json`.
- **Validações de código offline e recibos locais**: `invoice_tax_id_check` valida IDs GB 32100-2015 mod-31 de 18 caracteres; `invoice_code_check` valida códigos EN 16931; `invoice_record_receipt` registra recibos locais explicitamente marcados com `verification_source=local_receipt` e `tax_verified=false`.

## Como funciona

![dsh-einvoice workflow diagram](docs/assets/dsh-einvoice-flow-v5-light.svg)

Os contêineres ZIP OFD são descompactados via `fflate` e analisados/validados com `fast-xml-parser` e `zod`. Caminhos de entrada são verificados via `realpath` contra `DSH_EINVOICE_INPUT_ROOTS`. Todos os originais, índices e arquivos residem sob `DSH_EINVOICE_HOME`, com zero tráfego de rede externo.

## Comandos, ferramentas e interface

Este plugin registra 12 ferramentas (mais 2 aliases obsoletos `invoice_verify` e `invoice_receipt` por retrocompatibilidade) e nenhuma Web UI personalizada:

| Ferramenta | Nível de risco | Finalidade |
| --- | --- | --- |
| `invoice_ingest` | R1 (escrita local) | Ingere `.ofd`/`.xml` (≤50 MB), grava como `0600`, deduplica por SHA-256 |
| `invoice_parse` | R0 (somente leitura) | Analisa OFD legado, OFD eletrônico ou XML avulso em 8 campos, itens e `field_evidence` |
| `invoice_query` | R0 (somente leitura) | Consulta paginada das faturas armazenadas (1–200 por página) |
| `invoice_dedup` | R0 (somente leitura) | Detecta duplicatas por número da fatura ou ID fiscal do emissor + data + total |
| `invoice_review_queue` | R1 (escrita local) | Constrói fila de revisão marcando `entity_mismatch` / `missing_buyer_tax_id` |
| `invoice_record_receipt` | R1 (escrita local) | Registra recibo local (`verification_source=local_receipt`, `tax_verified=false`) |
| `invoice_redlink` | R1 (escrita local) | Vincula nota vermelha negativa à nota azul (proteção `E_INV_REDLINK_BOUND`) |
| `invoice_archive` | R1 (escrita local) | Cria arquivo ZIP determinístico com `manifest.json` |
| `invoice_check` | R0 (somente leitura) | Verifica integridade do arquivo e do armazenamento local |
| `invoice_restore` | R1 (escrita local) | Restaura faturas e metadados a partir de um arquivo |
| `invoice_tax_id_check` | R0 (somente leitura) | Valida identificadores fiscais GB 32100-2015 mod-31 de 18 caracteres |
| `invoice_code_check` | R0 (somente leitura) | Valida códigos de fatura EN 16931 |

Veja [docs/configuration.md](docs/configuration.md) para esquemas completos, campos de saída e códigos de erro.

## Configuração

As raízes de armazenamento e de entrada em runtime são configuradas via variáveis de ambiente:

| Variável de ambiente | Padrão | Descrição |
| --- | --- | --- |
| `DSH_EINVOICE_HOME` | `$DSH_HOME/storages/dsh-einvoice` | Raiz local para originais, índices e arquivos |
| `DSH_EINVOICE_INPUT_ROOTS` | Diretório de trabalho atual (`cwd`) | Diretórios de entrada permitidos, aplicados via `realpath` |

Veja [docs/configuration.md](docs/configuration.md) para detalhes completos.

## Limites de segurança, permissões e limitações conhecidas

- **Somente offline — sem verificação fiscal oficial**: Faz zero requisições de rede e não verifica autenticidade em portais tributários nacionais; `invoice_record_receipt` sempre define `tax_verified=false`.
- **Sem OCR ou análise de PDF**: Suporta apenas arquivos estruturados `.ofd` e `.xml` (até 50 MB cada); imagens digitalizadas e PDFs não são analisados.
- **Confinamento do sistema de arquivos**: Originais são gravados com permissão `0600` e caminhos de entrada ficam restritos a `DSH_EINVOICE_INPUT_ROOTS` via `realpath`.

## Compatibilidade

<!-- automd:compat -->
Node >=24.9.0 <25 | DSH >=0.4.0-alpha.1 <0.5.0-0 | License: Apache-2.0
<!-- /automd:compat -->

<!-- automd:npm-downloads -->
> Downloads acumulados no npm: **6,640** (2026-10-31 a 2026-12-21, [API oficial](https://api.npmjs.org/downloads/point/2026-10-31:2026-12-21/dsh-einvoice); contagem bruta do npm incl. CI/espelhos/bots)
<!-- /automd:npm-downloads -->

Dependências de runtime: `fast-xml-parser`, `fflate`, `zod`.

## Extensões e uso avançado

- **Pipeline contábil mensal**: Encadeie `invoice_ingest` → `invoice_parse` → `invoice_dedup` → `invoice_review_queue` → `invoice_archive`, e envie as saídas estruturadas para `dsh-invoice-ledger` ou `dsh-ap-three-way`.
- **Controle de notas de crédito**: Use `invoice_redlink` antes do fechamento para garantir mapeamentos explícitos 1 para 1 entre notas vermelhas e azuis.

## Perguntas frequentes

**Este plugin consegue verificar a autenticidade da fatura online junto à autoridade fiscal?**
Não. Ele opera estritamente offline. Para armazenar localmente um comprovante de verificação externa ou manual, use `invoice_record_receipt` (que grava `tax_verified=false`).

**Por que faturas em PDF são rejeitadas?**
O plugin analisa faturas estruturadas nativas `.ofd` e `.xml` sem OCR. Obtenha o arquivo `.ofd` ou `.xml` original antes da ingestão.

**`invoice_verify` e `invoice_receipt` ainda são suportados?**
Permanecem como aliases obsoletos por retrocompatibilidade; novas integrações devem usar `invoice_record_receipt` e os nomes atuais das ferramentas.

## Ecossistema e interoperabilidade

`dsh-einvoice` é a camada fundamental de análise e arquivamento de faturas eletrônicas na suíte financeira DSH da PerryLink, interoperando com `dsh-ap-three-way`, `dsh-invoice-ledger`, `dsh-travel-recon` e `dsh-finclose-workbench`. Veja o catálogo completo em [docs/family.md](docs/family.md).

## Desenvolvimento e licença

```bash
pnpm install
pnpm run check
```

Distribuído sob a licença [Apache-2.0](LICENSE).

<!-- automd:footer -->
