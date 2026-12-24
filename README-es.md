# dsh-einvoice

[![License](https://img.shields.io/badge/license-Apache%202.0-blue.svg)](LICENSE) [![DSH plugin](https://img.shields.io/badge/dsh--plugin-✅-green)](https://github.com/topics/dsh-plugin)

[中文](README.md) | [English](README-en.md) | Español | [Português](README-pt.md) | [हिन्दी](README-hi.md)

Ingesta sin conexión de facturas electrónicas (`.ofd` / `.xml`), análisis estructurado, deduplicación, cola de revisión, vinculación de facturas rojas y azules, y archivado determinista para DeepSeek Harness (DSH), con validación local de códigos GB 32100-2015 y EN 16931.

![dsh-einvoice tool card](docs/assets/dsh-einvoice-tool-card-2026-12-13.png)

## Descripción general

`dsh-einvoice` ofrece 12 herramientas locales de gestión de facturas que cubren archivos `.ofd` (tanto `Attachs/original_invoice.xml` clásico como `Tags/CustomTag.xml` + `ObjectRef` de factura electrónica) y facturas `.xml` independientes. Incluye ingesta idempotente a nivel de bytes por SHA-256, extracción estructurada de 8 campos principales más partidas y rutas de evidencia, búsqueda paginada, deduplicación, cola de revisión de anomalías, registro de recibos locales, vinculación de facturas rojas, archivado/verificación/restauración determinista en ZIP y validación sin conexión de identificadores fiscales GB 32100-2015 mod-31 y códigos EN 16931. Actualmente en `alpha` con conjuntos sintéticos públicos.

## Inicio rápido

1. Instala el complemento en tu espacio de trabajo DSH:

```bash
pnpm add dsh-einvoice
```

2. Ejecuta el ejemplo de inicio rápido incluido:

```bash
node samples/quickstart/run.mjs
```

3. Llama a `invoice_ingest` para guardar originales `.ofd` / `.xml`, `invoice_parse` para extraer campos y evidencias, y `invoice_dedup`, `invoice_review_queue` o `invoice_archive` según necesites.

![dsh-einvoice quickstart example](docs/assets/quickstart.png)

## Capacidades principales

- **Ingesta idempotente de originales**: `invoice_ingest` acepta archivos `.ofd`/`.xml` de hasta 50 MB, deduplica por SHA-256 y guarda los originales con permisos `0600`.
- **Análisis OFD / XML multidiseño con evidencia**: `invoice_parse` (`ofd-zip-xml@1`) procesa adjuntos OFD clásicos, `CustomTag.xml` + `ObjectRef` de factura electrónica y XML independientes, devolviendo 8 campos principales, partidas, `field_evidence` y `unknown_fields`.
- **Deduplicación, cola de revisión y vinculación de facturas rojas**: `invoice_dedup` detecta duplicados por número de factura o NIF del vendedor + fecha + total; `invoice_review_queue` marca `entity_mismatch` y `missing_buyer_tax_id`; `invoice_redlink` vincula facturas rojas negativas a su factura azul original (`E_INV_REDLINK_BOUND` ante vinculación duplicada).
- **Archivo, verificación y restauración deterministas**: `invoice_archive`, `invoice_check` e `invoice_restore` empaquetan y verifican archivos ZIP deterministas con `manifest.json`.
- **Validaciones de código sin conexión y recibos locales**: `invoice_tax_id_check` valida códigos GB 32100-2015 mod-31 de 18 caracteres; `invoice_code_check` valida códigos EN 16931; `invoice_record_receipt` registra recibos locales etiquetados explícitamente `verification_source=local_receipt` y `tax_verified=false`.

## Cómo funciona

![dsh-einvoice workflow diagram](docs/assets/dsh-einvoice-flow-v5-light.svg)

Los contenedores ZIP OFD se desempaquetan con `fflate` y se analizan/validan con `fast-xml-parser` y `zod`. Las rutas de entrada se verifican mediante `realpath` frente a `DSH_EINVOICE_INPUT_ROOTS`. Todos los originales, índices y archivos residen bajo `DSH_EINVOICE_HOME`, con cero tráfico de red externo.

## Comandos, herramientas e interfaz

Este complemento registra 12 herramientas (más 2 alias obsoletos `invoice_verify` e `invoice_receipt` por compatibilidad retroactiva) y ninguna interfaz Web personalizada:

| Herramienta | Nivel de riesgo | Propósito |
| --- | --- | --- |
| `invoice_ingest` | R1 (escritura local) | Ingiere `.ofd`/`.xml` (≤50 MB), guarda con `0600`, deduplica por SHA-256 |
| `invoice_parse` | R0 (solo lectura) | Analiza OFD clásico, OFD electrónico o XML independiente en 8 campos, partidas y `field_evidence` |
| `invoice_query` | R0 (solo lectura) | Consulta paginada de facturas almacenadas (1–200 por página) |
| `invoice_dedup` | R0 (solo lectura) | Detecta duplicados por número de factura o NIF vendedor + fecha + total |
| `invoice_review_queue` | R1 (escritura local) | Construye cola de revisión marcando `entity_mismatch` / `missing_buyer_tax_id` |
| `invoice_record_receipt` | R1 (escritura local) | Registra recibo local (`verification_source=local_receipt`, `tax_verified=false`) |
| `invoice_redlink` | R1 (escritura local) | Vincula factura roja negativa a factura azul (protección `E_INV_REDLINK_BOUND`) |
| `invoice_archive` | R1 (escritura local) | Crea archivo ZIP determinista con `manifest.json` |
| `invoice_check` | R0 (solo lectura) | Verifica la integridad del archivo y del almacén local |
| `invoice_restore` | R1 (escritura local) | Restaura facturas y metadatos desde un archivo |
| `invoice_tax_id_check` | R0 (solo lectura) | Valida identificadores fiscales GB 32100-2015 mod-31 de 18 caracteres |
| `invoice_code_check` | R0 (solo lectura) | Valida códigos de factura EN 16931 |

Consulta [docs/configuration.md](docs/configuration.md) para esquemas completos de herramientas, campos de salida y códigos de error.

## Configuración

El almacenamiento en tiempo de ejecución y las raíces de entrada se configuran mediante variables de entorno:

| Variable de entorno | Predeterminado | Descripción |
| --- | --- | --- |
| `DSH_EINVOICE_HOME` | `$DSH_HOME/storages/dsh-einvoice` | Raíz local para originales, índices y archivos |
| `DSH_EINVOICE_INPUT_ROOTS` | Directorio de trabajo actual (`cwd`) | Directorios de entrada permitidos, aplicados mediante `realpath` |

Consulta [docs/configuration.md](docs/configuration.md) para todos los detalles.

## Límites de seguridad, permisos y limitaciones conocidas

- **Solo sin conexión — sin verificación tributaria oficial**: No realiza solicitudes de red ni verifica autenticidad contra portales fiscales nacionales; `invoice_record_receipt` siempre establece `tax_verified=false`.
- **Sin OCR ni análisis PDF**: Admite únicamente archivos estructurados `.ofd` y `.xml` (hasta 50 MB cada uno); no analiza imágenes escaneadas ni PDF.
- **Confinamiento del sistema de archivos**: Los originales se guardan con permisos `0600` y las rutas de entrada se restringen a `DSH_EINVOICE_INPUT_ROOTS` mediante `realpath`.

## Compatibilidad

<!-- automd:compat -->
Node >=24.9.0 <25 | DSH >=0.4.0-alpha.1 <0.5.0-0 | License: Apache-2.0
<!-- /automd:compat -->

<!-- automd:npm-downloads -->
> Descargas acumuladas en npm: **6,640** (2026-10-31 a 2026-12-21, [API oficial](https://api.npmjs.org/downloads/point/2026-10-31:2026-12-21/dsh-einvoice); conteo bruto de npm incl. CI/espejos/bots)
<!-- /automd:npm-downloads -->

Dependencias de ejecución: `fast-xml-parser`, `fflate`, `zod`.

## Extensiones y uso avanzado

- **Canalización contable mensual**: Encadena `invoice_ingest` → `invoice_parse` → `invoice_dedup` → `invoice_review_queue` → `invoice_archive`, y luego pasa las salidas estructuradas a `dsh-invoice-ledger` o `dsh-ap-three-way`.
- **Seguimiento de notas de crédito**: Usa `invoice_redlink` antes del cierre para aplicar asignaciones explícitas 1 a 1 entre facturas rojas y azules.

## Preguntas frecuentes

**¿Puede este complemento verificar la autenticidad de la factura en línea con la autoridad fiscal?**
No. Opera estrictamente sin conexión. Para guardar localmente un comprobante de verificación externa o manual, usa `invoice_record_receipt` (que registra `tax_verified=false`).

**¿Por qué se rechazan las facturas PDF?**
El complemento analiza facturas estructuradas nativas `.ofd` y `.xml` sin OCR. Obtén el archivo `.ofd` o `.xml` original antes de ingerirlo.

**¿Siguen admitiéndose `invoice_verify` e `invoice_receipt`?**
Permanecen como alias obsoletos por compatibilidad retroactiva; las integraciones nuevas deben usar `invoice_record_receipt` y los nombres actuales de herramientas.

## Ecosistema e interoperabilidad

`dsh-einvoice` es la capa base de análisis y archivado de facturas electrónicas en la suite financiera DSH de PerryLink, interoperando con `dsh-ap-three-way`, `dsh-invoice-ledger`, `dsh-travel-recon` y `dsh-finclose-workbench`. Consulta el catálogo completo en [docs/family.md](docs/family.md).

## Desarrollo y licencia

```bash
pnpm install
pnpm run check
```

Publicado bajo la licencia [Apache-2.0](LICENSE).

<!-- automd:footer -->
