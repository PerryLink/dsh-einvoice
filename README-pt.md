# dsh-einvoice

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

Plugin offline para DeepSeek Harness (DSH) para ingestão de faturas eletrônicas (`.ofd` / `.xml`), análise estruturada, deduplicação, fila de revisão, vínculo de notas de crédito e arquivamento determinístico, com validação local GB 32100-2015 e EN 16931.

![Cartão de ferramenta dsh-einvoice](docs/assets/dsh-einvoice-tool-card-2026-12-13.png)

## Visão geral

`dsh-einvoice` oferece 12 ferramentas locais para arquivos `.ofd` (`Attachs/original_invoice.xml` e `Tags/CustomTag.xml` + `ObjectRef`) e faturas `.xml` avulsas: ingestão idempotente via SHA-256, extração de 8 campos principais e itens com `field_evidence`, consulta paginada, detecção de duplicatas, fila de exceções, recibo local, vínculo de nota de crédito, arquivo/verificação/restauração ZIP determinística e validação offline GB 32100-2015 (mod-31) e EN 16931. Atualmente em estágio `alpha` com amostras sintéticas públicas.

## Início rápido

1. Instale o plugin no seu workspace DSH:

```bash
dsh plugin --profile <name> add dsh-einvoice
```

### Primeiro comando recomendado após instalar

> 我把同一张电子发票分别报给了两家主体（invoice-a.xml 和 invoice-a-copy.ofd），帮我入库解析后查重，告诉我发票号和价税合计。

*(Amostra incluída: `samples/quickstart/input/invoice-a.xml`)*

2. Execute a amostra integrada:

```bash
node samples/quickstart/run.mjs
```

3. Teste `invoice_ingest`, `invoice_parse` e `invoice_dedup` em `./samples/` e acione `invoice_review_queue` ou `invoice_archive` conforme necessário.

> **Nota de caminhos e verificação**: todos os caminhos de entrada são restritos a `DSH_EINVOICE_INPUT_ROOTS`. Este plugin funciona estritamente offline e nunca consulta portais fiscais (`tax_verified=false`).

![Exemplo de início rápido do dsh-einvoice](docs/assets/quickstart.png)

## Recursos principais

- **Ingestão idempotente de originais**: `invoice_ingest` aceita `.ofd`/`.xml` de até 50 MB, deduplica por SHA-256 e grava com permissão `0600`.
- **Análise OFD / XML com evidência**: `invoice_parse` (`ofd-zip-xml@1`) lê OFD legado, OFD de e-invoice e XML avulso, retornando 8 campos centrais, itens, `field_evidence` e `unknown_fields`.
- **Deduplicação, revisão e notas de crédito**: `invoice_dedup` detecta duplicatas por número ou CNPJ/tax ID do emissor + data + total; `invoice_review_queue` marca `entity_mismatch` e `missing_buyer_tax_id`; `invoice_redlink` vincula notas negativas à fatura original (`E_INV_REDLINK_BOUND`).
- **Arquivo ZIP determinístico**: `invoice_archive`, `invoice_check` e `invoice_restore` empacotam, verificam e restauram arquivos ZIP com `manifest.json`.
- **Validação offline e recibos locais**: `invoice_tax_id_check` (GB 32100-2015 mod-31), `invoice_code_check` (EN 16931) e `invoice_record_receipt` (`tax_verified=false`).

## Como funciona

![Diagrama de fluxo do dsh-einvoice](docs/assets/dsh-einvoice-flow-v5-light.svg)

Os contêineres ZIP OFD são descompactados com `fflate` e validados com `fast-xml-parser` e `zod`. Os caminhos passam por `realpath` dentro de `DSH_EINVOICE_INPUT_ROOTS` e todos os arquivos ficam em `DSH_EINVOICE_HOME`, sem tráfego externo.

## Comandos, ferramentas e interface

Registra 12 ferramentas principais (além de 2 aliases obsoletos `invoice_verify` e `invoice_receipt` por compatibilidade) sem Web UI dedicada:

| Ferramenta | Nível de risco | Finalidade |
| --- | --- | --- |
| `invoice_ingest` | R1 (escrita local) | Ingere `.ofd`/`.xml` (≤50 MB), permissão `0600`, deduplicação SHA-256 |
| `invoice_parse` | R0 (somente leitura) | Analisa OFD/XML em 8 campos, itens e `field_evidence` |
| `invoice_query` | R0 (somente leitura) | Consulta paginada de faturas armazenadas (1–200 por página) |
| `invoice_dedup` | R0 (somente leitura) | Detecta duplicatas por número ou emissor + data + total |
| `invoice_review_queue` | R1 (escrita local) | Monta fila de revisão (`entity_mismatch` / `missing_buyer_tax_id`) |
| `invoice_record_receipt` | R1 (escrita local) | Registra recibo local (`verification_source=local_receipt`, `tax_verified=false`) |
| `invoice_redlink` | R1 (escrita local) | Vincula fatura negativa à original (`E_INV_REDLINK_BOUND`) |
| `invoice_archive` | R1 (escrita local) | Gera arquivo ZIP determinístico com `manifest.json` |
| `invoice_check` | R0 (somente leitura) | Verifica integridade do arquivo e armazenamento local |
| `invoice_restore` | R1 (escrita local) | Restaura originais e metadados a partir de um arquivo ZIP |
| `invoice_tax_id_check` | R0 (somente leitura) | Valida códigos GB 32100-2015 de 18 caracteres (mod-31) |
| `invoice_code_check` | R0 (somente leitura) | Valida códigos de fatura EN 16931 |

Veja os esquemas completos e códigos de erro em [docs/configuration.md](docs/configuration.md).

## Configuração

O armazenamento e os diretórios permitidos são definidos por variáveis de ambiente:

| Variável de ambiente | Padrão | Descrição |
| --- | --- | --- |
| `DSH_EINVOICE_HOME` | `$DSH_HOME/storages/dsh-einvoice` | Diretório local de originais, índices e arquivos |
| `DSH_EINVOICE_INPUT_ROOTS` | Diretório atual (`cwd`) | Diretórios de entrada permitidos, validados via `realpath` |

Mais detalhes em [docs/configuration.md](docs/configuration.md).

## Limites de segurança, permissões e limitações conhecidas

- **Somente offline — sem consulta fiscal online**: zero chamadas de rede; `invoice_record_receipt` define sempre `tax_verified=false`.
- **Sem OCR nem leitura de PDF**: suporta apenas `.ofd` e `.xml` estruturados (até 50 MB).
- **Isolamento de arquivos**: originais gravados como `0600` e entradas restritas a `DSH_EINVOICE_INPUT_ROOTS`.

## Compatibilidade

Node `^24.22.3 || >=26.13.1` · DSH `>=0.4.0-rc.1 <0.5.0-0` (compatível com o modo PTC padrão `0.4.1-alpha.1`) · Licença: Apache-2.0

Dependências de execução: `fast-xml-parser`, `fflate`, `zod`.

## Extensões e uso avançado

- **Pipeline mensal**: encadeie `invoice_ingest` → `invoice_parse` → `invoice_dedup` → `invoice_review_queue` → `invoice_archive` e integre com `dsh-invoice-ledger` ou `dsh-ap-three-way`.
- **Controle de estornos**: use `invoice_redlink` antes do fechamento para garantir vínculo 1-para-1.

## FAQ

**O plugin verifica a autenticidade da fatura online junto à autoridade fiscal?**
Não. Ele opera totalmente offline. Use `invoice_record_receipt` para registrar recibos locais (`tax_verified=false`).

**Por que faturas em PDF são rejeitadas?**
O plugin analisa apenas `.ofd` e `.xml` estruturados sem OCR. Obtenha o arquivo OFD/XML original antes da ingestão.

**`invoice_verify` e `invoice_receipt` ainda funcionam?**
Permanecem como aliases obsoletos por compatibilidade; novas integrações devem usar `invoice_record_receipt`.

## Ecossistema e interoperabilidade

`dsh-einvoice` é a camada base de faturas eletrônicas da suíte financeira PerryLink DSH, integrando-se a `dsh-ap-three-way`, `dsh-invoice-ledger`, `dsh-travel-recon` e `dsh-finclose-workbench`. Catálogo completo em [docs/family.md](docs/family.md).

## Desenvolvimento e licença

```bash
pnpm install
pnpm run check
```

Distribuído sob a licença [Apache-2.0](LICENSE).
