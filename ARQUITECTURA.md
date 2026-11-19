# Arquitectura — Monolito modular

Next.js sigue siendo una sola aplicación y un solo proceso. La separación es por
**capas y responsabilidades**, no por servidores.

## Estructura

```
src/
├─ app/                         # Capa de enrutamiento de Next (delgada)
│  ├─ layout.tsx                # Layout raíz, fuentes, tema
│  ├─ page.tsx                  # /            -> frontend/features/home
│  ├─ registro/page.tsx         # /registro    -> frontend/features/registro
│  ├─ panel/
│  │  ├─ page.tsx               # /panel       -> frontend/features/panel
│  │  ├─ login/page.tsx         # /panel/login -> frontend/features/panel
│  │  ├─ clientes/page.tsx      # -> frontend/features/clientes
│  │  └─ reportes/page.tsx      # -> frontend/features/reportes
│  └─ api/
│     ├─ auth/{login,logout,me}/route.ts
│     ├─ clientes/route.ts
│     ├─ domicilios/route.ts
│     ├─ domicilios/[id]/route.ts
│     ├─ turnos/route.ts
│     ├─ turnos/[id]/cerrar/route.ts
│     └─ reportes/route.ts      # Todos delegan en backend/modules
│
├─ backend/
│  ├─ core/
│  │  └─ db.ts                  # Cliente Prisma (singleton)
│  └─ modules/
│     ├─ auth/
│     │  ├─ auth.service.ts     # Token HMAC, cookie, isAuthed
│     │  └─ handlers/           # Adaptadores HTTP (login, logout, me)
│     ├─ clientes/
│     │  ├─ clientes.service.ts # Consultas y transacción de alta
│     │  └─ handlers/clientes.ts
│     ├─ domicilios/
│     │  ├─ domicilios.service.ts
│     │  └─ handlers/{domicilios,domicilio}.ts
│     ├─ turnos/
│     │  ├─ turnos.service.ts
│     │  └─ handlers/{turnos,cerrar-turno}.ts
│     └─ reportes/
│        ├─ reportes.service.ts
│        └─ handlers/reportes.ts
│
└─ frontend/
   ├─ lib/format.ts             # Utilidades de presentación
   └─ features/
      ├─ home/HomePage.tsx
      ├─ registro/RegistroPage.tsx
      ├─ panel/{PanelPage,LoginPage}.tsx
      ├─ clientes/ClientesPage.tsx
      └─ reportes/ReportesPage.tsx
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

> `src/app` no se puede mover ni renombrar: Next.js exige ahí `page.tsx`,
> `layout.tsx` y `route.ts`. Es el “esqueleto” de rutas, no el código de la app.
