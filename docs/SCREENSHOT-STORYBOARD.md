# `dsh-einvoice` 截图分镜与资产清单

## 既有资产（已核验保留）

- `docs/assets/dsh-einvoice-tool-card-2026-12-13.png` — DSH Web UI 真实工具结果卡片
- `docs/assets/quickstart.png` — 内置合成样例 `node samples/quickstart/run.mjs` 实拍输出
- `docs/assets/dsh-einvoice-flow-v5-light.svg` — OFD/XML 解析与归档工作流程图
- `docs/social-preview.png` — 仓库社交预览图

## 推荐 3 图补拍分镜（1440×900，脱敏合成数据）

1. **图 1：重复发票入库与查重总览**
   - 触发指令：「把 `invoice-a.xml` 和 `invoice-a-copy.ofd` 入库解析并查重，展示发票号、销方税号与价税合计。」
   - 画面重点：展示 `invoice_ingest` → `invoice_parse` → `invoice_dedup` 连续调用结果与重复命中高亮。
2. **图 2：异常复核队列与红蓝票关联**
   - 触发指令：「生成当前批次的异常复核队列，并将红字发票绑定到对应蓝票。」
   - 画面重点：展示 `entity_mismatch` / `missing_buyer_tax_id` 标记与 `invoice_redlink` 成功绑定输出。
3. **图 3：确定性 ZIP 归档与完整性校验**
   - 触发指令：「把本批发票打包归档并执行完整性校验。」
   - 画面重点：展示 `invoice_archive` 生成的 `manifest.json` 摘要与 `invoice_check` 通过状态，附离线无外联边界提示。
