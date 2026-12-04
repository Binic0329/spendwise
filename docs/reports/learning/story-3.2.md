# Story 3.2 — 거래 수정 화면에서 저장까지 이어지는 흐름

## 실행 흐름

월별 목록의 수정 링크를 열면 기존 거래 값이 폼에 들어갑니다. 사용자가 금액이나 날짜를 바꾸고 제출하면 Next.js Server Action이 서버에서 값을 검증하고 해당 ID의 거래를 갱신합니다. 4월 30일 거래를 5월 1일로 고쳐 저장하면 5월 목록으로 돌아갑니다.

## 폼과 수정할 거래 연결

현재 코드 발췌 · [src/app/transactions/[id]/edit/edit-form.tsx](../../../src/app/transactions/%5Bid%5D/edit/edit-form.tsx) · `EditTransactionForm` · 7~9행

```tsx
export function EditTransactionForm({ id, initialValues }: { id: string; initialValues: TransactionFormValues }) {
  const [values, setValues] = useState(initialValues);
  const [feedback, action, pending] = useActionState(saveTransactionEdit.bind(null, id), null);
```

`useState(initialValues)`는 조회한 값을 폼 상태의 시작값으로 씁니다. `bind(null, id)`로 어떤 거래를 수정할지 액션에 연결합니다. `useActionState`에서 받는 `feedback`은 서버의 오류, `action`은 폼 제출 함수, `pending`은 처리 중 여부입니다.

## 검증, DB 갱신, 목록 이동

현재 코드 발췌 · [src/app/transactions/[id]/edit/actions.ts](../../../src/app/transactions/%5Bid%5D/edit/actions.ts) · `saveTransactionEdit`의 검증·갱신 부분 · 22~36행

```ts
  const result = validateTransaction({
    amount: parseTransactionAmount(form.get("amount")),
    type: form.get("type"),
    date: form.get("date"),
    category: form.get("category"),
    memo: form.get("memo"),
  });
  if (!result.ok) return { message: "입력 내용을 확인해 주세요.", fields: result.fields };

  try {
    await getDatabaseClient().transaction.update({
      where: { id },
      data: result.data,
      select: { id: true },
    });
```

`form.get(...)`으로 읽은 값을 생성 때와 같은 검증 함수에 넘깁니다. 금액이 0이면 `result.ok`가 거짓이 되고 DB 갱신 전에 오류를 반환합니다. 성공 경로에서는 `where: { id }`로 대상을 제한합니다. 화면을 연 뒤 거래가 삭제됐으면 Prisma의 `P2025`를 대상 없음으로 처리합니다.

현재 코드 발췌 · [src/app/transactions/[id]/edit/actions.ts](../../../src/app/transactions/%5Bid%5D/edit/actions.ts) · `saveTransactionEdit` 성공 후 이동 · 44~45행

```ts
  revalidatePath("/transactions");
  redirect(`/transactions?month=${result.data.date.toISOString().slice(0, 7)}`);
```

저장을 마치면 `revalidatePath`로 목록 경로를 재검증하도록 요청합니다. 이어서 저장한 날짜의 ISO 문자열에서 연·월만 꺼내 그 달로 이동합니다.

## Story 3.2 당시 검증

- 실제 PostgreSQL 브라우저 테스트에서 금액 0을 제출해도 기존 행이 유지됐습니다.
- 4월 30일 거래를 5월 1일로 수정하자 5월로 이동했고, 그 거래는 4월 목록에서 빠졌습니다.
- 수정 화면을 연 다음 거래를 삭제하고 제출했을 때는 대상이 없다는 안내를 확인했습니다.

## 복기 질문

<details>
<summary>1. 폼을 열면서 ID를 확인했는데 저장 시점에도 왜 대상 없음 처리가 필요한가요?</summary>

폼을 연 뒤 다른 요청이 거래를 삭제할 수 있습니다. 최종 결과는 DB 갱신 시점의 응답으로 판단합니다.

</details>

<details>
<summary>2. 날짜를 다른 달로 바꿨다면 어느 달로 돌아가나요?</summary>

저장한 거래일의 연·월을 기준으로 이동합니다.

</details>

<details>
<summary>3. 금액 검증에 실패하면 입력값과 기존 DB 행은 어떻게 되나요?</summary>

폼은 오류와 함께 입력을 유지합니다. 서버는 DB 갱신 전에 반환하므로 기존 행도 유지됩니다.

</details>

## 참고 자료

- [거래 수정 화면](../../../src/app/transactions/%5Bid%5D/edit/page.tsx) · [실제 DB 수정 테스트](../../../tests/e2e-db/edit-transaction.spec.ts)
