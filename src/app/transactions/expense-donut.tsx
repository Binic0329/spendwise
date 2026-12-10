"use client";

import { useId, useState } from "react";
import type { Category } from "../../generated/prisma/enums";

const categoryColors = {
  FOOD: "#B34327",
  TRANSPORT: "#356997",
  HOUSING: "#805B28",
  SHOPPING: "#855098",
  HEALTH: "#237663",
  LEISURE: "#A05B0D",
  SALARY: "#416435",
  OTHER: "#586278",
} satisfies Record<Category, string>;

const radius = 75;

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
  const active = expenses.find(({ category }) => category === selected) ?? expenses[0];
  const total = expenses.reduce((sum, { amount }) => sum + amount, BigInt(0));
  const segments: { category: Category; path: string }[] = [];
  let cumulative = BigInt(0);
  for (const { category, amount } of expenses) {
    const start = Number(cumulative) / Number(total);
    cumulative += amount;
    segments.push({ category, path: ringSegment(start, Number(cumulative) / Number(total)) });
  }

  return (
    <div role="group" aria-label="카테고리별 지출 도넛 차트" className="grid items-center gap-3 py-2 sm:grid-cols-[13rem_1fr]">
      <div className="relative mx-auto w-full max-w-52">
        <svg aria-hidden="true" viewBox="0 0 200 200" className="block w-full" fill="none">
          {segments.map(({ category, path }) => (
            <path
              key={category}
              d={path}
              stroke={categoryColors[category]}
              strokeWidth={category === active.category ? 34 : 26}
              onPointerEnter={event => {
                if (event.pointerType === "mouse") setSelected(category);
              }}
              onClick={() => setSelected(category)}
              className="cursor-pointer"
            />
          ))}
        </svg>
        <div role="status" className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-xs font-semibold text-brand-text-muted">{active.label}</span>
          <span className="max-w-[55%] break-all text-sm font-bold tabular-nums">{active.formattedAmount}</span>
          <span className="text-xs tabular-nums text-brand-text-muted">{active.formattedShare}</span>
        </div>
      </div>
      <ul className="grid grid-cols-2 gap-1">
        {expenses.map(({ category, label, formattedAmount, formattedShare }) => (
          <li key={category}>
            <button
              type="button"
              aria-pressed={active.category === category}
              aria-describedby={`${descriptionId}-${category}`}
              onFocus={() => setSelected(category)}
              onClick={() => setSelected(category)}
              className="flex min-h-11 w-full items-center gap-2 rounded-md border border-transparent px-2 text-left text-xs font-medium text-brand-text hover:bg-chart-hover focus-visible:outline-2 aria-pressed:border-brand-accent aria-pressed:bg-brand-highlight"
            >
              <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: categoryColors[category] }} />
              {label}
            </button>
            <span id={`${descriptionId}-${category}`} hidden>{formattedAmount}, {formattedShare}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
