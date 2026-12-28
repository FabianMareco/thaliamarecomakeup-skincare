"use client";

import { useState } from "react";
import { cardTone } from "@/components/palette";
import { Badge, Button, Card, cx, Field, Input, Select, Textarea } from "@/components/ui";
import { IMAGE_OPACITY_DEFAULT, IMAGE_OPACITY_MAX, IMAGE_OPACITY_MIN, serviceImageOpacity, serviceImageUrl } from "@/lib/domain/serviceImage";
import { formatARS } from "@/lib/domain/money";
import type { Line, Service } from "@/lib/domain/types";
import { Feedback, useAction } from "../../_components/actions";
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

export function ServicesEditor({ services, depositAmount }: { services: Service[]; depositAmount: number }) {
  const [line, setLine] = useState<Line>("skincare");
  const [editing, setEditing] = useState<Draft | null>(null);
  const list = services.filter((s) => s.line === line);
  const nextOrder = (list.at(-1)?.order ?? 0) + 10;

  return (
    <div className="space-y-4">
      <div className="flex overflow-hidden rounded-[3px] border border-line text-[12px] font-semibold uppercase tracking-[0.12em]">
        {(["skincare", "makeup"] as const).map((l) => (
          <button key={l} type="button" onClick={() => setLine(l)} className={cx("min-h-11 flex-1 px-3", line === l ? "bg-espresso text-ivory" : "bg-paper text-ink hover:bg-sand")}>
            {l === "skincare" ? "Skincare" : "Maquillaje"}
          </button>
        ))}
      </div>

      {editing ? (
        <ServiceForm
          key={editing.id ?? "nuevo"}
          draft={{ ...editing, imageVersion: services.find((x) => x.id === editing.id)?.imageVersion }}
          onClose={() => setEditing(null)}
          depositAmount={depositAmount}
        />
      ) : (
        <Button
          className="w-full"
          onClick={() =>
            setEditing({
              line,
              category: list[0]?.category ?? "",
              name: "",
              description: "",
              badge: "",
              price: "",
              durationMin: line === "skincare" ? "60" : "",
              modality: "in_person",
              includesTrial: false,
              active: true,
              order: String(nextOrder),
              imageOpacity: IMAGE_OPACITY_DEFAULT,
            })
          }
        >
          + Nuevo servicio
        </Button>
      )}

      <ul className="space-y-2">
        {list.map((s, i) => (
          <li key={s.id}>
            <button
              type="button"
              onClick={() => setEditing(toDraft(s))}
              className={cx("w-full rounded-[4px] border border-l-[3px] border-line p-4 text-left transition-colors hover:border-champagne", cardTone(i).card, !s.active && "opacity-60")}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs text-muted">{s.category}</p>
                  <p className="font-medium leading-snug">{s.name}</p>
                  <p className="text-sm text-muted">
                    {formatARS(s.price)}
                    {s.durationMin ? ` · ${s.durationMin} min` : ""}
                    {s.modality === "virtual" ? " · virtual" : ""}
                    {s.includesTrial ? " · incluye prueba" : ""}
                  </p>
                </div>
                <div className="flex max-w-[45%] shrink-0 flex-col items-end gap-1 text-right">
                  {!s.active && <Badge tone="danger">Inactivo</Badge>}
                  {s.badge && <Badge tone="accent">{s.badge}</Badge>}
                </div>
              </div>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ServiceForm({ draft, onClose, depositAmount }: { draft: Draft; onClose: () => void; depositAmount: number }) {
  const { pending, error, run } = useAction();
  const [d, setD] = useState(draft);
  const set = (k: keyof Draft) => (e: { target: { value: string } }) => setD({ ...d, [k]: e.target.value });
  return (
    <Card className="space-y-3">
      <h2 className="font-medium">{d.id ? "Editar servicio" : "Nuevo servicio"}</h2>
      <Field label="Nombre" htmlFor="s-name">
        <Input id="s-name" value={d.name} onChange={set("name")} />
      </Field>
      <Field label="Categoría" htmlFor="s-cat">
        <Input id="s-cat" value={d.category} onChange={set("category")} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Precio" htmlFor="s-price">
          <Input id="s-price" type="number" inputMode="numeric" value={d.price} onChange={set("price")} />
        </Field>
        {d.line === "skincare" ? (
          <Field label="Duración (min)" htmlFor="s-dur">
            <Input id="s-dur" type="number" inputMode="numeric" value={d.durationMin} onChange={set("durationMin")} />
          </Field>
        ) : (
          <Field label="Orden" htmlFor="s-order">
            <Input id="s-order" type="number" inputMode="numeric" value={d.order} onChange={set("order")} />
          </Field>
        )}
      </div>
      {d.line === "skincare" && (
        <div className="grid grid-cols-2 gap-3">
          <Field label="Modalidad" htmlFor="s-mod">
            <Select id="s-mod" value={d.modality} onChange={(e) => setD({ ...d, modality: e.target.value as Draft["modality"] })}>
              <option value="in_person">Presencial</option>
              <option value="virtual">Virtual</option>
            </Select>
          </Field>
          <Field label="Orden" htmlFor="s-order2">
            <Input id="s-order2" type="number" inputMode="numeric" value={d.order} onChange={set("order")} />
          </Field>
        </div>
      )}
      {d.line === "skincare" && (
        <Field
          label="Etiqueta (opcional)"
          htmlFor="s-badge"
          hint='Sello corto que aparece arriba de la tarjeta, ej.: "Ideal 1ª sesión" o "Renovación y luminosidad".'
          error={d.badge.length > BADGE_MAX ? `Tiene ${d.badge.length} caracteres: el máximo es ${BADGE_MAX}. El texto largo va en la descripción.` : undefined}
        >
          <Input id="s-badge" value={d.badge} onChange={set("badge")} aria-describedby="s-badge-count" />
          <Counter id="s-badge-count" value={d.badge.length} max={BADGE_MAX} />
        </Field>
      )}
      <Field
        label="Descripción (opcional)"
        htmlFor="s-desc"
        hint='En la web se ven las primeras líneas y el resto con "Ver más". Podés usar saltos de línea (punto y aparte).'
        error={d.description.length > DESC_MAX ? `Tiene ${d.description.length} caracteres: el máximo es ${DESC_MAX}.` : undefined}
      >
        <Textarea id="s-desc" rows={10} value={d.description} onChange={set("description")} aria-describedby="s-desc-count" />
        <Counter id="s-desc-count" value={d.description.length} max={DESC_MAX} />
      </Field>
      {d.line === "skincare" && (
        <ServicePhoto id={d.id} version={draft.imageVersion} opacity={d.imageOpacity} onOpacity={(v) => setD({ ...d, imageOpacity: v })} />
      )}
      {d.line === "makeup" && (
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" className="h-5 w-5" checked={d.includesTrial} onChange={(e) => setD({ ...d, includesTrial: e.target.checked })} />
          Incluye prueba previa
        </label>
      )}
      <label className="flex items-center gap-2 text-sm">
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
          imageUrl={d.id ? serviceImageUrl({ id: d.id, imageVersion: draft.imageVersion }) : undefined}
          opacity={serviceImageOpacity({ imageOpacity: d.imageOpacity })}
          depositAmount={depositAmount}
        />
      )}
      <Feedback error={error} />
      <div className="flex gap-2">
        <Button variant="secondary" onClick={onClose} disabled={pending}>
          Cancelar
        </Button>
        <Button
          className="flex-1"
          disabled={pending}
          onClick={() =>
            run(
              () =>
                saveServiceAction({
                  ...d,
                  price: Number(d.price),
                  order: Number(d.order),
                  durationMin: d.line === "skincare" ? Number(d.durationMin) : undefined,
                }),
              undefined,
              onClose,
            )
          }
        >
          Guardar
        </Button>
      </div>
    </Card>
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
