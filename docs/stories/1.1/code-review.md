# Story 1.1 코드 리뷰

## 구현 요약

사용자 승인 범위인 Next.js + TypeScript + Tailwind CSS 최소 개발 기반을 구성했습니다. 거래 기능, DB, Vitest·E2E suite, CI 및 배포는 추가하지 않았습니다.

| Acceptance criteria | 결과와 근거 |
| --- | --- |
| App Router 페이지 및 Tailwind 표시 | 개발·production 서버의 `/` HTTP 200, 제목·문서 언어·계산 스타일을 Chromium에서 확인 |
| 도구 버전·lockfile·설치/실행 문서화 | `.nvmrc`, `package.json`, `package-lock.json`, `README.md`; `npm ci` 성공 |
| production build·TypeScript·lint | 세 명령 모두 exit 0 |

## 변경 파일과 목적

| 파일 | 변경 목적 | 핵심 심볼·설정 |
| --- | --- | --- |
| `src/app/page.tsx` | 최소 안내 화면 | `Home`, `project-title` |
| `src/app/layout.tsx` | 문서 구조·한국어·metadata·CSS | `RootLayout`, `metadata` |
| `src/app/globals.css` | Tailwind import 및 시스템 폰트 | `@import`, `body` |
| `next.config.ts` | Turbopack CSS 처리·기존 agent 규칙 보존 | `turbopack.rules`, `agentRules` |
| `tsconfig.json` | strict·noEmit·라우트 타입·경로 별칭 | `compilerOptions` |
| `eslint.config.mjs` | Next.js 및 TypeScript 정적 검사 | `nextVitals`, `nextTs`, `globalIgnores` |
| `package.json`, `package-lock.json` | 실행 명령·의존성·잠금 | `scripts`, `engines`, `packageManager` |
| `.nvmrc`, `.npmrc` | Node pin·지원 버전 확인·쓰기 가능한 npm 캐시 | `24.22.1`, `engine-strict`, `cache` |
| `.gitignore` | 빌드·의존성·환경 파일 제외 | `.next`, `node_modules`, `.env*` |
| `README.md` | 설치·검사·실행 및 제약 안내 | 개발 절차 |
| `docs/roadmap.md` | 1.1을 구현·검증 완료 및 PR 리뷰 대기로 변경 | Story 1.1 상태 |
| `docs/stories/1.1/*.md` | 실제 검토·학습 근거 | 두 보고서 |

## 주요 코드

`src/app/layout.tsx`의 `RootLayout`과 `metadata`:

```tsx
export const metadata: Metadata = {
  title: "Spendwise",
  description: "개인 재무 기록과 분석을 위한 Spendwise 프로젝트",
};
```

`src/app/page.tsx`의 `Home`:

```tsx
<main className="flex min-h-screen items-center justify-center bg-slate-50 px-6 py-16 text-slate-900">
```

화면 콘텐츠는 정적입니다. `globals.css`의 `@import "tailwindcss"`와 `next.config.ts`의 CSS loader가 utility를 실제 CSS로 변환합니다. `layout.tsx`는 `<html lang="ko">`와 `<body>`를 제공합니다.

## 요청 및 데이터 흐름

`GET /` → App Router가 `page.tsx`와 `layout.tsx`를 조합 → HTML 및 CSS 응답 → 브라우저 표시. production build에서 `/`는 정적 prerender 결과입니다. 사용자 입력·서버 API·DB 조회가 없어 별도 입력 검증이나 저장 경계는 없습니다. 개발 서버는 수정 반영·진단용이고 production 서버는 build 산출물을 제공합니다. 미존재 경로는 Next.js 기본 not-found 경로를 사용하며 직접 브라우저 검증하지 않았습니다.

## 설계 결정과 대안

| 결정 | 선택 이유 | 대안과 tradeoff |
| --- | --- | --- |
| 공식 `create-next-app@16.4.5` 기반 최소 구성 | 생성 결과에서 필요한 설정만 채택 | 전체 예제 유지 시 불필요한 asset·외부 폰트 증가 |
| 시스템 폰트 | 폰트 다운로드 없이 build | 외부 웹폰트는 디자인 일관성 대신 네트워크 의존성 추가 |
| Tailwind Turbopack loader | 해당 버전 공식 생성기 기본값; dev/build 검증 | PostCSS 방식은 다른 bundler 선택 시 검토 가능 |
| `next typegen && tsc --noEmit` | build 전에도 라우트 타입 생성 | `tsc` 단독은 생성 타입 유무에 영향받을 수 있음 |
| `agentRules: false` | 짧은 기존 `AGENTS.md` 유지 | 기본값은 `next dev`가 관리 블록을 추가함 |
| npm lockfile | 설치 재현성과 작은 도구 범위 | 다른 패키지 관리자는 별도 lockfile·도구 관리 필요 |

## 테스트 결과와 한계

환경: Linux, Node.js 24.22.1, npm 11.9.0. 아래 npm 명령은 저장소 루트 `/workspace/spendwise`에서 실행했습니다.

| 실행 명령·작업 | 검증 대상 | 결과 | 근거 |
| --- | --- | --- | --- |
| `npm ci --no-fund` | 잠금 기반 재설치 | 통과 | exit 0, 367 packages |
| `npm run lint` | 정적 검사 | 통과 | exit 0, 진단 없음 |
| `npm run typecheck` | 라우트 생성·타입 검사 | 통과 | exit 0 |
| `npm run build` | production 산출물 | 통과 | exit 0; `/`, `/_not-found` 정적 생성 |
| `npm run dev -- --hostname 127.0.0.1 --port 3000` | 개발 서버 | 통과 | Ready 및 브라우저 HTTP 200 |
| `npm run start -- --hostname 127.0.0.1 --port 3001` | production 서버 | 통과 | Ready 및 브라우저 HTTP 200 |
| 임시 Chromium 브라우저 검사 | 개발·production 각각 1개 smoke 시나리오 | 통과 | 제목 Spendwise, `lang=ko`, h1 확인; 1280×800에서 main display=flex/min-height=800px/불투명 배경, h1 font-weight=700; 375px 너비 가로 넘침 없음; pageerror 0 |
| `npm audit --omit=dev` | runtime 의존성 | 통과 | vulnerabilities 0 |
| `npm audit` | 전체 의존성 | 실패 | exit 1; 개발 의존성 경로 moderate 8건 |
| Vitest·저장소 Playwright suite | 향후 테스트 기반 | 미실행 | 아직 구성하지 않음; Story 1.2·1.3 범위 |

브라우저 확인은 저장소 밖 `/tmp/spendwise-browser-check`에 설치한 Playwright 1.65.0과 `/usr/bin/chromium`을 이용했습니다. 두 서버에 접속한 뒤 title, html 언어, h1, `getComputedStyle`, 모바일 scrollWidth, `pageerror`를 assertion으로 검사했습니다. 저장소에 지속 실행할 suite나 테스트 명령을 추가한 것은 아니며, 2개 임시 시나리오 결과를 단위 테스트 통과 수로 해석하지 않습니다. 임시 스크립트는 해당 디렉터리의 `check.cjs`이며 향후 환경에서 보존을 보장하지 않습니다.

초기 npm 캐시와 생성기 설정 디렉터리의 홈 쓰기가 실패해 각각 `/tmp/spendwise-npm-cache`, `XDG_CONFIG_HOME=/tmp/spendwise-config`로 재시도했습니다. 현재 프로젝트 설치에는 `.npmrc` 캐시 설정을 사용합니다. 생성기는 임시 디렉터리에서 실행했으며 기존 `AGENTS.md`를 덮어쓰지 않았습니다. 개발 서버의 자동 추가 블록은 공식 `agentRules: false` 설정으로 제거·재발 방지했고 기존 파일과 차이가 없음을 확인했습니다.

전체 audit의 원인은 `@typescript-eslint/typescript-estree` → `minimatch@10.2.6`의 DoS advisory(GHSA-g3hv-75wg-m249)와 이를 참조하는 개발 도구들입니다. 최신 typescript-eslint 8.72.1도 `^10.2.2`를 요구함을 확인했습니다. `audit fix --force`가 Next 설정의 major downgrade를 제안하므로 적용하지 않았습니다. ESLint 9.39.5 지원 종료 경고도 남아 있습니다. runtime 검사 0건이 보안 전체를 보장하지 않으며 개발 도구 업데이트·호환성 검토는 남은 위험입니다.

## 잠재 버그와 리뷰 포인트

- 우선 검토: 개발 의존성 advisory와 ESLint 지원 상태. 임의 major override 대신 upstream 수정·호환성 검증이 필요합니다.
- `next.config.ts`: Turbopack 전용 loader이므로 Webpack 전환 시 설정 재검토가 필요하며 현재 미검증입니다.
- `.npmrc`: `/tmp` 캐시는 Linux 클라우드에 맞춘 값입니다. 다른 OS는 README의 캐시 override 사용.
- `tsconfig.json`: `skipLibCheck`는 의존성 선언 파일 내부 검사를 생략합니다. 자체 코드 strict 검사는 수행했습니다.
- 브라우저 검증은 Chromium의 두 viewport만 대상으로 했습니다. 다른 브라우저, 전체 접근성, 장기 운영 성능·배포 동작은 확인하지 않았습니다.
- 데이터·인증 기능이 없는 개발 기반이며 공개 서비스 사용 준비 완료를 의미하지 않습니다. Story 1.2는 별도 승인을 기다립니다.
