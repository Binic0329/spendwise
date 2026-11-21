# Spendwise

[![CI](https://github.com/Binic0329/spendwise/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/Binic0329/spendwise/actions/workflows/ci.yml)

개인 재무 기록·분석을 통해 autonomous AI development와 기술 학습을 실험하는 프로젝트입니다. 현재 최소 페이지, 단위 테스트·Chromium 화면 검사와 최소 CI 기반을 구성했습니다. Story 2.1에서 PostgreSQL·Prisma 기반을 추가했으며 절차는 [DB 개발 안내](docs/database.md)를 참조합니다.

## 개발 환경

- Node.js **24.22.1** (`.nvmrc`), npm **12.2.3** (`packageManager`). `engines`와 `.npmrc`의 `engine-strict`로 지원 major 범위를 확인합니다.
- Next.js 16.4.5 App Router, React 19.3.1, TypeScript 5, Tailwind CSS 4.
- npm을 사용하며 `package-lock.json`을 커밋합니다. 재설치는 `npm ci`를 사용합니다.

저장소 루트에서 실행합니다. nvm 사용자는 먼저 `nvm install && nvm use`로 Node.js 버전을 맞춥니다.

```bash
npm ci
npm run dev
```

개발 서버 기본 포트는 3000입니다. 브라우저에서 루트 페이지에 Spendwise 제목과 안내 문구가 표시되는지 확인합니다. 현재 기본 화면만 실행할 때에는 DB 접속정보가 필요하지 않습니다. 의존성 설치 후 Prisma Client는 자동 생성합니다. DB 검증은 아래 별도 절차를 따릅니다.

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

## GitHub Actions CI · Story 1.4·2.1

`.github/workflows/ci.yml`은 `main` 대상 PR과 `main` push에서 `quality` job을 실행합니다. 병합 후에도 기본 브랜치 상태를 검사하도록 두 이벤트를 사용합니다. PR에는 경로 필터가 없어 문서만 바뀌어도 같은 검사를 수행합니다.

1. 저장소 코드를 checkout합니다. 공식 Actions는 확인한 commit SHA에 고정합니다.
2. `.nvmrc`의 Node.js와 npm 12.2.3을 준비하고 실제 버전을 로그에 출력합니다.
3. 아래 명령을 단계별로 실행합니다. 기본 성공 조건을 사용하므로 한 단계가 실패하면 후속 일반 단계는 건너뛰고 job이 실패합니다.

```bash
npm ci
npm run lint
npm run typecheck
npm test
npm run test:db
npm run build
```

`test:db` 전에 [DB 개발 안내](docs/database.md)에 따라 테스트 DB와 환경변수를 준비합니다. `npm ci`는 Prisma Client를 자동 생성합니다.

로컬에서도 프로젝트 루트에서 위 순서대로 실행할 수 있습니다. CMD·PowerShell에서는 단계가 실패하면 다음 명령으로 넘어가지 말고 원인을 확인합니다. PowerShell의 스크립트 정책에 막히면 `npm.cmd`를 사용합니다. CI의 npm 버전은 `package.json`의 `packageManager`와 함께 유지보수합니다.

CI는 `ubuntu-24.04` runner에서 한 job으로 실행하며 제한 시간은 15분입니다. 저장소 읽기 권한만 사용하고 checkout 인증정보를 후속 명령에 남기지 않습니다. 전용 패키지 캐시 복원·저장은 비활성화했습니다. Story 2.1의 DB 검사를 같은 job에 추가하며, 기존 화면 동작은 유지합니다.

### 결과와 실패 로그 확인

- GitHub의 PR **Checks** 또는 **Actions → CI → 실행 내역 → quality**에서 단계별 결과와 로그를 확인합니다. 실패한 단계의 오류부터 확인하고, 실행되지 않은 단계를 통과로 세지 않습니다.
- 위 배지는 `main` 실행 상태를 가리킵니다. workflow가 아직 원격에 반영되지 않았거나 최초 실행 전에는 배지가 없거나 unknown일 수 있으며 성공으로 해석하지 않습니다. 비공개 저장소의 배지·로그는 접근 권한이 필요할 수 있습니다. 작업 브랜치 PR의 결과는 해당 PR에서 확인합니다.
- Story 1.4의 PR 및 병합 후 main 실행은 모든 단계 성공을 확인했습니다. Story 2.1의 PR에서도 PostgreSQL 서비스 준비·migration·DB 통합 테스트를 포함한 전체 quality 성공을 확인했습니다. 이후 변경은 해당 커밋의 실행 결과를 확인합니다.

### 자동 검사와 병합 보호는 다릅니다

**사용자 제공 화면 기준 보호 규칙은 저장됐으나 비공개 저장소 플랜 제한으로 강제 적용되지 않습니다. 현재는 `quality` 성공을 직접 확인한 뒤 병합합니다.** Workflow만 추가한다고 실패한 PR의 병합 버튼이 자동으로 막히지는 않습니다.

병합 차단을 적용하려면 저장소 관리자가 다음을 확인해야 합니다.

1. 첫 CI 실행이 성공했는지 확인하고, 실제 check 이름 `quality`를 확인합니다. 화면에서는 workflow 이름과 함께 표시될 수 있습니다.
2. 저장소 Settings의 Rulesets 또는 Branch protection에서 `main` 대상 규칙과 필수 상태 검사를 설정합니다. 비공개 저장소는 플랜·권한에 따라 적용 가능 여부가 달라질 수 있습니다.
3. `quality`를 필수 검사로 지정하고 적용 대상·우회 권한을 확인합니다. 이후 승인된 검증용 PR 등으로 실패 시 차단·성공 시 허용이 실제로 동작하는지 별도로 확인합니다.

이 작업은 별도 승인 또는 사용자 직접 설정 범위입니다. 미적용·적용 불가이면 그 상태를 명시하고 병합 차단 완료로 기록하지 않습니다. 참고: [GitHub의 보호 브랜치 안내](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches).

### DB 검사 확장과 제외 범위

- Story 2.1에서 테스트용 PostgreSQL service와 migration·DB 통합 테스트 단계를 추가합니다. CI의 DB는 실행별 임시 데이터이며 개발 DB와 분리됩니다.
- Playwright·브라우저 설치, 배포·Secrets 등록은 실행하지 않습니다.
- DB 통합 테스트와 PostgreSQL 준비는 Story 2.1에서 CI에 추가했으며 2.2의 서버 검증에서도 확장합니다. 5.1은 전체 CI·Playwright·진단 자료·캐시 등의 확장·정비 작업입니다.
- `npm audit`은 현재 필수 게이트가 아닙니다. 기존 개발 의존성 경고를 해소한 것은 아니며, audit 정책은 별도 보안·호환성 검토 대상입니다. `npm ci`가 수행하는 audit 안내와 독립적인 audit 실패 게이트는 구분합니다.

구현·검증 근거는 [코드 리뷰](docs/stories/1.4/code-review.md)와 [학습 보고서](docs/stories/1.4/learning-report.md)에 기록합니다.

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

작업 범위와 승인 절차는 [AGENTS.md](AGENTS.md), 향후 계획은 [로드맵](docs/roadmap.md)을 따릅니다. 거래 생성 API는 Story 2.2에서 구현했으며 [요청·응답 계약](docs/api/transactions.md)을 참조합니다. 거래 입력 화면과 실제 배포는 아직 구현하지 않았습니다.
