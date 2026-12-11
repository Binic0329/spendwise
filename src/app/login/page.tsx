import { redirect } from "next/navigation";
import { getPilotSession } from "../../lib/pilot-session";
import { LoginForm } from "./login-form";

export default async function LoginPage() {
  if (await getPilotSession()) redirect("/");

  return (
    <main id="main-content" tabIndex={-1} className="app-page form-page">
      <h1 className="page-title mb-5">로그인</h1>
      <section aria-label="테스트 계정 로그인" className="panel panel-pad">
        <LoginForm />
      </section>
    </main>
  );
}
