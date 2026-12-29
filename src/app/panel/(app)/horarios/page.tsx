import Link from "next/link";
import { Card } from "@/components/ui";
import { addDaysStr, arDateStr, arLocalToInstant, fmtDateStrLong, isValidDateStr, mondayOf } from "@/lib/domain/time";
import { listBookingsBetween, listSlotsBetween } from "@/server/repo/bookings";
import { listServices } from "@/server/repo/services";
import { getTenant } from "@/server/repo/tenant";
import { DateJump, DayEditor, GeneratePanel, TemplateEditor } from "./ScheduleEditors";
import { ShareImage } from "./ShareImage";
import { ChangeLog } from "./ChangeLog";
import { listScheduleChanges } from "@/server/scheduleChanges";
import { fmtDateTimeShort } from "@/lib/domain/time";
import { requireAdmin } from "@/server/auth";

export const metadata = { title: "Horarios" };

export default async function HorariosPage(props: PageProps<"/panel/horarios">) {
  await requireAdmin();
  const sp = await props.searchParams;
  const today = arDateStr(new Date());
  const date = typeof sp.date === "string" && isValidDateStr(sp.date) ? sp.date : today;
  const [tenant, slots, services, bookings, changes] = await Promise.all([
    getTenant(),
    listSlotsBetween(date, date),
    listServices({ line: "skincare" }),
    listBookingsBetween(arLocalToInstant(date, "00:00"), arLocalToInstant(addDaysStr(date, 1), "00:00")),
    listScheduleChanges(),
  ]);
  const bookingById = new Map(bookings.map((b) => [b.id, b]));
  const thisMonday = mondayOf(today);

  return (
    <div className="space-y-8">
      <h1 className="font-display text-[2.1rem] font-medium leading-[1.05] tracking-[-0.01em]">Horarios</h1>

      <Card className="space-y-4">
        <h2 className="font-medium">Publicar horarios desde la plantilla</h2>
        <GeneratePanel
          ranges={[
            { label: "Esta semana", from: today, to: addDaysStr(thisMonday, 6) },
            { label: "Próxima semana", from: addDaysStr(thisMonday, 7), to: addDaysStr(thisMonday, 13) },
          ]}
          today={today}
        />
      </Card>

      <Card className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <Link href={`/panel/horarios?date=${addDaysStr(date, -1)}`} className="inline-flex h-11 min-w-11 items-center justify-center rounded-[3px] border border-line bg-paper px-4 text-sm transition-colors hover:border-espresso" aria-label="Día anterior">
            ‹
          </Link>
          <h2 className="text-center font-medium first-letter:uppercase">{fmtDateStrLong(date)}</h2>
          <Link href={`/panel/horarios?date=${addDaysStr(date, 1)}`} className="inline-flex h-11 min-w-11 items-center justify-center rounded-[3px] border border-line bg-paper px-4 text-sm transition-colors hover:border-espresso" aria-label="Día siguiente">
            ›
          </Link>
        </div>
        <DateJump date={date} />
        <DayEditor
          key={date}
          date={date}
          slots={slots.map((s) => ({
            id: s.id,
            time: s.time,
            durationMin: s.durationMin,
            modality: s.modality,
            status: s.status,
            bookingId: s.bookingId,
            clientName: s.bookingId ? bookingById.get(s.bookingId)?.client.name : undefined,
            serviceName: s.bookingId ? bookingById.get(s.bookingId)?.service.name : undefined,
          }))}
          services={services.map((sv) => ({ id: sv.id, name: sv.name, price: sv.price, durationMin: sv.durationMin, active: sv.active }))}
        />
      </Card>

      <Card className="space-y-4">
        <div>
          <h2 className="font-medium">Imagen para redes</h2>
          <p className="text-sm text-muted">Una placa con tus turnos libres, lista para publicar en historias o en el feed.</p>
        </div>
        <ShareImage
          ranges={[
            { label: "Esta semana", from: today, to: addDaysStr(thisMonday, 6) },
            { label: "Próxima semana", from: addDaysStr(thisMonday, 7), to: addDaysStr(thisMonday, 13) },
            { label: `Solo el ${Number(date.slice(8))}/${Number(date.slice(5, 7))}`, from: date, to: date },
          ]}
        />
      </Card>

      <Card className="space-y-3" id="ultimos-cambios">
        <div>
          <h2 className="font-medium">Últimos cambios</h2>
          <p className="text-sm text-muted">Lo que se publicó, copió, cerró o editó en la agenda en los últimos 14 días. Si algo salió sin querer, tocá «Deshacer»: los horarios que ya tienen reserva nunca se tocan.</p>
        </div>
        <ChangeLog changes={changes.map((c) => ({ id: c.id, at: fmtDateTimeShort(c.at), summary: c.summary, undone: !!c.undoneAt }))} />
      </Card>

      <Card className="space-y-4">
        <h2 className="font-medium">Plantilla semanal</h2>
        <p className="text-sm text-muted">Son tus horarios típicos. Se usan para publicar semanas completas con un toque; después podés ajustar cada día.</p>
        <TemplateEditor initial={tenant.weeklyTemplate} />
      </Card>
    </div>
  );
}
