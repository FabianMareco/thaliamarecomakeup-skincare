"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { Badge, Button, ButtonLink, Card, cx, Field, Input, Textarea } from "@/components/ui";
import { fmtGiftDate, GIFT_LIMITS, GIFT_STATUS_LABEL, type GiftCardStatus } from "@/lib/domain/giftCards";
import { Feedback, useAction } from "../../_components/actions";
import { createGiftCardAction, deleteGiftCardAction, setGiftCardStatusAction } from "../../actions";

type Status = GiftCardStatus | "expired";
export type GiftCardRow = { id: string; code: string; to: string; from: string; message: string; item: string; expiresOn: string; createdAt: string; status: Status };

const TONE: Record<Status, "ok" | "neutral" | "danger" | "warn"> = { active: "ok", redeemed: "neutral", cancelled: "danger", expired: "warn" };
const FILTERS: { value: Status | "all"; label: string }[] = [
  { value: "all", label: "Todas" },
  { value: "active", label: "Activas" },
  { value: "redeemed", label: "Canjeadas" },
  { value: "expired", label: "Vencidas" },
  { value: "cancelled", label: "Anuladas" },
];

export function GiftCardsManager({ cards, today, defaultExpiresOn, suggestions }: { cards: GiftCardRow[]; today: string; defaultExpiresOn: string; suggestions: string[] }) {
  const [creating, setCreating] = useState(cards.length === 0);
  const [openId, setOpenId] = useState<string | null>(null);
  const [filter, setFilter] = useState<Status | "all">("all");
  const [q, setQ] = useState("");
  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    return cards.filter((c) => (filter === "all" || c.status === filter) && (!s || [c.code, c.to, c.from, c.item].some((x) => x.toLowerCase().includes(s))));
  }, [cards, filter, q]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        {!creating && (
          <Button className="flex-1" onClick={() => setCreating(true)}>
            + Nueva gift card
          </Button>
        )}
        <ButtonLink href="/panel/configuracion/gift-card" variant="secondary" className={cx(creating && "flex-1")}>
          Editar diseño
        </ButtonLink>
      </div>

      {creating && (
        <NewCardForm
          today={today}
          defaultExpiresOn={defaultExpiresOn}
          suggestions={suggestions}
          onCancel={cards.length ? () => setCreating(false) : undefined}
          onCreated={(id) => {
            setCreating(false);
            setFilter("all");
            setQ("");
            setOpenId(id);
          }}
        />
      )}

      {cards.length > 0 && (
        <div className="space-y-3">
          <Input type="search" placeholder="Buscar por código, nombre o servicio" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Buscar gift card" />
          <div className="flex flex-wrap gap-1.5">
            {FILTERS.map((f) => (
              <button
                key={f.value}
                type="button"
                aria-pressed={filter === f.value}
                onClick={() => setFilter(f.value)}
                className={cx("min-h-10 rounded-full border px-3.5 text-xs font-semibold uppercase tracking-[0.08em]", filter === f.value ? "border-espresso bg-espresso text-ivory" : "border-line bg-paper text-ink hover:bg-sand")}
              >
                {f.label} ({f.value === "all" ? cards.length : cards.filter((c) => c.status === f.value).length})
              </button>
            ))}
          </div>
        </div>
      )}

      <ul className="space-y-2">
        {shown.map((c) => (
          <CardRow key={c.id} card={c} open={openId === c.id} onToggle={() => setOpenId(openId === c.id ? null : c.id)} onDeleted={() => setOpenId(null)} />
        ))}
      </ul>
      {cards.length > 0 && shown.length === 0 && <p className="text-sm text-muted">No hay gift cards con ese filtro.</p>}
    </div>
  );
}

function NewCardForm({ today, defaultExpiresOn, suggestions, onCancel, onCreated }: { today: string; defaultExpiresOn: string; suggestions: string[]; onCancel?: () => void; onCreated: (id: string) => void }) {
  const [d, setD] = useState({ to: "", from: "", message: "", item: "", expiresOn: defaultExpiresOn });
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const set = (k: keyof typeof d) => (e: { target: { value: string } }) => setD({ ...d, [k]: e.target.value });
  return (
    <Card className="space-y-4">
      <h2 className="font-medium">Nueva gift card</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Para" htmlFor="gc-to">
          <Input id="gc-to" value={d.to} maxLength={GIFT_LIMITS.to} onChange={set("to")} autoComplete="off" />
        </Field>
        <Field label="De parte de" htmlFor="gc-from">
          <Input id="gc-from" value={d.from} maxLength={GIFT_LIMITS.from} onChange={set("from")} autoComplete="off" />
        </Field>
      </div>
      <Field label="Servicio o monto" htmlFor="gc-item" hint="Elegí un servicio de la lista o escribí un monto, por ejemplo «$30.000 para el servicio que elija».">
        <Input id="gc-item" list="gc-items" value={d.item} maxLength={GIFT_LIMITS.item} onChange={set("item")} autoComplete="off" />
        <datalist id="gc-items">
          {suggestions.map((s) => (
            <option key={s} value={s} />
          ))}
        </datalist>
      </Field>
      <Field label="Mensaje (opcional)" htmlFor="gc-msg">
        <Textarea id="gc-msg" rows={3} value={d.message} maxLength={GIFT_LIMITS.message} onChange={set("message")} />
        <p className={cx("text-right text-xs tabular-nums", d.message.length >= GIFT_LIMITS.message ? "font-semibold text-amber-800" : "text-muted")}>
          {d.message.length}/{GIFT_LIMITS.message}
        </p>
      </Field>
      <Field label="Válida hasta" htmlFor="gc-exp" hint={`Por defecto, ${GIFT_LIMITS.validityDaysDefault} días desde hoy.`}>
        <Input id="gc-exp" type="date" min={today} value={d.expiresOn} onChange={set("expiresOn")} />
      </Field>
      <Feedback error={error} />
      <div className={cx("grid gap-2", onCancel ? "grid-cols-[1fr_2fr]" : "grid-cols-1")}>
        {onCancel && (
          <Button variant="secondary" className="min-h-12" onClick={onCancel} disabled={pending}>
            Cancelar
          </Button>
        )}
        <Button
          className="min-h-12"
          disabled={pending || d.to.trim().length < 2 || d.from.trim().length < 2 || d.item.trim().length < 2}
          onClick={() =>
            start(async () => {
              setError(null);
              const r = await createGiftCardAction(d);
              if (r.ok) onCreated(r.data.id);
              else setError(r.error);
            })
          }
          aria-busy={pending}
        >
          {pending ? "Creando…" : "Crear gift card"}
        </Button>
      </div>
    </Card>
  );
}

function CardRow({ card: c, open, onToggle, onDeleted }: { card: GiftCardRow; open: boolean; onToggle: () => void; onDeleted: () => void }) {
  const { pending, error, run } = useAction();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const panelId = `gc-${c.id}`;
  return (
    <li className={cx("rounded-[4px] border transition-colors", open ? "border-espresso bg-paper shadow-sm" : "border-line bg-paper")}>
      <button type="button" aria-expanded={open} aria-controls={panelId} onClick={onToggle} className={cx("flex w-full items-center gap-3 p-4 text-left", open && "bg-sand/60")}>
        <div className="min-w-0 flex-1">
          <p className="text-xs tracking-[0.08em] text-muted tabular-nums">{c.code}</p>
          <p className="font-medium leading-snug">
            Para {c.to} <span className="font-normal text-muted">· de {c.from}</span>
          </p>
          <p className="text-sm text-muted">
            {c.item} · vence {fmtGiftDate(c.expiresOn)}
          </p>
        </div>
        <Badge tone={TONE[c.status]}>{GIFT_STATUS_LABEL[c.status]}</Badge>
        <svg aria-hidden viewBox="0 0 20 20" className={cx("h-5 w-5 shrink-0 text-muted transition-transform duration-200 motion-reduce:transition-none", open && "rotate-180 text-ink")}>
          <path d="M5 7.5l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {open && (
        <div id={panelId} className="space-y-4 border-t border-line p-4">
          <div className="overflow-hidden rounded-[3px] border border-line bg-sand" style={{ aspectRatio: "1600 / 1000" }}>
            {/* eslint-disable-next-line @next/next/no-img-element -- imagen privada generada al momento */}
            <img src={`/api/panel/gift-cards/${c.id}`} alt={`Gift card ${c.code} para ${c.to}`} className="h-full w-full object-cover" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <a href={`/api/panel/gift-cards/${c.id}?formato=png`} download className="inline-flex min-h-12 items-center justify-center rounded-[3px] bg-espresso px-4 text-[12px] font-semibold uppercase tracking-[0.14em] text-ivory hover:bg-ink">
              Descargar PNG
            </a>
            <a href={`/api/panel/gift-cards/${c.id}?formato=pdf`} download className="inline-flex min-h-12 items-center justify-center rounded-[3px] border border-espresso px-4 text-[12px] font-semibold uppercase tracking-[0.14em] text-ink hover:bg-sand">
              Descargar PDF
            </a>
          </div>
          <p className="text-xs text-muted">Creada el {fmtGiftDate(c.createdAt)}.{c.message ? ` Mensaje: «${c.message}».` : ""}</p>
          <Feedback error={error} />
          <div className="flex flex-wrap gap-2">
            {c.status !== "redeemed" && c.status !== "cancelled" && (
              <Button disabled={pending} onClick={() => run(() => setGiftCardStatusAction(c.id, "redeemed"))}>
                Marcar canjeada
              </Button>
            )}
            {(c.status === "redeemed" || c.status === "cancelled") && (
              <Button variant="secondary" disabled={pending} onClick={() => run(() => setGiftCardStatusAction(c.id, "active"))}>
                Volver a activa
              </Button>
            )}
            {c.status !== "cancelled" && (
              <Button variant="secondary" disabled={pending} onClick={() => run(() => setGiftCardStatusAction(c.id, "cancelled"))}>
                Anular
              </Button>
            )}
            {!confirmDelete && (
              <Button variant="ghost" disabled={pending} onClick={() => setConfirmDelete(true)}>
                Borrar
              </Button>
            )}
          </div>
          {confirmDelete && (
            <div className="space-y-2 rounded-[3px] border border-amber-300 bg-amber-50 p-3">
              <p className="text-sm">¿Borrar la gift card {c.code}? Usalo solo si la cargaste por error: no se puede deshacer.</p>
              <div className="grid grid-cols-2 gap-2">
                <Button variant="secondary" onClick={() => setConfirmDelete(false)}>
                  Cancelar
                </Button>
                <Button variant="danger" disabled={pending} onClick={() => run(() => deleteGiftCardAction(c.id), undefined, onDeleted)}>
                  Borrar
                </Button>
              </div>
            </div>
          )}
          <p className="text-xs text-muted">
            Las vencidas y anuladas no se pueden usar para reservar. El diseño es el de cuando se creó;{" "}
            <Link href="/panel/configuracion/gift-card" className="text-accent underline underline-offset-4">
              cambiarlo
            </Link>{" "}
            solo afecta a las próximas.
          </p>
        </div>
      )}
    </li>
  );
}
