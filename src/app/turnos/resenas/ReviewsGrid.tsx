"use client";

import { useState } from "react";
import { NoReviews, ReviewCard } from "@/components/Reviews";
import type { PublicReview } from "@/lib/domain/reviews";

const STEP = 9;

/** Todas las reseñas en grilla; se van mostrando de a 9. */
export function ReviewsGrid({ reviews }: { reviews: PublicReview[] }) {
  const [shown, setShown] = useState(STEP);
  if (reviews.length === 0) return <NoReviews />;
  const rest = reviews.length - shown;
  return (
    <div>
      <ul aria-label="Reseñas de clientas" className="columns-1 gap-4 sm:columns-2 lg:columns-3">
        {reviews.slice(0, shown).map((r) => (
          <li key={r.id} className="mb-4 break-inside-avoid animate-fade">
            <ReviewCard review={r} />
          </li>
        ))}
      </ul>
      <p className="mt-6 text-center text-[13px] text-muted" aria-live="polite">
        Mostrando {Math.min(shown, reviews.length)} de {reviews.length} reseñas
      </p>
      {rest > 0 && (
        <div className="mt-4 flex justify-center">
          <button
            type="button"
            onClick={() => setShown((n) => n + STEP)}
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-[3px] border border-espresso/25 px-7 py-3 text-[12.5px] font-semibold uppercase tracking-[0.14em] transition-colors hover:border-espresso hover:bg-paper"
          >
            Mostrar más ({Math.min(STEP, rest)}) <span aria-hidden>↓</span>
          </button>
        </div>
      )}
    </div>
  );
}
