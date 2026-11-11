# Spendwise

개인 재무 기록·분석을 통해 autonomous AI development와 기술 학습을 실험하는 프로젝트입니다. 현재 최소 페이지, 단위 테스트와 Chromium 화면 검사 기반을 구성했습니다.

## 개발 환경

- Node.js **24.22.1** (`.nvmrc`), npm **11.9.0** (`packageManager`). `engines`와 `.npmrc`의 `engine-strict`로 지원 major 범위를 확인합니다.
- Next.js 16.4.5 App Router, React 19.3.1, TypeScript 5, Tailwind CSS 4.
- npm을 사용하며 `package-lock.json`을 커밋합니다. 재설치는 `npm ci`를 사용합니다.

저장소 루트에서 실행합니다. nvm 사용자는 먼저 `nvm install && nvm use`로 Node.js 버전을 맞춥니다.

```bash
npm ci
npm run dev
```

개발 서버 기본 포트는 3000입니다. 브라우저에서 루트 페이지에 Spendwise 제목과 안내 문구가 표시되는지 확인합니다. 이 단계에는 DB나 환경 변수·API 키가 필요하지 않습니다.

## 검사와 production 실행

```bash
npm test
npm run lint
npm run typecheck
npm run build
npm run start
```

- `test`: Vitest를 Node 환경에서 한 번 실행하고 종료합니다. `src/**/*.test.ts`를 탐색하며 테스트가 없으면 실패합니다. 정상·경계 입력을 확인하며 브라우저나 DB는 필요하지 않습니다.
- `lint`: Next.js Core Web Vitals 및 TypeScript ESLint 규칙 검사.
- `typecheck`: `next typegen`으로 라우트 타입을 생성한 뒤 `tsc --noEmit` 실행. build 전에도 실행할 수 있습니다.
- `build`: production 최적화와 정적 페이지 생성. `start`는 완료된 build가 필요합니다.
- `dev`: 수정 내용을 반영하는 개발 서버. `start`: 생성한 production 산출물을 실행하는 서버.
- `next-env.d.ts`, `.next/`, `node_modules/`, `*.tsbuildinfo`는 생성 파일이며 커밋하지 않습니다.

Vitest 단위 테스트 기반을 구성했습니다. 현재 실제 페이지 제목을 만드는 `getProjectDisplayName`의 정상 입력과 경계 입력을 검사합니다. 개발 중 반복 실행하려면 `npm test -- --watch`를 사용할 수 있습니다. Playwright의 Chromium smoke test도 구성했으며 실행 절차는 아래를 참조합니다. Story 1.2의 구현·검증 결과는 [코드 리뷰](docs/stories/1.2/code-review.md)와 [학습 보고서](docs/stories/1.2/learning-report.md)를 참조합니다. Story 1.1 검증 결과와 임시 브라우저 확인 절차는 [Story 1.1 코드 리뷰](docs/stories/1.1/code-review.md)에 기록했습니다.

## Chromium 화면 검사 · Story 1.3

단위 테스트와 별도인 Playwright 테스트입니다. 처음에는 프로젝트 루트에서 패키지와 전용 Chromium을 설치합니다.

```bash
npm ci
npx playwright install chromium
npm run test:e2e
```

- Linux에서 시스템 라이브러리가 부족하다면 Playwright 공식 설치 절차의 `npx playwright install --with-deps chromium`을 사용합니다. 관리형 환경에서는 허용된 시스템 패키지 설치 절차를 따릅니다. Windows에서는 보통 `install chromium`을 사용합니다.
- PowerShell에서 `npm.ps1`/`npx.ps1` 실행이 차단되면 `npm.cmd`/`npx.cmd`로 같은 명령을 실행합니다.
- 테스트가 production build를 만든 뒤 **테스트 전용 `127.0.0.1:3100` 서버를 자동 시작**합니다. 개발 서버를 따로 켤 필요가 없으며 검사 종료 후 테스트 서버도 종료됩니다. 기본 화면의 HTTP 상태, 문서 제목, h1과 안내 문구가 보이는지 검사합니다.
- 이미 3100 포트를 사용 중이면 기존 서버를 재사용하지 않고 실패합니다. 해당 프로세스를 확인하고 종료하거나 포트를 비운 뒤 재실행합니다. 일반 개발 서버의 기본 포트 3000은 별개입니다.
- build를 포함하므로 단위 테스트보다 시간이 걸립니다. 서버 준비 제한은 180초이며 자동 재시도는 없습니다. 기본 프로젝트는 Chromium 하나입니다.

### 실패한 화면과 실행 기록 확인

```bash
npm run test:e2e:report
```

HTML 보고서를 로컬에서 열어 실패한 검사와 첨부 자료를 확인합니다. 보고서 서버를 끝낼 때는 `Ctrl+C`를 누릅니다.

- 실패하면 `test-results/` 아래에 screenshot과 `trace.zip`을 남깁니다. Trace는 동작 순서, DOM 상태, 네트워크 등을 살펴볼 수 있는 실행 기록입니다. 브라우저가 실행되기 전의 설치 실패나 서버 시작 실패에서는 화면 자료가 없을 수 있습니다.
- Trace를 직접 열려면 `npx playwright show-trace`를 실행하고 로컬 `trace.zip` 파일을 선택합니다. 화면에 보이는 실패 시점과 오류 메시지를 함께 확인합니다.
- 통과한 검사도 trace를 남기려면 `npm run test:e2e -- --trace on`을 사용합니다. 보통은 실패 자료만 보관합니다.
- `playwright-report/`, `test-results/`는 생성 자료이며 Git·ESLint 대상에서 제외합니다. 다음 실행에서 덮어쓸 수 있으니 필요한 자료는 재실행 전에 별도 보관하고 공유 전 민감정보를 점검합니다.

### 관리형 클라우드에서 브라우저 다운로드가 막힌 경우

현재 검증 환경에서는 전용 Chromium 다운로드가 도메인 정책으로 차단되어 기존 설치 Chromium으로 검사했습니다. 기본 설정은 Playwright 전용 Chromium이며, 다음 환경변수는 **이미 설치된 브라우저를 명시적으로 선택할 때만** 사용합니다.

```bash
PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium npm run test:e2e
```

위 명령은 해당 Linux 환경의 예시입니다. 다른 OS의 경로로 그대로 사용할 수 없습니다. 임의 설치 브라우저는 Playwright 전용 버전과 달라 호환성을 보장하지 않으며, 이번에는 Linux의 Chromium 156.0.8078.79에서 검증했습니다. 전용 Chromium과 Windows에서의 검증은 수행하지 않았습니다. 홈 디렉터리 쓰기 제한만 있는 환경은 `PLAYWRIGHT_BROWSERS_PATH`를 쓰기 가능한 경로로 지정하고 설치·실행에 동일하게 적용할 수 있습니다. 이는 네트워크 정책 차단을 해결하지는 않습니다.

Story 1.3의 구현·검증 결과는 [코드 리뷰](docs/stories/1.3/code-review.md)와 [학습 보고서](docs/stories/1.3/learning-report.md)를 참조합니다. 현재 smoke test는 모든 브라우저·반응형 화면·전체 접근성을 보장하지 않습니다.

## 설정 참고

- `src/app/page.tsx`: `/` 페이지, `layout.tsx`: 한국어 문서·metadata 및 공통 CSS.
- `globals.css`가 Tailwind를 import하고 `next.config.ts`의 공식 생성기 기반 `@tailwindcss/turbopack` loader가 CSS를 처리합니다. 현재 `dev`/`build`는 기본 Turbopack을 사용합니다. Webpack 전환은 미검증입니다.
- `agentRules: false`는 `next dev`가 프로젝트의 간결한 `AGENTS.md`에 자동 규칙을 추가하지 않게 합니다. 버전별 Next.js 문서는 설치 후 `node_modules/next/dist/docs/`에서 확인할 수 있습니다.
- 클라우드 환경의 홈 디렉터리 쓰기 제한 때문에 `.npmrc`는 npm 캐시를 `/tmp/spendwise-npm-cache`에 둡니다. 캐시는 의존성의 원본이 아니며 삭제돼도 `npm ci`로 복구합니다. `/tmp`가 없는 OS에서는 `npm --cache <쓰기 가능한 경로> ci`로 재정의합니다.
- 설치 시 공식 생성기가 선택한 ESLint 9의 지원 종료 경고가 있습니다. 현재 lint는 통과했으며, ESLint major 업그레이드는 호환성 검토가 필요합니다.

작업 범위와 승인 절차는 [AGENTS.md](AGENTS.md), 향후 계획은 [로드맵](docs/roadmap.md)을 따릅니다. 이번 Story에는 거래 기능, DB 연결, CI 및 배포 구성이 포함되지 않습니다.
