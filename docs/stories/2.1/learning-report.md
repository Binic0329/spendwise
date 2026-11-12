# Story 2.1 학습 보고서

## 이번에는 무엇을 만드나요?

“11월 1일에 점심으로 12,000원을 썼다”는 기록을 DB에 저장하고 다시 읽을 기반을 만듭니다. 2026년 11월 12일(한국 시간) 모델·SQL·DB 실행 구성과 검사 코드를 완성하고 실제 Prisma 저장·조회까지 확인했습니다. 단위 테스트 14건과 DB 통합 테스트 9건, lint·타입 검사·build를 통과했습니다. 화면·API는 아직 추가하지 않았습니다.

## 먼저 알아둘 용어

| 용어 | 뜻 |
| --- | --- |
| PostgreSQL | 데이터를 테이블에 저장하는 DB 서버입니다. |
| 스키마 | 어떤 항목을 어떤 타입으로 저장할지 정한 구조입니다. |
| Prisma Client | 스키마에 맞춰 만들어지는 코드용 DB 접근 도구입니다. |
| Migration | DB 구조 변경을 재현하는 SQL과 적용 이력입니다. |
| enum | 미리 정한 값 중 하나만 허용하는 타입입니다. |
| CHECK | DB에 저장할 값이 조건을 만족하는지 확인하는 제약입니다. |
| 환경변수 | 코드 밖에서 접속정보 같은 설정을 전달하는 방식입니다. |

## 1. 거래를 담을 칸을 정합니다

본 설명: 식별자·유형·금액·날짜·카테고리·메모·생성 시각을 모델에 정의합니다.

해설: 거래 기록의 양식에 해당합니다. “거래한 날”과 “입력한 시각”을 다른 칸으로 두므로 어제 쓴 돈을 오늘 입력해도 구분할 수 있습니다.

출처: `prisma/schema.prisma:26–34`, 원문입니다.

```prisma
model Transaction {
  id        String          @id @default(uuid()) @db.Uuid
  type      TransactionType
  amount    Int
  date      DateTime        @db.Date
  category  Category
  memo      String?
  createdAt DateTime        @default(now()) @db.Timestamptz(3)
}
```

- `@id`는 식별자, `@default(uuid())`는 Prisma가 값을 생략한 입력에 ID를 생성하도록 하는 설정입니다. SQL 직접 입력의 DB 기본값과는 다릅니다.
- `Int`는 정수 저장 타입입니다. 이 줄만으로 양수까지 보장하지 않으므로 migration에 CHECK를 넣었습니다.
- `DateTime @db.Date`는 Prisma에서는 Date로 다루되 DB에는 날짜만 저장합니다. 시간이 없는 날짜를 화면에서 임의의 로컬 시간대로 바꾸면 전날로 보일 수 있습니다.
- `String?`의 물음표는 메모 생략을 허용합니다. TypeScript의 선택적 체이닝 문법과는 다른 Prisma 문법입니다.
- `@default(now())`는 DB의 생성 시각 기본값으로 이어집니다. 거래 날짜를 자동으로 오늘로 바꾸는 설정은 아닙니다.

금액의 저장 범위는 1~2,147,483,647원입니다. 소수점 금액·더 큰 단일 거래 지원은 현재 범위가 아닙니다.

## 2. 모델을 실제 테이블로 만듭니다

본 설명: 최초 migration SQL이 enum과 테이블을 만들고 양수 조건도 지정합니다.

해설: 양식을 코드에 적은 것과 실제 저장 공간을 만드는 것은 별개입니다. migration을 기록해 두면 다른 빈 DB에서도 같은 구조를 만들 수 있습니다.

`prisma/migrations/20261112000000_create_transactions/migration.sql:14`의 핵심 조건은 `CHECK ("amount" > 0)`입니다. 이 조건이 없으면 DB의 INTEGER 타입은 음수와 0도 저장할 수 있습니다. 조건식의 `>`는 SQL 비교 연산자입니다. 이후 migration을 만들 때 이 수동 조건이 유지되는지 확인해야 합니다.

별도 임시 DB의 SQL 직접 검사 외에, 빈 개발·테스트 DB에 Prisma migrate deploy를 실행해 최초 migration 적용을 확인했습니다. 같은 명령 재실행에서 추가 migration 없이 통합 검사가 성공한 것도 확인했습니다.

## 3. 코드와 DB를 연결합니다

본 설명: 접속 문자열을 받은 함수가 PostgreSQL adapter를 만들고 Prisma Client를 반환합니다.

해설: DB가 저장 공간이라면 Client는 코드가 그 공간에 읽기·쓰기를 요청하는 창구입니다. 접속 비밀번호는 이 함수에 고정해서 적지 않습니다.

출처: `src/lib/db.ts:5–8`, 원문입니다.

```ts
export function createDatabaseClient(connectionString: string) {
  const adapter = new PrismaPg({ connectionString });
  return new PrismaClient({ adapter });
}
```

- `connectionString: string`은 TypeScript의 매개변수 타입입니다. 문자열 타입을 표현하며 실제 주소의 안전성을 검증하는 코드는 아닙니다.
- `new`는 adapter와 Client 객체를 생성합니다. `{ connectionString }`은 `{ connectionString: connectionString }`을 줄인 객체 속성 표기입니다.
- `return`은 만든 Client를 호출자에게 전달합니다. 호출자는 작업 후 `$disconnect()`로 연결 자원을 정리해야 합니다.
- 앱 API 연결은 아직 추가하지 않았습니다. 현재는 통합 테스트가 이 함수를 호출하도록 작성했습니다. 실제 DB 통합 테스트 9건에서 Client 생성과 저장·조회·연결 종료 경로를 확인했습니다.

## 4. 개발 자료와 테스트 자료를 나눕니다

본 설명: 테스트 주소가 loopback의 `spendwise_test`인지 확인한 뒤, 테스트 자식 프로세스에만 해당 주소를 사용하게 합니다.

해설: 자동 검사 중 생기는 가짜 거래가 개발 데이터와 섞이지 않게 별도 공간을 준비합니다. 잘못된 주소를 주면 테이블 생성 전에 멈추게 합니다.

출처: `scripts/test-db.mjs:13–18`, 원문입니다.

```js
const env = { ...process.env, DATABASE_URL: databaseUrl, TEST_DATABASE_URL: databaseUrl, TZ: "America/Los_Angeles" };
for (const args of [
  ["node_modules/prisma/build/index.js", "migrate", "deploy"],
  ["node_modules/vitest/vitest.mjs", "run", "--config", "vitest.integration.config.mts"],
]) {
  const result = spawnSync(process.execPath, args, { env, stdio: "inherit" });
```

- `...process.env`는 부모의 환경변수 속성을 복사합니다. 뒤에 적은 DATABASE_URL은 자식 프로세스에서 테스트 주소로 덮어씁니다. `.env` 파일 자체를 바꾸지는 않습니다.
- `for...of`는 두 명령을 순서대로 실행합니다. `spawnSync`는 Node 표준 API이며 명령이 끝날 때까지 기다립니다. 뒤의 종료 상태 검사에서 실패하면 중단합니다.
- 인자를 문자열 배열로 전달해 shell 명령 연결을 피합니다. `process.execPath`는 현재 Node 실행 파일입니다.
- `TZ`는 테스트 시 음의 UTC 오프셋에서도 날짜가 유지되는지 확인하기 위한 설정입니다. 거래일에 시간대를 저장한다는 뜻은 아닙니다.

주소 검사 단위 테스트 8건은 통과했습니다. 보호 조건은 실제 DB에 중요한 자료가 없는지까지 확인하지 못하므로 테스트 DB에는 가짜 자료만 넣습니다.

## 성공과 실패를 따라가기

**현재 직접 확인한 SQL 경로:** 별도 빈 DB에 테이블 생성 → 12,000원·11월 1일·점심 메모 저장 → 같은 값과 생성 시각 확인 → 0·음수·정의하지 않은 카테고리는 DB가 거부했습니다. 임시 DB는 검사 후 제거했습니다.

**직접 확인한 Prisma 경로:** `transaction.create()`로 지출 12,000원·거래일 11월 1일·점심 메모 저장 → 반환 ID로 `findUniqueOrThrow()` 조회 → 같은 금액·날짜·메모를 비교해 통과했습니다. 수입·메모 생략·ID와 생성 시각 기본값·금액 경계·월 경계 날짜·잘못된 값의 거부까지 총 9건 성공했습니다.

출처: `tests/integration/transactions.test.ts:30–35`, 원문 발췌입니다.

```ts
const created = await db.transaction.create({
  data: { ...sample, memo: "점심", id: trackedId() },
});
const found = await db.transaction.findUniqueOrThrow({ where: { id: created.id } });
expect(found).toMatchObject({ ...sample, memo: "점심", id: created.id });
expect(found.date.toISOString()).toBe("2026-11-01T00:00:00.000Z");
```

`await`는 Prisma가 반환한 Promise(나중에 완료되는 작업의 결과)의 완료를 기다립니다. `where`와 `data`는 Prisma API의 옵션이며 JavaScript 예약어가 아닙니다. 저장을 기다리지 않으면 조회 전에 저장이 끝났다는 보장이 없습니다. `toMatchObject`와 `toBe`는 Vitest 비교 API입니다. 실제 결과가 다르면 검사가 실패하도록 작성했습니다.

**직접 확인한 실패와 복구:** 처음에는 공식 엔진 다운로드가 네트워크 정책의 403으로 거부돼 Client가 없었고 타입 검사·build도 실패했습니다. 공식 도메인 허용이 현재 환경에 적용된 뒤 설치·생성·DB 검사·타입 검사·build가 모두 성공했습니다. 체크섬·TLS 검증이나 테스트 기준을 약화하지 않았습니다.

**잘못된 데이터의 실제 실패:** 금액 0·-1과 정의하지 않은 카테고리를 DB가 거부하고 해당 ID의 행이 없는 것을 검사했습니다. 이 실패는 의도한 데이터 보호 동작이며, 테스트 자체는 통과했습니다.

## 지금 할 일과 나중에 할 일

- 현재: 필수 로컬 검증은 완료했습니다. 사용자 PC에서 DB를 실행할 때는 `docs/database.md`의 초기 준비 절차를 따릅니다.
- 원격 확인: PR 생성 후 GitHub Actions에서도 DB 서비스 초기화·migration·단위/통합 검사·build를 포함한 quality 성공을 확인했습니다. 병합은 사용자 검토를 기다립니다.
- 후속 유지보수: 기존 개발 도구 취약점은 별도 호환성 검토 대상입니다. 이번 audit의 moderate 7건을 해결한 상태로 해석하지 않습니다.
- 다음 Story: API 입력 검증·화면·합계·인증·실제 배포는 아직 구현하지 않았습니다.

## 이해도 확인

1. 질문: `amount Int`이면 음수가 자동으로 거부되나요?
   - 해설: 아닙니다. Int는 정수 타입입니다. 이번 SQL CHECK가 양수를 강제합니다.
2. 질문: 거래일에 DATE를 쓰면 날짜 표시 오류가 모두 없어지나요?
   - 해설: 아닙니다. DB 저장 타입 외에도 입력·출력에서 불필요한 시간대 변환을 피해야 합니다. 이번에는 UTC 자정의 Date로 입력하고 음의 UTC 오프셋 환경에서도 조회 날짜가 유지되는지 확인했습니다. 실제 브라우저 입력·표시는 후속 검증 대상입니다.
3. 질문: SQL 직접 검사가 통과하면 Prisma 통합 테스트도 통과한 건가요?
   - 해설: 아닙니다. Client 생성·adapter 연결·migration 이력과 실제 Prisma 저장·조회를 별도로 확인해야 합니다.
