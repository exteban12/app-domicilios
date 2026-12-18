# App Domicilios - Restaurante

Aplicación web para registrar datos de clientes, gestionar domicilios por turnos y ver reportes. Interfaz en negro con acentos amarillos.

## Funcionalidades
- **Cuenta de cliente (`/registro`)**: el cliente se registra una sola vez con nombre, teléfono, fecha de nacimiento, dirección, indicaciones y una contraseña. El teléfono es el usuario. Si el teléfono ya existía de la versión anterior (sin contraseña), el registro le asigna una. También puede iniciar sesión en `/ingresar`.
- **Carta y pedidos (`/menu`)**: carta estilo cartel (fondo oscuro con lámparas, marco amarillo y botones tipo ticket) visible para todos, organizada como acordeón con ocho categorías: Hamburguesas clásicas, Hamburguesas de autor, Salchipapas, Cortes de res, Pollo y cerdo, Menú infantil, Bebidas y Adicionales. Al tocar una categoría se abre su sección (con botón "← Menú") y se cierra al tocar otra. Bebidas se muestra en dos columnas por grupos (jugos, micheladas, limonadas, cócteles, gaseosas y bebidas de 1,5 L). Con sesión iniciada, el cliente agrega productos al carrito y escribe las especificaciones generales del pedido. En celular el carrito se abre como hoja inferior con el total fijo. Al enviar, el pedido se guarda con la dirección registrada y queda pendiente de revisión. Puede consultar "Mis pedidos".
- **Domicilio por barrio**: el sistema analiza la dirección y las indicaciones del cliente para detectar el barrio y calcular el costo de domicilio según las tarifas de Magangué (zona 1: $3.000; zona 2: $4.000; después de las 10:00 p. m.: $5.000). Si no reconoce el barrio usa la tarifa general de $4.000. El costo se suma al total del pedido y queda guardado con el pedido (`barrioEntrega`, `costoDomicilio`).
- **Panel (`/panel`)**: acceso con contraseña. Permite abrir/cerrar turno (numeración inicia en 1 por turno), buscar clientes por teléfono o nombre, registrar domicilios manuales, aceptar o rechazar las solicitudes de la carta (muestra productos, guarniciones, notas, especificaciones, domicilio por barrio y total), marcar como entregado o cancelado e **imprimir el recibo del pedido** en una impresora POS. Se pueden registrar varios domicilios para un mismo cliente en el mismo turno.
- **Impresora POS (`/panel/impresora`)**: configura la IP/host, el puerto (9100 por defecto), el ancho de papel (58/80 mm) y el nombre del negocio que sale en la cabecera. Incluye un botón de prueba. Si la impresora aún no está configurada o falla la conexión, el botón "Imprimir recibo" abre el recibo en el navegador para imprimirlo desde el computador.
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

## Impresora POS (recibos)
La impresión se envía por red directamente desde el servidor de la app (TCP al puerto configurado, normalmente `9100`), con comandos ESC/POS. Por eso el equipo donde corre la app debe estar en la **misma red/WiFi** que la impresora.

1. Conecta la impresora térmica a la red del restaurante y averigua su IP (suele salir en un ticket de prueba al encenderla).
2. Entra a `/panel/impresora`, escribe la IP y el puerto, elige 58 u 80 mm, marca "Impresora habilitada" y guarda.
3. Usa "Probar impresión" para verificar. Luego, en el panel, cada pedido tiene el botón "🖨 Imprimir recibo".
4. Si la impresora no responde o no está configurada, se abre una pestaña con el recibo listo para imprimir desde el navegador (respaldo).

La configuración se guarda en la tabla `ImpresoraConfig` (registro único). El recibo (texto y HTML) se genera en `src/shared/recibo.ts` e incluye el logo de LA MORDIDA en la parte superior:

- **POS térmica**: el logo se envía como imagen raster ESC/POS (`GS v 0`) centrada según el ancho de papel. El mapa de bits está en `src/backend/modules/impresion/logo-raster.ts` (576 puntos para 80 mm, 384 para 58 mm).
- **Navegador**: el recibo HTML lleva el logo incrustado (`src/shared/recibo-logo-data.ts`), generado desde `public/recibo-logo.png`, y se imprime solo el recibo (la barra con el botón no sale en papel).

El recibo muestra subtotal de productos, costo del domicilio con el barrio detectado, total a pagar y, al final, los avisos: "La propina es 100% voluntaria · Ley 1935 de 2018." y "Esto no es una factura electrónica, solo un comprobante de pago.".

Las tarifas y alias de barrios están en `src/shared/domicilio-tarifas.ts`; si cambia un precio o se agrega un barrio, se edita ahí y aplica a los pedidos nuevos.

## Notas
- Los datos (clientes, turnos, domicilios) se guardan en SQLite (`dev.db`) y no se reinician al cambiar de turno; solo se reinicia la numeración del turno.
- El pedido se coordina por WhatsApp; el sistema registra y numera los domicilios en el panel para control y reportes.
- La carta vive en `src/shared/menu.ts` y los pedidos guardan una copia de cada producto (`DomicilioItem`), así un cambio de precio no altera pedidos anteriores.
- El carrito del cliente se guarda en `localStorage` y requiere iniciar sesión para enviarse.
- La contraseña del cliente se guarda con `scrypt` (Node `crypto`), nunca en texto plano. Nunca se devuelve al navegador.
- El conteo de "domicilios salidos" en reportes corresponde a los marcados como **entregado**.
- Los reportes agrupan por día en la zona horaria del restaurante (`APP_TIME_ZONE`, por defecto `America/Bogota`), no en UTC.
- Los cambios de estado siguen un flujo estricto: `pendiente → confirmado → entregado`, con `cancelado` permitido desde pendiente/confirmado. Repetir la misma acción es idempotente.
- Para un entorno multiusuario/integrado con otros sistemas del restaurante, se recomienda migrar a PostgreSQL y compartir la base de clientes vía API.
