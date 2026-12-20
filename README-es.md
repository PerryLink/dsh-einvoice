<div align="center">

<img src="https://raw.githubusercontent.com/PerryLink/dsh-einvoice/main/docs/assets/dsh-einvoice-tool-card-2026-12-13.png" width="100%" alt="Tarjeta real del resultado de dsh-einvoice: la llamada invoice_parse expandida en la interfaz web de DeepSeek Harness, con sus argumentos de entrada y el informe de salida real">

<sub>Captura real (2026-12-13, DSH <code>dsh-v0.3.0-rc.1</code>): representación de la interfaz web del resultado de <code>invoice_parse</code> — el id del documento ingerido y <code>ocr: off</code> como entrada, y el número de factura, el vendedor y el total con impuestos que la herramienta analizó realmente como salida. La sesión es un fixture construido a partir de la salida real de la herramienta y cargado por el host, no un mockup.</sub>

# dsh-einvoice

**Convierte las facturas electrónicas locales en un registro consultable, deduplicado y archivable — originales intactos y todo sin conexión.**

Un plugin de facturación electrónica china (OFD/XML) a nivel de archivo para DeepSeek Harness: ingesta, análisis, deduplicación, recibos, enlace rojo/azul, archivo y verificación, todo en tu máquina; sin llamadas a la autoridad fiscal ni al modelo.

Última verificación: DeepSeek Harness `dsh-v0.3.0-rc.4` (2026-12-18).

[Instalar](#instalación-en-tres-pasos) · [Configuración](#configuración) · [FAQ](#faq) · [简体中文](README.md) · [English](README-en.md) · [Español](README-es.md) · [Português](README-pt.md) · [हिन्दी](README-hi.md)

[![License](https://img.shields.io/badge/license-Apache--2.0-3366CC?style=flat-square&labelColor=2B3245)](LICENSE)
[![DSH](https://img.shields.io/badge/DSH-%3E%3D0.2.1--rc.3%20%3C0.4.0%20%7C%7C%20%3E%3D0.2.3--0%20%3C0.3.0--0-4B67B4?style=flat-square&labelColor=2B3245)](#compatibilidad)
[![npm](https://img.shields.io/npm/v/dsh-einvoice?style=flat-square&labelColor=2B3245&color=CB3837)](https://www.npmjs.com/package/dsh-einvoice)
[![CI](https://img.shields.io/github/actions/workflow/status/PerryLink/dsh-einvoice/ci.yml?branch=main&label=CI&style=flat-square&labelColor=2B3245)](https://github.com/PerryLink/dsh-einvoice/actions/workflows/ci.yml)
[![Node](https://img.shields.io/badge/node-%3E%3D24.9.0%20%3C25-339933?style=flat-square&labelColor=2B3245)](#compatibilidad)

[![Stars](https://img.shields.io/github/stars/PerryLink/dsh-einvoice?style=flat-square&labelColor=2B3245)](https://github.com/PerryLink/dsh-einvoice/stargazers)
[![npm downloads](https://img.shields.io/npm/dm/dsh-einvoice?style=flat-square&labelColor=2B3245&color=CB3837)](https://www.npmjs.com/package/dsh-einvoice)
[![dshfind](https://dshfind.com/api/badge/PerryLink/dsh-einvoice?metric=downloads)](https://dshfind.com/plugins/PerryLink/dsh-einvoice?ref=badge)
[![DSH Market](https://img.shields.io/badge/DSH_Market-listed-4B67B4?style=flat-square&labelColor=2B3245)](https://dsh.market/)
[![Gitee](https://img.shields.io/badge/Gitee-mirror-C71D23?style=flat-square&labelColor=2B3245&logo=gitee)](https://gitee.com/perrylink/dsh-einvoice)

```sh
dsh plugin --profile <profile> add dsh-einvoice
```

</div>

<sub>Plugin de la comunidad, no afiliado a DeepSeek. Repositorio canónico: <https://github.com/PerryLink/dsh-einvoice> (Gitee es un espejo). Estado: alpha · verificado solo con datos públicos/sintéticos · no GA — sin datos ni evidencia de clientes, sin promesa de producción.</sub>

## Qué es

Lee una factura electrónica local `.ofd` / `.xml`, calcula su SHA-256, conserva el original y extrae los ocho campos (número de factura, fecha de emisión, comprador y vendedor, importe, impuesto y total), las líneas, la evidencia de campos y los campos desconocidos; después lo agrega todo en un registro local que puedes consultar, deduplicar y archivar por entidad y periodo. El dinero se concilia en céntimos enteros, reingresar los mismos bytes es idempotente y el número de factura es único dentro de una entidad. Todo se ejecuta en tu máquina — sin red, sin llamadas al modelo, sin subidas, y el archivo original nunca se modifica.

- **Adecuado para**: autocomprobaciones antes de reembolsar decenas o unos cientos de facturas electrónicas; detectar la misma factura presentada por dos entidades; agrupar facturas por periodo, registrar recibos, enlazar facturas rojas/azules y conservar un paquete de archivo verificable.
- **No adecuado para**: verificación ante la autoridad fiscal o deducción de IVA soportado (este paquete es **offline** y no llama a ninguna API fiscal); facturas escaneadas o fotografiadas (sin OCR); facturas PDF.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/PerryLink/dsh-einvoice/main/docs/assets/dsh-einvoice-flow-v5-dark.svg">
  <img src="https://raw.githubusercontent.com/PerryLink/dsh-einvoice/main/docs/assets/dsh-einvoice-flow-v5-light.svg" width="100%" alt="Estructura de dsh-einvoice: dos canales de entrada (contenedor OFD y XML independiente) alimentan invoice_ingest (lista blanca realpath, límite de tamaño, SHA-256, original 0600, idempotente por bytes), luego invoice_parse (ofd-zip-xml@1) normaliza ocho campos y evidencia de campos; después el flujo se divide en un carril R0 de solo lectura (query / dedup / check / tax_id_check / code_check) y un carril R1 de escritura local (review_queue / record_receipt / redlink / archive / restore); ciclo received → parsed → verified / quarantined; datos en fin_invoice y storages/dsh-einvoice, sin red">
</picture>

## Instalación en tres pasos

1. **Instalar** (elige un canal):

   ```sh
   # canal npm (recomendado; versiones publicadas)
   dsh plugin --profile <profile> add dsh-einvoice
   # canal git (último main; equivalente a git+https://github.com/PerryLink/dsh-einvoice.git)
   dsh plugin --profile <profile> add github:PerryLink/dsh-einvoice
   # canal tarball: pnpm pack en este repo, luego
   dsh plugin --profile <profile> add ./dsh-einvoice-<version>.tgz
   ```

2. **Configuración mínima**: no hay claves de configuración propias del plugin — `cordis.patch.yml` solo `insert` una fila y los valores predeterminados funcionan. Solo podrían necesitar ajuste las variables de entorno (ver «Configuración»).

   ```yaml
   - insert:
       - id: dsh-einvoice
         name: dsh-einvoice
   ```

3. **Verificar que se monta**:

   ```sh
   dsh --profile <profile> --dump-config | grep dsh-einvoice
   node samples/quickstart/run.mjs
   ```

   El quickstart usa las dos facturas sintéticas incluidas (una XML y una OFD de factura digital) y llama en orden a `invoice_ingest → invoice_parse → invoice_dedup → invoice_query`. Debe terminar con:

   ```text
   ok: quickstart finished (6 tool calls, 1 duplicate invoice found)
   ```

   Dentro de una sesión también basta con pedirlo — es una traducción del prompt de demostración incluido en `package.json` como `dsh.demo.prompt`:

   > Presenté la misma factura electrónica bajo dos entidades (invoice-a.xml y invoice-a-copy.ofd). Ingiere y analiza ambas, deduplica y dime el número de factura y el total.

**Desinstalar**: `dsh plugin --profile <profile> remove dsh-einvoice` (o quita la fila del patch del perfil).

<details>
<summary>Instalar desde el mercado de DSH Desktop</summary>

Todos los plugins de PerryLink están en el mercado integrado de DSH Desktop: **Market → Sources → Add source → pega** `https://perrylink-dsh-catalog.perrylink.workers.dev/catalog-source.json` **→ selecciona**. La instalación sigue requiriendo la verificación de identidad npm del mercado y tu confirmación.

</details>

## Capacidades clave

- **Ingesta a nivel de archivo** — `invoice_ingest` lee un OFD/XML local dentro de las raíces de entrada permitidas, calcula su SHA-256 y guarda el original en `originals/` con modo `0600`; reingresar los mismos bytes devuelve el `doc_id` existente en lugar de crear otro registro.
- **Análisis de ocho campos** — `invoice_parse` ejecuta el adaptador `ofd-zip-xml@1` sobre OFD antiguo (`Attachs/original_invoice.xml`), OFD de factura digital (`Tags/CustomTag.xml` + `ObjectRef`) y XML independiente; devuelve los ocho campos, las líneas, `field_evidence` (de qué nodo viene cada campo) y `unknown_fields`.
- **Consulta del registro local** — `invoice_query` filtra por entidad, periodo, ciclo de vida o texto con paginación estable; cada fila lleva `doc_id`, número de factura, partes, importes y versión del analizador.
- **Detección de duplicados** — `invoice_dedup` agrupa por número de factura y, si falta, por NIF del vendedor + fecha de emisión + total; es de solo lectura, no fusiona ni reescribe registros.
- **Cola de revisión manual** — `invoice_review_queue` encola facturas analizadas para revisión local y puede marcar `entity_mismatch` / `missing_buyer_tax_id` contra un NIF de comprador esperado; nunca contacta a la autoridad fiscal.
- **Recibos locales** — `invoice_record_receipt` calcula el hash de un recibo local, añade un recibo inmutable y avanza el ciclo de vida; devuelve `verification_source=local_receipt`, `tax_verified=false` y no es verificación fiscal.
- **Enlace rojo/azul** — `invoice_redlink` vincula una factura roja negativa con su factura azul, guardando la asignación y los deltas de importe / impuesto; vincularla a otra factura azul lanza `E_INV_REDLINK_BOUND` en lugar de revincular en silencio.
- **Archivo, comprobación y restauración** — `invoice_archive` construye un ZIP determinista con `manifest.json`, originales y recibos; `invoice_check` verifica hashes del manifiesto, hashes de miembros, archivos faltantes y path traversal; `invoice_restore` escribe solo cuando se supera la verificación.
- **Comprobaciones de NIF y listas de códigos** — `invoice_tax_id_check` valida el Código Unificado de Crédito Social de 18 caracteres (GB 32100-2015, dígito de control mod-31); `invoice_code_check` comprueba códigos de moneda / país / categoría de IVA (EN 16931); ambas son de solo lectura.
- **Puramente local** — sin llamadas `fetch` / HTTP / DNS / WebSocket en el código; sin conexión a la autoridad fiscal, a plataformas de verificación de facturas, a ERP ni a la nube.

### Superficie de herramientas

Los nombres de las herramientas son una API estable (coinciden con la salida del runtime y se mantienen en inglés); las descripciones están localizadas. Las herramientas que escriben se marcan **R1 (escritura local)** y las de solo lectura **R0**.

| Herramienta | Propósito | Riesgo |
|---|---|---|
| `invoice_ingest` | Ingestar un OFD/XML local: lista blanca de rutas, ≤50 MB, SHA-256, conservar el original, idempotente por bytes | R1 escritura local |
| `invoice_parse` | Analizar OFD antiguo `Attachs/original_invoice.xml` o factura digital `Tags/CustomTag.xml`; devolver ocho campos, líneas, evidencia y campos desconocidos | R0 solo lectura |
| `invoice_query` | Consultar el registro local por entidad, periodo, ciclo de vida o texto con paginación estable (1–200 por página) | R0 solo lectura |
| `invoice_dedup` | Agrupar duplicados por número de factura, o vendedor + fecha + total | R0 solo lectura |
| `invoice_review_queue` | Encolar facturas analizadas para revisión manual local; marcas opcionales de NIF de comprador inconsistente | R1 escritura local |
| `invoice_record_receipt` | Calcular hash de un recibo local, añadirlo y avanzar el ciclo de vida; `verification_source=local_receipt`, `tax_verified=false` | R1 escritura local |
| `invoice_redlink` | Vincular una factura roja negativa con su factura azul y guardar asignación y deltas | R1 escritura local |
| `invoice_archive` | Construir un ZIP determinista con manifiesto + originales + recibos en el directorio local de archivo y autocomprobarlo | R1 escritura local |
| `invoice_check` | Verificar hashes de manifiesto/miembros, archivos faltantes y path traversal; solo lectura | R0 solo lectura |
| `invoice_restore` | Restaurar un archivo verificado en la raíz local de restauración; rechaza el que no pase la verificación | R1 escritura local |
| `invoice_tax_id_check` | Validar el Código Unificado de Crédito Social de 18 caracteres (GB 32100-2015 mod-31) | R0 solo lectura |
| `invoice_code_check` | Comprobar las listas de códigos de moneda / país / categoría de IVA (EN 16931) | R0 solo lectura |

`invoice_verify` e `invoice_receipt` se mantienen como alias obsoletos de `invoice_review_queue` / `invoice_record_receipt`; el código nuevo debe usar los nombres nuevos.

### Entrada y salida

Entrada:

- Una factura electrónica local `.ofd` (factura digital `Tags/CustomTag.xml`, o antigua `Attachs/original_invoice.xml`) o `.xml`; UTF-8; como máximo 50 MB por archivo; descargada del emisor o exportada de un sistema financiero.
- Las raíces de entrada vienen de `DSH_EINVOICE_INPUT_ROOTS` (predeterminado: el cwd del proceso anfitrión); las rutas se resuelven con `realpath` y los escapes por enlace simbólico se rechazan.
- Muestras incluidas: `samples/quickstart/input/invoice-a.xml` e `invoice-a-copy.ofd` (sintéticas: número de factura inventado y NIF obviamente falsos `91330106TESTBUYER0` / `91310115TESTSELLER`).

Salida:

- Número de factura, fecha de emisión, comprador y vendedor, importe / impuesto / total en céntimos enteros, líneas, evidencia de campos y campos desconocidos; grupos de duplicados y resultados de consulta.
- Originales e índice bajo `$DSH_HOME/storages/dsh-einvoice` (se puede sobrescribir con `DSH_EINVOICE_HOME`); el **archivo original nunca se modifica**; los archivos y las restauraciones caen en `archives/` y `restore/`.
- Cada error trae un código `E_INV_…`, un mensaje llano y una acción siguiente, para que puedas actuar directamente.

### Ejemplos

Pega esta línea (traducida del prompt de demostración incluido en `package.json` como `dsh.demo.prompt`):

```text
Presenté la misma factura electrónica bajo dos entidades (invoice-a.xml y invoice-a-copy.ofd). Ingiere y analiza ambas, deduplica y dime el número de factura y el total.
```

O ejecútalo tú mismo (mockup ilustrativo (salida real renderizada) — la captura viene de este comando):

```sh
node samples/quickstart/run.mjs
```

![Salida real de la ejecución del quickstart de dsh-einvoice](https://raw.githubusercontent.com/PerryLink/dsh-einvoice/main/docs/assets/quickstart.png)

*Muestras sintéticas → archivo de oro `samples/quickstart/expected/result.json`; el comando y los hashes de salida están en `screenshots.json` (mockup ilustrativo (salida real renderizada) del 2026-11-02).*

![Salida real de la ejecución del quickstart de dsh-einvoice](https://raw.githubusercontent.com/PerryLink/dsh-einvoice/main/docs/assets/dsh-einvoice-demo.gif)

*Mockup ilustrativo: fotogramas animados renderizados a partir de la salida real del comando en este repositorio (no es una captura de pantalla).*

## Datos medidos

La aceptación pública/sintética se reproduce con `scripts/acceptance.mjs`; el detalle está en `ACCEPTANCE.csv`. Estas son sus 10 filas, citadas literalmente (el archivo completo también incluye `script` y `evidence_sha256`):

```csv
req_id,metric,threshold,actual,pass,source,counted
SKU-04-A01,八字段完整率（S1 合成样本）,>=0.98,1,true,public/synthetic,false
SKU-04-A02,扫描/OCR（未实现）,out_of_scope,out_of_scope,false,public/synthetic,false
SKU-04-A06,单票解析 P95（S1）,<20s,0.0027510999999999512,true,public/synthetic,false
SKU-04-A07,负样本处理率 + 字段证据覆盖（S1）,100%,1,true,public/synthetic,false
SKU-04-A08,统一社会信用代码校验位（GB 32100-2015）,1/1,1,true,public/synthetic,false
SKU-04-A09,EN 16931 代码表（币种/国家/税类）,0 issues,0,true,public/synthetic,false
SKU-04-A05,回执完整率（S2 单票）,100%,1,true,public/synthetic,false
SKU-04-A03,红蓝勾稽（S3 单对）,100%,1,true,public/synthetic,false
SKU-04-A04,归档复原（S3 单包）,100%,1,true,public/synthetic,false
PS1-QS01,quickstart 样例与金标一致,1/1,1,true,synthetic/quickstart,true
```

`SKU-04-A02` tiene `pass=false` porque el escaneo / OCR está explícitamente fuera de alcance y sin implementar — no es una regresión. Las demás filas SKU son comprobaciones de fixture pública/sintética (`counted=false`); solo `PS1-QS01` es una reproducción local de la muestra incluida (`counted=true`). El P95 de análisis de una factura medido es ≈ `0.00275 s` (umbral `<20 s`). Nada de esto es una ejecución de cliente y no se inventa salida.

## Configuración

Este plugin no tiene claves `Config` de Schemastery: `cordis.patch.yml` solo `insert` una fila (`id: dsh-einvoice`) y los valores predeterminados funcionan. Lo ajustable son dos variables de entorno y los argumentos de las herramientas.

| Variable | Predeterminado | Significado |
|---|---|---|
| `DSH_EINVOICE_HOME` | `$DSH_HOME/storages/dsh-einvoice` | Directorio base de originales (`originals/`), archivos (`archives/`), restauraciones (`restore/`) y del registro local; sin `DSH_HOME` cae en `storages/dsh-einvoice` bajo el cwd del proceso anfitrión |
| `DSH_EINVOICE_INPUT_ROOTS` | cwd del proceso anfitrión | Raíces de entrada permitidas para `invoice_ingest` / `invoice_record_receipt`, separadas por `path.delimiter` (`;` en Windows) |

Los argumentos de herramienta más usados:

| Parámetro | Predeterminado | Se aplica a | Significado |
|---|---|---|---|
| `entity_id` | `default` (solo `ingest`) | `invoice_ingest` / `query` / `review_queue` / `archive` | Id de la entidad legal; el número de factura es único dentro de una entidad |
| `page` | `50` | `invoice_query` | Tamaño de página, 1–200 |
| `profile` | `ofd-zip-xml` | `invoice_parse` | Perfil del analizador; el paquete solo incluye `ofd-zip-xml` |
| `ocr` | `off` | `invoice_parse` | El paquete no ejecuta OCR y solo acepta `off` |
| `limit` | `100` | `invoice_review_queue` | Máximo de entradas en cola para esta llamada, 1–200 |
| `include_receipts` | `true` | `invoice_archive` | Si los recibos se empaquetan en el archivo |

<details>
<summary>Códigos de error y resolución de problemas</summary>

La tabla completa de códigos de error (20 códigos, con reintentabilidad y acción del usuario) está en [`docs/configuration.md`](docs/configuration.md); los pasos síntoma / causa / acción están en [`TROUBLESHOOTING.md`](TROUBLESHOOTING.md). Los más comunes:

| Código | Cuándo aparece | Siguiente paso |
|---|---|---|
| `E_INV_FILE_UNREADABLE` | Ruta inexistente, 0 bytes o más de 50 MB | Comprueba que la ruta esté bajo una raíz de entrada, o empieza con la muestra incluida |
| `E_INV_PATH_NOT_ALLOWED` | El archivo está fuera de `DSH_EINVOICE_INPUT_ROOTS` | Mueve el archivo a una raíz de entrada o amplía la variable |
| `E_INV_DOC_NOT_FOUND` | El `doc_id` nunca se ingirió | Ejecuta `invoice_ingest` primero |
| `E_INV_DUP_CONFLICT` | El número de factura ya existe bajo el mismo `entity_id` | Usa `invoice_query`, o elige otro `entity_id` |
| `E_INV_OFD_UNSUPPORTED` | El ZIP no es un OFD o no hay XML de factura reconocible | Usa el `.ofd` original del emisor; PDF / imágenes no son compatibles |
| `E_INV_XML_SCHEMA_DRIFT` | Total ≠ importe + impuesto, o la estructura cambió | Usa `field_evidence` para localizar el nodo; confirma que la factura no fue reeditada |

</details>

## FAQ

<details>
<summary>¿Dónde viven los datos? ¿Se tocan mis archivos originales?</summary>

Los originales se guardan por hash de contenido en `$DSH_HOME/storages/dsh-einvoice/originals/` (modo `0600`), el índice vive en el dominio de almacenamiento local `fin_invoice`, los paquetes de archivo van a `archives/` y las restauraciones a `restore/`. Los archivos de entrada son de solo lectura — las herramientas nunca los reescriben y no hay ruta de subida.

</details>

<details>
<summary>¿Puede procesar mis facturas reales? ¿Las verifica con la autoridad fiscal?</summary>

Analiza facturas electrónicas OFD/XML estándar en local, pero el paquete es alpha y solo está verificado con datos públicos/sintéticos — no constituye una conclusión de auditoría, reembolso ni pago. Anonimiza los datos reales antes de usarlos y mantén un revisor humano. **Sin verificación fiscal**: `invoice_record_receipt` solo registra un recibo local (`verification_source=local_receipt`, `tax_verified=false`) y nunca se conecta a la autoridad fiscal ni a una plataforma de verificación de facturas.

</details>

<details>
<summary>¿Por qué analizar dos veces la misma factura lanza `E_INV_DUP_CONFLICT`?</summary>

El número de factura es único dentro de un `entity_id`; esto protege el registro frente a ingestas duplicadas y no es un fallo de análisis. Usa `invoice_query` para inspeccionar el registro existente; si la misma factura realmente fue presentada por dos entidades, analízala con otro `entity_id` — es exactamente lo que demuestra la muestra incluida.

</details>

<details>
<summary>Los campos analizados no cuadran — ¿qué hago?</summary>

Empieza por `field_evidence` (de qué nodo XML o `ObjectRef` viene cada campo) y `unknown_fields` (presentes en la factura pero no usados por este paquete); la comprobación monetaria solo exige total = importe + impuesto. `invoice_ingest` debe ejecutarse antes de `invoice_parse`; una deriva estructural lanza `E_INV_XML_SCHEMA_DRIFT` en lugar de adivinar en silencio.

</details>

<details>
<summary>No se instala / no se monta — ¿qué hago?</summary>

Comprueba `node --version` para `>=24.9.0 <25` y `dsh --version` para `>=0.2.1-rc.3 <0.4.0 || >=0.2.3-0 <0.3.0-0`; luego confirma el montaje con `dsh --profile <profile> --dump-config | grep dsh-einvoice`. Los pasos completos están en [`TROUBLESHOOTING.md`](TROUBLESHOOTING.md).

</details>

## Límites de seguridad

- **Sin red, sin llamadas a un modelo, sin telemetría.** El código no contiene llamadas `fetch` / HTTP / DNS / WebSocket; los metadatos de demostración de `package.json` también declaran `network: false`. La entrada y la salida permanecen locales; no se envían datos de uso, informes de fallos ni telemetría.
- **Los archivos originales nunca se modifican.** Las escrituras caen solo bajo `$DSH_EINVOICE_HOME` (predeterminado `$DSH_HOME/storages/dsh-einvoice`) en `originals/`, `archives/`, `restore/` y el dominio de almacenamiento local; los originales se escriben con modo `0600`.
- **Lista blanca de rutas de entrada.** Las rutas se resuelven con `realpath` y deben quedar bajo `DSH_EINVOICE_INPUT_ROOTS`; se rechazan escapes por enlace simbólico, archivos vacíos, no regulares y mayores de 50 MB.
- **Descompresión OFD acotada.** Como máximo 1000 entradas y 100 MB descomprimidos; el procesamiento de entidades XML está desactivado, bloqueando bombas ZIP y expansión de entidades.
- **Guardias de manipulación y path traversal en el archivo.** `invoice_check` verifica hashes del manifiesto, hashes de miembros, archivos faltantes y path traversal; `pkg_id` debe coincidir con `^pkg_[0-9a-f]{16}$`, el destino de restauración debe quedar bajo la raíz de restauración y `invoice_restore` rechaza un paquete que no supere la verificación.
- **Protección contra duplicados.** Reingresar los mismos bytes es idempotente por `source_sha256`; el número de factura es único dentro de un `entity_id`; revincular una factura roja a otra factura azul se rechaza (`E_INV_REDLINK_BOUND`).
- **Errores uniformes, fallos en voz alta.** Los fallos traen un código `E_INV_…`, un mensaje llano y un siguiente paso; una entrada no soportada falla en voz alta en lugar de degradarse en silencio.
- **Sin superficie oculta.** Sin herramientas R2/R3, sin exposición MCP, sin mitad cliente; el anfitrión solo monta los servicios `tools` y `storageDomain`.

## Permisos y datos

- **Lee**: las facturas electrónicas `.ofd` / `.xml` y los archivos de recibo que indiques (deben estar bajo una raíz de entrada); ningún otro directorio.
- **Escribe**: `$DSH_HOME/storages/dsh-einvoice` (originales, índice, archivos, restauraciones); los originales intactos.
- **Red**: no (sin llamadas HTTP / DNS / WebSocket en el código).
- **Sistemas externos**: ninguno (sin autoridad fiscal, plataforma de verificación de facturas ni ERP; sin subidas).
- **Frontera de datos**: verificado solo con muestras públicas/sintéticas; sin datos ni evidencia de clientes.

## Limitaciones conocidas

- **Verificado solo con datos públicos/sintéticos.** Cada fila de aceptación proviene de una fixture pública o sintética (filas SKU con `counted=false` en `ACCEPTANCE.csv`; PS1-QS01 es una reproducción local de la muestra con `counted=true`); sin datos ni evidencia de clientes.
- **Alpha / parcial / no contabilizado / no GA.** Sin promesa de producción; no constituye conclusión de auditoría, reembolso ni pago.
- **Sin OCR.** Facturas escaneadas, fotografiadas y PDF no son compatibles; `invoice_parse` solo acepta `ocr: off`.
- **Sin verificación fiscal.** Un recibo es solo un registro local (`tax_verified=false`); para deducción de IVA soportado o comprobaciones fiscales usa los canales oficiales.
- **Ingesta de un solo archivo.** Un OFD/XML por llamada, como máximo 50 MB; para lotes, itera `invoice_ingest`.
- **Solo CNY y un analizador.** La moneda está fijada a `CNY` y los importes van en céntimos enteros; el único analizador es `ofd-zip-xml` (versión `ofd-zip-xml@1`), y un perfil desconocido lanza `E_INV_UNKNOWN_IMPL`.
- **El almacenamiento es JSON KV.** El dominio `fin_invoice` no tiene claves externas, transacciones entre tablas ni migraciones; la unicidad de `(entity_id, invoice_no)` se comprueba en el código de aplicación.
- **Sin interfaz de cliente.** El paquete es solo host y no registra slot ni paquete cliente; todo pasa por la superficie de herramientas.
- **Límites exactos.** Los límites por herramienta son exactamente la tabla de «Capacidades clave» más `ACCEPTANCE.csv`.

## Interoperabilidad con otros plugins DSH

- **Nombres de herramienta con espacio de nombres.** Todas las herramientas viven bajo `invoice_*` y no ocupan un nombre desnudo de las herramientas integradas ni de otro plugin.
- **No roba superficie del anfitrión.** No registra comandos, slots de cliente, rutas `webServer` ni claves de servicio; solo inyecta los servicios de anfitrión `tools` y `storageDomain`.
- **Dominio de almacenamiento independiente.** Usa un único dominio, `fin_invoice` (versión 1); el desmontaje es un effect de Cordis, así que detener o recargar en caliente lo deshace.
- **Responsabilidades complementarias.** Las comprobaciones a nivel de libro mayor corresponden a [`dsh-invoice-ledger`](https://github.com/PerryLink/dsh-invoice-ledger), y la conciliación de dos tablas a [`dsh-excel-reconcile`](https://github.com/PerryLink/dsh-excel-reconcile); cada uno es un paquete independiente, que se instala solo si hace falta.

## Compatibilidad

| Superficie | Estado |
|---|---|
| Harness | DeepSeek Harness `>=0.2.1-rc.3 <0.4.0 \|\| >=0.2.3-0 <0.3.0-0` (`engines.dsh` en `package.json`) |
| Node | `>=24.9.0 <25` (`.nvmrc`: 24) |
| Plataformas | Dondequiera que DSH se ejecute; solo archivos locales |
| Datos | Sin red, sin llamadas a un modelo, sin subidas |

## Ecosistema y calidad

- [Espejo en Gitee](https://gitee.com/perrylink/dsh-einvoice) (espejo sincronizado; GitHub es el canónico)
- [Página del plugin en dshfind](https://dshfind.com/plugins/PerryLink/dsh-einvoice) (instalaciones y ranking)
- [DSH Market](https://dsh.market/) (listado)
- **Canal de la tienda 1024**: `npm i -g dsh1024` una vez, luego `dsh1024 plugin --profile <profile> add dsh-einvoice` (cuenta en el ranking de instalaciones de [deepseek1024.com](https://deepseek1024.com))
- Documentación: [`TROUBLESHOOTING.md`](TROUBLESHOOTING.md) · [`PRIVACY.md`](PRIVACY.md) · [`SECURITY.md`](SECURITY.md) · [`docs/architecture.md`](docs/architecture.md) · [`docs/configuration.md`](docs/configuration.md)
- Índices: [Índice de dominio](https://perrylink.github.io/dsh-plugins/) · [Familia de checkers](https://perrylink.github.io/zh/checkers/) · [Artículo de escenario](https://perrylink.github.io/dsh-plugins/articles/finops-suite.html)

### Trabajo relacionado y checkers

Paquetes hermanos e índices de la familia: [dsh-bankrec](https://github.com/PerryLink/dsh-bankrec) · [dsh-ap-three-way](https://github.com/PerryLink/dsh-ap-three-way) · [dsh-travel-recon](https://github.com/PerryLink/dsh-travel-recon) · [dsh-finops-suite](https://github.com/PerryLink/dsh-finops-suite)

Cada checker es un paquete independiente con su propio paquete de reglas y versión; instala solo los que necesites:

| Paquete | Por qué es relevante |
|---|---|
| [`dsh-invoice-ledger`](https://github.com/PerryLink/dsh-invoice-ledger) | Comprobaciones de duplicados, aritmética, partes y fechas a nivel de libro de facturas; complementa el análisis a nivel de archivo de este paquete |
| [`dsh-excel-reconcile`](https://github.com/PerryLink/dsh-excel-reconcile) | Conciliación genérica de dos tablas cuando el registro de facturas debe alinearse con un libro externo |

## Desarrollo

```sh
pnpm install --frozen-lockfile
pnpm build && pnpm lint && pnpm typecheck && pnpm test   # build tsc + node --test test/*.test.mjs (12 archivos de prueba)
pnpm gate:sku04                                         # puerta de aceptación (ACCEPTANCE.csv)
node scripts/acceptance.mjs                             # repetir la aceptación pública/sintética
node samples/quickstart/run.mjs                         # muestra sintética; espera 6 llamadas a herramientas y 1 grupo duplicado
```

El hero del README es ahora una **captura real de la tarjeta de resultado de la herramienta**, `docs/assets/dsh-einvoice-tool-card-2026-12-13.png`: la salida real de la herramienta sobre la muestra incluida en `samples/quickstart` se convirtió con `make-session.mjs` en una sesión fixture v4 validada por el host, la renderizó la interfaz web de DSH v0.3.0-rc.1 en un `DSH_HOME` aislado y se capturó con Playwright (2026-12-13; tubería de captura: [`00-live/fleet-2026-12-13/assets/toolview-capture/README.md`](https://github.com/PerryLink/deepseek-community-hub/blob/main/00-live/fleet-2026-12-13/assets/toolview-capture/README.md)). Los banners hero antiguos generados, el diagrama de flujo y las imágenes de demostración permanecen en `docs/assets/` para enlaces externos.

El código TypeScript está en `src/` (`src/core/` para los ocho campos y el dinero, `src/adapters/` para OFD/XML, `src/registry/` para el registro de analizadores, `src/plugin/` para la cara de anfitrión); la compilación va a `lib/`; las fixtures están en `fixtures/` y la muestra incluida en `samples/quickstart/`. Versión actual `0.3.13` (coincide con `package.json`). Las pruebas se ejecutan con `node --test test/*.test.mjs`; los skips por muestras públicas ausentes son normales, no fallos (ver [`TROUBLESHOOTING.md`](TROUBLESHOOTING.md)). El banner y el diagrama de estructura se generan programáticamente con [`scripts/gen-readme-assets.py`](scripts/gen-readme-assets.py) (Python: cuatro banners webp de 1440×576 con Pillow y un par de SVG de 1100×660 escrito a mano para el diagrama de estructura) y se pueden repetir.

Topics: `deepseek-harness`, `dsh`, `dsh-plugin`, `einvoice`, `invoice`, `ofd`, `perrylink`, `finance`

## Familia y agradecimientos

Este proyecto forma parte de la familia de plugins de DeepSeek Harness de [PerryLink](https://github.com/PerryLink) (todos Apache-2.0). Si te resulta útil, **una estrella ayuda a que la siguiente persona lo encuentre** — no hay nada bloqueado tras ella.

- [@PerryLink](https://github.com/PerryLink) — creador y mantenedor: el analizador OFD/XML, la normalización de ocho campos, el registro de facturas y la deduplicación, los recibos / enlace rojo-azul / verificación de archivos, la muestra quickstart y la suite de aceptación, y la documentación en cinco idiomas.

<details>
<summary>Desplegar todos los plugins</summary>

| Plugin | Estado |
|---|---|
| **[dsh-aqua-input-check](https://github.com/PerryLink/dsh-aqua-input-check)** |  |
| **[dsh-archive-check](https://github.com/PerryLink/dsh-archive-check)** |  |
| **[dsh-auto-review](https://github.com/PerryLink/dsh-auto-review)** |  |
| **[dsh-autotier](https://github.com/PerryLink/dsh-autotier)** | 🧊 CONGELADO — ver el README del repositorio |
| **[dsh-background-agents](https://github.com/PerryLink/dsh-background-agents)** | 🚫 RETIRADO — ver el README del repositorio |
| **[dsh-bid-ca-precheck](https://github.com/PerryLink/dsh-bid-ca-precheck)** |  |
| **[dsh-bid-qual-check](https://github.com/PerryLink/dsh-bid-qual-check)** |  |
| **[dsh-budget](https://github.com/PerryLink/dsh-budget)** | 🧊 CONGELADO — ver el README del repositorio |
| **[dsh-cert-mcp](https://github.com/PerryLink/dsh-cert-mcp)** | 🧊 CONGELADO — ver el README del repositorio |
| **[dsh-check-pack](https://github.com/PerryLink/dsh-check-pack)** |  |
| **[dsh-checkpoint-rewind](https://github.com/PerryLink/dsh-checkpoint-rewind)** |  |
| **[dsh-claude-move](https://github.com/PerryLink/dsh-claude-move)** | 🧊 CONGELADO — ver el README del repositorio |
| **[dsh-click](https://github.com/PerryLink/dsh-click)** |  |
| **[dsh-clinic](https://github.com/PerryLink/dsh-clinic)** |  |
| **[dsh-codemod](https://github.com/PerryLink/dsh-codemod)** |  |
| **[dsh-community-bench](https://github.com/PerryLink/dsh-community-bench)** | 🧊 CONGELADO — ver el README del repositorio |
| **[dsh-composer-history](https://github.com/PerryLink/dsh-composer-history)** |  |
| **[dsh-contract-stance](https://github.com/PerryLink/dsh-contract-stance)** |  |
| **[dsh-customs-doc-check](https://github.com/PerryLink/dsh-customs-doc-check)** |  |
| **[dsh-data-quality](https://github.com/PerryLink/dsh-data-quality)** | 🧊 CONGELADO — ver el README del repo |
| **[dsh-defend](https://github.com/PerryLink/dsh-defend)** | 🧊 CONGELADO — ver el README del repositorio |
| **[dsh-demurrage-ledger](https://github.com/PerryLink/dsh-demurrage-ledger)** |  |
| **[dsh-dida](https://github.com/PerryLink/dsh-dida)** |  |
| **[dsh-doublecheck](https://github.com/PerryLink/dsh-doublecheck)** |  |
| **[dsh-draw](https://github.com/PerryLink/dsh-draw)** | 🧊 CONGELADO — ver el README del repositorio |
| **[dsh-drill-script-check](https://github.com/PerryLink/dsh-drill-script-check)** |  |
| **[dsh-eia-guide-check](https://github.com/PerryLink/dsh-eia-guide-check)** |  |
| **[dsh-emergency-plan](https://github.com/PerryLink/dsh-emergency-plan)** |  |
| **[dsh-essay-rubric-check](https://github.com/PerryLink/dsh-essay-rubric-check)** |  |
| **[dsh-evidence-check](https://github.com/PerryLink/dsh-evidence-check)** |  |
| **[dsh-export-ctl-check](https://github.com/PerryLink/dsh-export-ctl-check)** |  |
| **[dsh-fast](https://github.com/PerryLink/dsh-fast)** |  |
| **[dsh-fmea-table-check](https://github.com/PerryLink/dsh-fmea-table-check)** |  |
| **[dsh-forecast-penalty](https://github.com/PerryLink/dsh-forecast-penalty)** |  |
| **[dsh-fund-research](https://github.com/PerryLink/dsh-fund-research)** |  |
| **[dsh-github-bot](https://github.com/PerryLink/dsh-github-bot)** |  |
| **[dsh-gongwen-flow-check](https://github.com/PerryLink/dsh-gongwen-flow-check)** |  |
| **[dsh-gongwen-word-check](https://github.com/PerryLink/dsh-gongwen-word-check)** |  |
| **[dsh-guard-plan-qc](https://github.com/PerryLink/dsh-guard-plan-qc)** |  |
| **[dsh-hazchem-check](https://github.com/PerryLink/dsh-hazchem-check)** |  |
| **[dsh-hazplan-check](https://github.com/PerryLink/dsh-hazplan-check)** |  |
| **[dsh-hidden-risk-map](https://github.com/PerryLink/dsh-hidden-risk-map)** |  |
| **[dsh-hs-classify](https://github.com/PerryLink/dsh-hs-classify)** |  |
| **[dsh-icd-rule-check](https://github.com/PerryLink/dsh-icd-rule-check)** |  |
| **[dsh-industry-research](https://github.com/PerryLink/dsh-industry-research)** |  |
| **[dsh-lawcite-adapter](https://github.com/PerryLink/dsh-lawcite-adapter)** |  |
| **[dsh-laya](https://github.com/PerryLink/dsh-laya)** |  |
| **[dsh-lc-doc-check](https://github.com/PerryLink/dsh-lc-doc-check)** |  |
| **[dsh-learning-gap-check](https://github.com/PerryLink/dsh-learning-gap-check)** |  |
| **[dsh-library](https://github.com/PerryLink/dsh-library)** |  |
| **[dsh-local-ai](https://github.com/PerryLink/dsh-local-ai)** |  |
| **[dsh-lsp-actions](https://github.com/PerryLink/dsh-lsp-actions)** |  |
| **[dsh-mask](https://github.com/PerryLink/dsh-mask)** |  |
| **[dsh-mcp-panel](https://github.com/PerryLink/dsh-mcp-panel)** |  |
| **[dsh-medrec-qc](https://github.com/PerryLink/dsh-medrec-qc)** |  |
| **[dsh-memento](https://github.com/PerryLink/dsh-memento)** | 🧊 CONGELADO — ver el README del repo |
| **[dsh-nsfc-form-check](https://github.com/PerryLink/dsh-nsfc-form-check)** |  |
| **[dsh-nurse-record-check](https://github.com/PerryLink/dsh-nurse-record-check)** |  |
| **[dsh-observe](https://github.com/PerryLink/dsh-observe)** |  |
| **[dsh-origin-rvc-check](https://github.com/PerryLink/dsh-origin-rvc-check)** |  |
| **[dsh-ota-review-check](https://github.com/PerryLink/dsh-ota-review-check)** |  |
| **[dsh-output-styles](https://github.com/PerryLink/dsh-output-styles)** |  |
| **[dsh-paper-doc-adapter](https://github.com/PerryLink/dsh-paper-doc-adapter)** |  |
| **[dsh-param-repair](https://github.com/PerryLink/dsh-param-repair)** |  |
| **[dsh-permission-rules](https://github.com/PerryLink/dsh-permission-rules)** |  |
| **[dsh-permit-report-check](https://github.com/PerryLink/dsh-permit-report-check)** |  |
| **[dsh-phocinae](https://github.com/PerryLink/dsh-phocinae)** |  |
| **[dsh-phone-inbox](https://github.com/PerryLink/dsh-phone-inbox)** |  |
| **[dsh-pipeline-check](https://github.com/PerryLink/dsh-pipeline-check)** |  |
| **[dsh-pleading-draft](https://github.com/PerryLink/dsh-pleading-draft)** |  |
| **[dsh-policy-brief-draft](https://github.com/PerryLink/dsh-policy-brief-draft)** |  |
| **[dsh-power-loss-split](https://github.com/PerryLink/dsh-power-loss-split)** |  |
| **[dsh-power-ticket-check](https://github.com/PerryLink/dsh-power-ticket-check)** |  |
| **[dsh-ppap-check](https://github.com/PerryLink/dsh-ppap-check)** |  |
| **[dsh-primer](https://github.com/PerryLink/dsh-primer)** |  |
| **[dsh-protest-deadline](https://github.com/PerryLink/dsh-protest-deadline)** |  |
| **[dsh-railway-window](https://github.com/PerryLink/dsh-railway-window)** |  |
| **[dsh-reach](https://github.com/PerryLink/dsh-reach)** | 🧊 CONGELADO — ver el README del repositorio |
| **[dsh-repair-order-qc](https://github.com/PerryLink/dsh-repair-order-qc)** |  |
| **[dsh-research-report](https://github.com/PerryLink/dsh-research-report)** |  |
| **[dsh-review-reply-check](https://github.com/PerryLink/dsh-review-reply-check)** |  |
| **[dsh-rulefile-check](https://github.com/PerryLink/dsh-rulefile-check)** |  |
| **[dsh-safety-brief-check](https://github.com/PerryLink/dsh-safety-brief-check)** |  |
| **[dsh-scaffold](https://github.com/PerryLink/dsh-scaffold)** |  |
| **[dsh-score](https://github.com/PerryLink/dsh-score)** | 🧊 CONGELADO — ver el README del repo |
| **[dsh-security-pack](https://github.com/PerryLink/dsh-security-pack)** |  |
| **[dsh-session-pin](https://github.com/PerryLink/dsh-session-pin)** | 🚫 RETIRADO — ver el README del repositorio |
| **[dsh-session-sync](https://github.com/PerryLink/dsh-session-sync)** |  |
| **[dsh-site-log-check](https://github.com/PerryLink/dsh-site-log-check)** |  |
| **[dsh-soe-decision-check](https://github.com/PerryLink/dsh-soe-decision-check)** |  |
| **[dsh-soilwater-check](https://github.com/PerryLink/dsh-soilwater-check)** |  |
| **[dsh-sop-sync-check](https://github.com/PerryLink/dsh-sop-sync-check)** |  |
| **[dsh-spc-gbt-adapter](https://github.com/PerryLink/dsh-spc-gbt-adapter)** |  |
| **[dsh-talk](https://github.com/PerryLink/dsh-talk)** |  |
| **[dsh-team-rooms](https://github.com/PerryLink/dsh-team-rooms)** | 🚫 RETIRADO — ver el README del repositorio |
| **[dsh-tender-extract](https://github.com/PerryLink/dsh-tender-extract)** |  |
| **[dsh-tender-matrix](https://github.com/PerryLink/dsh-tender-matrix)** |  |
| **[dsh-test-drive](https://github.com/PerryLink/dsh-test-drive)** |  |
| **[dsh-warranty-calc](https://github.com/PerryLink/dsh-warranty-calc)** |  |

</details>

## Licencia

[LICENSE](LICENSE) (Apache License 2.0) © 2026 dsh-einvoice contributors; ver también `NOTICE` y `THIRD-PARTY-NOTICES`.

<p align="center"><sub>Apache-2.0 · Plugin de la comunidad, no afiliado a DeepSeek.</sub></p>
