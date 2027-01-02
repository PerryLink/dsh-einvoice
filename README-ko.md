# dsh-einvoice

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

DeepSeek Harness(DSH)용 오프라인 전자세금계산서(`.ofd` / `.xml`) 수집, 구조화 파싱, 중복 검사, 적자/청자 영수증 연결 및 결정론적 아카이브 플러그인입니다. GB 32100-2015 세무 ID 및 EN 16931 코드 로컬 검증을 지원합니다.

![dsh-einvoice 도구 카드](docs/assets/dsh-einvoice-tool-card-2026-12-13.png)

## 개요

`dsh-einvoice`는 12개의 로컬 전용 도구를 제공하여 `.ofd` 아카이브(기존 `Attachs/original_invoice.xml` 및 전자세금계산서 `Tags/CustomTag.xml` + `ObjectRef` 구조)와 독립 `.xml` 파일의 SHA-256 멱등 수집, 8개 핵심 필드 및 품목 내역 파싱, 페이지네이션 조회, 중복 검사, 이상 검토 큐, 로컬 영수 기록, 적자-청자 연결, 결정론적 ZIP 아카이브/검증/복구, GB 32100-2015(mod-31) 및 EN 16931 오프라인 코드 검증을 수행합니다. 현재 공개 합성 샘플 기반 `alpha` 단계입니다.

## 빠른 시작

1. DSH 워크스페이스에 플러그인을 설치합니다:

```bash
dsh plugin --profile <name> add dsh-einvoice
```

### 설치 후 첫 프롬프트 예시

> 我把同一张电子发票分别报给了两家主体（invoice-a.xml 和 invoice-a-copy.ofd），帮我入库解析后查重，告诉我发票号和价税合计。

*(내장 샘플: `samples/quickstart/input/invoice-a.xml`)*

2. 내장 퀵스타트 샘플을 실행합니다:

```bash
node samples/quickstart/run.mjs
```

3. 대화에서 `./samples/` 샘플에 대해 `invoice_ingest`, `invoice_parse`, `invoice_dedup`을 실행하고 필요에 따라 `invoice_review_queue` 또는 `invoice_archive`를 호출합니다.

> **경로 및 검증 경계 안내**: 모든 입력 경로는 `DSH_EINVOICE_INPUT_ROOTS`로 제한됩니다. 이 플러그인은 완전 오프라인으로 동작하며 세무 당국 진위 확인 API에 연결하지 않습니다(`tax_verified=false`).

![dsh-einvoice 퀵스타트 예시](docs/assets/quickstart.png)

## 핵심 기능

- **멱등 원본 수집**: `invoice_ingest`는 50 MB 이하의 `.ofd` / `.xml` 파일을 받아 SHA-256으로 중복을 제거하고 `0600` 권한으로 저장합니다.
- **다중 레이아웃 OFD / XML 파싱**: `invoice_parse`(`ofd-zip-xml@1`)는 기존 OFD, 전자세금계산서 OFD, 독립 XML을 파싱하여 8개 핵심 필드, 품목 내역, `field_evidence`, `unknown_fields`를 반환합니다.
- **중복 검사·검토 큐·적자/청자 연결**: `invoice_dedup`으로 번호 또는 판매자 세무 ID+발행일+합계 기준 중복을 탐지하고, `invoice_review_queue`로 이상 항목을 표시하며, `invoice_redlink`로 적자 세금계산서를 원본 청자 세금계산서에 연결합니다(중복 연결 시 `E_INV_REDLINK_BOUND`).
- **결정론적 아카이브 및 복구**: `invoice_archive`, `invoice_check`, `invoice_restore`로 `manifest.json` 포함 결정론적 ZIP 패키징·무결성 검사·복구를 제공합니다.
- **오프라인 코드 검증 및 로컬 영수 기록**: `invoice_tax_id_check`(GB 32100-2015 mod-31), `invoice_code_check`(EN 16931), `invoice_record_receipt`(`tax_verified=false`)를 지원합니다.

## 동작 원리

![dsh-einvoice 워크플로 다이어그램](docs/assets/dsh-einvoice-flow-v5-light.svg)

`fflate`로 OFD ZIP 컨테이너를 해제하고 `fast-xml-parser`와 `zod`로 구조화 필드를 파싱·검증합니다. 입력 경로는 `realpath`로 `DSH_EINVOICE_INPUT_ROOTS` 내부로 제한되며, 모든 원본·인덱스·아카이브는 `DSH_EINVOICE_HOME`에 저장되고 외부 네트워크 요청은 발생하지 않습니다.

## 명령, 도구 및 UI

12개의 핵심 도구(및 하위 호환용 폐기 예정 별칭 `invoice_verify`, `invoice_receipt`)를 등록하며 별도 Web UI는 없습니다:

| 도구명 | 위험 수준 | 역할 |
| --- | --- | --- |
| `invoice_ingest` | R1(로컬 쓰기) | ≤50 MB `.ofd` / `.xml` 원본을 `0600` 권한으로 저장하고 SHA-256 중복 제거 |
| `invoice_parse` | R0(읽기 전용) | OFD/XML을 파싱해 8개 필드, 품목, `field_evidence` 출력 |
| `invoice_query` | R0(읽기 전용) | 저장된 세금계산서 조건별 페이지네이션 조회(1–200건/페이지) |
| `invoice_dedup` | R0(읽기 전용) | 번호 또는 판매자 세무 ID+날짜+총액 기준 중복 탐지 |
| `invoice_review_queue` | R1(로컬 쓰기) | `entity_mismatch` / `missing_buyer_tax_id` 등 검토 큐 생성 |
| `invoice_record_receipt` | R1(로컬 쓰기) | 로컬 영수 기록 저장(`verification_source=local_receipt`, `tax_verified=false`) |
| `invoice_redlink` | R1(로컬 쓰기) | 적자 세금계산서를 원본 청자에 연결(`E_INV_REDLINK_BOUND` 보호) |
| `invoice_archive` | R1(로컬 쓰기) | `manifest.json` 포함 결정론적 ZIP 아카이브 생성 |
| `invoice_check` | R0(읽기 전용) | 아카이브 및 로컬 저장소 무결성 검증 |
| `invoice_restore` | R1(로컬 쓰기) | 아카이브에서 원본과 메타데이터 복구 |
| `invoice_tax_id_check` | R0(읽기 전용) | 18자리 GB 32100-2015 통일사회신용코드(mod-31) 검증 |
| `invoice_code_check` | R0(읽기 전용) | EN 16931 코드 규격 검증 |

전체 파라미터 스키마와 오류 코드는 [docs/configuration.md](docs/configuration.md)를 참고하세요.

## 설정

저장 경로와 입력 경계는 환경 변수로 설정합니다:

| 환경 변수 | 기본값 | 설명 |
| --- | --- | --- |
| `DSH_EINVOICE_HOME` | `$DSH_HOME/storages/dsh-einvoice` | 로컬 원본·인덱스·아카이브 저장 경로 |
| `DSH_EINVOICE_INPUT_ROOTS` | 현재 작업 디렉터리(`cwd`) | 읽기가 허용된 입력 루트(`realpath` 검증 적용) |

자세한 설정은 [docs/configuration.md](docs/configuration.md)를 참고하세요.

## 보안 경계, 권한 및 알려진 제한

- **완전 오프라인(세무 당국 조회 없음)**: 네트워크 요청을 전혀 보내지 않으며 온라인 진위 확인을 제공하지 않습니다. `invoice_record_receipt`는 항상 `tax_verified=false`를 기록합니다.
- **OCR 및 PDF 미지원**: 구조화된 `.ofd` / `.xml`(파일당 최대 50 MB)만 지원하며 스캔 이미지나 PDF는 파싱하지 않습니다.
- **파일시스템 격리**: 원본은 `0600` 권한으로 저장되며 입력 경로는 `DSH_EINVOICE_INPUT_ROOTS` 내부로 엄격히 제한됩니다.

## 호환성

Node `^24.22.3 || >=26.13.1` · DSH `>=0.4.0-rc.1 <0.5.0-0`(`0.4.1-alpha.1` PTC 기본 모드 지원) · License: Apache-2.0

런타임 의존성: `fast-xml-parser`, `fflate`, `zod`.

## 확장 및 고급 사용

- **월간 아카이브 파이프라인**: `invoice_ingest` → `invoice_parse` → `invoice_dedup` → `invoice_review_queue` → `invoice_archive`를 연결해 `dsh-invoice-ledger` 또는 `dsh-ap-three-way`로 전달할 수 있습니다.
- **적자-청자 대조**: 마감 전 `invoice_redlink`로 1:1 매핑을 확정하여 중복 상계를 방지합니다.

## FAQ

**세무 당국에 온라인 진위 확인을 할 수 있나요?**
아니요. 완전 오프라인으로 동작합니다. 외부 확인 결과를 로컬에 남기려면 `invoice_record_receipt`(`tax_verified=false`)를 사용하세요.

**PDF 세금계산서는 왜 바로 수집되지 않나요?**
OCR 엔진 없이 구조화된 `.ofd`와 `.xml` 원본만 파싱합니다. 원본 OFD/XML 파일을 확보한 뒤 수집하세요.

**`invoice_verify`와 `invoice_receipt`는 계속 사용할 수 있나요?**
하위 호환을 위한 폐기 예정 별칭으로 남아 있으며, 신규 연동에는 `invoice_record_receipt` 등 정식 도구 이름을 사용하세요.

## 생태계 및 상호운용성

`dsh-einvoice`는 PerryLink DSH 재무 플러그인 제품군의 전자세금계산서 파싱·아카이브 기반 컴포넌트로 `dsh-ap-three-way`, `dsh-invoice-ledger`, `dsh-travel-recon`, `dsh-finclose-workbench`와 함께 동작합니다. 전체 목록은 [docs/family.md](docs/family.md)에서 확인할 수 있습니다.

## 개발 및 라이선스

```bash
pnpm install
pnpm run check
```

[Apache-2.0](LICENSE) 라이선스로 배포됩니다.
