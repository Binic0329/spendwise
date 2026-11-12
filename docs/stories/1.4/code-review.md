# Story 1.4 코드 리뷰

## 구현 요약

**어떤 작업인가요?** 사람이 매번 실행하던 기본 검사 명령을 PR마다 GitHub가 실행하도록 검사표를 만들었습니다. 구현·정적 검사·로컬 명령 검증을 마쳤으며, PR과 병합 후 main의 GitHub 실행도 성공했습니다. main 병합까지 완료했습니다. 상태 갱신일은 2026년 11월 12일입니다.

**기술적으로는:** `.github/workflows/ci.yml`에 최소 CI를 정의했습니다. `main` 대상 PR과 `main` push에서 `quality` job이 설치 → lint → 타입 검사 → 단위 테스트 → build를 수행합니다. `main` push는 병합 후 기본 브랜치 검사와 배지를 위한 보완 실행입니다.

| 수용 기준 | 현재 상태·근거 |
| --- | --- |
| PR 기본 품질 검사 | workflow 이벤트·단계 구현, actionlint 정적 검사 통과; PR·병합 후 main의 `quality` 모든 단계 성공 확인 |
| Node·npm·잠금 파일 준수 | `.nvmrc`, npm 11.9.0, `npm ci`; 로컬 Node 24.22.1·npm 11.9.0 일치 |
| 실패 무시 없이 진행 | `continue-on-error`, 무조건 실행 조건, 오류 숨김 없음; 기본 step 성공 조건 사용 |
| 실행·배지·로그 문서 | README에 명령·실패 로그·초기 배지 상태와 설정 절차 기록 |
| 필수 검사 설정 확인·상태 구분 | 초기 조회에서는 보호 비활성; 이후 사용자 제공 화면에서 규칙 저장과 플랜 제한에 따른 Not enforced 확인. 실제 차단 실험은 미수행 |
| 제외 범위·후속 CI | Playwright·DB·배포·패키지 캐시 최적화 제외; DB 검사 시점과 5.1 정비를 로드맵에 반영 |

## 용어 먼저 보기

- **Workflow:** 언제 어떤 자동 작업을 실행할지 적은 파일입니다.
- **Job:** 하나의 실행 환경에서 수행할 작업 묶음입니다.
- **Step:** job 안에서 순서대로 실행하는 작업 하나입니다.
- **Runner:** job을 실제 실행하는 컴퓨터입니다. 이번 원격 대상은 Ubuntu입니다.
- **종료 코드:** 명령의 성공·실패 신호입니다. 일반적으로 0은 성공, 그 밖은 실패입니다.
- **필수 검사:** 결과가 충족돼야 병합할 수 있도록 저장소에서 지정하는 정책입니다. workflow 작성과 별개입니다.

## 자체 리뷰 발견 사항

workflow 전체와 `.nvmrc`, `package.json`, lockfile, 실행 문서의 일치 여부를 검토했습니다. **이 범위에서 확정한 구현 결함은 없습니다.** 자체 검토이며 독립 리뷰는 아닙니다. 아래는 현재 남아 있는 검증·운영 제약입니다.

| 심각도·성격 | 위치 | 문제·제약 | 영향 | 제안·시점 |
| --- | --- | --- | --- | --- |
| 후속 설정 · 운영 제약 | `main` 저장소 정책 | 사용자 제공 화면에서 보호 규칙이 플랜 제한으로 강제 적용되지 않습니다. | CI가 실패해도 강제 병합 차단을 보장하지 않습니다. | 현재는 `quality` 성공을 직접 확인하고 병합합니다. 강제 차단이 필요할 때 지원 플랜과 실제 적용·우회 범위를 확인합니다. |
| 유지보수 · 버전 일치 | `ci.yml:28–35`, `package.json` | Node는 파일을 참조하고 npm은 workflow에 정확 버전을 적습니다. | packageManager만 바꾸면 npm 버전이 어긋날 수 있습니다. | 버전 정책 변경 시 workflow와 packageManager를 함께 수정합니다. 현재 일치 확인했습니다. |

## 변경 파일과 목적

| 파일 | 목적 | 핵심 설정 |
| --- | --- | --- |
| `.github/workflows/ci.yml` | 최소 CI 정의 | `on`, `permissions`, `jobs.quality.steps` |
| `README.md` | 상태 배지, 로컬 명령, 로그와 필수 검사 안내 | CI 절 |
| `docs/roadmap.md` | 신규 1.4·전체 14개·5.1 확장 재정의 | DB CI 시점·거래일 날짜 보존 명시, 1.3 병합 상태 정정 |
| `docs/stories/1.4/*.md` | 구현·학습 근거 | 검증 수준과 후속 행동 구분 |

앱 코드·의존성·버전 조건·기존 E2E 설정은 바꾸지 않았습니다. Story 2.1은 시작하지 않았습니다.

## 주요 코드와 실행 흐름

이 코드는 PR의 병합 대상이 main일 때 또는 main에 변경이 반영됐을 때 실행합니다.

출처: `.github/workflows/ci.yml:3–7` (원문 발췌).

```yaml
on:
  pull_request:
    branches: [main]
  push:
    branches: [main]
```

이 단계들은 같은 runner에서 앞 단계 성공 후 순서대로 실행합니다.

출처: `.github/workflows/ci.yml:37–50` (원문 발췌).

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

PR/main push → runner 준비 → checkout → Node/npm 준비 → 위 5단계 → job 결과입니다. 오류를 무시하는 옵션이나 `always()`를 넣지 않았으므로 일반 단계의 기본 성공 조건을 사용합니다. 원격 실패 전파는 GitHub 규칙에 따른 설명이며 실제 실패 PR을 만들어 관찰한 기록은 아닙니다.

## 설계 결정과 대안

| 선택 | 이유 | 대안·tradeoff |
| --- | --- | --- |
| 한 job·분리된 단계 | 실행 순서와 실패 위치를 명확히 합니다. | 병렬 job보다 시간이 길 수 있으나 초기 설정이 단순합니다. |
| `ubuntu-24.04`, 15분 제한 | 실행 OS와 상한을 명시합니다. | Windows/macOS 호환성은 별도 검사입니다. |
| 공식 Actions의 전체 SHA 고정 | 가변 태그 이동으로 실행 코드가 바뀌는 것을 줄입니다. | 업데이트 때 참조를 검토·갱신해야 합니다. |
| 읽기 권한·인증정보 비보존 | push·PR 작성 권한이 없는 검사 job으로 구성합니다. | 테스트할 PR 코드와 설치 스크립트는 여전히 실행되므로 모든 보안을 보장하지는 않습니다. |
| npm 캐시 복원·저장 비활성화 | 최소 CI 범위를 유지합니다. | 다운로드 시간이 늘 수 있습니다. Node 배포본·명령 자체의 내부 캐시까지 모두 없앤다는 뜻은 아닙니다. |
| PR와 main push | PR 사전 검사와 병합 후 main 상태를 구분합니다. | 병합 시 별도 실행 비용이 듭니다. |

## 테스트 결과와 한계

2026년 11월 11일, 프로젝트 루트의 Linux 클라우드 환경에서 직접 검사했습니다. Node.js 24.22.1, npm 11.9.0입니다.

| 명령·작업 | 결과 | 근거·범위 |
| --- | --- | --- |
| `npm ci` | 통과 | exit 0, 394 packages; ESLint 지원 종료 경고 잔존 |
| `npm run lint` | 통과 | exit 0, 진단 없음 |
| `npm run typecheck` | 통과 | exit 0; route 타입 생성·TypeScript 검사 |
| `npm test` | 통과 | 1개 파일·6건 통과, 실패 0·건너뜀 0 |
| `npm run build` | 통과 | exit 0; `/`, `/_not-found` 정적 생성 |
| actionlint 1.7.12 | 통과 | workflow 구문·Actions 표현식/구성의 정적 검사 exit 0 |
| YAML 구조·프로젝트 일치 검사 | 통과 | PR/main 필터, 읽기 권한, 실행 순서, npm 일치, 전체 SHA, 제외 범위·실패 무시 옵션 없음 확인 |
| GitHub main 초기 상태 조회 | 과거 기록 | 구현 당시 보호 비활성·필수 검사 없음; 이후 상태는 아래 사용자 제공 화면 기록과 구분합니다. |
| PR·병합 후 main의 GitHub runner | 성공 확인 | 11월 12일 GitHub API로 두 실행의 `quality`와 checkout·Node/npm 준비·설치·lint·타입 검사·단위 테스트·build 단계 success 확인 |
| Story 1.4 main 병합 | 완료 확인 | 11월 12일 GitHub API에서 merged 상태와 로컬 main의 병합 이력 확인 |
| 보호 규칙의 현재 적용 여부 | 사용자 제공 기록 | 규칙 저장 후 화면에 Not enforced와 비공개 저장소 플랜 제한 안내 표시; 이번에는 설정 API 재조회·변경 없음 |
| 의도적인 원격 실패 PR | 미실행 | 실패 전파 설명은 workflow 기본 동작에 근거하며 실제 실패 실험은 하지 않았습니다. |
| 보호 정책 변경·실제 병합 차단 | 미실행 | 설정은 사용자가 수행했습니다. 제공 화면에서 플랜 제한은 확인했으나 실제 병합 차단은 검증하지 않았습니다. |
| Playwright·DB·Windows | 미실행 | 이번 최소 CI 범위 밖입니다. |

NEXT_TELEMETRY_DISABLED=1을 적용한 로컬 설치·검사 순서가 성공했습니다. GitHub의 checkout/setup-node 동작과 `npm install --global npm@11.9.0`은 로컬에서 재현한 것으로 세지 않습니다. 현재 로컬 버전이 이미 일치해 전역 도구를 바꾸지 않았습니다. actionlint는 공식 배포 바이너리와 공개 SHA-256을 대조한 뒤 실행했고, 공식 Actions의 v7 참조 및 action.yml 입력을 확인했습니다.

검증용 신규 테스트 파일이나 앱 로직은 추가하지 않았습니다. 11월 12일 갱신에서는 로컬 명령·audit을 재실행하지 않고 GitHub API의 실제 실행 결과를 확인했습니다. PR 실행과 병합 후 main 실행은 모두 성공했습니다. 단위 테스트 6건은 위 로컬 실행의 수치이며 원격 실행의 상세 테스트 수를 별도로 집계한 값은 아닙니다.

## 경고·수치별 조치

| 항목 | 조치 시점 | 이유·행동 |
| --- | --- | --- |
| 원격 CI 성공 | 참고·이후 PR마다 확인 | PR과 병합 후 main에서 모든 단계 성공을 확인했습니다. 이후 변경도 각 실행 결과를 확인합니다. |
| 보호 규칙 강제 적용 안 됨 | 현재는 수동 확인 | 사용자 화면에서 플랜 제한을 확인했습니다. 병합 전 `quality` 성공을 직접 확인하며, 강제 차단이 필요할 때 플랜·적용 여부를 검토합니다. |
| ESLint 지원 종료 | 후속 유지보수 | 설치·lint 실패는 아니지만 지원 업데이트를 받지 못하므로 호환 업그레이드를 검토합니다. |
| 기존 개발 의존성 취약점 | 후속 보안 검토 | 이번에는 의존성 변경·독립 audit 재검사를 하지 않았습니다. 이전 Story의 moderate 7건을 이번 신규 측정값으로 반복하지 않습니다. |

## 놓치기 쉬운 부분

- CI는 현재 선택한 검사만 실행합니다. 브라우저·DB·실제 배포나 모든 보안을 보장하지 않습니다.
- 규칙을 저장해도 강제 적용되지 않을 수 있습니다. 이번 플랜 제한은 사용자 제공 화면에 근거하며, 현재 설정을 API로 재조회하거나 실패 시 차단을 실험한 결과는 아닙니다.
- 실패 시 후속 검사가 건너뛰어졌다면 그 검사를 통과로 기록하면 안 됩니다.
- 필수 check 이름을 나중에 바꾸면 저장소 정책도 함께 확인해야 합니다.
- main 실행 성공은 확인했지만 비공개 저장소 배지는 열람자의 권한에 따라 표시되지 않을 수 있습니다.

## 참고한 공식 근거

- [actions/checkout](https://github.com/actions/checkout)
- [actions/setup-node](https://github.com/actions/setup-node)
- [actionlint](https://github.com/rhysd/actionlint)
- [GitHub 보호 브랜치 안내](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches)
