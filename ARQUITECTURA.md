# Arquitectura — Monolito modular

Next.js sigue siendo una sola aplicación y un solo proceso. La separación es por
**capas y responsabilidades**, no por servidores.

## Estructura

```
src/
├─ app/                         # Capa de enrutamiento de Next (delgada)
│  ├─ layout.tsx                # Layout raíz, fuentes, tema
│  ├─ page.tsx                  # /            -> frontend/features/home
│  ├─ menu/page.tsx             # /menu        -> frontend/features/menu
│  ├─ registro/page.tsx         # /registro    -> frontend/features/registro
│  ├─ ingresar/page.tsx         # /ingresar    -> frontend/features/auth
│  ├─ panel/
│  │  ├─ page.tsx               # /panel       -> frontend/features/panel
│  │  ├─ login/page.tsx         # /panel/login -> frontend/features/panel
│  │  ├─ clientes/page.tsx      # -> frontend/features/clientes
│  │  ├─ reportes/page.tsx      # -> frontend/features/reportes
│  │  └─ impresora/page.tsx     # -> frontend/features/panel
│  └─ api/
│     ├─ auth/{login,logout,me}/route.ts
│     ├─ cliente/{login,logout,me,registro}/route.ts
│     ├─ cliente/pedidos/route.ts
│     ├─ clientes/route.ts
│     ├─ domicilios/route.ts
│     ├─ domicilios/[id]/route.ts
│     ├─ domicilios/[id]/imprimir/route.ts
│     ├─ impresora/route.ts
│     ├─ impresora/probar/route.ts
│     ├─ turnos/route.ts
│     ├─ turnos/[id]/cerrar/route.ts
│     └─ reportes/route.ts      # Todos delegan en backend/modules
│
├─ backend/
│  ├─ core/
│  │  ├─ db.ts                  # Cliente Prisma (singleton)
│  │  ├─ http.ts                # Lectura/validación de cuerpo JSON
│  │  ├─ rate-limit.ts          # Limitador en memoria
│  │  ├─ time.ts                # Días/rangos por zona horaria
│  │  └─ validation.ts          # Helpers de Zod e IDs
│  └─ modules/
│     ├─ auth/                  # Sesión del panel
│     ├─ cliente-auth/          # Registro, login y sesión del cliente
│     ├─ cliente-pedidos/       # Pedidos enviados desde la carta
│     ├─ clientes/              # Búsqueda y consulta de clientes
│     ├─ domicilios/            # Domicilios y transiciones de estado
│     ├─ impresion/             # Configuración POS y recibos
│     ├─ turnos/                # Apertura/cierre y numeración
│     └─ reportes/              # Conteos por día y turno
│
├─ shared/
│  ├─ types.ts                  # Contratos JSON (Cliente, Domicilio, Reporte…)
│  ├─ menu.ts                   # Carta y precios
│  ├─ domicilio-tarifas.ts      # Barrios y costo de domicilio
│  └─ recibo.ts                 # Recibo en texto y HTML
│
└─ frontend/
   ├─ components/PublicHeader.tsx
   ├─ lib/format.ts             # Utilidades de presentación
   └─ features/
      ├─ home/HomePage.tsx
      ├─ menu/MenuPage.tsx
      ├─ auth/IngresarPage.tsx
      ├─ registro/RegistroPage.tsx
      ├─ panel/{PanelPage,LoginPage,ImpresoraPage}.tsx
      ├─ clientes/ClientesPage.tsx
      └─ reportes/ReportesPage.tsx

tests/                          # Pruebas unitarias (Vitest)
```

## Reglas de dependencia

1. `src/app` **solo enruta**: los `page.tsx` reexportan un componente de
   `frontend/` y los `route.ts` reexportan un handler de `backend/`.
2. `frontend/` **nunca** importa de `backend/`. El navegador jamás toca Prisma ni
   la sesión; solo llama a `/api/...`.
3. `backend/` **nunca** importa de `frontend/`.
4. `backend/core` no importa módulos; los módulos sí pueden usar `core`.
5. Un módulo de backend no importa handlers de otro módulo. Si necesita lógica
   compartida, se expone desde el `.service.ts` correspondiente.
6. Los `route.ts` y `page.tsx` no contienen lógica: solo importan y exportan.
7. `shared/` contiene **tipos, constantes y lógica pura compartida** (menú,
   tarifas de domicilio, recibo). Lo pueden importar `backend/` y `frontend/`,
   pero nunca debe importar Prisma, `next/*` ni código de ninguno de los dos lados.
8. Las reglas de negocio puras (por ejemplo, transiciones de estado) viven en
   `*.rules.ts` y no tocan la base de datos, para poder probarlas aisladas.
9. Las fechas de reportes se calculan con `backend/core/time.ts` y
   `APP_TIME_ZONE`; nunca con `toISOString()` para decidir el día.

## Flujo de una petición

```
page.tsx (frontend) --fetch--> app/api/.../route.ts --importa--> backend/.../handlers
                                                                    |
                                                                    v
                                                          backend/.../*.service.ts
                                                                    |
                                                                    v
                                                          backend/core/db.ts -> Prisma -> SQLite
```

## Dónde agregar cosas

- **Pantalla nueva**: `frontend/features/<feature>/<Nombre>Page.tsx` + un
  `src/app/<ruta>/page.tsx` que la reexporte.
- **Endpoint nuevo**: `backend/modules/<modulo>/handlers/<accion>.ts` con `GET`,
  `POST`, etc. + `src/app/api/<ruta>/route.ts` que lo reexporte.
- **Lógica de negocio nueva**: en el `*.service.ts` del módulo, nunca en el handler.
- **Utilidad de UI**: `frontend/lib/`.
- **Acceso a datos compartido**: `backend/core/`.
- **Tipo del contrato JSON**: `shared/types.ts` (sin lógica ni imports de servidor).
- **Regla de negocio pura**: `<modulo>.rules.ts` + prueba en `tests/`.
- **Prueba**: `tests/<area>.test.ts`; se ejecuta con `npm test`.

> `src/app` no se puede mover ni renombrar: Next.js exige ahí `page.tsx`,
> `layout.tsx` y `route.ts`. Es el “esqueleto” de rutas, no el código de la app.
