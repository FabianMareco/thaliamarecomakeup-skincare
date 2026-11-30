import { Card, Field, Input } from "@/components/ui";

// Planillas para guardar como respaldo o pasarle al contador. Son formularios comunes
// (GET): el navegador descarga el archivo, sin JavaScript.
export function ExportCard({ today }: { today: string }) {
  const year = today.slice(0, 4);
  const btn = "inline-flex min-h-11 items-center justify-center rounded-full bg-accent px-5 py-3 text-[15px] font-medium text-white hover:bg-accent-dark";
  return (
    <Card className="space-y-4">
      <div className="space-y-1">
        <h2 className="font-medium">Descargar a Excel</h2>
        <p className="text-sm text-muted">
          Planillas para guardar como respaldo o pasarle a tu contador. Se abren con doble clic en Excel o en Google Sheets.
        </p>
      </div>
      <form action="/api/panel/exportar" method="get" className="space-y-3">
        <input type="hidden" name="tipo" value="reservas" />
        <div className="grid grid-cols-2 gap-2">
          <Field label="Desde" htmlFor="exp-desde">
            <Input id="exp-desde" name="desde" type="date" defaultValue={`${year}-01-01`} />
          </Field>
          <Field label="Hasta" htmlFor="exp-hasta">
            <Input id="exp-hasta" name="hasta" type="date" defaultValue={`${year}-12-31`} />
          </Field>
        </div>
        <button type="submit" className={btn}>
          Descargar reservas
        </button>
        <p className="text-xs text-muted">Según la fecha del turno o del evento (incluye los próximos). Con montos, estado de la seña y asistencia.</p>
      </form>
      <form action="/api/panel/exportar" method="get" className="border-t border-line pt-4">
        <input type="hidden" name="tipo" value="pacientes" />
        <button type="submit" className={btn}>
          Descargar pacientes
        </button>
      </form>
    </Card>
  );
}
