"use client";

import { useId, useLayoutEffect, useRef, useState, type CSSProperties } from "react";

const won = new Intl.NumberFormat("ko-KR");
const axisNumber = new Intl.NumberFormat("ko-KR", { maximumFractionDigits: 1 });
const zero = BigInt(0);
const man = BigInt(10_000);
const eok = BigInt(100_000_000);
const bars = [
  { key: "income", label: "수입", color: "text-income" },
  { key: "expense", label: "지출", color: "text-expense" },
] as const;

type Day = { date: string; income: bigint; expense: bigint };

// 세로축 눈금은 좁은 화면에서 폭을 덜 차지하도록 만·억 단위로 줄여 표시합니다.
function axisLabel(value: bigint) {
  if (value >= eok) return `${axisNumber.format(Number(value) / Number(eok))}억원`;
  if (value >= man) return `${axisNumber.format(Number(value) / Number(man))}만원`;
  return `${won.format(value)}원`;
}

export function DailyTrendsChart({ days, upperTick }: { days: Day[]; upperTick: bigint }) {
  const keyboardHintId = useId();
  const dateButtons = useRef<Array<HTMLButtonElement | null>>([]);
  const scroller = useRef<HTMLDivElement>(null);
  const today = days[days.length - 1];
  const [selectedDate, setSelectedDate] = useState(today.date);
  const [hoveredDate, setHoveredDate] = useState<string>();
  const activeDay = days.find(day => day.date === (hoveredDate ?? selectedDate)) ?? today;
  const ticks = upperTick > zero ? [upperTick, upperTick / BigInt(2), zero] : [zero];
  // 좁은 화면에서는 최신 날짜(오늘)가 오른쪽 끝에 있으므로 처음부터 오른쪽 끝이 보이게 합니다.
  useLayoutEffect(() => {
    const element = scroller.current;
    if (element) element.scrollLeft = element.scrollWidth;
  }, [days.length]);
  const tickAlignment = upperTick > zero ? "justify-between" : "justify-end";

  return (
    <div className="px-4 pt-4 pb-4 sm:px-6 sm:pt-5">
      <div className="mb-4 grid grid-cols-2 items-baseline gap-x-4 gap-y-1 rounded-lg bg-canvas px-3 py-2.5 text-sm tabular-nums sm:grid-cols-[auto_1fr_1fr]">
        <time dateTime={activeDay.date} className="col-span-2 font-semibold sm:col-span-1">{activeDay.date}</time>
        <span className="text-income">수입 <strong>{won.format(activeDay.income)}원</strong></span>
        <span className="text-expense">지출 <strong>{won.format(activeDay.expense)}원</strong></span>
      </div>
      <p id={keyboardHintId} className="sr-only">왼쪽과 오른쪽 방향키로 날짜를 이동합니다.</p>
      <div ref={scroller} className="scroll-pl-16 overflow-x-auto" role="group" aria-label="날짜별 수입·지출 막대그래프" aria-describedby={keyboardHintId}>
        <div className={`flex items-end ${days.length === 30 ? "min-w-[40rem]" : ""}`}>
          <div aria-hidden="true" className={`sticky left-0 z-20 mb-7 flex h-44 shrink-0 flex-col bg-surface pr-2 text-right text-xs tabular-nums text-muted sm:h-56 sm:text-xs ${tickAlignment}`}>
            {ticks.map(tick => <span key={tick}>{axisLabel(tick)}</span>)}
          </div>
          <div className="relative grid min-w-0 flex-1" style={{ gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))` }}>
            <div aria-hidden="true" className={`pointer-events-none absolute inset-x-0 top-0 bottom-7 flex flex-col ${tickAlignment}`}>
              {ticks.map(tick => <div key={tick} className={`h-px ${tick === zero ? "bg-chart-baseline" : "bg-chart-gridline"}`} />)}
            </div>
            {days.map((day, index) => {
              const isToday = day.date === today.date;
              const isActive = day.date === activeDay.date;
              const isHovered = day.date === hoveredDate;
              const isSelected = day.date === selectedDate;
              // 터치 기기에는 호버가 없으므로 선택한 칸에도 배경을 깔아 어디를 눌렀는지 보여 줍니다.
              const columnTint = isToday
                ? (isHovered ? "bg-accent/15" : isSelected ? "bg-selected/50 pointer-coarse:bg-accent/15" : "bg-selected/50")
                : isHovered ? "bg-line/50" : isSelected ? "pointer-coarse:bg-line/50" : "";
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
                  <span className={`flex h-44 w-full items-end justify-center gap-px px-0.5 motion-safe:transition-colors motion-safe:duration-(--motion-hover) motion-safe:ease-(--motion-ease) sm:h-56 sm:gap-0.5 ${columnTint}`}>
                    {bars.map(({ key, label, color }) => (
                      <span
                        key={key}
                        title={`${day.date} ${label} ${won.format(day[key])}원`}
                        className={`daily-trends-bar w-full max-w-5 rounded-t-sm ${color}`}
                        style={{ height: upperTick === zero ? 0 : `${Number(day[key]) / Number(upperTick) * 100}%` }}
                      />
                    ))}
                  </span>
                  {isSelected && <span aria-hidden="true" className="absolute inset-x-0.5 bottom-7 h-0.5 translate-y-0.5 rounded-full bg-accent" />}
                  <span className={`h-7 pt-2 text-xs whitespace-nowrap tabular-nums ${isToday || isActive ? "font-semibold text-accent" : "text-muted"}`}>
                    {isToday ? "오늘" : (days.length === 7 || index % 5 === 0) && day.date.slice(5).replace("-", "/")}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
      {days.length === 30 && <p className="mt-2 text-xs text-muted lg:hidden">차트를 왼쪽으로 밀어 이전 날짜를 확인할 수 있습니다.</p>}
    </div>
  );
}
