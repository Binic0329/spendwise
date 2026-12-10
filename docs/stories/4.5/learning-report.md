# Story 4.5 학습 보고서

## 월을 바꾸면 무엇을 볼 수 있나요?

2월 수입이 70,000원이고 1월 수입이 990,000원이면 월별 요약 아래에 ‘수입 920,000원 감소’가 표시됩니다. 지출도 따로 계산하므로 수입과 반대 방향으로 움직일 수 있습니다.

**용어** — 월 경계는 조회에 포함할 첫날과 마지막 날입니다. 증감액은 선택한 달의 합계에서 전월 합계를 뺀 값입니다. `bigint`는 자바스크립트에서 큰 정수를 정확하게 다루는 타입입니다.

## 핵심 코드 읽기

월을 선택하면 → 두 달의 거래를 같은 스냅샷에서 읽습니다 → 비교 결과 또는 안내를 표시합니다. 스냅샷은 조회가 보는 특정 시점의 데이터입니다. 월별 화면은 조회 범위를 `loadMonthlyComparison`에 전달하고 현재 거래, 합계, 비교 문구를 받습니다.

### 1. 달력에서 직전 달 찾기

`src/lib/transactions/monthly-comparison.ts:21-23` · 원문 발췌

```ts
  const previous = new Date(range.start);
  previous.setUTCMonth(previous.getUTCMonth() - 1);
  const previousRange = getMonthRange(previous.toISOString().slice(0, 7));
```

첫날을 복사해 현재 월의 날짜를 보존합니다. 표준 Date 메서드인 `setUTCMonth`에 1월의 월 번호 0에서 1을 뺀 값을 주면 전년도 12월로 넘어갑니다. `slice(0, 7)`로 연도와 월을 추출해 기존 월 경계 함수에 넘깁니다. 고정 일수를 빼면 달의 길이에 따라 잘못된 달을 선택할 수 있습니다.

### 2. 두 달을 같은 시점에서 읽기

`src/lib/transactions/monthly-comparison.ts:28-31` · 원문 발췌

```ts
    prior = await db.$transaction(async tx => {
      transactions = await listMonthlyTransactions(tx, range);
      if (previousRange) return listMonthlyTransactions(tx, previousRange);
    }, { isolationLevel: "RepeatableRead" });
```

콜백의 `tx`는 같은 트랜잭션에서 쿼리를 실행합니다. `RepeatableRead`를 지정해 PostgreSQL의 두 조회가 같은 스냅샷을 사용하게 합니다. 기본 격리 수준으로 실행한 통합 검사에서는 1월에 읽은 10,000원 거래가, 다른 연결에서 12월로 이동한 뒤 전월 조회에도 포함됐습니다. 수정 후에는 진행 중인 조회에서 전월 거래 없음이 표시됐고 다음 조회에서는 수입 10,000원 감소가 표시됐습니다.

첫 조회의 결과를 콜백 밖 변수에 저장하므로 전월 조회가 실패해도 그 거래로 현재 합계를 계산할 수 있습니다. 단위 검사에서 전월 조회 예외는 재조회 안내, 빈 배열은 거래 없음 안내를 반환했습니다.

### 3. 금액과 방향 읽기

`src/lib/transactions/monthly-comparison.ts:6-10` · 원문 발췌

```ts
function describeChange(delta: bigint) {
  if (delta > 0) return `${won.format(delta)}원 증가`;
  if (delta < 0) return `${won.format(-delta)}원 감소`;
  return "0원 변동 없음";
}
```

호출자가 수입끼리, 지출끼리 뺀 값을 전달합니다. 음수에서 단항 연산자 `-`로 부호를 바꿔 금액의 크기를 읽기 쉽게 표시합니다. 두 조건을 통과한 0은 별도 문구로 표시합니다. 예를 들어 전년도 12월과 1월의 수입이 모두 990,000원이면 차이는 0원입니다.

## 실무 고려사항과 대안

기존 거래 조회와 정수 집계를 재사용하므로 두 달의 집계 규칙이 일치합니다. 전월의 행도 읽기 때문에 거래량이 커지면 조회 시간과 메모리를 측정할 필요가 있습니다. DB에서 합계를 직접 계산하는 방법은 이번에 적용하지 않았습니다. 도입할 때는 빈 달을 판별할 행 수도 함께 확인해야 합니다.

## 이해도 확인

1. 1월의 전월은 어떻게 찾나요? UTC 기준 첫날의 월을 하나 줄이면 전년도 12월로 이동합니다.
2. 전월 지출이 없고 수입 거래만 있으면 어떻게 되나요? 비교할 거래가 있으므로 지출 합계 0원과 현재 지출을 비교합니다.
3. 전월 조회가 실패하면 현재 합계도 숨겨야 하나요? 현재 합계는 앞선 조회에서 구했습니다. 화면은 이 합계를 유지하고 비교 위치에 재조회 안내를 표시합니다.
