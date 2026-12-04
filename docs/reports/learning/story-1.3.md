# Story 1.3 — Playwright가 서버를 띄우는 방법과 실패 기록 읽는 법

코드 예시는 현재 저장소를 기준으로 합니다. Story 1.3 당시 코드와 달라진 부분은 홈 화면 테스트에서 짚고, 당시 실행 결과는 별도 섹션에 모았습니다.

## 테스트 실행 순서

저장소 루트에서 `npm run test:e2e`를 실행하면 Playwright가 아래 순서로 작업합니다.

1. Next.js 프로덕션 빌드를 만들고, 빌드가 성공하면 테스트 서버를 시작합니다.
2. `http://127.0.0.1:3100`에 요청해 서버가 준비될 때까지 기다립니다.
3. Chromium으로 홈 화면을 열어 HTTP 상태, 문서 제목, 화면에 보이는 내용을 검사합니다.
4. 브라우저 테스트가 실패하면 해당 테스트의 trace와 스크린샷을 `test-results/`에 남깁니다.
5. 테스트 실행을 마치면 Playwright가 자신이 시작한 서버를 종료합니다.

## 서버를 띄우는 설정

```ts
const baseURL = "http://127.0.0.1:3100";

export const webServer = {
  command: "npm run build && npm run start -- --hostname 127.0.0.1 --port 3100",
  url: baseURL,
  reuseExistingServer: false,
  timeout: 180_000,
};
```

- `command`의 `npm run build`는 프로덕션 빌드를 만듭니다. `&&` 뒤의 `npm run start`는 빌드에 성공했을 때만 실행되며, 빌드 결과물을 3100번 포트에서 띄웁니다. 빌드가 실패하면 브라우저 테스트는 시작되지 않습니다.
- `url`은 Playwright가 서버 준비 여부를 확인하는 주소입니다. Playwright는 이 주소에 요청해 브라우저 테스트를 시작할 수 있는지 판단합니다. 홈이 정확히 HTTP 200을 반환하는지는 홈 화면 테스트에서 별도로 확인합니다.
- `reuseExistingServer: false`를 쓰면 해당 주소에 이미 준비된 HTTP 서버가 있을 때 Playwright가 오류를 내고 중단합니다. 다른 브랜치에서 켜 둔 서버를 검사하는 일을 막기 위해서입니다. 다른 프로그램이 포트를 쓰면서 HTTP에 응답하지 않으면 Playwright는 준비 확인 단계에서 이를 알아채지 못할 수 있습니다. 이 경우에도 Next.js가 포트를 쓸 수 없어 서버 시작이 실패합니다.
- `timeout: 180_000`은 서버가 준비될 때까지 최대 3분을 기다린다는 뜻입니다. 브라우저 테스트 하나의 실행 제한은 따로 설정하지 않아 기본값인 30초가 적용됩니다.

같은 파일의 `defineConfig` 안에서 위 설정을 `webServer: { ...webServer, env: { DATABASE_URL: "" } }`로 연결합니다. `...webServer`는 앞에서 선언한 명령, 주소, 재사용 정책, 준비 시간 제한을 가져옵니다. 기본 브라우저 테스트는 DB 연결 없이 동작하는 화면을 확인하므로, 테스트 서버의 `DATABASE_URL`을 빈 값으로 설정해 개발 환경의 DB 주소를 물려받지 않게 합니다.

[프로젝트 Playwright 설정](../../../playwright.config.ts) · [Playwright 공식 문서 — Web server](https://playwright.dev/docs/test-webserver)

## 홈 화면 테스트가 확인하는 것

이 문서에서 **테스트**는 `test(...)` 하나를, **검사**는 그 안의 `expect(...)` 하나를 뜻합니다.

아래는 현재 `home.spec.ts`의 홈 화면 테스트입니다. `defineConfig`의 `use.baseURL`에 앞에서 선언한 `baseURL`(`http://127.0.0.1:3100`)을 넣었기 때문에, `page.goto("/")`는 그 서버의 홈을 엽니다.

```ts
test("기본 페이지의 제목과 주요 콘텐츠가 표시됩니다", async ({ page }) => {
  const response = await page.goto("/");

  expect(response?.status()).toBe(200);
  await expect(page).toHaveTitle("Spendwise");

  const main = page.getByRole("main");
  await expect(
    main.getByRole("heading", { name: "Spendwise", level: 1, exact: true }),
  ).toBeVisible();
  await expect(
    main.getByText("개인 재무 분석 프로젝트", { exact: true }),
  ).toBeVisible();
  await expect(main.getByRole("heading", { name: "거래 입력", level: 2 })).toBeVisible();
});
```

- `response?.status()`의 `?.`는 `page.goto(...)`가 응답을 돌려주지 않아 `response`가 `null`인 경우를 처리합니다. 이때 결과는 `undefined`이므로 HTTP 200을 기대하는 검사가 실패합니다.
- `toHaveTitle("Spendwise")`는 브라우저 탭의 문서 제목을 확인합니다. `getByRole("heading", ...)`의 `level: 1`은 최상위 제목인 `<h1>`에 해당합니다. `exact: true`는 대소문자까지 구분해 이름이나 문구 전체가 일치해야 한다는 뜻입니다. `거래 입력` 제목 검사에는 `exact`를 지정하지 않아, 대소문자를 구분하지 않고 제목 이름의 일부만 일치해도 찾을 수 있습니다.
- `toBeVisible()`은 찾은 제목과 문구가 화면에 보이는지 확인합니다. HTTP 응답이 200이어도 핵심 내용이 빠지면 테스트가 실패합니다.

Story 1.3에서도 `개인 재무 분석 프로젝트` 문구를 확인했습니다. 당시에는 그 뒤에 `재무 기록과 분석을 위한 첫걸음입니다.`로 시작하는 별도의 안내 문단을 검사했습니다. Story 2.3에서 거래 입력 화면을 만들면서 그 마지막 검사를 `거래 입력` 제목 검사로 바꿨습니다.

[홈 화면 테스트](../../../tests/e2e/home.spec.ts)

## 실패 기록을 남기는 설정

`playwright.config.ts`의 `use` 설정에 다음 두 옵션이 있습니다.

```ts
trace: "retain-on-failure",
screenshot: "only-on-failure",
```

- `trace: "retain-on-failure"`는 테스트가 실행되는 동안 매번 trace를 기록하고, 실패한 실행의 파일만 보관합니다. 성공한 실행도 동작을 기록하는 비용은 듭니다.
- `screenshot: "only-on-failure"`는 테스트가 실패한 뒤 화면을 캡처합니다. 성공한 실행에서는 스크린샷을 자동으로 찍지 않습니다.

스크린샷은 실패 당시 화면을 빠르게 확인하는 데 쓰고, trace는 페이지 이동과 검사 순서, 실패 직전 화면을 따라가는 데 씁니다. 설정이나 서버 기동 단계에서 실패해 브라우저 테스트가 시작되지 않았다면 터미널 출력부터 확인합니다.

[Playwright 공식 문서 — Recording options](https://playwright.dev/docs/test-use-options#recording-options)

## 실패했을 때 기록 여는 법

1. 터미널에 출력된 실패 테스트 이름으로 `test-results/` 아래의 결과 폴더를 찾습니다. 그 폴더의 PNG를 열어 화면이 예상대로 보였는지 확인합니다.
2. 같은 폴더의 `trace.zip`을 아래 명령으로 엽니다. `...` 부분을 실제 폴더명으로 바꿉니다.

   ```bash
   npx playwright show-trace "test-results/.../trace.zip"
   ```

3. Trace Viewer의 **Actions**에서 실패한 검사를 선택합니다.
   - 제목 검사라면 오류 메시지에 나온 기대값과 실제 값을 비교합니다.
   - 바로 앞의 페이지 이동과 화면 스냅샷을 보고 예상한 페이지가 열렸는지 확인합니다.
   - 응답 문제가 의심되면 **Network**, 브라우저 오류가 의심되면 **Console**을 엽니다.

[Playwright 공식 문서 — Trace Viewer](https://playwright.dev/docs/trace-viewer)

## Story 1.3 당시 검증 결과

### 당시 실행 환경

Story 1.3에서는 Playwright 전용 Chromium을 내려받을 수 없어 시스템 Chromium으로 실행했습니다. `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH`에 설치된 브라우저 실행 파일의 경로를 지정하면 아래 설정이 그 경로를 읽습니다.

```ts
launchOptions: {
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
},
```

환경 변수를 설정하지 않으면 `executablePath`는 `undefined`가 되고, Playwright는 기본으로 선택하는 Chromium을 사용합니다. 기본 브라우저가 설치돼 있지 않다면 저장소 루트에서 `npx playwright install chromium`으로 설치합니다.

### 확인한 결과

- 홈 화면 테스트 1건이 통과했습니다. HTTP 200, 문서 제목, 본문 제목, 소개 문구와 안내 문단을 확인했습니다.
- 임시 테스트에서 기대 제목을 일부러 바꿨을 때 PNG와 `trace.zip`이 생성됐고, 두 파일의 내용도 확인했습니다.
- 정상 실행과 의도한 실패가 끝난 뒤 3100번 포트에 연결되지 않는 것을 확인했습니다. 실행 전부터 포트가 점유된 상황은 당시 재현하지 않았습니다.

## 복기 질문

<details>
<summary>1. 프로덕션 빌드로 검사하면 화면 동작 외에 무엇을 확인할 수 있을까요?</summary>

현재 코드의 프로덕션 빌드가 성공하는지, 그 결과물로 서버를 시작할 수 있는지 확인합니다.

</details>

<details>
<summary>2. 다른 브랜치에서 켜 둔 서버가 3100번 포트에서 응답하면 어떻게 될까요?</summary>

`reuseExistingServer: false`이므로 Playwright가 준비 단계에서 오류를 냅니다. 다른 브랜치의 화면을 검사하고 현재 코드가 통과했다고 판단하는 일을 막습니다.

</details>

<details>
<summary>3. 통과한 테스트에서도 trace를 기록할까요?</summary>

`retain-on-failure`는 통과한 실행도 기록한 뒤 그 trace를 버립니다. `only-on-failure`로 설정한 스크린샷은 실패할 때만 캡처합니다.

</details>

<details>
<summary>4. 제목 검사가 실패했다면 trace에서 무엇부터 확인할까요?</summary>

**Actions**에서 실패한 제목 검사를 열어 기대값과 실제 값을 비교합니다. 직전 페이지 이동과 화면 스냅샷을 확인하면 다른 페이지를 열었는지, 홈의 제목 자체가 달라졌는지 좁힐 수 있습니다.

</details>

<details>
<summary>5. npm run build가 실패하면 브라우저 테스트가 실행될까요?</summary>

빌드가 실패하면 `&&` 뒤의 서버 시작 명령이 실행되지 않습니다. 브라우저 테스트가 시작되기 전이므로 터미널에서 빌드 오류를 확인합니다.

</details>

## 참고 자료

- 구현하면서 작성한 원본 기록입니다. [Story 1.3 당시 학습 보고서](../../stories/1.3/learning-report.md)
- 당시 검증을 실행한 환경과 결과를 확인할 수 있습니다. [코드 리뷰의 테스트 결과와 한계](../../stories/1.3/code-review.md#테스트-결과와-한계)
