# 中国电子发票（文件级）— `dsh-einvoice`

> 面向 DeepSeek Harness（DSH）的纯本地电子发票（`.ofd` / `.xml`）入库、解析、查重、复核、红蓝票关联与确定性归档插件。

## 核心亮点

- **幂等原件入库**：`invoice_ingest` 支持 ≤50 MB `.ofd` / `.xml` 原件，按 SHA-256 去重并以 `0600` 权限落盘，不改动源文件。
- **多形态 OFD / XML 解析**：`invoice_parse` 同时兼容传统 OFD 附件 XML、数电票 `CustomTag.xml` + `ObjectRef` 及独立 XML，输出 8 项核心字段、商品明细与 `field_evidence` 证据路径。
- **查重、复核与红蓝勾稽**：`invoice_dedup` 按发票号或销方税号 + 日期 + 价税合计查重；`invoice_review_queue` 自动标记 `entity_mismatch` 与 `missing_buyer_tax_id`；`invoice_redlink` 绑定红蓝票并防止重复绑定（`E_INV_REDLINK_BOUND`）。
- **确定性归档与离线校验**：提供 `invoice_archive` / `invoice_check` / `invoice_restore` 归档闭环，以及 GB 32100-2015 税号（模 31）和 EN 16931 编码本地校验。

## 装完后第一句试试

```text
我把同一张电子发票分别报给了两家主体（invoice-a.xml 和 invoice-a-copy.ofd），帮我入库解析后查重，告诉我发票号和价税合计。
```

自带合成样例位于 `samples/quickstart/input/invoice-a.xml`，也可运行 `node samples/quickstart/run.mjs` 验证。

## 工具清单（12 个核心工具）

| 工具名 | 风险级别 | 作用 |
| --- | --- | --- |
| `invoice_ingest` | R1 本地写 | 入库 ≤50 MB `.ofd` / `.xml` 原件（`0600` 权限、SHA-256 幂等） |
| `invoice_parse` | R0 只读 | 解析 OFD/XML，输出 8 字段、商品明细与 `field_evidence` |
| `invoice_query` | R0 只读 | 按条件分页检索已入库发票（每页 1–200 条） |
| `invoice_dedup` | R0 只读 | 按发票号或销方税号+日期+价税合计查重 |
| `invoice_review_queue` | R1 本地写 | 生成异常复核队列（`entity_mismatch`、`missing_buyer_tax_id` 等） |
| `invoice_record_receipt` | R1 本地写 | 登记本地查验回执（始终标注 `tax_verified=false`） |
| `invoice_redlink` | R1 本地写 | 红字发票关联原蓝票（重复绑定报 `E_INV_REDLINK_BOUND`） |
| `invoice_archive` | R1 本地写 | 生成含 `manifest.json` 的确定性 ZIP 归档包 |
| `invoice_check` | R0 只读 | 校验归档包与本地存储完整性 |
| `invoice_restore` | R1 本地写 | 从归档包恢复发票原件与元数据 |
| `invoice_tax_id_check` | R0 只读 | 校验 18 位 GB 32100-2015 统一社会信用代码（模 31） |
| `invoice_code_check` | R0 只读 | 校验 EN 16931 发票代码规范 |

## 安全边界与权限

- **纯离线零外联（Plugin Local-Only）**：不访问外部网络或税务局查验平台；`invoice_record_receipt` 仅作本地登记（`verification_source=local_receipt`，`tax_verified=false`）。
- **端到端边界**：工具返回值会进入宿主 LLM 上下文（`Egress: Unknown (Host-Managed)`），真实发票入库前请确认宿主机模型策略。
- **文件系统边界**：输入路径经 `realpath` 限定在 `DSH_EINVOICE_INPUT_ROOTS`；写入限定在 `DSH_EINVOICE_HOME`（默认 `$DSH_HOME/storages/dsh-einvoice`），不做 PDF OCR。

## 兼容环境

- DeepSeek Harness `>=0.4.0-rc.1 <0.5.0-0`（适配 `0.4.1-alpha.1` PTC 默认模式）
- Node.js `^24.22.3 || >=26.13.1` · Apache-2.0
