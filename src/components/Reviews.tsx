import Link from "next/link";
import { REVIEW_LINE_LABEL, type Review } from "@/lib/domain/reviews";
import { cx } from "./ui";

// Muro público de reseñas aprobadas por Thalia.

export function Stars({ value, className }: { value: number; className?: string }) {
  return (
    <span className={cx("inline-flex gap-0.5", className)} role="img" aria-label={`${value} de 5 estrellas`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <svg key={i} aria-hidden viewBox="0 0 20 20" className={cx("h-4 w-4", i <= value ? "fill-rosewood-dark" : "fill-champagne")}>
          <path d="M10 1.6l2.47 5.3 5.8.68-4.29 3.97 1.14 5.73L10 14.4l-5.12 2.88 1.14-5.73L1.73 7.58l5.8-.68L10 1.6z" />
        </svg>
      ))}
    </span>
  );
}

const G_ICON = (
  <svg aria-hidden viewBox="0 0 24 24" className="h-3.5 w-3.5">
    <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.2-2.1 3.5-5.1 3.5-8.8Z" />
    <path fill="#34A853" d="M12 24c3.2 0 6-1.1 7.9-2.9l-3.9-3c-1 .7-2.4 1.2-4 1.2-3.1 0-5.7-2.1-6.7-4.9h-4v3.1A12 12 0 0 0 12 24Z" />
    <path fill="#FBBC05" d="M5.3 14.4a7.2 7.2 0 0 1 0-4.7V6.6h-4a12 12 0 0 0 0 10.9l4-3.1Z" />
    <path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.3 6.6l4 3.1C6.3 6.9 8.9 4.8 12 4.8Z" />
  </svg>
);

export function ReviewsWall({ reviews, showCta = true, googleUrl }: { reviews: Review[]; showCta?: boolean; googleUrl?: string }) {
  return (
    <div>
      {reviews.length > 0 ? (
        <ul
          aria-label="Reseñas de clientas"
          className="-mx-5 flex snap-x snap-mandatory scroll-px-5 gap-3 overflow-x-auto px-5 pb-3 [scrollbar-width:thin] sm:-mx-8 sm:scroll-px-8 sm:gap-4 sm:px-8"
        >
          {reviews.map((r) => (
            <li
              key={r.id}
              className="flex w-[82vw] max-w-[360px] shrink-0 snap-start flex-col rounded-[4px] border border-line bg-paper p-6 sm:w-[340px]"
            >
              <Stars value={r.rating} />
              <blockquote className="mt-4 flex-1 whitespace-pre-line font-display text-[21px] leading-snug text-ink">“{r.text}”</blockquote>
              <p className="mt-5 flex items-center justify-between gap-3 border-t border-line pt-4 text-[13px]">
                <span>
                  <span className="font-semibold">{r.name}</span>
                  {r.line && <span className="text-muted"> · {REVIEW_LINE_LABEL[r.line]}</span>}
                </span>
                {r.source === "google" && (
                  <span className="inline-flex shrink-0 items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
                    {G_ICON} Google
                  </span>
                )}
              </p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="border-l-2 border-champagne bg-paper px-5 py-4 text-[15px] leading-relaxed text-muted">
          Todavía no hay reseñas publicadas. ¿Te atendiste con Thalia? Tu opinión ayuda a otras personas a elegir.
        </p>
      )}
      {(showCta || googleUrl) && (
        <div className="mt-6 flex flex-wrap gap-3">
          {showCta && (
            <Link
              href="/turnos/resenas#dejar-resena"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-[3px] border border-espresso/25 px-6 py-3 text-[12.5px] font-semibold uppercase tracking-[0.14em] transition-colors hover:border-espresso hover:bg-paper"
            >
              Dejá tu reseña <span aria-hidden>→</span>
            </Link>
          )}
          {googleUrl && (
            <a
              href={googleUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-12 items-center justify-center gap-2.5 rounded-[3px] px-4 py-3 text-[12.5px] font-semibold uppercase tracking-[0.14em] text-muted underline-offset-4 hover:text-ink hover:underline"
            >
              {G_ICON} Ver reseñas en Google
            </a>
          )}
        </div>
      )}
    </div>
  );
}
