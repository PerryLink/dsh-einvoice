# dsh-einvoice

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

Plugin hors ligne pour DeepSeek Harness (DSH) dédié à l'ingestion de factures électroniques (`.ofd` / `.xml`), à l'analyse structurée, à la déduplication, à la file de revue, au lien avoir/facture et à l'archivage déterministe, avec validation locale GB 32100-2015 et EN 16931.

![Carte d'outil dsh-einvoice](docs/assets/dsh-einvoice-tool-card-2026-12-13.png)

## Présentation

`dsh-einvoice` fournit 12 outils locaux pour les archives `.ofd` (`Attachs/original_invoice.xml` et `Tags/CustomTag.xml` + `ObjectRef`) ainsi que les factures `.xml` autonomes : ingestion idempotente par SHA-256, extraction de 8 champs clés et lignes avec `field_evidence`, recherche paginée, détection de doublons, file d'anomalies, reçu local, lien avoir/facture, archivage/vérification/restauration ZIP déterministe et contrôle hors ligne GB 32100-2015 (mod-31) et EN 16931. Actuellement en version `alpha` sur jeux d'essai synthétiques publics.

## Démarrage rapide

1. Installez le plugin dans votre espace de travail DSH :

```bash
dsh plugin --profile <name> add dsh-einvoice
```

### Première requête suggérée après installation

> 我把同一张电子发票分别报给了两家主体（invoice-a.xml 和 invoice-a-copy.ofd），帮我入库解析后查重，告诉我发票号和价税合计。

*(Échantillon fourni : `samples/quickstart/input/invoice-a.xml`)*

2. Exécutez l'exemple intégré :

```bash
node samples/quickstart/run.mjs
```

3. Testez `invoice_ingest`, `invoice_parse` et `invoice_dedup` sur `./samples/`, puis utilisez `invoice_review_queue` ou `invoice_archive` au besoin.

> **Note sur les chemins et la vérification** : tous les chemins d'entrée sont confinés à `DSH_EINVOICE_INPUT_ROOTS`. Le plugin fonctionne strictement hors ligne et n'interroge aucun portail fiscal (`tax_verified=false`).

![Exemple de démarrage rapide dsh-einvoice](docs/assets/quickstart.png)

## Fonctionnalités clés

- **Ingestion idempotente des originaux** : `invoice_ingest` accepte les fichiers `.ofd`/`.xml` jusqu'à 50 Mo, déduplique par SHA-256 et stocke avec les droits `0600`.
- **Analyse OFD / XML avec preuves** : `invoice_parse` (`ofd-zip-xml@1`) gère les OFD classiques, les OFD e-invoice et les XML autonomes en renvoyant 8 champs, les lignes, `field_evidence` et `unknown_fields`.
- **Déduplication, revue et avoirs** : `invoice_dedup` repère les doublons par numéro ou identifiant vendeur + date + total ; `invoice_review_queue` signale `entity_mismatch` et `missing_buyer_tax_id` ; `invoice_redlink` associe un avoir à sa facture d'origine (`E_INV_REDLINK_BOUND`).
- **Archive ZIP déterministe** : `invoice_archive`, `invoice_check` et `invoice_restore` gèrent la création, la vérification d'intégrité et la restauration d'archives avec `manifest.json`.
- **Contrôles hors ligne et reçus locaux** : `invoice_tax_id_check` (GB 32100-2015 mod-31), `invoice_code_check` (EN 16931) et `invoice_record_receipt` (`tax_verified=false`).

## Fonctionnement

![Schéma de flux dsh-einvoice](docs/assets/dsh-einvoice-flow-v5-light.svg)

Les conteneurs ZIP OFD sont décompressés via `fflate` puis analysés et validés avec `fast-xml-parser` et `zod`. Chaque chemin est vérifié par `realpath` dans `DSH_EINVOICE_INPUT_ROOTS` et toutes les données restent dans `DSH_EINVOICE_HOME`, sans aucun appel réseau.

## Commandes, outils et interface

Enregistre 12 outils principaux (plus 2 alias obsolètes `invoice_verify` et `invoice_receipt` pour rétrocompatibilité), sans interface Web dédiée :

| Outil | Niveau de risque | Rôle |
| --- | --- | --- |
| `invoice_ingest` | R1 (écriture locale) | Ingère `.ofd`/`.xml` (≤50 Mo), droits `0600`, déduplication SHA-256 |
| `invoice_parse` | R0 (lecture seule) | Analyse OFD/XML en 8 champs, lignes et `field_evidence` |
| `invoice_query` | R0 (lecture seule) | Recherche paginée des factures stockées (1–200 par page) |
| `invoice_dedup` | R0 (lecture seule) | Détecte les doublons par numéro ou vendeur + date + montant TTC |
| `invoice_review_queue` | R1 (écriture locale) | Construit la file de revue (`entity_mismatch` / `missing_buyer_tax_id`) |
| `invoice_record_receipt` | R1 (écriture locale) | Enregistre un reçu local (`verification_source=local_receipt`, `tax_verified=false`) |
| `invoice_redlink` | R1 (écriture locale) | Lie un avoir à la facture bleue d'origine (`E_INV_REDLINK_BOUND`) |
| `invoice_archive` | R1 (écriture locale) | Crée une archive ZIP déterministe avec `manifest.json` |
| `invoice_check` | R0 (lecture seule) | Vérifie l'intégrité de l'archive et du dépôt local |
| `invoice_restore` | R1 (écriture locale) | Restaure originaux et métadonnées depuis une archive |
| `invoice_tax_id_check` | R0 (lecture seule) | Valide les codes GB 32100-2015 sur 18 caractères (mod-31) |
| `invoice_code_check` | R0 (lecture seule) | Valide les codes de facture EN 16931 |

Schémas complets et codes d'erreur dans [docs/configuration.md](docs/configuration.md).

## Configuration

Le stockage et les répertoires d'entrée se règlent via variables d'environnement :

| Variable d'environnement | Valeur par défaut | Description |
| --- | --- | --- |
| `DSH_EINVOICE_HOME` | `$DSH_HOME/storages/dsh-einvoice` | Racine locale des originaux, index et archives |
| `DSH_EINVOICE_INPUT_ROOTS` | Répertoire courant (`cwd`) | Répertoires d'entrée autorisés, vérifiés par `realpath` |

Plus de détails dans [docs/configuration.md](docs/configuration.md).

## Limites de sécurité, permissions et restrictions connues

- **Hors ligne uniquement — aucune vérification fiscale en ligne** : zéro requête réseau ; `invoice_record_receipt` fixe toujours `tax_verified=false`.
- **Pas d'OCR ni d'analyse PDF** : prend en charge uniquement les fichiers `.ofd` et `.xml` structurés (≤50 Mo).
- **Confinement système** : droits `0600` sur les originaux et chemins limités à `DSH_EINVOICE_INPUT_ROOTS`.

## Compatibilité

Node `^24.22.3 || >=26.13.1` · DSH `>=0.4.0-rc.1 <0.5.0-0` (compatible avec le mode PTC par défaut `0.4.1-alpha.1`) · Licence : Apache-2.0

Dépendances d'exécution : `fast-xml-parser`, `fflate`, `zod`.

## Extensions et usage avancé

- **Chaîne comptable mensuelle** : enchaînez `invoice_ingest` → `invoice_parse` → `invoice_dedup` → `invoice_review_queue` → `invoice_archive`, puis alimentez `dsh-invoice-ledger` ou `dsh-ap-three-way`.
- **Suivi des avoirs** : utilisez `invoice_redlink` avant clôture pour garantir des liens 1-à-1 explicites.

## FAQ

**Ce plugin peut-il vérifier l'authenticité d'une facture auprès de l'administration fiscale ?**
Non. Il fonctionne strictement hors ligne. Utilisez `invoice_record_receipt` pour consigner un reçu local (`tax_verified=false`).

**Pourquoi les factures PDF sont-elles refusées ?**
Le plugin analyse uniquement les formats natifs structurés `.ofd` et `.xml` sans OCR. Récupérez l'original OFD/XML avant ingestion.

**`invoice_verify` et `invoice_receipt` sont-ils toujours pris en charge ?**
Ce sont des alias obsolètes conservés pour compatibilité ; utilisez `invoice_record_receipt` pour toute nouvelle intégration.

## Écosystème et interopérabilité

`dsh-einvoice` constitue la couche de base e-facture de la suite financière PerryLink DSH, aux côtés de `dsh-ap-three-way`, `dsh-invoice-ledger`, `dsh-travel-recon` et `dsh-finclose-workbench`. Catalogue complet dans [docs/family.md](docs/family.md).

## Développement et licence

```bash
pnpm install
pnpm run check
```

Publié sous licence [Apache-2.0](LICENSE).
