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

/**
 * A new transaction opens its list with `notice=created` in the address, so the notice is part of
 * the first draw. Edits and deletes pass theirs in a short-lived cookie set by the server action.
 */
export function TransactionNotice({ cookieName, month, created = false }: {
  cookieName: string;
  month: string;
  created?: boolean;
}) {
  const [notice, setNotice] = useState<Notice | undefined>(created ? { message: messages.created } : undefined);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (!created) return;
    // Take the notice out of the address, so a reload or a shared link doesn't show it again.
    const url = new URL(window.location.href);
    if (url.searchParams.get("notice") !== "created") return;
    url.searchParams.delete("notice");
    window.history.replaceState(window.history.state, "", url);
  }, [created]);

  useEffect(() => {
    const prefix = `${cookieName}=`;
    const frame = requestAnimationFrame(() => {
      const cookie = document.cookie.split(";").map(entry => entry.trim()).find(entry => entry.startsWith(prefix));
      if (!cookie) return;
      const [kind, targetMonth, movedTo] = cookie.slice(prefix.length).split(".");
      if (targetMonth && targetMonth !== month) return;
      if (kind !== "edited" && kind !== "deleted") return;

      document.cookie = `${prefix}; Max-Age=0; Path=/transactions; SameSite=Lax`;
      setNotice({ message: messages[kind], movedTo: /^\d{4}-\d{2}$/.test(movedTo ?? "") ? movedTo : undefined });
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
          <button type="button" className="row-action shrink-0 text-success hover:bg-success-surface" onClick={() => setNotice(undefined)}>
            닫기
          </button>
        </div>
      )}
    </div>
  );
}
