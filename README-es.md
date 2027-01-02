# dsh-einvoice

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

Plugin local y sin conexión para DeepSeek Harness (DSH) orientado a la ingesta de facturas electrónicas (`.ofd` / `.xml`), análisis estructurado, deduplicación, cola de revisión, vinculación de notas de crédito y archivado determinista, con validación local GB 32100-2015 y EN 16931.

![Tarjeta de herramienta dsh-einvoice](docs/assets/dsh-einvoice-tool-card-2026-12-13.png)

## Descripción general

`dsh-einvoice` ofrece 12 herramientas locales para archivos `.ofd` (tanto `Attachs/original_invoice.xml` como `Tags/CustomTag.xml` + `ObjectRef`) y facturas `.xml` independientes: ingesta idempotente por SHA-256, extracción de 8 campos principales y partidas con rutas de evidencia, búsqueda paginada, detección de duplicados, cola de anomalías, registro de recibos locales, vinculación de facturas rectificativas, archivado/verificación/restauración ZIP determinista y validación sin conexión GB 32100-2015 (mod-31) y EN 16931. Actualmente en fase `alpha` con muestras sintéticas públicas.

## Inicio rápido

1. Instala el plugin en tu espacio de trabajo DSH:

```bash
dsh plugin --profile <name> add dsh-einvoice
```

### Primer mensaje recomendado tras instalar

> 我把同一张电子发票分别报给了两家主体（invoice-a.xml 和 invoice-a-copy.ofd），帮我入库解析后查重，告诉我发票号和价税合计。

*(Muestra incluida: `samples/quickstart/input/invoice-a.xml`)*

2. Ejecuta la muestra integrada:

```bash
node samples/quickstart/run.mjs
```

3. Prueba `invoice_ingest`, `invoice_parse` e `invoice_dedup` sobre `./samples/` y utiliza `invoice_review_queue` o `invoice_archive` según necesites.

> **Nota de rutas y verificación**: Todas las rutas de entrada quedan confinadas a `DSH_EINVOICE_INPUT_ROOTS`. Este plugin opera estrictamente sin conexión y nunca consulta portales fiscales (`tax_verified=false`).

![Ejemplo de inicio rápido de dsh-einvoice](docs/assets/quickstart.png)

## Capacidades principales

- **Ingesta idempotente de originales**: `invoice_ingest` acepta archivos `.ofd`/`.xml` de hasta 50 MB, deduplica por SHA-256 y los guarda con permisos `0600`.
- **Análisis OFD / XML con evidencia**: `invoice_parse` (`ofd-zip-xml@1`) soporta OFD clásico, OFD de factura electrónica y XML independiente, devolviendo 8 campos clave, partidas, `field_evidence` y `unknown_fields`.
- **Deduplicación, revisión y notas de crédito**: `invoice_dedup` detecta duplicados por número o NIF del emisor + fecha + total; `invoice_review_queue` señala `entity_mismatch` y `missing_buyer_tax_id`; `invoice_redlink` vincula facturas negativas a su factura original (`E_INV_REDLINK_BOUND`).
- **Archivo ZIP determinista**: `invoice_archive`, `invoice_check` e `invoice_restore` crean, verifican y restauran paquetes ZIP con `manifest.json`.
- **Validación sin conexión y recibos locales**: `invoice_tax_id_check` (GB 32100-2015 mod-31), `invoice_code_check` (EN 16931) e `invoice_record_receipt` (`tax_verified=false`).

## Cómo funciona

![Diagrama de flujo de dsh-einvoice](docs/assets/dsh-einvoice-flow-v5-light.svg)

Los contenedores ZIP OFD se desempaquetan con `fflate` y se validan con `fast-xml-parser` y `zod`. Las rutas se comprueban con `realpath` frente a `DSH_EINVOICE_INPUT_ROOTS` y todos los datos residen en `DSH_EINVOICE_HOME` sin tráfico de red externo.

## Comandos, herramientas e interfaz

Registra 12 herramientas principales (más 2 alias obsoletos `invoice_verify` e `invoice_receipt` por compatibilidad) y sin interfaz web propia:

| Herramienta | Nivel de riesgo | Propósito |
| --- | --- | --- |
| `invoice_ingest` | R1 (escritura local) | Ingesta `.ofd`/`.xml` (≤50 MB), permisos `0600`, deduplicación SHA-256 |
| `invoice_parse` | R0 (solo lectura) | Analiza OFD/XML en 8 campos, partidas y `field_evidence` |
| `invoice_query` | R0 (solo lectura) | Búsqueda paginada de facturas almacenadas (1–200 por página) |
| `invoice_dedup` | R0 (solo lectura) | Detecta duplicados por número o emisor + fecha + importe total |
| `invoice_review_queue` | R1 (escritura local) | Genera cola de revisión (`entity_mismatch` / `missing_buyer_tax_id`) |
| `invoice_record_receipt` | R1 (escritura local) | Registra recibo local (`verification_source=local_receipt`, `tax_verified=false`) |
| `invoice_redlink` | R1 (escritura local) | Vincula factura rectificativa con original (`E_INV_REDLINK_BOUND`) |
| `invoice_archive` | R1 (escritura local) | Crea archivo ZIP determinista con `manifest.json` |
| `invoice_check` | R0 (solo lectura) | Verifica la integridad del archivo y almacén local |
| `invoice_restore` | R1 (escritura local) | Restaura facturas y metadatos desde un archivo ZIP |
| `invoice_tax_id_check` | R0 (solo lectura) | Valida códigos GB 32100-2015 de 18 caracteres (mod-31) |
| `invoice_code_check` | R0 (solo lectura) | Valida códigos de factura EN 16931 |

Consulta [docs/configuration.md](docs/configuration.md) para los esquemas completos y códigos de error.

## Configuración

El almacenamiento y las rutas permitidas se configuran mediante variables de entorno:

| Variable de entorno | Valor predeterminado | Descripción |
| --- | --- | --- |
| `DSH_EINVOICE_HOME` | `$DSH_HOME/storages/dsh-einvoice` | Raíz local para originales, índices y archivos |
| `DSH_EINVOICE_INPUT_ROOTS` | Directorio actual (`cwd`) | Directorios de entrada permitidos, validados con `realpath` |

Más detalles en [docs/configuration.md](docs/configuration.md).

## Límites de seguridad, permisos y limitaciones conocidas

- **Solo sin conexión — sin verificación fiscal en línea**: cero solicitudes de red; `invoice_record_receipt` siempre registra `tax_verified=false`.
- **Sin OCR ni análisis de PDF**: admite únicamente `.ofd` y `.xml` estructurados (hasta 50 MB).
- **Confinamiento del sistema de archivos**: permisos `0600` en originales y rutas restringidas a `DSH_EINVOICE_INPUT_ROOTS`.

## Compatibilidad

Node `^24.22.3 || >=26.13.1` · DSH `>=0.4.0-rc.1 <0.5.0-0` (compatible con modo PTC predeterminado `0.4.1-alpha.1`) · Licencia: Apache-2.0

Dependencias en tiempo de ejecución: `fast-xml-parser`, `fflate`, `zod`.

## Extensiones y uso avanzado

- **Flujo contable mensual**: encadena `invoice_ingest` → `invoice_parse` → `invoice_dedup` → `invoice_review_queue` → `invoice_archive` y pásalo a `dsh-invoice-ledger` o `dsh-ap-three-way`.
- **Control de notas de crédito**: usa `invoice_redlink` antes del cierre para mantener vínculos explícitos 1 a 1.

## FAQ

**¿Puede verificar la autenticidad de la factura en línea con la autoridad fiscal?**
No. Opera completamente sin conexión. Usa `invoice_record_receipt` para guardar un recibo local (`tax_verified=false`).

**¿Por qué se rechazan las facturas en PDF?**
El plugin solo analiza archivos `.ofd` y `.xml` estructurados sin OCR. Obtén el archivo OFD/XML original antes de la ingesta.

**¿Siguen funcionando `invoice_verify` e `invoice_receipt`?**
Se mantienen como alias obsoletos por compatibilidad; las nuevas integraciones deben usar `invoice_record_receipt`.

## Ecosistema e interoperabilidad

`dsh-einvoice` es la capa base de facturación electrónica de la suite financiera PerryLink DSH y trabaja junto a `dsh-ap-three-way`, `dsh-invoice-ledger`, `dsh-travel-recon` y `dsh-finclose-workbench`. Catálogo completo en [docs/family.md](docs/family.md).

## Desarrollo y licencia

```bash
pnpm install
pnpm run check
```

Publicado bajo licencia [Apache-2.0](LICENSE).
