import { ButtonLink, Card } from "@/components/ui";
import { requireAdmin } from "@/server/auth";
import { getTenant } from "@/server/repo/tenant";
import { arDateStr } from "@/lib/domain/time";
import { ChangePassword } from "./ChangePassword";
import { ConfigForm } from "./ConfigForm";
import { ExportCard } from "./ExportCard";
import { SystemStatus } from "./SystemStatus";
import { healthItems, lastCronRun } from "@/server/health";

export const metadata = { title: "Configuración" };

export default async function ConfiguracionPage() {
  const admin = await requireAdmin();
  const [t, lastRun] = await Promise.all([getTenant(), lastCronRun()]);
  return (
    <div className="space-y-6">
      <h1 className="font-display text-[2.1rem] font-medium leading-[1.05] tracking-[-0.01em]">Configuración</h1>
      {admin.email && (
        <Card className="space-y-3">
          <h2 className="font-medium">Tu cuenta</h2>
          <ChangePassword email={admin.email} />
        </Card>
      )}
      <SystemStatus items={healthItems(lastRun)} />
      <Card className="space-y-3">
        <h2 className="font-medium">Gift card</h2>
        <p className="text-sm text-muted">Foto de fondo, colores, sello y textos de las gift cards que emitís.</p>
        <div className="flex flex-wrap gap-2">
          <ButtonLink href="/panel/configuracion/gift-card">Editar diseño</ButtonLink>
          <ButtonLink href="/panel/gift-cards" variant="secondary">
            Ver gift cards
          </ButtonLink>
        </div>
      </Card>
      <Card className="space-y-3">
        <h2 className="font-medium">Categorías</h2>
        <p className="text-sm text-muted">Fotos y colores de las tarjetas «Tratamientos faciales» y «Maquillaje &amp; peinado» de la página de turnos.</p>
        <ButtonLink href="/panel/configuracion/categorias" className="w-fit">
          Editar imágenes
        </ButtonLink>
      </Card>
      <ExportCard today={arDateStr(new Date())} />
      <ConfigForm
        initial={{
          name: t.name,
          whatsappNumber: t.whatsappNumber,
          publicZone: t.publicZone,
          privateAddress: t.privateAddress,
          notificationEmail: t.notificationEmail,
          bankTransfer: t.bankTransfer,
          skincare: t.skincare,
          makeup: t.makeup,
          verificationReminderMinutes: t.verificationReminderMinutes,
          policies: t.policies,
        }}
      />
    </div>
  );
}
