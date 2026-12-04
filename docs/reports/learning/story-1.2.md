# Story 1.2 — 함수 테스트와 화면 테스트의 경계

## 실행 흐름

홈이 패키지 이름을 화면에 보여 주기 전에 이름 변환 함수가 입력을 정리합니다. `"  spendwise  "`를 받으면 `"Spendwise"`를 돌려주고, 공백만 들어오면 기본 이름을 돌려줍니다.

저장소 루트의 `npm test`는 `vitest run`을 실행합니다. 테스트를 한 번 실행한 뒤 종료하므로 터미널이나 자동 검사에서 결과를 바로 확인할 수 있습니다.

## 이름 변환 함수 읽기

현재 코드 발췌 · [src/lib/project-info.ts](../../../src/lib/project-info.ts) · `getProjectDisplayName` · 2~6행

```ts
export function getProjectDisplayName(packageName: string): string {
  const name = packageName.trim();

  return name ? name.charAt(0).toUpperCase() + name.slice(1) : "Spendwise";
}
```

1. `trim()`으로 앞뒤 공백을 제거합니다. 중간 공백은 그대로 둡니다.
2. `name ? 값 : 기본값`에서 빈 문자열은 기본값 쪽으로 갑니다.
3. 값이 있으면 첫 글자는 `charAt(0).toUpperCase()`로 바꾸고, `slice(1)`로 가져온 나머지를 붙입니다. 그래서 `"my-app"`은 `"My-app"`이 됩니다.

테스트는 이름을 함수에 직접 전달해 반환 문자열을 비교합니다. 입력에만 의존하는 함수라 브라우저를 열거나 DB를 준비할 필요가 없습니다.

## Story 1.2 당시 검증

- 당시 Vitest에서 이름 변환 테스트 6건을 실행했습니다. 일반 이름, 앞뒤 공백, 빈 입력처럼 경계가 되는 값을 확인했습니다.
- 테스트 파일을 실행 대상에서 제외하자 명령이 실패했습니다. 실행할 테스트가 없음을 통과로 처리하지 않는 것을 확인했습니다.
- 별도 HTTP 요청으로 프로덕션 서버의 HTML을 확인했습니다. 브라우저 렌더링은 이후 Story 1.3에서 검사했습니다.

## 복기 질문

<details>
<summary>1. 공백만 넘겼을 때 왜 기본 이름이 반환되나요?</summary>

`trim()`을 지나면 빈 문자열이 되고, 삼항 연산자가 기본값 `"Spendwise"`를 선택합니다.

</details>

<details>
<summary>2. npm test가 테스트를 실행하고도 계속 대기하지 않는 이유는 무엇인가요?</summary>

`package.json`의 테스트 명령이 `vitest run`이라 한 번 실행한 뒤 종료합니다.

</details>

<details>
<summary>3. 이 테스트가 통과하면 브라우저에서 제목이 보이는지도 알 수 있나요?</summary>

확인한 것은 함수의 반환값입니다. 페이지가 그 함수를 사용하고 결과가 화면에 보이는지는 브라우저에서 별도로 확인합니다.

</details>

## 참고 자료

- [Vitest 테스트 파일](../../../src/lib/project-info.test.ts) · [테스트 명령](../../../package.json)
- [당시 상세 학습 기록](../../stories/1.2/learning-report.md)
