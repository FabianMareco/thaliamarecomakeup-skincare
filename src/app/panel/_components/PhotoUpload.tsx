"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { Alert, Button } from "@/components/ui";
import { resizeImage } from "@/lib/client/resizeImage";

/**
 * Botón para elegir una foto del celular o la compu: la achica en el navegador y la sube.
 * `fields` se agregan al formulario (serviceId, kind, alt…).
 */
export function PhotoUpload({
  endpoint,
  fields,
  label = "Subir foto",
  variant = "secondary",
  onDone,
}: {
  endpoint: string;
  fields: Record<string, string>;
  label?: string;
  variant?: "primary" | "secondary";
  onDone?: () => void;
}) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [, startRefresh] = useTransition();

  async function upload(file: File) {
    setError(null);
    setBusy(true);
    try {
      const img = await resizeImage(file);
      const form = new FormData();
      for (const [k, v] of Object.entries(fields)) form.set(k, v);
      form.set("width", String(img.width));
      form.set("height", String(img.height));
      form.set("file", img.blob, "foto.jpg");
      const res = await fetch(endpoint, { method: "POST", body: form });
      const r = (await res.json().catch(() => ({ ok: false, error: "No pudimos subir la foto." }))) as { ok: boolean; error?: string };
      if (!r.ok) throw new Error(r.error ?? "No pudimos subir la foto.");
      onDone?.();
      startRefresh(() => router.refresh());
    } catch (e) {
      setError(e instanceof Error ? e.message : "No pudimos subir la foto. Probá con otra.");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  return (
    <div className="space-y-2">
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void upload(f);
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

/** Botón para borrar una foto (pide confirmación). */
export function PhotoDelete({ url, label = "Quitar foto", onDone }: { url: string; label?: string; onDone?: () => void }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="space-y-2">
      <Button
        type="button"
        variant="danger"
        disabled={busy}
        onClick={async () => {
          if (!confirm("¿Quitar esta foto?")) return;
          setBusy(true);
          setError(null);
          const res = await fetch(url, { method: "DELETE" });
          const r = (await res.json().catch(() => ({ ok: false }))) as { ok: boolean; error?: string };
          setBusy(false);
          if (!r.ok) return setError(r.error ?? "No pudimos quitar la foto.");
          onDone?.();
          router.refresh();
        }}
      >
        {busy ? "Quitando…" : label}
      </Button>
      {error && <Alert tone="danger">{error}</Alert>}
    </div>
  );
}
