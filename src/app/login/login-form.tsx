"use client";

import { useState, useSyncExternalStore, type FormEvent } from "react";

const subscribeToHydration = () => () => {};

export function LoginForm() {
  const hydrated = useSyncExternalStore(subscribeToHydration, () => true, () => false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!hydrated || pending) return;
    const form = new FormData(event.currentTarget);
    setPending(true);
    setError("");
    try {
      const response = await fetch("/api/auth/sign-in/username", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: form.get("username"), password: form.get("password") }),
      });
      if (response.ok) {
        window.location.replace("/");
        return;
      }
      if (response.status === 429) setError("로그인 시도가 너무 많습니다. 잠시 후 다시 시도해 주세요.");
      else if (response.status >= 500) setError("로그인할 수 없습니다. 잠시 후 다시 시도해 주세요.");
      else setError("테스트 ID와 비밀번호를 확인해 주세요.");
    } catch {
      setError("로그인할 수 없습니다. 잠시 후 다시 시도해 주세요.");
    }
    setPending(false);
  }

  return (
    <form method="post" onSubmit={signIn} className="space-y-4">
      <fieldset disabled={!hydrated || pending} className="space-y-4">
        <div>
          <label htmlFor="username" className="mb-1.5 block text-sm font-medium text-secondary">테스트 ID</label>
          <input id="username" name="username" autoComplete="username" required maxLength={30} className="control block w-full" />
        </div>
        <div>
          <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-secondary">비밀번호</label>
          <input id="password" name="password" type="password" autoComplete="current-password" required maxLength={128} className="control block w-full" />
        </div>
        <button type="submit" className="button button-primary w-full">{pending ? "로그인 중…" : "로그인"}</button>
      </fieldset>
      {error && <p role="alert" className="feedback feedback-danger">{error}</p>}
    </form>
  );
}
