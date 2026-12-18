# Seguridad

## Variables obligatorias

El panel **no funciona** si falta cualquiera de estas variables:

```env
PANEL_PASSWORD="una-contrasena-larga-y-unica"
PANEL_SECRET="un-secreto-aleatorio-de-al-menos-32-caracteres"
```

- `PANEL_PASSWORD`: contraseña compartida del panel (mínimo 6 caracteres; se rechazan valores débiles como `admin123`). Se recomienda una contraseña más larga y única.
- `PANEL_SECRET`: clave para firmar la cookie de sesión. **No** debe ser igual a la contraseña.

Generar un secreto (PowerShell):

```powershell
$b = New-Object byte[] 32
[System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b)
[Convert]::ToBase64String($b)
```

O con OpenSSL:

```bash
openssl rand -base64 32
```

> Rotar `PANEL_SECRET` invalida **todas** las sesiones activas. Es la forma de
> expulsar a todos si sospechas que se filtró una cookie.

## Sesión

- Cookie `panel_session` con `httpOnly`, `sameSite=lax`, `path=/`.
- `secure` automático: se activa si la petición llega por HTTPS (`x-forwarded-proto`)
  o si se fuerza con `PANEL_COOKIE_SECURE=true`. Si corres en LAN por HTTP, se
  deja en `false` para que el navegador guarde la cookie; en ese caso la
  recomendación es poner HTTPS cuanto antes.
- Expiración real de **12 horas** dentro del token firmado (no solo en la cookie).
- El logout borra la cookie; el token deja de servir cuando expira o cuando se rota el secreto.

## Rate limiting

Implementado en memoria (válido para un solo proceso Next.js):

| Endpoint | Límite |
|---|---|
| `POST /api/auth/login` | 5 intentos / minuto por IP |
| `POST /api/cliente/login` | 10 intentos / minuto por IP |
| `POST /api/cliente/registro` | 10 / minuto por IP y 5 / 10 min por teléfono |
| `POST /api/cliente/pedidos` | 10 / 10 min por cliente + IP |

Si despliegas varias instancias o serverless, mueve el limitador a Redis/Upstash.

La IP se toma de `x-forwarded-for` o `x-real-ip`. Si pones la app detrás de un
proxy (Nginx, Caddy), configura esas cabeceras; si no, todas las peticiones
comparten la clave `local`.

## Endpoints públicos y privados

| Endpoint | Acceso |
|---|---|
| `GET /api/clientes?telefono=...`, `?q=...`, `?all=1` | **Requiere sesión del panel** |
| `/api/domicilios*` | **Requiere sesión del panel** |
| `/api/turnos*` | **Requiere sesión del panel** |
| `/api/reportes`, `/api/impresora*` | **Requiere sesión del panel** |
| `POST /api/cliente/registro`, `POST /api/cliente/login` | Público, con rate limit |
| `/api/cliente/me`, `/api/cliente/pedidos`, `/api/cliente/logout` | Requiere sesión de cliente |
| `POST /api/auth/login` | Público, con rate limit |
| `/api/auth/me`, `/api/auth/logout` | Público (no exponen datos) |

## Validación

Cada handler valida su entrada con Zod:

- Teléfono: 7–20 caracteres, solo dígitos/`+`/`-`/espacios/paréntesis.
- Nombre: 1–120 caracteres.
- Dirección: 1–200 caracteres.
- Indicaciones/notas: máximo 500 caracteres.
- Fecha de nacimiento: formato `YYYY-MM-DD` (aún no rechaza fechas inexistentes como `2026-02-30`).
- Rango de reportes: fechas `YYYY-MM-DD` reales (rechaza `2026-02-30`).
- Estados destino: solo `confirmado | entregado | cancelado`; `pendiente` no se puede asignar por API.
- IDs: enteros positivos.
- Cuerpo JSON limitado a 10 KB (2–5 KB en endpoints sensibles).
- Rango de reportes: `desde <= hasta`, ambos extremos obligatorios si se envía uno.

## Reglas de negocio

### Transiciones de estado

```
pendiente ──► confirmado ──► entregado
    │              │
    └──────────────┴──────► cancelado
```

- `entregado` y `cancelado` son finales: no se pueden reabrir.
- Repetir la misma acción es **idempotente**: no reasigna número ni cambia fechas.
- Confirmar un pedido pendiente asigna el siguiente número del turno abierto; si no
  hay turno abierto responde `400`.
- Una transición inválida responde `409`.

### Zona horaria

- Los reportes agrupan por día según `APP_TIME_ZONE` (por defecto `America/Bogota`).
- No se usa `toISOString()` para decidir el día: un pedido de las 22:00 en Colombia
  pertenece a ese día, no al siguiente en UTC.
- El rango "hoy" va de `00:00:00.000` a `23:59:59.999` locales.

## Cabeceras

En `next.config.mjs`:

- `Content-Security-Policy` (permite solo el iframe de OpenStreetMap).
- `X-Frame-Options: DENY` y `frame-ancestors 'none'` (anti-clickjacking).
- `X-Content-Type-Options: nosniff`.
- `Referrer-Policy: strict-origin-when-cross-origin`.
- `Permissions-Policy` sin cámara/micrófono/geolocalización.
- `Strict-Transport-Security` en producción.

El `iframe` de OpenStreetMap usa `sandbox="allow-scripts allow-same-origin"` y
`referrerPolicy="no-referrer"`.

## Dependencias

- **Next.js 15.5.29.** La versión anterior (14.2.35) estaba afectada por una RCE
  sin autenticación en servidores Windows (CVE-2026-75604) y otras vulnerabilidades
  críticas. No había parche en la línea 14.x.
- Hay un `overrides` en `package.json` que fuerza **PostCSS 8.5.33** también dentro
  del árbol de Next (Next 15.5.29 trae 8.4.31, con avisos de seguridad).
- `npm run audit:prod` debe devolver **0 vulnerabilidades**.
- Las vulnerabilidades restantes de `npm audit` son de herramientas de desarrollo
  (ESLint/TypeScript), no del runtime.
- No ejecutes `npm audit fix --force` sin revisar: puede saltar a otra major de Next.

## Pruebas

```bash
npm test          # pruebas unitarias con Vitest
npm run typecheck
npm run lint
npm run build
```

Cubren: firma/expiración del token, contraseñas débiles, rate limit, validación
Zod, transiciones de estado y agrupación de reportes por zona horaria.

## Riesgos residuales (conscientes)

1. **Contraseña compartida.** Quien la tenga puede hacer todo; no hay usuarios ni auditoría por empleado.
2. **Registro público sin verificación.** Un cliente antiguo sin contraseña puede ser reclamado por cualquiera que conozca su teléfono (el registro le asigna la contraseña nueva). La solución definitiva es verificación por OTP (WhatsApp/SMS).
3. **Rate limit en memoria.** No se comparte entre instancias ni sobrevive un reinicio.
4. **IP de confianza.** Si no hay proxy, el límite se aplica a una sola clave `local`.
5. **Sin logs de auditoría.** No se registra quién confirmó/entregó cada domicilio.
6. **HTTP local.** En la red del restaurante sin HTTPS, la cookie no viaja cifrada.
7. **Dependencias.** Revisar periódicamente `npm audit` y actualizar Next/Prisma.
8. **Sin bloqueo optimista en confirmaciones simultáneas.** Dos clics exactos desde
   dos dispositivos podrían competir por el número; SQLite serializa las
   transacciones, pero no hay verificación de versión por fila.

## Recomendaciones siguientes

1. OTP por WhatsApp/SMS para consultar/actualizar datos de un cliente.
2. Cuentas por empleado (Supabase Auth u otro) y campo `registradoPor`.
3. HTTPS con Nginx/Caddy si la app sale de la red local.
4. Mover el rate limit a un almacén compartido si hay varias instancias.
5. Migrar a PostgreSQL/Supabase si se necesita multi-instancia o acceso externo.
6. Añadir pruebas de integración HTTP (hoy las pruebas son unitarias).
