# Story 1.2 코드 리뷰

## 구현 요약

**본 설명:** Vitest를 사용해 브라우저·DB 없이 실행하는 단위 테스트 기반을 구성했습니다. `npm test`는 한 번 실행하고 종료합니다. 실제 페이지 제목 생성 로직의 정상·경계 입력을 검사합니다.

**쉽게 이해하기:** 화면을 매번 열어보지 않아도, 입력을 넣었을 때 코드가 약속한 답을 내는지 반복 확인하는 검사 도구입니다. 화면 전체를 검증하는 것은 아닙니다.

| Acceptance criteria | 구현·검증 근거 |
| --- | --- |
| Vitest 설정·비대화형 명령 | `vitest.config.mts`의 Node 환경·탐색 범위, `package.json`의 `test: vitest run` |
| 실제 페이지의 순수 로직·정상/경계 테스트 | `src/lib/project-info.ts`의 `getProjectDisplayName`, `src/app/page.tsx`의 실제 호출, `src/lib/project-info.test.ts`의 6개 사례 |
| 실제 실행 수 기록 | 테스트 파일 1개에서 6건 통과·실패 0건·건너뜀 0건을 확인했습니다. 거래 계산·DB·E2E·CI는 추가하지 않았습니다. |

## 변경 파일과 목적

| 파일 | 목적 | 핵심 심볼 |
| --- | --- | --- |
| `src/lib/project-info.ts` | 패키지 이름을 화면 제목으로 변환 | `getProjectDisplayName` |
| `src/lib/project-info.test.ts` | 정상·경계 입력 검사 | `describe`, `it.each`, `expect` |
| `src/app/page.tsx` | package 이름으로 제목 표시 | `Home`, `packageName` |
| `vitest.config.mts` | Node 환경과 테스트 탐색 범위 | `defineConfig`, `test.include` |
| `package.json`, `package-lock.json` | 테스트 명령·Vitest 개발 의존성 | `test`, `vitest` |
| `README.md`, `docs/roadmap.md` | 실행 절차·진행 상태 | Story 1.1 병합 상태 정정, Story 1.2 |
| `AGENTS.md` | 합의한 보고서 작성 방식 기록 | 통합 PDF·쉬운 해설·민감값 제외 |
| `docs/stories/1.2/*.md` | 코드 리뷰·학습 근거 | 이번 실행 결과 |

## 주요 코드

`src/lib/project-info.ts`의 전체 변환 로직입니다.

```ts
const name = packageName.trim();
return name ? name.charAt(0).toUpperCase() + name.slice(1) : "Spendwise";
```

**본 설명:** 앞뒤 공백을 제거하고 첫 글자를 대문자로 바꿉니다. 비어 있으면 기본 제목을 반환하며, 나머지 글자의 대소문자는 유지합니다. 문자열을 받는 내부 함수이며 외부 입력의 런타임 타입 검증 함수는 아닙니다.

**쉽게 이해하기:** `"  spendwise  "`는 `"Spendwise"`, `"SpendWise"`는 그대로, 빈 문자열은 `"Spendwise"`가 됩니다. 숫자 계산이나 DB 변경은 하지 않습니다.

## 요청 및 데이터 흐름

`package.json`의 `name` → `Home` → `getProjectDisplayName` → h1 텍스트입니다. 현재 패키지 이름은 `spendwise`이므로 기존 `Spendwise` 표시를 유지합니다. 정적 import를 사용하며 브라우저에서 package 파일을 요청하는 API를 만들지 않습니다.

테스트 경로는 `npm test` → `vitest run` → `src/**/*.test.ts` 탐색 → 함수를 직접 호출 → 예상 문자열 비교 → 종료 코드 반환입니다. `globals`는 활성화하지 않고 테스트 API를 명시적으로 import합니다. 브라우저·서버·DB·비밀값은 필요하지 않습니다.

## 설계 결정과 대안

| 선택 | 이유 | 대안과 tradeoff |
| --- | --- | --- |
| 실제 package 이름을 사용하는 작은 순수 함수 | 테스트용으로만 존재하는 미사용 로직을 피하고 실제 화면과 연결합니다. | 제목 하드코딩은 단순하지만 입력별 동작을 검사할 로직이 없습니다. |
| Node 환경, 명시적 API import | DOM·React 테스트 라이브러리 없이 실행합니다. | DOM 환경은 UI 테스트에 유용하지만 현재 범위에는 불필요합니다. |
| `.mts` 설정 | 설정 파일의 ESM 형식을 명확히 합니다. | `.ts`는 현재 package 형식에서 모듈 해석 경고가 발생했습니다. |
| `vitest run`, 소스 내 `.test.ts` 탐색 | 기본 실행은 대기 없이 끝나며 테스트가 없으면 실패합니다. | watch는 개발 중 반복 확인에 유용해 명시적 옵션으로 사용합니다. |
| Vitest 정확 버전·lockfile | 검증한 도구 버전을 기록합니다. | 새 버전 반영은 별도 호환성·보안 검토가 필요합니다. |

## 테스트 결과와 한계

환경: Linux, Node.js 24.22.1, npm 11.9.0. 2026년 11월 10일 프로젝트 루트에서 직접 실행했습니다. 아래 결과는 Story 1.1의 과거 검사나 사용자 PC의 전달 결과와 구분합니다.

| 실행 명령·작업 | 결과 | 근거·범위 |
| --- | --- | --- |
| `npm ci --no-fund --no-audit` 후 `npm test` | 통과 | exit 0; 재설치 391 packages, 6건 재통과; ESLint 지원 종료 경고는 잔존 |
| `npm test` | 통과 | exit 0; 파일 1개, 6건 통과·실패 0·건너뜀 0; `.mts` 변경 후 경고 없음 |
| `npm test -- --exclude src/lib/project-info.test.ts` | 의도한 실패 확인 | exit 1; `No test files found`; 실제 테스트 파일은 보존 |
| `npm run lint` | 통과 | exit 0; 진단 없음 |
| `npm run typecheck` | 통과 | exit 0; 최종 `.mts` 상태에서 재검사 |
| `npm run build` | 통과 | exit 0; `/`, `/_not-found` 정적 생성 |
| production 서버에서 `GET /` 및 HTML assertion | 통과 | HTTP 200, h1 `Spendwise`, `lang=ko`; 실제 브라우저 E2E는 아님 |
| `npm audit` | 취약점 잔존 | moderate 7건, high·critical 0건; 기존 minimatch advisory와 상위 개발 패키지 |
| `npm audit --omit=dev` | 통과 | 알려진 취약점 0건 |

전체 audit은 `GHSA-g3hv-75wg-m249` 하나와 이를 참조하는 개발 의존성을 집계한 결과입니다. 기존 lockfile 패키지 버전이 바뀌지 않았음을 비교했습니다. 새 Vitest 경로의 별도 advisory는 이번 출력에 없습니다. 실행 의존성 0건은 보안 전체를 보장하지 않습니다. 자동 업데이트는 적용하지 않았습니다.

**검사 중 발견한 사항:** 초기 `.ts` 설정에서 Vite의 향후 모듈 해석 관련 경고가 나와 `.mts`로 변경했습니다. 이름 변경과 동시에 실행 중이던 첫 타입 검사는 이전 파일을 찾지 못해 실패했습니다. 파일 상태를 확정한 뒤 다시 검사했습니다. 경고를 환경변수로 숨기지 않았습니다.

## 잠재 버그와 리뷰 포인트

- `getProjectDisplayName`은 내부 문자열 이름 표시용입니다. 일반적인 다국어 이름 변환, 외부 입력 검증 또는 모든 Unicode 조합을 보장하지 않습니다.
- 패키지 이름 변경은 화면 제목에 반영되지만 문서 metadata 제목까지 자동 변경하지 않습니다. 일반 브랜드 설정 시스템을 추가한 것은 아닙니다.
- 단위 테스트가 CSS·브라우저 표시를 보장하지는 않습니다. HTTP 확인도 실제 브라우저 E2E와 다릅니다. 지속 E2E는 Story 1.3 범위입니다.
- 테스트는 구현과 함께 작성한 자체 검증이며 독립 리뷰를 대체하지 않습니다. 회귀 검사 대상은 현재 작은 함수뿐입니다.
- 기존 개발 의존성 취약점·ESLint 지원 종료와 캐시·Node 버전 정책은 별도 검토 항목입니다. 이번에는 강제 자동 수정이나 버전 정책 변경을 하지 않았습니다.
