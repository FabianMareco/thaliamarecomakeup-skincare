import { NextResponse } from "next/server";
import { isValidDateStr, arDateStr } from "@/lib/domain/time";
import type { Booking } from "@/lib/domain/types";
import { bookingDate, bookingsCsv, clientsCsv } from "@/lib/export-csv";
import { getAdmin } from "@/server/auth";
import { cols, fromSnap } from "@/server/db";
import { listClients } from "@/server/repo/bookings";

// Descarga de planillas (CSV para Excel) desde el panel. Solo con sesión de administradora.
//   ?tipo=reservas&desde=AAAA-MM-DD&hasta=AAAA-MM-DD   (fechas opcionales: del turno o del evento)
//   ?tipo=pacientes
export async function GET(req: Request) {
  if (!(await getAdmin())) return new NextResponse("No autorizado", { status: 401 });
  const url = new URL(req.url);
  const tipo = url.searchParams.get("tipo");
  const desde = url.searchParams.get("desde") ?? "";
  const hasta = url.searchParams.get("hasta") ?? "";
  if ((desde && !isValidDateStr(desde)) || (hasta && !isValidDateStr(hasta))) {
    return new NextResponse("Fechas inválidas", { status: 400 });
  }
  const today = arDateStr(new Date());

  let csv: string;
  let name: string;
  if (tipo === "reservas") {
    const snap = await cols.bookings().get();
    const all = snap.docs.map((d) => fromSnap<Booking>(d)!);
    const inRange = all.filter((b) => {
      const d = bookingDate(b);
      return (!desde || d >= desde) && (!hasta || d <= hasta);
    });
    csv = bookingsCsv(inRange);
    name = `reservas_${desde || "inicio"}_a_${hasta || today}.csv`;
  } else if (tipo === "pacientes") {
    csv = clientsCsv(await listClients());
    name = `pacientes_${today}.csv`;
  } else {
    return new NextResponse("Tipo inválido", { status: 400 });
  }

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${name}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
