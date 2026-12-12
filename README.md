# Reforme Studio Pilates

Web del centro de pilates **Reforme Studio Pilates** (Florencia, Caquetá, Colombia):
la página pública, el área de clientes para reservar clases y el panel
administrativo del estudio.

**Producción:** https://www.reformestudiopilates.com

> El contexto completo del proyecto (marca, decisiones de diseño, estado y
> pendientes) está en **[`docs/CONTEXTO.md`](docs/CONTEXTO.md)**. La base de
> datos se explica en [`docs/BASE_DE_DATOS.md`](docs/BASE_DE_DATOS.md) y las
> copias de seguridad en [`docs/RESPALDOS.md`](docs/RESPALDOS.md). Si vas a
> tocar el código, empieza por ahí.

## Arrancar en local

Hace falta Node 24 y Docker (o Podman) para la base de datos local.

```bash
npm install --legacy-peer-deps=false
npx supabase start          # Postgres, Auth y Studio en local
cp .env.example .env.local  # y rellenar con lo que da `npx supabase status`
npm run dev
```

Abre http://localhost:3000. Entra por `localhost`, no por `127.0.0.1`: con
`127.0.0.1` Next bloquea sus recursos de desarrollo y la página no se hidrata.

- La API local va en el puerto **44321** y Studio en el **44323** (no en los
  543xx de fábrica; el motivo está en `docs/CONTEXTO.md`, §3).
- `npx supabase db reset` reaplica las migraciones y `supabase/seed.sql` en
  local. Nunca contra producción.
- `npx supabase stop` apaga los contenedores al terminar.

Para verlo **en el móvil** desde la misma red wifi:

```bash
npx next dev -H 0.0.0.0
```

y entra a `http://<IP-de-tu-PC>:3000`.

## Cuentas de prueba (solo local)

Para entrar con cada rol contra el **Supabase local**. Todas entran por
`/login` con la misma contraseña:

| Rol | Correo | Contraseña | Entra a | Ficha |
|---|---|---|---|---|
| Administración | `admin@reforme.local` | `reforme-local` | `/admin` | Admin Local |
| Recepción | `recepcion@reforme.local` | `reforme-local` | `/admin` | Alejandra Torres |
| Instructora | `instructora@reforme.local` | `reforme-local` | `/admin/clases` | Daniela Ospina |
| Cliente | `cliente@reforme.local` | `reforme-local` | `/mi-cuenta` | Camila Zapata |

> **Solo existen en la base local.** No están en `supabase/seed.sql` a
> propósito: la semilla también se puede lanzar contra producción, y una
> contraseña conocida ahí sería una puerta abierta. Se crean con la API de
> administración de Auth y la clave `service_role` local, y **un
> `npx supabase db reset` las borra**: hay que volver a crearlas, darles su fila
> en `perfiles` (las del equipo) y enlazarlas con `equipo.cuenta_id` o
> `clientes.cuenta_id`.

## Variables de entorno

| Variable | Para qué |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | URL del proyecto de Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Clave pública; la seguridad la pone RLS en la base |
| `SUPABASE_SERVICE_ROLE_KEY` | Solo servidor. Crear cuentas: registro de clientes, alta de miembros del equipo y contraseñas temporales |
| `NEXT_PUBLIC_SITE_URL` | Opcional. URL pública para `sitemap`, `robots` y la imagen al compartir |

`SUPABASE_SERVICE_ROLE_KEY` se salta toda la seguridad de la base: nunca con
prefijo `NEXT_PUBLIC_`. Solo la lee `src/lib/supabase/admin.ts`, marcado
`server-only`.

## Comandos

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Build de producción |
| `npm start` | Sirve el build |
| `npm run lint` | ESLint |
| `npm run typecheck` | Genera los tipos de rutas de Next y pasa TypeScript |
| `npm test` | Vitest: la lógica pura (fechas, validaciones, cálculos del panel y del área de cliente) |
| `npm run test:db` | pgTAP: las reglas de la base (aforo, saldos, permisos de cada rol). Necesita `npx supabase start` |

La CI (`.github/workflows/ci.yml`) ejecuta todo esto en cada push y pull
request a `main`.

## Rutas

**Público**
- `/` — portada: el estudio, los planes y la ubicación
- `/registro` — alta de clientes (crea la cuenta y la ficha)
- `/login` — una sola entrada: el equipo va a `/admin` y los clientes a `/mi-cuenta`
- `/cambiar-contrasena` — obligatoria tras entrar con una contraseña temporal

**Área de clientes** (`/mi-cuenta`)
- `/mi-cuenta` — inicio: plan, próxima clase e historial del mes
- `/mi-cuenta/reservar` — reservar, cambiar y cancelar clases; lista de espera
- `/mi-cuenta/planes` — planes a la venta (se adquieren por WhatsApp)
- `/mi-cuenta/configuracion` — mi perfil y contraseña

**Panel administrativo** (`/admin`)
- `/admin` — dashboard. La campana abre la actividad de reservas (reservas,
  cancelaciones y cambios) en un panel lateral
- `/admin/usuarios` — clientes y equipo; alta, ficha y edición
- `/admin/clases` — agenda por día y sala, reservas y asistencia
- `/admin/planes` — catálogo de planes y descuentos
- `/admin/finanzas` — ingresos, gastos, cuentas por cobrar y libro de movimientos
- `/admin/estadisticas` — permanencia, renovación y ocupación de clases
- `/admin/configuracion` — mi perfil y, para Administración, salas, días
  cerrados, meta de clientes y campañas de descuento

Qué ve cada rol: Administración, todo. Recepción, la operación diaria (clientes,
cobros, agenda y reservas), sin el dinero del estudio (Finanzas, Estadísticas,
ingresos del dashboard) ni la gestión de planes y del equipo. Instructora, solo
Clases, la actividad de sus clases y su perfil. Las reglas se aplican en tres
capas: la página, la server action y RLS en la base.

## Stack

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS v4 · Supabase
(Postgres, Auth y Storage) · Vitest y pgTAP · Lenis (scroll suave en la web
pública). Los gráficos del panel son SVG propio, sin librería de gráficos.

Next.js 16 trae cambios de ruptura respecto a versiones anteriores: consulta
`node_modules/next/dist/docs/` antes de escribir código (ver
[`AGENTS.md`](AGENTS.md)).

## Despliegue

- **Web:** Vercel. Cada push a `main` despliega.
- **Base de datos:** Supabase, proyecto `ngjybazethrflxtuyhhx`. Las migraciones
  de `supabase/migrations/` se aplican con `npx supabase db push`, **en el mismo
  momento que el push** que las necesita: con la web nueva y la base vieja,
  las pantallas que usan la migración fallan.

## Estructura

```
src/
  app/              rutas (App Router)
    admin/          panel administrativo
    mi-cuenta/      área de clientes
  components/
    admin/          panel, campos de formulario y gráficos SVG
    cliente/        área de clientes (inicio, reservar, planes, perfil)
    planes/         carrusel de planes (portada y área de clientes)
    auth/  fx/  icons/  ui/
  lib/
    admin/          consultas, server actions y reglas del panel
    cliente/        consultas, server actions y reglas del área de clientes
    auth/           entrar, salir y contraseñas
    supabase/       clientes de Supabase y tipos de la base
  proxy.ts          protege /admin y /mi-cuenta
supabase/
  migrations/       esquema de la base
  tests/            tests pgTAP
  seed.sql          datos de ejemplo para local
docs/               contexto, base de datos y respaldos
```
