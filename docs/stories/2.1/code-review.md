# Story 2.1 코드 리뷰

## 현재 상태와 구현 요약

**2026년 11월 12일(한국 시간) 구현·클라우드 로컬 검증을 완료했습니다.** PostgreSQL·Prisma 기반과 테스트·CI 구성을 작성하고 설치·migration·실제 저장/조회·정적 검사·build를 확인했습니다. 커밋·푸시·PR 생성을 완료하고 GitHub Actions에서 DB 준비·migration·통합 테스트·build를 포함한 quality 성공을 확인했습니다. 병합은 사용자 검토를 기다립니다.

쉬운 설명: “식비 12,000원”을 저장한 뒤 같은 값으로 읽는 경로를 실제 DB에서 확인했습니다. 별도 SQL 검사와 Prisma 통합 테스트를 구분해 기록합니다.

| 수용 기준 | 현재 상태 |
| --- | --- |
| 거래 ID·유형·양의 정수 금액·거래일·고정 category·선택 메모·생성 시각 | 모델·최초 SQL·Prisma 저장/조회 및 제약 조건 검사 완료 |
| 빈 DB에 migration 적용·Prisma 저장 및 조회 | 빈 개발·테스트 DB에 Prisma migrate deploy 성공; Client CRUD 포함 통합 테스트 9건 통과 |
| 개발·테스트 DB 분리·환경변수·값 없는 예제 | Compose 두 서비스와 `.env.example`, 초기 설정 명령·안내 작성; 두 컨테이너 healthy 확인 |
| CI에 DB 서비스·migration·통합 테스트 | workflow 작성·actionlint 통과; PR 원격 실행에서 서비스 초기화와 전체 quality 성공 확인 |

이전 Story 1.4 상태 갱신 문서는 보존했습니다. 커밋·푸시·PR 생성은 사용자 승인 후 수행했습니다. 병합·Story 2.2 착수는 하지 않았습니다.

## 용어

- 스키마: 테이블의 칸과 타입을 정의한 구조입니다.
- Prisma Client: 모델에 맞춰 생성되는 TypeScript DB 접근 도구입니다.
- Migration: DB 구조를 변경하는 SQL과 적용 이력입니다.
- CHECK: DB가 잘못된 값의 저장을 거부하는 조건입니다.
- 통합 테스트: 실제 DB까지 연결해 저장·조회 동작을 확인하는 검사입니다.

## 자체 리뷰 발견 사항

자체 검토이며 독립 리뷰는 아닙니다. 모델·SQL·DB 연결·테스트·실행 도구·CI 구성을 검토한 범위에서 확정한 결함은 없습니다. 아래는 남은 운영·검증 한계입니다.

| 심각도·성격 | 위치 | 문제 | 영향 | 조치 |
| --- | --- | --- | --- | --- |
| 운영 제약 | 테스트 DB 주소 검사 | loopback·정확한 DB 이름을 확인하지만 그 DB에 실제 자료가 있는지는 알 수 없습니다. | 잘못 준비한 DB의 자료를 완전히 보호하지는 못합니다. | 테스트 DB에는 가짜 데이터만 넣고 별도 저장 공간을 유지합니다. |
| 후속 확인 | Windows·브라우저 | 이번 Story에서 실행하지 않았습니다. | 원격 Linux CI 성공이 다른 OS와 화면 동작 전체를 보장하지는 않습니다. | 실제 PC 실행 및 화면 기능을 다루는 후속 작업에서 확인합니다. |

## 변경 파일과 목적

| 파일 | 목적·핵심 심볼 |
| --- | --- |
| `prisma/schema.prisma` | Transaction과 유형·카테고리 enum |
| `prisma/migrations/20261112000000_create_transactions/migration.sql` | 테이블 생성과 Transaction_amount_positive CHECK |
| `prisma.config.ts` | 스키마·migration 위치와 환경변수 기반 연결 설정 |
| `src/lib/db.ts` | createDatabaseClient, PostgreSQL adapter 연결 |
| `compose.yaml`, `.env.example` | 개발·테스트 DB 분리와 값 없는 변수 예제 |
| `scripts/setup-db-env.mjs` | 로컬 임의 인증값 생성, 기존 파일 덮어쓰기 방지 |
| `scripts/test-database.mjs`, `scripts/test-db.mjs` | 대상 검사 후 migration·DB 검사 실행 |
| `tests/integration/transactions.test.ts` | 저장·조회·금액 경계·날짜·잘못된 category 검사 작성 |
| `vitest.integration.config.mts` | DB 검사 분리·직렬 실행 |
| `src/lib/test-database.test.ts` | 잘못된 테스트 대상의 거부·오류 내 주소 비노출 검사 |
| `.github/workflows/ci.yml` | 임시 PostgreSQL service와 DB 검사 단계 |
| `package.json`, `package-lock.json`, `.gitignore`, `eslint.config.mjs` | 의존성·명령·생성 파일 관리 |
| `README.md`, `docs/database.md`, `docs/roadmap.md` | 절차·범위·상태 기록 |

## 주요 코드와 실제 흐름

`src/lib/db.ts:5–8` 원문입니다. 호출자가 접속 설정을 주면 Prisma Client를 반환합니다. 단독 작업을 끝낸 호출자가 disconnect해야 합니다. 아직 앱 API에서 호출하지 않습니다.

```ts
export function createDatabaseClient(connectionString: string) {
  const adapter = new PrismaPg({ connectionString });
  return new PrismaClient({ adapter });
}
```

`npm run test:db` → TEST_DATABASE_URL 검사 → 자식 프로세스의 DATABASE_URL을 테스트 주소로 설정 → migration 적용 → Vitest 통합 테스트입니다. migration 실패 시 테스트로 넘어가지 않습니다. 이 전체 경로가 성공했으며, 이미 적용한 migration이 있을 때도 재실행해 통합 테스트 9건 성공을 확인했습니다.

## 설계 결정

| 결정 | 이유·대안 |
| --- | --- |
| PostgreSQL INTEGER와 양수 CHECK | 원 단위 소수점 오차를 피하고 DB에서도 0·음수를 거부합니다. 최대 2,147,483,647원이며 더 큰 금액은 별도 검토가 필요합니다. |
| DATE와 TIMESTAMPTZ 분리 | 거래일은 달력 날짜, 생성 시각은 실제 시점입니다. Prisma Date 객체의 표현과 화면 날짜 변환을 혼동하지 않습니다. |
| 별도 테스트 컨테이너·tmpfs | 개발 데이터와 저장 공간을 분리합니다. 테스트 DB는 중지·재생성 때 사라질 수 있습니다. |
| 최초 SQL 직접 작성 | Prisma 모델 밖의 양수 CHECK도 포함합니다. 이후 migration에서 CHECK 보존을 확인해야 합니다. |
| 입력 API 보류 | DB 기반에 범위를 한정합니다. 서버 요청 검증은 Story 2.2 범위입니다. |

## 검사 결과

Linux 클라우드, 프로젝트 루트, Node 24.22.1·npm 11.9.0에서 확인했습니다. 모든 결과는 2026년 11월 12일 기준입니다.

| 작업 | 실제 결과·범위 |
| --- | --- |
| `npm ci` | 성공했습니다. 535 packages 설치와 postinstall의 Prisma Client 7.10.1 생성을 확인했습니다. |
| Docker Compose 실행 | 개발·테스트 서비스 모두 healthy입니다. PostgreSQL 17.11을 확인했습니다. |
| SQL 직접 적용·동작 확인 | 별도 빈 임시 DB에서 CREATE TYPE·TABLE 성공, 12,000원·거래일·메모·생성 시각 확인, 0·음수·잘못된 category 거부 확인. 임시 SQL 검사였으며 Prisma 검증으로 세지 않습니다. 임시 DB는 검사 후 제거했습니다. |
| `npm test` | 2개 파일·14건 통과, 실패 0·건너뜀 0입니다. 기존 6건과 테스트 대상 보호 8건입니다. |
| `npm run lint` | 통과했습니다. |
| actionlint | workflow 정적 검사 통과했습니다. |
| `prisma generate`·`prisma validate` | 통과했습니다. DB 접속 환경변수와 .env 로딩이 없는 조건의 Client 생성도 확인했습니다. |
| `npm run typecheck` | 통과했습니다. 라우트 타입 생성과 tsc 검사 성공입니다. |
| `npm run build` | 통과했습니다. 타입 검사와 기본 페이지 정적 생성을 완료했습니다. |
| `npm run db:migrate`·`npm run test:db` | 빈 개발·테스트 DB에 최초 migration 성공; DB 통합 1개 파일·9건 통과, 실패 0·건너뜀 0입니다. 재실행 시 migration 없음과 동일 9건 성공도 확인했습니다. |
| PR 원격 CI | quality와 PostgreSQL 초기화·설치·lint·타입 검사·단위 테스트·migration/DB 통합 테스트·build 단계 모두 success를 확인했습니다. 원격 로그에서도 단위 14건·DB 통합 9건 통과를 확인했습니다. |
| Windows·브라우저 | 미실행입니다. 화면 코드는 변경하지 않았습니다. |
| `npm audit --json` | moderate 7건, high·critical 0건입니다. minimatch와 TypeScript ESLint 개발 도구의 의존성 경로입니다. 취약점을 제거한 상태는 아닙니다. |
| `db:env` 재실행 | 기존 `.env`를 덮어쓰지 않고 종료 코드 1로 거부했습니다. |

## 놓치기 쉬운 부분과 후속 조치

- **참고·해결 완료:** 초기에는 공식 엔진 다운로드가 403으로 막혀 Client 생성·타입 검사·build가 실패했습니다. 사용자가 공식 도메인 허용을 적용한 뒤 현재 환경 반영을 확인하고 전체 검증에 성공했습니다. TLS·체크섬 검증은 유지했습니다.
- **참고:** PR에서 새 DB CI의 실제 성공을 확인했습니다. 이후 커밋은 각 커밋의 CI 결과를 확인하며 병합은 별도 사용자 검토를 기다립니다.
- **후속 검토:** 기존 개발 의존성 취약점과 ESLint 지원 종료는 별도 호환성 검토 대상입니다. 자동 수정은 하지 않았습니다.
- **참고:** 원격 CI의 실패 시 병합 차단은 workflow 외 저장소 정책입니다. 사용자 제공 화면에서는 플랜 제한으로 강제 적용되지 않는 상태였습니다.
- 테스트는 자신이 만든 ID의 행만 삭제합니다. 강제 종료 시 남은 가짜 데이터는 있을 수 있습니다.
- 실제 인증값은 무시되는 `.env`에만 두고 보고서·저장소에 포함하지 않습니다. 로그 공유 전 마스킹이 필요합니다.
