"use client";

import { useState } from "react";
import { cx, Field, Input, Select, Textarea } from "@/components/ui";
import { waLink } from "@/lib/domain/phone";

// Arma el pedido de regalo y lo abre en WhatsApp. No guarda nada ni cobra:
// Thalia coordina el pago y la tarjeta de regalo por chat.

export type GiftOption = { group: string; name: string; price: string };

export function giftMessage(f: { from: string; to: string; service: string; message: string; delivery: string }): string {
  return [
    "Hola Thalia! Quiero regalar una experiencia 🎁",
    "",
    `Servicio: ${f.service || "a elegir (quiero que me recomiendes)"}`,
    `Para: ${f.to}`,
    `De parte de: ${f.from}`,
    f.message.trim() ? `Mensaje para la tarjeta: "${f.message.trim()}"` : null,
    `Entrega: ${f.delivery}`,
    "",
    "¿Cómo seguimos con el pago y la tarjeta?",
  ]
    .filter((l) => l !== null)
    .join("\n");
}

export function GiftForm({ options, whatsapp }: { options: GiftOption[]; whatsapp: string }) {
  const [f, setF] = useState({ from: "", to: "", service: "", message: "", delivery: "Tarjeta digital para mandar por WhatsApp" });
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  const valid = f.from.trim().length >= 2 && f.to.trim().length >= 2;
  const groups = [...new Set(options.map((o) => o.group))];

  return (
    <form
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        if (valid) window.open(waLink(whatsapp, giftMessage(f)), "_blank", "noopener,noreferrer");
      }}
    >
      <Field label="¿Qué querés regalar?" htmlFor="g-service">
        <Select id="g-service" value={f.service} onChange={set("service")}>
          <option value="">Que Thalia me recomiende</option>
          {groups.map((g) => (
            <optgroup key={g} label={g}>
              {options
                .filter((o) => o.group === g)
                .map((o) => (
                  <option key={o.name} value={`${o.name} (${o.price})`}>
                    {o.name} · {o.price}
                  </option>
                ))}
            </optgroup>
          ))}
        </Select>
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="¿Para quién es?" htmlFor="g-to">
          <Input id="g-to" required maxLength={60} placeholder="Ej.: mi hermana Sofi" value={f.to} onChange={set("to")} />
        </Field>
        <Field label="¿De parte de quién?" htmlFor="g-from">
          <Input id="g-from" required maxLength={60} autoComplete="name" value={f.from} onChange={set("from")} />
        </Field>
      </div>
      <Field label="Mensaje para la tarjeta (opcional)" htmlFor="g-msg" hint={`${f.message.length}/240`}>
        <Textarea id="g-msg" rows={3} maxLength={240} placeholder="Feliz cumple! Un mimo para vos 💛" value={f.message} onChange={set("message")} />
      </Field>
      <fieldset>
        <legend className="mb-1.5 text-[13px] font-semibold tracking-[0.02em]">¿Cómo la querés recibir?</legend>
        <div className="grid overflow-hidden rounded-[3px] border border-line sm:grid-cols-2">
          {["Tarjeta digital para mandar por WhatsApp", "Tarjeta impresa (la retiro en el estudio)"].map((v) => (
            <label
              key={v}
              className={cx(
                "flex min-h-12 cursor-pointer items-center justify-center px-3 py-2 text-center text-[13.5px] font-semibold transition-colors has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-accent",
                f.delivery === v ? "bg-espresso text-ivory" : "bg-paper text-ink hover:bg-sand",
              )}
            >
              <input type="radio" name="delivery" className="sr-only" checked={f.delivery === v} onChange={() => setF({ ...f, delivery: v })} />
              {v}
            </label>
          ))}
        </div>
      </fieldset>
      <button
        type="submit"
        disabled={!valid}
        className="inline-flex min-h-12 w-full items-center justify-center gap-2.5 rounded-[3px] bg-espresso px-6 py-3 text-[12.5px] font-semibold uppercase tracking-[0.14em] text-ivory transition-colors hover:bg-espresso-soft disabled:cursor-not-allowed disabled:opacity-45"
      >
        Enviar pedido por WhatsApp <span aria-hidden>→</span>
      </button>
      <p className="text-center text-xs leading-relaxed text-muted">
        Se abre WhatsApp con tu pedido listo. Thalia te responde con el pago y la tarjeta de regalo. No se cobra nada desde esta página.
      </p>
    </form>
  );
}
