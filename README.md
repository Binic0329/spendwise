# Spendwise

**Spendwise는 개인이 수입과 지출을 기록하는 가계부 웹 앱입니다.** 원화 거래를 직접 입력해 저장하고, 월별 목록에서 조회, 수정, 삭제할 수 있습니다. 월별 수입과 지출의 합계, 순액을 확인할 수 있습니다.

이 프로젝트에서는 사람이 요구사항과 수용 기준을 정하고, AI 에이전트가 승인된 범위에서 구현하고 검증하는 개발 방식도 실험합니다.

## 현재 기능

| 사용할 수 있습니다 | 계획 중입니다 |
| --- | --- |
| 금액·유형·거래일·카테고리·메모를 입력해 수입과 지출을 저장합니다. | 카테고리별 지출 도넛 차트 (4.4) |
| 입력 오류를 항목별로 표시하고, 저장에 실패하면 입력값을 유지합니다. | 전월 대비 수입·지출 비교 (4.5) |
| 월별 목록에서 거래를 조회·수정·삭제하고 수입 합계, 지출 합계, 순액을 확인합니다. | Vercel 배포 준비와 운영 절차 (5.1) |
| 카테고리별 지출 금액과 전체 지출 대비 비율을 확인합니다. | |
| 오늘을 포함한 최근 7일·30일의 날짜별 수입과 지출을 막대그래프와 표로 확인합니다. | |

카테고리별 지출 비율은 선택한 달의 총지출을 기준으로 각 행을 소수점 첫째 자리까지 반올림합니다. 표시된 비율의 합은 100%와 다를 수 있습니다. 지출이 없는 달에는 빈 상태를 표시합니다.

로컬 단일 사용자와 원화 거래를 기준으로 개발하고 있습니다. 분석 Story 4.3~4.5를 순서대로 검증한 뒤, 추가 기능과 배포 준비 착수 여부를 다시 논의합니다. [로드맵](docs/roadmap.md)

### 거래 저장 예시

아래 JSON을 `POST /api/transactions`로 보내면 거래를 저장하고, `201 Created`와 함께 저장된 거래의 ID와 입력값을 반환합니다. [API 요청·응답 계약](docs/api/transactions.md)

```json
{
  "type": "EXPENSE",
  "amount": 12500,
  "date": "2026-11-21",
  "category": "FOOD",
  "memo": "점심"
}
```

## 기술 스택

Next.js 16 · React 19 · TypeScript · Tailwind CSS 4 · PostgreSQL 17 · Prisma 7 · Vitest · Playwright · GitHub Actions

## AI 에이전트와 개발하는 방식

1. 사람이 작업 하나의 수용 기준과 범위를 승인합니다. 에이전트는 그 범위에서 구현하고 검증합니다. 커밋·푸시·PR 생성·병합도 작업별 승인에 따릅니다. [에이전트 작업 규칙](AGENTS.md)
2. 자동 테스트로 정해진 동작을 확인하고, 코드 리뷰로 테스트가 놓친 경우를 찾습니다. 거래 입력 화면 리뷰에서는 JavaScript가 실행되기 전 폼을 제출하면 거래 정보가 URL에 들어가는 문제를 발견해, 폼을 비활성화하고 회귀 테스트를 추가했습니다. [거래 입력 화면 PR](https://github.com/Binic0329/spendwise/pull/10)
3. 코드 리뷰에는 변경과 검증 근거를, 학습 보고서에는 설계 판단과 배운 점을 기록합니다. [거래 API 코드 리뷰](docs/stories/2.2/code-review.md) · [거래 API 학습 보고서](docs/stories/2.2/learning-report.md)

GitHub Actions는 PR과 `main`에서 lint, 타입 검사, 단위 테스트, PostgreSQL 통합 테스트, 빌드, 실제 DB 저장·조회 브라우저 테스트를 실행합니다. Actions 버전은 커밋 SHA로 고정하고 저장소 권한은 읽기로 제한합니다. [개발·검증 안내](docs/development.md)

## 빠른 시작

Node.js **24.22.1**, npm **12.2.3** 기준입니다. 저장소 루트에서 실행합니다.

```bash
npm ci
npm run dev
```

브라우저에서 [http://localhost:3000](http://localhost:3000)을 엽니다. 설치 중 Prisma Client가 자동 생성됩니다. 화면과 입력 검증은 DB 없이 확인할 수 있으며, 실제 저장에는 PostgreSQL 설정이 필요합니다. [로컬 DB 설정](docs/database.md)

## 상세 문서

- [개발·검증 안내](docs/development.md) — 테스트, CI, 병합 보호, Chromium 실행과 문제 해결
- [DB 개발 안내](docs/database.md) · [거래 API 계약](docs/api/transactions.md)
- [로드맵](docs/roadmap.md) · [작업 규칙](AGENTS.md) · [보고서 작성 지침](docs/templates/README.md)
