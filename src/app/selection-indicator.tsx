"use client";

import { useLayoutEffect, useRef } from "react";

export function SelectionIndicator({ selected }: { selected: string | number }) {
  const indicatorRef = useRef<HTMLSpanElement>(null);
  const animationRef = useRef<Animation | null>(null);
  const previousSelection = useRef<string | number | null>(null);

  useLayoutEffect(() => {
    const indicator = indicatorRef.current;
    const navigation = indicator?.parentElement;
    const item = navigation?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!indicator || !navigation || !item) return;

    const preference = matchMedia("(prefers-reduced-motion: reduce)");

    function align(animate: boolean) {
      if (!indicator || !navigation || !item) return;
      const previous = indicator.getBoundingClientRect();
      animationRef.current?.cancel();
      indicator.style.insetInlineStart = `${item.offsetLeft}px`;
      indicator.style.insetBlockStart = `${item.offsetTop}px`;
      indicator.style.inlineSize = `${item.offsetWidth}px`;
      indicator.style.blockSize = `${item.offsetHeight}px`;
      navigation.dataset.motionReady = "";

      if (!animate || preference.matches || !previous.width || !previous.height) return;
      const next = indicator.getBoundingClientRect();
      if (!next.width || !next.height) return;
      const timing = getComputedStyle(indicator);
      animationRef.current = indicator.animate([
        { transform: `translate(${previous.x - next.x}px, ${previous.y - next.y}px) scale(${previous.width / next.width}, ${previous.height / next.height})` },
        { transform: "none" },
      ], {
        duration: Number.parseFloat(timing.getPropertyValue("--motion-slide")),
        easing: timing.getPropertyValue("--motion-ease").trim(),
      });
    }

    align(previousSelection.current !== null && previousSelection.current !== selected);
    previousSelection.current = selected;

    function snap() { align(false); }
    // The observer's first notification describes our initial measurement, not a resize.
    let width = navigation.clientWidth;
    let height = navigation.clientHeight;
    const observer = new ResizeObserver(() => {
      if (navigation.clientWidth === width && navigation.clientHeight === height) return;
      width = navigation.clientWidth;
      height = navigation.clientHeight;
      snap();
    });
    observer.observe(navigation);
    preference.addEventListener("change", snap);
    return () => {
      observer.disconnect();
      preference.removeEventListener("change", snap);
    };
  }, [selected]);

  return <span ref={indicatorRef} className="motion-nav-pill" aria-hidden="true" />;
}
