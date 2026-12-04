# Story 1.1 — 첫 화면이 어디서 만들어지는지

## 실행 흐름

저장소 루트에서 `npm ci`로 잠금 파일의 의존성을 설치합니다. `npm run dev`로 홈을 열면 Next.js App Router가 홈 페이지를 루트 레이아웃 안에 넣습니다. 프로덕션 실행은 먼저 `npm run build`로 산출물을 만들고 `npm run start`로 띄웁니다.

아래는 Story 1.1 당시의 파일입니다. 현재 홈의 거래 입력과 목록 링크는 후속 Story에서 생겼습니다.

## 레이아웃과 페이지 코드 읽기

루트 레이아웃은 모든 페이지가 공유하는 HTML 틀입니다. `children`에는 지금 보여 줄 페이지 내용이 들어옵니다.

Story 구현 당시 발췌 · `src/app/layout.tsx` · `RootLayout` · 5~16행

```tsx
export const metadata: Metadata = {
  title: "Spendwise",
  description: "개인 재무 기록과 분석을 위한 Spendwise 프로젝트",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
```

- `metadata.title`은 브라우저 탭의 문서 제목입니다. 본문 제목은 홈의 `<h1>`에서 따로 정합니다.
- `lang="ko"`는 문서 언어를 알려 줍니다. `{children}`을 `<body>`에 넣는 부분이 공통 틀에 홈 내용을 연결합니다.

Story 구현 당시 발췌 · `src/app/page.tsx` · `Home` · 4~6행

```tsx
      <section aria-labelledby="project-title" className="w-full max-w-xl space-y-4 rounded-2xl border border-slate-200 bg-white p-8">
        <p className="text-sm font-semibold text-emerald-700">개인 재무 분석 프로젝트</p>
        <h1 id="project-title" className="text-4xl font-bold tracking-tight">Spendwise</h1>
```

홈의 `aria-labelledby`는 같은 ID의 제목을 섹션 이름으로 연결합니다. `className`의 Tailwind 클래스는 색이나 여백을 지정합니다. 화면에서 스타일을 확인하려면 HTML 응답 외에도 Chromium이 실제 계산한 스타일을 볼 수 있습니다.

## Story 1.1 당시 검증

- 임시 Chromium 검사로 개발 서버와 프로덕션 서버의 홈에서 HTTP 200, 문서 제목과 언어, 대표 스타일을 확인했습니다.
- 당시 홈 디렉터리의 npm 캐시에 쓸 수 없어 쓰기 가능한 캐시 경로를 사용했습니다. 이 문제는 브라우저 렌더링보다 앞선 설치 단계에서 발생했습니다.
- 브라우저 확인은 Chromium의 첫 화면에 한정됐습니다. 저장소에 정식 Playwright 테스트를 추가한 것은 Story 1.3입니다.

## 복기 질문

<details>
<summary>1. 브라우저 탭의 제목과 본문의 제목은 어디서 정하나요?</summary>

`metadata.title`은 탭 제목이고, 홈의 `<h1>`은 본문 제목입니다.

</details>

<details>
<summary>2. 개발 서버에서 홈이 열리면 프로덕션에서도 바로 실행할 수 있을까요?</summary>

`npm run build`가 성공해야 `npm run start`가 읽을 프로덕션 산출물이 생깁니다. 두 단계는 별도로 확인합니다.

</details>

<details>
<summary>3. HTML의 lang과 Tailwind 스타일은 무엇을 각각 바꾸나요?</summary>

`lang`은 문서 언어를 전달하고, Tailwind 클래스는 화면의 색·너비·여백 같은 스타일을 지정합니다.

</details>

## 참고 자료

- [당시 상세 학습 기록](../../stories/1.1/learning-report.md) · [당시 검증 기록](../../stories/1.1/code-review.md)
- [현재 루트 레이아웃](../../../src/app/layout.tsx) · [현재 홈 페이지](../../../src/app/page.tsx)
