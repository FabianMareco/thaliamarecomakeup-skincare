"use client";

import { useState } from "react";
import { cx } from "@/components/ui";
import { formatARS, skincareDeposit } from "@/lib/domain/money";

/**
 * Vista previa de la tarjeta del tratamiento, con el mismo diseño que en /turnos/estetica.
 * Se actualiza mientras Thalía escribe, sube la foto o mueve la intensidad (antes de guardar).
 */
export function ServiceCardPreview({
  name,
  description,
  badge,
  price,
  durationMin,
  virtual,
  imageUrl,
  opacity,
  depositAmount,
}: {
  name: string;
  description: string;
  badge: string;
  price: number;
  durationMin?: number;
  virtual: boolean;
  imageUrl?: string;
  /** 0–1. */
  opacity: number;
  depositAmount: number;
}) {
  const [open, setOpen] = useState(false);
  const m = skincareDeposit(Number.isFinite(price) && price > 0 ? price : 0, depositAmount);
  const long = description.length > 140;
  return (
    <div className="space-y-2">
      <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-muted">Vista previa · así se ve en la web</p>
      <div className="max-w-[380px]">
        <article className="relative isolate flex min-h-[300px] flex-col overflow-hidden rounded-[4px] border border-line bg-paper p-6">
          {imageUrl ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={imageUrl} alt="" className="absolute inset-0 -z-10 h-full w-full object-cover" style={{ opacity }} />
              <div aria-hidden className="absolute inset-0 -z-10 bg-linear-to-b from-paper/25 via-paper/60 to-paper/90" />
            </>
          ) : (
            <div
              aria-hidden
              className="absolute inset-0 -z-10 bg-[repeating-linear-gradient(135deg,transparent_0_14px,rgb(216_198_184/0.16)_14px_15px)]"
            />
          )}
          {(badge || virtual) && (
            <div className="mb-4 flex flex-wrap gap-2">
              {badge && (
                <span className="rounded-[2px] bg-espresso px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-[0.16em] text-ivory">{badge}</span>
              )}
              {virtual && (
                <span className="rounded-[2px] border border-espresso/30 px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-[0.16em]">
                  Online
                </span>
              )}
            </div>
          )}
          <h3 className="font-display text-[27px] font-semibold leading-[1.08]">{name || "Nombre del tratamiento"}</h3>
          {description && (
            <div className="mt-3">
              <p className={cx("whitespace-pre-line text-[14px] font-semibold leading-relaxed text-ink", !open && "line-clamp-3")}>{description}</p>
              {long && (
                <button
                  type="button"
                  onClick={() => setOpen((o) => !o)}
                  className="mt-1 py-1.5 text-[11.5px] font-bold uppercase tracking-[0.14em] text-accent hover:underline"
                >
                  {open ? "Ver menos" : "Ver más"}
                </button>
              )}
            </div>
          )}
          <div className="mt-auto flex items-end justify-between gap-3 border-t border-line pt-5">
            <div>
              <p className="font-display text-[34px] font-semibold leading-none tabular-nums">{formatARS(m.deposit + m.balance)}</p>
              <p className="mt-1.5 text-xs tracking-[0.03em] text-muted">
                {durationMin ? `${durationMin} min · ` : ""}
                {virtual ? "online" : "presencial"}
              </p>
            </div>
            <p className="text-right text-xs leading-relaxed text-muted">
              Seña {formatARS(m.deposit)}
              <br />
              Saldo {formatARS(m.balance)}
            </p>
          </div>
          <span aria-hidden className="mt-4 inline-flex items-center gap-2 text-[11.5px] font-bold uppercase tracking-[0.14em] text-ink">
            Reservar <span>→</span>
          </span>
        </article>
      </div>
      <p className="text-[11px] leading-relaxed text-muted">Los cambios se ven acá al instante; en la web, cuando tocás «Guardar».</p>
    </div>
  );
}
