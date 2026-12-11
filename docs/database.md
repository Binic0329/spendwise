# PostgreSQL·Prisma 개발 안내

## 무엇을 준비하나요?

거래 데이터를 담을 개발 DB와 자동 검증에 사용할 테스트 DB를 따로 실행합니다. 기본 화면은 DB 없이 볼 수 있으며, 로그인 이후 거래 생성 API와 입력 화면을 사용할 수 있습니다. [API 계약](api/transactions.md)

- PostgreSQL 17, Prisma 7.10.1, Node·npm은 프로젝트 버전 조건을 사용합니다.
- Docker Engine와 Compose가 필요합니다. Windows에서는 Linux 컨테이너를 실행하는 Docker Desktop을 사용할 수 있습니다. Docker를 쓰지 않는다면 PostgreSQL 17을 직접 설치하고 같은 DB·계정을 별도로 준비합니다. 직접 설치 경로는 이번 클라우드 검증 대상이 아닙니다.
- 관리형 클라우드에서는 Docker 실행 가능 여부와 이미지 다운로드 정책을 확인합니다. Prisma 엔진 다운로드에는 공식 `binaries.prisma.sh` 접근이 필요합니다. 차단 시 환경 허용 목록을 변경해야 하며 인증서·체크섬 검사를 끄지 않습니다.

## 처음 실행하기

프로젝트 루트에서 실행합니다. Windows CMD에서도 아래 npm·Docker 명령을 사용할 수 있습니다. PowerShell 스크립트 정책에 막히면 `npm.cmd`를 사용합니다.

```bash
npm ci
npm run db:env
docker compose up -d --wait
npm run db:migrate
npm run test:db
```

- `npm ci`는 잠금 파일로 설치한 뒤 `prisma generate`로 TypeScript Client를 생성합니다. 설치·생성에 실패하면 후속 명령을 멈춥니다.
- `db:env`는 개발 전용 임의 비밀번호와 접속 설정을 `.env`에 만들며 값을 출력하지 않습니다. 기존 `.env`는 덮어쓰지 않습니다. 파일 권한은 POSIX 기준으로 제한하며 Windows에서는 폴더·파일 접근 권한도 확인합니다.
- 이미 환경변수를 관리하고 있다면 `.env.example`의 이름을 참고해 직접 설정합니다. 실제 값은 채팅·문서·Git에 넣지 않습니다. 비밀번호에 URL 예약 문자가 있다면 접속 문자열에서 URL 인코딩해야 합니다.
- Compose는 개발 DB를 loopback 5432 포트, 테스트 DB를 loopback 5433 포트에 연결합니다. 이미 사용 중인 포트라면 해당 서비스와 URL 포트를 함께 조정합니다. 외부 인터페이스에는 공개하지 않습니다.
- 개발 DB 이름은 `spendwise`, 테스트 DB 이름은 `spendwise_test`입니다. 테스트 명령은 TEST_DATABASE_URL만 사용하고 DATABASE_URL을 개발 DB 대신 덮어쓴 자식 프로세스에서 migration·테스트를 실행합니다.
- 브라우저 DB 테스트(`npm run test:e2e:db`)는 실행마다 새 임시 데이터베이스를 생성하고 마이그레이션합니다. 테스트 계정에 `CREATE DATABASE` 권한이 필요합니다. 실행이 끝나면 이번에 생성한 DB만 삭제하며, 기존 `spendwise_test` 데이터는 유지됩니다.
- 셸에 이미 설정된 환경변수는 `.env`보다 우선합니다. 연결이 예상과 다르면 값을 공유하지 말고 대상 DB·포트만 로컬에서 확인합니다.

## 데이터와 연결 설정

| 이름 | 용도 |
| --- | --- |
| `POSTGRES_PASSWORD` | 로컬 Compose의 두 PostgreSQL 서버에 사용할 개발 전용 비밀번호입니다. |
| `DATABASE_URL` | 개발 DB migration과 거래 생성 API 연결에 사용합니다. |
| `TEST_DATABASE_URL` | 테스트 DB 전용 주소입니다. 테스트 도구는 loopback·정확한 DB 이름·URL 옵션 부재를 검사합니다. |

테스트 도구가 주소를 제한해도 같은 서버에서 DB를 잘못 만들어 둔 경우까지 보호하지는 못합니다. `spendwise_test`에는 실제 자료를 넣지 않습니다. 운영·외부 DB 주소를 사용하지 않습니다. 로컬 환경에서는 개발·테스트 컨테이너가 별도 저장 공간을 사용합니다.

## 파일럿 계정 준비

로컬 PostgreSQL을 시작하고 `npm run db:migrate`를 실행한 뒤 다음 설정을 준비합니다. 계정 준비 명령은 `DATABASE_URL`이 가리키는 DB에 쓰므로, 실행 전에 대상이 개발 또는 승인된 파일럿 DB인지 확인합니다.

| 환경 변수 | 용도 |
| --- | --- |
| `BETTER_AUTH_URL` | 브라우저에서 여는 앱 주소입니다. 로컬 기본 주소는 `http://localhost:3000`입니다. |
| `BETTER_AUTH_SECRET` | 세션 쿠키 서명에 쓰는 서버 비밀값입니다. 32자 이상의 임의 문자열을 암호학적 난수로 생성합니다. |
| `SPENDWISE_PILOT_PASSWORD_1`~`SPENDWISE_PILOT_PASSWORD_4` | 계정을 만들 때만 필요한 서로 다른 비밀번호입니다. 각 값은 12~128자로 설정합니다. |
| `SPENDWISE_PILOT_OPERATOR_PASSWORD` | 사전 검증 계정 `pilot-operator`를 만들 때 사용합니다. 테스터 비밀번호와 다른 12~128자 값으로 설정합니다. |

`npm run db:pilot`로 `tester-01`~`tester-04`와 `pilot-operator`를 만듭니다. 다섯 계정에는 생성 시점의 한국 날짜를 기준으로 같은 샘플 거래가 각각 들어갑니다. 운영자는 일반 테스터와 같은 권한으로 자신의 테스트 가계부만 사용합니다. 이미 존재하는 계정의 비밀번호와 거래는 보존합니다. 파일럿 로그인 세션은 발급 후 7일에 만료되고 로그아웃하면 삭제됩니다. 비밀번호와 비밀값은 공유 로그나 Git에 기록하지 않습니다.

기존 거래는 마이그레이션 이후에도 보존됩니다. 소유자가 지정되지 않은 거래는 파일럿 계정의 조회, 수정, 삭제 대상에서 제외됩니다.

## 테이블과 금액·날짜 정책

`prisma/schema.prisma`가 거래 구조를 정의하고 `prisma/migrations/`가 DB 생성 SQL과 적용 이력을 담습니다. migration SQL은 이번 최초 모델에 맞춰 작성했습니다. `db:migrate`는 이미 존재하는 migration만 적용하며 새 migration을 만들거나 데이터를 초기화하지 않습니다.

- 식별자는 Prisma가 UUID를 생성합니다. SQL로 직접 삽입할 때는 ID도 지정해야 합니다.
- 유형은 INCOME·EXPENSE, 카테고리는 FOOD·TRANSPORT·HOUSING·SHOPPING·HEALTH·LEISURE·SALARY·OTHER의 고정 목록입니다. 유형별 카테고리 조합 제한은 아직 없습니다.
- 금액은 양의 정수 원 단위이며 PostgreSQL INTEGER 범위인 1~2,147,483,647원입니다. 0·음수는 SQL CHECK 제약으로도 거절합니다. 합계 처리와 더 큰 금액 지원은 해당 기능에서 검토합니다.
- 거래일은 PostgreSQL DATE입니다. Prisma에서는 UTC 자정의 Date로 전달·조회하고, 달력 날짜를 로컬 시간대로 변환하지 않습니다. API 날짜 문자열 검증·변환은 Story 2.2에서 구현했습니다. 브라우저 입력·표시는 후속 범위입니다.
- 생성 시각은 시간대를 포함한 시각이며 DB 기본값을 사용합니다. 거래일과 의미가 다릅니다. 메모는 생략할 수 있습니다.
- 서버 입력 검증·HTTP 오류 응답은 Story 2.2에서 구현했습니다. DB 제약만으로 친절한 사용자 오류 응답까지 제공하지는 않습니다.

## 반복 실행·중지·초기화

```bash
npm run db:generate
npm run db:migrate
npm run test:db
docker compose stop
docker compose up -d --wait
```

스키마를 변경하면 Client를 다시 생성합니다. 모델 변경에는 새 migration도 필요하며 기존 적용 이력을 수정하지 않습니다. SQL CHECK는 Prisma 모델 문법에 표현되지 않으므로 이후 migration에서 유지 여부를 검토합니다.

개발 DB는 이름 있는 volume에 보존됩니다. 테스트 DB는 메모리 기반 tmpfs이므로 컨테이너 중지·재생성 시 사라질 수 있습니다. 다음 `test:db`가 migration을 다시 적용합니다. 테스트는 전체 테이블을 비우지 않고 자신이 만든 행의 ID만 삭제합니다. 강제 종료되면 일부 테스트 데이터가 남을 수 있습니다.

`docker compose down`은 컨테이너를 제거하되 개발 volume을 남깁니다. **`docker compose down --volumes`는 개발 데이터도 삭제합니다.** 초기화를 명확히 의도할 때만 사용하며 에이전트가 기존 데이터에 임의 실행하지 않습니다. `.env`의 비밀번호만 바꾸면 이미 초기화된 개발 volume의 계정 비밀번호는 바뀌지 않습니다.

## CI와 검증 범위

CI는 PostgreSQL 17 service를 준비하고, `npm run test:db`가 migration 적용 후 Vitest DB 통합 테스트를 실행합니다. CI 인증값은 실행별 임시 값이며 외부·운영 DB와 연결하지 않습니다. DB 검사가 실패하면 build로 진행하지 않습니다.

`npm test`는 DB 없는 단위 테스트입니다. `test:db`는 실제 PostgreSQL을 사용하며, 날짜 경계를 확인하기 위해 테스트 자식 프로세스를 America/Los_Angeles 시간대로 실행합니다. PR의 원격 CI에서 DB 준비·migration·통합 테스트·build 성공을 확인했습니다. Windows는 미검증입니다. 검증 상태는 [Story 2.1 코드 리뷰](stories/2.1/code-review.md)에 기록합니다.
