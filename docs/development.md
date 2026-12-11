# 개발·검증 안내

## 개발 환경

Node.js는 [`.nvmrc`](../.nvmrc), npm은 [`package.json`](../package.json)의 `packageManager`를 기준으로 맞춥니다. `engines`와 `.npmrc`의 `engine-strict`가 지원 버전을 검사합니다. nvm을 사용하는 환경에서는 저장소 루트에서 `nvm install`과 `nvm use`를 실행할 수 있습니다.

`npm ci`는 잠금 파일 기준으로 패키지를 설치하고 Prisma Client를 생성합니다. PowerShell에서 스크립트 실행 정책에 막히면 `npm.cmd`와 `npx.cmd`를 사용합니다.

## 로컬 검사

| 명령 | 검사 범위 |
| --- | --- |
| `npm test` | 브라우저와 DB 없이 Vitest 단위 테스트를 실행합니다. 반복 검사는 `npm test -- --watch`를 사용합니다. |
| `npm run lint` | ESLint 규칙을 검사합니다. |
| `npm run typecheck` | Next.js 라우트 타입을 생성하고 TypeScript를 검사합니다. |
| `npm run test:db` | 격리된 PostgreSQL에서 마이그레이션과 DB 통합 테스트를 실행합니다. [DB 개발 안내](database.md) |
| `npm run build` | 프로덕션 빌드를 생성합니다. 빌드 결과는 `npm run start`로 실행할 수 있습니다. |
| `npm run test:e2e` | DB 없이 Chromium에서 첫 로그인 화면, 보호 경로와 비로그인 API 응답을 확인합니다. |
| `npm run test:e2e:db` | 임시 PostgreSQL에서 로그인, 계정별 데이터 분리, 거래 동선을 확인합니다. |

## GitHub Actions와 병합 보호

[CI 워크플로](../.github/workflows/ci.yml)는 `main` 대상 PR과 `main`에 푸시된 변경에서 `quality` 작업을 실행합니다. Ubuntu 러너에서 `npm ci`, lint, 타입 검사, 단위 테스트, DB 통합 테스트, 빌드를 순서대로 실행합니다. 이후 Playwright용 Chromium을 설치하고 `npm run test:e2e:db`로 실제 저장·조회 흐름을 검사합니다. 두 DB 검사는 같은 실행에서 마이그레이션을 적용한 격리 PostgreSQL 서비스를 사용합니다. 일반 화면 검사(`npm run test:e2e`)는 로컬에서 실행합니다.

공식 Actions는 커밋 SHA로 고정하며 `contents: read` 권한을 사용합니다. Checkout 인증정보를 후속 단계에 남기지 않고, 작업 제한 시간은 15분입니다. 전용 npm 캐시는 비활성화되어 있습니다.

단계별 결과와 로그는 GitHub PR의 **Checks** 또는 **Actions → CI → 실행 내역 → quality**에서 확인합니다. 비공개 저장소의 검사 결과와 로그에는 접근 권한이 필요할 수 있습니다.

CI가 실패한 PR의 병합을 막으려면 저장소 규칙에서 `quality`를 필수 검사로 지정하고 적용 대상과 우회 권한을 확인해야 합니다. 이 저장소의 비공개 설정에서는 플랜 제한으로 보호 규칙 강제 적용이 확인되지 않아, 병합 전에 검사 결과를 직접 확인합니다. [GitHub 보호 브랜치 안내](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches)

## Chromium 검사

프로젝트 루트에서 실행합니다.

```bash
npm ci
npx playwright install chromium
npm run test:e2e
```

Playwright는 프로덕션 빌드를 생성한 뒤 `127.0.0.1:3100`에 테스트 서버를 띄우고 검사 종료 후 서버를 닫습니다. 3100 포트를 쓰는 프로세스가 있으면 검사가 시작되지 않습니다. 서버 준비 제한 시간은 180초이며 자동 재시도는 없습니다.

- Linux에서 브라우저 시스템 라이브러리가 부족하면 환경에서 허용하는 설치 절차에 따라 `npx playwright install --with-deps chromium`을 사용할 수 있습니다.
- 관리형 클라우드에서 브라우저 다운로드가 차단되고 시스템 Chromium이 이미 설치된 경우, 예를 들어 `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium npm run test:e2e`로 해당 브라우저를 명시할 수 있습니다. 설치된 브라우저의 실제 경로를 사용합니다.
- 브라우저 캐시 디렉터리만 쓰기 어려운 경우, 쓰기 가능한 경로를 `PLAYWRIGHT_BROWSERS_PATH`로 지정하고 설치와 실행에 동일하게 사용합니다.
- `npm run test:e2e:report`로 HTML 결과를 엽니다. 테스트가 실행된 뒤 실패하면 `test-results/`에 스크린샷과 트레이스가 남습니다. `npx playwright show-trace`로 트레이스를 열 수 있습니다.

### 실제 DB 저장·조회 브라우저 검사

격리된 테스트 DB를 기동한 뒤 실행합니다. 브라우저 검사 명령은 실행마다 임시 DB를 생성하고 마이그레이션을 적용합니다. 브라우저에서 로그인, 저장·조회·수정·삭제, 요약과 차트, 계정 간 데이터 분리를 확인합니다. 검사 후 이 실행에서 만든 임시 DB를 삭제합니다. [DB 개발 안내](database.md)

```bash
npm run test:db
npm run test:e2e:db
```

## 설치 경고와 설정 참고

- ESLint 9 지원 종료 경고는 버전 업그레이드 시 호환성을 검토할 항목입니다. `npm ci`가 출력하는 취약점 안내의 상세 내역은 `npm audit`으로 확인할 수 있습니다. Audit은 CI 필수 검사에 포함되어 있지 않습니다.
- npm 12는 허용 목록에 없는 의존성 설치 스크립트에 경고를 표시할 수 있습니다. 프로젝트의 Prisma Client 생성 결과는 설치 로그의 `Generated Prisma Client` 메시지로 확인합니다.
- 클라우드 홈 디렉터리의 쓰기 제한을 고려해 [.npmrc](../.npmrc)에서 npm 캐시를 `/tmp/spendwise-npm-cache`로 지정합니다. 경로를 쓸 수 없는 환경에서는 `npm --cache <쓰기 가능한 경로> ci`로 재정의합니다.
- 개발 서버와 빌드는 기본 Turbopack을 사용합니다. Next.js의 `agentRules: false` 설정은 개발 서버가 저장소의 [AGENTS.md](../AGENTS.md)에 규칙을 자동으로 추가하는 것을 방지합니다.
