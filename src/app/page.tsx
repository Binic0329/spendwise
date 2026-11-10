import { name as packageName } from "../../package.json";
import { getProjectDisplayName } from "../lib/project-info";

export default function Home() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-6 py-16 text-slate-900">
      <section aria-labelledby="project-title" className="w-full max-w-xl space-y-4 rounded-2xl border border-slate-200 bg-white p-8">
        <p className="text-sm font-semibold text-emerald-700">개인 재무 분석 프로젝트</p>
        <h1 id="project-title" className="text-4xl font-bold tracking-tight">{getProjectDisplayName(packageName)}</h1>
        <p className="leading-7 text-slate-600">
          재무 기록과 분석을 위한 첫걸음입니다. 현재는 프로젝트의 개발 기반을 준비한 단계입니다.
        </p>
      </section>
    </main>
  );
}
