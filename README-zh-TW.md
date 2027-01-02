# dsh-einvoice

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

面向 DeepSeek Harness（DSH）的離線電子發票（`.ofd` / `.xml`）歸檔入庫、結構化解析、查重複核、紅藍票關聯與確定性打包外掛，支援 GB 32100-2015 稅號與 EN 16931 編碼本地校驗。

> **雙軸隱私邊界**：軸 1 執行隔離：`Plugin Local-Only`（外掛本身零外聯、不存取外部稅務介面）；軸 2 端到端資料邊界：`Egress: Unknown (Host-Managed)`（工具回傳值仍會進入宿主 LLM 上下文，非 `E2E-Airgapped` 自證，取決於宿主機模型端點）。

![dsh-einvoice 工具卡片](docs/assets/dsh-einvoice-tool-card-2026-12-13.png)

## 簡介

`dsh-einvoice` 提供 12 個純本地發票管理工具，涵蓋 `.ofd` 壓縮包（含傳統 `Attachs/original_invoice.xml` 與數電票 `Tags/CustomTag.xml` + `ObjectRef` 結構）以及獨立 `.xml` 發票檔案的位元組級冪等入庫、8 項核心欄位與明細列解析、分頁檢索、多策略查重、異常覆核佇列、本地回執記錄、紅字發票關聯藍票、確定性 ZIP 歸檔/校驗/還原，以及統一社會信用代碼（GB 32100-2015 模 31）與 EN 16931 編碼校驗。目前處於公開合成樣例 `alpha` 階段。

## 快速上手

1. 在 DSH 工作區安裝外掛：

```bash
dsh plugin --profile <name> add dsh-einvoice
```

### 裝完後第一句試試

> 我把同一張電子發票分別報給了兩家主體（invoice-a.xml 和 invoice-a-copy.ofd），幫我入庫解析後查重，告訴我發票號和價稅合計。

*（內建樣例路徑：`samples/quickstart/input/invoice-a.xml`，零準備直接可測）*

2. 執行內建快速開始樣例：

```bash
node samples/quickstart/run.mjs
```

3. 在對話中發送唯讀驗活指令（例如使用 `invoice_ingest` 與 `invoice_parse` 解析 `./samples/` 下的發票樣例，再執行 `invoice_dedup` 查重），並按需呼叫 `invoice_review_queue` 或 `invoice_archive`。

> **路徑與查驗邊界提示**：所有輸入路徑均受 `DSH_EINVOICE_INPUT_ROOTS` 白名單保護；本外掛為純本地離線解析，不連接稅務局官網查驗真偽（`tax_verified=false`）。

![dsh-einvoice 快速上手示例](docs/assets/quickstart.png)

## 核心能力

- **冪等原件入庫與安全儲存**：`invoice_ingest` 接收 ≤50 MB 的 `.ofd` / `.xml` 檔案，按 SHA-256 冪等去重並以 `0600` 權限落盤保存原件。
- **多形態 OFD / XML 解析與欄位取證**：`invoice_parse`（`ofd-zip-xml@1`）支援傳統 OFD 附件 XML、數電票 `CustomTag.xml` + `ObjectRef` 及獨立 XML，輸出 8 項核心欄位、商品明細、`field_evidence` 路徑證據與 `unknown_fields` 透傳清單。
- **查重、覆核佇列與紅藍票關聯**：`invoice_dedup` 按發票號碼或「銷方稅號 + 開票日期 + 價稅合計」查重；`invoice_review_queue` 自動標記 `entity_mismatch` 與 `missing_buyer_tax_id`；`invoice_redlink` 將紅字負數發票綁定至對應藍票（重複綁定回傳 `E_INV_REDLINK_BOUND`）。
- **確定性歸檔與校驗還原**：`invoice_archive`、`invoice_check` 與 `invoice_restore` 圍繞含 `manifest.json` 的確定性 ZIP 歸檔包提供打包、完整性自檢與還原能力。
- **離線編碼校驗與本地回執**：`invoice_tax_id_check` 校驗 18 位 GB 32100-2015 模 31 校驗位；`invoice_code_check` 校驗 EN 16931 代碼表；`invoice_record_receipt` 記錄本地查驗回執（明確標註 `verification_source=local_receipt`、`tax_verified=false`）。

## 工作原理

![dsh-einvoice 工作流程圖](docs/assets/dsh-einvoice-flow-v5-light.svg)

外掛使用 `fflate` 解包 OFD ZIP 容器，經 `fast-xml-parser` 與 `zod` 解析並校驗結構化欄位。所有輸入路徑均透過 `realpath` 校驗並限定於 `DSH_EINVOICE_INPUT_ROOTS` 內；原件、索引與歸檔包保存於 `DSH_EINVOICE_HOME` 目錄下，全流程不存取外部稅務介面。

## 命令、工具與介面

外掛註冊 12 個核心工具（另保留 2 個已棄用別名 `invoice_verify`、`invoice_receipt` 以向後相容），無獨立 Web UI：

| 工具名 | 風險級別 | 作用 |
| --- | --- | --- |
| `invoice_ingest` | R1（本地寫入） | 入庫 ≤50 MB `.ofd` / `.xml` 原件，`0600` 權限儲存並按 SHA-256 冪等去重 |
| `invoice_parse` | R0（唯讀） | 解析傳統 OFD、數電票 OFD 或獨立 XML，輸出 8 欄位、明細與 `field_evidence` |
| `invoice_query` | R0（唯讀） | 按條件分頁檢索已入庫發票（每頁 1–200 筆） |
| `invoice_dedup` | R0（唯讀） | 按發票號或銷方稅號+日期+價稅合計偵測重複發票 |
| `invoice_review_queue` | R1（本地寫入） | 產生覆核佇列並標記 `entity_mismatch` / `missing_buyer_tax_id` 等異常 |
| `invoice_record_receipt` | R1（本地寫入） | 記錄本地回執（`verification_source=local_receipt`，`tax_verified=false`） |
| `invoice_redlink` | R1（本地寫入） | 將紅字發票關聯至原藍票，防重複綁定（`E_INV_REDLINK_BOUND`） |
| `invoice_archive` | R1（本地寫入） | 產生含 `manifest.json` 的確定性 ZIP 歸檔包 |
| `invoice_check` | R0（唯讀） | 校驗歸檔包與本地儲存完整性 |
| `invoice_restore` | R1（本地寫入） | 從歸檔包還原發票原件與中繼資料 |
| `invoice_tax_id_check` | R0（唯讀） | 校驗 18 位 GB 32100-2015 統一社會信用代碼（模 31） |
| `invoice_code_check` | R0（唯讀） | 校驗 EN 16931 發票代碼規範 |

完整參數定義、回傳結構與錯誤碼見 [docs/configuration.md](docs/configuration.md)。

## 設定

本外掛透過環境變數設定儲存與輸入邊界：

| 環境變數 | 預設值 | 說明 |
| --- | --- | --- |
| `DSH_EINVOICE_HOME` | `$DSH_HOME/storages/dsh-einvoice` | 本地發票庫、索引與歸檔目錄 |
| `DSH_EINVOICE_INPUT_ROOTS` | 目前工作目錄（cwd） | 允許讀取的輸入根目錄，讀取前執行 `realpath` 校驗 |

更多設定說明與欄位對應見 [docs/configuration.md](docs/configuration.md)。

## 安全邊界、權限與已知限制

- **純離線、不連稅局**：外掛不發起任何網路請求，不提供國家稅務總局查驗平台的真偽查驗；`invoice_record_receipt` 僅登記本地回執並始終標註 `tax_verified=false`。
- **不做 OCR 或 PDF 解析**：僅支援結構化 `.ofd` 與 `.xml` 發票檔案（單檔上限 50 MB），不識別掃描圖片或非結構化 PDF。
- **檔案系統邊界**：入庫原件按 `0600` 權限落盤，輸入路徑嚴格受 `DSH_EINVOICE_INPUT_ROOTS` 的 `realpath` 約束。

## 相容性

Node `^24.22.3 || >=26.13.1` · DSH `>=0.4.0-rc.1 <0.5.0-0`（已適配 `0.4.1-alpha.1` PTC 預設模式） · License: Apache-2.0

執行期依賴為 `fast-xml-parser`、`fflate` 與 `zod`。

## 擴充與進階

- **財務歸檔閉環**：將 `invoice_ingest` → `invoice_parse` → `invoice_dedup` → `invoice_review_queue` → `invoice_archive` 串聯為月度電子發票歸檔流程，並輸出給 `dsh-invoice-ledger` 或 `dsh-ap-three-way` 進行三單比對。
- **紅沖台帳校驗**：在結帳前透過 `invoice_redlink` 建立紅藍票顯式對應，避免重複沖銷或漏沖。

## FAQ

**外掛能否直接線上查驗發票真偽？**
不能。外掛完全離線執行，不會連接稅務查驗介面；如需保存人工或外部系統的查驗結果，可使用 `invoice_record_receipt` 記錄本地回執（`tax_verified=false`）。

**為什麼 PDF 發票無法直接入庫？**
本外掛專注於原生結構化 `.ofd` 和 `.xml` 發票，不包含 OCR 引擎。請先取得對應的 OFD/XML 原件再入庫。

**`invoice_verify` 和 `invoice_receipt` 還能用嗎？**
這兩個名稱為已棄用別名，目前保留以相容舊腳本，新整合請統一使用 `invoice_record_receipt` 及其他正式工具名。

## 生態與互操作

`dsh-einvoice` 是 PerryLink DSH 財稅外掛矩陣中的電子發票底層解析與歸檔元件，可與 `dsh-ap-three-way`、`dsh-invoice-ledger`、`dsh-travel-recon`、`dsh-finclose-workbench` 協同使用。完整外掛清單見 [docs/family.md](docs/family.md)。

## 開發與授權條款

```bash
pnpm install
pnpm run check
```

基於 [Apache-2.0](LICENSE) 授權條款發布。
