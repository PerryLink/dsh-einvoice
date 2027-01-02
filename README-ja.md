# dsh-einvoice

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

DeepSeek Harness（DSH）向けの完全オフライン電子請求書（`.ofd` / `.xml`）取り込み・構造化解析・重複検出・赤伝紐付け・決定論的アーカイブプラグイン。GB 32100-2015 税番号と EN 16931 コードのローカル検証にも対応します。

![dsh-einvoice ツールカード](docs/assets/dsh-einvoice-tool-card-2026-12-13.png)

## 概要

`dsh-einvoice` は 12 個のローカル専用ツールを提供し、`.ofd` アーカイブ（従来型 `Attachs/original_invoice.xml` および電子請求書 `Tags/CustomTag.xml` + `ObjectRef` 構造）と単体 `.xml` 請求書の SHA-256 べき等取り込み、8 主要項目と明細行の解析、ページネーション検索、重複検出、異常レビューキュー、ローカル受領記録、赤伝・青伝の紐付け、決定論的 ZIP アーカイブ／検証／復元、および GB 32100-2015（mod-31）と EN 16931 のオフライン検証を行います。現在は公開合成サンプルによる `alpha` 段階です。

## クイックスタート

1. DSH ワークスペースにプラグインをインストールします：

```bash
dsh plugin --profile <name> add dsh-einvoice
```

### インストール後の最初のプロンプト例

> 我把同一张电子发票分别报给了两家主体（invoice-a.xml 和 invoice-a-copy.ofd），帮我入库解析后查重，告诉我发票号和价税合计。

*（同梱サンプル：`samples/quickstart/input/invoice-a.xml`）*

2. 同梱のクイックスタートサンプルを実行します：

```bash
node samples/quickstart/run.mjs
```

3. チャットで `./samples/` 配下のサンプルに対して `invoice_ingest`、`invoice_parse`、`invoice_dedup` を実行し、必要に応じて `invoice_review_queue` や `invoice_archive` を呼び出します。

> **パスと検証境界の注意**：入力パスはすべて `DSH_EINVOICE_INPUT_ROOTS` で制限されます。本プラグインは完全オフラインで動作し、税務当局の真偽照会 API には接続しません（`tax_verified=false`）。

![dsh-einvoice クイックスタート出力](docs/assets/quickstart.png)

## 主な機能

- **べき等原本取り込み**：`invoice_ingest` は 50 MB 以下の `.ofd` / `.xml` を受け付け、SHA-256 で重複排除し `0600` 権限で保存します。
- **複数形式の OFD / XML 解析**：`invoice_parse`（`ofd-zip-xml@1`）は従来 OFD、電子請求書 OFD、単体 XML に対応し、8 項目・明細行・`field_evidence`・`unknown_fields` を返します。
- **重複検出・レビューキュー・赤伝紐付け**：`invoice_dedup` で請求書番号または売手税番号＋発行日＋合計金額による重複を検出し、`invoice_review_queue` で異常を抽出、`invoice_redlink` で赤伝と青伝を 1 対 1 で紐付けます（重複時は `E_INV_REDLINK_BOUND`）。
- **決定論的アーカイブと復元**：`invoice_archive`、`invoice_check`、`invoice_restore` により `manifest.json` 付きの決定論的 ZIP 作成・整合性検証・復元を行えます。
- **オフラインコード検証とローカル受領記録**：`invoice_tax_id_check`（GB 32100-2015 mod-31）、`invoice_code_check`（EN 16931）、`invoice_record_receipt`（`tax_verified=false`）を備えています。

## 動作の仕組み

![dsh-einvoice ワークフロー図](docs/assets/dsh-einvoice-flow-v5-light.svg)

`fflate` で OFD ZIP コンテナを展開し、`fast-xml-parser` と `zod` で構造化フィールドを解析・検証します。入力パスは `realpath` で `DSH_EINVOICE_INPUT_ROOTS` 内に限定され、原本・インデックス・アーカイブは `DSH_EINVOICE_HOME` 配下に保存されます。外部通信は一切行いません。

## コマンド・ツール・UI

12 個の主要ツール（および後方互換用の非推奨エイリアス `invoice_verify`、`invoice_receipt`）を登録します。独自 Web UI はありません：

| ツール名 | リスクレベル | 用途 |
| --- | --- | --- |
| `invoice_ingest` | R1（ローカル書込） | ≤50 MB の `.ofd` / `.xml` を `0600` 権限で取り込み、SHA-256 で重複排除 |
| `invoice_parse` | R0（読取専用） | OFD / XML を解析し 8 項目・明細・`field_evidence` を出力 |
| `invoice_query` | R0（読取専用） | 保存済み請求書を条件付きページネーション検索（1–200 件/頁） |
| `invoice_dedup` | R0（読取専用） | 請求書番号または売手税番号＋日付＋税込合計で重複検出 |
| `invoice_review_queue` | R1（ローカル書込） | `entity_mismatch` / `missing_buyer_tax_id` などのレビューキューを生成 |
| `invoice_record_receipt` | R1（ローカル書込） | ローカル受領記録を保存（`verification_source=local_receipt`, `tax_verified=false`） |
| `invoice_redlink` | R1（ローカル書込） | 赤伝を元の青伝に紐付け（重複時は `E_INV_REDLINK_BOUND`） |
| `invoice_archive` | R1（ローカル書込） | `manifest.json` を含む決定論的 ZIP アーカイブを作成 |
| `invoice_check` | R0（読取専用） | アーカイブおよびローカルストアの整合性を検証 |
| `invoice_restore` | R1（ローカル書込） | アーカイブから原本とメタデータを復元 |
| `invoice_tax_id_check` | R0（読取専用） | 18 桁 GB 32100-2015 統一社会信用コード（mod-31）を検証 |
| `invoice_code_check` | R0（読取専用） | EN 16931 請求書コードを検証 |

詳細なスキーマとエラーコードは [docs/configuration.md](docs/configuration.md) を参照してください。

## 設定

ストレージと入力境界は環境変数で設定します：

| 環境変数 | デフォルト値 | 説明 |
| --- | --- | --- |
| `DSH_EINVOICE_HOME` | `$DSH_HOME/storages/dsh-einvoice` | 原本・インデックス・アーカイブのローカル保存先 |
| `DSH_EINVOICE_INPUT_ROOTS` | カレントディレクトリ（`cwd`） | 読み取りを許可する入力ルート（`realpath` 検証あり） |

詳細は [docs/configuration.md](docs/configuration.md) を参照してください。

## セキュリティ境界・権限・既知の制限

- **完全オフライン（税務当局照会なし）**：ネットワーク通信は一切行わず、真偽照会も提供しません。`invoice_record_receipt` は常に `tax_verified=false` を記録します。
- **OCR / PDF 非対応**：構造化 `.ofd` / `.xml`（上限 50 MB）のみ対応し、スキャン画像や PDF は解析しません。
- **ファイルシステム隔離**：原本は `0600` 権限で保存され、入力パスは `DSH_EINVOICE_INPUT_ROOTS` 内に厳格に制限されます。

## 互換性

Node `^24.22.3 || >=26.13.1` · DSH `>=0.4.0-rc.1 <0.5.0-0`（`0.4.1-alpha.1` PTC デフォルトモード対応） · License: Apache-2.0

ランタイム依存：`fast-xml-parser`、`fflate`、`zod`。

## 拡張と応用

- **月次アーカイブパイプライン**：`invoice_ingest` → `invoice_parse` → `invoice_dedup` → `invoice_review_queue` → `invoice_archive` を連結し、`dsh-invoice-ledger` や `dsh-ap-three-way` へ連携できます。
- **赤伝照合**：締め前に `invoice_redlink` で赤伝・青伝の 1 対 1 対応を確定し、重複相殺を防ぎます。

## FAQ

**税務当局のオンライン真偽照会はできますか？**
いいえ。完全オフライン動作です。外部照会結果をローカル保存する場合は `invoice_record_receipt` を使用してください（`tax_verified=false`）。

**なぜ PDF 請求書を取り込めないのですか？**
OCR エンジンを含まず、ネイティブ構造化 `.ofd` / `.xml` のみを扱うためです。元の OFD / XML ファイルを取得してから取り込んでください。

**`invoice_verify` と `invoice_receipt` はまだ使えますか？**
後方互換用の非推奨エイリアスとして残っていますが、新規連携では `invoice_record_receipt` などの正式名を使用してください。

## エコシステムと相互運用

`dsh-einvoice` は PerryLink DSH 財務プラグイン群の電子請求書解析・アーカイブ基盤であり、`dsh-ap-three-way`、`dsh-invoice-ledger`、`dsh-travel-recon`、`dsh-finclose-workbench` と連携します。一覧は [docs/family.md](docs/family.md) を参照してください。

## 開発とライセンス

```bash
pnpm install
pnpm run check
```

[Apache-2.0](LICENSE) ライセンスで公開されています。
