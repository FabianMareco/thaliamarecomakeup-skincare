"use client";

import { useRef, useState } from "react";
import { Alert, Button } from "@/components/ui";
import { resizeImage } from "@/lib/client/resizeImage";
import { GIFT_UPLOAD_MAX_INPUT_BYTES } from "@/lib/domain/giftCards";

export type FocalImage = { fileId: string; width: number; height: number; focusX: number; focusY: number };

/** URL para ver una foto de plantilla en el panel. */
export const panelAssetUrl = (fileId: string) => `/api/panel/archivos/${fileId}`;

/** Sube una foto (JPG/PNG/WEBP, hasta 8 MB: se achica a menos de 1 MB en el navegador). */
export async function uploadTemplateImage(file: File, scope: "public" | "private", format: "jpeg" | "png" = "jpeg") {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) throw new Error("La imagen tiene que ser JPG, PNG o WEBP.");
  if (file.size > GIFT_UPLOAD_MAX_INPUT_BYTES) throw new Error("La imagen pesa más de 8 MB. Probá con otra.");
  const img = await resizeImage(file, format === "png" ? 800 : 2200, 880 * 1024, format);
  const form = new FormData();
  form.set("scope", scope);
  form.set("file", img.blob, format === "png" ? "imagen.png" : "foto.jpg");
  const res = await fetch("/api/panel/archivos", { method: "POST", body: form });
  const r = (await res.json().catch(() => ({ ok: false, error: "No pudimos subir la imagen." }))) as
    | { ok: true; data: { fileId: string; width: number; height: number } }
    | { ok: false; error: string };
  if (!r.ok) throw new Error(r.error);
  return r.data;
}

/** Botón «elegir archivo» que sube la imagen y avisa con el resultado. */
export function UploadButton({
  scope,
  format = "jpeg",
  label,
  onUploaded,
  variant = "secondary",
}: {
  scope: "public" | "private";
  format?: "jpeg" | "png";
  label: string;
  onUploaded: (f: { fileId: string; width: number; height: number }) => void;
  variant?: "primary" | "secondary";
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="space-y-2">
      <input
        ref={input}
        type="file"
        accept={format === "png" ? "image/png" : "image/jpeg,image/png,image/webp"}
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={async (e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          setError(null);
          setBusy(true);
          try {
            onUploaded(await uploadTemplateImage(f, scope, format));
          } catch (err) {
            setError(err instanceof Error ? err.message : "No pudimos subir la imagen.");
          } finally {
            setBusy(false);
            if (input.current) input.current.value = "";
          }
        }}
      />
      <Button type="button" variant={variant} disabled={busy} aria-busy={busy} onClick={() => input.current?.click()}>
        {busy && <span aria-hidden className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-r-transparent" />}
        {busy ? "Subiendo…" : label}
      </Button>
      {error && <Alert tone="danger">{error}</Alert>}
    </div>
  );
}

/**
 * Foto con punto de encuadre: se sube con el botón y se toca sobre la foto para elegir
 * qué parte queda siempre a la vista cuando se recorta. Con flechas del teclado también.
 */
export function FocalImageField({
  value,
  onChange,
  scope,
  srcFor = panelAssetUrl,
  label = "Foto de fondo",
}: {
  value: FocalImage | null;
  onChange: (v: FocalImage | null) => void;
  scope: "public" | "private";
  srcFor?: (fileId: string) => string;
  /** null: sin título (cuando la tarjeta que lo contiene ya lo tiene). */
  label?: string | null;
}) {
  const box = useRef<HTMLDivElement>(null);
  const setFocus = (clientX: number, clientY: number) => {
    const r = box.current?.getBoundingClientRect();
    if (!r || !value) return;
    const clamp = (n: number) => Math.round(Math.min(100, Math.max(0, n)));
    onChange({ ...value, focusX: clamp(((clientX - r.left) / r.width) * 100), focusY: clamp(((clientY - r.top) / r.height) * 100) });
  };
  return (
    <div className="space-y-3">
      {label && <p className="text-sm font-medium">{label}</p>}
      {value ? (
        <>
          <div
            ref={box}
            role="slider"
            tabIndex={0}
            aria-label="Punto de encuadre: tocá la parte de la foto que tiene que quedar siempre a la vista"
            aria-valuetext={`${value.focusX}% desde la izquierda, ${value.focusY}% desde arriba`}
            aria-valuenow={value.focusX}
            className="relative w-full cursor-crosshair touch-none overflow-hidden rounded-[3px] border border-line bg-sand outline-offset-2"
            style={{ aspectRatio: `${value.width} / ${value.height}`, maxHeight: "22rem" }}
            onPointerDown={(e) => setFocus(e.clientX, e.clientY)}
            onPointerMove={(e) => e.buttons === 1 && setFocus(e.clientX, e.clientY)}
            onKeyDown={(e) => {
              const d = { ArrowLeft: [-5, 0], ArrowRight: [5, 0], ArrowUp: [0, -5], ArrowDown: [0, 5] }[e.key];
              if (!d) return;
              e.preventDefault();
              const c = (n: number) => Math.min(100, Math.max(0, n));
              onChange({ ...value, focusX: c(value.focusX + d[0]), focusY: c(value.focusY + d[1]) });
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- foto privada del panel */}
            <img src={srcFor(value.fileId)} alt="" className="pointer-events-none h-full w-full select-none object-contain" draggable={false} />
            <span
              aria-hidden
              className="pointer-events-none absolute h-8 w-8 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_1.5px_rgba(48,39,36,0.7)]"
              style={{ left: `${value.focusX}%`, top: `${value.focusY}%` }}
            >
              <span className="absolute left-1/2 top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white" />
            </span>
          </div>
          <p className="text-xs text-muted">Tocá la foto en la parte que tiene que quedar siempre a la vista.</p>
          <div className="flex flex-wrap gap-2">
            <UploadButton scope={scope} label="Cambiar foto" onUploaded={(f) => onChange({ ...f, focusX: 50, focusY: 50 })} />
            <Button type="button" variant="ghost" onClick={() => onChange(null)}>
              Quitar foto
            </Button>
          </div>
        </>
      ) : (
        <UploadButton scope={scope} label="Subir foto" onUploaded={(f) => onChange({ ...f, focusX: 50, focusY: 50 })} />
      )}
      <p className="text-xs text-muted">JPG, PNG o WEBP de hasta 8 MB. Se achica sola antes de subirla.</p>
    </div>
  );
}
