# App Domicilios - Restaurante

Aplicación web para registrar datos de clientes, gestionar domicilios por turnos y ver reportes. Interfaz en negro con acentos amarillos.

## Funcionalidades
- **Clientes (`/registro`)**: formulario público para registrar/actualizar datos (nombre, teléfono, dirección, indicaciones). Busca por teléfono para precargar datos existentes. Al guardar, muestra botón para pedir por WhatsApp.
- **Panel (`/panel`)**: acceso con contraseña. Permite abrir/cerrar turno (numeración inicia en 0 por turno), buscar clientes por teléfono o nombre, registrar y confirmar domicilios (asigna número consecutivo del turno), marcar como entregado o cancelado. Se pueden registrar varios domicilios para un mismo cliente en el mismo turno.
- **Reportes (`/panel/reportes`)**: conteo de domicilios entregados (salidos) por hoy, últimos 7 días, mes o rango de fechas, con desglose por día y por turno. También muestra confirmados pendientes y cancelados.

## Requisitos
- Node.js 18.18+ (probado con Node 24) y npm

## Configuración
1. Instala dependencias:
   ```bash
   npm install
   ```
2. Crea/ajusta `.env` (puedes copiar `.env.example`):
   - `DATABASE_URL="file:./dev.db"`
   - `PANEL_PASSWORD` contraseña del panel (**obligatoria**)
   - `PANEL_SECRET` secreto aleatorio para firmar la sesión (**obligatorio**, mínimo 16 caracteres; ver `SEGURIDAD.md`)
   - `APP_TIME_ZONE` zona horaria del restaurante (opcional, por defecto `America/Bogota`)
   - `NEXT_PUBLIC_WHATSAPP_NUMBER` número del restaurante en formato internacional sin `+` (ej. `573001234567`)
3. Prepara la base de datos:
   ```bash
   npx prisma db push
   ```

## Ejecutar
- **Opción rápida en Windows (recomendada, evita error de puerto ocupado):**
  - Doble clic en `iniciar-dev.cmd` (desarrollo) o `iniciar-produccion.cmd` (producción).
  - Estos archivos liberan automáticamente el puerto **3100** si estaba en uso y luego inician el servidor.
- Desarrollo (manual):
  ```bash
  npm run dev
  ```
  Abre `http://localhost:3100`
- Producción (manual):
  ```bash
  npm run build
  npm start
  ```
  Abre `http://localhost:3100`

Si aparece el error `EADDRINUSE` en el puerto 3100, significa que ya hay una instancia corriendo: cierra esa terminal/proceso o usa `iniciar-dev.cmd` para reiniciar automáticamente.

## Pruebas y verificación
```bash
npm test          # pruebas unitarias (Vitest)
npm run typecheck # TypeScript sin emitir
npm run lint      # ESLint
npm run build     # build de producción
npm run audit:prod # vulnerabilidades de dependencias de producción
```
La verificación completa recomendada antes de desplegar es:
```bash
npm test && npm run typecheck && npm run lint && npm run build && npm run audit:prod
```

## Seguridad
- El panel **falla cerrado**: si faltan `PANEL_PASSWORD` o `PANEL_SECRET`, no permite iniciar sesión.
- La sesión es una cookie `httpOnly` firmada (HMAC-SHA256) con expiración de 12 horas.
- Hay rate limit en el login y en los endpoints públicos.
- Se aplican cabeceras de seguridad (CSP, `X-Frame-Options`, `nosniff`, `Referrer-Policy`).
- Next.js actualizado a **15.5.29** (corrige una RCE crítica que afectaba a Next 14 en Windows).
- `npm audit --omit=dev` sin vulnerabilidades; hay un `overrides` de PostCSS para el árbol interno de Next.
- Ver `SEGURIDAD.md` para límites, riesgos residuales y rotación de credenciales.

## Notas
- Los datos (clientes, turnos, domicilios) se guardan en SQLite (`dev.db`) y no se reinician al cambiar de turno; solo se reinicia la numeración del turno.
- El pedido se coordina por WhatsApp; el sistema registra y numera los domicilios en el panel para control y reportes.
- El conteo de "domicilios salidos" en reportes corresponde a los marcados como **entregado**.
- Los reportes agrupan por día en la zona horaria del restaurante (`APP_TIME_ZONE`, por defecto `America/Bogota`), no en UTC.
- Los cambios de estado siguen un flujo estricto: `pendiente → confirmado → entregado`, con `cancelado` permitido desde pendiente/confirmado. Repetir la misma acción es idempotente.
- Para un entorno multiusuario/integrado con otros sistemas del restaurante, se recomienda migrar a PostgreSQL y compartir la base de clientes vía API.
