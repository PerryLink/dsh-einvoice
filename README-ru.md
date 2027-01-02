# dsh-einvoice

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

Локальный офлайн-плагин для DeepSeek Harness (DSH) для приёма электронных счетов-фактур (`.ofd` / `.xml`), структурного разбора, дедупликации, очереди проверки, связывания корректировочных счетов и детерминированного архивирования с локальной валидацией GB 32100-2015 и EN 16931.

![Карточка инструмента dsh-einvoice](docs/assets/dsh-einvoice-tool-card-2026-12-13.png)

## Обзор

`dsh-einvoice` предоставляет 12 локальных инструментов для архивов `.ofd` (`Attachs/original_invoice.xml` и `Tags/CustomTag.xml` + `ObjectRef`) и отдельных файлов `.xml`: идемпотентный приём по SHA-256, извлечение 8 основных полей и позиций с `field_evidence`, постраничный поиск, выявление дубликатов, очередь аномалий, локальные квитанции, связывание отрицательных счетов с исходными, детерминированное ZIP-архивирование/проверку/восстановление, а также офлайн-проверку GB 32100-2015 (mod-31) и EN 16931. Текущий статус — `alpha` на открытых синтетических наборах.

## Быстрый старт

1. Установите плагин в рабочее пространство DSH:

```bash
dsh plugin --profile <name> add dsh-einvoice
```

### Первый запрос после установки

> 我把同一张电子发票分别报给了两家主体（invoice-a.xml 和 invoice-a-copy.ofd），帮我入库解析后查重，告诉我发票号和价税合计。

*(Встроенный пример: `samples/quickstart/input/invoice-a.xml`)*

2. Запустите встроенный сценарий быстрого старта:

```bash
node samples/quickstart/run.mjs
```

3. Выполните в чате `invoice_ingest`, `invoice_parse` и `invoice_dedup` на примерах из `./samples/`, затем при необходимости вызовите `invoice_review_queue` или `invoice_archive`.

> **Ограничения путей и проверки**: все входные пути ограничены `DSH_EINVOICE_INPUT_ROOTS`. Плагин работает полностью офлайн и не обращается к налоговым порталам (`tax_verified=false`).

![Пример быстрого старта dsh-einvoice](docs/assets/quickstart.png)

## Основные возможности

- **Идемпотентный приём оригиналов**: `invoice_ingest` принимает файлы `.ofd`/`.xml` до 50 МБ, устраняет дубликаты по SHA-256 и сохраняет их с правами `0600`.
- **Разбор OFD / XML с доказательствами**: `invoice_parse` (`ofd-zip-xml@1`) поддерживает классические OFD, электронные OFD и отдельные XML, возвращая 8 полей, строки позиций, `field_evidence` и `unknown_fields`.
- **Дедупликация, проверка и корректировки**: `invoice_dedup` ищет дубликаты по номеру или ИНН продавца + дате + сумме; `invoice_review_queue` помечает `entity_mismatch` и `missing_buyer_tax_id`; `invoice_redlink` связывает корректировочный счёт с исходным (`E_INV_REDLINK_BOUND`).
- **Детерминированные ZIP-архивы**: `invoice_archive`, `invoice_check` и `invoice_restore` обеспечивают упаковку с `manifest.json`, проверку целостности и восстановление.
- **Офлайн-проверка кодов и квитанции**: `invoice_tax_id_check` (GB 32100-2015 mod-31), `invoice_code_check` (EN 16931) и `invoice_record_receipt` (`tax_verified=false`).

## Как это работает

![Схема работы dsh-einvoice](docs/assets/dsh-einvoice-flow-v5-light.svg)

ZIP-контейнеры OFD распаковываются через `fflate` и разбираются с помощью `fast-xml-parser` и `zod`. Входные пути проверяются через `realpath` в пределах `DSH_EINVOICE_INPUT_ROOTS`, а все оригиналы, индексы и архивы хранятся в `DSH_EINVOICE_HOME` без сетевых запросов.

## Команды, инструменты и интерфейс

Плагин регистрирует 12 основных инструментов (и 2 устаревших псевдонима `invoice_verify`, `invoice_receipt` для совместимости) без отдельного веб-интерфейса:

| Инструмент | Уровень риска | Назначение |
| --- | --- | --- |
| `invoice_ingest` | R1 (локальная запись) | Приём `.ofd`/`.xml` (≤50 МБ), права `0600`, дедупликация SHA-256 |
| `invoice_parse` | R0 (только чтение) | Разбор OFD/XML в 8 полей, позиции и `field_evidence` |
| `invoice_query` | R0 (только чтение) | Постраничный поиск по сохранённым счетам (1–200 на страницу) |
| `invoice_dedup` | R0 (только чтение) | Поиск дубликатов по номеру или продавцу + дате + сумме |
| `invoice_review_queue` | R1 (локальная запись) | Формирование очереди проверки (`entity_mismatch` / `missing_buyer_tax_id`) |
| `invoice_record_receipt` | R1 (локальная запись) | Запись локальной квитанции (`verification_source=local_receipt`, `tax_verified=false`) |
| `invoice_redlink` | R1 (локальная запись) | Привязка отрицательного счёта к исходному (`E_INV_REDLINK_BOUND`) |
| `invoice_archive` | R1 (локальная запись) | Создание детерминированного ZIP-архива с `manifest.json` |
| `invoice_check` | R0 (только чтение) | Проверка целостности архива и локального хранилища |
| `invoice_restore` | R1 (локальная запись) | Восстановление оригиналов и метаданных из архива |
| `invoice_tax_id_check` | R0 (только чтение) | Проверка 18-значного кода GB 32100-2015 (mod-31) |
| `invoice_code_check` | R0 (только чтение) | Проверка кодов счетов EN 16931 |

Подробные схемы параметров и коды ошибок см. в [docs/configuration.md](docs/configuration.md).

## Конфигурация

Хранилище и разрешённые каталоги задаются переменными окружения:

| Переменная окружения | По умолчанию | Описание |
| --- | --- | --- |
| `DSH_EINVOICE_HOME` | `$DSH_HOME/storages/dsh-einvoice` | Локальный каталог оригиналов, индексов и архивов |
| `DSH_EINVOICE_INPUT_ROOTS` | Текущий рабочий каталог (`cwd`) | Разрешённые каталоги ввода с проверкой `realpath` |

Подробнее см. в [docs/configuration.md](docs/configuration.md).

## Границы безопасности, права и известные ограничения

- **Только офлайн — без онлайн-проверки в ФНС**: нулевая сетевая активность; `invoice_record_receipt` всегда устанавливает `tax_verified=false`.
- **Без OCR и разбора PDF**: поддерживаются только структурированные `.ofd` и `.xml` (до 50 МБ).
- **Изоляция файловой системы**: оригиналы сохраняются с правами `0600`, пути ограничены `DSH_EINVOICE_INPUT_ROOTS`.

## Совместимость

Node `^24.22.3 || >=26.13.1` · DSH `>=0.4.0-rc.1 <0.5.0-0` (совместимо с режимом PTC по умолчанию `0.4.1-alpha.1`) · Лицензия: Apache-2.0

Зависимости времени выполнения: `fast-xml-parser`, `fflate`, `zod`.

## Расширение и продвинутое использование

- **Ежемесячный конвейер**: объедините `invoice_ingest` → `invoice_parse` → `invoice_dedup` → `invoice_review_queue` → `invoice_archive` и передайте данные в `dsh-invoice-ledger` или `dsh-ap-three-way`.
- **Учёт корректировок**: используйте `invoice_redlink` перед закрытием периода для явных связей 1-к-1.

## FAQ

**Может ли плагин проверять подлинность счетов онлайн через налоговую службу?**
Нет. Он работает строго офлайн. Для локального сохранения внешней квитанции используйте `invoice_record_receipt` (`tax_verified=false`).

**Почему отклоняются PDF-счета?**
Плагин разбирает только структурированные `.ofd` и `.xml` без OCR. Получите оригинальный файл OFD/XML перед загрузкой.

**Поддерживаются ли `invoice_verify` и `invoice_receipt`?**
Они сохранены как устаревшие псевдонимы для совместимости; в новых интеграциях используйте `invoice_record_receipt`.

## Экосистема и совместимость

`dsh-einvoice` — базовый слой разбора и архивирования электронных счетов в финансовой линейке PerryLink DSH, взаимодействующий с `dsh-ap-three-way`, `dsh-invoice-ledger`, `dsh-travel-recon` и `dsh-finclose-workbench`. Полный каталог см. в [docs/family.md](docs/family.md).

## Разработка и лицензия

```bash
pnpm install
pnpm run check
```

Распространяется под лицензией [Apache-2.0](LICENSE).
