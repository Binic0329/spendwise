"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

const messages = {
  created: "거래를 저장했습니다.",
  edited: "거래를 수정했습니다.",
  deleted: "거래를 삭제했습니다.",
} as const;

/** How long a notice stays before it closes by itself. A notice with a link stays longer. */
export const NOTICE_DURATION_MS = 5000;
export const NOTICE_WITH_LINK_DURATION_MS = 10000;

type Notice = { message: string; movedTo?: string };

// The notice cookie is cleared as soon as it is read, so a reload doesn't show it again. The
// router can still mount the list a second time right after opening it (for example when it
// refreshes a list it had cached). Keeping the notice here for a short while lets that second
// mount show it too. A reload starts with this empty.
let recentNotice: { month: string; notice: Notice; until: number } | undefined;

export function TransactionNotice({ cookieName, month }: { cookieName: string; month: string }) {
  const [notice, setNotice] = useState<Notice>();
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const prefix = `${cookieName}=`;
    const frame = requestAnimationFrame(() => {
      const cookie = document.cookie.split(";").map(entry => entry.trim()).find(entry => entry.startsWith(prefix));
      if (!cookie) {
        if (recentNotice?.month === month && Date.now() < recentNotice.until) setNotice(recentNotice.notice);
        return;
      }
      const [kind, targetMonth, movedTo] = cookie.slice(prefix.length).split(".");
      if (targetMonth && targetMonth !== month) return;
      if (kind !== "created" && kind !== "edited" && kind !== "deleted") return;

      document.cookie = `${prefix}; Max-Age=0; Path=/transactions; SameSite=Lax`;
      const next = { message: messages[kind], movedTo: /^\d{4}-\d{2}$/.test(movedTo ?? "") ? movedTo : undefined };
      recentNotice = { month, notice: next, until: Date.now() + 2000 };
      setNotice(next);
    });
    return () => cancelAnimationFrame(frame);
  }, [cookieName, month]);

  useEffect(() => {
    // Close by itself so the notice does not keep covering the list, but not while it is being used.
    if (!notice || paused) return;
    const timer = setTimeout(() => setNotice(undefined), notice.movedTo ? NOTICE_WITH_LINK_DURATION_MS : NOTICE_DURATION_MS);
    return () => clearTimeout(timer);
  }, [notice, paused]);

  return (
    <div role="status" className="motion-notice-position">
      {notice && (
        <div
          className="panel motion-notice motion-reveal"
          onPointerEnter={() => setPaused(true)}
          onPointerLeave={() => setPaused(false)}
          onFocus={() => setPaused(true)}
          onBlur={event => {
            if (!event.currentTarget.contains(event.relatedTarget)) setPaused(false);
          }}
        >
          <div className="min-w-0 space-y-0.5">
            <p className="flex items-center gap-2 font-semibold">
              <span aria-hidden="true" className="motion-success-mark" />
              {notice.message}
            </p>
            {notice.movedTo && (
              <p className="pl-7">
                거래일이 바뀌어 {notice.movedTo} 목록으로 옮겨졌습니다.{" "}
                <Link href={`/transactions?month=${notice.movedTo}`} prefetch={false} className="font-semibold underline">
                  {notice.movedTo} 보기
                </Link>
              </p>
            )}
          </div>
          <button type="button" className="row-action shrink-0 text-success hover:bg-success-surface" onClick={() => {
              recentNotice = undefined;
              setNotice(undefined);
            }}>
            닫기
          </button>
        </div>
      )}
    </div>
  );
}
