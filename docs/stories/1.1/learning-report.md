# Story 1.1 학습 보고서

## 사전 지식

- JavaScript 함수·객체·모듈: 컴포넌트와 설정 파일의 기본 단위입니다.
- HTML·CSS: 태그 구조와 스타일을 구분해야 JSX와 Tailwind를 이해하기 쉽습니다.
- 터미널·npm: `package.json` 명령을 실행하고 종료 코드·오류 출력을 확인합니다.
- HTTP: 브라우저가 URL을 요청하고 서버가 상태 코드와 HTML·CSS를 반환합니다.

## 구현에 사용한 핵심 개념 (4개)

### 1. App Router의 파일 기반 라우팅과 layout

`src/app/page.tsx`의 `Home`은 `/` 화면입니다. `src/app/layout.tsx`의 `RootLayout`은 공통 문서 구조를 감싸며 CSS를 한 번 import합니다.

```tsx
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
```

`GET /`가 들어오면 `children` 자리에 `Home`의 화면이 들어갑니다. 이 구성에는 클라이언트 상태나 이벤트가 필요 없어 `"use client"`를 선언하지 않았습니다. build에서 `/`는 정적으로 생성됐고 브라우저에서 HTTP 200, 제목, 한국어 문서 언어를 확인했습니다. 동적 경로나 DB 조회는 구현하지 않았습니다.

### 2. TypeScript strict 검사와 생성 타입

`tsconfig.json`의 실제 설정:

```json
"strict": true,
"noEmit": true
```

`strict`는 null 가능성·타입 누락 등을 더 엄격히 검사하고, `noEmit`은 별도 JS 파일을 생성하지 않고 검사만 하게 합니다. `RootLayout`의 `{ children: ReactNode }`는 layout에 전달되는 내용을 표현합니다. TypeScript 타입은 실행 시 제거되므로 사용자 입력 검증을 대체하지 않습니다.

`package.json`의 `typecheck`는 `next typegen && tsc --noEmit`입니다. 생성 단계가 실패하면 `&&` 뒤 검사는 실행하지 않으며 명령은 실패합니다. 실제로 타입 생성과 `tsc`가 모두 exit 0으로 끝났습니다. `skipLibCheck`를 사용하므로 의존성 선언 파일 내부까지 전부 검사했다는 의미는 아닙니다.

### 3. Tailwind utility와 CSS 처리 경로

`src/app/globals.css`:

```css
@import "tailwindcss";
```

`next.config.ts`의 실제 loader 설정:

```ts
"*.css": {
  loaders: ["@tailwindcss/turbopack"],
  as: "*.css",
},
```

`src/app/page.tsx`의 `className="flex min-h-screen ..."`를 처리한 CSS가 layout의 import를 통해 전달됩니다. 클래스 이름이 HTML에 존재하는 것만으로 스타일 적용을 보장할 수 없어, 브라우저에서 main의 `display: flex`, 800px viewport에서 `min-height: 800px`, h1의 `font-weight: 700`을 확인했습니다. 375px 너비에서는 가로 넘침이 없었습니다. 모든 브라우저·화면 크기를 검증한 것은 아닙니다.

### 4. lockfile과 개발/production 실행 분리

`package.json`의 실제 명령:

```json
"dev": "next dev",
"build": "next build",
"start": "next start"
```

`dev`는 개발 중 변경 반영과 진단에 사용합니다. `build`는 최적화된 산출물을 생성하고, `start`는 이를 제공합니다. 현재 build가 `/`를 정적으로 생성했으므로 요청마다 재무 데이터를 계산하는 앱이 아닙니다. 개발·production 두 서버에서 같은 기본 화면과 스타일을 확인했습니다.

`.nvmrc`는 Node 24.22.1, `packageManager`는 npm 11.9.0을 명시합니다. `package-lock.json`은 해석된 의존성 트리를 기록하며 `npm ci`는 manifest와 lockfile 일치를 요구합니다. 실제 재설치가 성공했습니다. 버전 범위는 새 설치 결과를 바꿀 수 있어 lockfile을 함께 리뷰해야 하며, 다른 OS에서 동일한 native binary 선택까지 보장하는 것은 아닙니다.

## 추가 배경지식 — 이번 구현에 직접 사용하지 않음

| 관련 개념 | 핵심 설명 | 관계와 향후 사용 조건 |
| --- | --- | --- |
| Client Component와 상태 | 브라우저 상호작용을 위한 React 경계 | 거래 입력 폼 등 상태·이벤트 필요 시 검토 |
| Prisma와 migration | 데이터 접근 및 스키마 변경 이력 관리 | Story 2.1 이후 DB 모델링 시 적용 |
| Vitest와 지속 실행 E2E suite | 로직 단위 검사와 브라우저 회귀 검사 | Story 1.2·1.3에서 별도 승인 후 구성; 임시 smoke와 구분 |
| Vercel serverless 실행 | 배포된 함수와 정적 자산을 운영 | 이번 로컬 production 검증과 다름; 배포는 별도 승인 필요 |

## 대안과 tradeoff

| 실제 선택 | 가능한 대안 | 차이 |
| --- | --- | --- |
| App Router·정적 안내 페이지 | 별도 SPA·클라이언트 상태 추가 | 현재 불필요한 상태를 줄임; 상호작용은 향후 경계 설계 필요 |
| Tailwind Turbopack loader | PostCSS·CSS Modules | 생성기 기본값을 재사용; Webpack 전환 시 설정 호환성 검토 필요 |
| 시스템 폰트 | 외부 웹폰트 | 폰트 요청 없이 build; 기기별 글꼴은 달라질 수 있음 |
| npm과 lockfile | pnpm 또는 Yarn | 기본 도구만으로 시작; 패키지 관리자 혼용은 잠금 불일치 위험 |

## 실무 고려사항

- `.gitignore`로 `.env*`, 빌드 결과, 의존성을 제외했습니다. ignore는 이미 추적 중인 비밀값을 제거하지 않으므로 커밋 전 검토가 계속 필요합니다. 현재 API 키나 DB 접속값은 없습니다.
- `next dev`가 `AGENTS.md`를 자동 수정해 `next.config.ts`에 공식 `agentRules: false`를 지정했습니다. 프레임워크 생성 동작도 작업 트리에 영향을 줄 수 있어 실행 후 diff 확인이 필요합니다.
- 홈 쓰기 제한은 npm 캐시를 `/tmp`로 옮겨 해결했습니다. 캐시는 지워질 수 있으므로 lockfile과 재설치 명령이 재현의 근거입니다.
- lint·typecheck·build·두 서버 브라우저 smoke는 통과했습니다. 임시 검사는 저장소 밖에서 수행했으며 지속 회귀 suite는 없습니다. 자세한 실행 결과는 같은 디렉터리의 `code-review.md`를 참조합니다.
- runtime audit은 0건이지만 전체 audit은 개발 의존성 `minimatch` 경로의 moderate 8건으로 실패했습니다. ESLint 9 지원 종료 경고도 확인했습니다. build 성공과 의존성 보안 상태는 별도 결과입니다. 호환성이 깨지는 자동 downgrade나 major override를 적용하지 않았습니다.
- 현재 확인한 것은 로컬 Linux·Chromium 범위입니다. 외부 배포, DB 연결, 다른 브라우저 동작은 미구현 또는 미검증입니다.

## 이해도 확인 (3문항 및 해설)

1. 질문: `/` 페이지의 h1과 `<html lang="ko">`는 각각 어디서 결정되나요?
   - 해설: h1은 `src/app/page.tsx`의 `Home`, html은 `src/app/layout.tsx`의 `RootLayout`에서 결정됩니다. layout의 `children`이 해당 페이지를 감쌉니다. 브라우저에서 둘 다 확인했습니다.
2. 질문: HTML에 `flex`라는 클래스가 있는데 화면이 flex 배치가 아니라면 무엇을 확인해야 하나요?
   - 해설: `globals.css`의 Tailwind import, layout의 CSS import, `next.config.ts`의 loader 및 실제 CSS 요청을 확인합니다. 클래스 문자열만으로는 적용을 증명하지 못합니다. 이번에는 `getComputedStyle(main).display`가 `flex`임을 검증했습니다.
3. 질문: build가 성공하고 runtime audit이 0건이면 전체 의존성 문제가 해결됐다고 볼 수 있나요?
   - 해설: 아닙니다. build는 산출물 생성 여부, audit은 알려진 취약점 정보를 검사합니다. 이번 전체 audit은 개발 도구 경로에서 실패했습니다. 실제 경로와 upstream 지원 범위를 확인하고 변경 후 검사를 재실행해야 합니다.
