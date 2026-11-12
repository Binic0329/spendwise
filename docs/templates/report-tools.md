# 보고서·PDF 생성 도구

보고서의 내용은 작성자가 실제 코드·검증 결과를 보고 작성하고, 반복되는 배치·PDF 생성·기본 점검은 아래 명령으로 처리합니다. 이 도구는 Markdown 두 보고서를 자동 요약하거나 테스트 결과를 추측하지 않습니다.

## 준비

- 프로젝트의 `npm ci`로 설치하는 Playwright를 사용합니다. 새 npm 의존성은 추가하지 않았습니다.
- 기본 브라우저는 `npx playwright install chromium`으로 준비합니다. 이미 설치한 시스템 브라우저를 쓰려면 `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH`를 지정합니다. README의 Playwright 환경 안내를 따릅니다.
- PDF 텍스트 추출·미리보기에는 Poppler의 `pdftotext`, `pdfinfo`, `pdftoppm`이 PATH에 필요합니다. Windows에서도 동일 명령이 실행되도록 별도로 준비해야 합니다. 클라우드 검증에는 기존 설치 도구를 사용했습니다.
- 본문 한글 글꼴은 Noto Sans CJK KR 또는 Windows의 Malgun Gothic, 코드 영문은 DejaVu Sans Mono 등 고정폭 글꼴을 사용합니다. 글꼴 대체는 OS마다 다르므로 새 환경에서 샘플을 다시 점검합니다.

## 실행

프로젝트 루트에서 JSON 샘플을 복사해 작성합니다. 로컬 입력·출력 위치인 `.reports/`는 Git에서 제외합니다.

```bash
npm run report:pdf -- docs/templates/report.example.json
npm run report:check -- docs/templates/report.example.json .reports/Spendwise-Story-demo-Report.pdf
npm run report:test
```

현재 클라우드에서 시스템 Chromium을 선택하는 예시입니다.

```bash
PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium npm run report:pdf -- docs/templates/report.example.json
```

Windows CMD에서는 먼저 `set PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=<설치된 실행 파일 경로>`로 설정합니다. PowerShell 실행 정책에 막히면 `npm.cmd`를 사용합니다. 경로는 본인의 환경에 맞추며 실제 홈 경로·비밀값을 보고서에 옮기지 않습니다. Windows 실행은 아직 검증하지 않았습니다.

PDF 명령의 두 번째 인자로 출력 폴더를 지정할 수 있습니다. 기본 출력은 `.reports/Spendwise-Story-<story>-Report.pdf`와 열람용 HTML입니다. 출력 폴더 밖의 자료를 자동 삭제하지 않으며 같은 이름의 산출물은 덮어씁니다. 과거 PDF는 자동 변경하지 않습니다.

## 입력 구조

`report.example.json`은 앱 검증 결과가 아닌 도구용 샘플입니다. 실제 보고서는 다음 항목을 채웁니다.

- `title`, `story`, `date`, `status`: 제목·작업 식별자·확인 날짜·실제 진행 상태입니다. 날짜는 자동으로 오늘을 넣지 않고 검증 시점에 맞춥니다.
- `sections`: 제목과 `blocks`를 갖춘 절 목록입니다.
- 블록 `text`: `text`에 본 설명·해설 등 일반 문장을 적습니다.
- 블록 `code`: `text`에 실제 코드, `source`에 `src/file.ts:10-15 · 원문 발췌`처럼 출처를 적습니다.
- 블록 `table`: 문자열 배열 `headers`와 같은 열 수를 가진 `rows`를 적습니다.
- 블록 `flow`: `steps` 문자열 배열을 적으면 화살표 흐름으로 배치합니다.

마크다운 문법과 HTML은 렌더링하지 않고 일반 텍스트로 처리합니다. 외부 이미지·스크립트·웹 폰트를 불러오지 않습니다. 제목·검증 결과·용어 → 구조와 핵심 코드 → 실제 성공·실패 → 한계·다음 행동 순서로 편집합니다. 분량과 본문 정확성은 작성자가 판단합니다.

## 점검 범위와 한계

`report:check`는 PDF 텍스트에서 제목·절 제목·코드가 유지되는지 확인하고 각 페이지 PNG를 생성합니다. 코드 비교는 줄바꿈·공백을 제외하므로 들여쓰기·시각적 정렬은 직접 확인해야 합니다. 한글·따옴표·하이픈의 다른 문자 변환은 코드 비교로 발견할 수 있습니다.

DB 접속 문자열, 일부 키 형식·비밀번호 대입, 내부 절대 경로·IP, URL·PR 식별자·전체 커밋 해시를 기본 패턴으로 거부합니다. 의심 값은 오류에 출력하지 않습니다. 정상 설명이 걸릴 수 있으며 짧은 커밋 해시·새로운 키 형식·개인정보 등은 놓칠 수 있습니다. 우회하거나 무조건 통과시키지 말고 로컬에서 검토·수정합니다. PDF Author 메타데이터가 있으면 거부합니다.

이는 완전한 시크릿 스캐너·사실 검증·레이아웃 검사가 아닙니다. 두 Markdown 보고서의 민감정보 검토도 별도로 필요합니다. 파일 공유 전 입력 JSON과 최종 PDF를 함께 확인합니다.

작성·승인 절차는 [작성 지침](README.md)과 저장소의 AGENTS.md를 따르며, 보고서 전용 skill은 `.agents/skills/story-report/SKILL.md`에 있습니다. Codex는 새 세션에서 skill 발견 여부를 확인하고, 다른 도구는 저장소 skill 지원 방식에 따라 등록하거나 해당 파일을 직접 읽게 합니다.
