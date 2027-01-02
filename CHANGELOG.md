# Changelog

## [Unreleased]

## [0.3.18] - 2027-01-02

- Docs: standardize the 11-language READMEs, market docs, and documentation gate.
- Release: patch version bump.

## [0.3.17] - 2026-12-27

- Compatibility: support DeepSeek Harness `0.4.0-rc.1` and Node `>=24.9.0 <25 || >=26.13.1`.

## [0.3.16] - 2026-12-24

- Compatibility: align with DeepSeek Harness 0.4.0-alpha.1 (`dsh-v0.4.0-alpha.1`); refresh devDependencies/toolchain pins, append-only peer/engines clauses, and the five-language README verification stamps.

## [0.3.15] - 2026-12-23

- Maintenance release: sync the latest repository state, metadata and documentation.

## [0.3.14] - 2026-12-21

- Maintenance release: sync the latest repository state, metadata and documentation.

## [0.3.13] - 2026-12-20

- Add v2 modules, tests and main-entry wiring.

- Docs: added explicit no-telemetry wording to the five-language security boundaries and a `docs/USE-CASE.md` walkthrough of the synthetic duplicate-invoice sample (real run output and verification). No code/API change.

## [0.3.12] - 2026-12-18

- Compatibility: verify against DeepSeek Harness 0.3.0-rc.4 and refresh the README verification stamps; devDependencies/toolchain pins are aligned to 0.3.0-rc.4 (engines.dsh/peers only append >=0.3.0-0 <0.4.0-0 where the previous range did not already admit it).

## [0.3.11] - 2026-12-15

### Fixed

- Security, correctness, documentation, and DSH 0.3.x compatibility fixes from the 2026-12-14 audit; peer dependencies and docs aligned to the 0.3 line.

## [0.3.10] - 2026-12-15

### Fixed

- Audit follow-ups, asset refresh, and release metadata alignment; DSH 0.3.x compatibility documentation.

## [0.3.0] — 2026-11-13

### Breaking

- **Tool names no longer contain a dot.** All fourteen tools are now `invoice_ingest`, `invoice_parse`, `invoice_query`, `invoice_dedup`, `invoice_review_queue`, `invoice_record_receipt`, `invoice_redlink`, `invoice_archive`, `invoice_check`, `invoice_restore`, `invoice_verify`, `invoice_receipt`, `invoice_tax_id_check` and `invoice_code_check`. Providers validate `tools[].name` against `^[a-zA-Z0-9_-]+$`; the old dotted names invalidated the whole `tools` array, so the plugin registered but every request carrying its tools was rejected with `Invalid 'tools[N].name'`. Minor bump because tool names are part of the 0.2.0 compatibility promise — update prompts, saved calls and permission rules that still use the old dotted names.
- The deprecated aliases are still available as `invoice_verify` (for `invoice_review_queue`) and `invoice_receipt` (for `invoice_record_receipt`); they are aliases, not separate tools.
- `test/tool-name-wire.test.mjs` pins the wire pattern so a new tool cannot reintroduce a dot, drop the `invoice_` namespace or duplicate a name.
- Earlier changelog entries, the five-language READMEs, docs, quickstart sample and diagrams use the new spelling, so a repository-wide search no longer finds dotted tool names.

## [0.2.0] — 2026-11-02

### Stable

- First non-alpha release: the CLI surface and the tool names in this package are now
  covered by a compatibility promise (breaking changes require a minor bump).
- Ships a quickstart sample, a one-line prompt, a permission block and real captures,
  so the package can be tried without reading the source.

## [0.2.0] — 2026-11-01

### Security / Fixes

- Restore validates the package id and the signable flag before writing, priceToCents enforces the safe-integer range, dedup no longer folds unparsed records into a fake duplicate, XML parser failures map to E_INV_XML_SCHEMA_DRIFT.


### Security

- `invoice_restore` now validates the ZIP manifest `pkg_id` against `^pkg_[0-9a-f]{16}$` (`E_INV_PKG_ID_INVALID`), refuses packages whose verification is not signable (`E_INV_NOT_SIGNABLE`) before creating the restore directory, and asserts the resolved target stays under `resolve(restoreRoot) + sep`.
- `priceToCents` rejects values that exceed `Number.MAX_SAFE_INTEGER` cents.
- `invoice_dedup` no longer folds unparsed records into a synthetic `seller_date_total:::0` duplicate.
- The OFD/XML reader checks the 50MB bound before decoding and normalises XML parser failures to `E_INV_XML_SCHEMA_DRIFT`.

### Tests

- Added `test/security.test.mjs` for restore path traversal, non-signable restore and unparsed dedup, plus adapter/core regressions for parser drift and the price guard. `node --test test/*.test.mjs`: 37 tests, 31 pass and 6 public-sample skips when the optional `04-build/.tmp/oss-samples` fixtures are absent.

## [0.3.9] - 2026-12-13

### Changed

- Docs: the five-language README hero is now a **real tool-result-card screenshot** instead of an illustrative banner — `docs/assets/dsh-einvoice-tool-card-2026-12-13.png`, captured with Playwright from the live DeepSeek Harness `dsh-v0.3.0-rc.1` Web UI rendering a fixture session whose tool results are this plugin's genuine `invoice_ingest` / `invoice_parse` / `invoice_dedup` output on the shipped `samples/quickstart` sample (parsed invoice 25512345000000000091, seller 示例卖方（合成）有限公司, total 1060.00 CNY; the OFD copy yields 1 duplicate group). `capture.json` and `screenshots.json` record the capture as `real: true` together with the session fixture, generation command, selectors, assertions and sha256. README version lines (zh / en / es / pt / hi) synced to 0.3.9. Generated banner/flow/demo images stay in docs/assets. No code/API change.

## [0.3.8] - 2026-12-13

### Changed

- Docs structure: added the canonical PerryLink family table where missing, made relative image URLs absolute (raw.githubusercontent.com), and added a compatibility section where absent. No code/API change.

## [0.3.7] - 2026-12-13

### Changed

- Image assets are now labelled as **Illustrative mockup** (frames rendered from real command output, not screenshots): README captions/alt text were corrected, and `capture.json`/`screenshots.json` record the illustrative flag. No code/API change.

## [0.3.6] - 2026-12-13

### Changed

- README language filenames switched from `README.<lang>.md` to `README-<lang>.md` so the npm package page selects `README.md` (npm takes the alphabetically last `README*` file). Five-language switch links, `package.json#files`, and packaging checks were updated accordingly. No code/API change.

## [0.3.5] - 2026-12-12

- Compatibility: verify against DeepSeek Harness 0.3.0-rc.1 and refresh the five-language README verification stamps; declared ranges are aligned to 0.3.0-rc.1 (engines.dsh/peers only gain >=0.3.0-0 <0.4.0-0 where the previous range did not already admit it).

## [0.3.4] - 2026-12-12

- Compatibility: verify against DeepSeek Harness 0.3.0-alpha.1 and refresh the five-language README verification stamps; declared ranges are aligned to 0.3.0-alpha.1 (engines.dsh/peers only gain >=0.3.0-0 <0.4.0-0 where the previous range did not already admit it).

## [0.3.3] - 2026-12-05

- Compatibility: declare DeepSeek Harness 0.2.3-alpha.4 support (>=0.2.3-0 <0.3.0-0 in engines.dsh and every @deepseek-ai/dsh-* peer range) and refresh README verification stamps.

## [0.3.2] - 2026-11-22

### Changed

- Marketplace display metadata: icon, localized title/description, author.

## [0.3.1] - 2026-11-22

- Compatibility: declare DeepSeek Harness 0.2.3-alpha.1 support (>=0.2.3-0 <0.3.0-0 in engines.dsh and every @deepseek-ai/dsh-* peer range) and refresh README verification stamps.

### Added

- `invoice_code_check`: EN 16931 code-list validation for currency (ISO 4217), country (ISO 3166-1 alpha-2) and VAT category (BR-CL-17). Well-formed but unlisted values are reported as unknown, never as invalid. Verified by `node --test test/*.test.mjs` (31/31).

## [Unreleased]

### Added

- `invoice_tax_id_check`: Chinese Unified Social Credit Code validation (18 characters, GB 32100-2015 mod-31 check character). Verified by `node --test test/uscc.test.mjs` (4/4) and the full suite (27/27); no third-party code or fixtures.

## [0.2.0-alpha.7] — 2026-11-01

### Changed

- Documentation: five-language fixture/acceptance links now resolve on npm; added specific related-checker/tool links.
- Marketplace metadata: taxonomy category, archetype, domains and status; docs page now shows the same.
- Added a real terminal hero (and GIF for the active docs set) plus `TROUBLESHOOTING.md`.

All notable changes to `dsh-einvoice` are documented here. The format follows Keep a Changelog; this project uses alpha versions.

## [0.2.0-alpha.6] — 2026-11-01

### Added

- Five-language READMEs: English, 简体中文, Español, Português, हिन्दी.
- Local workflow SVG at `docs/assets/dsh-einvoice-flow.svg`.
- Family cross-links (domain index, checker family, `perrylink-dsh-kit`), compatibility, permissions, and related-work sections.
- Standard repository files: `SECURITY.md`, `PRIVACY.md`, `CODE_OF_CONDUCT.md`, `CONTRIBUTING.md`, and `icon.svg`.

### Changed

- README aligned with the PerryLink DSH checker/plugin family style; package remains public/synthetic, alpha, not GA.

## [Earlier]

Earlier alpha builds are available from npm and GitHub Releases; this file starts at the family-standard documentation wave.
