# Seguridad

## Variables obligatorias

El panel **no funciona** si falta cualquiera de estas variables:

```env
PANEL_PASSWORD="una-contrasena-larga-y-unica"
PANEL_SECRET="un-secreto-aleatorio-de-al-menos-32-caracteres"
```

- `PANEL_PASSWORD`: contraseña compartida del panel (mínimo 8 caracteres; se rechazan valores débiles como `admin123`).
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
| `GET /api/clientes?telefono=` | 30 / minuto por IP |
| `POST /api/clientes` | 10 / minuto por IP y 3 / 10 min por teléfono |

Si despliegas varias instancias o serverless, mueve el limitador a Redis/Upstash.

La IP se toma de `x-forwarded-for` o `x-real-ip`. Si pones la app detrás de un
proxy (Nginx, Caddy), configura esas cabeceras; si no, todas las peticiones
comparten la clave `local`.

## Endpoints públicos y privados

| Endpoint | Acceso |
|---|---|
| `GET /api/clientes?telefono=...` | Público (registro), con rate limit |
| `POST /api/clientes` | Público (registro), con rate limit |
| `GET /api/clientes?q=...` | **Requiere sesión** |
| `GET /api/clientes?all=1` | **Requiere sesión** |
| `/api/domicilios*` | **Requiere sesión** |
| `/api/turnos*` | **Requiere sesión** |
| `/api/reportes` | **Requiere sesión** |
| `/api/auth/me`, `/api/auth/logout` | Público (no exponen datos) |

## Validación

Cada handler valida su entrada con Zod:

- Teléfono: 7–20 caracteres, solo dígitos/`+`/`-`/espacios/paréntesis.
- Nombre: 1–120 caracteres.
- Dirección: 1–200 caracteres.
- Indicaciones/notas: máximo 500 caracteres.
- Fecha: formato `YYYY-MM-DD`.
- Estados: solo `pendiente | confirmado | entregado | cancelado`.
- IDs: enteros positivos.
- Cuerpo JSON limitado a 10 KB (2–5 KB en endpoints sensibles).

## Cabeceras

En `next.config.mjs`:

- `Content-Security-Policy` (permite solo el iframe de OpenStreetMap).
- `X-Frame-Options: DENY` y `frame-ancestors 'none'` (anti-clickjacking).
- `X-Content-Type-Options: nosniff`.
- `Referrer-Policy: strict-origin-when-cross-origin`.
- `Permissions-Policy` sin cámara/micrófono/geolocalización.
- `Strict-Transport-Security` en producción.

## Riesgos residuales (conscientes)

1. **Contraseña compartida.** Quien la tenga puede hacer todo; no hay usuarios ni auditoría por empleado.
2. **Registro público sin verificación.** Cualquiera que conozca un teléfono puede consultar o **sobrescribir** los datos de ese cliente. La solución definitiva es verificación por OTP (WhatsApp/SMS).
3. **Rate limit en memoria.** No se comparte entre instancias ni sobrevive un reinicio.
4. **IP de confianza.** Si no hay proxy, el límite se aplica a una sola clave `local`.
5. **Sin logs de auditoría.** No se registra quién confirmó/entregó cada domicilio.
6. **HTTP local.** En la red del restaurante sin HTTPS, la cookie no viaja cifrada.
7. **Dependencias.** Revisar periódicamente `npm audit`.

## Recomendaciones siguientes

1. OTP por WhatsApp/SMS para consultar/actualizar datos de un cliente.
2. Cuentas por empleado (Supabase Auth u otro) y campo `registradoPor`.
3. HTTPS con Nginx/Caddy si la app sale de la red local.
4. Mover el rate limit a un almacén compartido si hay varias instancias.
5. `npm audit` y actualización de Next.js/Prisma.
