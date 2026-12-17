"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Category } from "../generated/prisma/enums";
import { categoryLabels } from "../lib/transactions/labels";

const listId = "category-options";
const optionId = (category: Category) => `${listId}-${category.toLowerCase()}`;

const categoryIconPaths = {
  FOOD: "M4 3v6a3 3 0 0 0 6 0V3M7 3v18M19 21V3c-2 1-4 4-4 8v2h4",
  TRANSPORT: "M4 17V8a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v9a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1Zm0-5h16M6 18v2m12-2v2M8 15h.01M16 15h.01",
  HOUSING: "m3 10 9-7 9 7v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V10Zm6 11v-7h6v7",
  SHOPPING: "M3 4h2l2.3 11.5a2 2 0 0 0 2 1.5h7.9a2 2 0 0 0 2-1.5L21 8H6M10 21h.01M17 21h.01",
  HEALTH: "M20.8 8.6c0 4.6-8.8 10.4-8.8 10.4S3.2 13.2 3.2 8.6A4.6 4.6 0 0 1 12 6.8a4.6 4.6 0 0 1 8.8 1.8ZM6 11h3l1.5-2.5 2.5 5 1.5-2.5H18",
  LEISURE: "M4 6h16v12H4zM10 9l5 3-5 3V9Z",
  SALARY: "M3 7a2 2 0 0 1 2-2h13v3M3 7v11a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2H5a2 2 0 0 1-2-2Zm18 5h-5a2 2 0 0 0 0 4h5m-5-2h.01",
  OTHER: "M5 12h.01M12 12h.01M19 12h.01",
} satisfies Record<Category, string>;

function CategoryIcon({ category }: { category: Category }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="size-4 shrink-0">
      <path d={categoryIconPaths[category]} />
    </svg>
  );
}

export function CategorySelect({ options: categories, value, disabled, invalid, onChange }: {
  /** The categories that fit the chosen type, in display order. */
  options: readonly Category[];
  value: string;
  disabled: boolean;
  invalid: boolean;
  onChange: (category: Category) => void;
}) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const listRef = useRef<HTMLUListElement>(null);
  const selectedIndex = categories.findIndex(category => category === value);
  const expanded = open && !disabled;
  const activeCategory = categories[Math.min(activeIndex, categories.length - 1)];

  useEffect(() => {
    const list = listRef.current;
    const option = list?.children[activeIndex] as HTMLElement | undefined;
    if (!list || !option) return;
    const top = option.offsetTop;
    const bottom = top + option.offsetHeight;
    if (top < list.scrollTop) list.scrollTop = top;
    if (bottom > list.scrollTop + list.clientHeight) list.scrollTop = bottom - list.clientHeight;
  }, [activeIndex, expanded]);

  function choose(category: Category) {
    onChange(category);
    setOpen(false);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    const lastIndex = categories.length - 1;
    switch (event.key) {
      case "ArrowDown":
      case "ArrowUp":
        event.preventDefault();
        if (open) {
          const step = event.key === "ArrowDown" ? 1 : -1;
          setActiveIndex(current => Math.max(0, Math.min(lastIndex, current + step)));
        } else {
          setActiveIndex(selectedIndex >= 0 ? selectedIndex : event.key === "ArrowDown" ? 0 : lastIndex);
          setOpen(true);
        }
        break;
      case "Home":
      case "End":
        event.preventDefault();
        setActiveIndex(event.key === "Home" ? 0 : lastIndex);
        setOpen(true);
        break;
      case "Enter":
      case " ":
        if (open) {
          event.preventDefault();
          if (activeCategory) choose(activeCategory);
        }
        break;
      case "Escape":
        if (open) {
          event.preventDefault();
          event.stopPropagation();
          setOpen(false);
        }
        break;
    }
  }

  return (
    <div className="relative mt-1.5">
      <input type="hidden" name="category" value={value} />
      <button
        id="category"
        type="button"
        role="combobox"
        aria-labelledby="category-label"
        aria-controls={listId}
        aria-expanded={expanded}
        aria-activedescendant={expanded && activeCategory ? optionId(activeCategory) : undefined}
        aria-required="true"
        aria-invalid={invalid || undefined}
        aria-describedby={invalid ? "category-error" : undefined}
        disabled={disabled}
        className="control category-trigger w-full"
        onBlur={() => setOpen(false)}
        onClick={event => {
          event.currentTarget.focus({ preventScroll: true });
          if (!open) setActiveIndex(Math.max(0, selectedIndex));
          setOpen(!open);
        }}
        onKeyDown={handleKeyDown}
      >
        {selectedIndex < 0 ? (
          <span className="text-muted">선택해 주세요</span>
        ) : (
          <span className="inline-flex items-center gap-2">
            <CategoryIcon category={categories[selectedIndex]} />
            {categoryLabels[categories[selectedIndex]]}
          </span>
        )}
        <span className="category-chevron" aria-hidden="true" />
      </button>

      <ul id={listId} ref={listRef} role="listbox" aria-labelledby="category-label" hidden={!expanded} className="category-options">
        {categories.map((category, index) => (
          <li
            key={category}
            id={optionId(category)}
            role="option"
            aria-selected={index === selectedIndex}
            data-active={category === activeCategory}
            className="category-option"
            onMouseDown={event => event.preventDefault()}
            onPointerMove={event => {
              if (event.pointerType === "mouse" && index !== activeIndex) setActiveIndex(index);
            }}
            onClick={() => choose(category)}
          >
            <span className="category-option-label inline-flex items-center gap-2">
              <CategoryIcon category={category} />
              {categoryLabels[category]}
            </span>
            {index === selectedIndex && <span className="text-accent" aria-hidden="true">✓</span>}
          </li>
        ))}
      </ul>
    </div>
  );
}
