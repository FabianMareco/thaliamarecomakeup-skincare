"use client";

import { useEffect, useRef, useState } from "react";
import { Alert, Button, Card, cx, Field, Input } from "@/components/ui";
import { DEFAULT_GIFT_TEMPLATE, GIFT_LIMITS, GIFT_OVERLAY_PRESETS, type GiftTemplate } from "@/lib/domain/giftCards";
import { Feedback, useAction } from "../../../_components/actions";
import { FocalImageField, panelAssetUrl, UploadButton } from "../../../_components/FocalImageField";
import { resetGiftTemplateAction, saveGiftTemplateAction } from "../../../actions";

const CORNERS = [
  { value: "tl", label: "Arriba a la izquierda" },
  { value: "tr", label: "Arriba a la derecha" },
  { value: "bl", label: "Abajo a la izquierda" },
  { value: "br", label: "Abajo a la derecha" },
] as const;

const LAYOUTS = [
  { value: "left", label: "Izquierda" },
  { value: "right", label: "Derecha" },
  { value: "bottom", label: "Abajo" },
] as const;

/** Descarga lo que devuelve un POST (la vista de ejemplo en PNG o PDF). */
async function download(url: string, body: unknown, filename: string) {
  const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  if (!res.ok) throw new Error((await res.text()) || "No pudimos generar el archivo.");
  const href = URL.createObjectURL(await res.blob());
  const a = document.createElement("a");
  a.href = href;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(href), 10_000);
}

export function GiftTemplateEditor({ initial }: { initial: GiftTemplate }) {
  const [t, setT] = useState<GiftTemplate>(initial);
  const [saved, setSaved] = useState(JSON.stringify(initial));
  const [preview, setPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [downloading, setDownloading] = useState<null | "png" | "pdf">(null);
  const { pending, error, done, run, setError } = useAction();
  const dirty = JSON.stringify(t) !== saved;
  const previewUrl = useRef<string | null>(null);

  // Vista previa: el servidor dibuja la tarjeta con datos de ejemplo (igual que las reales).
  const key = JSON.stringify(t);
  useEffect(() => {
    const ctrl = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch("/api/panel/gift-cards/vista", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ template: JSON.parse(key) }),
          signal: ctrl.signal,
        });
        if (!res.ok) throw new Error((await res.text()) || "No pudimos dibujar la vista previa.");
        const url = URL.createObjectURL(await res.blob());
        if (previewUrl.current) URL.revokeObjectURL(previewUrl.current);
        previewUrl.current = url;
        setPreview(url);
        setPreviewError(null);
      } catch (e) {
        if (!ctrl.signal.aborted) setPreviewError(e instanceof Error ? e.message : "No pudimos dibujar la vista previa.");
      } finally {
        if (!ctrl.signal.aborted) setLoading(false);
      }
    }, 450);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [key]);

  // Aviso del navegador si sale con cambios sin guardar.
  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);

  const set = <K extends keyof GiftTemplate>(k: K, v: GiftTemplate[K]) => setT((x) => ({ ...x, [k]: v }));
  const setSeal = (v: Partial<GiftTemplate["seal"]>) => setT((x) => ({ ...x, seal: { ...x.seal, ...v } }));

  async function exportSample(formato: "png" | "pdf") {
    setError(null);
    setDownloading(formato);
    try {
      await download("/api/panel/gift-cards/vista", { template: t, formato }, `gift-card-ejemplo.${formato}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "No pudimos generar el archivo.");
    } finally {
      setDownloading(null);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:items-start">
      {/* Vista previa: arriba en el celular, fija al costado en la compu. */}
      <div className="space-y-2 lg:sticky lg:top-32">
        <div className="relative overflow-hidden rounded-[4px] border border-line bg-sand shadow-sm" style={{ aspectRatio: "1600 / 1000" }}>
          {preview && (
            // eslint-disable-next-line @next/next/no-img-element -- imagen generada al momento
            <img src={preview} alt="Vista previa de la gift card con datos de ejemplo" className="h-full w-full object-cover" />
          )}
          {loading && (
            <span role="status" className="absolute right-2 top-2 inline-flex items-center gap-2 rounded-full bg-paper/90 px-3 py-1 text-xs text-muted shadow-sm">
              <span aria-hidden className="h-3 w-3 animate-spin rounded-full border-2 border-current border-r-transparent" />
              Actualizando…
            </span>
          )}
        </div>
        <p className="text-xs text-muted">Vista previa con datos de ejemplo (Sofía, de parte de Mamá).</p>
        {previewError && <Alert tone="danger">{previewError}</Alert>}
      </div>

      <div className="space-y-4">
        <Card className="space-y-4">
          <h2 className="font-medium">Foto de fondo</h2>
          <FocalImageField
            scope="private"
            label={null}
            value={t.photo}
            onChange={(v) => set("photo", v ? { ...v, zoom: t.photo?.zoom ?? 1 } : null)}
            srcFor={panelAssetUrl}
          />
          {t.photo ? (
            <>
              <Range id="gc-zoom" label="Zoom" value={t.photo.zoom} min={GIFT_LIMITS.zoomMin} max={GIFT_LIMITS.zoomMax} step={0.05} format={(v) => `${v.toFixed(2)}×`} onChange={(v) => set("photo", t.photo && { ...t.photo, zoom: v })} />
              <Range id="gc-blur" label="Desenfoque" value={t.blur} min={0} max={GIFT_LIMITS.blurMax} step={1} format={(v) => (v === 0 ? "Sin desenfoque" : String(v))} onChange={(v) => set("blur", v)} />
            </>
          ) : (
            <p className="text-xs text-muted">Sin foto, el fondo es un degradé suave del color de la capa.</p>
          )}
        </Card>

        <Card className="space-y-4">
          <h2 className="font-medium">Capa de color</h2>
          <div className="flex flex-wrap items-center gap-2" role="radiogroup" aria-label="Color de la capa">
            {GIFT_OVERLAY_PRESETS.map((p) => (
              <button
                key={p.value}
                type="button"
                role="radio"
                aria-checked={t.overlayColor.toLowerCase() === p.value}
                onClick={() => set("overlayColor", p.value)}
                className={cx(
                  "flex min-h-11 items-center gap-2 rounded-full border px-3 text-sm",
                  t.overlayColor.toLowerCase() === p.value ? "border-espresso bg-sand" : "border-line bg-paper",
                )}
              >
                <span aria-hidden className="h-5 w-5 rounded-full border border-line" style={{ background: p.value }} />
                {p.label}
              </button>
            ))}
            <label className="flex min-h-11 items-center gap-2 rounded-full border border-line bg-paper px-3 text-sm">
              <input type="color" value={t.overlayColor} onChange={(e) => set("overlayColor", e.target.value)} className="h-6 w-6 cursor-pointer rounded-full border-0 bg-transparent p-0" />
              Otro color
            </label>
          </div>
          <Range id="gc-opacity" label="Intensidad de la capa sobre la foto" value={t.overlayOpacity} min={0} max={GIFT_LIMITS.overlayOpacityMax} step={5} format={(v) => `${v} %`} onChange={(v) => set("overlayOpacity", v)} />
          <p className="text-xs text-muted">El bloque de texto siempre lleva el color casi sólido, para que se lea bien sobre cualquier foto.</p>
        </Card>

        <Card className="space-y-4">
          <h2 className="font-medium">Ubicación</h2>
          <Segmented label="Bloque de texto" options={LAYOUTS} value={t.layout} onChange={(v) => set("layout", v)} />
          <Segmented label="Sello" options={CORNERS} value={t.seal.corner} onChange={(v) => setSeal({ corner: v })} grid />
        </Card>

        <Card className="space-y-4">
          <h2 className="font-medium">Sello</h2>
          {t.seal.custom ? (
            <div className="flex flex-wrap items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element -- imagen privada del panel */}
              <img src={panelAssetUrl(t.seal.custom.fileId)} alt="Sello propio" className="h-16 w-16 rounded-full border border-line bg-paper object-contain" />
              <Button type="button" variant="ghost" onClick={() => setSeal({ custom: null })}>
                Usar el monograma
              </Button>
            </div>
          ) : (
            <p className="text-sm text-muted">Monograma con «{"Thalía Mareco · Skincare & Makeup"}» alrededor.</p>
          )}
          <UploadButton scope="private" format="png" label={t.seal.custom ? "Cambiar sello (PNG)" : "Subir sello propio (PNG)"} onUploaded={(f) => setSeal({ custom: f })} />
          <Range id="gc-seal-op" label="Opacidad del sello" value={t.seal.opacity} min={20} max={100} step={5} format={(v) => `${v} %`} onChange={(v) => setSeal({ opacity: v })} />
        </Card>

        <Card className="space-y-4">
          <h2 className="font-medium">Textos fijos</h2>
          <TextField id="gc-title" label="Título" value={t.title} max={GIFT_LIMITS.title} onChange={(v) => set("title", v)} />
          <TextField id="gc-closing" label="Frase de cierre (opcional)" value={t.closing} max={GIFT_LIMITS.closing} onChange={(v) => set("closing", v)} />
          <TextField id="gc-terms" label="Condiciones (opcional)" value={t.terms} max={GIFT_LIMITS.terms} onChange={(v) => set("terms", v)} />
        </Card>

        <Card className="space-y-3">
          <h2 className="font-medium">Ejemplo y diseño original</h2>
          <p className="text-xs text-muted">Descargá cómo queda con datos de ejemplo (incluye los cambios sin guardar).</p>
          <div className="grid grid-cols-2 gap-2">
            <Button variant="secondary" disabled={!!downloading} onClick={() => exportSample("png")}>
              {downloading === "png" ? "Generando…" : "Ejemplo PNG"}
            </Button>
            <Button variant="secondary" disabled={!!downloading} onClick={() => exportSample("pdf")}>
              {downloading === "pdf" ? "Generando…" : "Ejemplo PDF"}
            </Button>
          </div>
          {confirmReset ? (
            <div className="space-y-2 rounded-[3px] border border-amber-300 bg-amber-50 p-3">
              <p className="text-sm">¿Volver al diseño original? Se quita la foto y se guardan los textos de fábrica.</p>
              <div className="grid grid-cols-2 gap-2">
                <Button variant="secondary" onClick={() => setConfirmReset(false)}>
                  Cancelar
                </Button>
                <Button
                  variant="danger"
                  disabled={pending}
                  onClick={() =>
                    run(() => resetGiftTemplateAction(), "Volviste al diseño original.", () => {
                      setT(DEFAULT_GIFT_TEMPLATE);
                      setSaved(JSON.stringify(DEFAULT_GIFT_TEMPLATE));
                      setConfirmReset(false);
                    })
                  }
                >
                  Restaurar
                </Button>
              </div>
            </div>
          ) : (
            <Button variant="ghost" className="w-full" onClick={() => setConfirmReset(true)}>
              Restaurar diseño original
            </Button>
          )}
        </Card>

        {/* Solo Guardar queda fijo abajo (compacto, para no tapar la foto ni los controles). */}
        <div className="sticky bottom-16 z-10 space-y-2 rounded-[4px] border border-line bg-ivory/95 p-2.5 shadow-sm backdrop-blur md:bottom-3">
          <Feedback error={error} done={dirty ? null : done} />
          <div className="flex items-center gap-3">
            <p className={cx("flex-1 text-xs", dirty ? "font-semibold text-amber-800" : "text-muted")}>{dirty ? "Cambios sin guardar" : "Todo guardado"}</p>
            <Button
              className="min-h-12 flex-[2]"
              disabled={pending || !dirty || !t.title.trim()}
              onClick={() => run(() => saveGiftTemplateAction(t), "Plantilla guardada. Las próximas gift cards salen con este diseño.", () => setSaved(JSON.stringify(t)))}
            >
              {pending ? "Guardando…" : "Guardar plantilla"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

function Range({ id, label, value, min, max, step, format, onChange }: { id: string; label: string; value: number; min: number; max: number; step: number; format: (v: number) => string; onChange: (v: number) => void }) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-[13px] font-semibold">
          {label}
        </label>
        <span className="text-xs tabular-nums text-muted">{format(value)}</span>
      </div>
      <input id={id} type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="h-11 w-full accent-[#855c59]" />
    </div>
  );
}

function Segmented<V extends string>({ label, options, value, onChange, grid }: { label: string; options: readonly { value: V; label: string }[]; value: V; onChange: (v: V) => void; grid?: boolean }) {
  return (
    <fieldset className="space-y-1.5">
      <legend className="text-[13px] font-semibold">{label}</legend>
      <div className={cx("gap-2", grid ? "grid grid-cols-2" : "flex")}>
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            aria-pressed={value === o.value}
            onClick={() => onChange(o.value)}
            className={cx("min-h-11 flex-1 rounded-[3px] border px-3 text-sm", value === o.value ? "border-espresso bg-espresso text-ivory" : "border-line bg-paper hover:bg-sand")}
          >
            {o.label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

function TextField({ id, label, value, max, onChange }: { id: string; label: string; value: string; max: number; onChange: (v: string) => void }) {
  return (
    <Field label={label} htmlFor={id} error={value.length > max ? `Máximo ${max} caracteres.` : undefined}>
      <Input id={id} value={value} maxLength={max} onChange={(e) => onChange(e.target.value)} />
      <p className={cx("text-right text-xs tabular-nums", value.length >= max ? "font-semibold text-amber-800" : "text-muted")}>
        {value.length}/{max}
      </p>
    </Field>
  );
}
