"use client";

import { useState, useTransition } from "react";
import { Alert, Button, Card, cx } from "@/components/ui";
import type { HealthItem } from "@/server/health";
import { sendTestEmailAction } from "../../actions";

const DOT: Record<HealthItem["level"], string> = {
  ok: "bg-emerald-600",
  warn: "bg-amber-500",
  error: "bg-red-600",
  info: "bg-champagne",
};
const WORD: Record<HealthItem["level"], string> = { ok: "Funciona", warn: "Revisar", error: "Falta", info: "Info" };

/** Estado de las integraciones del servidor (sin mostrar claves) y prueba de email. */
export function SystemStatus({ items }: { items: HealthItem[] }) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const problems = items.filter((i) => i.level === "error" || i.level === "warn").length;
  return (
    <Card className="space-y-4">
      <div className="space-y-1">
        <h2 className="font-medium">Estado del sistema</h2>
        <p className="text-sm text-muted">
          {problems === 0 ? "Todo lo necesario para recibir reservas está configurado." : `Hay ${problems === 1 ? "1 punto" : `${problems} puntos`} para revisar.`}
        </p>
      </div>
      <ul className="divide-y divide-line border-y border-line">
        {items.map((i) => (
          <li key={i.key} className="flex items-start gap-3 py-3">
            <span aria-hidden className={cx("mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full", DOT[i.level])} />
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-baseline justify-between gap-x-3 text-sm font-semibold">
                {i.label}
                <span className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-muted">{WORD[i.level]}</span>
              </p>
              <p className="break-words text-sm text-muted">{i.detail}</p>
            </div>
          </li>
        ))}
      </ul>
      {msg && <Alert tone={msg.ok ? "ok" : "danger"}>{msg.text}</Alert>}
      <Button
        type="button"
        variant="secondary"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const r = await sendTestEmailAction();
            setMsg(r.ok ? { ok: true, text: `Listo: mandamos un email de prueba a ${r.data.to}. Fijate que te haya llegado (también en spam).` } : { ok: false, text: r.error });
          })
        }
      >
        {pending ? "Enviando…" : "Enviar email de prueba"}
      </Button>
    </Card>
  );
}
