---
name: story-report
description: Spendwise의 코드 리뷰·학습 보고서와 통합 PDF를 작성하거나 갱신할 때 사용합니다. 기존 검증 근거를 읽고 고정 PDF 도구로 생성·점검하며 게시 승인을 보존합니다.
---

# Story 보고서

1. 저장소 루트의 AGENTS.md와 docs/templates/README.md를 읽습니다. 상세 문체·민감정보·코드 읽기 규칙은 해당 문서를 단일 기준으로 사용합니다.
2. 구현 파일·수용 기준·실제 검사 결과를 확인합니다. 로컬·원격 CI·과거·사용자 제공·미검증을 구분하고, 코드 작성자의 자체 검토를 독립 리뷰로 표현하지 않습니다.
3. 구현·로컬 검증이 끝나면 먼저 간단히 완료 보고합니다. Story 시작 승인을 커밋·푸시·PR 생성으로 확대하지 않습니다. 게시는 별도 사용자 승인을 기다립니다.
4. 승인받아 PR을 게시한 다음 실제 CI 결과를 확인하고 최종 보고서를 확정합니다. 외부 조회·게시·병합은 기존 승인 범위를 따릅니다. 최종 보고서 추가 커밋도 승인 범위에 포함됐는지 확인합니다. 문서 정비만 요청된 경우 새 Story나 PR을 만들지 않습니다.
5. docs/stories/<id>/code-review.md와 learning-report.md를 기존 템플릿에 맞춰 작성합니다. 핵심 코드·문법·성공과 실패·조치 필요성을 실제 근거로 설명합니다.
6. docs/templates/report-tools.md를 읽습니다. docs/templates/report.example.json 구조로 .reports/<id>.json에 PDF용 요약을 작성합니다. Markdown 두 개를 그대로 나열하지 말고 읽기 순서에 맞춰 중복을 줄입니다. 코드 source는 실제 상대 경로:줄 범위와 발췌 여부를 적습니다. 본문·코드에 비밀값·접속 문자열을 넣지 않습니다.
7. npm run report:pdf -- .reports/<id>.json 을 실행합니다. PDF 스타일을 매번 새로 만들거나 시스템 환경을 임의 변경하지 않습니다. 도구가 없으면 report-tools.md에 따라 제약을 보고합니다.
8. npm run report:check -- .reports/<id>.json .reports/Spendwise-Story-<id>-Report.pdf 를 실행합니다. 실패는 수정 후 재검사하며, 자동 점검을 완전한 시크릿 검사로 표현하지 않습니다.
9. 생성한 preview 폴더의 모든 페이지를 이미지로 열어 한글·표·코드 잘림·페이지 구분을 확인합니다. 제목과 코드 외 일반 본문의 누락·사실 관계도 직접 확인합니다.
10. PDF 링크와 확인된 결과·남은 한계를 제공합니다. PDF·HTML·로컬 JSON·미리보기는 기본적으로 커밋하지 않습니다. Markdown 보고서 반영 후 CI를 확인하되 결과 보고 자체를 반복 커밋하는 무한 순환을 만들지 않습니다. 병합과 다음 Story는 별도 지시를 기다립니다.
