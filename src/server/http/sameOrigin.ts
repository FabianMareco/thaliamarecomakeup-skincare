import "server-only";

/**
 * Defensa extra contra CSRF en las rutas del panel que reciben archivos (la cookie ya es
 * SameSite=Lax). Si el navegador manda Origin, tiene que ser el mismo sitio.
 */
export function isSameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return true;
  try {
    const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}
