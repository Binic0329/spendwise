"use client";

import { useState } from "react";

export function LogoutButton() {
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  async function signOut() {
    setPending(true);
    setFailed(false);
    try {
      const response = await fetch("/api/auth/sign-out", { method: "POST" });
      if (response.ok) {
        window.location.replace("/login");
        return;
      }
    } catch {
      // The user can retry if the request was interrupted.
    }
    setFailed(true);
    setPending(false);
  }

  return (
    <div>
      <button type="button" onClick={signOut} disabled={pending} className="app-nav-link">
        {pending ? "로그아웃 중…" : "로그아웃"}
      </button>
      {failed && <p role="alert" className="text-sm text-expense">로그아웃을 다시 시도해 주세요.</p>}
    </div>
  );
}
