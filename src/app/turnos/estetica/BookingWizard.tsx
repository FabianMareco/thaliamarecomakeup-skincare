"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { SlotPicker, type PickerDay } from "@/components/SlotPicker";
import { Alert, Button, cx, Field, Input } from "@/components/ui";
import { formatARS, skincareDeposit } from "@/lib/domain/money";
import { fmtDateStrLong } from "@/lib/domain/time";
import type { Modality } from "@/lib/domain/types";
import { bookSkincare, fetchAvailability } from "../actions";

type ServiceItem = {
  id: string;
  name: string;
  category: string;
  description?: string;
  badge?: string;
  price: number;
  durationMin?: number;
  modality: Modality;
  imageUrl?: string;
  /** 0–1, elegido por Thalía en el panel. */
  imageOpacity?: number;
};

type Step = "service" | "slot" | "data" | "confirm";

export function BookingWizard({
  services,
  depositAmount,
  horizonDays,
  policy,
  today: initialToday,
}: {
  services: ServiceItem[];
  depositAmount: number;
  horizonDays: number;
  policy: string;
  today: string;
}) {
  const router = useRouter();
  const [step, setStep] = useState<Step>("service");
  const [service, setService] = useState<ServiceItem | null>(null);
  const [days, setDays] = useState<PickerDay[] | null>(null);
  const [today, setToday] = useState(initialToday);
  const [slot, setSlot] = useState<{ id: string; date: string; time: string } | null>(null);
  const [data, setData] = useState({ name: "", phone: "", email: "", firstVisit: "" as "" | "yes" | "no", website: "" });
  const [accept, setAccept] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, startLoading] = useTransition();
  const [submitting, startSubmit] = useTransition();

  const categories = [...new Set(services.map((s) => s.category))];
  const top = useRef<HTMLDivElement>(null);
  const toTop = () => top.current?.scrollIntoView({ behavior: "smooth", block: "start" });

  function chooseService(s: ServiceItem) {
    setService(s);
    setSlot(null);
    setDays(null);
    setError(null);
    setStep("slot");
    startLoading(async () => {
      const r = await fetchAvailability(s.id);
      if (r.ok) {
        setDays(r.data.days);
        setToday(r.data.today);
      } else setError(r.error);
    });
    toTop();
  }

  function submit() {
    if (!service || !slot) return;
    setError(null);
    startSubmit(async () => {
      const r = await bookSkincare({
        serviceId: service.id,
        slotId: slot.id,
        name: data.name,
        phone: data.phone,
        email: data.email,
        firstVisit: data.firstVisit === "yes",
        acceptPolicies: accept as true,
        website: data.website,
      });
      if (r.ok) router.push(`/turnos/pago/${r.data.token}`);
      else {
        setError(r.error);
        if (/horario/.test(r.error)) {
          setSlot(null);
          setStep("slot");
          const again = await fetchAvailability(service.id);
          if (again.ok) setDays(again.data.days);
        }
      }
    });
  }

  const money = service ? skincareDeposit(service.price, depositAmount) : null;
  const dataValid =
    data.name.trim().length >= 2 && data.phone.replace(/\D/g, "").length >= 8 && /\S+@\S+\.\S+/.test(data.email) && data.firstVisit !== "";

  const go = (s: Step) => {
    setStep(s);
    toTop();
  };

  return (
    <div ref={top} className="scroll-mt-6 space-y-8">
      <Steps step={step} onBack={(s) => go(s)} />

      {error && <Alert tone="danger">{error}</Alert>}

      {step === "service" && (
        <div key="service" className="animate-reveal space-y-14">
          {categories.length > 1 && (
            <nav aria-label="Categorías" className="-mx-5 overflow-x-auto px-5 sm:mx-0 sm:px-0">
              <ul className="flex gap-2">
                {categories.map((cat, ci) => (
                  <li key={cat} className="shrink-0">
                    <a
                      href={`#cat-${ci}`}
                      className="inline-flex min-h-10 items-center rounded-full border border-line bg-paper px-4 text-[12.5px] font-semibold tracking-[0.04em] transition-colors hover:border-espresso"
                    >
                      {cat}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          )}
          {categories.map((cat, ci) => {
            const items = services.filter((s) => s.category === cat);
            return (
              <section key={cat} id={`cat-${ci}`} aria-labelledby={`cat-${ci}-t`} className="scroll-mt-6 space-y-6">
                <div className="flex items-end justify-between gap-4 border-b border-espresso pb-4">
                  <h2 id={`cat-${ci}-t`} className="flex items-baseline gap-4 font-display text-[32px] font-medium leading-none sm:text-4xl">
                    <span className="font-display text-base text-accent">{String(ci + 1).padStart(2, "0")}</span>
                    {cat}
                  </h2>
                  <span className="shrink-0 text-xs text-muted">
                    {items.length} {items.length === 1 ? "opción" : "opciones"}
                  </span>
                </div>
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {items.map((s) => (
                    <ServiceCard key={s.id} s={s} depositAmount={depositAmount} onChoose={() => chooseService(s)} />
                  ))}
                </div>
              </section>
            );
          })}
          {services.length === 0 && <p className="text-muted">Por el momento no hay tratamientos disponibles para reservar online.</p>}
        </div>
      )}

      {step !== "service" && service && money && (
        <div className="grid items-start gap-8 lg:grid-cols-[1.35fr_0.65fr] lg:gap-12">
          <aside aria-label="Tu reserva" className="rounded-[4px] bg-espresso p-6 text-ivory sm:p-7 lg:sticky lg:top-6 lg:order-2">
            <div className="flex items-start justify-between gap-3">
              <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-champagne">Tu reserva</p>
              <button
                type="button"
                className="-my-2 py-2 text-xs font-semibold uppercase tracking-[0.12em] text-champagne underline-offset-4 hover:underline"
                onClick={() => go("service")}
              >
                Cambiar
              </button>
            </div>
            <p className="mt-3 font-display text-[28px] font-medium leading-[1.05]">{service.name}</p>
            <p className="mt-2 text-[13px] text-[#d8cdc2]">
              {slot ? (
                <span className="first-letter:uppercase inline-block">
                  {fmtDateStrLong(slot.date)} · {slot.time} hs
                </span>
              ) : (
                "Elegí día y horario"
              )}
              {service.durationMin ? ` · ${service.durationMin} min` : ""}
              {service.modality === "virtual" ? " · online" : ""}
            </p>
            {slot && step !== "slot" && (
              <button
                type="button"
                className="mt-1 py-1 text-xs font-semibold uppercase tracking-[0.12em] text-champagne underline-offset-4 hover:underline"
                onClick={() => go("slot")}
              >
                Cambiar horario
              </button>
            )}
            <dl className="mt-5 text-sm">
              <div className="flex items-baseline justify-between border-t border-champagne/25 py-3">
                <dt className="text-[#d8cdc2]">Precio</dt>
                <dd className="font-display text-[28px] font-semibold leading-none">{formatARS(service.price)}</dd>
              </div>
              <div className="flex items-baseline justify-between border-t border-champagne/25 py-3">
                <dt className="text-[#d8cdc2]">Seña para reservar</dt>
                <dd className="font-semibold tabular-nums">{formatARS(money.deposit)}</dd>
              </div>
              <div className="flex items-baseline justify-between border-t border-champagne/25 py-3">
                <dt className="text-[#d8cdc2]">Saldo en el turno</dt>
                <dd className="font-semibold tabular-nums">{formatARS(money.balance)}</dd>
              </div>
            </dl>
          </aside>

          <div className="min-w-0 lg:order-1">
            {step === "slot" && (
              <section key="slot" className="animate-reveal space-y-6">
                <h2 className="font-display text-[32px] font-medium leading-none">
                  Elegí <em>día y horario</em>
                </h2>
                {loading || !days ? (
                  <CalendarSkeleton />
                ) : (
                  <SlotPicker
                    days={days}
                    today={today}
                    horizonDays={horizonDays}
                    value={slot?.id ?? null}
                    onChange={(id, date, time) => setSlot({ id, date, time })}
                  />
                )}
                <Button className="w-full" disabled={!slot} onClick={() => go("data")}>
                  Continuar
                </Button>
              </section>
            )}

            {step === "data" && (
              <form
                key="data"
                className="animate-reveal space-y-5"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (dataValid) go("confirm");
                }}
              >
                <h2 className="font-display text-[32px] font-medium leading-none">
                  Tus <em>datos</em>
                </h2>
                <Field label="Nombre y apellido" htmlFor="name">
                  <Input id="name" autoComplete="name" required value={data.name} onChange={(e) => setData({ ...data, name: e.target.value })} />
                </Field>
                <Field label="WhatsApp" htmlFor="phone" hint="Con código de área, ej. 11 5847-0009. Te mandamos la confirmación por acá.">
                  <Input
                    id="phone"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    required
                    value={data.phone}
                    onChange={(e) => setData({ ...data, phone: e.target.value })}
                  />
                </Field>
                <Field label="Email" htmlFor="email">
                  <Input
                    id="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={data.email}
                    onChange={(e) => setData({ ...data, email: e.target.value })}
                  />
                </Field>
                <fieldset className="space-y-2">
                  <legend className="mb-1.5 text-[13px] font-semibold tracking-[0.02em]">¿Es tu primera vez?</legend>
                  <div className="grid grid-cols-2 overflow-hidden rounded-[3px] border border-line">
                    {(["yes", "no"] as const).map((v) => (
                      <label
                        key={v}
                        className={cx(
                          "flex min-h-12 cursor-pointer items-center justify-center px-4 text-[14px] font-semibold transition-colors has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-accent",
                          data.firstVisit === v ? "bg-espresso text-ivory" : "bg-paper text-ink hover:bg-sand",
                        )}
                      >
                        <input
                          type="radio"
                          name="firstVisit"
                          className="sr-only"
                          checked={data.firstVisit === v}
                          onChange={() => setData({ ...data, firstVisit: v })}
                        />
                        {v === "yes" ? "Sí, es la primera" : "No, ya vine"}
                      </label>
                    ))}
                  </div>
                  {data.firstVisit === "yes" && (
                    <p className="animate-fade text-xs text-muted">En la primera consulta Thalía arma tu ficha cosmetológica.</p>
                  )}
                </fieldset>
                {/* Honeypot: invisible para personas. */}
                <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
                  <label>
                    Sitio web
                    <input tabIndex={-1} autoComplete="off" value={data.website} onChange={(e) => setData({ ...data, website: e.target.value })} />
                  </label>
                </div>
                <div className="flex gap-3 pt-2">
                  <Button type="button" variant="secondary" onClick={() => go("slot")}>
                    Volver
                  </Button>
                  <Button type="submit" className="flex-1" disabled={!dataValid}>
                    Continuar
                  </Button>
                </div>
              </form>
            )}

            {step === "confirm" && slot && (
              <section key="confirm" className="animate-reveal space-y-6">
                <h2 className="font-display text-[32px] font-medium leading-none">
                  Revisá y <em>confirmá</em>
                </h2>
                <dl className="divide-y divide-line border-y border-line text-[15px]">
                  {[
                    ["Nombre", data.name],
                    ["WhatsApp", data.phone],
                    ["Email", data.email],
                  ].map(([k, v]) => (
                    <div key={k} className="flex items-baseline justify-between gap-4 py-3">
                      <dt className="text-muted">{k}</dt>
                      <dd className="min-w-0 break-words text-right font-medium">{v}</dd>
                    </div>
                  ))}
                </dl>
                <div className="space-y-2 border-l-2 border-champagne bg-paper px-5 py-4 text-sm leading-relaxed">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-accent">Política de reserva y cancelación</p>
                  <p>{policy}</p>
                </div>
                <label className="flex cursor-pointer items-start gap-3 text-[15px]">
                  <input
                    type="checkbox"
                    className="mt-0.5 h-5 w-5 shrink-0 accent-[#302724]"
                    checked={accept}
                    onChange={(e) => setAccept(e.target.checked)}
                  />
                  <span>
                    Acepto las políticas de reserva y cancelación.{" "}
                    <a href="/turnos/terminos" target="_blank" rel="noopener noreferrer" className="text-accent underline underline-offset-2">
                      Ver términos
                    </a>
                  </span>
                </label>
                <p className="text-sm leading-relaxed text-muted">
                  Al confirmar, el horario queda reservado para vos por un rato mientras transferís la seña de{" "}
                  <strong className="text-ink">{formatARS(money.deposit)}</strong> y subís el comprobante.
                </p>
                <div className="flex gap-3">
                  <Button type="button" variant="secondary" onClick={() => go("data")} disabled={submitting}>
                    Volver
                  </Button>
                  <Button type="button" className="flex-1" disabled={!accept || submitting} onClick={submit} aria-busy={submitting}>
                    {submitting && <Spinner />}
                    {submitting ? "Reservando…" : "Reservar"}
                  </Button>
                </div>
              </section>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function ServiceCard({ s, depositAmount, onChoose }: { s: ServiceItem; depositAmount: number; onChoose: () => void }) {
  const [open, setOpen] = useState(false);
  const m = skincareDeposit(s.price, depositAmount);
  const long = (s.description?.length ?? 0) > 140;
  return (
    <article className="group relative isolate flex min-h-[300px] flex-col overflow-hidden rounded-[4px] border border-line bg-paper p-6 transition-[border-color,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] focus-within:border-accent hover:-translate-y-0.5 hover:border-rosewood">
      {s.imageUrl ? (
        <>
          {/* Foto del tratamiento (50 % salvo que Thalía elija otra intensidad) y un velo claro para que el texto se lea siempre. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={s.imageUrl}
            alt=""
            loading="lazy"
            decoding="async"
            className="absolute inset-0 -z-10 h-full w-full object-cover"
            style={{ opacity: s.imageOpacity ?? 0.5 }}
          />
          <div aria-hidden className="absolute inset-0 -z-10 bg-linear-to-b from-paper/25 via-paper/60 to-paper/90" />
        </>
      ) : (
        <div
          aria-hidden
          className="absolute inset-0 -z-10 bg-[repeating-linear-gradient(135deg,transparent_0_14px,rgb(216_198_184/0.16)_14px_15px)]"
        />
      )}
      {(s.badge || s.modality === "virtual") && (
        <div className="mb-4 flex flex-wrap gap-2">
          {s.badge && (
            <span className="rounded-[2px] bg-espresso px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-[0.16em] text-ivory">{s.badge}</span>
          )}
          {s.modality === "virtual" && (
            <span className="rounded-[2px] border border-espresso/30 px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-[0.16em]">Online</span>
          )}
        </div>
      )}
      <h3 className="font-display text-[27px] font-semibold leading-[1.08]">
        {/* El botón cubre toda la tarjeta: tocar en cualquier lado elige el tratamiento. */}
        <button
          type="button"
          onClick={onChoose}
          className="text-left after:absolute after:inset-0 after:z-0 after:content-[''] focus-visible:outline-none"
        >
          {s.name}
        </button>
      </h3>
      {s.description && (
        <div className="relative z-10 mt-3">
          <p id={`desc-${s.id}`} className={cx("whitespace-pre-line text-[14px] font-semibold leading-relaxed text-ink", !open && "line-clamp-3")}>
            {s.description}
          </p>
          {long && (
            <button
              type="button"
              aria-expanded={open}
              aria-controls={`desc-${s.id}`}
              onClick={() => setOpen((o) => !o)}
              className="mt-1 py-1.5 text-[11.5px] font-bold uppercase tracking-[0.14em] text-accent hover:underline"
            >
              {open ? "Ver menos" : "Ver más"}
            </button>
          )}
        </div>
      )}
      <div className="pointer-events-none mt-auto flex items-end justify-between gap-3 border-t border-line pt-5">
        <div>
          <p className="font-display text-[34px] font-semibold leading-none tabular-nums">{formatARS(s.price)}</p>
          <p className="mt-1.5 text-xs tracking-[0.03em] text-muted">
            {s.durationMin ? `${s.durationMin} min · ` : ""}
            {s.modality === "virtual" ? "online" : "presencial"}
          </p>
        </div>
        <p className="text-right text-xs leading-relaxed text-muted">
          Seña {formatARS(m.deposit)}
          <br />
          Saldo {formatARS(m.balance)}
        </p>
      </div>
      <span
        aria-hidden
        className="pointer-events-none mt-4 inline-flex items-center gap-2 text-[11.5px] font-bold uppercase tracking-[0.14em] text-ink transition-colors group-hover:text-accent"
      >
        Reservar
        <span className="transition-transform duration-300 group-hover:translate-x-1">→</span>
      </span>
    </article>
  );
}

function Spinner() {
  return <span aria-hidden className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-r-transparent" />;
}

function CalendarSkeleton() {
  return (
    <div role="status" className="rounded-[4px] border border-line bg-paper p-6">
      <span className="sr-only">Buscando horarios…</span>
      <div className="mb-5 flex items-center justify-between">
        <div className="h-11 w-11 rounded-[3px] bg-sand" />
        <div className="h-6 w-40 animate-pulse rounded-[2px] bg-sand" />
        <div className="h-11 w-11 rounded-[3px] bg-sand" />
      </div>
      <div className="grid grid-cols-7 gap-1.5">
        {Array.from({ length: 28 }, (_, i) => (
          <div key={i} className="aspect-square animate-pulse rounded-[3px] bg-sand/70" style={{ animationDelay: `${(i % 7) * 60}ms` }} />
        ))}
      </div>
      <p aria-hidden className="mt-5 text-sm text-muted">
        Buscando horarios…
      </p>
    </div>
  );
}

function Steps({ step, onBack }: { step: Step; onBack: (s: Step) => void }) {
  const order: Step[] = ["service", "slot", "data", "confirm"];
  const labels = ["Servicio", "Horario", "Datos", "Confirmar"];
  const idx = order.indexOf(step);
  return (
    <ol className="grid grid-cols-4" aria-label="Pasos de la reserva">
      {labels.map((l, i) => {
        const done = i < idx;
        const now = i === idx;
        const inner = (
          <>
            <span
              aria-hidden
              className={cx("absolute inset-x-0 top-0 h-0.5 transition-colors duration-500", done || now ? "bg-espresso" : "bg-line")}
            />
            <span className={cx("block font-display text-[22px] font-medium leading-none", done || now ? "text-ink" : "text-muted")}>
              {String(i + 1).padStart(2, "0")}
              {done && (
                <span aria-hidden className="ml-1 font-sans text-xs text-accent">
                  ✓
                </span>
              )}
            </span>
            <span
              className={cx(
                "mt-1.5 block text-[10px] font-semibold uppercase tracking-[0.08em] sm:text-[11.5px] sm:tracking-[0.14em]",
                now ? "text-ink" : "text-muted",
              )}
            >
              {l}
              {done && <span className="sr-only"> (completado)</span>}
            </span>
          </>
        );
        return (
          <li key={l} aria-current={now ? "step" : undefined} className="relative pr-2">
            {done ? (
              <button type="button" onClick={() => onBack(order[i])} className="relative block w-full pt-4 text-left hover:opacity-80">
                {inner}
              </button>
            ) : (
              <div className="relative pt-4">{inner}</div>
            )}
          </li>
        );
      })}
    </ol>
  );
}
