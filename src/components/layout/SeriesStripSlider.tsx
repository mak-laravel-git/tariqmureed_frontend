"use client";

import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";

import Link from "@/components/ui/Link";
import type { CompetitionRef } from "@/lib/api/types";
import { cn } from "@/lib/cn";

/** Featured series chips: click-drag (or swipe) to reveal the rest — no arrow buttons. */
export function SeriesStripSlider({ series }: { series: CompetitionRef[] }) {
  const track = useRef<HTMLDivElement>(null);
  const drag = useRef<{ pointerId: number; startX: number; startScroll: number; moved: boolean } | null>(null);
  const suppressClick = useRef(false);
  const [dragging, setDragging] = useState(false);
  const [canScroll, setCanScroll] = useState(false);

  const measure = useCallback(() => {
    const element = track.current;
    if (!element) return;
    setCanScroll(element.scrollWidth > element.clientWidth + 2);
  }, []);

  useEffect(() => {
    const element = track.current;
    if (!element) return;

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [measure, series.length]);

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    const element = track.current;
    suppressClick.current = false;
    // Only the left mouse button drags; touch screens swipe natively.
    if (!element || !canScroll || event.pointerType !== "mouse" || event.button !== 0) return;

    drag.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startScroll: element.scrollLeft,
      moved: false,
    };
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const element = track.current;
    const state = drag.current;
    if (!element || !state || state.pointerId !== event.pointerId) return;

    // The button was released outside the strip.
    if (!(event.buttons & 1)) {
      drag.current = null;
      return;
    }

    const delta = event.clientX - state.startX;
    if (!state.moved) {
      if (Math.abs(delta) <= 4) return;

      // Capture only once it really is a drag: capturing on press would take the click away from the link.
      state.moved = true;
      element.setPointerCapture(event.pointerId);
      setDragging(true);
    }
    element.scrollLeft = state.startScroll - delta;
  };

  const endDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    const element = track.current;
    const state = drag.current;
    if (!element || !state || state.pointerId !== event.pointerId) return;

    if (state.moved) {
      suppressClick.current = true;
    }
    if (element.hasPointerCapture(event.pointerId)) {
      element.releasePointerCapture(event.pointerId);
    }
    drag.current = null;
    setDragging(false);
  };

  // After a drag, block the accidental click that would open a series link.
  const onClickCapture = (event: React.MouseEvent<HTMLDivElement>) => {
    if (!suppressClick.current) return;
    suppressClick.current = false;
    event.preventDefault();
    event.stopPropagation();
  };

  return (
    <div className="relative min-w-0 flex-1">
      <div
        ref={track}
        role="navigation"
        aria-label="Featured series"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onClickCapture={onClickCapture}
        className={cn(
          "flex items-center gap-2 overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
          canScroll && "cursor-grab select-none active:cursor-grabbing",
          dragging && "cursor-grabbing",
        )}
      >
        {series.map((item) => (
          <Link
            key={item.slug}
            href={`/series/${item.slug}`}
            draggable={false}
            className="shrink-0 rounded-[4px] border border-line bg-white px-3 py-1 text-[12.5px] leading-[18.75px] font-bold whitespace-nowrap text-charade transition-colors hover:border-ink"
          >
            {item.name}
          </Link>
        ))}

        <Link
          href="/series"
          draggable={false}
          className="shrink-0 pl-2 pr-1 text-[12.5px] leading-[18.75px] font-bold whitespace-nowrap text-ink hover:underline"
        >
          All series →
        </Link>
      </div>

      {canScroll && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-surface to-transparent sm:w-10"
        />
      )}
    </div>
  );
}
