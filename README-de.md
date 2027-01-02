# dsh-einvoice

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

Offline-Plugin für DeepSeek Harness (DSH) zum Einlesen, strukturierten Parsen, Deduplizieren, Prüfen, Verknüpfen von Gutschriften und deterministischen Archivieren elektronischer Rechnungen (`.ofd` / `.xml`), inklusive lokaler GB 32100-2015- und EN 16931-Codeprüfung.

![dsh-einvoice Werkzeugkarte](docs/assets/dsh-einvoice-tool-card-2026-12-13.png)

## Überblick

`dsh-einvoice` stellt 12 rein lokale Werkzeuge für `.ofd`-Archive (sowohl `Attachs/original_invoice.xml` als auch `Tags/CustomTag.xml` + `ObjectRef`) und eigenständige `.xml`-Rechnungen bereit: SHA-256-idempotentes Einlesen, Parsen von 8 Kernfeldern samt Positionen und `field_evidence`, seitenweise Suche, Duplikaterkennung, Prüfwarteschlange, lokale Quittungsablage, Gutschrift-Zuordnung, deterministisches ZIP-Archivieren/Prüfen/Wiederherstellen sowie lokale GB 32100-2015- (Mod-31) und EN 16931-Validierung. Derzeit im `alpha`-Stadium mit öffentlichen synthetischen Beispieldaten.

## Schnellstart

1. Plugin im DSH-Workspace installieren:

```bash
dsh plugin --profile <name> add dsh-einvoice
```

### Erster Prompt nach der Installation

> 我把同一张电子发票分别报给了两家主体（invoice-a.xml 和 invoice-a-copy.ofd），帮我入库解析后查重，告诉我发票号和价税合计。

*(Mitgeliefertes Beispiel: `samples/quickstart/input/invoice-a.xml`)*

2. Mitgeliefertes Schnellstart-Beispiel ausführen:

```bash
node samples/quickstart/run.mjs
```

3. Im Chat `invoice_ingest`, `invoice_parse` und `invoice_dedup` auf `./samples/` ausführen und bei Bedarf `invoice_review_queue` oder `invoice_archive` nutzen.

> **Hinweis zu Pfaden & Prüfung**: Alle Eingabepfade sind auf `DSH_EINVOICE_INPUT_ROOTS` beschränkt. Das Plugin arbeitet strikt offline und fragt keine Steuerbehörden ab (`tax_verified=false`).

![dsh-einvoice Schnellstart-Beispiel](docs/assets/quickstart.png)

## Kernfunktionen

- **Idempotente Originalablage**: `invoice_ingest` akzeptiert `.ofd`/`.xml`-Dateien bis 50 MB, dedupliziert per SHA-256 und speichert mit `0600`-Rechten.
- **OFD-/XML-Parsing mit Nachweisen**: `invoice_parse` (`ofd-zip-xml@1`) verarbeitet klassische OFDs, E-Invoice-OFDs und reine XML-Dateien und liefert 8 Kernfelder, Positionen, `field_evidence` und `unknown_fields`.
- **Duplikate, Prüfung & Gutschriften**: `invoice_dedup` erkennt Duplikate über Rechnungsnummer oder Verkäufer-Steuer-ID + Datum + Gesamtbetrag; `invoice_review_queue` markiert `entity_mismatch` und `missing_buyer_tax_id`; `invoice_redlink` verknüpft negative Rechnungen mit der Originalrechnung (`E_INV_REDLINK_BOUND`).
- **Deterministisches ZIP-Archiv**: `invoice_archive`, `invoice_check` und `invoice_restore` erstellen, prüfen und rekonstruieren Archive mit `manifest.json`.
- **Offline-Codeprüfung & lokale Quittungen**: `invoice_tax_id_check` (GB 32100-2015 Mod-31), `invoice_code_check` (EN 16931) und `invoice_record_receipt` (`tax_verified=false`).

## Funktionsweise

![dsh-einvoice Ablaufdiagramm](docs/assets/dsh-einvoice-flow-v5-light.svg)

OFD-ZIP-Container werden mit `fflate` entpackt und über `fast-xml-parser` sowie `zod` geparst und validiert. Eingabepfade werden per `realpath` auf `DSH_EINVOICE_INPUT_ROOTS` beschränkt; alle Originale, Indizes und Archive liegen ohne Netzwerkzugriff unter `DSH_EINVOICE_HOME`.

## Befehle, Werkzeuge & Oberfläche

Registriert 12 Kernwerkzeuge (sowie 2 veraltete Aliase `invoice_verify` und `invoice_receipt` zur Abwärtskompatibilität), ohne eigene Web-UI:

| Werkzeug | Risikostufe | Zweck |
| --- | --- | --- |
| `invoice_ingest` | R1 (lokaler Schreibzugriff) | Liest `.ofd`/`.xml` (≤50 MB) ein, `0600`-Rechte, SHA-256-Deduplizierung |
| `invoice_parse` | R0 (nur lesen) | Parst OFD/XML in 8 Kernfelder, Positionen und `field_evidence` |
| `invoice_query` | R0 (nur lesen) | Seitenweise Suche über gespeicherte Rechnungen (1–200 pro Seite) |
| `invoice_dedup` | R0 (nur lesen) | Erkennt Duplikate über Nummer oder Verkäufer-ID + Datum + Summe |
| `invoice_review_queue` | R1 (lokaler Schreibzugriff) | Erstellt Prüfwarteschlange (`entity_mismatch` / `missing_buyer_tax_id`) |
| `invoice_record_receipt` | R1 (lokaler Schreibzugriff) | Protokolliert lokale Quittung (`verification_source=local_receipt`, `tax_verified=false`) |
| `invoice_redlink` | R1 (lokaler Schreibzugriff) | Verknüpft Gutschrift mit Originalrechnung (`E_INV_REDLINK_BOUND`) |
| `invoice_archive` | R1 (lokaler Schreibzugriff) | Erstellt deterministisches ZIP-Archiv mit `manifest.json` |
| `invoice_check` | R0 (nur lesen) | Prüft Archiv- und Speicherintegrität |
| `invoice_restore` | R1 (lokaler Schreibzugriff) | Stellt Originale und Metadaten aus einem Archiv wieder her |
| `invoice_tax_id_check` | R0 (nur lesen) | Prüft 18-stellige GB 32100-2015 Mod-31-Steuer-IDs |
| `invoice_code_check` | R0 (nur lesen) | Prüft EN 16931-Rechnungscodes |

Vollständige Schemas und Fehlercodes siehe [docs/configuration.md](docs/configuration.md).

## Konfiguration

Speicherort und erlaubte Eingabepfade werden über Umgebungsvariablen gesetzt:

| Umgebungsvariable | Standard | Beschreibung |
| --- | --- | --- |
| `DSH_EINVOICE_HOME` | `$DSH_HOME/storages/dsh-einvoice` | Lokales Verzeichnis für Originale, Indizes und Archive |
| `DSH_EINVOICE_INPUT_ROOTS` | Aktuelles Arbeitsverzeichnis (`cwd`) | Erlaubte Eingabeverzeichnisse, geprüft per `realpath` |

Weitere Details in [docs/configuration.md](docs/configuration.md).

## Sicherheitsgrenzen, Berechtigungen & bekannte Einschränkungen

- **Strikt offline — keine Behördenprüfung**: keine Netzwerkaufrufe; `invoice_record_receipt` setzt stets `tax_verified=false`.
- **Kein OCR oder PDF-Parsing**: unterstützt nur strukturierte `.ofd`- und `.xml`-Dateien (bis 50 MB).
- **Dateisystem-Isolation**: Originale werden mit `0600` gespeichert, Eingaben bleiben auf `DSH_EINVOICE_INPUT_ROOTS` begrenzt.

## Kompatibilität

Node `^24.22.3 || >=26.13.1` · DSH `>=0.4.0-rc.1 <0.5.0-0` (kompatibel mit `0.4.1-alpha.1` PTC-Standardmodus) · Lizenz: Apache-2.0

Laufzeitabhängigkeiten: `fast-xml-parser`, `fflate`, `zod`.

## Erweiterungen & fortgeschrittene Nutzung

- **Monatsabschluss-Pipeline**: `invoice_ingest` → `invoice_parse` → `invoice_dedup` → `invoice_review_queue` → `invoice_archive` verketten und an `dsh-invoice-ledger` oder `dsh-ap-three-way` übergeben.
- **Gutschriftenkontrolle**: vor dem Abschluss mit `invoice_redlink` eindeutige 1:1-Zuordnungen herstellen.

## FAQ

**Kann das Plugin Rechnungen online bei der Steuerbehörde prüfen?**
Nein. Es läuft vollständig offline. Lokale Prüfnachweise lassen sich über `invoice_record_receipt` speichern (`tax_verified=false`).

**Warum werden PDF-Rechnungen abgelehnt?**
Das Plugin parst ausschließlich strukturierte `.ofd`- und `.xml`-Dateien ohne OCR. Bitte die originale OFD/XML-Datei verwenden.

**Werden `invoice_verify` und `invoice_receipt` noch unterstützt?**
Sie existieren als veraltete Aliase für Alt-Skripte; neue Integrationen sollten `invoice_record_receipt` nutzen.

## Ökosystem & Interoperabilität

`dsh-einvoice` ist die E-Rechnungs-Basisschicht der PerryLink-DSH-Finanzsuite und arbeitet mit `dsh-ap-three-way`, `dsh-invoice-ledger`, `dsh-travel-recon` und `dsh-finclose-workbench` zusammen. Vollständige Übersicht in [docs/family.md](docs/family.md).

## Entwicklung & Lizenz

```bash
pnpm install
pnpm run check
```

Veröffentlicht unter der [Apache-2.0](LICENSE)-Lizenz.
