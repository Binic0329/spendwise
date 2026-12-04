# Story 2.1 — 달력 날짜와 발생 시각을 서로 다르게 저장하기

## 실행 흐름

11월 1일에 지출하고 다음 날 앱에 기록하면 거래일은 11월 1일이고, 생성 시각은 저장한 순간입니다. 조회 화면에서는 거래일을 기준으로 월을 결정하고, 기록 시점을 비교할 때는 생성 시각을 사용할 수 있습니다.

## 모델의 날짜와 금액 읽기

현재 코드 발췌 · [prisma/schema.prisma](../../../prisma/schema.prisma) · `Transaction` · 26~34행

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

- `date`의 `DateTime`은 Prisma에서 쓰는 타입이고, `@db.Date`는 PostgreSQL에 연·월·일만 저장하도록 지정합니다. 조회한 값을 UTC 자정으로 표현한 뒤 현지 시각으로 바꾸면 시간대에 따라 전날이 될 수 있습니다.
- `createdAt`의 `@db.Timestamptz(3)`는 실제 시점을 밀리초 정밀도로 저장합니다. 기본값 `now()`는 생성 시점에 적용됩니다.
- `amount Int`는 원 단위 정수 저장을 뜻합니다. SQL 마이그레이션의 `CHECK ("amount" > 0)`가 별도로 0과 음수를 막습니다.

## 테스트가 개발 DB를 쓰지 않도록 하는 설정

저장소 루트에서 `npm run test:db`를 실행하면 스크립트가 DB 주소를 먼저 검사한 뒤 마이그레이션과 통합 테스트를 실행합니다.

현재 코드 발췌 · [scripts/test-database.mjs](../../../scripts/test-database.mjs) · `requireTestDatabaseUrl` · 10~18행

```js
  if (
    !["postgres:", "postgresql:"].includes(url.protocol) ||
    !["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) ||
    url.pathname !== "/spendwise_test" ||
    url.search || url.hash
  ) {
    throw new Error(message);
  }
  return value;
```

PostgreSQL 주소인지, 루프백 호스트인지, DB 이름이 `spendwise_test`인지 확인합니다. 쿼리나 해시가 붙어도 거부합니다. 이 조건은 주소의 형식을 제한하므로, 허용된 DB에는 테스트 전용 데이터만 두어야 합니다.

## Story 2.1 당시 검증

- 당시 빈 개발 DB와 테스트 DB에 마이그레이션을 적용했습니다. DB 통합 테스트 9건에서 저장·조회, 월 경계 날짜와 금액 제약을 확인했습니다.
- 별도의 SQL 확인에서도 0과 음수가 거부됐습니다. 브라우저 화면 동작은 이 단계에서 검증하지 않았습니다.

## 복기 질문

<details>
<summary>1. 거래를 다음 날 기록하면 date와 createdAt 중 어떤 값이 달라지나요?</summary>

기록한 순간인 `createdAt`이 달라집니다. 사용자가 입력한 거래일 `date`는 그 지출이 있었던 날입니다.

</details>

<details>
<summary>2. amount를 Int로 선언하면 0원이 자동으로 거부될까요?</summary>

정수 타입은 0을 표현할 수 있습니다. 0원 거부는 SQL의 `CHECK ("amount" > 0)`가 담당합니다.

</details>

<details>
<summary>3. 테스트 주소가 루프백이면 DB 이름 확인도 필요할까요?</summary>

같은 컴퓨터에 개발 DB와 테스트 DB가 함께 있을 수 있습니다. 루프백과 지정된 테스트 DB 이름을 함께 확인합니다.

</details>

## 참고 자료

- [거래 테이블 마이그레이션](../../../prisma/migrations/20261112000000_create_transactions/migration.sql) · [DB 테스트 실행 스크립트](../../../scripts/test-db.mjs)
- [당시 상세 학습 기록](../../stories/2.1/learning-report.md)
