"use client";

import { useEffect, useRef, useState } from "react";
import { Alert, Button, buttonClass, cx, Field, Input, Textarea } from "@/components/ui";
import { resizeImage } from "@/lib/client/resizeImage";
import {
  MAX_POST_PHOTO_BYTES,
  POST_DEFAULTS,
  POST_LIMITS,
  POST_TEMPLATE_LABELS,
  POST_TEMPLATES,
  type PostFormat,
  type PostTemplate,
  type PostTexts,
} from "@/lib/domain/posts";

// Editor de posteos: los textos de cada plantilla quedan guardados en este navegador
// (localStorage), así Thalía retoma donde dejó. La foto de fondo no se guarda.
const STORAGE_KEY = "tm-posteos-v1";

type Saved = Partial<Record<PostTemplate, PostTexts>>;

function loadSaved(): Saved {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}") as Saved;
  } catch {
    return {};
  }
}

const chip = (active: boolean) =>
  cx(
    "inline-flex min-h-11 items-center px-4 text-[12px] font-semibold uppercase tracking-[0.12em]",
    active ? "bg-espresso text-ivory" : "bg-paper text-ink hover:bg-sand",
  );

export function PostEditor() {
  const [template, setTemplate] = useState<PostTemplate>("portada");
  const [format, setFormat] = useState<PostFormat>("post");
  const [texts, setTexts] = useState<Record<PostTemplate, PostTexts>>(POST_DEFAULTS);
  const [showSite, setShowSite] = useState(true);
  const [photo, setPhoto] = useState<Blob | null>(null);
  const [veil, setVeil] = useState(70);
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const loaded = useRef(false);

  // Retoma los textos guardados en este navegador.
  useEffect(() => {
    const saved = loadSaved();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- se lee localStorage una sola vez al abrir
    setTexts((t) => ({ ...t, ...saved }));
    loaded.current = true;
  }, []);
  useEffect(() => {
    if (loaded.current) localStorage.setItem(STORAGE_KEY, JSON.stringify(texts));
  }, [texts]);

  const t = texts[template];
  const set = (k: keyof PostTexts, v: string) => setTexts((all) => ({ ...all, [template]: { ...all[template], [k]: v } }));

  // Vista previa: se vuelve a dibujar medio segundo después del último cambio.
  useEffect(() => {
    const ctrl = new AbortController();
    const id = setTimeout(async () => {
      setBusy(true);
      try {
        const form = new FormData();
        form.set("spec", JSON.stringify({ template, format, ...t, veil, showSite }));
        if (photo) form.set("photo", photo, "fondo.jpg");
        const res = await fetch("/api/panel/imagen/posteo", { method: "POST", body: form, signal: ctrl.signal });
        if (!res.ok) throw new Error((await res.text()) || "No pudimos generar la imagen.");
        const url = URL.createObjectURL(await res.blob());
        setPreview((old) => {
          if (old) URL.revokeObjectURL(old);
          return url;
        });
        setError(null);
      } catch (e) {
        if (!ctrl.signal.aborted) setError(e instanceof Error ? e.message : "No pudimos generar la imagen.");
      } finally {
        if (!ctrl.signal.aborted) setBusy(false);
      }
    }, 500);
    return () => {
      clearTimeout(id);
      ctrl.abort();
    };
  }, [template, format, t, veil, showSite, photo]);

  async function pickPhoto(file: File) {
    setError(null);
    try {
      const img = await resizeImage(file, 1920, MAX_POST_PHOTO_BYTES);
      setPhoto(img.blob);
    } catch (e) {
      setError(e instanceof Error ? e.message : "No pudimos usar esa foto. Probá con otra.");
    } finally {
      if (fileInput.current) fileInput.current.value = "";
    }
  }

  const count = (v: string, max: number) => (
    <span className={cx("tabular-nums", v.length > max ? "font-semibold text-red-800" : "")}>
      {v.length}/{max}
    </span>
  );

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="space-y-5">
        <div className="space-y-2">
          <p className="text-[13px] font-semibold text-ink">Plantilla</p>
          <div className="flex overflow-hidden rounded-[3px] border border-line">
            {POST_TEMPLATES.map((p) => (
              <button key={p} type="button" className={cx(chip(p === template), "flex-1 justify-center")} onClick={() => setTemplate(p)}>
                {POST_TEMPLATE_LABELS[p]}
              </button>
            ))}
          </div>
        </div>
        <div className="space-y-2">
          <p className="text-[13px] font-semibold text-ink">Formato</p>
          <div className="flex overflow-hidden rounded-[3px] border border-line">
            <button type="button" className={cx(chip(format === "post"), "flex-1 justify-center")} onClick={() => setFormat("post")}>
              Post 4:5
            </button>
            <button type="button" className={cx(chip(format === "story"), "flex-1 justify-center")} onClick={() => setFormat("story")}>
              Historia 9:16
            </button>
          </div>
        </div>

        <Field label="Sobretítulo" htmlFor="p-eyebrow" hint="Por ejemplo «01 — Skincare». Dejalo vacío para sacarlo.">
          <Input id="p-eyebrow" value={t.eyebrow} maxLength={POST_LIMITS.eyebrow} onChange={(e) => set("eyebrow", e.target.value)} />
        </Field>
        <Field label="Título" htmlFor="p-title" hint="Lo que pongas entre *asteriscos* sale en cursiva rosa. Ej.: Novias, 15 años *y eventos*">
          <Input id="p-title" value={t.title} maxLength={POST_LIMITS.title} onChange={(e) => set("title", e.target.value)} />
        </Field>
        <Field label="Lista (opcional)" htmlFor="p-list" hint={`Un ítem por renglón, hasta ${POST_LIMITS.list}. Salen numerados 01, 02…`}>
          <Textarea id="p-list" rows={4} value={t.list} onChange={(e) => set("list", e.target.value)} />
        </Field>
        <Field label="Texto" htmlFor="p-text">
          <Textarea id="p-text" rows={3} value={t.text} maxLength={POST_LIMITS.text} onChange={(e) => set("text", e.target.value)} />
          <p className="text-right text-xs text-muted">{count(t.text, POST_LIMITS.text)}</p>
        </Field>
        <Field label="Línea destacada (opcional)" htmlFor="p-note" hint="Sale en versalitas. Ej.: En el estudio o a domicilio">
          <Input id="p-note" value={t.note} maxLength={POST_LIMITS.note} onChange={(e) => set("note", e.target.value)} />
        </Field>
        <Field label="Franja de abajo (opcional)" htmlFor="p-cta" hint="Ej.: Reservá tu turno. Vacía: sin franja oscura.">
          <Input id="p-cta" value={t.cta} maxLength={POST_LIMITS.cta} onChange={(e) => set("cta", e.target.value)} />
        </Field>
        <label className="flex min-h-11 items-center gap-3 text-sm">
          <input type="checkbox" className="h-5 w-5 accent-[#855c59]" checked={showSite} onChange={(e) => setShowSite(e.target.checked)} />
          Mostrar la dirección de la web y tu Instagram
        </label>

        <div className="space-y-3 rounded-[3px] border border-line bg-paper p-4">
          <p className="text-[13px] font-semibold text-ink">Foto de fondo (opcional)</p>
          <p className="text-xs leading-relaxed text-muted">Usá solo fotos tuyas o con permiso de la clienta. La foto no se guarda en la web: solo se usa para esta imagen.</p>
          <input
            ref={fileInput}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
            className="sr-only"
            id="p-photo"
            onChange={(e) => e.target.files?.[0] && pickPhoto(e.target.files[0])}
          />
          <div className="flex flex-wrap gap-2">
            <label htmlFor="p-photo" className={buttonClass("secondary", "cursor-pointer px-4")}>
              {photo ? "Cambiar foto" : "Elegir foto"}
            </label>
            {photo && (
              <Button type="button" variant="ghost" className="px-4" onClick={() => setPhoto(null)}>
                Quitar foto
              </Button>
            )}
          </div>
          {photo && (
            <Field label={`Transparencia del velo: ${veil} %`} htmlFor="p-veil" hint="Más velo: la foto se ve más suave y el texto se lee mejor.">
              <input id="p-veil" type="range" min={0} max={95} step={5} value={veil} onChange={(e) => setVeil(Number(e.target.value))} className="w-full accent-[#855c59]" />
            </Field>
          )}
        </div>

        <Button type="button" variant="ghost" className="px-0" onClick={() => setTexts((all) => ({ ...all, [template]: POST_DEFAULTS[template] }))}>
          Volver a los textos originales de esta plantilla
        </Button>
      </div>

      <div className="space-y-3 lg:sticky lg:top-40 lg:self-start">
        <div className={cx("relative mx-auto overflow-hidden rounded-[3px] border border-line bg-sand", format === "story" ? "aspect-[9/16] max-w-[22rem]" : "aspect-[4/5] max-w-[26rem]")}>
          {preview && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={preview} alt="Vista previa del posteo" className={cx("h-full w-full object-cover transition-opacity", busy && "opacity-60")} />
          )}
          {busy && !preview && <p className="absolute inset-0 flex items-center justify-center text-sm text-muted">Generando…</p>}
        </div>
        {error && <Alert tone="danger">{error}</Alert>}
        <a
          href={preview ?? undefined}
          download={`posteo-${template}-${format === "story" ? "historia" : "post"}.png`}
          aria-disabled={!preview || busy}
          className={buttonClass("primary", cx("w-full", (!preview || busy) && "pointer-events-none opacity-50"))}
        >
          Descargar imagen
        </a>
        <p className="text-center text-xs text-muted">Se descarga en alta calidad (1080 px de ancho), lista para subir.</p>
      </div>
    </div>
  );
}
