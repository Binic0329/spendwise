# Story 1.4 — 자동 검사 결과와 저장소 정책이 맡는 역할

## 실행 흐름

GitHub Actions는 `main` 대상 PR과 `main`으로 푸시된 변경에서 품질 검사 작업을 시작하도록 구성했습니다. 최초 흐름은 코드 가져오기 → Node.js와 npm 준비 → `npm ci` → lint → 타입 검사 → 단위 테스트 → 프로덕션 빌드입니다.

아래는 Story 1.4 당시 워크플로의 일부입니다. 현재 워크플로에는 이후에 추가한 PostgreSQL·Playwright 단계와 변경된 npm 버전이 있습니다.

## 워크플로 단계 읽기

Story 구현 당시 발췌 · `.github/workflows/ci.yml` · `quality` 작업의 설치·검사 단계 · 37~50행

```yaml
      - name: Install dependencies
        run: npm ci

      - name: Lint
        run: npm run lint

      - name: Typecheck
        run: npm run typecheck

      - name: Unit tests
        run: npm test

      - name: Build
        run: npm run build
```

- `-`로 시작하는 항목 하나가 실행 단계입니다. 들여쓴 `name`과 `run`은 그 단계의 표시 이름과 실행 명령입니다.
- `npm ci`는 잠금 파일을 기준으로 설치합니다. 패키지 선언과 잠금 파일이 맞지 않으면 설치에서 실패하므로, 다른 버전으로 조용히 진행되는 일을 막습니다.
- `npm test`가 오류 종료 코드를 돌려주면 이 워크플로의 기본 동작으로 뒤의 빌드는 실행되지 않습니다. 이때 터미널이나 Actions 화면에서는 먼저 실패한 단계의 출력을 확인합니다.

워크플로는 검사 실행과 결과 보고를 맡습니다. 결과를 병합의 필수 조건으로 지정하려면 저장소 보호 설정에서 해당 검사를 요구해야 합니다.

## Story 1.4 당시 검증

- 당시 로컬에서 설치·검사·빌드 명령을 실행했고, 단위 테스트 6건이 통과했습니다. actionlint로 워크플로 구성을 정적으로 검사했습니다.
- 원격 실행을 의도적으로 실패시켜 후속 단계가 건너뛰어지는지, 실제로 병합이 차단되는지는 당시 재현하지 않았습니다. 위 설명은 워크플로 설정의 기본 동작입니다.

## 복기 질문

<details>
<summary>1. 잠금 파일이 패키지 선언과 다르면 어디서 실패할까요?</summary>

`npm ci`를 실행하는 Install dependencies 단계에서 실패합니다. 두 파일을 확인한 뒤 다시 실행합니다.

</details>

<details>
<summary>2. 단위 테스트가 실패했다면 다음 Build 단계는 어떻게 되나요?</summary>

위 구성에서는 실패한 단계 뒤의 빌드가 실행되지 않습니다. 원인은 Unit tests의 출력부터 확인합니다.

</details>

<details>
<summary>3. 워크플로를 추가하면 저장소가 자동으로 필수 검사로 지정할까요?</summary>

필수 검사는 별도로 지정합니다. 워크플로의 역할은 검사를 실행하고 결과를 보고하는 것입니다.

</details>

## 참고 자료

- [당시 상세 학습 기록](../../stories/1.4/learning-report.md) · [당시 코드 리뷰](../../stories/1.4/code-review.md)
- [현재 워크플로](../../../.github/workflows/ci.yml)
