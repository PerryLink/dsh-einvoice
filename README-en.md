# dsh-einvoice

[![License](https://img.shields.io/badge/license-Apache%202.0-blue.svg)](LICENSE) [![DSH plugin](https://img.shields.io/badge/dsh--plugin-✅-green)](https://github.com/topics/dsh-plugin)

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

Offline electronic invoice (`.ofd` / `.xml`) ingestion, structured parsing, deduplication, review queuing, red-to-blue invoice linking, and deterministic archiving for DeepSeek Harness (DSH), with local GB 32100-2015 and EN 16931 code validation.

![dsh-einvoice tool card](docs/assets/dsh-einvoice-tool-card-2026-12-13.png)

## Overview

`dsh-einvoice` provides 12 local-only invoice management tools covering `.ofd` archives (both legacy `Attachs/original_invoice.xml` and e-invoice `Tags/CustomTag.xml` + `ObjectRef` layouts) and standalone `.xml` invoices. Capabilities include byte-idempotent SHA-256 ingest, structured parsing of 8 core fields plus line items and evidence paths, paginated search, deduplication, anomaly review queuing, local receipt recording, red-invoice linking, deterministic ZIP archive/check/restore, and offline GB 32100-2015 mod-31 tax ID and EN 16931 code validation. Currently in `alpha` with public synthetic fixtures.

## Quick Start

1. Install the plugin in your DSH workspace:

```bash
dsh plugin --profile <name> add dsh-einvoice
```

### Try this first after install

> 我把同一张电子发票分别报给了两家主体（invoice-a.xml 和 invoice-a-copy.ofd），帮我入库解析后查重，告诉我发票号和价税合计。

*(Bundled sample: `samples/quickstart/input/invoice-a.xml`)*


2. Run the bundled quickstart sample:

```bash
node samples/quickstart/run.mjs
```

3. Try a read-only first prompt in chat (for example: *"Use `invoice_ingest` and `invoice_parse` on the bundled `./samples/` invoices, then run `invoice_dedup`"*), or invoke `invoice_review_queue` and `invoice_archive` as needed.

> **Path & verification note**: All input paths are confined to `DSH_EINVOICE_INPUT_ROOTS`. This plugin parses invoices strictly offline and never contacts tax-authority portals (`tax_verified=false`).

![dsh-einvoice quickstart example](docs/assets/quickstart.png)

## Core Capabilities

- **Idempotent Original Ingestion**: `invoice_ingest` accepts `.ofd`/`.xml` files up to 50 MB, deduplicates by SHA-256, and writes originals with `0600` permissions.
- **Multi-Layout OFD / XML Parsing with Evidence**: `invoice_parse` (`ofd-zip-xml@1`) handles legacy OFD attachments, e-invoice `CustomTag.xml` + `ObjectRef`, and standalone XML, returning 8 core fields, line items, `field_evidence`, and `unknown_fields`.
- **Deduplication, Review Queue & Red-Invoice Linking**: `invoice_dedup` detects duplicates by invoice number or seller tax ID + date + total; `invoice_review_queue` flags `entity_mismatch` and `missing_buyer_tax_id`; `invoice_redlink` binds negative red invoices to their original blue invoice (`E_INV_REDLINK_BOUND` on duplicate binding).
- **Deterministic Archive, Check & Restore**: `invoice_archive`, `invoice_check`, and `invoice_restore` package and verify deterministic ZIP archives with `manifest.json`.
- **Offline Code Checks & Local Receipts**: `invoice_tax_id_check` validates 18-character GB 32100-2015 mod-31 IDs; `invoice_code_check` validates EN 16931 codes; `invoice_record_receipt` logs local receipts explicitly tagged `verification_source=local_receipt` and `tax_verified=false`.

## How It Works

![dsh-einvoice workflow diagram](docs/assets/dsh-einvoice-flow-v5-light.svg)

OFD ZIP containers are unpacked via `fflate` and parsed/validated with `fast-xml-parser` and `zod`. Input file paths are verified via `realpath` against `DSH_EINVOICE_INPUT_ROOTS`. All originals, indexes, and archives reside under `DSH_EINVOICE_HOME`, with zero external network traffic.

## Commands, Tools & UI

This plugin registers 12 tools (plus 2 deprecated aliases `invoice_verify` and `invoice_receipt` for backward compatibility) and no custom Web UI:

| Tool | Risk Level | Purpose |
| --- | --- | --- |
| `invoice_ingest` | R1 (local write) | Ingest `.ofd`/`.xml` (≤50 MB), store as `0600`, deduplicate by SHA-256 |
| `invoice_parse` | R0 (read-only) | Parse legacy OFD, e-invoice OFD, or standalone XML into 8 fields, line items, and `field_evidence` |
| `invoice_query` | R0 (read-only) | Paginated query over stored invoices (1–200 per page) |
| `invoice_dedup` | R0 (read-only) | Detect duplicates by invoice number or seller tax ID + date + total |
| `invoice_review_queue` | R1 (local write) | Build review queue flagging `entity_mismatch` / `missing_buyer_tax_id` |
| `invoice_record_receipt` | R1 (local write) | Record local receipt (`verification_source=local_receipt`, `tax_verified=false`) |
| `invoice_redlink` | R1 (local write) | Bind negative red invoice to blue invoice (`E_INV_REDLINK_BOUND` guard) |
| `invoice_archive` | R1 (local write) | Create deterministic ZIP archive with `manifest.json` |
| `invoice_check` | R0 (read-only) | Verify archive and local store integrity |
| `invoice_restore` | R1 (local write) | Restore invoices and metadata from an archive |
| `invoice_tax_id_check` | R0 (read-only) | Validate 18-character GB 32100-2015 mod-31 tax IDs |
| `invoice_code_check` | R0 (read-only) | Validate EN 16931 invoice codes |

See [docs/configuration.md](docs/configuration.md) for full tool schemas, output fields, and error codes.

## Configuration

Runtime storage and input roots are configured via environment variables:

| Environment Variable | Default | Description |
| --- | --- | --- |
| `DSH_EINVOICE_HOME` | `$DSH_HOME/storages/dsh-einvoice` | Local root for originals, indexes, and archives |
| `DSH_EINVOICE_INPUT_ROOTS` | Current working directory (`cwd`) | Allowed input directories, enforced via `realpath` |

See [docs/configuration.md](docs/configuration.md) for full details.

## Security Boundaries, Permissions & Known Limitations

- **Offline Only — No Tax-Bureau Verification**: Makes zero network requests and does not verify authenticity against national tax portals; `invoice_record_receipt` always sets `tax_verified=false`.
- **No OCR or PDF Parsing**: Supports structured `.ofd` and `.xml` files only (up to 50 MB each); scanned images and PDFs are not parsed.
- **Filesystem Confinement**: Originals are stored with `0600` permissions and input paths are restricted to `DSH_EINVOICE_INPUT_ROOTS` via `realpath`.

## Compatibility

<!-- automd:compat -->
Node `^24.22.3 || >=26.13.1` · DSH `>=0.4.0-rc.1 <0.5.0-0` (compatible with `0.4.1-alpha.1` PTC default mode) · License: Apache-2.0
<!-- /automd:compat -->

<!-- automd:npm-downloads -->
> npm total downloads: **6,640** (2026-10-31 to 2026-12-21, [official API](https://api.npmjs.org/downloads/point/2026-10-31:2026-12-21/dsh-einvoice); raw npm count incl. CI/mirrors/bots)
<!-- /automd:npm-downloads -->

Runtime dependencies: `fast-xml-parser`, `fflate`, `zod`.

## Extensions & Advanced Usage

- **Monthly Accounting Pipeline**: Chain `invoice_ingest` → `invoice_parse` → `invoice_dedup` → `invoice_review_queue` → `invoice_archive`, then feed structured outputs into `dsh-invoice-ledger` or `dsh-ap-three-way`.
- **Credit-Note Tracking**: Use `invoice_redlink` prior to close to enforce explicit 1-to-1 red-to-blue invoice mappings.

## FAQ

**Can this plugin verify invoice authenticity online with the tax authority?**
No. It operates strictly offline. To store an external or manual verification receipt locally, use `invoice_record_receipt` (which records `tax_verified=false`).

**Why are PDF invoices rejected?**
The plugin parses native structured `.ofd` and `.xml` invoices without OCR. Obtain the original `.ofd` or `.xml` file before ingesting.

**Are `invoice_verify` and `invoice_receipt` still supported?**
They remain as deprecated aliases for backward compatibility; new integrations should use `invoice_record_receipt` and the current tool names.

## Ecosystem & Interoperability

`dsh-einvoice` is the foundational e-invoice parser and archive layer in the PerryLink DSH finance suite, interoperating with `dsh-ap-three-way`, `dsh-invoice-ledger`, `dsh-travel-recon`, and `dsh-finclose-workbench`. See the full catalog in [docs/family.md](docs/family.md).

## Development & License

```bash
pnpm install
pnpm run check
```

Released under the [Apache-2.0](LICENSE) license.

<!-- automd:footer -->
