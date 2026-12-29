"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { CATEGORY_DOORS, CategoryDoor } from "@/components/CategoryDoor";
import { Button, Card, cx, Field, Input } from "@/components/ui";
import { CATEGORY_ALT_MAX, CATEGORY_KEYS, CATEGORY_LABEL, DEFAULT_CATEGORY_LOOK, doorLook, publicAssetUrl, type CategoryKey, type CategoryLook } from "@/lib/domain/categories";
import { Feedback, useAction } from "../../../_components/actions";
import { ColorChoice, Range } from "../../../_components/controls";
import { FocalImageField } from "../../../_components/FocalImageField";
import { resetCategoryLookAction, saveCategoryLookAction } from "../../../actions";

const PRESETS = [
  { label: "Papel", value: "#fcf8f7" },
  { label: "Rosa empolvado", value: "#e9d6d0" },
  { label: "Cacao", value: "#302724" },
  { label: "Rosa viejo", value: "#855c59" },
] as const;

export function CategoriesEditor({ initial }: { initial: Record<CategoryKey, CategoryLook> }) {
  return (
    <div className="space-y-6">
      {CATEGORY_KEYS.map((k) => (
        <CategoryCard key={k} k={k} initial={initial[k]} />
      ))}
    </div>
  );
}

function CategoryCard({ k, initial }: { k: CategoryKey; initial: CategoryLook }) {
  const [look, setLook] = useState(initial);
  const [saved, setSaved] = useState(JSON.stringify(initial));
  const [device, setDevice] = useState<"mobile" | "desktop">("mobile");
  const [confirmReset, setConfirmReset] = useState(false);
  const { pending, error, done, run } = useAction();
  const dirty = JSON.stringify(look) !== saved;
  const set = <K extends keyof CategoryLook>(key: K, v: CategoryLook[K]) => setLook((x) => ({ ...x, [key]: v }));
  const isDefault = JSON.stringify(look) === JSON.stringify(DEFAULT_CATEGORY_LOOK[k]);

  return (
    <Card className="space-y-5">
      <h2 className="font-display text-2xl font-medium">{CATEGORY_LABEL[k]}</h2>

      <div className="space-y-2">
        <div className="flex gap-2" role="group" aria-label="Vista previa">
          {(["mobile", "desktop"] as const).map((d) => (
            <button
              key={d}
              type="button"
              aria-pressed={device === d}
              onClick={() => setDevice(d)}
              className={cx("min-h-10 flex-1 rounded-[3px] border px-3 text-xs font-semibold uppercase tracking-[0.1em]", device === d ? "border-espresso bg-espresso text-ivory" : "border-line bg-paper")}
            >
              {d === "mobile" ? "Celular" : "Compu"}
            </button>
          ))}
        </div>
        <Scaled width={device === "mobile" ? 360 : 600}>
          <CategoryDoor {...CATEGORY_DOORS[k]} look={doorLook(look, k)} size={device} preview />
        </Scaled>
        <p className="text-xs text-muted">{device === "mobile" ? "Así se ve en el celular (ancho completo)." : "Así se ve en la compu (media pantalla)."}</p>
      </div>

      <FocalImageField
        scope="public"
        label={look.image ? "Foto propia" : "Foto: la de fábrica"}
        value={look.image}
        srcFor={publicAssetUrl}
        onChange={(v) => set("image", v)}
      />

      <div className="space-y-3">
        <p className="text-[13px] font-semibold">Capa de color</p>
        <ColorChoice label="Color de la capa" presets={PRESETS} value={look.overlayColor} onChange={(v) => set("overlayColor", v)} />
        <Range id={`cat-${k}-op`} label="Intensidad de la capa" value={look.overlayOpacity} min={0} max={90} step={5} format={(v) => `${v} %`} onChange={(v) => set("overlayOpacity", v)} />
        <p className="text-xs text-muted">Con capa oscura el texto va claro, y al revés. Abajo siempre hay un velo para que se lea.</p>
      </div>

      <Field label="Descripción de la foto (opcional)" htmlFor={`cat-${k}-alt`} hint="Para quienes usan lector de pantalla, ej.: «Thalía haciendo una limpieza facial». Si es solo decorativa, dejalo vacío.">
        <Input id={`cat-${k}-alt`} value={look.alt} maxLength={CATEGORY_ALT_MAX} onChange={(e) => set("alt", e.target.value)} />
      </Field>

      <Feedback error={error} done={dirty ? null : done} />
      {dirty && <p className="text-xs font-semibold text-amber-800">Tenés cambios sin guardar.</p>}
      <div className="grid grid-cols-[1fr_2fr] gap-2">
        <Button variant="secondary" className="min-h-12" disabled={pending || isDefault} onClick={() => setConfirmReset(true)}>
          Restaurar
        </Button>
        <Button
          className="min-h-12"
          disabled={pending || !dirty}
          onClick={() => run(() => saveCategoryLookAction(k, look), "Guardado. Ya se ve así en la página de turnos.", () => setSaved(JSON.stringify(look)))}
        >
          {pending ? "Guardando…" : "Guardar"}
        </Button>
      </div>
      {confirmReset && (
        <div className="space-y-2 rounded-[3px] border border-amber-300 bg-amber-50 p-3">
          <p className="text-sm">¿Volver a la foto y los colores de fábrica para {CATEGORY_LABEL[k]}?</p>
          <div className="grid grid-cols-2 gap-2">
            <Button variant="secondary" onClick={() => setConfirmReset(false)}>
              Cancelar
            </Button>
            <Button
              variant="danger"
              disabled={pending}
              onClick={() =>
                run(() => resetCategoryLookAction(k), "Volviste al diseño de fábrica.", () => {
                  setLook(DEFAULT_CATEGORY_LOOK[k]);
                  setSaved(JSON.stringify(DEFAULT_CATEGORY_LOOK[k]));
                  setConfirmReset(false);
                })
              }
            >
              Restaurar
            </Button>
          </div>
        </div>
      )}
    </Card>
  );
}

/** Dibuja el contenido a `width` px y lo achica para que entre en el ancho disponible. */
function Scaled({ width, children }: { width: number; children: ReactNode }) {
  const outer = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [height, setHeight] = useState<number | undefined>(undefined);
  useEffect(() => {
    const o = outer.current;
    const i = inner.current;
    if (!o || !i) return;
    const update = () => {
      const s = Math.min(1, o.clientWidth / width);
      setScale(s);
      setHeight(i.offsetHeight * s);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(o);
    ro.observe(i);
    return () => ro.disconnect();
  }, [width]);
  return (
    <div ref={outer} className="overflow-hidden rounded-[3px] border border-line" style={{ height }}>
      <div ref={inner} style={{ width, transform: `scale(${scale})`, transformOrigin: "top left" }}>
        {children}
      </div>
    </div>
  );
}
