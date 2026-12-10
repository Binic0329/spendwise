"use client";

import { useId, useRef, useState, type CSSProperties } from "react";

const won = new Intl.NumberFormat("ko-KR");
const zero = BigInt(0);
const bars = [
  { key: "income", label: "수입", color: "text-income" },
  { key: "expense", label: "지출", color: "text-expense" },
] as const;

type Day = { date: string; income: bigint; expense: bigint };

export function DailyTrendsChart({ days, upperTick }: { days: Day[]; upperTick: bigint }) {
  const keyboardHintId = useId();
  const dateButtons = useRef<Array<HTMLButtonElement | null>>([]);
  const today = days[days.length - 1];
  const [selectedDate, setSelectedDate] = useState(today.date);
  const [hoveredDate, setHoveredDate] = useState<string>();
  const activeDay = days.find(day => day.date === (hoveredDate ?? selectedDate)) ?? today;
  const ticks = upperTick > zero ? [upperTick, upperTick / BigInt(2), zero] : [zero];
  const tickAlignment = upperTick > zero ? "justify-between" : "justify-end";

  return (
    <div className="px-4 pt-4 pb-4 sm:px-6 sm:pt-5">
      <div className="mb-4 flex flex-wrap items-baseline gap-x-4 gap-y-1 rounded-lg bg-canvas px-3 py-2.5 text-sm tabular-nums">
        <time dateTime={activeDay.date} className="font-semibold">{activeDay.date}</time>
        <span className="text-income">수입 <strong>{won.format(activeDay.income)}원</strong></span>
        <span className="text-expense">지출 <strong>{won.format(activeDay.expense)}원</strong></span>
      </div>
      <p id={keyboardHintId} className="sr-only">왼쪽과 오른쪽 방향키로 날짜를 이동합니다.</p>
      <div className="overflow-x-auto" role="group" aria-label="날짜별 수입·지출 막대그래프" aria-describedby={keyboardHintId}>
        <div className={`flex items-end gap-2 ${days.length === 30 ? "min-w-[40rem]" : ""}`}>
          <div aria-hidden="true" className={`mb-7 flex h-44 shrink-0 flex-col text-right text-xs tabular-nums text-muted sm:h-56 sm:text-xs ${tickAlignment}`}>
            {ticks.map(tick => <span key={tick}>{won.format(tick)}원</span>)}
          </div>
          <div className="relative grid min-w-0 flex-1" style={{ gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))` }}>
            <div aria-hidden="true" className={`pointer-events-none absolute inset-x-0 top-0 bottom-7 flex flex-col ${tickAlignment}`}>
              {ticks.map(tick => <div key={tick} className={`h-px ${tick === zero ? "bg-chart-baseline" : "bg-chart-gridline"}`} />)}
            </div>
            {days.map((day, index) => {
              const isToday = day.date === today.date;
              const isActive = day.date === activeDay.date;
              const isSelected = day.date === selectedDate;
              return (
                <button
                  key={day.date}
                  type="button"
                  aria-label={`${day.date}${isToday ? " 오늘" : ""}, 수입 ${won.format(day.income)}원, 지출 ${won.format(day.expense)}원`}
                  ref={element => { dateButtons.current[index] = element; }}
                  aria-pressed={isSelected}
                  tabIndex={isSelected ? 0 : -1}
                  style={{ "--bar-delay": `${Math.min(index, 7) * 12}ms` } as CSSProperties}
                  onKeyDown={event => {
                    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
                    event.preventDefault();
                    const direction = event.key === "ArrowLeft" ? -1 : 1;
                    dateButtons.current[index + direction]?.focus();
                  }}
                  onClick={() => setSelectedDate(day.date)}
                  onFocus={() => {
                    setHoveredDate(undefined);
                    setSelectedDate(day.date);
                  }}
                  onPointerEnter={event => {
                    if (event.pointerType === "mouse") setHoveredDate(day.date);
                  }}
                  onPointerLeave={() => setHoveredDate(undefined)}
                  className="relative flex min-w-0 cursor-pointer flex-col items-center rounded-sm focus-visible:z-10 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
                >
                  <span className={`flex h-44 w-full items-end justify-center gap-px px-0.5 motion-safe:transition-colors motion-safe:duration-(--motion-hover) motion-safe:ease-(--motion-ease) sm:h-56 sm:gap-0.5 ${isToday ? "bg-selected" : isActive ? "bg-canvas" : ""}`}>
                    {bars.map(({ key, label, color }) => (
                      <span
                        key={key}
                        title={`${day.date} ${label} ${won.format(day[key])}원`}
                        className={`daily-trends-bar w-full max-w-5 rounded-t-sm ${color}`}
                        style={{ height: upperTick === zero ? 0 : `${Number(day[key]) / Number(upperTick) * 100}%` }}
                      />
                    ))}
                  </span>
                  <span className={`h-7 pt-2 text-xs whitespace-nowrap tabular-nums ${isToday || isActive ? "font-semibold text-accent" : "text-muted"}`}>
                    {isToday ? "오늘" : (days.length === 7 || index % 5 === 0) && day.date.slice(5).replace("-", "/")}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
      {days.length === 30 && <p className="mt-2 text-xs text-muted lg:hidden">차트를 좌우로 밀어 날짜를 확인할 수 있습니다.</p>}
    </div>
  );
}
