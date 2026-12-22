# dsh-einvoice 配置、环境变量与工具参考

本文档汇总 `dsh-einvoice` 的 Cordis 挂载、环境变量、十二个 `invoice_*` 工具及本地票据池目录结构。

## 1. Cordis 挂载配置

`dsh-einvoice` 无 Schemastery 配置键，`cordis.patch.yml` 仅挂载插件本体：

```yaml
- insert:
    - id: dsh-einvoice
      name: dsh-einvoice
```

## 2. 环境变量

| 变量 | 默认值 | 说明 |
|---|---|---|
| `DSH_EINVOICE_HOME` | `$DSH_HOME/storages/dsh-einvoice` | 本地票据池、原件副本（`originals/`，`0600` 权限）、`archives/` 与 `restore/` 根目录 |
| `DSH_EINVOICE_INPUT_ROOTS` | 宿主进程 cwd | 允许读取 `.ofd` / `.xml` 的输入白名单目录（经 `realpath` 解析，拒绝符号链接逃逸） |

## 3. 十二个 `invoice_*` 工具

| 工具名 | 风险等级 | 用途 |
|---|---|---|
| `invoice_ingest` | R1 本地写 | 导入本地 `.ofd` / `.xml`（≤50 MB），算 SHA-256、存 `0600` 原件并按字节幂等 |
| `invoice_parse` | R0 只读 | 解析旧版 OFD（`Attachs/original_invoice.xml`）、数电票 OFD（`Tags/CustomTag.xml`）与 XML，输出八字段、明细行与 `field_evidence` |
| `invoice_query` | R0 只读 | 按主体、期间、生命周期或文本分页查询本地票据池（1–200 条/页） |
| `invoice_dedup` | R0 只读 | 按发票号或“销售方税号 + 开票日期 + 价税合计”分组查重 |
| `invoice_review_queue` | R1 本地写 | 将已解析发票加入本地待复核队列，可选标记购方税号不一致 |
| `invoice_record_receipt` | R1 本地写 | 记录本地回执哈希并推进生命周期（`verification_source=local_receipt`、`tax_verified=false`） |
| `invoice_redlink` | R1 本地写 | 将负数红字发票绑定到蓝字发票并记录差额（重复绑定报 `E_INV_REDLINK_BOUND`） |
| `invoice_archive` | R1 本地写 | 生成含 `manifest.json`、原件与回执的确定性归档 ZIP |
| `invoice_check` | R0 只读 | 校验归档清单哈希、成员哈希、缺失文件与路径穿越 |
| `invoice_restore` | R1 本地写 | 仅在归档校验通过后恢复至本地 `restore/` 目录 |
| `invoice_tax_id_check` | R0 只读 | 校验 18 位统一社会信用代码（GB 32100-2015 mod-31） |
| `invoice_code_check` | R0 只读 | 校验币种 / 国家 / 税类代码表（EN 16931） |

`invoice_verify` 与 `invoice_receipt` 作为弃用别名保留，分别对应 `invoice_review_queue` 与 `invoice_record_receipt`。
