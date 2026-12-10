"use client";

import { useId, useState } from "react";
import type { Category } from "../../generated/prisma/enums";

const radius = 75;
const chartOrder: readonly Category[] = [
  "FOOD",
  "LEISURE",
  "TRANSPORT",
  "HOUSING",
  "SHOPPING",
  "OTHER",
  "SALARY",
  "HEALTH",
];

function pointOnRing(turn: number) {
  const angle = turn * 2 * Math.PI;
  return `${100 + radius * Math.sin(angle)} ${100 - radius * Math.cos(angle)}`;
}

function ringSegment(start: number, end: number) {
  // Splitting the arc keeps a 100% share drawable even when its endpoints coincide.
  const middle = pointOnRing((start + end) / 2);
  return `M ${pointOnRing(start)} A ${radius} ${radius} 0 0 1 ${middle} A ${radius} ${radius} 0 0 1 ${pointOnRing(end)}`;
}

type Expense = {
  category: Category;
  label: string;
  amount: bigint;
  formattedAmount: string;
  formattedShare: string;
};

export function ExpenseDonut({ expenses }: { expenses: readonly Expense[] }) {
  const descriptionId = useId();
  const [selected, setSelected] = useState<Category>();

  function selectOnHover(pointerType: string, category: Category) {
    if (pointerType === "mouse") setSelected(category);
  }

  const active = expenses.find(({ category }) => category === selected) ?? expenses[0];
  const chartExpenses = [...expenses].sort((a, b) => chartOrder.indexOf(a.category) - chartOrder.indexOf(b.category));
  const total = expenses.reduce((sum, { amount }) => sum + amount, BigInt(0));
  const segments: { category: Category; path: string }[] = [];
  let cumulative = BigInt(0);
  for (const { category, amount } of chartExpenses) {
    const start = Number(cumulative) / Number(total);
    cumulative += amount;
    segments.push({ category, path: ringSegment(start, Number(cumulative) / Number(total)) });
  }

  return (
    <>
      <div role="group" aria-label="카테고리별 지출 도넛 차트" className="grid items-center gap-3 py-2 sm:max-lg:grid-cols-[13rem_minmax(0,1fr)] min-[75rem]:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <div className="relative mx-auto w-full max-w-52">
          <svg aria-hidden="true" viewBox="0 0 200 200" className="motion-chart-enter block w-full" fill="none">
            {segments.map(({ category, path }) => (
              <path
                key={category}
                d={path}
                data-category={category}
                stroke="currentColor"
                strokeWidth={category === active.category ? 34 : 26}
                onPointerEnter={event => selectOnHover(event.pointerType, category)}
                onClick={() => setSelected(category)}
                className="expense-category-color motion-donut-slice cursor-pointer"
              />
            ))}
          </svg>
          <div role="status" className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-xs font-semibold text-muted">{active.label}</span>
            <span className="max-w-[55%] wrap-anywhere text-sm font-bold tabular-nums text-expense">{active.formattedAmount}</span>
            <span className="text-xs tabular-nums text-muted">{active.formattedShare}</span>
          </div>
        </div>
        <ul className="grid grid-cols-2 gap-1">
          {chartExpenses.map(({ category, label, formattedAmount, formattedShare }) => (
            <li key={category}>
              <button
                type="button"
                aria-pressed={active.category === category}
                aria-describedby={`${descriptionId}-${category}`}
                onPointerEnter={event => selectOnHover(event.pointerType, category)}
                onFocus={() => setSelected(category)}
                onClick={() => setSelected(category)}
                className="flex min-h-11 min-w-0 w-full items-center gap-1.5 rounded-lg border border-transparent px-1.5 text-left text-sm font-medium text-secondary motion-safe:transition-colors motion-safe:duration-(--motion-hover) motion-safe:ease-(--motion-ease) hover:bg-canvas aria-pressed:border-accent aria-pressed:bg-selected aria-pressed:text-accent"
              >
                <span aria-hidden="true" data-category={category} className="expense-category-color size-2.5 shrink-0 rounded-full bg-current" />
                {label}
              </button>
              <span id={`${descriptionId}-${category}`} hidden>{formattedAmount}, {formattedShare}</span>
            </li>
          ))}
        </ul>
      </div>
      <table aria-labelledby="monthly-expenses-title" aria-describedby="monthly-expenses-rounding" className="data-table">
        <thead className="border-b border-line text-xs text-muted">
          <tr>
            <th scope="col" className="py-2 pr-2 font-medium">카테고리</th>
            <th scope="col" className="py-2 pr-2 text-right font-medium">지출 금액</th>
            <th scope="col" className="py-2 text-right font-medium">지출 비율</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {expenses.map(({ category, label, formattedAmount, formattedShare }) => (
            <tr
              key={category}
              data-category={category}
              aria-current={active.category === category ? "true" : undefined}
              className="expense-table-row cursor-pointer"
              onPointerEnter={event => selectOnHover(event.pointerType, category)}
              onClick={() => setSelected(category)}
            >
              <th scope="row" className="expense-table-category py-2 pr-2 font-bold">
                <button
                  type="button"
                  aria-pressed={active.category === category}
                  onFocus={() => setSelected(category)}
                  className="inline-flex items-center gap-2 rounded-xs text-left"
                >
                  <span aria-hidden="true" className="expense-category-color size-2 shrink-0 rounded-full bg-current" />
                  {label}
                </button>
              </th>
              <td className="py-2 pr-2 text-right font-bold wrap-anywhere tabular-nums text-expense">{formattedAmount}</td>
              <td className="py-2 text-right font-bold tabular-nums">{formattedShare}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
