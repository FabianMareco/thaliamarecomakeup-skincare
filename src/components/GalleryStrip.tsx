"use client";

import { useEffect, useRef, useState } from "react";
import { cx } from "./ui";

export type GalleryItem = { id: string; src: string; before?: string; title?: string; caption?: string; alt: string };

/**
 * Tira horizontal de trabajos o resultados: se desliza con el dedo (con "imán" en cada foto)
 * y en computadora tiene flechas. Las fotos con «antes» se ven en dos mitades.
 */
export function GalleryStrip({ items, dark = false, label }: { items: GalleryItem[]; dark?: boolean; label: string }) {
  const track = useRef<HTMLUListElement>(null);
  // Arranca "sin desplazamiento" (sin flechas) hasta medir en el navegador.
  const [edges, setEdges] = useState({ start: true, end: true });

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const update = () => setEdges({ start: el.scrollLeft < 8, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 8 });
    update();
    el.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      el.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  const scroll = (dir: -1 | 1) => {
    const el = track.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.85, behavior: "smooth" });
  };

  const arrow = cx(
    "inline-flex h-11 w-11 items-center justify-center rounded-[3px] border text-lg transition-colors disabled:opacity-30",
    dark ? "border-champagne/40 text-ivory hover:border-ivory" : "border-line text-ink hover:border-espresso",
  );

  return (
    <div>
      {/* Flechas solo si hay más fotos de las que entran. */}
      {items.length > 1 && !(edges.start && edges.end) && (
        <div className="mb-4 hidden justify-end gap-2 sm:flex">
          <button type="button" className={arrow} onClick={() => scroll(-1)} disabled={edges.start} aria-label="Fotos anteriores">
            ‹
          </button>
          <button type="button" className={arrow} onClick={() => scroll(1)} disabled={edges.end} aria-label="Fotos siguientes">
            ›
          </button>
        </div>
      )}
      <ul
        ref={track}
        aria-label={label}
        className="-mx-5 flex snap-x snap-mandatory scroll-px-5 gap-3 overflow-x-auto scroll-smooth px-5 pb-3 sm:scroll-px-8 [scrollbar-width:thin] sm:-mx-8 sm:gap-4 sm:px-8"
      >
        {items.map((m) => (
          <li key={m.id} className="w-[78vw] max-w-[340px] shrink-0 snap-start sm:w-[320px]">
            <figure>
              <div className={cx("relative aspect-[4/5] overflow-hidden", dark ? "bg-espresso-soft" : "bg-sand")}>
                {m.before ? (
                  <div className="grid h-full grid-cols-2 gap-px bg-ivory/60">
                    {[
                      { src: m.before, tag: "Antes" },
                      { src: m.src, tag: "Después" },
                    ].map((p) => (
                      <div key={p.tag} className="relative overflow-hidden">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={p.src} alt={`${m.alt} — ${p.tag.toLowerCase()}`} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" />
                        <span className="absolute left-2 top-2 rounded-[2px] bg-espresso/85 px-2 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-ivory">{p.tag}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={m.src} alt={m.alt} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" />
                )}
              </div>
              {(m.title || m.caption) && (
                <figcaption className="pt-3">
                  {m.title && <p className={cx("font-display text-[22px] font-medium leading-tight", dark ? "text-ivory" : "text-ink")}>{m.title}</p>}
                  {m.caption && (
                    <p className={cx("mt-1 whitespace-pre-line text-[13.5px] leading-relaxed", dark ? "text-[#d8cdc2]" : "text-muted")}>{m.caption}</p>
                  )}
                </figcaption>
              )}
            </figure>
          </li>
        ))}
      </ul>
    </div>
  );
}
