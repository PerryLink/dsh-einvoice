# China E-Invoice (File-Level) — `dsh-einvoice`

> Local-only electronic invoice (`.ofd` / `.xml`) ingestion, structured parsing, deduplication, review queuing, red-to-blue invoice linking, and deterministic archiving for DeepSeek Harness (DSH).

## Key Highlights

- **Idempotent Original Ingestion**: `invoice_ingest` accepts `.ofd`/`.xml` files up to 50 MB, deduplicates by SHA-256, and stores originals with `0600` permissions without mutating source files.
- **Multi-Layout OFD & XML Parsing**: `invoice_parse` supports legacy OFD `Attachs/original_invoice.xml`, e-invoice `Tags/CustomTag.xml` + `ObjectRef`, and standalone XML, returning 8 core fields, line items, and `field_evidence`.
- **Deduplication, Review & Credit-Note Linking**: `invoice_dedup` detects duplicates by invoice number or seller tax ID + date + total; `invoice_review_queue` flags `entity_mismatch` and `missing_buyer_tax_id`; `invoice_redlink` enforces 1-to-1 red-to-blue bindings (`E_INV_REDLINK_BOUND`).
- **Deterministic Archives & Offline Code Validation**: Includes `invoice_archive` / `invoice_check` / `invoice_restore`, plus offline GB 32100-2015 mod-31 tax ID and EN 16931 code checks.

## Try This First After Install

```text
我把同一张电子发票分别报给了两家主体（invoice-a.xml 和 invoice-a-copy.ofd），帮我入库解析后查重，告诉我发票号和价税合计。
```

Bundled synthetic sample: `samples/quickstart/input/invoice-a.xml` (also runnable via `node samples/quickstart/run.mjs`).

## Registered Tools (12 Core Tools)

| Tool | Risk Level | Purpose |
| --- | --- | --- |
| `invoice_ingest` | R1 local write | Ingest `.ofd`/`.xml` (≤50 MB), store `0600`, deduplicate by SHA-256 |
| `invoice_parse` | R0 read-only | Parse OFD/XML into 8 core fields, line items, and `field_evidence` |
| `invoice_query` | R0 read-only | Paginated search across stored invoices (1–200 per page) |
| `invoice_dedup` | R0 read-only | Detect duplicate invoices by number or seller tax ID + date + total |
| `invoice_review_queue` | R1 local write | Build anomaly review queue (`entity_mismatch`, `missing_buyer_tax_id`) |
| `invoice_record_receipt` | R1 local write | Record local receipt (`tax_verified=false`) |
| `invoice_redlink` | R1 local write | Bind red invoice to original blue invoice (`E_INV_REDLINK_BOUND`) |
| `invoice_archive` | R1 local write | Build deterministic ZIP archive with `manifest.json` |
| `invoice_check` | R0 read-only | Verify archive and local store integrity |
| `invoice_restore` | R1 local write | Restore originals and metadata from an archive |
| `invoice_tax_id_check` | R0 read-only | Validate 18-char GB 32100-2015 mod-31 unified social credit codes |
| `invoice_code_check` | R0 read-only | Validate EN 16931 invoice codes |

## Security Boundaries & Permissions

- **Offline Only (Plugin Local-Only)**: Zero network requests and no tax-bureau online verification; `invoice_record_receipt` always tags `verification_source=local_receipt` and `tax_verified=false`.
- **Host Data Boundary**: Tool outputs enter the host LLM context (`Egress: Unknown (Host-Managed)`).
- **Filesystem Confinement**: Input paths are confined to `DSH_EINVOICE_INPUT_ROOTS` via `realpath`; writes are limited to `DSH_EINVOICE_HOME` (default `$DSH_HOME/storages/dsh-einvoice`). No OCR or PDF parsing.

## Compatibility

- DeepSeek Harness `>=0.4.0-rc.1 <0.5.0-0` (compatible with `0.4.1-alpha.1` PTC default mode)
- Node.js `^24.22.3 || >=26.13.1` · Apache-2.0
