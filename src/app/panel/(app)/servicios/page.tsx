import { listServices } from "@/server/repo/services";
import { loadTenant } from "@/server/repo/tenant";
import { ServicesEditor } from "./ServicesEditor";
import { requireAdmin } from "@/server/auth";

export const metadata = { title: "Servicios" };

export default async function ServiciosPage() {
  await requireAdmin();
  const [services, tenant] = await Promise.all([listServices(), loadTenant()]);
  return (
    <div className="space-y-6">
      <h1 className="font-display text-[2.1rem] font-medium leading-[1.05] tracking-[-0.01em]">Servicios</h1>
      <p className="text-sm text-muted">
        Los cambios de precio no afectan a las reservas ya hechas. La duración de skincare es el bloque total, incluyendo preparación y limpieza.
      </p>
      <ServicesEditor services={services} depositAmount={tenant.skincare.depositAmount} />
    </div>
  );
}
