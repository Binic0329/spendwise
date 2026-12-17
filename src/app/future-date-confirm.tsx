"use client";

import { useEffect, useRef } from "react";

export { isFutureDate } from "./transaction-form-rules";

export function FutureDateConfirm({ date, today, disabled, onConfirm, onCancel }: {
  date: string;
  today: string;
  disabled: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const confirmRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    confirmRef.current?.focus();
  }, []);

  return (
    <div role="alert" className="feedback feedback-warning motion-reveal space-y-3">
      <p>
        거래일이 오늘({today})보다 뒤인 <strong className="tabular-nums">{date}</strong>입니다. 이 날짜로 저장할까요?
      </p>
      <div className="flex flex-wrap gap-2">
        <button ref={confirmRef} type="button" disabled={disabled} className="button button-primary" onClick={onConfirm}>
          이 날짜로 저장
        </button>
        <button type="button" disabled={disabled} className="button button-secondary" onClick={onCancel}>
          날짜 고치기
        </button>
      </div>
    </div>
  );
}
