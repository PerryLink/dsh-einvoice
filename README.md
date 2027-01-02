# dsh-einvoice

[![License](https://img.shields.io/badge/license-Apache%202.0-blue.svg)](LICENSE) [![DSH plugin](https://img.shields.io/badge/dsh--plugin-✅-green)](https://github.com/topics/dsh-plugin)

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

面向 DeepSeek Harness（DSH）的离线电子发票（`.ofd` / `.xml`）归档入库、结构化解析、查重复核、红蓝票关联与确定性打包插件，支持 GB 32100-2015 税号与 EN 16931 代码本地校验。

> **双轴隐私边界**：轴1 执行隔离：`Plugin Local-Only`（插件本身零外联、不访问外部税务接口）；轴2 端到端数据边界：`Egress: Unknown (Host-Managed)`（工具返回值仍会进入宿主 LLM 上下文，非 `E2E-Airgapped` 自证，取决于宿主机模型端点）。

![dsh-einvoice 工具卡片](docs/assets/dsh-einvoice-tool-card-2026-12-13.png)

## 简介

`dsh-einvoice` 提供 12 个纯本地发票管理工具，覆盖 `.ofd` 压缩包（含传统 `Attachs/original_invoice.xml` 与数电票 `Tags/CustomTag.xml` + `ObjectRef` 结构）以及独立 `.xml` 发票文件的字节级幂等入库、8 项核心字段与明细行解析、分页检索、多策略查重、异常复核队列、本地回执记录、红字发票关联蓝票、确定性 ZIP 归档/校验/恢复，以及统一社会信用代码（GB 32100-2015 模 31）和 EN 16931 编码校验。当前处于公开合成样例 `alpha` 阶段。

## 快速上手

1. 在 DSH 工作区安装插件：

```bash
dsh plugin --profile <name> add dsh-einvoice
```

### 装完后第一句试试

> 我把同一张电子发票分别报给了两家主体（invoice-a.xml 和 invoice-a-copy.ofd），帮我入库解析后查重，告诉我发票号和价税合计。

*(自带样例路径：`samples/quickstart/input/invoice-a.xml`，零准备直接可测)*


2. 运行内置快速开始样例：

```bash
node samples/quickstart/run.mjs
```

3. 在会话中发一条只读验活指令（例如：“用 `invoice_ingest` 和 `invoice_parse` 解析 `./samples/` 下的发票样例，并运行一次 `invoice_dedup` 查重”），再按需执行 `invoice_review_queue` 或 `invoice_archive`。

> **路径与查验边界提示**：所有输入路径均受 `DSH_EINVOICE_INPUT_ROOTS` 白名单保护；本插件为纯本地离线解析，不连接税务局官网查验真伪（`tax_verified=false`）。

![dsh-einvoice 快速上手示例](docs/assets/quickstart.png)


### 从 DSH Desktop 市场安装

所有 PerryLink 插件均可在 DSH Desktop 内置市场中浏览：**市场 → 来源 → 添加来源 → 粘贴** `https://perrylink-dsh-catalog.perrylink.workers.dev/catalog-source.json` **→ 选中**。安装仍需通过市场的 npm 身份校验与你的确认。

## 核心能力

- **幂等原件入库与安全存储**：`invoice_ingest` 接收 ≤50 MB 的 `.ofd` / `.xml` 文件，按 SHA-256 字节幂等去重并以 `0600` 权限落盘保存原件。
- **多形态 OFD / XML 解析与字段取证**：`invoice_parse`（`ofd-zip-xml@1`）同时支持传统 OFD 附件 XML、数电票 `CustomTag.xml` + `ObjectRef` 及独立 XML，输出 8 项核心字段、商品明细、`field_evidence` 路径证据与 `unknown_fields` 透传清单。
- **查重、复核队列与红蓝票关联**：`invoice_dedup` 支持按发票号码或「销方税号 + 开票日期 + 价税合计」组合查重；`invoice_review_queue` 自动标记 `entity_mismatch` 与 `missing_buyer_tax_id`；`invoice_redlink` 将红字负数发票绑定至对应蓝票（重复绑定返回 `E_INV_REDLINK_BOUND`）。
- **确定性归档与校验恢复**：`invoice_archive`、`invoice_check` 与 `invoice_restore` 围绕带 `manifest.json` 的确定性 ZIP 归档包提供打包、完整性自检与恢复能力。
- **离线编码校验与本地回执**：`invoice_tax_id_check` 校验 18 位 GB 32100-2015 模 31 校验位；`invoice_code_check` 校验 EN 16931 代码表；`invoice_record_receipt` 记录本地查验回执（明确标注 `verification_source=local_receipt`、`tax_verified=false`）。

## 工作原理

![dsh-einvoice 工作流程图](docs/assets/dsh-einvoice-flow-v5-light.svg)

插件使用 `fflate` 解包 OFD ZIP 容器，经 `fast-xml-parser` 与 `zod` 解析并校验结构化字段。所有输入路径均通过 `realpath` 校验并限定在 `DSH_EINVOICE_INPUT_ROOTS` 内；原件、索引与归档包保存在 `DSH_EINVOICE_HOME` 目录下，全流程不访问外部税务接口。

## 命令、工具与界面

插件注册 12 个核心工具（另保留 2 个已弃用别名 `invoice_verify`、`invoice_receipt` 用于向后兼容），无独立 Web UI：

| 工具名 | 风险级别 | 作用 |
| --- | --- | --- |
| `invoice_ingest` | R1（本地写入） | 入库 ≤50 MB `.ofd` / `.xml` 原件，`0600` 权限存储并按 SHA-256 幂等去重 |
| `invoice_parse` | R0（只读） | 解析传统 OFD、数电票 OFD 或独立 XML，输出 8 字段、明细与 `field_evidence` |
| `invoice_query` | R0（只读） | 按条件分页检索已入库发票（每页 1–200 条） |
| `invoice_dedup` | R0（只读） | 按发票号或销方税号+日期+价税合计检测重复发票 |
| `invoice_review_queue` | R1（本地写入） | 生成复核队列并标记 `entity_mismatch` / `missing_buyer_tax_id` 等异常 |
| `invoice_record_receipt` | R1（本地写入） | 记录本地回执（`verification_source=local_receipt`，`tax_verified=false`） |
| `invoice_redlink` | R1（本地写入） | 将红字发票关联至原蓝票，防重复绑定（`E_INV_REDLINK_BOUND`） |
| `invoice_archive` | R1（本地写入） | 生成含 `manifest.json` 的确定性 ZIP 归档包 |
| `invoice_check` | R0（只读） | 校验归档包与本地存储完整性 |
| `invoice_restore` | R1（本地写入） | 从归档包恢复发票原件与元数据 |
| `invoice_tax_id_check` | R0（只读） | 校验 18 位 GB 32100-2015 统一社会信用代码（模 31） |
| `invoice_code_check` | R0（只读） | 校验 EN 16931 发票代码规范 |

完整参数定义、返回结构与错误码见 [docs/configuration.md](docs/configuration.md)。

## 配置

本插件通过环境变量配置存储与输入边界：

| 环境变量 | 默认值 | 说明 |
| --- | --- | --- |
| `DSH_EINVOICE_HOME` | `$DSH_HOME/storages/dsh-einvoice` | 本地发票库、索引与归档目录 |
| `DSH_EINVOICE_INPUT_ROOTS` | 当前工作目录（cwd） | 允许读取的输入根目录，读取前执行 `realpath` 校验 |

更多配置说明与字段映射见 [docs/configuration.md](docs/configuration.md)。

## 安全边界、权限与已知限制

- **纯离线、不连税局**：插件不发起任何网络请求，**不提供**国家税务总局全国增值税发票查验平台的真伪查验；`invoice_record_receipt` 仅登记本地回执并始终标注 `tax_verified=false`。
- **不做 OCR 或 PDF 解析**：仅支持结构化 `.ofd` 与 `.xml` 发票文件（单文件上限 50 MB），不识别扫描件图片或非结构化 PDF。
- **文件系统边界**：入库原件按 `0600` 权限落盘，输入路径严格受 `DSH_EINVOICE_INPUT_ROOTS` 的 `realpath` 约束。

## 兼容性

<!-- automd:compat -->
Node `^24.22.3 || >=26.13.1` · DSH `>=0.4.0-rc.1 <0.5.0-0`（已适配 `0.4.1-alpha.1` PTC 默认模式） · License: Apache-2.0
<!-- /automd:compat -->

<!-- automd:npm-downloads -->
> npm 累计下载量：**6,640**（2026-10-31 至 2026-12-21，[官方 API 核验](https://api.npmjs.org/downloads/point/2026-10-31:2026-12-21/dsh-einvoice)；npm 官方口径，含 CI/镜像/爬虫）
<!-- /automd:npm-downloads -->

运行期依赖为 `fast-xml-parser`、`fflate` 与 `zod`。

## 扩展与进阶

- **财务归档闭环**：将 `invoice_ingest` → `invoice_parse` → `invoice_dedup` → `invoice_review_queue` → `invoice_archive` 串联为月度电子发票归档流水线，并输出给 `dsh-invoice-ledger` 或 `dsh-ap-three-way` 进行三单匹配。
- **红冲台账校验**：在财务结账前通过 `invoice_redlink` 建立红蓝票显式映射，避免重复冲销或漏冲。

## FAQ

**插件能否直接在线查验发票真伪？**
不能。插件完全离线运行，不会连接税务查验接口；如需保存人工或外部系统的查验结果，可使用 `invoice_record_receipt` 记录本地回执（`tax_verified=false`）。

**为什么 PDF 发票无法直接入库？**
本插件专注于原生结构化 `.ofd` 和 `.xml` 发票，不包含 OCR 引擎。PDF 发票需先获取对应的 OFD/XML 原件后再入库。

**`invoice_verify` 和 `invoice_receipt` 还能用吗？**
这两个名称是已弃用别名，目前保留以兼容旧脚本，新集成请统一使用 `invoice_record_receipt` 及其他正式工具名。

## 生态与互操作

`dsh-einvoice` 是 PerryLink DSH 财税插件矩阵中的电子发票底层解析与归档组件，可与 `dsh-ap-three-way`、`dsh-invoice-ledger`、`dsh-travel-recon`、`dsh-finclose-workbench` 等插件协同使用。完整插件列表见 [docs/family.md](docs/family.md)。

## 开发与许可证

```bash
pnpm install
pnpm run check
```

基于 [Apache-2.0](LICENSE) 许可证发布。

<!-- automd:footer -->
<!-- /automd:footer -->
