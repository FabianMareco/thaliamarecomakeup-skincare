"use client";

import { cx } from "@/components/ui";

/** Deslizador con su valor a la vista. */
export function Range({ id, label, value, min, max, step, format, onChange }: { id: string; label: string; value: number; min: number; max: number; step: number; format: (v: number) => string; onChange: (v: number) => void }) {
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

/** Colores sugeridos de la paleta y uno libre. */
export function ColorChoice({ label, presets, value, onChange }: { label: string; presets: readonly { label: string; value: string }[]; value: string; onChange: (v: string) => void }) {
  const isPreset = presets.some((p) => p.value === value.toLowerCase());
  return (
    <div className="flex flex-wrap items-center gap-2" role="radiogroup" aria-label={label}>
      {presets.map((p) => (
        <button
          key={p.value}
          type="button"
          role="radio"
          aria-checked={value.toLowerCase() === p.value}
          onClick={() => onChange(p.value)}
          className={cx("flex min-h-11 items-center gap-2 rounded-full border px-3 text-sm", value.toLowerCase() === p.value ? "border-espresso bg-sand" : "border-line bg-paper")}
        >
          <span aria-hidden className="h-5 w-5 rounded-full border border-line" style={{ background: p.value }} />
          {p.label}
        </button>
      ))}
      <label className={cx("flex min-h-11 items-center gap-2 rounded-full border px-3 text-sm", isPreset ? "border-line bg-paper" : "border-espresso bg-sand")}>
        <input type="color" value={value} onChange={(e) => onChange(e.target.value)} className="h-6 w-6 cursor-pointer rounded-full border-0 bg-transparent p-0" />
        Otro color
      </label>
    </div>
  );
}
