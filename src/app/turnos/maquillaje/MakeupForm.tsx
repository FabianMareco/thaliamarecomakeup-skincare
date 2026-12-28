"use client";

import { useState, useTransition } from "react";
import { Alert, Button, cx, Field, Input, Select, Textarea } from "@/components/ui";
import { formatARS, makeupDeposit, makeupEstimate, makeupPeople, type MakeupLine } from "@/lib/domain/money";
import { requestMakeup } from "../actions";

type ServiceItem = { id: string; name: string; category: string; price: number; includesTrial: boolean };
type AdditionRow = { key: number; serviceId: string; quantity: string };

const MAX_ADDITIONS = 5;
const MAX_PEOPLE = 30;
const toQty = (v: string) => Math.min(MAX_PEOPLE, Math.max(1, Math.floor(Number(v)) || 1));

/** Opciones del select agrupadas por categoría, con el precio por persona. */
function ServiceOptions({ services }: { services: ServiceItem[] }) {
  return (
    <>
      <option value="">Elegí un servicio</option>
      {[...new Set(services.map((s) => s.category))].map((cat) => (
        <optgroup key={cat} label={cat}>
          {services
            .filter((s) => s.category === cat)
            .map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} — {formatARS(s.price)} c/u
              </option>
            ))}
        </optgroup>
      ))}
    </>
  );
}

export function MakeupForm({ services, today, depositPercent }: { services: ServiceItem[]; today: string; depositPercent: number }) {
  const [f, setF] = useState({
    serviceId: "",
    eventDate: "",
    readyByTime: "",
    location: "studio" as "studio" | "home",
    homeAddress: "",
    peopleCount: "1",
    name: "",
    phone: "",
    email: "",
    comments: "",
    preferredTrialDate: "",
    website: "",
  });
  const [additions, setAdditions] = useState<AdditionRow[]>([]);
  const [nextKey, setNextKey] = useState(1);
  const [accept, setAccept] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [pending, start] = useTransition();
  const service = services.find((s) => s.id === f.serviceId);
  const lines: MakeupLine[] = service
    ? [
        { name: service.name, price: service.price, quantity: toQty(f.peopleCount) },
        ...additions.flatMap((a) => {
          const s = services.find((x) => x.id === a.serviceId);
          return s ? [{ name: s.name, price: s.price, quantity: toQty(a.quantity) }] : [];
        }),
      ]
    : [];
  const setAddition = (key: number, patch: Partial<AdditionRow>) => setAdditions(additions.map((a) => (a.key === key ? { ...a, ...patch } : a)));
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });

  if (done) {
    return (
      <div role="status" className="animate-reveal space-y-4 py-6 text-center">
        <span aria-hidden className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-champagne font-display text-2xl text-accent">
          ✓
        </span>
        <p className="font-display text-[32px] font-medium leading-tight">
          ¡Recibí tu <em>solicitud</em>!
        </p>
        <p className="mx-auto max-w-sm text-[15px] leading-relaxed text-muted">
          La reviso y, si tengo la fecha disponible, te mando por email y WhatsApp el precio final y el link para abonar la seña.
          Te mandé un email con el resumen.
        </p>
      </div>
    );
  }

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        setError(null);
        start(async () => {
          const r = await requestMakeup({
            ...f,
            peopleCount: Number(f.peopleCount),
            additions: additions.map((a) => ({ serviceId: a.serviceId, quantity: Number(a.quantity) })),
            homeAddress: f.location === "home" ? f.homeAddress : undefined,
            preferredTrialDate: service?.includesTrial ? f.preferredTrialDate : "",
            acceptPolicies: accept as true,
          });
          if (r.ok) {
            setDone(true);
            document.getElementById("solicitud")?.scrollIntoView({ behavior: "smooth", block: "start" });
          } else setError(r.error);
        });
      }}
    >
      <Field label="Servicio" htmlFor="serviceId" hint="Los precios son por persona.">
        <Select id="serviceId" required value={f.serviceId} onChange={set("serviceId")}>
          <ServiceOptions services={services} />
        </Select>
      </Field>
      <Field label="Personas con este servicio" htmlFor="peopleCount" hint="Contándote a vos, si es para vos.">
        <Input id="peopleCount" type="number" inputMode="numeric" min={1} max={MAX_PEOPLE} required value={f.peopleCount} onChange={set("peopleCount")} />
      </Field>
      <fieldset className="space-y-3">
        <legend className="sr-only">Otras personas con otro servicio</legend>
        {additions.map((a, i) => (
          <div key={a.key} className="space-y-3 rounded-[3px] border border-line bg-paper/60 p-4">
            <div className="flex items-center justify-between gap-3">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-accent">Otro servicio {i + 1}</p>
              <button
                type="button"
                onClick={() => setAdditions(additions.filter((x) => x.key !== a.key))}
                className="min-h-11 px-2 text-[13px] font-semibold text-muted underline-offset-4 hover:text-accent hover:underline"
              >
                Quitar
              </button>
            </div>
            <Field label="Servicio" htmlFor={`add-${a.key}-service`}>
              <Select id={`add-${a.key}-service`} required value={a.serviceId} onChange={(e) => setAddition(a.key, { serviceId: e.target.value })}>
                <ServiceOptions services={services} />
              </Select>
            </Field>
            <Field label="Personas con este servicio" htmlFor={`add-${a.key}-qty`}>
              <Input
                id={`add-${a.key}-qty`}
                type="number"
                inputMode="numeric"
                min={1}
                max={MAX_PEOPLE}
                required
                value={a.quantity}
                onChange={(e) => setAddition(a.key, { quantity: e.target.value })}
              />
            </Field>
          </div>
        ))}
        {additions.length < MAX_ADDITIONS && (
          <button
            type="button"
            onClick={() => {
              setAdditions([...additions, { key: nextKey, serviceId: "", quantity: "1" }]);
              setNextKey(nextKey + 1);
            }}
            className="flex min-h-12 w-full items-center justify-center gap-2 rounded-[3px] border border-dashed border-espresso/30 px-4 text-[14px] font-semibold text-ink transition-colors hover:border-accent hover:text-accent"
          >
            <span aria-hidden>+</span> Sumar otra persona con otro servicio
          </button>
        )}
        <p className="text-[12.5px] leading-relaxed text-muted">
          Por ejemplo, la novia con su combo y la mamá con un maquillaje social: cada persona con su servicio y su precio.
        </p>
      </fieldset>
      {lines.length > 0 && <GroupEstimate lines={lines} depositPercent={depositPercent} home={f.location === "home"} />}
      <div className="grid grid-cols-2 gap-3">
        <Field label="Fecha del evento" htmlFor="eventDate">
          <Input id="eventDate" type="date" required min={today} value={f.eventDate} onChange={set("eventDate")} />
        </Field>
        <Field label="Lista a las" htmlFor="readyByTime" hint="Hora a la que necesitás estar lista">
          <Input id="readyByTime" type="time" required value={f.readyByTime} onChange={set("readyByTime")} />
        </Field>
      </div>
      {service?.includesTrial && (
        <Field label="Fecha preferida para la prueba (opcional)" htmlFor="preferredTrialDate" hint="Te la confirmo al aceptar tu solicitud.">
          <Input id="preferredTrialDate" type="date" min={today} value={f.preferredTrialDate} onChange={set("preferredTrialDate")} />
        </Field>
      )}
      <fieldset className="space-y-2">
        <legend className="mb-1.5 text-[13px] font-semibold tracking-[0.02em]">Lugar</legend>
        <div className="grid grid-cols-2 overflow-hidden rounded-[3px] border border-line">
          {(["studio", "home"] as const).map((v) => (
            <label
              key={v}
              className={cx(
                "flex min-h-12 cursor-pointer items-center justify-center px-4 text-[14px] font-semibold transition-colors has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-accent",
                f.location === v ? "bg-espresso text-ivory" : "bg-paper text-ink hover:bg-sand",
              )}
            >
              <input type="radio" name="location" className="sr-only" checked={f.location === v} onChange={() => setF({ ...f, location: v })} />
              {v === "studio" ? "En el estudio" : "A domicilio"}
            </label>
          ))}
        </div>
      </fieldset>
      {f.location === "home" && (
        <Field label="Dirección o barrio" htmlFor="homeAddress" hint="A domicilio se suma viático según la distancia.">
          <Input id="homeAddress" required value={f.homeAddress} onChange={set("homeAddress")} />
        </Field>
      )}
      <Field label="Nombre y apellido" htmlFor="name">
        <Input id="name" autoComplete="name" required value={f.name} onChange={set("name")} />
      </Field>
      <Field label="WhatsApp" htmlFor="phone" hint="Con código de área, ej. 11 5847-0009.">
        <Input id="phone" type="tel" inputMode="tel" autoComplete="tel" required value={f.phone} onChange={set("phone")} />
      </Field>
      <Field label="Email" htmlFor="email">
        <Input id="email" type="email" autoComplete="email" required value={f.email} onChange={set("email")} />
      </Field>
      <Field label="Comentarios (opcional)" htmlFor="comments" hint="Referencias, estilo que buscás, tipo de evento…">
        <Textarea id="comments" value={f.comments} onChange={set("comments")} maxLength={1000} />
      </Field>
      <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          Sitio web
          <input tabIndex={-1} autoComplete="off" value={f.website} onChange={set("website")} />
        </label>
      </div>
      <label className="flex cursor-pointer items-start gap-3 text-[15px]">
        <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 accent-[#302724]" checked={accept} onChange={(e) => setAccept(e.target.checked)} />
        <span>
          Leí y acepto la política de reserva (la seña no se reintegra).{" "}
          <a href="/turnos/terminos" target="_blank" rel="noopener noreferrer" className="text-accent underline underline-offset-2">
        Ver términos
          </a>
        </span>
      </label>
      {error && <Alert tone="danger">{error}</Alert>}
      <Button type="submit" className="w-full" disabled={pending || !accept} aria-busy={pending}>
        {pending && <span aria-hidden className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-r-transparent" />}
        {pending ? "Enviando…" : "Enviar solicitud"}
      </Button>
    </form>
  );
}

/** Cuenta a la vista: cada servicio × sus personas, el total y la seña. Así no hay dudas en pedidos grupales. */
function GroupEstimate({ lines, depositPercent, home }: { lines: MakeupLine[]; depositPercent: number; home: boolean }) {
  const total = makeupEstimate(lines);
  const people = makeupPeople(lines);
  const { deposit } = makeupDeposit(total, depositPercent);
  return (
    <div aria-live="polite" className="rounded-[3px] border border-line bg-paper p-4 text-[14px]">
      <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-accent">Tu estimado</p>
      <dl className="space-y-2.5">
        {lines.map((l, i) => (
          <div key={i} className="flex items-baseline justify-between gap-3">
            <dt className="min-w-0">
              <span className="block">{l.name}</span>
              <span className="text-[12.5px] text-muted">
                {formatARS(l.price)} × {l.quantity} {l.quantity === 1 ? "persona" : "personas"}
              </span>
            </dt>
            <dd className="shrink-0 tabular-nums">{formatARS(l.price * l.quantity)}</dd>
          </div>
        ))}
        <div className="flex items-baseline justify-between gap-3 border-t border-line pt-2">
          <dt className="font-semibold">
            Total{people > 1 ? ` · ${people} personas` : ""}
          </dt>
          <dd className="font-display text-[22px] font-medium tabular-nums text-ink">{formatARS(total)}</dd>
        </div>
        <div className="flex items-baseline justify-between gap-3 text-muted">
          <dt>Seña ({depositPercent} %), cuando te confirme la fecha</dt>
          <dd className="shrink-0 tabular-nums">{formatARS(deposit)}</dd>
        </div>
      </dl>
      <p className="mt-2 text-[12.5px] leading-relaxed text-muted">
        {home ? "A domicilio se suma el viático según la distancia. " : ""}Es un estimado: te confirmo el precio final al responder tu solicitud.
      </p>
    </div>
  );
}
