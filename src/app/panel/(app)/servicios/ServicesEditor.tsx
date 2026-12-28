"use client";

import { useState } from "react";
import { cardTone } from "@/components/palette";
import { Badge, Button, Card, cx, Field, Input, Select, Textarea } from "@/components/ui";
import { serviceImageUrl } from "@/lib/domain/serviceImage";
import { formatARS } from "@/lib/domain/money";
import type { Line, Service } from "@/lib/domain/types";
import { Feedback, useAction } from "../../_components/actions";
import { PhotoDelete, PhotoUpload } from "../../_components/PhotoUpload";
import { saveServiceAction } from "../../actions";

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
});

export function ServicesEditor({ services }: { services: Service[] }) {
  const [line, setLine] = useState<Line>("skincare");
  const [editing, setEditing] = useState<Draft | null>(null);
  const list = services.filter((s) => s.line === line);
  const nextOrder = (list.at(-1)?.order ?? 0) + 10;

  return (
    <div className="space-y-4">
      <div className="flex rounded-full border border-line bg-white p-0.5 text-sm">
        {(["skincare", "makeup"] as const).map((l) => (
          <button key={l} type="button" onClick={() => setLine(l)} className={cx("flex-1 rounded-full px-3 py-2", line === l ? "bg-ink text-white" : "text-muted")}>
            {l === "skincare" ? "Skincare" : "Maquillaje"}
          </button>
        ))}
      </div>

      {editing ? (
        <ServiceForm
          key={editing.id ?? "nuevo"}
          draft={{ ...editing, imageVersion: services.find((x) => x.id === editing.id)?.imageVersion }}
          onClose={() => setEditing(null)}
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
              className={cx("w-full rounded-2xl border-2 p-4 text-left transition-colors hover:border-plum", cardTone(i).card, !s.active && "opacity-60")}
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
                <div className="flex shrink-0 flex-col items-end gap-1">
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

function ServiceForm({ draft, onClose }: { draft: Draft; onClose: () => void }) {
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
        <Field label="Etiqueta (opcional)" htmlFor="s-badge" hint={`Sello corto que aparece arriba de la tarjeta, ej.: "Ideal 1ª sesión". ${d.badge.length}/40`}>
          <Input id="s-badge" maxLength={40} value={d.badge} onChange={set("badge")} />
        </Field>
      )}
      <Field
        label="Descripción (opcional)"
        htmlFor="s-desc"
        hint={`${d.description.length}/1500 caracteres. En la web se ven las primeras líneas y el resto con "Ver más". Podés usar saltos de línea.`}
      >
        <Textarea id="s-desc" rows={6} maxLength={1500} value={d.description} onChange={set("description")} />
      </Field>
      {d.line === "skincare" && <ServicePhoto id={d.id} version={draft.imageVersion} name={d.name} />}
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

/** Foto de fondo de la tarjeta del servicio (al 50 % en la web). */
function ServicePhoto({ id, version, name }: { id?: string; version?: number; name: string }) {
  if (!id) {
    return <p className="rounded-[3px] bg-sand/70 p-3 text-xs text-muted">Guardá el servicio primero; después podés agregarle una foto.</p>;
  }
  const url = serviceImageUrl({ id, imageVersion: version });
  return (
    <div className="space-y-3 rounded-[4px] border border-line p-4">
      <div>
        <p className="text-[13px] font-semibold">Foto de la tarjeta (opcional)</p>
        <p className="text-xs leading-relaxed text-muted">
          Va de fondo al 50 %, con el nombre y la descripción encima. Usá fotos tuyas, con buena luz. Se achica sola antes de subirse.
        </p>
      </div>
      {url && (
        <div className="relative aspect-[4/3] w-full max-w-xs overflow-hidden rounded-[3px] border border-line bg-paper">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={url} alt={`Foto de ${name}`} className="absolute inset-0 h-full w-full object-cover opacity-50" />
          <p className="absolute inset-x-3 bottom-3 font-display text-xl font-semibold leading-tight">{name}</p>
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        <PhotoUpload endpoint="/api/panel/servicios/imagen" fields={{ serviceId: id }} label={url ? "Cambiar foto" : "Subir foto"} />
        {url && <PhotoDelete url={`/api/panel/servicios/imagen?serviceId=${encodeURIComponent(id)}`} />}
      </div>
    </div>
  );
}
