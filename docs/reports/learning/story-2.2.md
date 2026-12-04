# Story 2.2 — 형식이 맞아도 존재하지 않는 거래일 걸러내기

## 실행 흐름

`POST /api/transactions`에 JSON을 보내면 서버가 본문 형식과 크기를 확인하고, 거래 필드를 검증한 뒤 저장합니다. 성공 응답은 201입니다. 필드가 잘못되면 400과 오류가 난 필드를 반환합니다. 서버가 저장에 실패하면 500과 일반 안내를 반환합니다.

## 날짜 검증 코드 읽기

현재 코드 발췌 · [src/lib/transactions/validation.ts](../../../src/lib/transactions/validation.ts) · `validateTransaction`의 날짜 검증 · 28~33행

```ts
  let date: Date | undefined;
  if (typeof body.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(body.date) && !body.date.startsWith("0000")) {
    const candidate = new Date(`${body.date}T00:00:00.000Z`);
    if (Number.isFinite(candidate.getTime()) && candidate.toISOString().slice(0, 10) === body.date) date = candidate;
  }
  if (!date) fields.date = "거래일은 실제 존재하는 YYYY-MM-DD 날짜여야 합니다.";
```

1. `typeof`와 정규표현식으로 날짜 문자열과 형태를 확인합니다.
2. 문자열에 UTC 자정을 붙여 `Date`로 만듭니다. `getTime()`이 유한한 숫자인지 먼저 확인합니다.
3. ISO 문자열의 앞 10글자를 원래 입력과 비교합니다. 예를 들어 `2026-02-29`가 3월 1일로 보정되면 원래 문자열과 달라서 거부됩니다.

## 검증에서 저장으로 넘어가는 지점

현재 코드 발췌 · [src/lib/transactions/handler.ts](../../../src/lib/transactions/handler.ts) · `createTransactionHandler`의 입력 검증과 저장 호출 · 41~44행

```ts
    const result = validateTransaction(value);
    if (!result.ok) return error(400, "VALIDATION_ERROR", "입력 내용을 확인해 주세요.", result.fields);
    try {
      const saved = await save(result.data);
```

`result.ok`가 거짓이면 잘못된 필드와 함께 응답하고 함수 실행을 끝냅니다. 참이면 검증을 거친 값만 `save`에 전달합니다. 메모도 이 검증 과정에서 앞뒤 공백을 잘라낸 다음 `Array.from(memo).length`로 Unicode 코드 포인트를 셉니다. 예를 들어 😀 하나는 코드 포인트 하나입니다.

## Story 2.2 당시 검증

- 당시 단위 테스트 53건과 DB 통합 테스트 19건이 통과했습니다.
- 프로덕션 모드 서버에 직접 요청해 유효한 거래는 201과 저장 행을, 잘못된 금액은 400과 행이 추가되지 않음을 확인했습니다. 브라우저 화면은 이 검증에 포함되지 않았습니다.

## 복기 질문

<details>
<summary>1. YYYY-MM-DD 형식을 검사하고 나서도 왜 원래 문자열과 대조할까요?</summary>

형식이 맞아도 실제 달력에 없는 날짜가 있습니다. 파싱 후 문자열이 바뀌었다면 원래 날짜를 그대로 저장할 수 없습니다.

</details>

<details>
<summary>2. 유효하지 않은 거래일을 보내면 save까지 실행되나요?</summary>

검증에서 400을 반환하고 함수가 끝나므로 `save`가 호출되지 않습니다.

</details>

<details>
<summary>3. 😀가 501개인 메모는 길이 검사를 통과할까요?</summary>

앞뒤 공백을 잘라낸 뒤에도 코드 포인트가 501개이므로 500개 제한을 넘습니다.

</details>

## 참고 자료

- [API 요청·응답 계약](../../api/transactions.md) · [단위 테스트](../../../src/lib/transactions/validation.test.ts)
- [당시 상세 학습 기록](../../stories/2.2/learning-report.md)
