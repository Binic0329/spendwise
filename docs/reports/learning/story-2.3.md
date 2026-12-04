# Story 2.3 — 저장 요청의 진행 상태와 폼의 기본 동작

## 실행 흐름

금액·날짜·유형·카테고리·메모를 입력하고 제출하면 화면에서 형식을 확인한 뒤 생성 API로 보냅니다. 요청 중에는 버튼이 잠깁니다. 저장 성공 시 금액과 메모만 지우고 날짜·유형·카테고리는 남깁니다. 잘못된 입력이나 저장 실패가 있으면 입력을 유지합니다.

## 브라우저가 제출을 처리할 준비가 됐는지 확인

현재 코드 발췌 · [src/app/transaction-form.tsx](../../../src/app/transaction-form.tsx) · `TransactionForm`의 준비 상태 · 17~23행

```tsx
export function TransactionForm() {
  const hydrated = useSyncExternalStore(subscribeToHydration, () => true, () => false);
  const [values, setValues] = useState(initialValues);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [pending, setPending] = useState(false);
  const submitting = useRef(false);
  const disabled = !hydrated || pending;
```

`hydrated`는 서버가 보낸 HTML을 브라우저의 React가 이어받아 이벤트를 처리할 수 있는지 나타냅니다. `!hydrated || pending`이면 입력과 저장 버튼을 비활성화합니다. JavaScript가 꺼지면 React의 제출 처리도 실행되지 않으므로 버튼이 계속 잠깁니다. 폼에는 기본 동작으로 `method="post"`도 지정합니다.

## 성공했을 때만 값을 비우는 코드

현재 코드 발췌 · [src/app/transaction-form.tsx](../../../src/app/transaction-form.tsx) · `handleSubmit`의 성공 분기 · 60~64행

```tsx
      if (response.status === 201) {
        setValues(current => ({ ...current, amount: "", memo: "" }));
        setFeedback({ kind: "success", message: "거래를 저장했습니다." });
        return;
      }
```

- API가 201을 반환하면 `...current`로 상태를 복사한 후 `amount`와 `memo`만 빈 문자열로 덮어씁니다.
- 입력 검증이 실패하면 요청하기 전에 오류를 표시합니다. 서버 오류나 연결 실패는 오류 상태만 설정하므로 입력값은 남습니다. `finally`에서 제출 중 표시를 해제해 다시 시도할 수 있습니다.
- 검증은 서버와 같은 코드를 사용합니다. 예를 들어 501 코드 포인트의 메모는 입력 오류로 표시합니다.

## Story 2.3 당시 검증

- 당시 시스템 Chromium 검사에는 성공 후 일부 값 초기화, 서버 오류 후 입력 유지, JavaScript를 끈 상태에서 제출 차단이 포함됐습니다. 폼 테스트에서는 API 응답을 대체해 UI 분기를 확인했습니다.
- 별도 브라우저 실행에서 실제 API의 201 응답과 PostgreSQL 저장도 확인했습니다. 응답을 잃은 뒤 같은 요청을 나중에 다시 보내는 경우의 중복 저장은 이 검증의 범위 밖입니다.

## 복기 질문

<details>
<summary>1. 201을 받으면 왜 이전 상태를 복사하나요?</summary>

날짜·유형·카테고리를 유지하면서 금액과 메모만 비우기 위해서입니다.

</details>

<details>
<summary>2. JavaScript가 꺼져 있어도 폼을 잠그는 이유는 무엇인가요?</summary>

React의 제출 처리가 실행되지 않으므로 브라우저 기본 제출로 거래 정보가 URL에 남는 문제를 막아야 합니다.

</details>

<details>
<summary>3. 응답을 받지 못했다면 DB에도 저장되지 않았다고 볼 수 있을까요?</summary>

서버가 저장한 뒤 응답만 유실될 수 있습니다. 제출 중 잠금은 요청이 진행되는 동안의 중복 제출을 줄입니다.

</details>

## 참고 자료

- [거래 입력 폼](../../../src/app/transaction-form.tsx) · [폼 브라우저 테스트](../../../tests/e2e/transactions.spec.ts)
- [서버와 공유하는 입력 검증](../../../src/lib/transactions/validation.ts)
