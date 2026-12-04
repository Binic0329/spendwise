# Story 3.1 — 월 경계와 같은 날짜의 거래 정렬

## 실행 흐름

월 입력칸에서 2037년 2월을 선택하면 주소에 `?month=2037-02`가 남습니다. Next.js 서버는 그 값을 읽어 DB에 해당 월의 거래를 요청합니다. 조회 월을 보내지 않은 경우 기본 월은 한국 시간으로 계산합니다. 예시는 현재 조회 코드를 기준으로 합니다.

## 조회 범위 만들기

현재 코드 발췌 · [src/lib/transactions/monthly.ts](../../../src/lib/transactions/monthly.ts) · `getMonthRange` · 3~11행

```ts
export function getMonthRange(month: string) {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month) || month.startsWith("0000")) return null;

  const start = new Date(`${month}-01T00:00:00.000Z`);
  const end = new Date(start);
  // PostgreSQL DATE stores a calendar day, so the last day can be inclusive.
  end.setUTCMonth(end.getUTCMonth() + 1, 0);
  return { start, end };
}
```

`YYYY-MM`이 아니거나 연도가 0000이면 `null`을 돌려줍니다. 유효한 값은 해당 월 1일의 UTC 자정으로 바꿉니다. 종료일은 시작일의 복사본에서 다음 달의 0일을 지정해 구합니다. JavaScript에서 월의 0일은 전달의 마지막 날이므로 2037년 2월의 종료일은 28일입니다.

## 조회와 정렬

현재 코드 발췌 · [src/lib/transactions/monthly.ts](../../../src/lib/transactions/monthly.ts) · `listMonthlyTransactions` 쿼리 · 28~33행

```ts
  const rows = await db.transaction.findMany({
    where: { date: { gte: range.start, lte: range.end } },
    orderBy: [{ date: "desc" }, { createdAt: "desc" }, { id: "desc" }],
    select: { id: true, date: true, amount: true, type: true, category: true },
  });
  return rows.map(row => ({ ...row, date: row.date.toISOString().slice(0, 10) }));
```

- `gte`와 `lte`는 이상과 이하입니다. DB 거래일이 `DATE`라 2월 1일과 28일이 포함되고 1월 31일과 3월 1일은 제외됩니다.
- `orderBy`는 왼쪽부터 거래일, 생성 시각, 고유 ID를 내림차순으로 적용합니다. 거래일과 생성 시각이 같은 행도 고유 ID로 순서가 정해집니다.
- `map`으로 조회한 행을 화면에 쓸 형태로 바꾸고, 날짜는 ISO 문자열의 연·월·일만 남깁니다. 화면에는 DB의 달력 날짜를 그대로 전달합니다.

서버 화면은 형식 오류, 성공했지만 비어 있는 목록, DB 조회 실패를 따로 처리합니다. 뒤로 가면 주소의 월이 돌아오고, 그 값으로 입력칸과 목록을 다시 맞춥니다.

## Story 3.1 당시 검증

- 당시 DB 통합 테스트에서 월 경계에 걸친 거래와 동률 정렬을 확인했습니다.
- 브라우저에서 뒤로 가기 후 주소와 월 입력칸이 어긋나는 문제를 발견해 수정했습니다. 회귀 테스트는 그 두 값이 일치하는지 확인합니다.
- 실제 DB 브라우저 테스트에서 저장한 거래가 입력 날짜 그대로 해당 월에만 표시되는 것을 확인했습니다.

## 복기 질문

<details>
<summary>1. 다음 달의 0일은 왜 조회 종료일로 쓸 수 있나요?</summary>

`Date`가 다음 달의 0일을 전달의 마지막 날로 해석합니다. 거래일이 날짜 단위라 그 날을 포함해 비교할 수 있습니다.

</details>

<details>
<summary>2. 거래일과 생성 시각이 같은 두 행은 어떻게 정렬되나요?</summary>

마지막 정렬 기준인 고유 ID를 비교합니다.

</details>

<details>
<summary>3. DB에서 거래를 못 읽은 달을 빈 달처럼 표시하면 무엇이 문제인가요?</summary>

빈 달은 조회에 성공해 0건을 얻은 경우입니다. 조회 실패를 같은 화면으로 보여 주면 데이터가 없다고 오해할 수 있습니다.

</details>

## 참고 자료

- [월 전환·오류 브라우저 테스트](../../../tests/e2e/monthly-transactions.spec.ts) · [실제 DB 저장·조회 테스트](../../../tests/e2e-db/save-and-list.spec.ts)
