# Story 2.2 코드 리뷰

## 구현 요약

“식비 12,000원을 저장해 주세요”라는 JSON 요청을 검사해 DB에 저장하는 API를 만들었습니다. 화면·인증·배포는 포함하지 않습니다. 사용자가 결정한 메모 500자 제한을 반영했습니다. 이전에 보존한 보고서 도구·skill도 이번 변경에 함께 포함합니다.

| 수용 기준 | 근거 |
| --- | --- |
| 생성 Route Handler의 입력 검증 | `src/app/api/transactions/route.ts`, `src/lib/transactions/validation.ts`에서 유형·금액·실제 날짜·카테고리·메모·추가 필드 검사 |
| 정상 저장·잘못된 요청 오류·무저장 | 실제 Route Handler와 테스트 DB를 연결한 통합 검사, production HTTP smoke에서 확인 |
| DB 오류 정보 비공개·테스트 DB 분리 | `handler.ts:50–52`의 일반 500 응답, 실제 DB CHECK 오류와 원본 오류 모사 검사; 전용 테스트 주소 확인 후 실행 |

## 자체 리뷰 발견 사항

Route Handler·검증기·DB Client 수명·본문 읽기·테스트·보고서 도구를 자체 검토했습니다. 이 범위에서 **확정한 결함은 없습니다.** 독립 리뷰는 아닙니다. 다음 사항은 운영 범위와 검사 한계입니다.

| 성격 | 위치 | 제약·영향 | 제안·조치 시점 |
| --- | --- | --- | --- |
| 개발 범위 | 생성 API | 인증·사용자 구분이 없고 정상 요청 반복 시 별도 거래가 생성됩니다. | 실제 데이터·공개 운영에 쓰지 않습니다. 화면 중복 제출 처리는 2.3에서 다룹니다. |
| 검증 한계 | OS·화면 | Windows·브라우저 화면 재검사는 하지 않았습니다. | 실제 PC 실행과 후속 화면 작업에서 확인합니다. |
| 진단 한계 | DB 오류 처리 | 원본 오류를 반환·기록하지 않아 상세 실패 원인을 응답에서 알 수 없습니다. | 필요 시 비밀값을 제거한 구조적 서버 진단을 별도 설계합니다. |
| 도구 한계 | 보고서 점검 | 기본 패턴·텍스트 검사는 모든 시크릿·사실·레이아웃을 검증하지 못합니다. | 파일 공유 전 내용·메타데이터·페이지를 사람이 확인합니다. |

## 변경 파일과 역할

| 파일 | 목적·핵심 심볼 |
| --- | --- |
| `src/app/api/transactions/route.ts` | POST 경로, Node runtime과 실제 저장 함수 연결 |
| `src/lib/transactions/validation.ts` | `validateTransaction`, unknown 입력의 실행 시 검사와 정규화 |
| `src/lib/transactions/handler.ts` | 본문 크기·JSON 처리, `createTransactionHandler`, 성공·오류 응답 |
| `src/lib/db.ts` | `getDatabaseClient`, 지연 생성·재사용·연결 수립 5초 제한 |
| `src/lib/transactions/*.test.ts` | 날짜·금액·메모·HTTP 계약·오류 비노출 검사 |
| `tests/integration/transaction-api.test.ts` | 실제 DB의 정상 저장·거부·제약 오류 응답 |
| `scripts/smoke-transaction-api.mjs` | production HTTP 저장·거부와 테스트 자료 정리 |
| `.agents/skills/story-report/SKILL.md`, `scripts/reports/` | 보고서 작성 절차와 고정 PDF 생성·기본 점검 |
| `docs/api/transactions.md`, `docs/database.md`, `README.md` | 입력·응답·실행 계약과 현재 상태 |

## 주요 코드와 흐름

`src/lib/transactions/handler.ts:41–49`, 원문 발췌입니다. 입력 검증에 성공한 데이터만 저장 함수에 전달하고, 응답 필드는 명시적으로 선택합니다.

```ts
const result = validateTransaction(value);
if (!result.ok) return error(400, "VALIDATION_ERROR", "입력 내용을 확인해 주세요.", result.fields);
try {
  const saved = await save(result.data);
  return Response.json({ data: {
    id: saved.id, type: saved.type, amount: saved.amount,
    date: saved.date.toISOString().slice(0, 10), category: saved.category,
    memo: saved.memo, createdAt: saved.createdAt.toISOString(),
  } }, { status: 201, headers: { "Cache-Control": "no-store" } });
```

POST → Content-Type 검사 → 실제 스트림 길이 16 KiB 제한 → UTF-8·JSON 해석 → 필드 검증 → 지연 생성한 DB Client로 저장 → 공개 필드만 201 응답입니다. 검증 실패는 DB 호출 전에 400, 큰 본문은 413, JSON이 아닌 형식은 415, 저장·설정 실패는 일반 메시지의 500입니다. 모든 응답은 no-store입니다.

## 설계 결정과 대안

| 결정 | 이유·대안과 차이 |
| --- | --- |
| 추가 검증 라이브러리 없이 작은 함수 | 현재 필드가 적어 의존성 없이 계약을 명확히 합니다. 규칙이 늘면 라이브러리·공유 스키마 전환을 검토할 수 있습니다. |
| 숫자 문자열 변환 안 함·추가 필드 거부 | 잘못된 호출을 조용히 보정하지 않고 ID·생성 시각을 서버가 통제합니다. 호출자가 정확한 JSON 계약을 따라야 합니다. |
| 날짜 문자열 왕복 확인 | Date 생성 시 자동 보정되는 존재하지 않는 날짜를 거부합니다. 응답에는 시간이 없는 날짜를 유지합니다. |
| 메모 정리 후 500 코드 포인트 | 사용자 결정입니다. null·생략·공백은 메모 없음입니다. 복합 이모지의 화면 글자 수와 코드 포인트 수는 다를 수 있습니다. |
| 저장 함수 주입 | HTTP 처리를 단위 검사하고 같은 처리기를 실제 Prisma에도 연결합니다. 실제 route 통합·HTTP 검사를 별도로 수행했습니다. |
| Client 지연 생성·재사용 | build에는 접속정보가 필요 없고 요청마다 새 pool을 만들지 않습니다. 5초는 연결 수립 대기이며 쿼리 전체 제한은 아닙니다. |

## 검사 결과와 한계

2026년 11월 13일 한국 시간, Linux 클라우드 프로젝트 루트의 Node 24.22.1·npm 11.9.0 환경에서 확인한 기록입니다. 초기 DB 연결 실패는 중지된 컨테이너 때문이었으며 다시 실행한 뒤 성공했습니다. 개발 DB로 테스트 대상을 바꾸거나 검사를 약화하지 않았습니다.

| 검사 | 결과 |
| --- | --- |
| `npm test` | 4개 파일·53건 통과, 실패 0·건너뜀 0 |
| `npm run test:db` | 2개 파일·19건 통과, 실패 0·건너뜀 0; 기존 모델 9건 + API 10건 |
| lint·typecheck·build | 모두 통과, 동적 API 경로 생성 확인 |
| production HTTP smoke | 201 응답·실제 저장값, 400 응답·추가 행 미생성 확인; 자신의 자료와 임시 서버 정리 |
| `npm run report:test` | 보고서 도구 3건 통과 |
| actionlint·문서·diff | workflow 정적 검사, 상대 링크·실제 로컬 인증값 제외·diff 확인 통과 |
| 원격 CI | PR의 quality와 서비스 준비·설치·lint·타입 검사·단위·DB migration/통합 검사·build·종료 단계 전체 success를 확인했습니다. |
| Windows·브라우저 화면·독립 리뷰 | 미실행 |

## 놓치기 쉬운 부분과 후속 조치

- 금액은 DB의 기존 단일 거래 상한을 따릅니다. 수입·지출 합계나 실제 돈 이동의 제한이 아닙니다.
- 날짜 검사에서 미래 날짜를 별도로 금지하지 않습니다. 날짜를 화면에서 로컬 시간대로 바꾸는 문제는 후속 화면 검증 범위입니다.
- 사용자 입력 메모는 데이터이며 후속 화면에서 HTML로 실행하지 않고 텍스트로 표시해야 합니다.
- 기존 개발 도구 취약점·ESLint 지원 종료는 별도 유지보수 대상입니다. 이번 작업에서 audit을 새로 측정하거나 취약점을 제거하지 않았습니다.
- 새 보고서 양식은 반복 편집 비용을 줄이지만 보고서 내용의 정확성은 작성자가 확인합니다.
- API 구현은 사용자가 main에 병합한 것을 확인했습니다. 완료 보고서와 PDF 배치 개선은 최초 병합 뒤 작성돼 별도 후속 PR로 반영합니다. 해당 PR 병합과 다음 Story는 별도 사용자 지시를 기다립니다.
