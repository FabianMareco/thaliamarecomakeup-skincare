"use client";

import { useState, useTransition } from "react";
import { Alert, Button, cx } from "@/components/ui";
import { undoScheduleChangeAction } from "../../actions";

type UndoData = { deleted: number; restored: number; keptBooked: number; notRestored: number };

function undoMessage(r: UndoData): string {
  const parts: string[] = [];
  if (r.deleted) parts.push(`se quitaron ${r.deleted} horario${r.deleted === 1 ? "" : "s"}`);
  if (r.restored) parts.push(`se volvieron a crear ${r.restored}`);
  if (r.keptBooked) parts.push(`${r.keptBooked} quedaron porque ya tienen reserva`);
  if (r.notRestored) parts.push(`${r.notRestored} no se recrearon (ya pasaron o se superponen con otro)`);
  return parts.length ? `Deshecho: ${parts.join(", ")}.` : "Deshecho: no había nada para cambiar.";
}

/** Botón «Deshacer» de un cambio de la agenda. */
export function UndoButton({ changeId, label = "Deshacer", className, onDone }: { changeId: string; label?: string; className?: string; onDone?: (msg: string) => void }) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  if (msg) return <Alert tone="ok">{msg}</Alert>;
  return (
    <div className="space-y-2">
      <Button
        variant="secondary"
        className={className}
        disabled={pending}
        aria-busy={pending}
        onClick={() =>
          start(async () => {
            setError(null);
            const r = await undoScheduleChangeAction(changeId);
            if (r.ok) {
              const m = undoMessage(r.data);
              setMsg(m);
              onDone?.(m);
            } else setError(r.error);
          })
        }
      >
        {pending ? "Deshaciendo…" : `↶ ${label}`}
      </Button>
      {error && <Alert tone="danger">{error}</Alert>}
    </div>
  );
}

export type ChangeRow = { id: string; at: string; summary: string; undone: boolean };

/** Últimos cambios de la agenda, con «Deshacer» en cada uno. */
export function ChangeLog({ changes }: { changes: ChangeRow[] }) {
  if (!changes.length) return <p className="text-sm text-muted">Todavía no hay cambios en los últimos 14 días.</p>;
  return (
    <ul className="divide-y divide-line">
      {changes.map((c) => (
        <li key={c.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3">
          <div className="min-w-0 flex-1">
            <p className={cx("text-sm leading-snug", c.undone && "text-muted line-through")}>{c.summary}</p>
            <p className="text-xs text-muted">{c.at}</p>
          </div>
          {c.undone ? <span className="text-xs font-semibold uppercase tracking-[0.08em] text-muted">Deshecho</span> : <UndoButton changeId={c.id} />}
        </li>
      ))}
    </ul>
  );
}
