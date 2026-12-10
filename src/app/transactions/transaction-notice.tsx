"use client";

import { useEffect, useState } from "react";

const messages = {
  edited: "거래를 수정했습니다.",
  deleted: "거래를 삭제했습니다.",
} as const;

export function TransactionNotice({ cookieName, month }: { cookieName: string; month: string }) {
  const [message, setMessage] = useState<string>();

  useEffect(() => {
    const prefix = `${cookieName}=`;
    const frame = requestAnimationFrame(() => {
      const cookie = document.cookie.split(";").map(entry => entry.trim()).find(entry => entry.startsWith(prefix));
      if (!cookie) return;
      const [kind, targetMonth] = cookie.slice(prefix.length).split(".");
      if (targetMonth && targetMonth !== month) return;
      if (kind !== "edited" && kind !== "deleted") return;

      document.cookie = `${prefix}; Max-Age=0; Path=/transactions; SameSite=Lax`;
      setMessage(messages[kind]);
    });
    return () => cancelAnimationFrame(frame);
  }, [cookieName, month]);

  return (
    <div role="status" className="motion-notice-position">
      {message && (
        <div className="panel motion-notice motion-reveal">
          <p className="flex items-center gap-2 font-semibold">
            <span aria-hidden="true" className="motion-success-mark" />
            {message}
          </p>
          <button type="button" className="row-action text-success hover:bg-success-surface" onClick={() => setMessage(undefined)}>
            닫기
          </button>
        </div>
      )}
    </div>
  );
}
