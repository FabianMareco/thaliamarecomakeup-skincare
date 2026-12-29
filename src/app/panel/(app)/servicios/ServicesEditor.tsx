"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { cardTone } from "@/components/palette";
import { Badge, Button, cx, Field, Input, Select, Textarea } from "@/components/ui";
import { IMAGE_OPACITY_DEFAULT, IMAGE_OPACITY_MAX, IMAGE_OPACITY_MIN, serviceImageOpacity, serviceImageUrl } from "@/lib/domain/serviceImage";
import { formatARS } from "@/lib/domain/money";
import type { Line, Service } from "@/lib/domain/types";
import { Feedback } from "../../_components/actions";
import { PhotoDelete, PhotoUpload } from "../../_components/PhotoUpload";
import { ServiceCardPreview } from "./ServiceCardPreview";
import { saveServiceAction } from "../../actions";

// Mismos límites que valida el servidor (panel/actions.ts).
const DESC_MAX = 2000;
const BADGE_MAX = 100;

type Draft = {
  id?: string;
  line: Line;
  category: string;
  name: string;
  description: string;
  badge: string;
  price: string;
  durationMin: string;
  modality: "in_person" | "virtual";
  includesTrial: boolean;
  active: boolean;
  order: string;
  imageVersion?: number;
  imageOpacity: number;
};

const toDraft = (s: Service): Draft => ({
  id: s.id,
  line: s.line,
  category: s.category,
  name: s.name,
  description: s.description ?? "",
  badge: s.badge ?? "",
  price: String(s.price),
  durationMin: s.durationMin ? String(s.durationMin) : "",
  modality: s.modality,
  includesTrial: !!s.includesTrial,
  active: s.active,
  order: String(s.order),
  imageVersion: s.imageVersion,
  imageOpacity: s.imageOpacity ?? IMAGE_OPACITY_DEFAULT,
});

const NEW_KEY = "nuevo";

const emptyDraft = (line: Line, category: string, order: number): Draft => ({
  line,
  category,
  name: "",
  description: "",
  badge: "",
  price: "",
  durationMin: line === "skincare" ? "60" : "",
  modality: "in_person",
  includesTrial: false,
  active: true,
  order: String(order),
  imageOpacity: IMAGE_OPACITY_DEFAULT,
});

/** Duración de la animación de abrir y cerrar (ms). */
const ANIM_MS = 220;

const reducedMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

type Open = { key: string; draft: Draft; original: string };

/**
 * Lista de servicios en acordeón: cada servicio es una fila compacta y su formulario se
 * despliega debajo de ella. Solo hay uno abierto a la vez y, si tiene cambios sin
 * guardar, se avisa antes de abrir otro.
 */
export function ServicesEditor({ services, depositAmount }: { services: Service[]; depositAmount: number }) {
  const [line, setLine] = useState<Line>("skincare");
  const [open, setOpen] = useState<Open | null>(null);
  // Acción pendiente mientras se muestra el aviso de cambios sin guardar.
  const [guard, setGuard] = useState<null | (() => void)>(null);
  const [savedKey, setSavedKey] = useState<string | null>(null);
  const [saving, startSaving] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const savedTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const list = services.filter((s) => s.line === line);
  const nextOrder = (list.at(-1)?.order ?? 0) + 10;
  const dirty = !!open && JSON.stringify(open.draft) !== open.original;
  // El aviso nombra el servicio como estaba guardado (no con el nombre a medio editar).
  const openName = open ? (JSON.parse(open.original) as Draft).name.trim() || "el servicio nuevo" : "";

  useEffect(() => () => clearTimeout(savedTimer.current), []);

  /** Hace `fn` ya, o después de que Thalía decida qué hacer con los cambios sin guardar. */
  function guarded(fn: () => void) {
    if (dirty) {
      setGuard(() => fn);
      requestAnimationFrame(() => {
        const row = document.getElementById("svc-unsaved")?.closest<HTMLElement>("[data-row]");
        if (row) revealRow(row);
      });
    } else fn();
  }

  function openDraft(key: string, draft: Draft) {
    setError(null);
    setGuard(null);
    setOpen({ key, draft, original: JSON.stringify(draft) });
  }

  const close = () => {
    setGuard(null);
    setError(null);
    setOpen(null);
  };

  function toggle(s: Service) {
    if (open?.key === s.id) return guarded(close);
    guarded(() => openDraft(s.id, toDraft(s)));
  }

  function save(after?: () => void) {
    if (!open) return;
    const d = open.draft;
    setError(null);
    startSaving(async () => {
      const r = await saveServiceAction({
        ...d,
        price: Number(d.price),
        order: Number(d.order),
        durationMin: d.line === "skincare" ? Number(d.durationMin) : undefined,
      });
      if (!r.ok) {
        setGuard(null);
        setError(r.error);
        return;
      }
      setOpen(null);
      setGuard(null);
      setSavedKey(r.data.id);
      clearTimeout(savedTimer.current);
      savedTimer.current = setTimeout(() => setSavedKey(null), 3500);
      if (after) after();
      else
        // Al cerrarse el formulario, que la fila guardada (con su «Guardado») quede a la vista.
        setTimeout(() => {
          const row = document.querySelector<HTMLElement>(`[data-row="${r.data.id}"]`);
          if (row) revealRow(row);
        }, reducedMotion() ? 50 : ANIM_MS + 60);
    });
  }

  const rows: { key: string; service?: Service }[] = [
    ...(open?.key === NEW_KEY && open.draft.line === line ? [{ key: NEW_KEY }] : []),
    ...list.map((s) => ({ key: s.id, service: s })),
  ];

  return (
    <div className="space-y-4">
      <div className="flex overflow-hidden rounded-[3px] border border-line text-[12px] font-semibold uppercase tracking-[0.12em]">
        {(["skincare", "makeup"] as const).map((l) => (
          <button
            key={l}
            type="button"
            onClick={() => l !== line && guarded(() => (close(), setLine(l)))}
            aria-pressed={line === l}
            className={cx("min-h-11 flex-1 px-3", line === l ? "bg-espresso text-ivory" : "bg-paper text-ink hover:bg-sand")}
          >
            {l === "skincare" ? "Skincare" : "Maquillaje"}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        <Button
          className="flex-1"
          disabled={open?.key === NEW_KEY}
          onClick={() => guarded(() => openDraft(NEW_KEY, emptyDraft(line, list[0]?.category ?? "", nextOrder)))}
        >
          + Agregar servicio
        </Button>
        <Button variant="secondary" disabled={!open} onClick={() => guarded(close)}>
          Contraer todo
        </Button>
      </div>

      <ul className="space-y-2">
        {rows.map(({ key, service: s }, i) => {
          const isOpen = open?.key === key;
          const panelId = `svc-panel-${key}`;
          return (
            <li key={key} className={cx("rounded-[4px] border border-l-[3px] transition-colors", isOpen ? "border-espresso bg-paper shadow-sm" : "border-line", !isOpen && s && cardTone(i).card, s && !s.active && !isOpen && "opacity-60")} data-row={key}>
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => (s ? toggle(s) : guarded(close))}
                className={cx("flex w-full items-center gap-3 p-4 text-left", isOpen && "bg-sand/60")}
              >
                <div className="min-w-0 flex-1">
                  {s ? (
                    <>
                      <p className="text-xs text-muted">{s.category}</p>
                      <p className="font-medium leading-snug">{s.name}</p>
                      <p className="text-sm text-muted">
                        {formatARS(s.price)}
                        {s.durationMin ? ` · ${s.durationMin} min` : ""}
                        {s.line === "skincare" ? (s.modality === "virtual" ? " · virtual" : " · presencial") : ""}
                        {s.includesTrial ? " · incluye prueba" : ""}
                      </p>
                    </>
                  ) : (
                    <p className="font-medium leading-snug">Nuevo servicio</p>
                  )}
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1 text-right">
                  {savedKey === key && !isOpen && (
                    <span role="status" className="animate-fade text-xs font-semibold text-emerald-800">
                      ✓ Guardado
                    </span>
                  )}
                  {s && (s.active ? <Badge tone="ok">Activo</Badge> : <Badge tone="danger">Inactivo</Badge>)}
                  {s?.badge && <Badge tone="accent">{s.badge}</Badge>}
                </div>
                <svg
                  aria-hidden
                  viewBox="0 0 20 20"
                  className={cx("h-5 w-5 shrink-0 text-muted transition-transform duration-200 motion-reduce:transition-none", isOpen && "rotate-180 text-ink")}
                >
                  <path d="M5 7.5l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
              <Collapse open={isOpen} id={panelId} rowKey={key}>
                {isOpen && open && (
                  <div className="border-t border-line p-4">
                    {guard && (
                      <div id="svc-unsaved" role="alertdialog" aria-labelledby="svc-unsaved-t" className="mb-4 space-y-3 rounded-[3px] border border-amber-300 bg-amber-50 p-4">
                        <p id="svc-unsaved-t" className="text-sm font-semibold">
                          Tenés cambios sin guardar en {openName}
                        </p>
                        <div className="grid gap-2 sm:grid-cols-3">
                          <Button disabled={saving} onClick={() => save(guard)}>
                            {saving ? "Guardando…" : "Guardar"}
                          </Button>
                          <Button variant="secondary" disabled={saving} onClick={() => guard()}>
                            Descartar
                          </Button>
                          <Button variant="ghost" disabled={saving} onClick={() => setGuard(null)}>
                            Seguir editando
                          </Button>
                        </div>
                      </div>
                    )}
                    <ServiceForm
                      draft={open.draft}
                      onChange={(draft) => setOpen({ ...open, draft })}
                      imageVersion={services.find((x) => x.id === open.draft.id)?.imageVersion}
                      depositAmount={depositAmount}
                      error={error}
                      saving={saving}
                      onSave={() => save()}
                      onCancel={() => guarded(close)}
                    />
                  </div>
                )}
              </Collapse>
            </li>
          );
        })}
      </ul>
      {list.length === 0 && open?.key !== NEW_KEY && <p className="text-sm text-muted">Todavía no hay servicios en esta sección.</p>}
    </div>
  );
}

/**
 * Como scrollIntoView({ block: "nearest" }), pero contando el encabezado fijo del panel
 * y la barra de abajo del celular: la fila queda entera a la vista o, si es más alta que
 * la pantalla, desde su encabezado.
 */
function revealRow(row: HTMLElement) {
  const top = (document.querySelector("header.sticky")?.getBoundingClientRect().height ?? 0) + 12;
  const nav = document.querySelector<HTMLElement>("nav.fixed");
  const bottom = window.innerHeight - (nav && nav.offsetParent !== null ? nav.getBoundingClientRect().height : 0) - 12;
  const r = row.getBoundingClientRect();
  let delta = 0;
  if (r.top < top || r.height > bottom - top) delta = r.top - top;
  else if (r.bottom > bottom) delta = r.bottom - bottom;
  if (Math.abs(delta) > 1) window.scrollBy({ top: delta, behavior: reducedMotion() ? "auto" : "smooth" });
}

/**
 * Despliegue suave (grid-template-rows de 0fr a 1fr). Al terminar de abrir, lleva la fila
 * a la vista: entera si entra en la pantalla, o desde su encabezado si es más alta.
 */
function Collapse({ open, id, rowKey, children }: { open: boolean; id: string; rowKey: string; children: React.ReactNode }) {
  const [shown, setShown] = useState(open);
  const [expanded, setExpanded] = useState(false);
  // Al abrir se monta enseguida (ajuste de estado durante el render, sin efecto).
  if (open && !shown) setShown(true);
  useEffect(() => {
    if (open) {
      const raf = requestAnimationFrame(() => setExpanded(true));
      const t = setTimeout(() => {
        const row = document.querySelector<HTMLElement>(`[data-row="${rowKey}"]`);
        if (row) revealRow(row);
      }, reducedMotion() ? 0 : ANIM_MS + 20);
      return () => (cancelAnimationFrame(raf), clearTimeout(t));
    }
    const raf = requestAnimationFrame(() => setExpanded(false));
    const t = setTimeout(() => setShown(false), reducedMotion() ? 0 : ANIM_MS);
    return () => (cancelAnimationFrame(raf), clearTimeout(t));
  }, [open, rowKey]);
  if (!shown) return <div id={id} hidden />;
  return (
    <div
      id={id}
      role="region"
      className={cx("grid transition-[grid-template-rows] ease-out motion-reduce:transition-none", expanded ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}
      style={{ transitionDuration: `${ANIM_MS}ms` }}
    >
      <div className="min-h-0 overflow-hidden">{children}</div>
    </div>
  );
}

function ServiceForm({
  draft: d,
  onChange: setD,
  imageVersion,
  depositAmount,
  error,
  saving,
  onSave,
  onCancel,
}: {
  draft: Draft;
  onChange: (d: Draft) => void;
  imageVersion?: number;
  depositAmount: number;
  error: string | null;
  saving: boolean;
  onSave: () => void;
  onCancel: () => void;
}) {
  const set = (k: keyof Draft) => (e: { target: { value: string } }) => setD({ ...d, [k]: e.target.value });
  const p = d.id ?? NEW_KEY; // prefijo de ids, para que no se repitan entre filas
  return (
    <div className="space-y-3">
      <Field label="Nombre" htmlFor={`${p}-name`}>
        <Input id={`${p}-name`} value={d.name} onChange={set("name")} />
      </Field>
      <Field label="Categoría" htmlFor={`${p}-cat`}>
        <Input id={`${p}-cat`} value={d.category} onChange={set("category")} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Precio" htmlFor={`${p}-price`}>
          <Input id={`${p}-price`} type="number" inputMode="numeric" value={d.price} onChange={set("price")} />
        </Field>
        {d.line === "skincare" ? (
          <Field label="Duración (min)" htmlFor={`${p}-dur`}>
            <Input id={`${p}-dur`} type="number" inputMode="numeric" value={d.durationMin} onChange={set("durationMin")} />
          </Field>
        ) : (
          <Field label="Orden" htmlFor={`${p}-order`}>
            <Input id={`${p}-order`} type="number" inputMode="numeric" value={d.order} onChange={set("order")} />
          </Field>
        )}
      </div>
      {d.line === "skincare" && (
        <div className="grid grid-cols-2 gap-3">
          <Field label="Modalidad" htmlFor={`${p}-mod`}>
            <Select id={`${p}-mod`} value={d.modality} onChange={(e) => setD({ ...d, modality: e.target.value as Draft["modality"] })}>
              <option value="in_person">Presencial</option>
              <option value="virtual">Virtual</option>
            </Select>
          </Field>
          <Field label="Orden" htmlFor={`${p}-order2`}>
            <Input id={`${p}-order2`} type="number" inputMode="numeric" value={d.order} onChange={set("order")} />
          </Field>
        </div>
      )}
      {d.line === "skincare" && (
        <Field
          label="Etiqueta (opcional)"
          htmlFor={`${p}-badge`}
          hint='Sello corto que aparece arriba de la tarjeta, ej.: "Ideal 1ª sesión" o "Renovación y luminosidad".'
          error={d.badge.length > BADGE_MAX ? `Tiene ${d.badge.length} caracteres: el máximo es ${BADGE_MAX}. El texto largo va en la descripción.` : undefined}
        >
          <Input id={`${p}-badge`} value={d.badge} onChange={set("badge")} aria-describedby={`${p}-badge-count`} />
          <Counter id={`${p}-badge-count`} value={d.badge.length} max={BADGE_MAX} />
        </Field>
      )}
      <Field
        label="Descripción (opcional)"
        htmlFor={`${p}-desc`}
        hint='En la web se ven las primeras líneas y el resto con "Ver más". Podés usar saltos de línea (punto y aparte).'
        error={d.description.length > DESC_MAX ? `Tiene ${d.description.length} caracteres: el máximo es ${DESC_MAX}.` : undefined}
      >
        <Textarea id={`${p}-desc`} rows={8} value={d.description} onChange={set("description")} aria-describedby={`${p}-desc-count`} />
        <Counter id={`${p}-desc-count`} value={d.description.length} max={DESC_MAX} />
      </Field>
      {d.line === "skincare" && <ServicePhoto id={d.id} version={imageVersion} opacity={d.imageOpacity} onOpacity={(v) => setD({ ...d, imageOpacity: v })} />}
      {d.line === "makeup" && (
        <label className="flex min-h-11 items-center gap-2 text-sm">
          <input type="checkbox" className="h-5 w-5" checked={d.includesTrial} onChange={(e) => setD({ ...d, includesTrial: e.target.checked })} />
          Incluye prueba previa
        </label>
      )}
      <label className="flex min-h-11 items-center gap-2 text-sm">
        <input type="checkbox" className="h-5 w-5" checked={d.active} onChange={(e) => setD({ ...d, active: e.target.checked })} />
        Activo (visible en la web de turnos)
      </label>
      {d.line === "skincare" && (
        <ServiceCardPreview
          name={d.name}
          description={d.description}
          badge={d.badge}
          price={Number(d.price)}
          durationMin={Number(d.durationMin) || undefined}
          virtual={d.modality === "virtual"}
          imageUrl={d.id ? serviceImageUrl({ id: d.id, imageVersion }) : undefined}
          opacity={serviceImageOpacity({ imageOpacity: d.imageOpacity })}
          depositAmount={depositAmount}
        />
      )}
      <Feedback error={error} />
      <div className="grid grid-cols-[1fr_2fr] gap-2 pt-1">
        <Button variant="secondary" className="min-h-12" onClick={onCancel} disabled={saving}>
          {d.id ? "Cerrar" : "Cancelar"}
        </Button>
        <Button className="min-h-12" disabled={saving} onClick={onSave} aria-busy={saving}>
          {saving ? "Guardando…" : "Guardar"}
        </Button>
      </div>
    </div>
  );
}

/** Foto de fondo de la tarjeta del servicio, con su intensidad (50 % por defecto). */
function ServicePhoto({
  id,
  version,
  opacity,
  onOpacity,
}: {
  id?: string;
  version?: number;
  opacity: number;
  onOpacity: (v: number) => void;
}) {
  if (!id) {
    return <p className="rounded-[3px] bg-sand/70 p-3 text-xs text-muted">Guardá el servicio primero; después podés agregarle una foto.</p>;
  }
  const url = serviceImageUrl({ id, imageVersion: version });
  return (
    <div className="space-y-3 rounded-[4px] border border-line p-4">
      <div>
        <p className="text-[13px] font-semibold">Foto de la tarjeta (opcional)</p>
        <p className="text-xs leading-relaxed text-muted">
          Va de fondo, con el nombre y la descripción encima. Usá fotos tuyas, con buena luz. Se achica sola antes de subirse.
        </p>
      </div>
      {url && (
        <>
          <div className="max-w-xs space-y-1.5">
            <div className="flex items-center justify-between text-[13px]">
              <label htmlFor="s-opacity" className="font-semibold">
                Intensidad de la foto
              </label>
              <span className="tabular-nums text-muted">{opacity} %</span>
            </div>
            <input
              id="s-opacity"
              type="range"
              min={IMAGE_OPACITY_MIN}
              max={IMAGE_OPACITY_MAX}
              step={5}
              value={opacity}
              onChange={(e) => onOpacity(Number(e.target.value))}
              className="w-full accent-[#855c59]"
            />
            <div className="flex justify-between text-[11px] text-muted">
              <span>Más suave</span>
              {opacity !== IMAGE_OPACITY_DEFAULT && (
                <button type="button" className="underline" onClick={() => onOpacity(IMAGE_OPACITY_DEFAULT)}>
                  Volver a 50 %
                </button>
              )}
              <span>Más fuerte</span>
            </div>
            <p className="text-[11px] leading-relaxed text-muted">Se aplica al tocar «Guardar».</p>
          </div>
        </>
      )}
      <div className="flex flex-wrap gap-2">
        <PhotoUpload endpoint="/api/panel/servicios/imagen" fields={{ serviceId: id }} label={url ? "Cambiar foto" : "Subir foto"} />
        {url && <PhotoDelete url={`/api/panel/servicios/imagen?serviceId=${encodeURIComponent(id)}`} />}
      </div>
    </div>
  );
}

/** Contador de caracteres; se pone en rojo si se pasa del máximo (no corta el texto pegado). */
function Counter({ id, value, max }: { id: string; value: number; max: number }) {
  return (
    <p id={id} aria-live="polite" className={cx("text-right text-xs tabular-nums", value > max ? "font-semibold text-red-800" : "text-muted")}>
      {value}/{max}
    </p>
  );
}
