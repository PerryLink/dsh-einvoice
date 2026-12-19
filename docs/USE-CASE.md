# 真实使用场景：同一张电子发票报给两家主体

> **合成样例，不是客户数据。** 发票号是自造的，税号 `91330106TESTBUYER0` / `91310115TESTSELLER` 明显为假值；仓库不含任何真实发票、客户资料或税局数据。
>
> 2026-12-19 在仓库 `0.3.12` 上实跑（Node `v24.22.3`）。社区插件，与 DeepSeek 官方无关。

## 场景

共享财务中心收到两份报销材料：一份是 XML 导出（主体 `ENT-DEMO-A`），另一份是同一张票的数电票 OFD（主体 `ENT-DEMO-B`）。财务想先入库、解析、查重，拿到「哪两个文档号可能是同一张票」的线索，再人工复核。

## 输入

不带任何改动，仓库自带两份合成样例：

| 文件 | 大小 | sha256（前缀） | 说明 |
|---|---|---|---|
| `samples/quickstart/input/invoice-a.xml` | 990 B | `0803878ae00323d3…` | XML 导出的电子发票 |
| `samples/quickstart/input/invoice-a-copy.ofd` | 1270 B | `37a6229c656de49b…` | 同一张票的 OFD 容器 |

XML 内容（节选；完整文件见仓库）：

```xml
<Invoice>
  <InvoiceNo>25512345000000000091</InvoiceNo>
  <InvoiceIssueDate>2026-08-01</InvoiceIssueDate>
  <Buyer><Name>示例买方（合成）有限公司</Name><TaxID>91330106TESTBUYER0</TaxID></Buyer>
  <Seller><Name>示例卖方（合成）有限公司</Name><TaxID>91310115TESTSELLER</TaxID></Seller>
  <Amount>1000.00</Amount>
  <TaxAmount>60.00</TaxAmount>
  <TotalAmount>1060.00</TotalAmount>
</Invoice>
```

## 运行

```sh
node samples/quickstart/run.mjs
```

2026-12-19 实跑输出：

```text
sample: samples/quickstart/input/invoice-a.xml (990 B, sha256 0803878ae00323d3…)
sample: samples/quickstart/input/invoice-a-copy.ofd (1270 B, sha256 37a6229c656de49b…)
samples are synthetic: invented invoice number, fake tax ids (TEST…), no real invoice
invoice_ingest      DOC-1 entity=ENT-DEMO-A existing=false size=990
invoice_parse       DOC-1 via=XML no=25512345000000000091 date=2026-08-01 total=1060.00
                    seller=示例卖方（合成）有限公司 tax=91310115TESTSELLER lines=1 (fake tax id)
invoice_ingest      DOC-2 entity=ENT-DEMO-B existing=false size=1270
invoice_parse       DOC-2 via=OFD no=25512345000000000091 date=2026-08-01 total=1060.00
                    seller=示例卖方（合成）有限公司 tax=91310115TESTSELLER lines=1 (fake tax id)
invoice_dedup       groups=1 basis=same invoice number
                    invoice_no:25512345000000000091 → DOC-1, DOC-2 (1060.00 / 1060.00 CNY)
invoice_query       period=2026-08 total=2 (DOC-1:parsed, DOC-2:parsed)
ok: quickstart finished (6 tool calls, 1 duplicate invoice found)
```

## 输出怎么读

- 两份材料被解析成同一发票号 `25512345000000000091`、同一开票日期 `2026-08-01`、同一价税合计 `1060.00` CNY。
- 工具只报告「同一个发票号出现在两个文档」这个字面事实（`basis=same invoice number`），**不判断哪张真、哪张假，也不作税务定性**。
- 所有输出留在本地；原文件不被修改，写入只落在 `$DSH_EINVOICE_HOME`（缺省 `$DSH_HOME/storages/dsh-einvoice`）下。

## 验证

```sh
node samples/quickstart/run.mjs --json | diff -u samples/quickstart/expected/result.json -
# 无输出、退出码 0 = 与金标一致
```

- 本次运行：`--json` 输出与 `samples/quickstart/expected/result.json` **完全一致**（`diff` 无输出）；金标注明是真实工具输出，仅把随机的文档 id 归一为 `DOC-1`/`DOC-2`、把同一毫秒内无序的查询行按文档 id 排序。
- `pnpm test`（2026-12-19）：`40 tests`，`34 pass`，`6 skip`（仓库未带公开样本导致的正常跳过），`0 fail`。
- 进一步核对字段证据（每个字段来自 XML 的哪个标签、OFD 的哪个自定义标签）见金标 `parse[].field_evidence`。

## 限制

- 状态为 alpha，仅用公开/合成样例验证，不含客户数据或客户证据；不作生产可用声明。
- 不联网、不调模型、无遥测，不连接税局或查验平台；不做合规/违法判断，也不替代人工复核。
- 只吃 `.ofd` / `.xml` 电子发票；PDF/图片、OCR、跨票归并或税局验真不在范围内。
- 公开样本缺失时的 skip 属于正常现象，不是测试失败（见 `TROUBLESHOOTING.md`）。
