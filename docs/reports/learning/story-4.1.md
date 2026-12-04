# Story 4.1 — 목록과 합계가 같은 거래를 기준으로 계산되도록 만들기

## 실행 흐름

월별 거래 화면의 Next.js 서버는 선택한 달의 목록을 한 번 읽고, 같은 배열에서 수입·지출·순액을 계산합니다. 예를 들어 수입 70,000원과 지출 80,000원이 있으면 순액은 -10,000원입니다. 정상적으로 조회한 빈 달은 모두 0원으로 표시하고, DB 조회에 실패하면 오류를 보여 줍니다.

## 서버에서 정수 합계 계산

현재 코드 발췌 · [src/lib/transactions/monthly-summary.ts](../../../src/lib/transactions/monthly-summary.ts) · `summarizeMonthlyTransactions` · 3~11행

```ts
export function summarizeMonthlyTransactions(transactions: readonly { type: TransactionType; amount: number }[]) {
  let income = BigInt(0);
  let expense = BigInt(0);
  for (const { type, amount } of transactions) {
    if (type === "INCOME") income += BigInt(amount);
    else expense += BigInt(amount);
  }
  return { income, expense, net: income - expense };
}
```

- `readonly` 배열은 이 함수가 입력 배열을 바꿀 필요가 없음을 드러냅니다. `for...of`는 거래를 하나씩 돌면서 각 행의 `type`과 `amount`를 꺼냅니다.
- `BigInt(amount)`로 바꾼 다음 더하면 다수 거래의 합이 JavaScript `Number`의 안전한 정수 범위를 넘더라도 정수 정밀도를 유지할 수 있습니다.
- `net`은 수입에서 지출을 뺀 값이라 음수도 그대로 반환합니다. 쉼표와 원 단위 표시는 화면에서 붙입니다.

## 빈 달과 조회 실패 구분

현재 코드 발췌 · [src/app/transactions/page.tsx](../../../src/app/transactions/page.tsx) · `TransactionsPage`의 조회와 요약 계산 · 23~32행

```tsx
  let transactions: Awaited<ReturnType<typeof listMonthlyTransactions>> | undefined;
  if (range) {
    try {
      transactions = await listMonthlyTransactions(getDatabaseClient(), range);
    } catch {
      // Keep connection and query details out of the response.
    }
  }

  const summary = transactions && summarizeMonthlyTransactions(transactions);
```

조회를 성공하면 빈 달도 배열 `[]`을 받습니다. 빈 배열은 조건식에서 참으로 취급되므로 합산 함수를 실행해 0원 요약을 표시합니다. 조회 실패 시에는 `transactions`가 `undefined`로 남아 합산하지 않고 화면에 오류를 표시합니다.

## Story 4.1 당시 검증

- 구현 당시 실제 DB 브라우저 테스트에서 빈 달과 월 경계를 확인했습니다. 순액 -10,000원에서 지출 5,000원을 추가하면 -15,000원이 됐고, 그 거래를 수입 20,000원으로 바꾸면 10,000원, 삭제하면 다시 -10,000원이 됐습니다.
- DB를 연결하지 않은 브라우저 테스트에서 월별 요약이 표시되지 않고 조회 오류가 보이는 것을 확인했습니다.

## 복기 질문

<details>
<summary>1. 거래가 없는 달과 DB 조회 실패는 어떤 값으로 구분하나요?</summary>

조회에 성공한 빈 달은 `[]`이라 요약이 0원입니다. 실패는 `undefined`로 남아 요약을 계산하지 않습니다.

</details>

<details>
<summary>2. 지출로 등록한 거래를 수입으로 수정하면 합계는 어떻게 다시 계산되나요?</summary>

다시 읽은 월별 배열에서 이전 지출은 빠지고 수정한 금액이 수입으로 더해집니다. 화면의 순액은 새 수입 합에서 새 지출 합을 뺀 값입니다.

</details>

<details>
<summary>3. 목록에 페이지네이션을 추가한 뒤에도 한 페이지에 보이는 행만 더하면 될까요?</summary>

그러면 페이지 합계가 됩니다. 월 전체 요약을 표시하려면 집계 대상도 월 전체 거래여야 합니다.

</details>

## 참고 자료

- [월별 합계 단위 테스트](../../../src/lib/transactions/monthly-summary.test.ts) · [실제 DB 합계 테스트](../../../tests/e2e-db/monthly-summary.spec.ts)
- [조회 실패 브라우저 테스트](../../../tests/e2e/monthly-transactions.spec.ts)
