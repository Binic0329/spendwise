# Spendwise 로드맵

개인 재무 데이터의 기록·조회·분석을 통해 autonomous AI development와 체계적인 기술 학습을 실험합니다.

이 문서는 제시된 기술 스택과 프로젝트 설명을 바탕으로 작성한 **검토용 제안**입니다. 기존 저장소에는 상세 합의 로드맵이 없습니다. 아래 제품 범위는 승인 전 가정이며, Story 목록은 구현 승인을 의미하지 않습니다.

## 범위와 진행 원칙

- 예정 스택: Next.js + TypeScript, PostgreSQL + Prisma, Tailwind CSS, Vitest + Playwright, GitHub Actions, Vercel.
- 초기 범위 가정: 로컬 단일 사용자, 수동 거래 입력, KRW 단일 통화, 수입·지출 및 기본 분석. 인증, 은행 연동, 다중 통화, AI 추천은 범위 밖입니다.
- 금액은 양의 정수 원 단위로 저장하고 수입/지출 유형으로 구분합니다. 거래일은 달력 날짜로 취급하며 저장·조회 시 날짜 경계를 일관되게 처리합니다. 구체적인 모델은 해당 Story 승인 시 확정합니다.
- 5 Epics, 14 Stories를 순서대로 검토합니다. 각 Story는 별도 승인·구현·검증·리뷰 단위입니다. 승인된 Story의 필수 범위만 수행하고, 다음 Story는 명시적 승인을 기다립니다.
- **첫 구현 작업: Story 1.1. 현재 상태: 구현·로컬 검증 및 main 병합 완료.** 결과는 [코드 리뷰](stories/1.1/code-review.md)와 [학습 보고서](stories/1.1/learning-report.md)를 참조합니다.
- Story 1.2는 구현·검증 및 main 병합 완료입니다. Story 1.3은 구현·검증 및 main 병합 완료입니다. Story 1.4는 구현·로컬 검증·PR 및 병합 후 main CI 성공 확인과 main 병합까지 완료했습니다. 사용자 제공 GitHub 화면에서는 main 보호 규칙이 저장됐으나 현재 비공개 저장소 플랜 제한으로 강제 적용되지 않습니다. Story 2.1은 구현·검증·main 병합 완료입니다. Story 2.2는 구현·로컬/원격 검증과 main 병합을 완료했으며 최종 보고서는 후속 PR로 반영합니다. Story 2.3 이후는 승인 대기 상태입니다. 선행 Story는 기술적 의존성일 뿐 자동 착수 조건이 아닙니다.

## Epic 1 — 개발 기반과 검증 도구 (4 Stories)

### Story 1.1 — Next.js 프로젝트 기반 구성
- 목표: TypeScript와 Tailwind CSS를 사용하는 최소 Next.js 앱의 로컬 개발 기반을 만듭니다.
- Acceptance criteria:
  - App Router 기반 최소 페이지가 개발 서버에서 응답하고 Tailwind 스타일이 반영됩니다.
  - 패키지 관리자·Node.js 버전·lockfile과 설치/실행 절차를 문서화합니다.
  - production build, TypeScript 검사, lint가 통과합니다. 거래 기능·DB 연결은 포함하지 않습니다.
- 학습 목표: App Router, TypeScript 설정, Tailwind 처리 과정, 개발 서버와 production build의 차이.
- 선행: 없음. **사용자 승인으로 구현 및 main 병합 완료.**

### Story 1.2 — Vitest 단위 테스트 기반
- 상태: 구현·검증 및 main 병합 완료. [코드 리뷰](stories/1.2/code-review.md)와 [학습 보고서](stories/1.2/learning-report.md)를 참조합니다.
- 목표: UI나 DB 없이 재현 가능한 단위 테스트 실행 경로를 만듭니다.
- Acceptance criteria:
  - Vitest 설정과 비대화형 실행 명령을 제공합니다.
  - 실제 페이지가 사용하는 프로젝트 표시 정보 등 작은 순수 로직을 분리하고 정상·경계 사례를 검증합니다.
  - 실제 테스트 실행 수와 결과를 기록합니다. 거래 계산 기능은 추가하지 않습니다.
- 학습 목표: 테스트 격리, 순수 함수, 테스트 탐색과 assertion.
- 선행: 1.1.

### Story 1.3 — Playwright 화면 smoke test
- 상태: 구현·검증 및 main 병합 완료. 시스템 Chromium에서 검사했으며 전용 브라우저 다운로드는 환경 정책으로 차단됐습니다. [코드 리뷰](stories/1.3/code-review.md)와 [학습 보고서](stories/1.3/learning-report.md)를 참조합니다.
- 목표: 브라우저에서 기본 페이지가 정상 표시되는지 자동 검증합니다.
- Acceptance criteria:
  - Chromium에서 기본 페이지의 제목과 주요 콘텐츠를 확인하는 Playwright 테스트가 통과합니다.
  - 테스트 서버 시작·종료와 브라우저 설치 절차를 문서화합니다.
  - 실패 시 확인할 trace 또는 screenshot 수집 방법을 제공합니다.
- 학습 목표: E2E 테스트, locator, webServer 수명주기, 단위 테스트와의 역할 분담.
- 선행: 1.1. 권장 순서: 1.2 이후.

### Story 1.4 — GitHub Actions 최소 CI 구성
- 상태: 구현·로컬 검증·PR 및 병합 후 main CI 성공 확인·main 병합 완료. 사용자 제공 화면 기준 보호 규칙은 저장됐으나 플랜 제한으로 강제 적용되지 않습니다. [코드 리뷰](stories/1.4/code-review.md)와 [학습 보고서](stories/1.4/learning-report.md)를 참조합니다.
- 목표: PR마다 기본 품질 검사를 자동 실행하는 workflow를 구성합니다.
- Acceptance criteria:
  - `main` 대상 PR과 `main` push에서 `npm ci` → lint → TypeScript 검사 → 단위 테스트 → build를 순서대로 실행합니다. `main` push 실행은 병합 후 상태 배지와 기본 브랜치 검증을 위한 것입니다.
  - `.nvmrc`, `package.json`의 Node·npm 버전 조건과 lockfile을 사용합니다. 실패를 무시하거나 후속 단계를 강제로 성공시키지 않습니다.
  - workflow 문법과 동일 검사 명령을 로컬에서 검증하고, 원격 실행을 확인하지 못하면 미검증으로 표시합니다.
  - README에 CI 상태 배지, 동일 로컬 명령, 실패 로그 확인과 필수 검사 설정 절차를 기록합니다.
  - 필수 검사 정책의 조회 결과·적용 여부를 기록합니다. 미적용을 병합 차단 완료로 표현하지 않으며 저장소 설정 변경은 별도 승인 대상으로 둡니다.
  - Playwright·DB 서비스·배포·패키지 캐시 최적화는 제외합니다. DB 통합 테스트가 생기는 Story 2.1~2.2에서 필요한 CI 서비스도 함께 추가하며 5.1까지 미루지 않습니다.
- 학습 목표: workflow·job·step, 이벤트 필터, 종료 코드와 실패 전파, 자동 검사와 병합 보호의 차이.
- 선행: 1.3.

## Epic 2 — 데이터 모델과 거래 생성 (3 Stories)

### Story 2.1 — PostgreSQL·Prisma 모델 구성
- 상태: 사용자 승인으로 구현·클라우드 로컬 검증을 완료했습니다. 빈 개발·테스트 DB에 Prisma migration을 적용하고 단위 14건·DB 통합 9건, lint·타입 검사·build를 통과했습니다. 커밋·푸시·PR 생성 및 원격 CI 성공 확인 후 main 병합까지 완료했습니다. [코드 리뷰](stories/2.1/code-review.md)와 [학습 보고서](stories/2.1/learning-report.md)를 참조합니다.
- 목표: 로컬 DB와 최소 거래 모델을 연결합니다.
- Acceptance criteria:
  - 거래 식별자, 수입/지출 유형, 양의 정수 금액, 거래일, 고정 category, 선택 메모 및 생성 시각을 모델링합니다.
  - migration을 빈 로컬 DB에 적용하고 Prisma로 저장·조회한 결과를 검증합니다.
  - 클라우드·로컬에서 테스트할 PostgreSQL의 실행·초기화 방식과 테스트 DB 분리, 환경변수 주입 절차를 정하고 값 없는 예제를 제공합니다. 접속 문자열·비밀값은 커밋하지 않습니다.
  - DB 통합 테스트를 도입하는 시점에 CI의 PostgreSQL service·migration·테스트 단계를 함께 구성합니다.
- 학습 목표: 관계형 스키마, Prisma Client, migration, 환경 변수와 연결 관리.
- 선행: 1.4.

### Story 2.2 — 거래 생성 서버 경로와 검증
- 상태: 구현·로컬/원격 검증 및 main 병합 완료입니다. 최종 보고서는 후속 PR로 반영합니다. 단위 53건·DB 통합 19건과 production HTTP 확인을 통과했습니다. [API 계약과 검증](api/transactions.md)을 참조합니다. 최종 [코드 리뷰](stories/2.2/code-review.md)와 [학습 보고서](stories/2.2/learning-report.md)에 검증 근거를 기록했습니다.
- 목표: UI와 독립적으로 거래 한 건을 안전하게 저장합니다.
- Acceptance criteria:
  - 생성 Route Handler에 금액·유형·거래일·category·메모 검증을 적용합니다.
  - 유효 요청의 저장 결과와 잘못된 요청의 오류 응답을 테스트합니다. 잘못된 요청은 데이터를 만들지 않습니다.
  - DB 오류 응답이 내부 연결 정보나 비밀값을 노출하지 않습니다. 테스트는 별도 로컬 테스트 DB를 사용합니다.
- 학습 목표: HTTP 계약, 서버 입력 검증, 신뢰 경계, DB 통합 테스트.
- 선행: 2.1.

### Story 2.3 — 거래 입력 화면
- 목표: 사용자가 브라우저에서 거래를 입력하고 결과를 확인합니다.
- Acceptance criteria:
  - label을 갖춘 입력 폼으로 금액·유형·거래일·category·메모를 제출합니다.
  - 제출 중 상태와 성공·실패 메시지를 표시하고 중복 제출을 제한합니다.
  - Playwright로 정상 저장 및 잘못된 입력의 피드백을 검증합니다. 서버 검증은 유지합니다.
- 학습 목표: form 상태, 접근성, 클라이언트/서버 검증, 비동기 UI.
- 선행: 2.2, 1.3.

## Epic 3 — 거래 조회와 관리 (3 Stories)

### Story 3.1 — 월별 거래 목록
- 목표: 선택한 달의 거래를 안정적인 순서로 조회합니다.
- Acceptance criteria:
  - 월을 선택하면 해당 월의 거래만 거래일 내림차순으로 표시하고 동률 정렬 기준을 고정합니다.
  - 금액·유형·category를 표시하고 빈 결과와 조회 실패를 처리합니다.
  - 월 시작·종료 경계와 월 변경 동작을 검증합니다. 날짜만 있는 거래일이 시간대 변환으로 달라지지 않도록 입력일과 조회·표시일 일치 사례도 검사합니다. 검색·페이지네이션은 포함하지 않습니다.
- 학습 목표: 날짜 범위 쿼리, 정렬, 서버 데이터 조회와 표시 형식.
- 선행: 2.3.

### Story 3.2 — 거래 수정
- 목표: 기존 거래의 입력 필드를 수정합니다.
- Acceptance criteria:
  - 기존 값을 보여 주고 변경한 필드에 생성 시와 일관된 검증을 적용합니다.
  - 성공 시 목록에 결과를 반영하고 실패 시 오류를 표시합니다.
  - 정상 수정, 유효하지 않은 입력, 존재하지 않는 ID를 검증합니다.
- 학습 목표: update 계약, 검증 재사용, 데이터 갱신과 화면 일관성.
- 선행: 3.1.

### Story 3.3 — 거래 삭제
- 목표: 확인 후 거래 한 건을 삭제합니다.
- Acceptance criteria:
  - 삭제 전 사용자의 확인을 받고 취소 시 데이터를 유지합니다.
  - 성공 시 목록을 갱신하며 실패 시 오류를 표시합니다.
  - 삭제·취소·존재하지 않는 ID의 결과를 테스트합니다. 일괄 삭제는 포함하지 않습니다.
- 학습 목표: 파괴적 동작 UX, 삭제 API, 오류 경로와 E2E 검증.
- 선행: 3.1.

## Epic 4 — 개인 재무 분석 (2 Stories)

### Story 4.1 — 월별 수입·지출·순액 요약
- 목표: 선택한 달의 재무 합계를 제공합니다.
- Acceptance criteria:
  - 월별 수입 합계, 지출 합계, 수입에서 지출을 뺀 순액을 표시합니다.
  - 거래가 없는 달은 0으로 표시하며 음수 순액도 올바르게 표현합니다.
  - 고정 fixture로 계산, 월 경계, 거래 변경 후 요약 갱신을 검증합니다.
- 학습 목표: aggregation, 계산과 표시 분리, 파생 데이터 일관성.
- 선행: 3.2, 3.3.

### Story 4.2 — category별 지출 분석
- 목표: 월별 지출 분포를 비교할 수 있게 합니다.
- Acceptance criteria:
  - category별 지출 금액과 비율을 표로 표시하고 수입은 집계에서 제외합니다.
  - 합계 0인 경우와 비율 반올림 정책을 처리·문서화합니다.
  - fixture 기반 집계 테스트와 브라우저 표시 검증이 통과합니다. 차트 라이브러리·예측 분석은 포함하지 않습니다.
- 학습 목표: group by, 비율 계산, 반올림 오차, 접근 가능한 데이터 표현.
- 선행: 4.1.

## Epic 5 — CI와 배포 준비 (2 Stories)

### Story 5.1 — CI 검증 파이프라인 확장·정비
- 목표: Story 1.4와 이후 기능에서 확장한 CI를 전체 품질 검사 파이프라인으로 정비합니다.
- Acceptance criteria:
  - 월별 거래 목록 구현 후 앞당겨 CI에 연결한 실제 DB 저장·조회 Playwright 검사를 포함해 전체 실행 흐름을 점검합니다.
  - Story 2.1~2.2에서 이미 추가한 격리 PostgreSQL service·migration·DB 통합 테스트를 점검합니다. DB 자동 검사의 최초 도입을 이 Story까지 미루지 않습니다.
  - 실패 진단용 artifact 보존과 필요한 의존성 캐시·병렬화 정책을 검토하고 이유를 문서화합니다.
  - 동일 명령을 로컬에서 검증하고, 원격 실행·저장소 보호 정책의 확인 여부를 구분합니다. 설정·Secrets 변경이나 승인되지 않은 외부 실행은 수행하지 않습니다.
- 학습 목표: CI 확장, service container, 실패 artifact, 실행 비용과 최적화의 균형.
- 선행: 4.2. 기본 CI는 1.4부터 사용합니다.

### Story 5.2 — Vercel 배포 준비와 운영 절차
- 목표: 실제 배포 없이 Vercel 운영에 필요한 절차와 설정 요구사항을 정리합니다.
- Acceptance criteria:
  - build 설정, 환경 변수 이름, PostgreSQL 연결·migration 절차, preview/production 분리 정책을 문서화합니다.
  - 로컬 production build와 서버의 대표 요청을 검증합니다.
  - 배포 전 확인, 배포 후 smoke test, rollback 절차를 작성합니다. 실행하지 않은 절차는 명확히 표시합니다.
  - Vercel 프로젝트 생성, 클라우드 DB 생성, 환경 변수 등록, 배포 등 외부 변경은 실행하지 않습니다. 각각 별도 승인을 요구합니다.
- 학습 목표: serverless DB 연결, 빌드/런타임 환경 차이, migration 운영, rollback 한계.
- 선행: 5.1.

## Story 완료 보고 규칙

각 Story 완료 시 다음 두 파일을 생성합니다. `<story-id>`는 `1.1` 같은 식별자입니다.

- `docs/stories/<story-id>/code-review.md`: [코드 리뷰 템플릿](templates/code-review.md)을 따릅니다.
- `docs/stories/<story-id>/learning-report.md`: [학습 보고서 템플릿](templates/learning-report.md)을 따릅니다.

두 보고서는 한글로 간결하되 기술 학습에 필요한 근거를 포함합니다. 실제 구현 파일과 관련 코드를 참조하고, 실행한 검사·확인된 결과를 가정·미검증 동작과 구분합니다. 코드와 결과에 맞게 작성하며 예정 작업을 구현 완료로 기록하지 않습니다. 보고서 제출 후 다음 Story 승인을 기다립니다.
