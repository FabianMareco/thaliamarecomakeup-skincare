"use client";

import { useRef, useState } from "react";
import type { PublicReview } from "@/lib/domain/reviews";
import { ReviewCard } from "./Reviews";

/** Tira deslizable con todas las reseñas, con flechas para la computadora. */
export function ReviewsCarousel({ reviews }: { reviews: PublicReview[] }) {
  const ref = useRef<HTMLUListElement>(null);
  const [pos, setPos] = useState({ atStart: true, atEnd: reviews.length <= 1, index: 1 });

  function onScroll() {
    const el = ref.current;
    if (!el) return;
    const card = el.querySelector("li");
    const step = card ? card.getBoundingClientRect().width + 12 : el.clientWidth;
    setPos({
      atStart: el.scrollLeft < 8,
      atEnd: el.scrollLeft + el.clientWidth >= el.scrollWidth - 8,
      index: Math.min(reviews.length, Math.round(el.scrollLeft / step) + 1),
    });
  }
  function go(dir: 1 | -1) {
    const el = ref.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.9, behavior: "smooth" });
  }

  const arrow =
    "inline-flex h-11 w-11 items-center justify-center rounded-full border border-espresso/25 text-lg transition-colors hover:border-espresso hover:bg-paper disabled:pointer-events-none disabled:opacity-30";
  return (
    <div>
      <ul
        ref={ref}
        onScroll={onScroll}
        aria-label="Reseñas de clientas"
        className="-mx-5 flex snap-x snap-mandatory scroll-px-5 gap-3 overflow-x-auto px-5 pb-3 [scrollbar-width:thin] sm:-mx-8 sm:scroll-px-8 sm:gap-4 sm:px-8"
      >
        {reviews.map((r) => (
          <li key={r.id} className="flex w-[82vw] max-w-[360px] shrink-0 snap-start sm:w-[340px]">
            <ReviewCard review={r} clamp className="w-full" />
          </li>
        ))}
      </ul>
      {reviews.length > 1 && (
        <div className="mt-4 flex items-center justify-between gap-4">
          <p className="text-[13px] text-muted" aria-live="polite">
            {pos.index} de {reviews.length} · deslizá para ver más
          </p>
          <div className="flex gap-2">
            <button type="button" className={arrow} onClick={() => go(-1)} disabled={pos.atStart} aria-label="Reseñas anteriores">
              ←
            </button>
            <button type="button" className={arrow} onClick={() => go(1)} disabled={pos.atEnd} aria-label="Más reseñas">
              →
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
