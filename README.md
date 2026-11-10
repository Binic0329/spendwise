# Spendwise

개인 재무 기록·분석을 통해 autonomous AI development와 기술 학습을 실험하는 프로젝트입니다. 현재 Story 1.1의 최소 페이지와 개발 기반을 구성했습니다.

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

Vitest 단위 테스트 기반을 구성했습니다. 현재 실제 페이지 제목을 만드는 `getProjectDisplayName`의 정상 입력과 경계 입력을 검사합니다. 개발 중 반복 실행하려면 `npm test -- --watch`를 사용할 수 있습니다. 브라우저 E2E suite는 아직 없으며 Playwright는 Story 1.3에서 별도 승인 후 구성합니다. Story 1.2의 구현·검증 결과는 [코드 리뷰](docs/stories/1.2/code-review.md)와 [학습 보고서](docs/stories/1.2/learning-report.md)를 참조합니다. Story 1.1 검증 결과와 임시 브라우저 확인 절차는 [Story 1.1 코드 리뷰](docs/stories/1.1/code-review.md)에 기록했습니다.

## 설정 참고

- `src/app/page.tsx`: `/` 페이지, `layout.tsx`: 한국어 문서·metadata 및 공통 CSS.
- `globals.css`가 Tailwind를 import하고 `next.config.ts`의 공식 생성기 기반 `@tailwindcss/turbopack` loader가 CSS를 처리합니다. 현재 `dev`/`build`는 기본 Turbopack을 사용합니다. Webpack 전환은 미검증입니다.
- `agentRules: false`는 `next dev`가 프로젝트의 간결한 `AGENTS.md`에 자동 규칙을 추가하지 않게 합니다. 버전별 Next.js 문서는 설치 후 `node_modules/next/dist/docs/`에서 확인할 수 있습니다.
- 클라우드 환경의 홈 디렉터리 쓰기 제한 때문에 `.npmrc`는 npm 캐시를 `/tmp/spendwise-npm-cache`에 둡니다. 캐시는 의존성의 원본이 아니며 삭제돼도 `npm ci`로 복구합니다. `/tmp`가 없는 OS에서는 `npm --cache <쓰기 가능한 경로> ci`로 재정의합니다.
- 설치 시 공식 생성기가 선택한 ESLint 9의 지원 종료 경고가 있습니다. 현재 lint는 통과했으며, ESLint major 업그레이드는 호환성 검토가 필요합니다.

작업 범위와 승인 절차는 [AGENTS.md](AGENTS.md), 향후 계획은 [로드맵](docs/roadmap.md)을 따릅니다. 이번 Story에는 거래 기능, DB 연결, CI 및 배포 구성이 포함되지 않습니다.
