# Story 3.3 — 확인 요청과 실제 삭제를 분리하는 이유

## 실행 흐름

월별 목록에서 삭제 링크를 열면 거래일과 금액 등을 보며 대상을 확인할 수 있습니다. 취소하면 같은 월로 돌아갑니다. 삭제 버튼으로 제출하면 서버가 ID에 해당하는 행을 영구 삭제하고 목록을 갱신합니다.

## 삭제 요청이 만들어지는 지점

현재 코드 발췌 · [src/app/transactions/[id]/delete/delete-form.tsx](../../../src/app/transactions/%5Bid%5D/delete/delete-form.tsx) · `DeleteTransactionForm`의 확인 버튼 · 19~26행

```tsx
        <button
          type="submit"
          name="confirm"
          value="delete"
          disabled={pending}
          className="rounded-lg bg-red-700 px-5 py-2.5 font-semibold text-white hover:bg-red-800 disabled:opacity-60"
        >
          {pending ? "삭제 중…" : "거래 삭제"}
```

삭제 버튼에 `name="confirm"`과 `value="delete"`가 있어 버튼으로 제출할 때 이 값이 폼에 들어갑니다. `disabled={pending}`은 서버 처리 중 같은 버튼을 다시 누르는 것을 막습니다. 취소 링크는 목록으로 이동하는 조회 요청입니다.

## 서버가 처리하는 성공과 실패

현재 코드 발췌 · [src/app/transactions/[id]/delete/actions.ts](../../../src/app/transactions/%5Bid%5D/delete/actions.ts) · `deleteTransaction`의 확인·삭제 부분 · 18~25행

```ts
  if (form.get("confirm") !== "delete") return { message: "삭제를 확인해 주세요." };
  if (!isTransactionId(id)) return { message: "삭제할 거래를 찾을 수 없습니다." };

  try {
    await getDatabaseClient().transaction.delete({ where: { id }, select: { id: true } });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      return { message: "삭제할 거래를 찾을 수 없습니다." };
```

서버는 먼저 확인 값과 ID 형식을 점검합니다. 통과하면 `where: { id }`로 해당 거래를 찾아 삭제합니다. DB가 `P2025`를 주면 이미 사라진 거래로 안내합니다. 성공한 경우에만 목록 경로를 재검증하고, 전달받은 월이 정상 형식이면 그 달로 돌아갑니다. 영구 삭제돼 앱에서 다시 복구할 수 없습니다.

## Story 3.3 당시 검증

- 실제 PostgreSQL 브라우저 테스트에서 확인 화면을 여는 것과 취소는 행을 지우지 않았습니다.
- 확인을 제출했을 때는 DB와 목록에서 해당 행이 사라졌습니다.
- 없는 거래의 확인 화면과, 확인 화면을 열어 둔 사이 거래가 삭제된 경우의 안내를 확인했습니다.

## 복기 질문

<details>
<summary>1. 삭제 링크를 열 때 바로 삭제하면 어떤 문제가 생길까요?</summary>

새로고침이나 주소 미리보기 같은 조회가 영구 삭제를 일으킬 수 있습니다. 조회와 확인 제출을 분리하면 그런 동작으로는 행이 사라지지 않습니다.

</details>

<details>
<summary>2. 확인 값을 빼고 제출하면 어떻게 되나요?</summary>

`form.get("confirm")`이 `"delete"`와 일치하지 않아 확인 메시지를 반환하고 DB까지 가지 않습니다.

</details>

<details>
<summary>3. 다른 요청에서 먼저 삭제했다면 화면은 어떻게 안내하나요?</summary>

DB의 `P2025`를 대상 없음으로 처리해 삭제할 거래를 찾을 수 없다고 안내합니다.

</details>

## 참고 자료

- [삭제 확인 화면](../../../src/app/transactions/%5Bid%5D/delete/page.tsx) · [실제 DB 삭제 테스트](../../../tests/e2e-db/delete-transaction.spec.ts)
