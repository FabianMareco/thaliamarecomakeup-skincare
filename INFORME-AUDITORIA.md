# Informe de auditoría — Turnos Thalia Mareco

- **Fechas:** 23/11/2026 (primera pasada: seguridad, fases 0 a 6 y 10) y 30/11/2026 (segunda pasada: legal, SEO y rendimiento, fases 7 a 9).
- **Alcance:** las 10 fases del prompt de auditoría v2.
- **PRs:** [#5](https://github.com/FabianMareco/thaliamarecomakeup-skincare/pull/5), [#6](https://github.com/FabianMareco/thaliamarecomakeup-skincare/pull/6), [#7](https://github.com/FabianMareco/thaliamarecomakeup-skincare/pull/7), [#8](https://github.com/FabianMareco/thaliamarecomakeup-skincare/pull/8) y el de la segunda pasada.
- **Entorno de pruebas:** build de producción local contra los emuladores de Firebase, con datos de prueba. No se hizo ninguna prueba contra producción.

## Resumen del riesgo

| | Antes | Después |
|---|---|---|
| Nivel general | **Alto** | **Bajo** |
| Motivo | Datos de pacientes (nombre, teléfono, email) legibles sin iniciar sesión en dos páginas del panel. Next.js con avisos de seguridad que además cortaban el build. Sin cabeceras de seguridad. | Hallazgo crítico corregido y cubierto por un test. Next.js actualizado. Cabeceras activas. Quedan 8 avisos moderados de `firebase-admin` 13, aceptados hasta que exista una 14 compatible con Vercel. |

La base ya era sólida en casi todo lo demás: reglas de Firestore cerradas, sesión segura, montos calculados en el servidor, validación con zod, tokens HMAC y límites de intentos.

## Hallazgos críticos

1. **Datos de pacientes expuestos sin sesión (corregido).**
   - **Qué pasaba:** solo el layout del panel verificaba la sesión. Next.js renderiza las páginas en paralelo con el layout, así que un pedido sin sesión a `/panel/pacientes` o `/panel/reservas/[id]` recibía un 307 al login con los datos de la página en el cuerpo.
   - **Corrección:** cada página del panel llama a `requireAdmin()` antes de leer datos, y el test `src/app/panel/panel-guard.test.ts` lo exige para toda página futura.
   - **Verificado:** sin sesión no viaja ningún dato, tanto en pedido directo como en navegación RSC.
   - **Probablemente presente en producción hasta el deploy de este PR.**

## Detalle por punto

Estados: ✅ Ya estaba bien · 🔧 Arreglado · ⚠️ Pendiente manual · ➖ No aplica.

| # | Punto | Estado | Qué encontré | Qué hice | Archivos |
|---|---|---|---|---|---|
| 1 | Secretos en el frontend | ✅ / 🔧 | Build con valores marcadores en los 8 secretos: ninguno aparece en `.next/static` ni en `public`. Solo viaja la config pública de Firebase. | `import "server-only"` en los módulos que leen claves, para que una fuga futura frene el build (probado con una fuga simulada). | `src/server/env.ts`, `src/server/firebase.ts`, `vitest*.mts`, `package.json` |
| 2 | Variables de entorno | ✅ | `.env*` ignorado, `.env.example` sin valores reales, nada sensible con `NEXT_PUBLIC_`. | — | — |
| 3 | Secretos en el historial de Git | ✅ | gitleaks 8.24.3 (verificado por checksum) sobre 26 commits de todas las ramas: 0 hallazgos. | — | — |
| 4 | Archivos expuestos | ✅ | `public/` solo tiene las dos imágenes de las cards. Sin source maps, backups ni logs públicos. | — | — |
| 5 | Debug y logs | 🔧 | Errores genéricos para el usuario. Con WhatsApp en modo manual, cada aviso escribía el teléfono completo de la paciente en los logs. | `maskEmail` / `maskPhone` en los logs, con test. | `src/server/notify/providers.ts`, `providers.test.ts` |
| 6 | Autenticación | ✅ | Firebase Auth, sin contraseñas propias. El login exige inicio reciente y UID autorizado. | — | — |
| 7 | Cookies de sesión | ✅ | HttpOnly, Secure en producción, SameSite=Lax, 5 días, revocación comprobada en cada pedido y al cerrar sesión. | — | — |
| 8 | CSRF | ✅ | Server Actions con la protección de Next.js. Las APIs con cookie solo leen; la subida de comprobantes no usa cookie. | — | — |
| 9 | Recuperación de contraseña | ➖ | No hay recuperación propia. Cambiar la contraseña revoca las sesiones anteriores (Firebase). | — | — |
| 10 | Admin protegido en el servidor | 🔧 | Las 28 acciones y las 3 APIs del panel ya verificaban la sesión; las páginas no (hallazgo crítico). | `requireAdmin()` en las 8 páginas y test de regresión. | `src/app/panel/(app)/**/page.tsx`, `src/app/panel/panel-guard.test.ts` |
| 11 | Datos ajenos (IDOR) | ✅ | Un solo rol administrador. Cada token público da acceso solo a su reserva. | — | — |
| 12 | Links con token | ✅ | HMAC de 256 bits, búsqueda por hash, límite de intentos; un token inventado devuelve 404. | — | — |
| 13 | Endpoints internos (cron) | ✅ | `CRON_SECRET` comparado en tiempo constante; sin él o con uno falso, 401. | — | — |
| 14 | Base de datos | ✅ | Reglas de Firestore y Storage cerradas, probadas contra el emulador (lectura y escritura sin credenciales: 403). Con Admin SDK, la autorización está en el código (puntos 10 a 13). | — | — |
| 15 | Consultas seguras | ➖ | Sin SQL ni MongoDB. | — | — |
| 16 | Validación | ✅ | zod en el servidor para todas las entradas públicas y del panel. | — | — |
| 17 | XSS | ✅ | Sin HTML crudo; los emails y el `.ics` escapan los datos. Probado: un nombre con `<img src=x onerror=alert(1)>` se muestra como texto en el panel y en las páginas públicas, sin ejecutarse. | — | — |
| 18 | Subida de archivos | ✅ | Tipo real por magic bytes, 5 MB como máximo, límites por IP y por reserva, servido con `nosniff` y solo con sesión. Probado: texto disfrazado de `.jpg` y PDF de 6 MB rechazados. | — | — |
| 19 | Spam y abuso de formularios | 🔧 | Ya había honeypot, límite por IP y una sola reserva pendiente por persona en faciales. Maquillaje no tenía tope por destinatario. | Tope diario por email y teléfono (4 reservas, 3 solicitudes). Probado: la cuarta solicitud al mismo email se bloquea. | `src/app/turnos/actions.ts` |
| 20 | Pagos (transferencia) | ✅ | Montos desde la base. Probado: precio, seña y estado inyectados se ignoran. Solo el panel verifica señas. | — | — |
| 21 | HTTPS y HSTS | 🔧 | Vercel fuerza HTTPS. | HSTS explícito de 2 años. | `next.config.ts` |
| 22 | Cabeceras de seguridad | 🔧 | No había ninguna. | nosniff, anti-iframe, Referrer-Policy, Permissions-Policy, COOP, sin X-Powered-By. CSP completa: primero en report-only; el 24/11 Fabián confirmó en producción que el login no genera avisos y pasó a obligatoria. El valor de `authDomain` se limpia antes de usarse. | `next.config.ts` |
| 23 | CORS | ✅ | Sin cabeceras CORS: ningún otro sitio puede llamar la API desde el navegador. | — | — |
| 24 | Límite de peticiones | ✅ / 🔧 | En Firestore, válido entre instancias. | La subida de comprobantes responde 429 al superar el límite. | `src/app/api/turnos/comprobante/route.ts` |
| 25 | Registro y vigilancia | 🔧 / ⚠️ | No se registraban accesos rechazados. | Logs sin datos personales para acciones del panel sin sesión, cuentas sin acceso y límites superados. Sentry integrado (errores del servidor y del navegador, más esos eventos como avisos), sin datos personales y con túnel por el propio dominio. Falta cargar el DSN (pendiente manual). | `src/server/securityLog.ts`, `src/instrumentation*.ts`, `src/lib/sentry-scrub.ts` |
| 26 | Dependencias vulnerables | 🔧 / ⚠️ | Había 33 avisos (4 altos) y Next.js cortaba el build. | Next.js 16.4.6, `npm audit fix` sin cambios de versión mayor, override de `@grpc/grpc-js`: 0 altos. Quedan 8 moderados en producción (cadena de `firebase-admin` 13, riesgo aceptado) y 11 en herramientas de desarrollo. | `package.json`, `package-lock.json` |
| 27 | Paquetes sin uso | ✅ / 🔧 | Ninguno sobrante. `@next/env` se usaba sin declarar. | Declarado como devDependency. | `package.json` |

### Pruebas de la fase 10 (local con emuladores)

| Prueba | Resultado esperado | Resultado |
|---|---|---|
| 7 páginas del panel sin sesión (pedido directo y navegación RSC) | Ningún dato de pacientes | ✅ Sin datos |
| APIs del panel y del cron sin sesión o sin secreto | 401 | ✅ 401 en las 4 |
| Token inventado en pago y gestión | 404 | ✅ 404 |
| Texto disfrazado de JPG | Rechazo | ✅ "tiene que ser una imagen o un PDF" |
| PDF de 6 MB | Rechazo | ✅ "supera los 5 MB" |
| Más de 10 subidas por hora desde una IP | 429 | ✅ 429 |
| Precio, seña y estado manipulados | Se ignoran | ✅ Valores reales |
| Payload XSS en el nombre | Se muestra como texto | ✅ Sin ejecución |
| 4 solicitudes de maquillaje al mismo email | La 4.ª bloqueada | ✅ 3 aceptadas, 4.ª bloqueada |
| Cabeceras de seguridad (`curl`) | Presentes | ✅ Las 8, sin X-Powered-By |
| Login real del panel con la CSP de prueba | Sin avisos | ✅ 0 avisos |

Verificación final: lint y tipos sin errores, 54 tests unitarios, 41 de integración y build de producción en verde.

## Pendientes manuales

1. ~~Publicar el PR #5~~ Hecho: PR #5 (23/11) y PR #6 (24/11).
2. **Revisar si alguien aprovechó el error.** En Vercel → proyecto → Logs, filtrar por `/panel/pacientes` y `/panel/reservas` con respuesta 307 en fechas anteriores al deploy. Si aparecen IPs desconocidas, consultarlo con un profesional por la Ley 25.326.
3. ~~Activar la CSP completa~~ Hecho el 24/11 (PR #7).
4. ~~Corregir `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` en Vercel~~ Hecho por Fabián (verificado en la CSP de producción el 30/11).
5. ~~Activar Sentry~~ Hecho el 30/11: proyecto `turnos-thalia` (región US), DSN cargado, error de prueba recibido sin datos personales, "Prevent Storing of IP Addresses" activado. El token de los links se oculta desde el PR #8.
6. **Volver a revisar `firebase-admin`.** Cuando salga una versión 14 compatible con Vercel, actualizar y correr `npm audit --omit=dev`.
7. **Revisión legal de los borradores.** `/turnos/privacidad` y `/turnos/terminos` están marcados "BORRADOR – revisar con un profesional". Conviene que los revise un abogado, sobre todo por las señas no reintegrables, la inscripción de la base de datos en la AAIP y el "botón de arrepentimiento" de la Resolución 424/2020 para contrataciones online.
8. **Decidir el plazo de conservación.** Hoy las reservas y los comprobantes se guardan sin vencimiento (la política lo dice así). Si Thalia y Fabián deciden un plazo (por ejemplo, borrar comprobantes 12 meses después del turno), se programa en el cron y se actualiza la política.
9. ~~Limpieza automática de los registros de límites~~ Resuelto en el código (30/11): el cron borra los vencidos en cada pasada; no hace falta configurar TTL en Firebase.
10. ~~Medición de visitas~~ Agregada (30/11): Vercel Web Analytics, sin cookies, sin medir el panel y sin tokens en las URLs. Requiere activarla en Vercel → Analytics.
11. **Exportación para respaldo.** Desde el 30/11 el panel tiene "Descargar a Excel" (reservas y pacientes). Conviene que Thalia descargue las reservas una vez por mes o antes de cualquier borrado de comprobantes.

## Claves a rotar

Ninguna: no se encontraron secretos en el código, el bundle ni el historial de Git.

## Riesgos aceptados

- 8 avisos moderados de la cadena de `firebase-admin` 13 (uuid, gaxios, retry-request y otros), en código que la app no usa. La corrección exige `firebase-admin` 14, que falla en Vercel con `ERR_REQUIRE_ESM`. Aceptado por Fabián el 23/11/2026, hasta que exista una 14 compatible.

## Segunda pasada: legal, SEO y rendimiento (30/11/2026)

| # | Punto | Estado | Qué encontré | Qué hice | Archivos |
|---|---|---|---|---|---|
| 28 | Política de privacidad | 🔧 / ⚠️ | Solo había un aviso breve, que además decía que no se comparten datos con terceros (no es exacto). | Página `/turnos/privacidad` basada en lo que el sistema guarda (incluye comprobantes, alias de reintegro e IP cifrada), con los servicios que procesan datos, cookies, conservación, derechos y la leyenda de la AAIP. Aviso breve corregido. Borrador para revisión legal. | `src/app/turnos/privacidad/`, `src/components/legal.tsx`, `src/components/site.tsx` |
| 29 | Retención y backups | ⚠️ | No hay borrado automático de reservas ni comprobantes. | Documentado tal cual en la política. Decisión de plazo pendiente (punto 8). | — |
| 30 | Términos y condiciones | 🔧 / ⚠️ | No existían. | Página `/turnos/terminos` con seña, cancelación, reprogramación y maquillaje, tomando los valores del panel. Borrador para revisión legal. | `src/app/turnos/terminos/` |
| 31 | Cookies y enlaces legales | ✅ / 🔧 | Solo existe la cookie de sesión del panel: no hace falta banner. | Enlaces a privacidad y términos en el pie y junto a la casilla de aceptación de ambos formularios. | `BookingWizard.tsx`, `MakeupForm.tsx` |
| 32 | Títulos y descripciones | 🔧 | Las páginas públicas no tenían descripción propia. | Descripciones únicas (120 a 134 caracteres), títulos de hasta 51 caracteres y URL canónica. | `src/app/layout.tsx`, páginas de `/turnos` |
| 33 | Imagen al compartir | 🔧 | No había. | Imagen de marca de 1200×630 en JPG de 64 KB (WhatsApp descarta las de más de ~300 KB), Open Graph y Twitter. | `src/app/opengraph-image.jpg`, `twitter-image.jpg` |
| 34 | Favicon y manifest | 🔧 | Era el favicon de la plantilla de Next.js. | Ícono "TM" de la marca (favicon, icon, apple-icon) y manifest para "agregar a inicio". | `src/app/*icon*`, `src/app/manifest.ts`, `public/icons/` |
| 35 | sitemap y robots | 🔧 | No había. | `sitemap.xml` con las 5 páginas públicas y `robots.txt` sin anunciar rutas privadas. `X-Robots-Tag: noindex` en `/panel`, `/api` y los links de pago y gestión. | `src/app/sitemap.ts`, `src/app/robots.ts`, `next.config.ts` |
| 36 | Páginas 404 y de error | 🔧 | Se veían las páginas por defecto. | `not-found`, `error` y `global-error` propios, con aviso a Sentry. | `src/app/not-found.tsx`, `error.tsx`, `global-error.tsx` |
| 37 | Enlaces rotos | ✅ | Se recorrieron las 5 páginas públicas: ninguno roto. | — | — |
| 38 | CTA principal | ✅ | Cada página tiene uno claro (reservar, solicitar fecha, WhatsApp). | — | — |
| 39 | Imágenes | ✅ / 🔧 | Ya usaban `next/image` y son livianas (16 y 76 KB). | La primera tarjeta se carga con prioridad (`fetchPriority`; `priority` está deprecado en Next 16). | `src/app/turnos/page.tsx` |
| 40 | Lighthouse (celular) | 🔧 | Rendimiento 83 en `/turnos`; Sentry sumaba ~180 KB al JavaScript inicial. | Sentry se carga cuando el navegador queda libre, sin sesiones ni mapa de rutas. Rendimiento 91 a 95 en las 4 páginas públicas. | `src/instrumentation-client.ts`, `next.config.ts` |
| 41 | Textos alternativos | ✅ | Las imágenes decorativas tienen `alt=""` y las informativas, descripción. | — | — |
| 42 | Contraste | 🔧 | El gris secundario y el verde de WhatsApp no llegaban a 4,5:1. | Colores ajustados (5,5:1 y 5,4:1) en el sitio, el panel, los emails y las imágenes. Accesibilidad 100. | `globals.css`, `site.tsx`, panel, `messages.ts`, `images.tsx` |
| 43 | Celular (360, 390 y 768 px) | 🔧 | Sin scroll horizontal. Botones chicos en el panel. | Botones y links del panel de al menos 44 px. Filas de horarios compactas. En 360 px la modalidad se ve "Presen…" (la letra no se achica para que el iPhone no agrande la pantalla al tocar). | panel |
| 44 | Analytics | 🔧 | No había medición de visitas. | Vercel Web Analytics (sin cookies), sin el panel y sin tokens en las URLs. | `src/components/SiteAnalytics.tsx` |

**Lighthouse final** (celular, build de producción local):

| Página | Rendimiento | Accesibilidad | Buenas prácticas | SEO |
|---|---|---|---|---|
| `/turnos` | 91–92 | 100 | 100 | 100 |
| `/turnos/estetica` | 91–92 | 100 | 100 | 100 |
| `/turnos/maquillaje` | 92 | 100 | 100 | 100 |
| `/turnos/privacidad` | 95 | 100 | 100 | 100 |

## Notas fuera de seguridad

- Un PDF de entre 4,5 y 5 MB supera el límite de pedido de Vercel y muestra "El archivo es demasiado grande", aunque la pantalla dice "hasta 5 MB". Con fotos no pasa, porque se achican antes de subirse.
