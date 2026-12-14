# Reforme Studio Pilates — Contexto del proyecto

> Documento de contexto versionado. **Estado actual y pendientes: §7 y §8.**
> Objetivo: que cualquier persona (o agente) que
> abra el repo entienda qué es el proyecto, la marca y en qué estado está,
> **sin depender de memoria externa**.

## 1. Qué es

Web para el centro de pilates **Reforme Studio Pilates**, en **Florencia, Caquetá
(Colombia)**. El encargo es construirles la web.

**Requisito clave (no negociable):** la web debe **destacar por su UX y UI**,
transmitiendo un servicio y sensaciones **premium**, acordes a un estudio de pilates
de alta gama. Cada decisión de diseño e interacción debe reforzar esa percepción.

El estudio se trata como **YA ABIERTO**. La web es el punto de entrada donde los
usuarios encuentran el estudio y **reservan clases**. (Se eliminó el contador de
cuenta atrás a la apertura y toda referencia a "próxima apertura".)

CTA principal: **"Reservar mi clase"** → `/registro`.

## 2. Marca

**Paleta de color (HEX):**

| Uso | Color | HEX | RGB |
|-----|-------|-----|-----|
| Principal / marca | Verde selvático | `#284435` | 40, 68, 53 |
| Acento | Dorado / arena | `#BE9B69` | 190, 155, 105 |
| Secundario | Beige claro | `#E8E1D9` | 232, 225, 217 |
| Fondo | Blanco cálido | `#F7F6F3` | 247, 246, 243 |

> La página de tipografía de marca cita un dorado `#C69C6C` para textos, pero el
> acento principal es `#BE9B69`. La paleta evoca **equilibrio, fluidez y movimiento**.

**Tipografía:**
- Títulos: **Cormorant** (serif elegante, atemporal; regular + italic).
- Cuerpo: **Lato** (sans-serif).

**Identidad:**
- Logo/isotipo: figura estilizada tipo persona + ola/montaña. Conceptos:
  "Movimiento" y "Propósito". Versiones sobre verde, beige, dorado; icono blanco
  solo sobre fondo oscuro.
- Slogan: **"Movimiento con Propósito"**.
- Pilares: Personalizado · Alta Calidad · Bienestar Integral.

**Contacto / ubicación:**
- Dirección: Carrera 1 #27-50, Multiplaza Chaira, Florencia.
- Teléfono/WhatsApp: **+57 313 2077687** (desde el 23 oct 2026; antes 320 9078814. Hasta el 7 nov 2026 salía por error 313 2077686).
  Vive en un solo sitio: `src/lib/contacto.ts`.
- Redes (handle `reformestudiopilates`): Instagram, Facebook, TikTok, WhatsApp.
- Web de referencia actual: https://reformestudiopilates.com/

## 3. Stack

- **Next.js 16 (App Router)** + **React 19** + **Tailwind CSS v4**.
- TypeScript, estructura con `src/`.
- Esta versión de Next tiene breaking changes respecto al conocimiento previo:
  consultar `node_modules/next/dist/docs/` antes de escribir código (ver `AGENTS.md`).
- Dependencia añadida para efectos: **lenis** (smooth scroll).
- `package.json` name = `reforme-studio-pilates` (carpeta con espacios/mayúsculas).
  Hay otro `package-lock.json` en el home del usuario → fijado `turbopack.root` en
  `next.config.ts` (con `path.resolve(__dirname)`, ruta relativa: funciona igual
  en el Linux de Vercel).

### Calidad: tests y CI (oct 2026, paso 11)

| Comando | Qué comprueba |
|---|---|
| `npm run lint` | ESLint (0 avisos) |
| `npm run typecheck` | TypeScript. Corre `next typegen` antes de `tsc`: `PageProps`/`LayoutProps` los genera Next en `.next/types`, que no está en git — en una máquina limpia (la CI) `tsc` solo fallaba |
| `npm test` | **Vitest**, 166 tests de la lógica pura: periodos, fechas, validaciones, formato, cálculos del dashboard, estadísticas, Inicio, Reservar, Planes y Mi perfil del cliente, quién marca asistencia, actividad de reservas (`src/**/*.test.ts`) |
| `npm run test:db` | **pgTAP**, 236 tests de las reglas de la BASE con Supabase local encendido (`supabase/tests/reglas_test.sql`): solapes de instructora, aforo, borrar vs cancelar, y qué ve y hace cada rol (sin sesión, cuenta sin perfil, Administración, cliente) |

- **CI** (`.github/workflows/ci.yml`): en cada push y pull request a `main`,
  dos trabajos en paralelo — *web* (lint, tipos, Vitest, build) y *base*
  (levanta Postgres con todas las migraciones y ejecuta pgTAP). No sustituye
  a Vercel, que sigue desplegando con cada push: avisa con una cruz roja.
- Los tests fijan comportamientos que **ya costaron un fallo** o una decisión
  (el mes anterior entero salía 1–30 ago; encadenar clases no es solaparse;
  cumplir 18 hoy es ser mayor; renovar no es una baja…). Cada `it(...)` dice
  por qué.
- El test de base crea su propio plan: en la CI la base arranca vacía.
- `@types/node` subió a 24 (Vitest 5 lo pide; el Node local ya era 24).
- **No hay tests de navegador en el repo.** Las pantallas se probaron a mano
  con Playwright (Edge del sistema + `playwright-core` en una carpeta
  temporal). Es el siguiente escalón si hace falta.

### Despliegue

- Repo: `github.com/Jhonbic/Reforme-studio-pilates`, rama **`main`**.
- Hospedaje: **Vercel** (plan Hobby). Push a `main` → redespliegue automático.
- **Dominio propio desde el 23 oct 2026: https://www.reformestudiopilates.com**
  (la versión sin `www` redirige ahí con un 308). El dominio está registrado en
  **Hostinger** (cuenta del desarrollador de la web anterior; pendiente pasarlo
  al estudio) y su zona DNS apunta a Vercel: `A @ → 216.198.79.1` y
  `CNAME www → fba548c7f1a96306.vercel-dns-017.com`, sin `AAAA` (el que había
  mandaba parte de las visitas IPv6 a la web vieja). No tiene correo (sin MX).
  La web vieja no se sube a ningún hosting: el estudio solo conserva el nombre.
- La URL de Vercel https://reforme-studio-pilates.vercel.app sigue
  funcionando. Las otras dos (`…-git-main-…` y la del hash) están tras la *Deployment
  Protection* de Vercel y **piden iniciar sesión** — en el móvil no hay sesión, así
  que parecen rotas. Se desactivaría en Settings → Deployment Protection.
- La web pública es estática (`○ Static`). **`/admin` y `/login` son dinámicas**
  desde que hay auth (oct 2026): leen la sesión en cookies. Vercel lo sirve igual,
  no hace falta un contenedor tipo Railway.
- **Variables de entorno**: ver la tabla de §7. Sin las dos `NEXT_PUBLIC_…`
  `/admin` da 500; sin `SUPABASE_SERVICE_ROLE_KEY` fallan el alta de miembros, las contraseñas temporales y el registro.
- Para ver en el móvil sin desplegar: `npx next dev -H 0.0.0.0` y abrir
  `http://<IP-del-PC>:3000`.
- **Supabase local usa los puertos 443xx, no los 543xx de fábrica** (oct
  2026): tras un reinicio, Windows reservó todo el rango 54008–54807 para
  Hyper-V/WSL (`netsh interface ipv4 show excludedportrange protocol=tcp`) y
  Supabase no arrancaba o arrancaba sin publicar el puerto. Cambiado en
  `supabase/config.toml` (API 44321, BD 44322, Studio 44323, correo 44324…).
  Quien tenga `.env.local` con `127.0.0.1:54321` tiene que pasarlo a 44321.
- **Supabase local con Docker** (WSL2 + Docker Desktop, instalados oct 2026):
  `npx supabase start`. Pasos y gotchas en `docs/BASE_DE_DATOS.md` → «Entorno
  local». Docker es **solo para desarrollo**: la web sigue en Vercel y la BD en
  Supabase cloud.

### Copias de seguridad (24 oct 2026)

Ver **`docs/RESPALDOS.md`**. Acceso directo **«Copia de seguridad»** en el
escritorio → `scripts/respaldo/respaldar-todo.ps1`: copia **Reforme y
JainSportBox**, cifradas (7-Zip, AES-256), en `G:\Mi unidad\Respaldos\{Reforme,
JainSportBox}`, con las últimas 30 de cada uno. No guarda contraseñas: usa la
sesión de la CLI de Supabase. Restauración **probada** de los dos con copias
reales de producción en un Postgres de Supabase limpio. En Reforme hay que
ejecutar después `supabase/restaurar/despues-de-restaurar.sql` (el cron y las
reglas del bucket no van en el volcado). La copia nocturna en GitHub Actions
se escribió y se retiró («luego vemos»); está en el historial de git.

## 4. Sistema de diseño

En [`src/app/globals.css`](../src/app/globals.css) vía `@theme`:
- Colores: `verde/dorado/beige/arena` (+ escalas `verde-900/700/500/300`,
  `dorado-dark/light`).
- Fuentes con `next/font`: Cormorant → `--font-cormorant` / `font-display` /
  `font-serif`; Lato → `font-sans`.
- Utilidades: `.eyebrow`, `.rule-gold`, `.brand-gradient`, animaciones `rise`/`fade`,
  `.logo-float` (flotación del logo del hero), sombras `soft`/`lift`, y CSS de
  sheen/ripple/grano.
- **`.font-cifra`** (solo panel admin, sep 2026): toda cifra del panel va en
  **Lato con `lining-nums tabular-nums`**, no en Cormorant. Cormorant trae
  cifras de estilo antiguo y de ancho variable: bonitas en un titular, pero en
  una columna de importes no se alinean ni se comparan de un vistazo (decisión
  del usuario). Peso 300 en cifras grandes, `font-normal` en tamaño de texto.
  Por el mismo criterio, **los títulos de tarjeta, los nombres de las filas y
  las pestañas pasaron a Lato bold**: son datos, no titulares. La serif queda
  para el `<h1>` de la topbar, los diálogos y los mensajes de estado vacío.
- **Colores de datos** (solo panel admin): `--color-chart-1..4` y
  `--color-estado-ok/aviso/grave`. **No son los de marca** y no se mezclan con
  ellos — el porqué está en §6, Panel administrativo.

### Revisión antes de presentar (23 oct 2026)

Auditoría de las 17 pantallas a 390 y 1440 px con **axe** (WCAG 2 A/AA),
desbordes, tamaño de objetivos táctiles y errores de consola. Resultado
final: **0 violaciones, 0 desbordes, un `<h1>` por página**. Lo que se cambió:

- **Contraste de los tokens de texto** (afecta a toda la web):
  - `verde-300` #7d9a8b → **#5c7567** (3,05 → 5,0:1 sobre blanco).
  - Nuevo **`dorado-tinta` #82673c** para TEXTO dorado sobre claro (5,3:1).
    `dorado-dark` se queda como está porque también es el fondo hover de los
    botones dorados. Las 60 clases `text-dorado-dark` pasaron a
    `text-dorado-tinta`. **Texto dorado sobre claro: siempre `dorado-tinta`.**
  - Estados: ok #2a6e4b, aviso #875509, grave #a63d25 (pasan 4,5:1 también
    sobre su fondo tintado al 12 %).
- Mapa de horarios de Estadísticas en **dos tramos** (bajo/sobre el 50 %): con
  el degradado lineal, a media ocupación no se leía ningún texto.
- La cabecera del panel dejó de ser `<h1>` (cada página trae el suyo).
- Menú móvil de la portada con `inert` cerrado; contacto de la portada como
  lista; «Ver todos» fuera del `tablist` del dashboard.
- Objetivos táctiles ≥ 36 px en filtros de Finanzas, periodos de
  Estadísticas y botones de las listas del dashboard (eran 24–28).
- **Página 404 propia** (`app/not-found.tsx`), en español y con la marca.
- **Favicon e icono de iPhone** con el isotipo (`app/icon.tsx`,
  `app/apple-icon.tsx`, `lib/marca/iconoMarca.tsx`); fuera el de plantilla.
- Login: «¿Olvidaste tu contraseña? Escríbenos» abre WhatsApp del estudio
  (era `href="#"`); saludo neutro «Qué bueno verte de nuevo».
- Ficha del cliente: «Clases» enseña 6 y pliega el resto en un `<details>`.
- Seguridad verificada: sin sesión la API pública no devuelve ni una fila
  privada; todas las tablas con RLS; las server actions comprueban el rol;
  la clave `service_role` no llega al navegador; `npm audit` sin
  vulnerabilidades; cabeceras de seguridad activas.

## 5. Componentes

En `src/components/`:
- `Logo.tsx` — isotipo SVG **recreado a mano**, no el oficial. Lo usan Navbar,
  Footer y AuthShell. El logo oficial (`public/logo-reforme.png`) solo está en el
  hero → los dos conviven y **se nota la diferencia de trazo**. Pendiente unificar.
- `Navbar.tsx` — transparente sobre el hero → sólido al hacer scroll. **Menú móvil = drawer
  del 82% que entra desde la derecha** (elegido por el usuario), con scrim oscurecido, ✕ de
  cierre explícita, fondo arena claro, enlaces Cormorant y pie con redes + teléfono. Cierra
  con ✕, scrim, `Escape` o al pasar a escritorio.
  **Gotcha resuelto:** el scrim y el drawer van como **hermanos del `<header>`** (fragmento
  `<>…</>`), NO dentro de él. El header usa `backdrop-blur` al scrollear, y un `backdrop-filter`
  convierte al ancestro en bloque contenedor de sus hijos `fixed` → si están dentro, el drawer
  se encoge/rompe al abrir con la página scrolleada. Mantener fuera.
- `Footer.tsx` — 2 columnas (marca + Visítanos) con las redes reales en círculos de
  56px. Se eliminó la columna "Explora": duplicaba la navegación del navbar.
- `Reveal.tsx` — scroll reveal con prop `direction`.
- `Parallax.tsx`.
- `SectionWave.tsx` — ondas orgánicas entre secciones (usa `fill-*`).
- `ui/Button.tsx` — sheen + ripple (componente cliente).
- `auth/AuthShell.tsx`, `auth/TextField.tsx`.
- `icons/PilarIcons.tsx` — iconos line-art de los 3 pilares (persona · calendario ·
  corazón), mismos conceptos que la web anterior, trazo alineado con el isotipo.

**Panel administrativo** en `src/components/admin/` — ver §6:
- `Variacion.tsx` — el indicador «▲ +2,5 %» respecto al periodo anterior. **Un
  solo sitio decide qué es "bueno"**: no se puede deducir del signo (en cartera
  pendiente subir es malo). Estaba escrito tres veces, y la tarjeta de tasa de
  renovación llevaba además la flecha a mano → habría seguido diciendo ▲ aunque
  el dato bajara. Nunca codifica solo con color: van flecha y signo.
- **Sistema de tarjetas:** `Card.tsx` (tonos `claro` / `oscuro` / `acento`,
  densidad `normal` / `compacta` / `plana`), `CardHeader.tsx` (emite `<h2>`) y
  `TablaDeDatos.tsx` (el `<details>` con los datos en tabla). Antes ese puñado de
  clases estaba copiado a mano en cinco sitios. `ChartCard.tsx` se monta sobre
  ellos y **conserva su API pública**; re-exporta el tipo `TablaDatos`, que se
  mudó a `TablaDeDatos.tsx`.
- `Pastilla.tsx` — la pastilla de estado (símbolo + texto + color) y el mapa
  `TONO_ESTADO` con los cuatro pares `ok/aviso/grave/neutro`. Nació dentro de
  `usuarios/EstadoBadge.tsx` y **subió a `admin/` al aparecer el segundo
  consumidor**, los estados de clase: `import { Pastilla } from
  "../usuarios/EstadoBadge"` desde `clases/` habría atado dos módulos que no
  tienen nada que ver. `EstadoBadge` la sigue re-exportando porque `FilaMiembro`
  entra por ahí.
- `secciones.tsx` — las 5 secciones del panel con sus iconos, en un solo sitio.
  Sin `"use client"` (SVG puro), así lo consumen igual `AdminNav` (cliente) y
  `AdminTopbar`. Exporta además `SUBSECCIONES`, las rutas hijas con título propio
  (hoy solo `/admin/usuarios/nuevo`): van **aparte de `SECCIONES`** para no pintar
  una pastilla de más en el menú.
  - El orden es el del **día de trabajo**, no el alfabético: Clases va detrás de
    Usuarios porque las dos son la operación diaria; Planes y Finanzas se miran
    de vez en cuando.
  - **Clases usa un RELOJ y no un calendario**: el calendario ya es el icono
    de Planes (por la vigencia). Dos secciones vecinas con el mismo dibujo se
    eligen mal, y en móvil las pastillas se leen de reojo.
- `admin/campos/` — **el juego de campos de formulario del panel**, nacido con el
  alta de cliente: `CampoTexto`, `CampoSelect`, `CampoCheck`, `Seccion` y
  `estilos.ts` (clases + `idsDeCampo()`/`describedBy()`). **No reutiliza
  `auth/TextField.tsx`**: ese lo usan `/login` y `/registro`, así que tocarlo para
  meter select, casillas y `ref` sería tocar la web pública por un formulario del
  panel — la misma razón por la que `/admin` no usa Navbar ni Footer. Además su
  estética es la pública (`rounded-xl`, `bg-white/60`) y aquí manda la del panel
  (`rounded-full`, `min-h-[44px]`). Vive en `admin/` y no en `admin/usuarios/`
  porque Planes y Finanzas van a necesitar formularios.
- `admin/clases/` — la agenda: `PanelClases` (día, filtro y diálogos),
  `SelectorDia` (tira de la semana), `TarjetaClase`, `FormularioClase`,
  `QuitarClase`, `Opciones` (tarjetas de radio «solo esta / todas») y
  `EstadoClaseBadge`. Ver §6.
- `AdminNav.tsx` (cliente, estado activo por `usePathname`), `AdminTopbar.tsx`
  (cliente, titula la página desde la ruta), `StatTile.tsx` (solo Finanzas),
  `SeccionPendiente.tsx`.
- `admin/inicio/` — **el dashboard desde oct 2026, copia del de
  JainSportBox**: `PanelDashboard` (cabecera, pestañas, cifras y listas) y
  `AgendaReservas` (calendario del mes + clases del día). Se borraron
  `TarjetaIngresos`, `GraficaIngresos`, `GraficaContable`, `Donut` y `HBars`:
  solo los usaba la rejilla bento.
- `admin/estadisticas/PanelEstadisticas.tsx` — la pantalla de Estadísticas
  (copia de `admingymdemo`, oct 2026). Ver §6.
- `admin/charts/BarrasApiladas.tsx` (oct 2026): barras apiladas por grupo, para
  «Altas y bajas» (entran = nuevos + regresos, salen = bajas). Mismo sistema
  de píxeles reales que `GroupedBars`.
- `admin/charts/`: `LineChart.tsx`, `GroupedBars.tsx`, `Donut.tsx` (clientes) y
  `HBars.tsx` (servidor: sin interacción, los valores ya van escritos).
  **Gotcha resuelto:** `LineChart` y `GroupedBars` dibujan en **píxeles
  reales** (miden el contenedor con `ResizeObserver`, alto fijo por tramo de
  ancho, fuente de 11px). Con el `viewBox` fijo + `w-full` que tenían antes, el
  SVG se estiraba con el contenedor: en una tarjeta a ancho completo el factor
  era ×3.9 → el alto se iba a ~740px y las etiquetas salían a 31px. **No volver
  a `w-full` sobre un lienzo de tamaño fijo.**

**Efectos premium** en `src/components/fx/`:
- `SmoothScroll.tsx` — Lenis (inercia + intercepta anclas, offset -80 por navbar).
- `HeroFX.tsx` — canvas único: motas doradas + burbujas que siguen el cursor +
  ondas "goteo" al clic.
- `Magnetic.tsx` — botones que se imantan al cursor (solo `pointer:fine`).
- Grano/textura global vía `.grain-overlay` (SVG feTurbulence) en el layout.

> **Todos los efectos respetan `prefers-reduced-motion`.** Mantener este principio
> en cualquier interacción nueva: lo premium nunca debe sacrificar accesibilidad.

## 6. Páginas

- Landing [`src/app/page.tsx`](../src/app/page.tsx): hero + El estudio +
  Experiencia (3 pilares) + **Planes** + CTA membresía + Ubicación (mapa embed).
  - **Botón flotante de WhatsApp** (dic 2026, decisión del usuario;
    `components/BotonWhatsApp.tsx`), abajo a la derecha, solo en la portada:
    círculo verde de marca, icono dorado (`icons/IconoWhatsApp.tsx`,
    compartido con el pie) y aro dorado fino; con ratón asoma «¿Dudas?
    Escríbenos». Abre el chat con «Hola, tengo una duda sobre Reforme Studio
    Pilates.». **No se ve sobre el hero** (`data-hero`; ya tiene sus
    botones) **ni con el pie en pantalla** (ahí están las redes, y en el
    móvil se le pondría encima): IntersectionObserver, y oculto va `inert`.
    `z-40`, debajo del navbar y del cajón. Sin rebotes ni pulsos.
  - **Planes** (dic 2026, decisión del usuario): `id="planes"`, enlace en el
    menú. Pestañas Mat · Reformer · Fusión (`PestanasModalidad`, compartidas
    con `/mi-cuenta/planes`) y en cada una un **carrusel**
    (`components/planes/CarruselPlanes.tsx`): en el móvil se desliza con el
    dedo y asoma la siguiente; en escritorio, flechas, arrastre con ratón
    (que no abre el enlace de debajo) y puntos. Si caben todas (3 en `lg`),
    sin flechas ni puntos.
    **Avanza solo cada 5 s** (decisión del usuario; `AVANCE_MS`) y al final
    vuelve a la primera. Se desliza con una animación propia (rAF, ~0,9 s,
    arranca y frena despacio; sin imán mientras dura), no con el `smooth`
    del navegador. Se para con el ratón encima, con el foco dentro y 5 s
    tras tocarlo, arrastrarlo o usar flechas y puntos; no corre fuera de
    pantalla, con la pestaña oculta ni con `prefers-reduced-motion`.
    **Sin botón de pausa** (se puso y el usuario lo quitó: «sobra»).
    **Tocar la tarjeta que asoma cortada la trae a la vista** (dic 2026,
    decisión del usuario: no todo el mundo sabe que se desliza), también
    sobre su «Adquirir»: no abre nada hasta que está entera. Con teclado no
    se intercepta. `aria-live` en `off` mientras avanza. El destacado va primero en el DOM, no con `order`,
    para que puntos y flechas cuenten igual que se ve. La pista lleva
    `data-lenis-prevent-horizontal`: el gesto lateral es suyo, no de Lenis.
  - La tarjeta es la del área de cliente (`TarjetaPlanCliente`), y el precio,
    la oferta y el mensaje salen de **`aTarjetaPlan()`**
    (`lib/cliente/planes.ts`), la misma que usa `/mi-cuenta/planes`.
    «Adquirir» abre WhatsApp: «Hola, me interesa el plan Origen de Mat (8 de
    Mat, $260.000). ¿Me ayudas a activarlo?». Si corre la campaña de
    apertura, los planes que entran salen con su precio de apertura (quien
    mira la portada no ha comprado nada).
  - **Sin sesión no se lee la tabla `planes`** (y da «permission denied»,
    no vacío). La portada los pide a **`planes_publicos()`** (migración
    `20261209120000`, `security definer`, EXECUTE a `anon`): solo los que se
    venden y lo que pinta la tarjeta. `lib/planesPublicos.ts` va sin cookies
    (la portada sigue `○`, 1 min) y **no lanza**: sin variables o con la
    base caída, la sección no se pinta. Cambiar un plan revalida `/`
    (`revalidarPlanes()`). El mapeo fila → plan vive en
    `lib/admin/planesVenta.ts` (`aPlanALaVenta`), para el panel y la portada.
  - **Hero:** logo oficial + eyebrow + titular + párrafo + 2 CTAs, y nada más. Se
    quitaron los highlights (Grupos reducidos · Reformer premium · Acompañamiento
    personalizado) porque **repetían los 3 pilares** de más abajo y saturaban el
    móvil. No reintroducir texto aquí sin quitar otro.
  - **Logo en el hero:** `public/logo-reforme.png` (el oficial, descargado de
    reformestudiopilates.com y recortado a su caja opaca → 554×328). El PNG viene
    con el trazo en verde sobre fondo transparente, así que se pinta en blanco con
    `filter: brightness(0) invert(1)` — igual que hace su web.
    **Gotcha:** ese filtro va **inline**, no con utilidades Tailwind: `filter` es
    una sola propiedad CSS y `brightness-0 invert` no se combinaba con el
    `drop-shadow-[...]` arbitrario → el logo salía verde sobre verde, invisible.
    Móvil: centrado encabezando el
    hero. Escritorio (`lg`): columna derecha, texto a la izquierda. Flota suave con
    `.logo-float`.
  - Se eliminaron del hero los isotipos de marca de agua (`Parallax` + `Isotype`):
    con el logo real en primer plano sobraban.
  - **3 pilares:** icono en círculo dorado (ver `icons/PilarIcons.tsx`), sin
    numeración.
- `/login` y `/registro`, **reales desde oct 2026** (Supabase Auth). Comparten
  [`auth/AuthShell.tsx`](../src/components/auth/AuthShell.tsx). Ver «Área de
  cliente» más abajo.
  - **`/registro` valida en cliente** (nombre, email, contraseña ≥8, confirmación,
    términos). **`/login` es real desde oct 2026**: server action con Supabase Auth
    (ver Panel administrativo y `docs/BASE_DE_DATOS.md`).
  - Login **sin** "Continuar con Google" (se quitó; la auth real es fase 2 aún sin definir).
  - `AuthShell` lleva los **detalles premium del inicio**: `HeroFX` (estela dorada) en el panel
    de marca, y en **móvil** una banda de marca verde superior (profundidad radial + HeroFX +
    logo + titular serif) con `SectionWave` que funde hacia el formulario. Mobile-first.

### Panel administrativo (`/admin`)

> **Desde oct 2026 el panel lee y guarda en Supabase**, salvo la agenda de
> Clases. Muchas notas de esta sección son de julio, cuando todo salía de
> `mock.ts`: se conservan como historia de cada decisión, y cada pantalla
> lleva al principio un recuadro con lo que cambió. **La foto actual está
> en §7.**

- Secciones: **Dashboard**, **Usuarios**, **Clases**, **Planes** y
  **Finanzas**. Todas leen de la base menos Clases.
- `app/admin/layout.tsx` — armazón propio: barra lateral verde en escritorio,
  cabecera fija + pastillas con scroll horizontal en móvil. **No usa el Navbar ni
  el Footer públicos**: son dos productos distintos, y aquí los efectos
  (grano, parallax, smooth scroll) estorbarían.
  - **`AppSidebar` es verde de marca (`bg-verde`) con `HeroFX`** (motas
    doradas, `goteo={false}`). Estuvo un tiempo en blanco y se devolvió al verde
    en jul 2026 (decisión del usuario: «utiliza más el color verde»). Es la
    única superficie del panel que está **siempre** en pantalla, así que es
    donde el verde se ve todo el rato sin robarle contraste a las tarjetas de
    datos, que se quedan blancas. El canvas va a `-z-10` con `isolate` en el
    `<aside>`, **no envolviendo a los hijos**: envolverlos rompería el
    `flex-col` y el `flex-1` del `<nav>`. Mismo montaje que `Card` con `fx`.
  - La lateral es `lg:sticky lg:top-0 lg:h-[100svh]`. El **alto explícito no
    es opcional**: como hijo flex, el `stretch` por defecto la haría tan alta como
    toda la página y `sticky` no tendría recorrido por el que pegarse — se quedaba
    quieta y desaparecía al bajar.
  - La columna de contenido lleva **`min-w-0`**. Tampoco es cosmético: un hijo
    flex tiene `min-width: auto` y no se encoge por debajo de su contenido, así
    que una rejilla ancha la desbordaría y el `ResizeObserver` de los gráficos
    mediría un ancho inflado → volvería el bug del estiramiento.
  - `AdminTopbar` titula cada página **desde la ruta**, leyendo el mismo listado
    (`components/admin/secciones.tsx`) que pinta la navegación: así el menú y el
    título no se pueden desincronizar. Por eso `SeccionPendiente` ya no lleva
    `titulo` — salían dos encabezados iguales, uno encima de otro.
  - **La cuenta vive en la BARRA LATERAL, no en la cabecera** (decisión del
    usuario, 18 oct 2026): iniciales + nombre + rol **encima de las secciones**,
    y el bloque es un enlace a **Configuración → Mi perfil**. En el pie, solo
    «Ver web pública». Antes era una pastilla dorada con desplegable
    (`MenuCuenta.tsx`) en la esquina de la topbar; se borró. En móvil se ve al
    abrir el cajón.
    - **«Cambiar contraseña» y «Cerrar sesión» viven en Configuración → Mi
      perfil** (`configuracion/MiPerfil.tsx`), que tiene CADA rol. Estuvieron
      un momento en el pie de la barra y el usuario los quiso allí.
    - **La campana VOLVIÓ el 21 nov 2026, con otro contenido**: ahora
      avisa de reservas, cancelaciones y cambios, y va en la barra lateral
      bajo la cuenta, no en la cabecera. Ver «Actividad de reservas». Lo que
      sigue es la campana vieja.
    - **Sin campana de avisos** (misma decisión): `Campana.tsx`,
      `getNotificaciones()`, el tipo `Notificacion` y `mock.ts` (solo guardaba
      sus dos avisos de ejemplo) se borraron. Las membresías por vencer ya
      salen en el dashboard («Por vencer · 7 días»). Además, la campana
      pedía `clientes_vigentes` entera en cada carga del panel.
    - **Sigue sin haber buscador global**: el usuario pidió quitarlo.
    - **«Cerrar sesión» es un `<form>` con la server action `cerrarSesion`**,
      no un enlace: un GET que cierra sesión lo dispararía cualquier precarga.
    - El usuario sale de **`getUsuarioActual()`** (`queries.ts`). Se resuelve
      en el **layout, que es servidor**, y baja como prop a `AppSidebar`.
    - **La topbar tiene dos caras** (decisión del usuario, 18 oct 2026):
      en **móvil** es una barra de marca **verde con las motas** de la
      lateral (`HeroFX`, sin goteo): ☰ sin borde a la izquierda, el logo
      (24 px) en el centro y la campana de Actividad a la derecha (dic 2026,
      ver «Actividad de reservas»). Sin «Volver», sin «Panel administrativo» ni
      título visible (el `<h1>` sigue `sr-only` para el árbol de
      encabezados). En **escritorio**, «Volver», «Panel administrativo» y el
      título sobre arena. Un solo DOM: cambia con clases.
    - **Barra inferior para Administración en el móvil** (dic 2026,
      decisión del usuario; `BarraAdmin.tsx`): la misma píldora clara del
      área de cliente, fija abajo, con **Inicio · Usuarios · Clases ·
      Finanzas · Más** (`EN_BARRA` en `secciones.tsx`; «Inicio» sale del
      campo `corto` del Dashboard). La activa en cápsula verde con texto
      arena. **«Más»** abre una hoja (`Modal`) con la cuenta (lleva a Mi
      perfil), Planes, Estadísticas, Configuración y «Ver web pública», y se
      pinta en verde cuando la página es una de esas. Con la barra la
      cabecera no lleva ☰ (un hueco de 44 px mantiene el logo centrado), el
      `<main>` reserva su alto abajo y los avisos suben por encima
      (`ToastProvider sobreBarra`). **Solo Administración**: Recepción e
      Instructora siguen con el ☰ y el cajón. Lo decide el layout por el rol.
      - Se probó quitar la barra de escritorio y poner en cada página un
        título con descripción (al estilo de JainSportBox); el usuario se
        arrepintió y se volvió a esta. No repetirlo sin preguntar.
      - Gotchas: `hidden` + `inline-flex` en la misma clase base → gana
        `inline-flex` y el botón no se oculta; el `display` va en cada botón,
        no en la constante `BOTON`. Y el bloque del título es `sr-only`
        ENTERO en móvil (no solo el `<h1>`): si ocupara su hueco vacío, el
        `justify-between` dejaba el logo en medio.
    - **Pastillas de estado sin relleno** (18 oct 2026, decisión del
      usuario): solo borde (al 45 %), viñeta y texto, en todo el panel
      (`TONO_ESTADO` en `Pastilla.tsx`; `FilaMiembro` también lo usa ya).
    - **Filas de Usuarios en el móvil** (Clientes y Equipo): solo nombre,
      contacto (teléfono, si no el correo, si no «Sin contacto»; en el
      equipo, el correo) y la pastilla de estado. Plan, vencimiento, rol y
      fecha de alta, solo en escritorio (`hidden md:block`).
- **Acceso por rol desde el `/login` existente** (decisión del usuario, frente a
  un `/admin/login` aparte). **Auth real desde oct 2026**, con dos puertas:
  `src/proxy.ts` echa a quien no tiene sesión (a `/login?siguiente=…`), y el
  layout echa a quien tiene sesión pero no fila en `perfiles`. Por debajo, RLS.
  «Cerrar sesión» cierra de verdad (server action `cerrarSesion`). Detalle en
  `docs/BASE_DE_DATOS.md` → «Lo que falta para que la app lo use».

**Capa de datos — `src/lib/admin/`:**
- `types.ts` — tipos de dominio (importes en COP enteros, sin centavos).
- `mock.ts` — datos de ejemplo. **El único archivo a sustituir** cuando haya BD.
- `queries.ts` — la UI llama SIEMPRE aquí, nunca a `mock.ts`. Al conectar la BD
  estas funciones pasan a `async` y las pantallas no se tocan.
- `format.ts` — moneda COP con locale fijo `es-CO` (si se dejara al navegador, el
  HTML del servidor y el del cliente no coincidirían → error de hidratación).
- `catalogos.ts` — listas cerradas del **dominio**: tipos de documento, EPS y
  `URL_TERMINOS`. **No van en `mock.ts`** porque `mock.ts` se tira el día que haya
  BD y estas sobreviven.

Y fuera de `admin/`, porque no es solo del panel:
- `src/lib/validacion.ts` — funciones **puras, sin React**: `esCorreo`,
  `soloDigitos`, `sinDigitos`, `soloAlfanumerico`, `normalizar`, `claveNombre`,
  `edad`, `hoyLocalIso`, `normalizarTelefonoPegado`, `esMovilCO`. Aquí dejaron de
  estar duplicadas la regex de correo (estaba inline en `/registro`) y
  `normalizar`/`soloDigitos` (estaban dentro de `PanelUsuarios`).
  **`hoyLocalIso()` no usa `toISOString()`**: da UTC, y en Colombia (UTC−5) a
  partir de las 19:00 devolvería ya mañana. Y **`edad()` compara mes y día**, no
  milisegundos partidos por 365,25, que falla con los bisiestos justo el día del
  cumpleaños.

**Gráficos — SVG propio, sin dependencias** (`components/admin/charts/`):
`LineChart` (cruceta + tooltip), `GroupedBars`, `Donut`, `HBars`.
- **Gotcha:** los gráficos son componentes de cliente y las páginas de
  servidor. React **no deja pasar funciones** por esa frontera → no se les pasa un
  formateador, sino el **nombre** del formato (`FormatoValor`) y lo resuelven
  dentro. Mismo motivo por el que `Donut` no acumula ángulos en una variable
  externa (mutar durante el render lo marca el lint de React).
- Cada gráfico va dentro de `ChartCard`, que incluye **tabla de datos** en un
  `<details>`. No es opcional: ver la nota de contraste abajo.

> **Desde oct 2026 el dashboard es una COPIA del de JainSportBox**
> (`../JainSportBox/frontend/src/views/DashboardView.vue` + `SesionesPanel` +
> `BloqueCard`), con los colores de Reforme: el rojo de Jain es el dorado, el
> negro el verde de marca y el gris el verde grisáceo. Decisión del usuario:
> «como el de Jain, tal cual» y «las gráficas de Pilates sobran». Hubo antes
> un intento intermedio (solo la organización, con tarjetas y listas propias)
> que **no gustó**: no volver a adaptarlo, copiarlo. **Todo lo que se cuenta
> abajo sobre la rejilla bento, tarjetas oscuras, «Ingresos por mes», donut,
> vista contable y «Reservas por día de la semana» es historia.**
>
> - Cabecera «Resumen del estudio» + fecha completa → pestañas subrayadas
>   **Clientes · Clases** + «Ver todos →».
> - **Clientes**: Activos (frente al cierre del mes pasado: «+2 del mes
>   pasado») · Pendientes (sin plan) · Recuperables (vencidos hace < 30 días)
>   · Renovación («3 de 4 · últimos 30 días»). Activos y Pendientes son
>   enlaces y abren Usuarios filtrado (`?estado=Sin plan`). Listas:
>   **Cumpleaños hoy** («Felicitar» + «Ver perfil») y **Por vencer · 7 días**
>   («Recordar» + «Ver», o «Sin teléfono»). Gráfica: clientes activos por mes.
> - **Clases** (en Jain, «Asistencia»): Hoy · Esta semana · Promedio diario ·
>   Participación, y debajo el **calendario del mes con el total de cada día
>   y las clases del día seleccionado**, desplegables con quién reservó y un
>   buscador por nombre (`AgendaReservas`). Deja ir al mes anterior y al
>   siguiente: solo viaja ese tramo de la agenda.
> - **Son RESERVAS, no asistencias**: Reforme no registra quién viene.
> - **Participación cuenta solo ACTIVOS que reservaron.** El mostrador puede
>   apuntar a alguien sin plan vigente (con aviso), y contarlo daba «125 %».
> - **Promedio diario** divide entre días CON clases: un domingo cerrado no es
>   un día con cero reservas.
> - Sin la pestaña «Enviados» de Jain (no hay tabla donde guardarlo; decisión
>   del usuario). La persona sigue en la lista hasta que renueve.
> - **Sin dinero**, como Jain: vive en Finanzas. El dashboard es igual para
>   los tres roles. La gráfica de **ingresos frente a gastos por mes no
>   está en NINGUNA pantalla**: se mudó un momento a Finanzas y el usuario la
>   quiso fuera («gráficas feas sin sentido»). No volver a ponerla.
> - WhatsApp (`lib/admin/whatsapp.ts`): abre el chat con el mensaje escrito,
>   no lo envía solo. Sin un móvil colombiano completo no hay botón.
> - Cumpleaños del 29 de febrero: se felicitan el 28 en años no bisiestos.
> - Copiado también lo que tiene de menos: los botones de las listas miden
>   ~28px como en Jain, por debajo de los 44px del resto del panel.
> - La tabla de la gráfica va `sr-only`: Jain no la enseña, pero el gráfico
>   no puede quedarse sin texto para quien no lo ve. **El `sr-only` va en un
>   `<div>` que envuelve la tabla, nunca en la `<table>`**: una tabla no
>   respeta el alto de 1px y, en posición absoluta, estiraba la página ~300px
>   de vacío por debajo del dashboard (lo vio el usuario al hacer scroll).
> - **Gotcha de pruebas**: en `next dev`, entrar por `127.0.0.1` en vez de
>   `localhost` bloquea los recursos de desarrollo y la página NO se hidrata
>   (pestañas muertas, gráficas a 720px). No es un fallo del código.

**Organización del dashboard — rejilla bento.** Se reorganizó a partir de una
referencia que trajo el usuario, adaptando **solo la organización**: jerarquía por
tamaño y contraste en vez de por títulos de sección. Se usan **únicamente los
módulos que ya existían** — nada de buscador, campana, feed de actividad ni
agenda: no hay datos para eso y no se inventan. (El **avatar sí llegó después**,
pero como menú de cuenta en la cabecera, no como bloque del dashboard: ver
`MenuCuenta` más arriba.)
- Rejilla única `grid-cols-1 md:grid-cols-6 xl:grid-cols-12`. **12 columnas
  solo en `xl`, saltándose `lg` a propósito:** en `lg` ya está la lateral de 256px
  y al contenido le quedan ~700px — el tramo más estrecho de todo el escritorio.
  Doce columnas ahí darían tarjetas de 55px, así que `lg` hereda el reparto de `md`.
- Se **fusionaron** la stat tile "Ingresos del mes" y la tarjeta "Ingresos por mes":
  contaban el mismo dato dos veces con el mismo peso. Ahora son `TarjetaIngresos`,
  la tarjeta héroe oscura.
- **Dos tarjetas oscuras** (héroe y tasa de renovación) parten el bloque de blancas.
  Es lo que da ritmo; con todo blanco, todo pesa igual.
- **Fuera los cuatro `<h2>` de sección** y el `<header>` de la página (~380px de
  scroll). El `<h1>` visible lo pone la topbar; en `page.tsx` queda uno `sr-only`
  para no dejar huérfano el árbol de encabezados, y `CardHeader` emite `<h2>`.
- Ancho a `max-w-[1440px]` (antes `max-w-6xl`). Solo es seguro **porque** los
  gráficos ya no se estiran.
- **No usar `grid-flow-dense`:** reordena visualmente sin reordenar el DOM y rompe
  el orden de tabulación.

> **El Dashboard lee de Supabase desde oct 2026** (paso 5). Una sola ida a
> la base (`getDatosDashboard()` en `queries.ts`) y el cálculo en funciones
> puras (`lib/admin/dashboard.ts`). Verificado tarjeta por tarjeta contra un
> cálculo SQL independiente. Lo que cambió respecto a lo que se describe
> abajo (que es de la época del mock):
> - **Las tarjetas de dinero son solo para Administración** (ingresos,
>   utilidad, ingresos por plan, cómo pagan, vista contable). RLS no da gastos
>   a Recepción ni pagos a Instructora y las consultas devuelven vacío, no
>   error: sin el filtro saldrían cifras falseadas. Sin ellas, renovación y
>   altas/bajas se reparten la fila a medias.
> - **«Clientes activos» = membresía vigente** (inactivos incluidos). Antes
>   contaba «Activa + Por vencer» y el texto de debajo hablaba de inactivos que
>   no estaban dentro. Ahora se compara con hace 30 días, porque «vigente» se
>   sabe para cualquier fecha y la inactividad no.
> - Mes en curso frente al **mismo tramo** del anterior, como Finanzas.
> - **Ingresos por plan y Cómo pagan**: últimos 30 días (pastilla en la
>   tarjeta), no «este mes»: el día 1 estarían vacíos. Máximo 4 porciones; la
>   5ª se agrupa en «Otros».
> - **Tasa de renovación**: de las membresías que vencieron en los últimos 30
>   días, cuántas tienen otra posterior del mismo cliente. Sin vencimientos es
>   «—», no «0 %». Variación en puntos.
> - **Altas y bajas**: alta = `clientes.alta`; baja = la ÚLTIMA membresía de
>   un cliente venció ese mes. Renovar no es irse.
> - La serie mensual saca los **12 meses aunque estén a cero**: quitarlos
>   uniría meses no consecutivos.
> - Con todo a cero, donut y barras enseñan un texto en vez de dividir por
>   cero (`HBars` además acota su máximo a ≥ 1).
> - **«Reservas por día de la semana» sigue en `mock.ts`** (no hay tabla de
>   clases, paso 9) y lleva la pastilla **«▲ Datos de ejemplo»**: con el resto
>   del dashboard real, callarlo haría pasar por verdad reservas inventadas.
> - La **campana** cuenta las membresías por vencer de la base, con la misma
>   función que «Cartera por vencer».
> - De `mock.ts` se borraron los datos que ya no lee nadie (clientes, pagos,
>   meses, repartos, gastos, resumen, precios y condiciones de planes). Solo
>   quedan el equipo, la agenda, los avisos de ejemplo y el `HOY` de la agenda.

**Contenido actual del Dashboard** (tras la poda de jul 2026). Reparto en `xl`:

| Fila | Bloques |
|---|---|
| 12 | Utilidad del mes · Clientes activos · Cartera por vencer |
| 8 + 4 | Ingresos del mes (héroe oscuro) · Ingresos por tipo de plan |
| 4 + 4 + 4 | Tasa de renovación (oscura) · Cómo pagan los clientes · Altas y bajas |
| 12 | Reservas por día de la semana |
| 12 | Vista contable, alternable |

**«Reservas por día de la semana»** (jul 2026, a petición del usuario) —
`getReservasPorDiaSemana()`:
- **Agrupa por día de la semana, NO por fecha.** Un lunes suelto no dice
  nada; catorce lunes sí. Responde a «¿qué días llena el estudio?», que es lo
  que decide dónde añadir clases y dónde quitarlas — y es la primera pregunta
  del dashboard que no es de plata.
- **Son RESERVAS, no asistencias verificadas.** No existe el registro de
  quién apareció: `Clase.reservas` es cuánta gente apartó cupo. El título lo
  dice con esa palabra a propósito. **Esta es la tarjeta donde entrará la
  asistencia como segunda serie** el día que el registro exista, y es lo que
  hará visible el «reserva y no viene», hoy invisible.
- **Solo cuenta clases ya pasadas** (`fecha < hoy`, la misma frontera que
  `Finalizada`) **y no canceladas**. Con las futuras dentro, el reparto
  mezclaría lo ocurrido con lo que aún puede cambiar, y los días que caen más
  adelante en la ventana saldrían flojos solo por estar más lejos.
- **Salen los siete días aunque el domingo sea cero.** El hueco es
  información —el estudio cierra— y quitarlo haría que la gráfica dijera que la
  semana tiene seis días. En la tabla, su ocupación es «—» y no «0 %»: sin
  clases la pregunta no aplica. Mismo criterio que el margen de Finanzas con
  ingresos a cero.
- `SEMANAS_RESERVAS = 2` **porque son las que hay** (la agenda de ejemplo genera
  dos semanas de pasado). Con base de datos sube a 8 o 12 —un patrón semanal
  necesita repeticiones para no ser el ruido de una semana rara— y es el único
  número que hay que tocar. La ventana se enseña en una **pastilla** en el slot
  `accion`, no en `descripcion`: las tarjetas del dashboard van sin párrafo,
  pero sin decir «de cuándo» la cifra no se puede interpretar.
- **A ancho completo** como la vista contable: siete barras en cuatro columnas
  de `xl` (~360px) se apelotonan, y el domingo a cero necesita sitio para leerse
  como «cerramos» y no como un fallo.
- Verificado contra un recuento independiente sobre la agenda: **79 clases y
  337 reservas** por los dos caminos.

Dos cambios en `GroupedBars` para poder reutilizarlo aquí, los dos compatibles
con la llamada que ya existía:
- **`categoria` (por defecto `"mes"`) parametriza el nombre accesible.**
  Estaba escrito «por mes» a fuego dentro del `aria-label`: quien usa lector de
  pantalla habría oído «Reservas por mes» sobre un eje de lunes a domingo.
- **Con UNA sola serie la leyenda desaparece.** No hay nada que distinguir de
  nada, y una leyenda de un elemento solo repite el título de la tarjeta. El
  nombre de la serie no se pierde: sigue en el tooltip y en el `aria-label`.

- **Las dos tarjetas oscuras usan `bg-verde` (`#284435`), el verde de marca.**
  Antes usaban `verde-900` (`#1b2f24`), que es la escala de *profundidad* para
  hovers y sombras, no un color de superficie: se veía casi negro. El
  `verde-900` sí se sigue usando **como tinta sobre dorado** (5.47:1); el verde
  de marca ahí se queda en 4.11:1 y no llega al 4.5 de AA.
- **Efectos del panel: motas + estela, NUNCA goteo.** `HeroFX` acepta
  `goteo={false}` y así se usa en las dos tarjetas oscuras, en la barra lateral
  y en la cabecera móvil. El motivo: en el panel casi todo clic va a un control
  (un filtro, un desplegable, un enlace) y una onda decorativa encima confunde
  sobre si la acción se registró. La web pública (landing, `AuthShell`,
  `Footer`) mantiene el goteo.
- **Las tarjetas encienden el borde en dorado** al `hover` y al
  `focus-within` (para quien navega con teclado). El grosor extra lo pone un
  **`ring`, no un `border-2`**: cambiar el ancho del borde en hover desplazaría
  1px todo el contenido y se vería como un temblor. Por eso la transición es
  `transition-[border-color,box-shadow]` y no `transition-colors`.
  Las **tres cifras de cabecera**
  llevan además `sheen`: la estela diagonal `.card-sheen` de la web pública. Son
  las únicas tarjetas sin tooltip ni contenido que se salga del marco, así que
  son las únicas donde se puede recortar con `overflow-hidden` sin romper nada.
- **Lenis (`SmoothScroll`) está DESACTIVADO en `/admin`.** No es solo criterio:
  era un **bug**. Lenis cachea la altura desplazable, y los `<details>` de «Ver
  datos en tabla» hacen crecer la página al abrirse; Lenis no se enteraba y
  dejaba el tope de scroll en la altura vieja, así que **no se podía bajar a ver
  la tabla**. Se salta por `usePathname`. En la web pública se le añadió un
  `ResizeObserver` sobre `body` que llama a `lenis.resize()`, por si aparece
  algún contenido que cambie de alto.
- **`Card` con `fx`** monta `HeroFX` (motas, estela y goteo de la web pública)
  dentro de la tarjeta. Solo en tono `oscuro`: sobre fondo claro el dorado no se
  ve, y en las tarjetas de datos competiría con el hover de los gráficos.
  El canvas va **detrás del texto con `isolate` + `-z-10`**, no envolviendo
  los hijos: envolverlos rompería los `flex-col`, `mt-auto` y `self-start` que
  las tarjetas reciben desde fuera.
- **Sombras: `--shadow-card`, no `shadow-soft`.** La web pública se queda con
  `shadow-soft`; el panel tiene su propio token, mucho más ceñido, porque con
  8-10 tarjetas a la vez las sombras difusas ensucian la rejilla.
- **Los gráficos atenúan con transición** (`.35s var(--ease-smooth)`). Sin ella
  el cambio de opacidad al pasar el ratón se lee como un flash.
- **«Ingresos por mes» filtra por periodo** (`GraficaIngresos.tsx`, cliente).
  Se llama "por mes" y no "del mes" porque la tarjeta ya no muestra solo la
  cifra del mes en curso, sino la serie; el mes al que se refiere el número
  grande lo dice `detalle` ("Jul 2026 · frente a Jun").
  - Desplegable con **atajos** (12 · 6 · 3 meses) y **rango exacto**
    (`desde` / `hasta` con `<select>` agrupados por año con `<optgroup>`).
  - **Una sola fuente de verdad: el par `[desde, hasta]`.** Los atajos no son
    un modo aparte, solo escriben ese par — así es imposible que el atajo diga
    una cosa y el rango explícito otra. La etiqueta del botón muestra siempre lo
    que se está viendo (`12 meses` o `Ago 25 – Jul 26`), nunca "Personalizado".
  - **Los rangos imposibles no se validan: no se pueden elegir.** Cada
    `<select>` solo ofrece los meses que respetan el mínimo de 2 puntos, así que
    no hay ningún mensaje de error que mostrar ni estado inválido que gestionar.
  - Va **superpuesto** (`absolute`) en la esquina superior derecha de la
    tarjeta, no en el flujo: abrirlo no puede empujar la gráfica ni estirar la
    tarjeta, porque eso descuadraría toda su fila de la rejilla. Cierra al
    pulsar fuera y con `Escape`. El eyebrow lleva `pr-32` para que en móvil el
    botón no se le eche encima.
  - `<select>` nativo a propósito: en móvil abre el selector del sistema, que es
    mejor que cualquier lista propia, y trae teclado y accesibilidad gratis.
  - La **tabla se filtra con la gráfica** (es su equivalente accesible; si
    divergieran dejaría de serlo), pero **la cifra grande no cambia**: es
    siempre el mes en curso frente al anterior.
- **Las tarjetas van SIN descripción a propósito.** El título y el propio gráfico
  tienen que bastar; si un bloque necesita un párrafo, el problema es el bloque.
  Excepción deliberada: **Finanzas sí las conserva** — ahí se entra a mirar el
  dato despacio, no de un vistazo.
- **«Cartera por vencer» NO es la cartera vencida.** No es dinero que ya se debe,
  sino el importe de renovación de las membresías que vencen en ≤ 7 días
  (`DIAS_POR_VENCER` en `queries.ts`). El importe y el número de clientes salen
  de la misma constante a propósito: separarlos haría que dijeran cosas distintas.
  La cartera vencida real sigue en `getCartera()` / `getTotalCartera()`, sin
  pintar hoy, reservada para la Cartera detallada de Finanzas.
- **Eliminados del Dashboard:** «Membresías por vencer» (su función la absorbe la
  cifra de cabecera), «Pagos vencidos por antigüedad» y el aviso de datos de
  ejemplo. **Movidos a `/admin/finanzas`:** «Ingresos frente a gastos» y «Gastos
  por categoría» — son detalle contable, no resumen de negocio.
- **Ya no hay ningún aviso en pantalla de que las cifras son inventadas.** Se
  quitó por decisión del usuario. Sigue siendo verdad: todo sale de `mock.ts`.

#### Usuarios (`/admin/usuarios`) — construido jul 2026

Listado de personas del estudio, con su ficha individual
(`/admin/usuarios/[id]`).

> **Los CLIENTES leen de Supabase desde oct 2026** (vista
> `clientes_vigentes`, 20 de ejemplo): listado, ficha, pastillas de recuento y
> el aviso de duplicados del alta. **El Equipo sigue en `mock.ts`**, y el
> dashboard también (paso 5 del plan): hasta entonces sus cifras no coinciden
> con las de aquí. Los recuentos citados más abajo (118, 87…) son de cuando
> el listado leía el mock, y se conservan como historia de cada decisión.
> - La ficha ya **no** se prerenderiza (`generateStaticParams` quitado): los
>   clientes cambian en la base, y el panel ya se pinta por petición.
> - Un id que no es UUID da **404 sin preguntar a la base**: Postgres
>   respondería un error de sintaxis, que acabaría en 500.
> - El orden alfabético lo hace JS (`localeCompare("es")`), no `order by`: la
>   colación de Postgres pondría «Álvaro» detrás de «Zoe».
> - La fila y la ficha pintan el **tipo de documento real** (T.I., C.E…), no
>   «C.C.» fijo; correo y teléfono vacíos dicen «No lo ha dado».

- **Dos pestañas, Clientes y Equipo, como estado de cliente y NO como ruta.**
  Podrían vivir en la URL, pero leer `searchParams` volvería la página dinámica y
  el panel dejaría de compilar `○ Static`. Mismo motivo para búsqueda y filtros.
  El precio: un filtro concreto no se puede compartir por enlace. Cuando haya
  backend y paginación de servidor, ese es el momento de subirlos a la URL.
- **Los recuentos viven dentro de las pastillas de filtro** (`Todas 118 · Activa
  87 · Por vencer 7 · Vencida 12 · Inactiva 12`), no en una fila de cifras
  aparte: el dato y el control por el que se filtra son la misma cosa. Es la
  misma lógica por la que el dashboard fusionó «Ingresos del mes» con «Ingresos
  por mes».
- **Cabecera de columnas** (`CabeceraLista.tsx`): `Cliente · Plan · Estado ·
  Vence` y `Miembro · Rol · Estado · Desde`. Existe porque la fecha no se
  entendía — «Vence» y «Desde» son dos cosas distintas y nada lo decía.
  - **Solo en escritorio** (`hidden md:grid`): en móvil la fila se apila y no
    hay columnas que rotular; ahí cada dato lleva su etiqueta pegada.
  - Va **`aria-hidden`**. Esto **no es una `<table>`** (la fila entera es un
    enlace, y una tabla no puede envolver una `<tr>` en un `<a>`), así que no hay
    relación semántica entre rótulo y celda: un lector de pantalla los leería
    como una fila de datos sin sentido. Quien navega con lector recibe la
    información por los **`md:sr-only`** de cada fila, adosados al dato («Vence
    25 jul»). Por eso esos prefijos son `sr-only` y no `hidden`.
  - **`rejilla.ts` declara la plantilla de columnas en un solo sitio** y la
    consumen cabecera y filas. Cabecera y fila son rejillas **independientes** —
    no comparten contexto de tamaño como las celdas de una `<table>` —, así que
    **ninguna columna puede ser `auto`**: cada una mediría su propio contenido y
    los rótulos quedarían desplazados. Todas llevan ancho fijo o fracción, y los
    fijos salen del contenido más ancho (`2.75rem` = el `Avatar`; `7rem` = la
    pastilla «▲ Por vencer»; `5rem` = «25 jul»; `6rem` = «5 feb 2024»).
    Corolario: **las filas ya no fijan el ancho de su celda de fecha** — lo hace
    la columna.
  - **La columna «Desde» usa `fechaCompacta()`, no `fecha(iso, true)`.** `es-CO`
    compone la fecha larga como «5 **de** feb **de** 2024», casi el doble de
    ancho, y era lo que desbordaba la columna. `fechaCompacta` la reconstruye
    desde `formatToParts` descartando los `literal` — no con
    `replace(" de ", " ")`, que dependería del orden y del idioma.
  - El rótulo **no usa `.eyebrow`** aunque sea el estilo del panel: su
    `letter-spacing: 0.32em` desborda las columnas estrechas como «Vence».
- **Filas amplias con avatar** (`min-h-[72px]`), no tabla densa ni rejilla de
  tarjetas. La densidad la aporta la paginación (12 por página), no el
  apretujamiento. **Un solo DOM para móvil y escritorio**: la fila es un grid
  que cambia de plantilla (`md:contents` en los bloques internos), no dos
  versiones con `hidden`/`md:block` — duplicar el marcado duplicaría el
  contenido para los lectores de pantalla.
- **La fila entera es un `<Link>`**, no una fila con un botón dentro: evita
  interactivos anidados y da un objetivo táctil enorme en móvil.
- **La tarjeta del listado va con `resalte={false}`** (decisión del usuario):
  es la única `Card` del panel que no enciende el borde en dorado al hover.
  Ocupa casi toda la pantalla y el cursor está siempre dentro, así que no
  señalaba nada — solo enmarcaba la página entera en dorado. `Card` estrena esa
  prop, `true` por defecto: el resto del panel no cambia.
- **La paginación NO pinta números en móvil**, solo `‹ 4 / 10 ›`. El motivo es
  aritmético, no estético: con 10 páginas son **nueve objetivos táctiles de 44px
  = ~430px**, y un móvil tiene 375 — se desbordaba con scroll horizontal. No se
  arregla apretando los botones, porque 44px es el mínimo táctil del panel; se
  arregla quitando lo que sobra. **No se pierde información**: el «Mostrando
  37–48 de 118» de al lado ya dice dónde estás. En `sm` y arriba vuelven los
  números (`hidden sm:flex`), y ahí van apretados a propósito (`gap-0.5`,
  `px-2`): con nueve botones, cada 4px de más son 36px de fila.
- **La tira de números tiene SIEMPRE el mismo ancho: 7 ranuras fijas**
  (`RANURAS` en `Paginacion.tsx`). Antes crecía y encogía al cambiar de página
  —en la 1 salían 5 huecos (`1 2 … 10`) y en la 3 salían 7 (`1 2 3 4 … 10`)—, y
  como la barra alinea a la derecha, los botones **se desplazaban bajo el cursor
  justo después de pulsar**: se leía como que la barra «se expandía». Cerca de
  los extremos la ventana no se recorta, se **desplaza**.
  - La **elipsis mide lo mismo que un botón** (`min-w-[44px]`). Es la otra mitad
    del arreglo: con ella más estrecha, cambiar un `…` por un número seguiría
    moviendo la fila aunque el número de ranuras fuera el mismo.
  - El «n / N» compacto de móvil lleva `min-w-[76px]` por lo mismo: «1 / 10» y
    «10 / 10» tienen que ocupar igual o las flechas bailan.
  - Los botones de número llevan **`border border-transparent` siempre** y solo
    cambian de color al hover: encender un borde que antes no ocupaba sitio
    movería la tira 1px. Misma regla que las tarjetas y las pestañas.
  - **Se evaluó y se DESCARTÓ un selector de filas por página (12/24/48)**
    para acortar la tira (decisión del usuario). El problema nunca fue la
    longitud, sino que la tira cambiaba de tamaño; con las ranuras fijas, un
    control más que mantener no aporta nada. `POR_PAGINA = 12` sigue siendo una
    constante.
- **`CLIENTES` (en `mock.ts`) es ahora la fuente de verdad** de lo que ya
  pintaba el dashboard: `MEMBRESIAS_POR_VENCER` y los dos recuentos de `RESUMEN`
  **se derivan** de él. Si fueran listas aparte, el dashboard y Usuarios
  acabarían diciendo cosas distintas. Verificado: el dashboard sigue en 94
  activos, 12 inactivos y $1.400.000 / 5 clientes por vencer.
- **`HOY = "2026-07-25"` es una constante**, no `Date.now()`: el panel se
  renderiza en servidor y los días restantes cambiarían en cada build.
- **«Activa» en el listado (87) no es «Clientes activos» del dashboard (94).**
  El dashboard cuenta `Activa + Por vencer` — un cliente que vence el viernes
  sigue siendo cliente —, mientras la pastilla es el estado exacto para poder
  filtrar por él, y las cinco tienen que sumar 118. Es deliberado, pero es la
  única cifra del panel que aparece con dos valores en dos pantallas.
- **`EstadoBadge` nunca codifica solo con color** — misma doctrina que
  `Variacion`: cada estado lleva **símbolo + texto** (`● Activa`, `▲ Por vencer`,
  `■ Vencida`, `○ Inactiva`). Estrena `--color-estado-aviso`, que estaba definido
  y sin usar. «Inactiva» va en `verde-300` neutro: no es una alarma.
  Usa `color-mix()` sobre las variables `--color-estado-*` porque la sintaxis
  `bg-token/10` de Tailwind solo funciona con colores del `@theme`.
- **Se busca por nombre o número de identificación** (decisión del usuario), no
  por correo: en recepción se identifica a alguien por la cédula. `Cliente` tiene
  ahora `identificacion`, y **la fila muestra `C.C. 1.045.678.912` en vez del
  correo** — un resultado de búsqueda que no muestra lo que buscaste no se puede
  verificar de un vistazo. El correo pasa a la ficha `[id]`.
  - **La cédula se guarda en crudo (solo dígitos) y los puntos los pone
    `documento()` al pintar.** Si se guardara formateada, buscar «1045» no
    encontraría a «1.045.678.912». `documento()` agrupa con regex y **no** con
    `Intl`: un documento es una cadena de dígitos, no una cantidad — pasarlo por
    `Number` perdería ceros iniciales y chocaría con el límite de precisión en
    documentos de extranjería más largos.
  - **No hay selector de «buscar por»:** si lo escrito contiene dígitos se busca
    también por cédula, normalizando ambos lados a dígitos («1.045», «1045» y
    «1 045» son la misma búsqueda). Un modo explícito sería un control más que
    mantener y que el usuario podría dejar mal puesto.
  - La búsqueda del **Equipo** sigue siendo por nombre, correo y rol: no tienen
    cédula en el mock.
- **Búsqueda sin tildes y sin `debounce`**: normaliza con `NFD` +
  `\p{Diacritic}` (quien escribe «Gutierrez» en el móvil espera a «Gutiérrez») y
  no hay petición que ahorrar — filtra un array en memoria.
- **Cualquier cambio de filtro vuelve a la página 1**, y la página se acota al
  vuelo con `Math.min(pagina, totalPaginas)`, **no con un `useEffect`**: así no
  hay un render intermedio pintando una página que ya no existe.
- **Sin `HeroFX` y sin goteo**, como el resto del panel: es una pantalla de
  trabajo llena de controles y una onda al clic sembraría duda sobre si la acción
  se registró.
- **La respuesta al hover de los controles es el dash diagonal dorado**
  (`.control-sheen`), **no un relleno de fondo** (decisión del usuario, que
  descartó el relleno beige que se probó antes). Lo llevan pestañas, pastillas de
  estado, «Nuevo cliente» y paginación.
  - **No es `.card-sheen` reutilizado: 0,55 s frente a 1,3 y 0,28 de opacidad
    frente a 0,22.** Es cuestión de tamaño: una pastilla mide ~100px, y a 1,3 s el
    barrido se arrastraría mucho después de haber movido el cursor; en tan poco
    recorrido, en cambio, un dorado más tenue no se llega a ver.
  - **El dash NO basta como respuesta al hover: es un gesto que pasa y se va,
    no un estado.** Las pestañas Clientes/Equipo eran solo texto sin borde y no
    se leían como controles (feedback del usuario: «pasa muy rápido y no se
    bordea ni se preselecciona»). Ahora la pestaña inactiva lleva **borde
    permanente** (`border-beige`) que **se enciende en dorado + `ring-2
    ring-dorado/25`** al hover y al `focus-visible`, y su texto sube de
    `verde-300` a `verde-700`. El grosor del borde no cambia nunca —lo que se
    añade es un `ring`—, por la misma razón que en las tarjetas: pasar a
    `border-2` movería 1px el texto y se vería como un temblor.
  - **`.control-sheen--lento` (1 s) para los controles GRANDES**: pestañas y
    botones de cabecera («Exportar», «Nuevo cliente»). La duración se fija con
    la variable `--sheen-control`, que la clase base deja en 0,55 s. En un
    control de 120-160px el recorrido es más largo y a 0,55 s el barrido termina
    antes de que el ojo lo registre; las pastillas y la paginación, más
    pequeñas, se quedan en 0,55 s.
  - **El disparador `.control-fx` va en el propio control, no en un `.group`
    ancestro.** Con el grupo, pasar por *cualquier* pastilla barrería las cinco.
  - `:hover` y **`:focus-visible`**, no `:focus`: al pulsar con el ratón el botón
    también recibe foco y el barrido saltaría dos veces por un solo clic.
  - **No se pinta en los controles que no responden:** ni en el activo (sobre
    dorado un dorado al 28 % no se ve, y ya está señalado por su relleno) ni en
    las flechas de paginación deshabilitadas (barrer algo que no hace nada dice
    lo contrario de lo que pasa).
  - **Los `<select>` son la excepción y no pueden llevarlo:** un `<select>`
    nativo solo admite `<option>` como hijos, así que no hay dónde colgar el
    `<span>`. Se quedan con el borde dorado. No se cambia por un desplegable
    propio a propósito — ver más arriba por qué el nativo se eligió.
  - Apagado por `prefers-reduced-motion`, junto a `.card-sheen` y `.btn-sheen`.
- **El estado seleccionado es VERDE, `bg-verde text-arena`** (dic 2026,
  decisión del usuario: «el dorado, a segundo plano»), en todo lo que se
  puede seleccionar del panel: pestañas, pastillas de filtro, página actual,
  filtro de sala, periodo de Finanzas, días de «Reservar clase» y del
  calendario del dashboard (ahí «hoy» pasó a un aro verde para no
  confundirse). Sobre fondo verde (sección activa de la lateral y tira de la
  semana de Clases) se invierte: `bg-arena text-verde`. El dorado queda para
  acentos (hover, «hoy», el barrido). Lo que sigue es la historia: de jul a
  dic 2026 fue `bg-dorado text-verde-900`, y antes de eso, verde.
  - El verde de aquellas pastillas **ya era exactamente el de la lateral**
    (`bg-verde`, #284435). Se veían distintas porque la lateral lleva `HeroFX`
    encima (motas doradas + profundidad radial), no por el color.
  - Las tres van juntas: si la página actual siguiera en verde, en la misma
    pantalla habría dos idiomas para «esto es lo seleccionado».
  - Recuento de la pastilla activa: hoy `arena/80` sobre verde. En la época
    dorada, **pasó de `dorado-light` a `verde-900` sólido.** Sobre dorado, `dorado-light` desaparece; y `verde-900/70` cae a
    ~3,3:1, por debajo del 4,5 de AA para texto pequeño. Sólido da los **5,47:1**
    documentados en la nota de accesibilidad. La jerarquía la marca el tamaño.
  - El `<aside>` y el `<header>` del panel **siguen en `bg-verde`**: son
    superficies, no controles.
- **«Exportar» (a CSV) es la única acción que FUNCIONA de verdad** en toda la
  pantalla, y no necesita backend: los datos ya están en el navegador y el CSV se
  genera en el cliente (`exportar.ts`). Va a la izquierda de «Nuevo cliente», con
  su misma forma — son del mismo rango.
  - **Abre un menú con dos casillas, Clientes y Equipo** (`MenuExportar.tsx`,
    decisión del usuario), y **no depende de la pestaña activa**: estar mirando el
    Equipo no quiere decir que solo se quiera el Equipo. Antes había que cambiar
    de pestaña y descargar dos veces. Mismo patrón que el selector de periodo del
    dashboard: `absolute` para no empujar la fila de pestañas al abrirse, cierre
    al pulsar fuera y con `Escape`, y el foco vuelve al botón al cerrar.
  - **Marcar los dos da DOS archivos, no uno.** Clientes y Equipo tienen
    columnas distintas (plan y vencimiento frente a rol y clases por semana): en
    la misma hoja, la mitad de las celdas quedarían vacías y no se podría ordenar
    ni sumar. Son dos tablas. El menú **lo avisa antes** de descargar: dos
    archivos donde esperabas uno parece un fallo si nadie lo dice.
  - **Los recuentos van en las etiquetas de las casillas** («Clientes 118»).
    No es decoración: los filtros de estado y plan **se ocultan** en la pestaña de
    Equipo pero siguen puestos, así que se puede exportar Clientes con un filtro
    que no está a la vista. El número es lo que evita la sorpresa.
  - **Exporta la lista filtrada completa, no la página visible.** Si filtras
    «Por vencer» esperas los 7, no los 7 de la página 1; y exporta el filtro y no
    la base entera porque, si no, los filtros no servirían para sacar datos.
  - **El separador es `;`, no `,`.** Excel en español lee la coma como
    separador decimal: con `,` el archivo abre entero apelotonado en la columna A.
  - **El BOM `﻿` no es opcional.** Sin él, Excel en Windows abre el CSV
    con la codificación del sistema y «Gutiérrez» sale «GutiÃ©rrez». En este
    listado los tildes son la mayoría, no un caso raro.
  - **Las fechas van en ISO y los importes sin `$` ni comillas**: así Excel los
    entiende como fecha y como número. Formateados serían texto y no se podrían
    ordenar ni sumar. Solo se entrecomilla lo que puede romper la fila
    (`"`, `;`, salto de línea), doblando las comillas internas.
  - Dos detalles de la descarga, los dos por el caso de **dos archivos
    seguidos**: el `<a>` se **inserta en el DOM** antes de pulsarlo (uno suelto en
    memoria no dispara la descarga en todos los navegadores) y
    `URL.revokeObjectURL` va **diferido 1 s**, no en el mismo tick que el
    `click()` — revocarlo antes de que el navegador lea el Blob corta la descarga.
    Sin el revoke, el Blob queda retenido hasta recargar.
  - El botón «Descargar» del menú es `disabled` de verdad —no `aria-disabled`—
    cuando no hay ninguna casilla marcada: ahí no hay ningún porqué que leer, a
    diferencia del alta.
- Las dos acciones **comparten una sola región `role="status"`**: nunca hay dos
  avisos a la vez, y con dos regiones un lector anunciaría el anterior otra vez
  al cambiar el otro.
- El botón «Nuevo cliente» va **arriba a la derecha, en el extremo opuesto de la
  fila de pestañas** (decisión del usuario): es la única acción de la pantalla y
  ahí no compite con los filtros. Lleva **`aria-disabled="true"`, no
  `disabled`**: el alta no existe (no hay dónde guardarla), y un botón
  deshabilitado de verdad no recibe foco, así que nadie llegaría a leer el porqué
  en el `role="status"`. Ese aviso va **en su propia línea** bajo la fila: en la
  esquina no le queda ancho y al aparecer empujaría las pestañas.
- **`Card` no acepta atributos ARIA arbitrarios** (sus props son `tono`,
  `densidad`, `fx`, `sheen`, `resalte`, `as`, `className`, `id`). El
  `role="tabpanel"` va en
  un `<div>` que la envuelve, en vez de abrir su API por un solo uso.

#### Alta de cliente (`/admin/usuarios/nuevo`) — construido jul 2026

> **GUARDA en Supabase desde oct 2026** (paso 6). Lo que sigue en esta
> sección sobre «no guarda», `FichaAlta` y la descarga en CSV es historia: se
> sustituyó así —
> - Server action **`crearCliente`** (`lib/admin/acciones.ts`). **Vuelve a
>   validar todo y comprueba el rol**: una server action es un endpoint
>   público y se puede llamar sin el formulario. La minoría de edad la decide
>   con la fecha del servidor. RLS (`es_mostrador()`) lo vuelve a impedir.
> - **Teléfonos en dígitos crudos.** El formulario los formateaba
>   («+57 320…») para el CSV; la base solo acepta `^3\d{9}$` y los rechazaba.
> - **Documento repetido lo frena la BASE** (`unique`), no solo el aviso del
>   formulario: ese usa la lista de cuando se abrió la página, y otra
>   recepcionista pudo dar de alta a la misma persona entre medias. El error
>   (`23505`) vuelve al campo y al resumen. Probado con dos pestañas.
> - **Nuevo estado «Sin plan»** (`◇`, neutro): el alta no pregunta el plan y,
>   sin membresía, la vista lo daba por «Activa». Enum + vista recreada
>   (migraciones `20261001140000` y `…140100`, separadas porque un valor de
>   enum no se puede usar en la transacción que lo crea). La vista se recrea
>   con `security_invoker = on` **explícito**. En el listado la pastilla
>   «Sin plan» solo aparece si hay alguno; la fila dice «— · Por asignar» y la
>   ficha «Sin plan todavía», nunca «$0».
> - Éxito: «X ya es cliente del estudio» (`role="status"`) con «Ver su ficha».
>   `revalidatePath` de `/admin/usuarios` y `/admin`.
> - **Se borraron `csvFicha` y `FichaAlta`**: la descarga era el apaño de
>   cuando no se guardaba.
> - **Instructora**: la página le dice que el alta es de recepción ANTES del
>   formulario, no tras rellenar catorce campos.
> - **Asignar plan y cobrar** existe desde oct 2026: ver «Asignar plan y
>   cobrar» más abajo.

Primera pantalla de **captura** de datos del panel. Antes de esto no había ni un
formulario en `/admin`, ni utilidad de validación, ni componente de campo que
sirviera: además de la página, funda el vocabulario de formularios del panel.

- **El formulario NO produce un `Cliente`, produce una `FichaAlta`.** Un
  `Cliente` exige plan, estado, vencimiento e importe, y **el alta no pregunta por
  el plan** (decisión del usuario: se asigna después). Como además no hay backend
  ni mutador, nada de esto entra en `CLIENTES`, así que **no hace falta tocar
  `Cliente` ni volver sus campos opcionales** — que habría roto la columna de plan
  del listado, su filtro, `REPARTO_PLANES` y el CSV. Con la BD,
  `crearCliente(ficha)` mapeará ficha → cliente y ahí se elegirá el plan.
- **La minoría de edad se DERIVA de la fecha de nacimiento, no se pregunta.** No
  hay casilla «¿es menor?»: el bloque del acudiente aparece solo. Misma doctrina
  que «los rangos imposibles no se validan, no se pueden elegir».
  - `esMenor` es **`boolean | null`**. Mientras no se sepa la fecha de hoy la
    edad es **desconocida**, no «mayor»: nunca se afirma que alguien es adulto
    desde un valor que aún no se tiene.
  - **Al corregir la fecha de menor a adulto se BORRAN los errores del
    acudiente.** Si no, quedarían huérfanos y bloquearían el envío desde campos
    que ya no están en pantalla. Los *valores* se conservan por si la corrección
    fue el error.
- **`hoy` se obtiene con `useSyncExternalStore`, no en el render ni con
  `useEffect`.** La ruta es `○ Static`: aunque el componente sea de cliente se
  prerenderiza en el build, así que un `new Date()` en el cuerpo quedaría
  congelado con la fecha del build → desajuste de hidratación y un `max` de
  calendario que envejece sin redesplegar. Un `useEffect` + `setState` lo
  arreglaría, pero **el lint de React 19 lo prohíbe** (renders en cascada) y
  además da un render intermedio.
- **`hoyLocalIso()` no usa `toISOString()`.** `toISOString` da UTC y Colombia
  va a UTC−5: a partir de las 19:00 devolvería ya mañana, el calendario dejaría
  elegir el día siguiente y la edad saldría corrida. Se construye con los getters
  locales. Es el mismo tipo de bug que `format.ts` ya evita con `timeZone: "UTC"`.
- **`edad()` compara mes y día**, no milisegundos partidos por 365,25: con la
  división, quien cumple años hoy sale de 17 por los bisiestos. La regla es la
  legal: **cumplir 18 hoy ya es ser mayor de edad.**
- **Nunca `type="number"` en documento ni teléfono**, aunque sean numéricos:
  admite `e`/`+`/`-`, **ignora `maxLength`**, pierde ceros iniciales, tiene flechas
  y devuelve cadena vacía cuando su contenido es inválido. Va `type="text"` +
  `inputMode="numeric"` + `pattern="\d*"` + **filtrado a dígitos en el
  `onChange`**. Filtrando, el error «solo números» **no puede llegar a existir**.
  - El filtro **depende del tipo de documento**: un pasaporte lleva letras, así
    que ahí se filtra alfanumérico en mayúsculas.
  - **Pegar «+57 320 907 8814» funciona**: `normalizarTelefonoPegado` quita el
    `57` sobrante. Sin eso saldrían 12 dígitos y un error incomprensible justo
    después de pegar un teléfono correcto.
  - **El estado guarda dígitos crudos, sin formato.** Formatear dentro de un
    input controlado descoloca el cursor al editar por el medio. El formato va en
    el eco de debajo (`documento()`) y al guardar (`telefonoCO()`).
- **Lo mismo al revés en los NOMBRES: `sinDigitos()` los filtra al teclear**, en
  los tres campos (cliente, contacto de emergencia y acudiente). Antes solo el
  nombre del cliente rechazaba números **y solo al enviar**; el del contacto de
  emergencia no validaba nada y se guardaba con dígitos — era un fallo. Al
  filtrar, el mensaje «el nombre no lleva números» pasó a ser **código muerto y
  se borró**: no hay forma de llegar a ese estado.
- **Documento repetido = ERROR que bloquea. Nombre repetido = AVISO que no
  bloquea.** No es una incoherencia: dos clientes con la misma cédula son la
  misma persona metida dos veces, pero **dos personas distintas sí pueden
  llamarse igual** —en Florencia habrá más de una María Rodríguez—, así que
  bloquear por nombre impediría dar de alta a alguien real. El aviso dice a quién
  se parece y deja decidir. La comparación usa `claveNombre()`: sin tildes, sin
  mayúsculas y con los espacios colapsados, para que «laura gutierrez» y «Laura
  Gutiérrez» sean la misma.
- **Validación híbrida: «premia pronto, castiga tarde».** `onChange` solo QUITA
  errores, nunca los pone; `onBlur` solo saca errores de formato **y solo si el
  campo tiene contenido** (tabular por un campo vacío que ibas a rellenar luego no
  debe castigarte); el envío valida todo. Una sola función `errorDe()` para los
  tres momentos, así el mensaje del blur y el del envío no pueden diferir.
- **Al fallar el envío el foco va al RESUMEN de errores, no al primer campo
  inválido.** Enfocar el primer campo esconde cuántos problemas hay: arreglas
  uno, envías, aparece otro — tortura por goteo con catorce campos.
  `ResumenErrores` es `role="alert"` + `tabIndex={-1}`, y sus ítems son botones
  que llevan a cada campo.
- **`role="alert"` existe UNA sola vez**, en el resumen. Cinco a la vez, uno
  por campo, son un grito ininteligible en un lector de pantalla; los campos se
  comunican con `aria-describedby` + `aria-invalid`.
- **`aria-describedby` no existía en NINGÚN sitio del proyecto** antes de esto: el
  error de `/registro` es un `<p>` suelto sin `id`, que un lector nunca anuncia al
  enfocar el campo. Lo arregla la convención de `idsDeCampo()` en
  `components/admin/campos/estilos.ts`, que genera los tres ids en vez de
  escribirlos a mano.
- **Tercera categoría: avisos ámbar que NO bloquean** (`--color-estado-aviso`).
  «El teléfono de emergencia es el mismo del cliente» es sospechoso pero legítimo
  en un menor que usa el móvil de su madre. Bloquear es incorrecto; callar
  también. El aviso **se calla si hay error**: dos mensajes bajo un mismo campo
  compiten, y manda el que impide guardar.
- **Los espejos «mismo que el contacto de emergencia» DERIVAN en vivo, no copian
  una vez.** Copiando, editar después el contacto de emergencia dejaría el dato
  del acudiente obsoleto en silencio. Solo se guarda el valor *propio*; el
  efectivo se calcula en cada render. Misma doctrina que el par `[desde, hasta]`.
  - Los campos espejados van **`readOnly`, no `disabled`**: un campo
    deshabilitado sale del orden de tabulación y su valor desaparece del árbol de
    accesibilidad, así que quien usa lector no podría leer qué se copió.
  - El bloque del acudiente va **después** del contacto de emergencia: los «mismo
    que…» apuntan hacia arriba y antes no significarían nada.
- **EPS de lista cerrada + «Otra»** (decisión del usuario). En texto libre la base
  acumularía «Sanitas», «sanitas», «EPS Sanitas» y «SANITAS S.A.» como cuatro EPS
  distintas y no se podría agrupar nunca. Es el cambio de más valor a largo plazo
  de esta pantalla, y cuesta un array (`lib/admin/catalogos.ts`).
- **Términos SIEMPRE**, cambiando la redacción según firme el cliente o su
  acudiente (decisión del usuario, frente a pedirlos solo a los menores): un
  adulto también debe aceptarlos, y así ningún alta queda sin constancia.
  - **«términos y condiciones» es un enlace** al PDF (`URL_TERMINOS` en
    `catalogos.ts`), en **azul** por decisión del usuario. Es el **único azul
    de todo el sitio** y rompe la paleta —los demás enlaces sobre claro usan
    `dorado-dark`—, pero tiene un argumento a favor: `dorado-dark` da **3,81:1**
    sobre blanco y **no llega al 4,5 de AA**, mientras el `blue-700` da 6,70:1.
    Si algún día se unifica, lo correcto es llevar el de `/registro` a azul, no
    este a dorado.
  - **El `<a>` va DENTRO del `<label>` y aun así no marca la casilla.** El
    estándar excluye del comportamiento de la etiqueta los clics sobre contenido
    interactivo descendiente, así que **no hace falta parar la propagación** — no
    «arreglarlo» luego.
  - `target="_blank"` y no `download`: así no se pierde un formulario a medio
    llenar, y desde el visor del PDF se puede guardar igual.
  - **El PDF no existe todavía**: el enlace da 404 hasta que se deje el
    archivo en `public/terminos-y-condiciones.pdf`. No se inventa: es un
    documento legal del estudio.
- **Contenedor `max-w-5xl`** (1024px). Ni el `max-w-[1440px]` del resto del panel
  —ahí es ancho porque son tarjetas de datos, y un campo de texto de 1300px es
  ilegible— ni el `max-w-3xl` que tuvo primero, con el que sobraba tanto margen a
  los lados que la pantalla parecía vacía. A 1024px los campos emparejados miden
  ~490px. **Una `Card` por sección**, no una tarjeta con separadores, porque
  `Card` ya enciende el borde con `focus-within`: la sección que se edita se
  resalta sola.
- **La rejilla es de 2 columnas pero casi todos los campos ocupan las dos.** Un
  formulario a dos columnas de verdad rompe el recorrido vertical: al terminar el
  campo 1 el ojo no sabe si sigue por el 2 o por el 3. Solo se emparejan los
  campos que son un mismo dato (tipo y número de documento) o que se leen juntos.
  La **fecha de nacimiento va a media columna**: un calendario ocupa poco y a
  ancho completo se veía desproporcionado; el hueco de la derecha es donde caben
  el eco de la edad y la pista del tipo de documento sin apretar nada.
- **`autoComplete="off"` en los campos del cliente**, al revés que en `/registro`
  y a propósito: allí cada quien escribe sus datos y el autofill ayuda; aquí una
  recepcionista escribe los de **otra persona** y el navegador le metería los
  suyos. Excepción: `bday` en la fecha, que no tiene ese riesgo.
- **Al guardar no se guarda nada, y se dice sin eufemismos.** El panel de éxito
  ofrece **descargar la ficha en CSV** (`csvFicha`), que es la única acción real
  posible hoy. `csvFicha` va en **dos columnas, campo y valor**, y **no añade
  columnas a `csvClientes`**: una ficha de admisión tiene EPS, acudiente y
  contacto de emergencia, datos que los 118 clientes no tienen; mezclarlas dejaría
  118 filas medio vacías y rompería cualquier plantilla de Excel guardada.
  - **Descartado `sessionStorage`** para que el alta aparezca en el listado: el
    listado se renderiza en servidor desde `getClientes()`, así que la lista diría
    119 y el dashboard 118. Es justo el pecado que `mock.ts` documenta.
  - **Descartado un `crearCliente()` que mute el array del módulo:** el estado de
    módulo es por instancia de servidor, se pierde y se duplica. Peor que no
    tenerlo, porque *parece* que funciona.
- **Nuevo juego de campos en `components/admin/campos/`**, no en `usuarios/`:
  Planes y Finanzas van a necesitar formularios. **No se extendió
  `auth/TextField.tsx`**: lo usan `/login` y `/registro`, así que tocarlo sería
  tocar la web pública por un formulario del panel — la misma razón por la que
  `/admin` no usa Navbar ni Footer. Además su estética es la pública
  (`rounded-xl`, `bg-white/60`) y aquí manda la del panel.
  - **Nada de `forwardRef`:** esto es React 19, donde `ref` es una prop normal.
  - El rojo de error sale de **`--color-estado-grave`**, no del `red-600` de
    Tailwind que usa la web pública: así el error habla el mismo idioma que las
    pastillas de estado del listado.
- **`SUBSECCIONES` en `secciones.tsx`** da título propio a las rutas hijas. Va
  **fuera de `SECCIONES`** a propósito: no son entradas de menú y ahí pintarían
  una quinta pastilla. `esSeccionActiva` sigue marcando «Usuarios» por prefijo, y
  solo cambia el título. En una subsección el eyebrow deja de ser decorativo y
  pasa a ser el «← Usuarios»: es la única salida, porque el panel no tiene migas
  de pan.
- **`normalizar()` y `soloDigitos()` se mudaron** de `PanelUsuarios.tsx` a
  `src/lib/validacion.ts`, y `/registro` dejó de tener su regex de correo inline.

#### Clases (`/admin/clases`) — construido jul 2026

> **Desde oct 2026 (paso 9) la agenda lee y GUARDA en Supabase**: tablas
> `clases` y `reservas` (migración `20261002120000`). Lo que sigue en esta
> sección sobre `mock.ts`, `CLASES`, `getHoy()` y «no guarda» es historia.
> - **Una instructora no puede tener dos clases a la vez, y lo impide la
>   BASE** (restricción de exclusión `clases_instructora_sin_solapes`, con
>   `btree_gist`), no solo el formulario. Rango `[)`: encadenar 07:00–07:50 y
>   07:50–08:40 sí se puede. Las canceladas no cuentan. Si la base lo rechaza
>   (`23P01`), el error vuelve al campo de instructora.
> - **Aforo**: nunca más reservas que cupos (trigger `reservas_respetan_aforo`,
>   que BLOQUEA la clase mientras cuenta, para que dos reservas simultáneas al
>   último cupo no entren las dos) y el aforo no baja de las reservas hechas.
> - **Una clase con reservas no se borra, se cancela** (`on delete restrict`):
>   se queda con sus reservas para saber a quién avisar.
> - `reservas` ya no es un número inventado: son filas. Cada clase tiene
>   **«Reservas» / «Quién reservó»**, con la lista; el mostrador apunta y quita
>   gente desde ahí (aviso si el cliente no tiene plan vigente, sin bloquear).
> - Las **instructoras salen de la tabla `equipo`**. La agenda la programa el
>   mostrador; las instructoras la consultan sin botones.
> - **«Finalizada» se decide por la HORA de Bogotá** (`horaEnBogota()`), no
>   solo por la fecha: ya no hay `getHoy()` congelado ni prerenderizado.
> - Viaja una ventana de 5 semanas atrás y 13 adelante (`getClases`).
> - La tarjeta «Reservas por día de la semana» del dashboard lee estas tablas
>   (últimas 4 semanas) y perdió la pastilla «Datos de ejemplo».
> - `mock.ts` quedó solo con los dos avisos de ejemplo de la campana.
> - Verificado: las seis reglas de la base probadas en SQL; en el navegador,
>   editar, crear, apuntar, quitar, eliminar y cancelar; el dashboard contra un
>   recuento SQL independiente.

La agenda del estudio: qué se da, cuándo, cuánto dura, quién lo da y cuánta
gente cabe. Es la pantalla que prepara la **vista de cliente**, donde se
reservará; por eso el aforo existe desde el primer día aunque todavía no haya
nadie que reserve.

- **Un día a la vez, no un calendario mensual.** En una casilla de mes no cabe
  ni la hora ni la instructora, que es justo lo que hay que ver; y con seis
  clases diarias la casilla se vuelve una lista ilegible dentro de un
  cuadradito. La tira de la semana (lunes a domingo, con el número de clases de
  cada día) da el salto rápido; el día abierto da el detalle.
  - **La semana empieza en LUNES.** `getUTCDay()` devuelve domingo = 0, que es
    la convención de EE. UU.; `diaSemana()` la traduce. Sin eso, la tira abriría
    por el domingo, que es el día que el estudio cierra.
  - Un día sin clases enseña **una raya y no un «0»**: la raya se lee como
    «nada programado», mientras que un cero invita a buscar qué se rompió.
- **El día elegido y el filtro de instructora son estado de cliente, no
  `searchParams`** — mismo motivo que las pestañas de Usuarios: leer la URL
  volvería la página dinámica y dejaría de compilar `○ Static`. El precio es el
  mismo: un día concreto no se puede compartir por enlace.
- **Los números de la tira siguen al filtro.** Si el filtro dijera 7 y el día
  abierto enseñara 2, el que mentiría sería el número. Las canceladas no se
  cuentan: no van a ocurrir.

**Lo que no se puede escribir:**

- **La hora de fin NO es un campo: se calcula** (`finDe()`). Editable, inicio,
  duración y fin podrían contradecirse entre sí.
- **El estado tampoco se guarda, se deriva** (`estadoDeClase()`) — misma
  doctrina que `estado_de_membresia()` en la base de datos. **El orden de las
  comprobaciones ES la definición**: `Cancelada` gana incluso a una fecha pasada
  (para quien la tenía reservada, lo que cuenta es que se anuló) y `Finalizada`
  gana a `Llena` (una clase de ayer no admite reservas porque terminó, no porque
  esté completa). La excepción es `cancelada`, que **sí se guarda**: que algo se
  anulara es un hecho, y hay gente a la que avisar.
- **«Finalizada» se decide por FECHA, no por hora.** No hay reloj del que
  fiarse: `getHoy()` es una constante congelada y el panel se prerenderiza, así
  que comparar contra la hora real haría que servidor y navegador pintaran
  estados distintos. Con backend, el reloj del servidor lo afina a la hora.
- **`reservas` no está en `BorradorClase`**: nadie teclea cuánta gente se ha
  apuntado. Hoy es un hash del id; mañana, un `COUNT`.

**Lo que impide horarios imposibles:**

- **Una instructora no puede estar en dos sitios a la vez.** Es la validación
  que da sentido al módulo: al elegir fecha, hora, duración e instructora se
  busca solapamiento y, si lo hay, se dice **con qué clase choca** y no se deja
  guardar. `seSolapan()` compara **estricto en los dos extremos**: de 07:00 a
  07:50 y de 07:50 a 08:40 **no** se pisan — con `<=` nadie podría encadenar dos
  clases seguidas, que es lo que se hace todo el día.
- **Ese choque se calcula EN VIVO, no al enviar**, rompiendo a propósito el
  «premia pronto, castiga tarde» del alta de cliente: los cuatro campos que lo
  producen son desplegables, así que no hay nada a medio escribir que castigar.
  En cuanto los cuatro tienen valor, o chocan o no; esconderlo hasta pulsar
  «Crear» solo retrasa la mala noticia.
- **Dos clases a la vez con instructoras distintas = aviso ámbar que NO
  bloquea** (hacen falta dos salas, pero es legítimo). Tercera categoría del
  proyecto, la misma que «el teléfono de emergencia es el mismo del cliente».
  Se calla si hay choque: manda el que impide guardar.
- **El aforo no puede bajar por debajo de las reservas ya hechas.** Esas
  personas tienen su sitio confirmado y el sistema no puede dejarlas fuera sin
  que nadie decida a quién.
- **Hora y duración son `<select>`, no campos numéricos**, y eso **borra una
  validación entera**: una duración de 0 o de 500 minutos no se puede elegir.
  Misma doctrina que el selector de periodo del dashboard.
- **En el desplegable solo hay instructoras EN ACTIVO** (`getInstructoras()`), y
  la ayuda lo dice: si no, faltar en la lista parece un fallo. Las clases
  pasadas de quien ya no está se siguen viendo — pasaron de verdad.

**Otras decisiones:**

- **Cancelar y eliminar NO son la misma acción**, y lo que las separa es si
  hay alguien apuntado. Con reservas se **cancela**: el registro se queda
  marcado «Cancelada» porque hay personas a las que avisar (y el diálogo dice
  que hay que llamarlas una a una, porque el sistema no manda nada). Vacía es un
  error de horario y se **elimina**. Es la misma distinción por la que la base de
  datos no deja borrar un pago.
- El botón de cancelar el diálogo dice **«Volver»** y no «Cancelar»: en una
  pantalla donde «cancelar» es el nombre de la acción destructiva, dos
  «Cancelar» seguidos son una trampa.
- **La fila NO es un enlace**, al revés que la de Usuarios: no hay ficha de
  clase a la que ir y sí hay dos botones dentro. Un `<a>` con botones anidados
  es marcado inválido y una trampa para el teclado. Un solo DOM para móvil y
  escritorio, como `FilaCliente`.
- **En una clase finalizada o cancelada los botones desaparecen**, no se
  deshabilitan: aquí no hay ningún porqué que leer, a diferencia del alta de
  cliente. Reprogramar el pasado no significa nada.
- **El foco al fallar el envío va al primer campo inválido, NO a un resumen de
  errores** — al revés que el alta. No es incoherencia: el alta son catorce
  campos en cinco secciones, donde ir de uno en uno es tortura por goteo; esto
  son seis campos dentro de un diálogo que cabe en pantalla.
- **La barra de ocupación va `aria-hidden`**: la cifra exacta («6 / 8 reservas»)
  está justo encima. Codificar la ocupación solo con longitud dejaría fuera a
  quien no la ve — misma regla que `Variacion` y `EstadoBadge`.
- **Solo se pintan DOS de los cuatro estados: «Cancelada» y «Finalizada»**
  (decisión del usuario). «Programada» es lo normal y una pastilla que sale en
  todas las filas no distingue ninguna; «Llena» ya lo dice el cupo de al lado
  con todas las letras («8 / 8 reservas · Sin cupos libres»), así que la pastilla
  decía dos veces lo mismo y gastaba una columna entera en ello. El estado
  completo sigue existiendo en los datos: es lo que decide si la fila tiene
  botones. `EstadoClaseBadge` conserva el mapa de los cuatro —`Record` obliga— y
  `Finalizada` va en neutro, como `Inactiva` en clientes.
- **La tira de la semana va en VERDE de marca con las motas doradas**
  (`HeroFX`, `goteo={false}`), y la lista de clases se queda en blanco
  (decisión del usuario: «utiliza más el verde»). El bloque por el que se navega
  se separa así del bloque donde está el dato; con toda la tarjeta blanca, el
  selector y las filas pesaban igual. El recorte lo hace el `overflow-hidden`
  que ya trae `Card` con `densidad="plana"`.
  - El **día seleccionado va en `bg-arena text-verde`** (dic 2026; antes
    dorado), el mismo par que la sección activa de la lateral.
    Lo que cambia es el reposo, de blanco a `verde-700/60` con texto beige.
  - El recuento pasa a **`dorado-light`**: sobre verde, el `dorado-dark` se
    apaga hasta confundirse con el fondo. Mismo par que las tarjetas oscuras.
  - El `<input type="date">` se queda **blanco** a propósito: es un control con
    calendario nativo, y en oscuro el icono del navegador deja de verse.
  - **El rótulo «Ir al día» es `sr-only`, no se borró** (decisión del
    usuario: quitarlo de la vista). Visualmente competía con las flechas de
    semana y un calendario ya se reconoce solo; pero un campo sin nombre
    accesible se anuncia como «editar texto» y nadie sabe para qué sirve.

**Datos (`CLASES` en `mock.ts`) — 203 clases:**

- **No están escritas clase a clase: se generan de una plantilla semanal**, que
  es como funciona un estudio de verdad y como acabará funcionando la tabla real.
  Ventana de dos semanas atrás (para que «Finalizada» tenga algo que enseñar) y
  tres por delante. Domingo cerrado.
- **Nada usa `Math.random()`.** El panel se prerenderiza: con azar, cada build
  daría un horario distinto y el HTML del servidor no coincidiría con el del
  cliente. Lo que parece variedad (las reservas, las 4 clases anuladas) sale de
  un hash FNV-1a del id.
- **Las instructoras se reparten por índice de ranura**, y eso es lo que
  impide generar un horario imposible: dos ranuras consecutivas nunca reciben la
  misma persona, y las únicas clases simultáneas de la plantilla —las dos de las
  18:00— están justamente en posiciones consecutivas. Sin eso, los datos de
  ejemplo contradirían la validación del propio formulario. **Verificado**: 0
  solapamientos, 0 ids repetidos, 0 reservas por encima del aforo.
- **`IDS_INSTRUCTORAS` se DERIVA de `EQUIPO`**, no es una lista aparte:
  escrita a mano, dar de baja a alguien en Usuarios la dejaría dando clases
  aquí. Misma regla que `MEMBRESIAS_POR_VENCER` sobre `CLIENTES`.
- **Las horas se guardan y se pintan en 24 h** (`"07:00"`). Se descartó el
  `7:00 a. m.` de `es-CO`: en una agenda que se lee en vertical, `a. m.`/`p. m.`
  ensancha la columna un 60 % para desambiguar algo que en 24 h no es ambiguo, y
  `"18:00"` se ordena alfabéticamente igual que cronológicamente.
- **`TipoClase` (Reformer · Mat · Privada) es PROVISIONAL: lo tiene que
  confirmar el estudio.** Cerrada y no texto libre por lo mismo que la EPS del
  alta: a mano, la base acumularía «Reformer», «reformer» y «Reformer grupal»
  como tres modalidades y no se podría contar por modalidad nunca.
- **`lib/admin/horario.ts`** — funciones puras de días y horas (`aMinutos`,
  `finDe`, `seSolapan`, `sumarDias`, `lunesDe`, `diaRelativo`…). `sumarDias`
  **se mudó aquí desde `mock.ts`**: ese archivo es el único que se tira el día
  que haya base de datos, y un ayudante de fechas que usan media docena de
  pantallas no puede irse con él. Todo opera en UTC, como `format.ts`: con los
  getters locales, `"2026-07-25"` caería en el 24 en Colombia y la semana entera
  saldría corrida.

**Tampoco guarda nada**, y las tres acciones lo dicen con un aviso `warning`.

#### Finanzas (`/admin/finanzas`) — rediseñada oct 2026, desde Supabase

**Estructura tomada de JainSportBox** (`../JainSportBox/frontend/src/views/FinanzasView.vue`,
otro proyecto del usuario, decisión suya): periodo arriba → cifras → de dónde
entra y a dónde se va → libro. **Solo la estructura**: su rojo, gris y letra
muy gruesa son de un box de crossfit; aquí manda la marca.

- **Solo Administración.** RLS solo le da `gastos` y `presupuestos` a ese
  rol. Recepción vería los cobros sin los gastos y una utilidad inflada, sin
  que nada lo avisara; la página le dice que no en vez de mentirle.
- **Un periodo manda en TODA la pantalla** (`SelectorPeriodo`): Este mes ·
  Mes anterior · Por mes (rejilla de 12 meses) · Rango. Es un par
  `[desde, hasta]` en `PanelFinanzas` y los atajos solo lo escriben
  (`lib/admin/periodo.ts`); qué chip va encendido se deduce del par. Meses
  futuros deshabilitados y calendarios con `min`/`max` cruzados: lo imposible
  no se elige. Al teclear una fecha el navegador se salta `min`/`max`, así que
  además se ignora lo que no cuadre.
- **La comparación es con el MISMO TRAMO del mes anterior**
  (`periodoAnterior`): el 1 de octubre, «este mes» es un día y se compara con
  el 1 de septiembre, no con septiembre entero (daría siempre «▼ −97 %»). Un
  mes entero se compara con el anterior entero. La etiqueta lo dice: «frente a
  1 sep 2026», no «septiembre».
  **Con «Rango» NO se compara** (2 dic 2026, decisión del usuario): con
  fechas libres salía «frente a 30 sep – 31 oct» y no se entendía. Utilidad,
  Ingresos y Gastos enseñan solo la cifra y, debajo, el rango elegido.
  `esRangoLibre()` (`periodo.ts`) decide, la misma que enciende el chip.
- **Utilidad es la cifra principal** (tarjeta verde con motas); Ingresos y
  Gastos al lado. El margen se compara en **puntos**, no en % relativo.
- **«De dónde entra»**: cobros por plan con barra de %, a ancho completo.
- **«A dónde se va» (gastos frente a presupuesto) se QUITÓ** en oct 2026
  por decisión del usuario, junto con `DesgloseGastos`, `getPresupuestos()` y
  el tipo `Presupuesto`. La tabla `presupuestos` sigue en la base, sin
  pantalla que la lea. No volver a ponerlo.
- **«Historial de movimientos» es COPIA del de JainSportBox** (oct 2026,
  decisión del usuario; `LibroMovimientos`): tabla de verdad con Fecha · Tipo
  (Ingreso/Egreso) · Concepto (con el cliente debajo, que enlaza a su ficha) ·
  Categoría · Método · Monto, y paginación numerada de 15 en 15. Los mismos
  filtros que Jain: buscador, **tipo** (Todos/Ingresos/Egresos),
  **categoría** (Membresía + las de gasto), **plan** (solo cuando puede haber
  cobros: en Egresos desaparece y se ignora) y **método** (los cuatro de
  Reforme), más «Limpiar». Con filtros, la línea «N movimientos coinciden ·
  suman $X» da el NETO de lo filtrado. Dos vacíos distintos: «sin
  movimientos en este período» y «ningún movimiento coincide con el filtro».
  - Lo que no copia por datos: Reforme no tiene ventas de tienda ni botón de
    borrar (los cobros no se borran por diseño). «Comprobante» abre la
    factura de los gastos que la tienen.
  - El contenedor lleva `min-w-0`: sin él, la tabla ensanchaba la rejilla
    hasta 800px en móvil. En móvil la tabla se desplaza dentro de su caja,
    como en Jain; la página no.
  - Categorías y métodos salen de `catalogos.ts` (`CATEGORIAS_GASTO`,
    `METODOS_PAGO`), que antes estaban escritos a mano en tres sitios.
- **Exportar** baja lo que el libro tiene filtrado, con el importe **con
  signo** (gastos en negativo) para que `=SUMA()` dé el neto.
- **Todo se calcula en el cliente** sobre los movimientos ya cargados:
  cambiar de periodo es instantáneo. Cuando sean miles, `getMovimientos()`
  recibirá el rango y esto pasa al servidor.
- **«Hoy» es la fecha real de Bogotá** (`hoyEnBogota()` en `horario.ts`),
  no la `getHoy()` congelada del mock. Ni `toISOString()` (UTC) ni getters
  locales: en Vercel el servidor corre en UTC.
- **La base de datos estaba en UTC** y se pasó a `America/Bogota`
  (migración `20261001130000`): `current_date` daba mañana desde las 19:00 de
  Colombia. Se vio aquí, con gastos de la semilla fechados en el «futuro».
- **Registrar gasto GUARDA** (paso 7, oct 2026): server action
  `registrarGasto`, solo Administración. El **comprobante** (foto o PDF,
  ≤ 3,5 MB) se sube al bucket privado `comprobantes` y se guarda su RUTA, no
  una URL (las firmadas caducan). Si el `insert` falla, el archivo se borra.
  - `serverActions.bodySizeLimit: "4mb"` en `next.config.ts`: por defecto
    Next corta en 1 MB y una foto de móvil pasa de eso. No más de 4: Vercel
    rechaza peticiones de más de 4,5 MB. El tamaño se avisa al ELEGIR el
    archivo, no al enviar.
  - **«Ver comprobante»** en el libro firma un enlace de 60 s al pulsar. La
    pestaña se abre ANTES del `await`: abierta después, el navegador la trata
    como ventana emergente y la bloquea.
  - Guarda `registrado_por` (quién lo registró).
- **Corregir movimientos** (2 dic 2026, pedido del usuario): a veces un
  plan se vende POR FUERA con un descuento que la web no tiene, y Finanzas
  decía que entró más de lo real. En el libro, cada fila tiene **«Corregir»**
  (cobros) o **«Editar»** (gastos) → `EditarMovimiento.tsx`.
  - Cobro: importe, método, fecha y **motivo obligatorio**. Se probaron
    atajos −5/10/15/20 % y se quitaron (decisión del usuario). Lo hace la función de base
    **`corregir_cobro`** (migración `20261202120000`, solo Administración,
    `security definer` con `coalesce(es_admin(), false)`). **Sigue sin
    haber política de UPDATE sobre `pagos`**: esa función es la única puerta.
  - Guarda `importe_original` (el de la PRIMERA vez), `corregido_por/_en/
    _motivo`. En el libro: el importe de antes tachado y «✎ motivo · quién».
  - **La membresía se mueve lo mismo que el cobro** (`importe + diferencia`):
    si solo bajara el pago, el cliente saldría «Debe $X» por el descuento.
    Una membresía con deuda vieja conserva la misma deuda.
  - **Un cobro corregido puede quedar en $0** (plan regalado; migración
    `20261202130000`): `pagos` admite 0 SOLO con `corregido_en`, y
    `membresias.importe` pasó a `>= 0`. Un cobro nuevo de $0 sigue sin
    entrar. Un gasto no baja de 1.
  - Gasto: categoría, concepto, importe, fecha y método (RLS ya daba el
    UPDATE a Administración); el comprobante no se cambia.
  - 14 tests de base (200).
- **Ingresos sueltos** (2 dic 2026, pedido del usuario): alguien que viene
  a UNA clase y no tiene sentido darlo de alta. **«+ Registrar ingreso»**
  junto a «Registrar gasto» (`RegistrarIngreso.tsx`): qué se cobró (Clase
  suelta · Otro), detalle opcional («Laura · Reformer 7:00»), importe, fecha
  y método. Migración `20261202140000_ingresos_sueltos`.
  - **Tabla propia `ingresos`, NO `pagos`**: un pago es siempre de un
    cliente y de él cuelgan deuda, campaña y estadísticas por cliente.
    RLS solo Administración (como `gastos`); fecha no futura
    (`pago_no_futuro`), importe > 0.
  - Cuentan en Ingresos y Utilidad (y en «Ingresos del mes» del dashboard), en «De dónde entra» (agrupados por
    categoría), en el libro (tipo Ingreso, con «Editar») y en el Excel. NO
    cuentan en Estadísticas ni en clientes: no hay cliente.
  - Movimiento `tipo: "ingreso"`; acciones `registrarIngreso` /
    `editarIngreso`. 7 tests de base (207).
- **Por cobrar** (2 dic 2026, pedido del usuario): gente que va a pagar y
  todavía no ha pagado. **Apuntes sueltos, sin cliente** (decisión del
  usuario, frente a volver a fiar planes: los planes se siguen cobrando
  enteros). Tarjeta `PorCobrar.tsx` bajo las cifras: total, «▲ N
  atrasadas», y por fila quién, qué (Clase suelta · Otro + detalle),
  importe, «Anotado el…» y «Pagará el…» (opcional; pasado el día, en ámbar).
  Acciones «Cobrado» · «Editar» · «Quitar» (segunda pulsación).
  Migración `20261202150000_por_cobrar`.
  - **No suma en Ingresos ni en Utilidad** y no obedece al periodo: no es
    dinero que haya entrado, y se debe hoy.
  - **«Cobrado»** = `cobrar_cuenta(cuenta, método, fecha)`: en UNA
    transacción crea el ingreso suelto («Laura Pérez · Reformer martes») y
    marca la cuenta (`cobrado_en`, `ingreso_id`; `check` de que van juntos).
    Bloquea la fila: no se cobra dos veces. Si pagó otro importe, se edita
    antes.
  - Una cuenta cobrada no se borra (RLS de delete solo con `cobrado_en`
    nulo). Solo Administración. 10 tests de base (217).
- **Sin gráfica de ingresos frente a gastos por mes** (decisión del
  usuario, oct 2026: «gráficas feas sin sentido»). Estuvo un momento aquí al
  salir del Dashboard y se quitó.

#### Estadísticas (`/admin/estadisticas`) — oct 2026

**Copia de la pantalla de Estadísticas de `admingymdemo`**
(`../admingymdemo/Demo-AdminGym/frontend/src/views/EstadisticasView.vue` +
`demo/handlers/estadisticas.js`), con los colores de Reforme. Decisión del
usuario. Sección del menú después de Finanzas, con icono de tendencia (las
barras ya son de Finanzas). **Solo Administración**: muestra cuánto deja cada
cliente.

- Cálculos puros en `lib/admin/estadisticas.ts` (con tests), datos de
  `getDatosEstadisticas()` + `getClases()`.
- **A diferencia de la demo, NO se deduce nada de los pagos.** La demo no
  guarda el historial de membresías y reconstruye a cada cliente desde sus
  pagos; Reforme sí lo guarda (`membresias`), así que los **tramos** salen
  exactos. Misma regla que la demo: renovar hasta **30 días** tarde
  (`MARGEN`) es el mismo tramo; más allá, se fue y volver es un **regreso**.
- **1. Altas y bajas por mes**: barras apiladas (nuevos y regresos en verde,
  bajas en rojo), periodo 3 meses · 6 meses · 1 año · 2 años (la serie trae 24
  y se recorta en el navegador), tres cifras y «Ver detalle por mes» con la
  fila de promedio. La serie **arranca en la primera membresía**: rellenar
  con ceros antes dibujaría un crecimiento que nunca ocurrió. El último
  vencimiento de hace < 30 días es **«por confirmar»**, no baja (`*`), y no
  entra en el promedio de bajas, igual que el mes en curso.
- **2. Permanencia y planes**: mediana de meses que se queda un cliente y lo
  que deja de media (sus pagos). Por plan: vendidos (cada membresía es una
  venta), activos hoy y % que renueva (solo vencimientos de los últimos 12
  meses con el margen ya cumplido).
- **3. Quiénes son**: dona de **edad** de los activos. **Sin género**: Reforme
  no lo pregunta en el alta ni en el registro (la demo sí). Los clientes de
  ejemplo no tienen fecha de nacimiento y salen «Sin dato».
- **4. Clases** (propio de Reforme, la demo no tiene agenda), últimas 4 semanas
  sin canceladas, contando **reservas, no asistencias**:
  - **Mapa de horarios** día × hora con la ocupación media escrita en cada
    celda (el color acompaña). Texto claro desde el 45 %: con menos no se
    leía sobre el verde medio.
  - Ocupación **por instructora** y **por modalidad**.
  - **Uso del plan**: reservas por semana de cada cliente activo frente a lo
    que incluye su plan (`clases_incluidas` ÷ semanas de vigencia).
  - **«Con plan y sin reservar»** (dormidos): plan vigente, sin reservas en
    los últimos 14 días ni en los próximos 14. La señal más temprana de que
    alguien no va a renovar.
- Verificada con los datos de producción (solo lectura), en escritorio y móvil:
  sin errores ni desplazamiento lateral.

#### Clases por plan (oct 2026, paso 1 de la lista del estudio)

Migración `20261006120000_clases_por_plan`. Reglas del estudio (6 oct 2026):
**se descuenta al reservar**, **cancelar con 2 h o más la devuelve** (faltar
no), y **lo que no se usa en los 30 días se pierde**.

- El plan tiene **`modalidad`** (Mat · Reformer · Fusión) y **`clases_reformer`
  / `clases_mat`**. `clases_incluidas` pasó a columna **generada** (la suma) y
  desapareció «ilimitadas». Un `check` (not valid, por los planes viejos)
  exige que cada modalidad tenga solo sus bolsas.
- La **membresía copia las bolsas** al venderse, como el precio
  (`registrar_membresia`, y un trigger para quien inserte sin decirlas).
- Cada **reserva lleva `membresia_id`**: la membresía de la que descuenta. La
  elige el trigger `reservas_descuentan_clase` (la que cubre la fecha de la
  clase, con saldo en esa modalidad y que **vence antes**), bloqueándola para
  que dos reservas a la vez no gasten la misma última clase. Se llama así para
  correr ANTES que `reservas_respetan_aforo` (orden alfabético).
- **Sin saldo no reserva nadie, tampoco recepción** (si no, el saldo dejaría
  de cuadrar). Solo las cargas del sistema sin sesión (semilla, migraciones)
  pueden insertar sin ligar.
- Cancelar = borrar la reserva → el saldo vuelve solo. Una clase **cancelada
  por el estudio** no cuenta (`clases_usadas` la excluye).
- **Privadas: no descuentan** y no se reservan desde la web («En recepción»).
- **`saldo_clases(cliente)`**: una sola fuente para el panel y para el
  cliente. Función y no vista: el cliente no puede leer `clases`, y una vista
  con permisos del dueño saltaría RLS. La puede pedir el personal o el propio
  cliente (sobre sí mismo).
- `agenda_cliente` devuelve **`disponibles`** por clase: el botón dice «Sin
  clases de Mat» antes de pulsar. `/mi-cuenta` enseña «3 de 4 · Mat» en la
  tarjeta del plan; la ficha, «Clases que le quedan».
- Planes se **agrupa por modalidad**; el formulario pide modalidad y solo las
  clases de esa modalidad; «Asignar plan» agrupa con `<optgroup>`.
- **Tarjetas de plan reorganizadas** (decisión del usuario: «están mal
  organizadas»): rejilla de **3 columnas** (cada modalidad son 3 planes; con 4
  quedaba un hueco en cada fila), tarjetas `w-full` (antes medían su
  contenido y la destacada salía más ancha), encabezado de grupo con nº de
  planes y «desde $X», una sola línea de clases + **precio por clase**, y «El
  más contratado» como pastilla de una línea. Se vaciaron en la base la
  descripción «Plan Mat» y la característica «Clases de Mat»: repetían lo que
  ya dice la tarjeta.
- Las reservas que ya existían se ligaron por fecha hasta agotar el saldo:
  en local, 159 de 750 (los datos de ejemplo reservaban mucho más de lo que
  permiten sus planes). Las demás quedan sin ligar y no descuentan.
- 13 tests nuevos en `reglas_test.sql` (33 en total).

#### Asistencia (oct 2026, paso 2 de la lista del estudio)

Migración `20261007120000_asistencia`. Hasta aquí se sabía quién RESERVÓ, no
quién VINO.

- Cada reserva tiene **`asistencia`** (`Asistió` · `No vino` · NULL = sin
  marcar), con **quién la marcó y cuándo** (`asistencia_marcada_por/_en`): es
  lo que se mira si un cliente dice «yo sí vine».
- **Marcar NO toca el saldo.** La clase se descontó al reservar (paso 1) y
  faltar no la devuelve: es la regla del estudio.
- Se marca con **`marcar_asistencia(reserva, valor)`** (security definer),
  que decide todo: **mostrador o la instructora DE ESA CLASE** (las demás no
  estaban), solo con la clase **empezada** (desde la hora de inicio, no la de
  fin: se pasa lista durante la clase) y **no cancelada**. `null` desmarca.
- «Asistió» mueve **`clientes.ultima_asistencia`** (solo hacia delante): la
  regla de «Inactiva» funciona ya con asistencias de verdad.
- **Fallo de seguridad cazado por un test, y arreglado en la misma
  migración**: `es_mostrador()` y `mi_cliente_id()` devuelven **NULL** (no
  false) a quien no es del equipo o no es cliente, y `if not (NULL)` NO entra
  en el `if`. Así, un cliente podía marcar su propia asistencia, y una cuenta
  sin ficha ni perfil (registrada por la API) leía el **saldo de cualquier
  cliente** (`saldo_clases`, en producción desde el paso 1). Ahora las dos
  comprobaciones van con **`coalesce(..., false)`**. **Toda comprobación de
  permiso en plpgsql con estas funciones necesita el `coalesce`.**
- **En la agenda**: el botón de la fila dice «Asistencia» a quien puede
  marcar, y debajo «▲ 3 sin marcar» (ámbar) o «✓ 5 de 6 vinieron». Dentro,
  recuento arriba y dos botones por persona («Asistió» / «No vino», con
  `aria-pressed`; pulsar el puesto lo quita) y **«Vinieron los N que
  faltan»**, porque lo normal es que vengan todos. Empezada la clase ya no se
  ofrece «Quitar». En móvil el nombre va en su línea y los botones debajo.
- Las reglas de pantalla viven en `lib/admin/asistencia.ts`
  (`puedeMarcarAsistencia`, `resumenAsistencia`): la fila y el diálogo no
  pueden contradecirse. `mi_equipo_id()` le dice a la página quién es la
  instructora que mira.
- **Ficha del cliente → «Clases»**: sus últimas 30 reservas con su estado
  (Próxima · Asistió · No vino · Sin marcar · Clase cancelada) y «Vino a X de
  Y clases marcadas». «Sin marcar» va en **neutro**, no ámbar: ahí no se
  puede resolver, y todo lo anterior a oct 2026 está sin marcar.
- El aviso de «sin plan vigente» al apuntar a alguien ya no dice «se puede
  apuntar»: desde el paso 1 la base no deja (salvo privadas).
- 7 tests nuevos en `reglas_test.sql` (40 en total).
- **Vino sin reservar** (2 dic 2026, pedido del usuario: «a veces la gente
  va pero no reserva en la web y hay que descontársela»). En el diálogo de
  una clase YA EMPEZADA (también finalizada), el mostrador tiene el buscador
  **«¿Vino alguien sin reservar?» → «Descontar clase»**: cada resultado dice
  antes cuántas le quedan («Sin clases de Mat» / «Sin plan ese día» apagan
  el botón). Migración `20261202160000_vino_sin_reservar`.
  - Lo hace **`vino_sin_reservar(clase, cliente)`** (`security definer`,
    `coalesce(es_mostrador(), false)`, EXECUTE revocado a `anon`) en una
    transacción: crea la reserva y llama a `marcar_asistencia(…, 'Asistió')`.
    **El descuento es el trigger de siempre** (`reservas_descuentan_clase`):
    no hay una segunda cuenta de saldo. Sin saldo, no entra.
  - **Se salta el AFORO** (la persona ya estuvo en la clase: si 8 de 8
    reservaron y una no vino, quien ocupó su sitio también se descuenta).
    `reserva_con_cupo()` lo permite solo con la marca de transacción
    `reforme.sin_reserva`, que pone esta función.
  - Una clase que no ha empezado va por «Apuntar» normal; empezada, el
    «Apuntar» desaparece y queda solo este buscador.
  - En Actividad: «Reservó · Vino sin reservar · Ana».
  - 9 tests de base (226) y 1 de Vitest (147).

#### Salas (oct 2026)

Migración `20261008120000_salas`. El estudio tiene **dos salas, una de
Reformer y una de Mat, y en cada una caben como mucho 8 personas** (decisión
del estudio).

- Tabla **`salas`** (`id`, `nombre`, `capacidad`) y no una constante: el
  módulo de Configuración dejará cambiar el aforo sin tocar código. Lectura
  para el personal; editar, solo Administración (aún sin pantalla).
- Cada clase tiene **`sala`**. Reformer y Mat van **siempre** en la suya (el
  trigger `clases_sala_y_aforo` lo fuerza, no se pregunta); la **privada** en
  la que se elija, Reformer por defecto.
- **Dos clases no pueden ocupar la misma sala a la vez**, y lo impide la
  base (`clases_sala_sin_solapes`, exclusión `[)` como la de instructora; las
  canceladas no cuentan). Reformer y Mat a la misma hora sí: son salas
  distintas. **El aviso ámbar «se puede, pero hacen falta dos salas» del
  formulario desapareció**: en la misma sala ahora es un bloqueo, y en salas
  distintas no hay nada que avisar.
- **Los cupos no pasan de la capacidad de la sala** (mismo trigger, solo al
  crear o al cambiar cupos, sala o tipo: una clase antigua con más gente se
  puede seguir cancelando). `CUPOS_SUGERIDOS` de Mat bajó de 12 a 8.
- **Formulario**: la sala ocupada se dice EN VIVO bajo «Hora de inicio» («La
  sala de Mat está ocupada: Mat con Ana de 09:00 a 09:55»), que es donde se
  arregla; «Sala» solo aparece en una privada; la ayuda de cupos dice el
  máximo. Si la base lo rechaza igualmente (otra persona programó a la vez),
  el error vuelve a la hora. En la agenda, la privada dice su sala.
- Datos: las 57 clases de Mat de ejemplo con 12 cupos bajaron a 8, salvo las
  que ya tenían más gente (8 pasadas y, en producción, **una futura: 9 oct
  18:00 con 9 personas**, que se queda en 9 hasta que se toque). Copia previa
  en `../respaldo-reforme-ngjy-2026-10-08-salas/`. La semilla siembra Mat con 8.
- 5 tests nuevos en `reglas_test.sql` (45). El test anula las clases de
  hoy y mañana dentro de su transacción: en local la semilla podía ocupar la
  sala de la clase de prueba «dentro de una hora».

#### Horario semanal (`/admin/clases/horario`) — oct 2026, paso 4

> **Esta PANTALLA ya no existe** (migración `20261015120000`, ver
> «Clases semanales desde la agenda»): la ruta redirige a la agenda. La
> tabla `horario_semanal` y el relleno automático siguen debajo.
>
> **Desde la migración `20261010120000_agenda_automatica` ya no hay
> «Generar clases»**: la agenda sigue al horario sola (ver «Clases más
> intuitivas» justo debajo). Lo que se cuenta aquí de `generar_clases` y del
> diálogo es historia; la tabla, la pantalla de franjas y «Copiar este día a…»
> siguen igual.

Migración `20261009120000_horario_semanal`. El horario del estudio (imágenes
del 8 oct 2026): **lunes a viernes 07, 08, 09, 10 · pausa · 15, 16, 17, 18 y
19 h; sábado de 08 a 15 h; clases de 50 min; domingo cerrado.**

- Tabla **`horario_semanal`**: cada fila es una **franja** (día ISO, hora,
  sala). Se cargan las 106 (9 × 2 salas × 5 días + 8 × 2 el sábado)
  **apagadas y sin instructora**: qué se da en cada hora y quién lo da lo
  decide el estudio (decisión del usuario). La modalidad la da la sala; las
  privadas no van en el horario, se programan sueltas.
- **Pantalla** (botón «Horario semanal» en la agenda): pestañas por día con
  cuántas clases tiene cada uno, y por cada hora las dos salas con
  «+ Añadir» / «Se da» y la instructora. Cada cambio se guarda al momento.
  Una instructora que ya da en la otra sala a esa hora sale
  **deshabilitada** («· en la otra sala»): si no, «Generar» se saltaría la
  segunda clase sin decir por qué. «Copiar este día a…» (L–V marcados de
  entrada) copia hora por hora; las horas que el otro día no tiene (el
  sábado) se quedan como están. Las instructoras lo ven sin botones.
- **«Generar clases»** (desde · 1, 2, 4, 8 o 12 semanas) llama a
  `generar_clases(desde, hasta)`: solo franjas encendidas **con
  instructora**, nada en el pasado (ni horas de hoy que ya empezaron), como
  mucho 3 meses. `on conflict do nothing` sobre las restricciones de
  **exclusión** (sala e instructora): lo que ya está en la agenda no se
  repite, así que **se puede generar otra vez sin miedo**. Antes de pulsar
  anuncia cuántas saldrán; después dice creadas · ya estaban · sin
  instructora. Los cupos salen de la capacidad de la sala.
- `copiar_dia_horario(desde, días)`. Las dos funciones, `security invoker`
  con `coalesce(es_mostrador(), false)` y EXECUTE revocado a `anon`.
- La semilla vacía `equipo` con `truncate … cascade`, que **también vacía
  el horario**: por eso vuelve a sembrar las franjas al final (y en local
  enciende unas cuantas con instructora para probar).
- **Producción (8 oct 2026)**: se **borró toda la agenda de ejemplo** (207
  clases y 749 reservas; decisión del usuario). Copia en
  `../respaldo-reforme-ngjy-2026-10-08-agenda/`. La agenda queda vacía hasta
  que el estudio encienda franjas, asigne instructoras y genere.
- 5 tests nuevos en `reglas_test.sql` (50).

#### Clases más intuitivas (oct 2026)

Feedback del usuario: «lo de las clases aún no es muy intuitivo». Tres
cambios, en la migración `20261010120000_agenda_automatica` y en la agenda:

**1. La agenda sigue al horario sola** (sin «Generar»).
- Tabla **`ajustes`** (una fila; aquí irán los de Configuración):
  `semanas_por_delante` (4) y `agenda_generada_hasta`.
- **`extender_agenda_interna()`** crea las clases del horario SOLO de los días
  nuevos (de `agenda_generada_hasta + 1` a hoy + 4 semanas) y mueve la marca.
  Por eso **una clase borrada a mano no vuelve**. La llaman un **cron
  diario** (`pg_cron`, 08:00 UTC = 03:00 Bogotá) y la página de la agenda al
  abrirse (`extender_agenda()`, solo equipo), por si el cron fallara.
- Cada clase generada guarda su **`franja_id`**, con un único `(franja_id,
  fecha)`: una cancelada sigue ocupando su franja ese día y no se duplica.
- **Trigger `horario_sincroniza_clases`**: al cambiar una franja, sus clases
  que no han empezado la siguen. Instructora nueva → se cambia, una a una (un
  choque ese día deja la anterior). Apagada o sin instructora → se borran las
  que nadie reservó; **las reservadas se quedan** y la pantalla avisa de
  cuántas («cancélalas allí y avisa»). Encendida → se crean hasta donde llega
  la agenda.
- Funciones internas (`crear_clases_de_horario`, `extender_agenda_interna`)
  con EXECUTE revocado a todos, `authenticated` incluido.
- **Pestañas Agenda · Horario semanal** (`PestanasClases`, enlaces con
  `aria-current`, no `role="tab"`: son rutas). El horario dejó de ser
  subsección con «← Clases».

**2. La agenda del día es una rejilla hora × sala** (`TarjetaClase`, sustituye
a `FilaClase`). Columnas Sala de Reformer | Sala de Mat, el mismo dibujo que el
horario. Un hueco libre de un día que no ha pasado es **«+ Programar aquí»**:
abre el formulario con la hora y la sala puestas (prop `propuesta`). Con el
filtro de instructora puesto no se ofrecen huecos (pueden no estarlo). El
botón principal de cada tarjeta es **«Reservas» / «Asistencia»**, ya no un
enlace diminuto. En móvil se apilan y los huecos vacíos no programables no
se pintan.

**3. Reservar por un cliente**, en los dos sentidos:
- En la clase, **«Apuntar a alguien» es un buscador** por nombre o cédula
  (`BuscadorApuntar`), no un desplegable con todos. Cada resultado dice **«Le
  quedan 2 de Mat»**, «Sin clases de Mat» o «Sin plan ese día» (botón
  apagado) ANTES de pulsar. Lo calcula la base: **`disponibles_para(fecha,
  tipo)`**, la misma cuenta que el trigger de descuento.
- En la ficha, **«Reservar clase»** (`ReservarClaseCliente`, solo mostrador):
  días de las próximas 2 semanas con cuántas puede reservar, y las clases de
  cada día con «Reservar» o el motivo («✓ Ya reservada», «Llena», «Sin clases
  de Reformer», «Sin plan ese día»). Parte de la persona: «resérvame el jueves
  a las 7». Las acciones de reservas revalidan también la ficha.

Verificado en el navegador (escritorio y móvil, sin desplazamiento lateral) y
con 6 tests nuevos de base que sustituyen a los de «Generar» (51).

**Seguimiento (7 oct 2026)**: el usuario seguía sin entender el horario («si
le doy "se da", ¿qué debe pasar?»). La agenda SÍ se rellenaba (verificado:
aparece sin recargar), pero la pantalla no decía nada. Ahora:
- Arriba, tres pasos: marca las clases fijas · elige quién la da · sale sola
  en la Agenda.
- «+ Añadir clase» / «Quitar» en vez de «+ Añadir» / «Se da» (un interruptor
  dorado no decía qué hacía al pulsarlo).
- Cada hora encendida dice **«✓ En la agenda: 4 clases, hasta el 31 oct»** o
  **«▲ Falta la instructora: todavía no sale en la agenda»** (el desplegable
  arranca en «Elige instructora…»). `getHorarioSemanal(hoy)` trae el recuento.
- Cada cambio confirma con un aviso lo que pasó en la agenda (`guardarFranja`
  devuelve cuántas quedan y hasta cuándo).

**Producción (7 oct 2026)**: al aplicar la migración ya había 5 franjas
encendidas (L–V 07:00, Reformer, con una instructora de ejemplo) y 59 clases
generadas con el «Generar» antiguo hasta el 29 dic, **sin `franja_id`**. Se
enlazaron a su franja a mano (mismo día, hora, sala y duración) para que los
cambios del horario les lleguen. Queda suelta una clase manual del 6 oct.

#### Clases semanales desde la agenda (oct 2026)

Feedback del usuario (9 oct 2026): «no es claro el tema de las clases para un
administrador». Había dos pantallas con dos ideas (el horario = plantilla, la
agenda = clases con fecha), una ventana de «4 semanas por delante» que nadie
veía y franjas encendidas sin instructora que no salían en ningún sitio. Se
pasó al modelo del **calendario del móvil** (decisión del usuario). Migración
`20261015120000_clases_semanales`.

- **Una sola pantalla, la agenda.** La pestaña «Horario semanal» y
  `PanelHorario`/`PestanasClases` se borraron; `/admin/clases/horario`
  redirige. Arriba, una frase: «Pulsa una hora libre para programar una
  clase: solo ese día o todas las semanas».
- **La rejilla del día enseña TODAS las horas del estudio** como huecos
  «+ Programar aquí» (`getHorasDelEstudio()`, sacadas de las filas de
  `horario_semanal`), no solo las que ya tienen clase: un día vacío ya dice
  dónde se puede programar. Hoy, las horas que ya pasaron no se ofrecen
  (prop `ahora`). Mirando el pasado o con filtro de instructora, sin huecos.
- **Crear: «¿Se repite? Solo este día / Todos los miércoles a las 06:00»**,
  por defecto lo segundo (lo normal es un horario fijo). Una privada no se
  repite. Lo hace `crear_clase_semanal` en UNA transacción: enciende (o crea)
  la franja con `desde` = ese día y sus `cupos`, y crea las clases hasta donde
  llega la agenda (o hasta ese día, si cae más lejos).
  - **La primera clase tiene que poder crearse**; si la sala o la
    instructora están ocupadas ese día, falla todo y no queda serie a medias.
    Las semanas siguientes que choquen se saltan, y el formulario lo avisa en
    ámbar ANTES de pulsar («una de las próximas semanas tiene la sala
    ocupada…»), con la agenda cargada.
  - **`desde`**: sin él, crear «todos los miércoles» mirando el de la semana
    que viene creaba también el de esta. `crear_clases_de_horario` lo respeta.
  - La instructora es obligatoria: el estado «franja encendida sin
    instructora» ya no se puede producir desde la app.
- **Editar una clase que se repite pregunta «¿Qué quieres cambiar? Solo esta
  clase / Todas las próximas»** (por defecto, solo esta). En «todas»
  (`editar_clase_semanal`) se cambian instructora, duración y cupos de las
  próximas y de la serie; **día, hora y modalidad no** (es otra serie: se
  quita y se crea). Lo que no entra en una clase concreta (choque de
  instructora, más reservas que cupos) la deja como estaba, se avisa antes y
  se cuenta después.
- **Quitar** (`QuitarClase`, sustituye al `ConfirmDialog`) pregunta lo mismo.
  «Todas las próximas» (`quitar_clase_semanal`) borra las que nadie reservó
  y **cancela** las que tienen gente (antes se quedaban vivas esperando que
  alguien las cancelara una a una). Las pasadas no se tocan.
- **Hoy, una hora que ya pasó no se programa** (14 nov 2026): el
  formulario lo dice en vivo bajo «Hora de inicio» y `guardarClase` lo
  vuelve a impedir. Antes solo se bloqueaban los días pasados, y se pudo
  crear a las 12:48 una clase de las 08:00 que nació «Finalizada» y no salía
  al cliente. Al editar solo cuenta si cambian día u hora.
- La tarjeta de una clase que se repite dice «↻ Se repite todos los
  miércoles» (`cadaSemana()` en `horario.ts`, con test: sábados, domingos).
- Configuración: «Agenda creada por delante» pasó a **«Se puede reservar con
  antelación de»**. El número es el mismo (`semanas_por_delante`).
- Las tres funciones son `security definer` con
  `coalesce(es_mostrador(), false)` y EXECUTE revocado a `anon`.
- 9 tests nuevos en `reglas_test.sql` (81). Arreglado por el camino: el test
  de «Agenda automática» usaba «mañana a las 07:00» y **fallaba los viernes
  y sábados** (el sábado abre a las 08:00 y el domingo no hay franjas); ahora
  crea la franja si falta.
- Probado en el navegador a 1280 y 390 px contra la base local: crear la
  serie (6 clases, una semana saltada por choque), cambiar todas, quitar
  todas; sin errores ni desplazamiento lateral.
- `next dev` reescribe `AGENTS.md` (bloque `nextjs-agent-rules`): ese
  cambio no es de este trabajo.

#### Dos instructoras por clase y sin bloqueo de horario (14 nov 2026)

Pedido del estudio (imagen «Horarios de clase», nov 2026): Reformer y Mat se
dan **a la misma hora** y **las dos instructoras están en las dos clases**.
Hasta aquí la base impedía que una instructora tuviera dos clases a la vez y
cada clase llevaba una sola. Migración `20261114120000_dos_instructoras`.

- **Se QUITÓ la restricción `clases_instructora_sin_solapes`** (decisión
  del usuario). Una instructora puede estar en Reformer y en Mat a las 7:00.
  La de **sala** (`clases_sala_sin_solapes`) sigue: dos clases en la misma
  sala a la vez no caben. El formulario dejó de calcular el «choque de
  instructora» y la base dejó de rechazarlo. **No volver a ponerlo.**
- **`clases.instructora2_id` y `horario_semanal.instructora2_id`**: segunda
  instructora, opcional, distinta de la primera (`check`
  `…_instructoras_distintas`, 23514). Las series la copian a sus clases
  (`crear_clases_de_horario`), cambiar la franja la propaga
  (`horario_sincroniza_clases`), «Copiar este día a…» la copia, y
  `crear_clase_semanal` / `editar_clase_semanal` ganan un 8.º / 6.º argumento
  `p_instructora2` con default (se borraron las firmas anteriores: con el
  default, la llamada corta sería ambigua).
- **La segunda instructora también pasa lista** (`marcar_asistencia` y
  `puedeMarcarAsistencia`).
- `agenda_cliente` y `mi_historial` siguen devolviendo UNA columna
  `instructora`: con dos, «Ana y Laura». En la app, `conInstructoras()`
  (`horario.ts`) lo dice igual en la agenda, el diálogo de reservas, el
  dashboard y la ficha. En Estadísticas, una clase con dos instructoras
  **cuenta para las dos** (`ocupacionPor` admite varias claves).
- **PostgREST**: `clases` tiene ahora DOS claves a `equipo`, así que todo
  embebido lleva el nombre de la clave (`equipo!clases_instructora_id_fkey`,
  `segunda:equipo!clases_instructora2_id_fkey`). Sin él: «more than one
  relationship».
- **Formulario**: «Quién la da» y «Segunda instructora (opcional)» a media
  columna cada una; la segunda excluye a la primera y se vacía si la primera
  pasa a ser ella. Los avisos de serie ya no mencionan a la instructora (solo
  la sala o más reservas que cupos).
- **Horario real** en `scripts/horario-2026-2027.sql` (ver §8): festivos de
  Colombia hasta jun 2027 como días cerrados y las franjas del cartel
  encendidas con las dos instructoras activas, 50 min, hasta el 30 jun 2027.
  La franja del sábado a las 12:00 (no está en el cartel) se queda apagada.
- 3 tests de base (153) y 2 de Vitest.

#### Agenda por sala y compacta en el móvil (17 oct 2026)

Feedback del usuario: en el móvil, ver tantos recuadros de horas era
fatigante, y más tener que pasar por la sala de Mat bajo cada hora de
Reformer. Con 9 horas y dos salas apiladas salían ~18 cajas, casi todas
huecos vacíos.

- **Filtro de sala** `Todas N · Reformer N · Mat N` en la cabecera del día,
  junto al de instructora. Las cifras son las clases vivas del día en cada
  sala y siguen al filtro de instructora; los números de la tira de la semana
  siguen a los dos filtros. Pastillas con el idioma de Usuarios: la elegida
  en dorado, borde siempre presente y `ring` al hover, sin dash.
- **La sala se RECUERDA por dispositivo** (`clases/useSalaRecordada.ts`,
  `localStorage`): es una comodidad de quien mira, no un dato del estudio.
  `useSyncExternalStore` con «Todas» en el servidor, para no romper la
  hidratación; `try/catch` y respaldo en memoria si el navegador no deja guardar.
- **«Todas» en el MÓVIL enseña solo las clases**, sin huecos, con el aviso
  «Elige una sala arriba para ver sus horas libres y programar». En
  escritorio, «Todas» sigue con las dos columnas y sus huecos. Todo con CSS
  (`hidden md:grid`, `md:contents`), un solo DOM, sin leer el ancho en JS.
- **Con una sala elegida, el hueco es una fila fina de 44 px** («Libre ·
  + Programar»), en todos los tamaños, y la rejilla pasa a una columna.
- En el móvil la hora va en una columna estrecha a la izquierda, no encima.
- **Tarjeta compacta en el móvil**: tipo; instructora · `6/8` · hasta;
  `Reservas` + «⋯» (Editar / Cancelar clase), con el mismo `Dropdown` que
  «Acciones» de la ficha. Se ocultan la barra de cupos, la línea «↻ Todos
  los…» y «N libres»; se quedan «Última de la serie», «N en lista de espera»
  y «▲ sin marcar». El «⋯» se abre **hacia arriba**: la `Card` plana lleva
  `overflow-hidden` y recortaba el menú de la última clase. En escritorio la
  tarjeta no cambia.
- Probado con una página temporal (ya borrada) a 390 y 1280 px: sin
  desplazamiento lateral ni errores, la sala recordada tras recargar.

#### Clases semanales con fecha de fin (oct 2026)

Feedback del usuario: «no me termina de convencer, siento que sigue algo
raro». Una serie sin fin se iba creando por detrás cada noche hasta donde
dijera `semanas_por_delante` (que alguien había subido a 8 en Configuración):
no se veía hasta cuándo estaba programada y aparecían clases solas. Decisión
del usuario: **serie con fecha de fin**. Migración `20261016120000_series_con_fin`.

- `horario_semanal.hasta`. **Al crear se crean TODAS las clases hasta esa
  fecha** y no aparece ninguna más sola. Máximo un año.
- El formulario pide **«Hasta»** (propuesto: el último día del mes que viene
  después del siguiente, p. ej. del 14 oct → 31 dic; se DERIVA del día
  elegido mientras no se toque) y lo dice antes de pulsar: «Se crean 12
  clases, del 14 oct al 30 dic. No aparece ninguna más sola».
- **Alargar o acortar = «Todas las próximas» → «Se repite hasta»**
  (`editar_clase_semanal`, ahora con `p_hasta`). Alargar crea solo lo que va
  DESPUÉS del fin anterior; acortar borra las que sobran y cancela las que
  tienen reservas. El eco cuenta solo el día de la semana de la serie (antes
  decía «se añaden 5» y salían 4).
- La tarjeta dice «↻ Todos los miércoles · hasta el 30 dic», y en la última
  clase, «· última de la serie» en ámbar.
- **El relleno de cada noche (cron + `extender_agenda`) ya NO toca las
  series con fin**: `crear_clases_de_horario` sin franja concreta solo crea
  franjas con `hasta` nulo (las antiguas). Así una clase quitada a mano no
  vuelve.
- **Arreglo cazado por un test**: el trigger `horario_sincroniza_clases`
  volvía a crear las clases de la serie en CUALQUIER cambio de una franja
  encendida (p. ej. otra instructora), resucitando las quitadas a mano.
  Ahora solo crea al encenderla.
- `dias_cerrados_sincronizan_agenda` recrea por franja: al abrir un día
  cerrado vuelven las clases de las series que lo cubren.
- **Configuración**: se quitó «Se puede reservar con antelación de»; la
  tarjeta pasa a llamarse «Reservas» y solo tiene el plazo para cancelar.
  La columna `semanas_por_delante` sigue (solo la usan franjas antiguas).
- 12 tests de base del bloque de clases semanales (84 en total).
- Probado en el navegador a 1280 y 390 px contra la base local: crear (11
  clases, una semana saltada por choque), alargar un mes (4 nuevas), quitar
  todas (15); sin errores ni desplazamiento lateral.

#### Configuración (`/admin/configuracion`) — oct 2026, paso 4

Migración `20261011120000_configuracion`. **Desde el 18 oct 2026 la
página la abre todo el equipo**: arriba, **Mi perfil** (nombre, correo, rol,
«Cambiar contraseña» y «Cerrar sesión»), para cada rol. Debajo, «Del
estudio», solo Administración (RLS y la página: a los demás ni se les pide
`getConfiguracion()`). Última entrada
del menú, con engranaje. Cada bloque guarda por separado y avisa de lo que
pasó en la agenda.

- **Agenda y reservas** (`ajustes`): semanas de agenda por delante (1–12; al
  subirlas se rellena en el momento) y **horas para cancelar desde la web**
  (0–48; antes eran 2 h escritas en `cancelar_mi_reserva` y en
  `PanelCliente`). Ahora las dos leen `ajustes.horas_para_cancelar`; por eso
  `ajustes` lo lee cualquier sesión (no tiene nada privado).
- **Salas**: aforo de cada una. Trigger `salas_sincronizan_aforo`: sus
  próximas clases que tenían el aforo de la sala lo siguen (las puestas a
  mano con otro número, no); al bajarlo, solo donde la gente apuntada cabe, y
  el aviso dice cuántas quedan por encima.
- **Días cerrados** (tabla `dias_cerrados`, fecha + motivo): la agenda
  automática no crea clases en ellos; cerrar quita las de ese día que nadie
  reservó (las reservadas se quedan y la lista lo dice con ▲) y volver a
  abrir devuelve las del horario (trigger `dias_cerrados_sincronizan_agenda`).
- **Formas de pago**: **Daviplata** y **Otro** añadidas al enum
  `metodo_pago` y a `METODOS_PAGO` (y a la lista de «Asignar plan»).
  La tarjeta que las listaba en Configuración **se quitó** (oct 2026,
  decisión del usuario: no se podía cambiar nada en ella).
- **Reparto** (oct 2026, «se ven vacías y sin orden»): Reservas y Meta de
  clientes emparejadas, cada una con su campo y «Guardar» en una fila; Salas
  a lo ancho con las dos salas lado a lado; Días cerrados debajo. Se
  probó Salas como tercera columna en `xl`: era más alta y dejaba medio
  vacías a las otras dos.
- **Arreglo importante que salió aquí**: Supabase tiene **`pg_safeupdate`**,
  que por la API rechaza todo `UPDATE`/`DELETE` sin `WHERE`, **también dentro
  de una función**. `extender_agenda_interna` hacía `update ajustes set …` a
  secas: desde la app daba «UPDATE requires a WHERE clause» y la agenda NO se
  rellenaba al abrirse (solo el cron, que no pasa por la API). Los tests de
  base no pasan por la API y no lo vieron. **Toda función llamable desde la
  app necesita `WHERE` en sus UPDATE/DELETE** (en `ajustes`, `where id`).
- 5 tests nuevos en `reglas_test.sql` (56).

#### Lista de espera y reprogramar — oct 2026, paso 5

Migración `20261012120000_lista_espera`.

**Lista de espera** (tabla `lista_espera`, por orden de llegada):
- El cliente se apunta desde «Reservar una clase» cuando una clase está llena
  («Lista de espera» en vez de un botón apagado; luego «En espera · puesto
  N» y la sección **«Esperando cupo»** con «Salir»). Hace falta un plan que
  cubra el día; las privadas no tienen lista (van por recepción).
  `unirme_lista_espera` (devuelve el puesto) y `salir_lista_espera`.
- Recepción la ve en el diálogo de la clase («Lista de espera · N», con
  «Quitar») y apunta gente con el mismo buscador («A la espera») cuando la
  clase está llena. La tarjeta de la agenda dice «· N en espera».
- **El primero entra solo** al liberarse un cupo (alguien cancela, lo
  quitan, lo mueven o sube el aforo): `promover_lista_espera`, desde los
  triggers `reservas_liberan_cupo` y `clases_aforo_libera_cupo`. Se le
  reserva y se le descuenta del plan; si no le quedan clases de esa
  modalidad, se le saca y pasa el siguiente.
- **Solo si falta más que el plazo de cancelación** (Configuración): sin
  notificaciones todavía (paso 7), un cupo de última hora nadie lo ve a
  tiempo y le costaría la clase sin enterarse. Con notificaciones, revisar.
- Quien consigue plaza por cualquier camino sale de la lista
  (`reservas_salen_de_la_espera`).

**Reprogramar**:
- Cliente: «Cambiar» en «Tus próximas clases» (no en privadas) → elige otra
  clase con cupo que su plan cubra → `reprogramar_mi_reserva` = cancelar +
  reservar en UNA transacción: con el plazo de cancelar, y si la nueva no
  entra, la original se queda.
- Recepción: «Mover» junto a cada persona en el diálogo de la clase (clases
  de la misma modalidad con cupo) → `mover_reserva`, sin plazo.
- `agenda_cliente` devuelve `puesto_espera` y llega hasta 12 semanas (antes
  4), por si Configuración alarga la agenda.
- `cuandoEs()` (horario.ts): «hoy», «mañana» o «el sábado, 10 de octubre»
  dentro de una frase (los avisos decían «el mañana»).
- 9 tests nuevos en `reglas_test.sql` (65). Probado de punta a punta en el
  navegador: se apunta → recepción libera un cupo → entra sola → cambia su
  reserva → recepción mueve a alguien.

#### Meta, ingresos y pagos pendientes — oct 2026, paso 6

Migración `20261013120000_pagos_pendientes`. El estudio quería en el
dashboard la **meta de 60 clientes**, los **ingresos del mes** y los **pagos
pendientes**; hasta aquí todo plan se cobraba entero al asignarlo, así que
«pendiente» no existía.

- **Los abonos se QUITARON el 7 nov 2026** (decisión del usuario: «siempre
  se debe pagar completo»): «Asignar plan / Renovar» ya no pregunta cuánto
  paga y `registrar_membresia` vuelve a tener **3 argumentos** (sin
  `p_abono`; migración `20261107120000_campana_apertura`). Una llamada con
  abono falla con «la función no existe». Lo de abajo sobre deudas sigue
  valiendo para las que quedaran de antes: se ven y se cobran en la ficha.
- ~~**Abonos**~~ (historia): «Asignar plan / Renovar» preguntaba **Paga hoy: Todo · Una parte ·
  Nada todavía**. El plan se activa igual; el resumen dice «Se cobra hoy» y
  «Queda debiendo». `registrar_membresia` tiene un 4º argumento `p_abono`
  (NULL = todo, 0 = sin pago). Se borró la versión de 3 argumentos: con el
  valor por defecto, una llamada con 3 sería ambigua.
- **Lo pendiente NO se guarda**: es `membresias.importe` − la suma de sus
  `pagos` (vista `membresias_pendientes`, `security_invoker`, y además
  filtrada por `es_mostrador()`: a quien no lee los pagos le llegaría todo
  como deuda).
- **Un pago no pasa de lo que se debe** (trigger
  `pagos_no_superan_membresia`, que bloquea la membresía mientras suma: dos
  recepcionistas cobrando a la vez no cobran dos veces). Es `security
  definer` porque `for update` pide permiso de UPDATE en `membresias`, que
  Recepción no tiene.
- **Ficha**: en «Membresía», «▲ Debe $X · pagó $Y de $Z» con **«Registrar
  pago»** (arranca en todo lo que falta; se puede bajar para otro abono).
  Solo el mostrador. Server action `registrarPago`.
- **Dashboard**: fila nueva encima de las pestañas con dos cifras y
  ninguna gráfica:
  - **Meta de clientes** (todo el equipo): activos (membresía vigente, la
    misma cifra que «Activos») de la meta, barra, «Faltan N» o «Meta
    cumplida». La meta se cambia en **Configuración → Meta de clientes**
    (`ajustes.meta_clientes`, 60 por defecto).
  - **Ingresos del mes** (solo Administración): cobros del 1 a hoy frente al
    mismo tramo del mes anterior, como Finanzas.
  - ~~**Por cobrar** y la lista **«Pagos pendientes»**~~: **se quitaron
    del dashboard el 18 oct 2026** (decisión del usuario), junto con
    `mensajePendiente` (WhatsApp). La fila queda con Meta e Ingresos. Lo que
    debe cada cliente se sigue viendo y cobrando en su ficha
    (`getPagosPendientes(clienteId)`); la vista `membresias_pendientes` sigue
    en la base.
  - La tarjeta «Pendientes» (clientes sin plan) pasó a **«Sin plan»**.
- Producción: al aplicarla no había ninguna membresía con pagos de menos.
- Semilla: dos membresías vigentes quedan debiendo (una con la mitad, otra
  sin pagar) para probar en local.
- 3 tests Vitest (62 en total) y 6 de base (71).

#### Descuentos y «Pocas clases» (23 oct 2026)

Pedidos del estudio en la reunión del 22 oct. Migración
`20261023120000_descuentos_y_pocas_clases`.

**Descuentos en los planes**
- `planes.descuento_pct` (1–90) y `descuento_hasta` (opcional, incluido). El
  **precio no se toca**: el descuento va aparte, así se enseña «antes $X» y se
  quita sin recordar el precio. Sin porcentaje no hay fecha (`check`).
- **Se COBRA con descuento**: `registrar_membresia` usa
  `precio_vigente(plan)` y la membresía guarda ese importe. Quitar el
  descuento después no cambia lo que debe nadie. La misma cuenta está en
  `lib/admin/descuento.ts` (para enseñar el precio antes de cobrar; manda la
  base), redondeada al peso en los dos lados.
- Formulario de plan: bloque «Descuento» (`<select>` de %, fecha opcional y
  eco «los clientes lo verán a $X»). Tarjeta del panel: pastilla «−20 % $X ·
  hasta el …», o «El descuento terminó el …» si caducó.
- «Asignar plan» ya cobra el precio rebajado y lo dice.
- **Cliente**: el diseño de oferta SOLO aparece si hay un descuento vigente
  (decisión del usuario). En Planes, banda verde «Precio especial» arriba y
  la tarjeta en oferta con borde dorado, fondo cálido, etiqueta «−20 % ·
  hasta el …» y el precio de antes tachado; el WhatsApp «Lo quiero» dice
  «con el 20 % de descuento». En Inicio, un aviso que lleva a Planes.
  `getPlanesALaVenta()` devuelve `precio` (el de hoy), `precioLista` y
  `descuento`.

**«Pocas clases · 1 o 2»** (tercera lista del dashboard, pestaña Clientes)
- A quién le quedan 1 o 2 clases del plan vigente (Reformer + Mat), con
  **«Avisar»**: abre WhatsApp con el mensaje escrito («te queda 1 clase de tu
  plan Origen…»). **No se envía solo**: mandar mensajes automáticos
  necesita la API de WhatsApp Business (Meta, de pago y con número
  verificado). Mismo criterio que «Recordar» y «Felicitar».
- Lo calcula la base: `clientes_pocas_clases(p_max)` (`security definer`,
  vacío para quien no es del equipo). Fuera: los de baja, los que tienen 0
  (eso ya es «se acabó») y **quien ya renovó** (tiene otra membresía por
  empezar).
- Tres listas en `xl`; en `lg` la tercera baja a otra fila.
- 9 tests de base (106) y 6 de Vitest (88).

#### Campaña de apertura por tramos (nov 2026) — fase 1 de 5: la base

Pedido del estudio: «Preinscripciones de apertura», 7 días, primeras 20
membresías al 15 %, siguientes 25 al 10 %, siguientes 35 al 5 % (meta 80).
Migración `20261107120000_campana_apertura`.

- Tablas **`campanas`** (nombre, desde, hasta, `inicio_membresias` opcional)
  y **`campana_tramos`** (orden, cupos, %). Dos campañas no pueden coincidir
  en el tiempo (exclusión). Las monta solo Administración; el personal las lee.
- **Reglas (decisión del usuario)**: solo la **primera membresía** de cada
  cliente (y, como todo plan desde el 7 nov 2026, pagada entera: ya no hay
  abonos). Los descuentos **no se suman**: el tramo va sobre
  el precio de lista e ignora el descuento propio del plan.
- La aplica **`registrar_membresia`**; la membresía guarda `campana_id` y
  `campana_pct` (cambiar la campaña después no reescribe la historia). Un
  cliente, un cupo por campaña (índice único).
- **Concurrencia**: candado `pg_advisory_xact_lock` por campaña antes de
  contar, y se vuelve a leer el tramo después. Consultivo y no `for update`
  porque Recepción no tiene UPDATE sobre `campanas`. Probado con dos
  conexiones a la vez sobre el último cupo: una al 15 %, la otra a precio
  normal.
- **`estado_campana(fecha)`** (`security definer`, también para `anon`): solo
  cifras — vendidas, meta, tramo en curso y cuántas quedan en él. Es la única
  fuente para el cobro, el dashboard y la web.
- `inicio_membresias`: si se rellena, las membresías de la campaña empiezan
  ese día (el estudio aún no lo ha decidido). NULL = el día del pago.
- La meta de la campaña va **aparte** de `ajustes.meta_clientes`.
- 13 tests de base (119).
- **Fase 2 — cobrar en recepción** (`AsignarPlan`): si el cliente nunca ha
  tenido plan y hay tramo, arriba sale «Preinscripciones de apertura ·
  membresía 18 de 80 · −15 % en su primera membresía. Quedan 2 a este
  precio», la lista de planes enseña el precio de apertura y el resumen
  cobra ese precio. (Los avisos de «Una parte» / «Nada todavía» se fueron
  con los abonos.) La regla para anunciar vive en `lib/admin/campana.ts`.
  **El aviso de éxito cuenta lo que cobró la BASE**: `asignarPlan` lee
  `importe` y `campana_pct` de la membresía creada; si otra venta se llevó
  el último cupo del tramo, lo dice («El tramo cambió mientras se cobraba»).
  `getEstadoCampana()` en `queries.ts`. Tipos de `campanas`,
  `campana_tramos` y `estado_campana` añadidos A MANO a `tipos.ts`: el
  generador de la CLI de nov 2026 pierde columnas de las vistas.
- **Fase 3 — Configuración → «Campaña de descuento»** (`CampanasDescuento.tsx`,
  primera tarjeta de «Del estudio», solo Administración): lista de las
  últimas 6 campañas con estado (● En curso · ◇ Programada · ○ Terminada),
  «N de 80 membresías vendidas» con barra y los tramos en pastillas.
  - **Formulario** (diálogo): nombre, primer y último día («7 días, incluido
    el último»), tramos como una frase por línea («Primeras [20] al [15 %] ✕»,
    sin etiqueta encima de cada campo: el nombre accesible va en
    `aria-label`), «+ Añadir tramo» (hasta 10), eco «Meta: 80 membresías. Se
    cobran las primeras 20 al 15 %…», y la casilla «Las membresías empiezan
    otro día» (`inicio_membresias`). Una nueva arranca con los tramos de la
    apertura (20/15 · 25/10 · 35/5) y siete días desde hoy.
  - Lo guarda **`guardar_campana`** (misma migración): campaña y tramos en
    una transacción. Reglas en `erroresCampana()` (`campana.ts`, con tests),
    compartidas por el formulario y la server action `guardarCampana`. Dos
    campañas a la vez → el error vuelve a «Primer día».
  - Editar con ventas hechas es seguro: lo vendido sigue contando y conserva
    su %. Si los tramos nuevos quedan por debajo de lo vendido, avisa en
    ámbar de que no queda ningún cupo con descuento.
  - **Sin ventas se «Borra»; con ventas se «Termina ahora»**: se marca
    **`cerrada`** y su último día pasa a ayer (o a su primer día si empezó
    hoy); desde ese momento, precio normal. Las dos con segunda pulsación.
    `terminarCampana`, `eliminarCampana`.
    **Gotcha (7 nov 2026)**: al principio «terminar» movía las DOS fechas
    a ayer, y una campaña que empezó hoy caía encima de la anterior ya
    terminada → «conflicting key value violates exclusion constraint
    campanas_sin_solapes». Ahora la exclusión solo cuenta campañas no
    cerradas (`where (not cerrada)`), `estado_campana()` las ignora y
    `guardar_campana` no deja editarlas. Se puede cerrar una y abrir otra el
    mismo día. Tests de base del caso (128).
  - El test de base aparta (dentro de su transacción) las campañas que
    haya en local: una campaña viva cambiaba lo que cobran los tests de
    descuentos de los planes. 4 tests de base nuevos (123) y 7 de Vitest.
  - Probado en el navegador a 1280 y 390 px: editar, crear una que choca
    (error en la fecha), crear otra válida con un 4.º tramo, borrarla.
- **Fase 4 — dashboard**: tercera tarjeta en la fila de Meta e Ingresos,
  solo mientras corre una campaña (`getCampanaEnCurso()`) y para **todo el
  equipo** (son cifras, y Recepción es quien vende). «35 de 80 membresías»,
  barra **partida en tramos** del ancho de sus cupos (el tramo en curso con
  anillo dorado y su % en negrita; `segmentosCampana()` en `campana.ts`, con
  tests) y «Tramo del 10 % · quedan 10 a este precio · hasta el 13 de nov»,
  o «Cupos con descuento agotados · ya se cobra precio normal». La barra es
  `aria-hidden`: todo lo que dice está escrito. Con las tres tarjetas, la
  fila va a 2 columnas en `md` y 3 en `xl`.
- **Fase 5 — portada y área de cliente**:
  - **Portada**: recuadro en la sección verde «Reserva tu clase en
    segundos», solo mientras quedan cupos: «Preinscripciones de apertura ·
    −15 % en tu primera membresía · Quedan 18 cupos a este precio · hasta el
    13 de nov». **No va en el hero**: el hero no
    admite más texto (§6).
    La portada **sigue estática** (`○`, `revalidate = 60`: se regenera
    como mucho cada minuto) porque lee la campaña con un cliente de Supabase
    **sin cookies** (`lib/campanaPublica.ts`, `server-only`); con
    `crearClienteServidor()` se volvería dinámica. Sin variables (la CI) o
    con la base caída devuelve `null` y la portada sale como siempre.
    `asignarPlan` hace `revalidatePath("/")`: cobrar baja el contador al
    momento.
  - **`/mi-cuenta` (Inicio y Planes)**: si corre la campaña y el cliente
    **nunca ha tenido membresía** (`cobertura` vacía), el aviso de Inicio y
    la banda de Planes son los de la campaña, y cada plan sale con el precio
    de apertura, el de lista tachado y la etiqueta «−15 % · hasta el 13 de
    nov». El WhatsApp «Lo quiero» dice «con el 15 % de apertura». Manda
    sobre el descuento propio de los planes (no se suman). Quien ya tuvo un
    plan ve lo de siempre.
  - `aEstadoCampana()` (`campana.ts`) convierte la fila de
    `estado_campana()` para el panel, el cliente y la portada.
  - Probado en el navegador a 1280 y 390 px con una clienta sin plan;
    `next build` confirma `/` como `○` con revalidación de 1 min.
- **Leer la campaña no lanza** (`getEstadoCampana`, `getCampanaEnCurso`):
  si la base falla o aún no tiene la migración, se registra y se sigue sin
  campaña. Probado quitando el permiso en local: el dashboard y la ficha se
  pintan sin ella. Configuración (`getCampanas`) sí lanza: es la pantalla de
  la campaña.
- **Revisión antes de producción (7 nov 2026)**: la migración se aplicó
  ENTERA sobre el estado de producción (quitándola y volviéndola a poner en
  una transacción deshecha): entra limpia, `anon` solo ejecuta
  `estado_campana`, RLS en las dos tablas. Lint, tipos, Vitest (103),
  pgTAP (128), `npm audit --omit=dev` (0) y `next build` con y sin
  variables de Supabase (la portada sigue `○`, 1 min).
- **Para producción**: 1) aplicar la migración `20261107120000_campana_apertura`
  (la CLI local ya no tiene permisos sobre el proyecto desde que pasó a
  la organización del estudio: `supabase login` con una cuenta de esa
  organización, `supabase migration list` para ver qué falta, y `supabase
  db push`; o pegar el archivo en el SQL Editor). 2) Push a `main` (Vercel
  despliega). 3) Crear la campaña real en Configuración. La migración va
  ANTES que la web o a la vez: con la web primero no se rompe nada (ver
  arriba), pero la tarjeta de Configuración fallaría hasta aplicarla.
  **8 nov 2026 — se desplegó la web SIN la migración**: Configuración daba
  error 500 («Could not find the table 'public.campanas'») y la portada y el
  dashboard registraban errores (sin romperse). Se aplicó ese día con
  `supabase db push` (la CLI sí tenía permisos). Copia previa de esquema y
  datos en `../respaldo-reforme-ngjy-2026-11-08-campana/`. **Al subir una
  migración nueva, aplicarla en producción en el mismo momento que el push.**

#### Campaña: qué planes entran (8 nov 2026)

Pedido del estudio: que el plan de una clase no entre en la promoción.
Migración `20261108150000_campana_planes`.

- **Configuración → Campaña de descuento → formulario**: bloque **«Planes en
  la promoción»**, tres grupos (Mat · Reformer · Fusión) con una casilla por
  plan y «Todos · Ninguno» por grupo. **Se marcan los que ENTRAN** (decisión
  del usuario); de entrada, todos. Eco «Fuera de la campaña: Inicio (Mat)»,
  que también sale en la fila de cada campaña. Sin ningún plan dentro no se
  guarda («Marca al menos un plan…», regla en `erroresCampana` y en la
  base).
- Se guardan las **exclusiones** (tabla `campana_planes_excluidos`, RLS
  como `campana_tramos`): un plan creado después entra solo.
- **Regla de derecho (decisión del usuario)**: comprar un plan excluido
  NO gasta la «primera membresía». Tiene derecho quien no ha tenido NUNCA
  una membresía de un plan que entre en esta campaña: puede probar con la
  clase suelta y luego inscribirse con el descuento. En la base
  (`registrar_membresia`) y en `tieneDerechoApertura` / `aperturaPara`
  (`campana.ts`), que sustituyen a `aperturaPosible`.
- Un plan excluido se cobra a su precio de siempre (con su descuento propio,
  si tiene) y **no gasta cupo**.
- `estado_campana()` devuelve además `planes_excluidos` (solo ids; la
  sigue pidiendo la web pública). `guardar_campana` gana `p_excluidos`
  (con default: las llamadas de 6 argumentos siguen valiendo).
- Dónde se ve: «Asignar plan» (el aviso dice «No aplica a: Inicio (Mat)» y
  la lista enseña el precio de apertura solo en los que entran); el área de
  cliente (`getMiCuenta` trae `planesComprados`; en Planes los excluidos
  salen a su precio y la banda de la campaña dice «No aplica a…»). La
  portada no cambia.
- 8 tests de base (150) y 3 de Vitest. Probado en el navegador: crear una
  campaña dejando fuera «Inicio», el error con todo fuera, «Asignar plan» a
  una clienta sin planes (Inicio $140.000, Origen con −15 %) y su vista de
  Planes.

#### Planes del cliente y plan destacado (`/mi-cuenta/planes`) — 8 nov 2026

Rediseño con la referencia de los planes de DEMO adminGym (`PlanesView.vue`),
decisión del usuario («no me gusta cómo se ven»). Piezas en
`components/cliente/planes/`, reglas en `lib/cliente/planes.ts` (con tests).

- **Pestañas por modalidad** (Mat · Reformer · Fusión, decisión del usuario),
  cada una con «desde $X» (la ★ del destacado se quitó en dic 2026, decisión del usuario). `tablist` ARIA con
  flechas. Abre en la de SU plan; si no, la del destacado.
  **La pastilla verde de la elegida se desliza** de una pestaña a otra y
  el panel nuevo entra con un fundido y un desliz corto desde ese lado
  (`.cambio-pestana`, `--desde` ±24px; dic 2026, decisión del usuario:
  «efecto smooth»). Igual en la portada. Quieto con
  `prefers-reduced-motion`.
- **Desde dic 2026 es el CARRUSEL de la portada** (`CarruselPlanes`;
  decisión del usuario: una tarjeta por media pantalla era «bajar, bajar y
  bajar»). `CatalogoPlanes` se borró. Aquí va **sin avance automático**
  (`automatico={false}`: quien elige no quiere que se le mueva) y con
  **`comparar`**: bajo la tarjeta, en vez de los puntos, la lista «Compara
  los planes de Fusión» (nombre, «4 Reformer + 4 Mat · $58.750 c/u» y el
  precio; `resumen` y `porClase` de `aTarjetaPlan`). La fila de la tarjeta
  a la vista lleva un filete dorado y `aria-current`, y tocar otra lleva a
  la suya. Llena el hueco que quedaba bajo la tarjeta. En `lg` caben las
  tres y no hay ni carrusel ni lista.
- **Tarjeta** (`TarjetaPlanCliente`): cabecera verde (degradado a
  `verde-900`) con icono por modalidad en un cuadro de SOLO borde dorado,
  fondo transparente, nombre en
  Cormorant y pastillas (oferta, «30 días de vigencia», «✓ Tu plan»); precio
  grande en Lato (`font-cifra`), siempre en verde, con «Antes $X» tachado si
  hay oferta (sin la fecha de fin ni precio dorado desde dic 2026, decisión
  del usuario); lo que incluye con ✓ (clases de cada tipo, precio por clase y las
  «Características» del plan); botón **«Adquirir»** («Renovar» si es el
  suyo), que abre WhatsApp con el plan escrito.
- **Plan destacado**: cinta «★ Plan destacado» y brillo que cruza la
  cabecera (`.brillo-plan`, quieto con `prefers-reduced-motion`). **Desde
  dic 2026 (decisión del usuario) mide y se ve como los demás**: sin borde
  dorado, sin agrandarse en escritorio, sin resplandor dorado debajo y con
  el botón en verde (como todos, también con oferta). En el móvil va
  primero; en escritorio, en su sitio por precio.
  - **Lo marca Administración** (decisión del usuario): casilla «Plan
    destacado» en el formulario del plan; en su tarjeta del panel sale «☆
    Destacado en la web». **No es «El más contratado»**, que se calcula con
    los clientes y solo ve el equipo.
  - Migración `20261108130000_plan_destacado`: `planes.destacado`, índice
    único parcial (nunca dos) y trigger `planes_un_destacado` que apaga el
    anterior al marcar otro (en la base: dos administradoras a la vez no
    dejan dos). 3 tests de base (136).
- **Sin banda «Precio especial» arriba** (decisión del usuario): los
  descuentos de los planes se ven solo en su tarjeta. La banda de la
  campaña de apertura sí se queda (con el mismo brillo).
- Probado a 390 y 1280 px con un destacado y un descuento puestos en LOCAL
  (Fusión Esencial y Fusión Equilibrio −15 % hasta el 30 nov): sin
  desplazamiento lateral ni errores.

#### Mi perfil del cliente (`/mi-cuenta/configuracion`) — 8 nov 2026

Formato de «Mi perfil» de DEMO adminGym (decisión del usuario).
`components/cliente/perfil/FormularioPerfil.tsx`, reglas en
`lib/cliente/perfil.ts` (con tests).

- **Barra lateral**: «Ver la web» se quitó; **«Mi perfil» va al pie**, en su
  lugar, junto a «Cerrar sesión» (`pie: true` en `seccionesCliente.tsx`). La
  lista de arriba queda Inicio · Reservar · Planes.
- **Datos personales**, en dos columnas: con **candado** (solo lectura, la
  corrige recepción) nombre, correo, documento, fecha de nacimiento y
  acudiente, con «Pedir una corrección» (WhatsApp con el mensaje escrito);
  **editables** teléfono, EPS (lista cerrada + «Otra»), dirección y contacto
  de emergencia. Mismas reglas que el registro (un adulto no puede ser su
  propio contacto de emergencia).
- **Seguridad**: casilla «Cambiar contraseña» que abre actual / nueva /
  repetir. Un solo «Guardar cambios» (primero los datos, luego la
  contraseña con `cambiarMiContrasena`). «Guardar» apagado sin cambios;
  «Descartar» deshace todo, también la casilla. `BotonContrasena` se borró.
- **Seguridad en la BASE, no solo en la pantalla** (migración
  `20261108140000_mis_datos`): el cliente NO tiene UPDATE sobre `clientes`
  (RLS: solo el mostrador) y no se le da, porque una política de UPDATE no
  puede limitar QUÉ columnas cambia. Lo único que puede llamar es
  **`actualizar_mis_datos`** (`security definer`), que toca solo esas cinco
  columnas y solo en `id = mi_cliente_id()`, y vuelve a validar. EXECUTE
  revocado a `anon`. 6 tests de base (142). **Probado atacando la API con
  la sesión de un cliente**: PATCH a su ficha cambiando nombre/correo/
  documento → 0 filas; PATCH a la ficha de otra → 0 filas; la función con un
  `p_nombre` de más → «no existe»; sin sesión → «permission denied».
- **Inicio**: se quitó también el aviso «Precio especial» (decisión del
  usuario). Solo queda el de la campaña de apertura.

#### Planes (`/admin/planes`) — desde Supabase, oct 2026

- El catálogo sale de la tabla `planes`, del más barato al más caro. La clave
  de cada tarjeta es el **id**, no el nombre: el nombre se puede cambiar.
- **Clientes** se cuentan sobre `clientes_vigentes` —la misma vista del
  listado de Usuarios— y **sin las vencidas**: una membresía «Inactiva»
  cuenta (está pagada, solo que la persona no viene); una vencida ya no.
- **«Factura» pasó a «Cobrado 30 d»**: suma de `pagos` de los últimos 30
  días cuya membresía es de ese plan. Antes no decía de qué periodo era. Es
  ventana móvil y no «este mes» porque el día 1 todo saldría a cero.
- **Las instructoras ven «—», no «$0».** RLS no les da los pagos, y la
  consulta no falla: devuelve cero filas. Pintar «$0» haría creer que el plan
  no vende. La página decide por rol y ni siquiera pide los pagos.
- **Crear, editar y eliminar GUARDAN** (paso 7, oct 2026): `guardarPlan`,
  `cambiarVentaPlan` y `eliminarPlan`, solo Administración.
  - **Un plan que alguien contrató alguna vez NO se puede borrar**
    (`membresias.plan_id ... on delete restrict`): su historial lo necesita.
    Cuenta el pasado, no solo quien lo tiene hoy. Por eso, con clientes, el
    diálogo no ofrece «Eliminar» sino **«Marcar como no se vende»**; sin
    clientes actuales intenta borrar y, si la base lo impide (`23503`),
    explica por qué y propone lo mismo. Antes el texto decía que «la membresía
    se queda sin modalidad», que era falso.
  - **Cambiar el precio no cambia lo que ya pagaron**: `membresias.importe` es
    una copia. El formulario lo avisa al editar.
  - Nombre repetido (`23505`) vuelve al campo.
  - El formulario se resincroniza por **id**, no por nombre: con el nombre
    como clave, renombrar un plan lo confundía con otro.
  - El **filtro de plan de Usuarios** ya no tiene los cuatro planes escritos a
    mano: salen de los clientes. Un plan nuevo no aparecía.
- Verificado contra un cálculo SQL independiente: mismos clientes y mismo
  cobrado por plan, como Administración y como Instructora.

#### Equipo (`/admin/usuarios`, pestaña Equipo) — oct 2026

La pestaña Equipo lee la tabla `equipo`. Administración añade personas y
gestiona cada una desde su fila; el resto del equipo la ve en solo lectura.

> **Reglas nuevas (18 oct 2026, decisión del usuario).** Ya no existe
> «acceso al panel» como paso aparte ni la línea «Entra al panel / Sin
> acceso al panel» bajo el rol:
> 1. **Crear un miembro crea su cuenta** con una contraseña temporal, que el
>    diálogo de alta enseña UNA vez (`ContrasenaTemporal.tsx`). `crearMiembro`
>    va en orden cuenta → fila de `equipo` → perfil, y si un paso falla
>    deshace los anteriores. Un correo que ya tenía cuenta (un cliente que
>    pasa a trabajar aquí) se enlaza sin temporal.
> 2. **Toda contraseña temporal obliga a elegir una propia al entrar**, del
>    equipo y de los clientes («Crear contraseña web»). La marca es
>    `app_metadata.debe_cambiar_contrasena` en Supabase Auth: la escribe solo
>    el servidor (`service_role`) y viaja en el JWT, así que `proxy.ts` la lee
>    sin ir a la base y manda cualquier ruta de `/admin` o `/mi-cuenta` a
>    **`/cambiar-contrasena`** (también `iniciarSesion`). Allí
>    `cambiarContrasenaInicial` pone la nueva, quita la marca y **refresca
>    la sesión**: con el JWT viejo el proxy seguiría viendo la marca y la
>    devolvería en bucle. No pide la actual (acaba de entrar con ella). Sin
>    migración: es metadato de Auth. La regla vive en `lib/auth/temporal.ts`.
> 3. **«Desactivar perfil»** (con segunda pulsación) en vez de quitar acceso:
>    `equipo.activo = false` + se borra su fila de `perfiles` → en su siguiente
>    clic queda fuera y deja de salir entre las instructoras. La cuenta se
>    conserva: **«Reactivar perfil»** la devuelve con la misma contraseña. Si
>    es instructora con clases próximas, el aviso dice cuántas (no se tocan).
>    En el login, una cuenta desactivada lee «Esta cuenta no está activa…».
> - Miembros antiguos sin cuenta: «Nueva contraseña temporal» o «Reactivar»
>   se la crean.
> - Probado de punta a punta contra Supabase local (build con las variables
>   de local, sin tocar `.env.local`): alta → temporal → primer inicio
>   obligado (también escribiendo `/admin` a mano) → la temporal deja de
>   valer → desactivar (fuera al siguiente clic, no puede volver a entrar) →
>   reactivar (misma contraseña) → cliente con contraseña web → cambio
>   obligado → `/mi-cuenta`. A 1280 y 390 px.

- **Dos tablas unidas** (migración `20261001160000`): `equipo` (quién
  trabaja) y `perfiles` (quién entra). `equipo.cuenta_id` apunta a la
  cuenta; entrar al panel = esa cuenta tiene fila en `perfiles`. Las cuentas
  que ya entraban sin estar en el equipo (la del dueño) se añadieron al
  equipo, y la semilla lo repite al final porque su `truncate` las borraría.
- La contraseña temporal: 12 caracteres sin 0/O/1/l/I, con `crypto`. No hay
  invitación por correo: el SMTP gratuito de Supabase solo llega a los
  miembros del proyecto de Supabase. El diálogo no se cierra solo hasta
  pulsar «Hecho», y no se puede cerrar mientras la acción está en vuelo.
- **Necesita `SUPABASE_SERVICE_ROLE_KEY`** (solo servidor). La lee
  `lib/supabase/admin.ts`, que lleva `import "server-only"`: si un componente
  de cliente lo importara, la compilación falla. Sin la variable, el alta de
  miembro, las temporales y el cambio obligatorio lo dicen en vez de romperse.
- **El rol vive en dos sitios** (`equipo.rol` y `perfiles.rol`) y se cambia
  con la función `cambiar_rol_equipo`, en una transacción.
- **Nadie puede dejarse fuera a sí mismo**: sobre la propia fila no se
  ofrecen rol ni desactivar («Eres tú»), y el servidor lo vuelve a impedir. Y
  el estudio **nunca se queda sin Administración**: lo comprueban la acción y
  la función de base.
- **«Cambiar contraseña»** en Configuración → Mi perfil: pide la actual (una
  sesión olvidada en el ordenador de recepción no basta para cambiarla) y la
  nueva dos veces.

#### Editar datos y dar de baja (ficha del cliente) — oct 2026

Menú «Acciones» de la ficha, solo Administración y Recepción. Migraciones
`20261017120000_estado_de_baja` (el valor del enum, solo: no se puede usar
en la transacción que lo crea) y `20261017120100_dar_de_baja`.

- **Editar datos** → `/admin/usuarios/[id]/editar`: el MISMO
  `FormularioAlta` (prop `editar`), con las mismas reglas (`editarCliente`
  reutiliza `problemaDe`). Las listas de duplicados llegan sin el propio
  cliente. Al guardar vuelve a la ficha con un aviso. La topbar titula
  «Editar datos» con «← Ficha del cliente».
  - **Lo que la ficha ya tenía vacío puede seguir vacío** (fecha de
    nacimiento, teléfono, EPS, emergencia): los clientes de la web y los
    antiguos no los tienen, y obligaba a rellenar cuatro campos para cambiar
    un teléfono. Si se rellenan, se validan igual. El servidor lo decide
    leyendo la fila actual, no fiándose del formulario. Vacío se guarda NULL.
- **Dar de baja** (`dar_de_baja`, con motivo opcional) NO borra: su historia
  se queda. Le quita las reservas de clases que no han empezado y lo saca de
  las listas de espera. Nuevo estado **«De baja»** (–, neutro), que en la
  vista `clientes_vigentes` gana a todo; la vista añade la columna `baja` al
  final.
  - La BASE impide que un cliente de baja reserve, se apunte a la espera o
    compre un plan (triggers `reservas_a_cliente_activo`, `…lista_espera…`,
    `…membresias…`). `reservas_a_…` corre antes que los demás triggers de
    reservas por orden alfabético.
  - Listado: fuera de «Todas»; tiene su pastilla «De baja» (solo si hay
    alguno). No cuenta como activo hoy en el dashboard, ni en «Por vencer»,
    ni en los clientes por plan.
  - Ficha: «De baja desde el … · motivo», sin «Asignar plan» ni «Reservar».
    `/mi-cuenta` le dice «Tu cuenta está inactiva».
- **Reactivar** (`reactivar_cliente`) lo devuelve tal cual estaba.
- 6 tests de base (90). Probado en el navegador a 1280 y 390 px: editar el
  teléfono de una cliente sin EPS ni emergencia, dar de baja (le quitó sus
  reservas), fuera de «Todas», reactivar.
- Se quitaron también los textos de ayuda del formulario de clase y los
  párrafos explicativos de Configuración (decisión del usuario).

#### Ficha del cliente — estilo JainSportBox (18 oct 2026)

Decisión del usuario: la ficha enseña **todos los datos del registro**, con la
organización de `UsuarioPerfilView.vue` de JainSportBox y la marca de Reforme.

- **Cabecera verde de marca** (`bg-verde` + `HeroFX` sin goteo): iniciales en
  círculo, nombre en Cormorant y documento. Debajo, en blanco, el estado y los
  botones (Renovar · Reservar clase · Contraseña web · Acciones), centrados y
  con `flex-wrap`.
- **Rejilla de casillas** (`<dl>`, dos columnas ya en el móvil, tres en
  `lg`): Correo · Teléfono · Nacimiento (con la edad) · Dirección · EPS ·
  Cliente desde · Contacto de emergencia · **Acudiente** (solo si es menor,
  en dorado) · Términos · y la **Membresía** a lo ancho (plan, vence,
  renovación, clases que le quedan y lo que debe, con «Registrar pago»). Sin
  dato: una raya gris. Correo y teléfonos son enlaces `mailto:`/`tel:`.
- Los datos nuevos los trae **`getDatosPersonales(id)`** (`queries.ts`,
  tipo `DatosPersonales`): la vista `clientes_vigentes` del listado no los
  lleva.
- La tarjeta de arriba **no lleva `overflow-hidden`** (solo la banda
  verde, para las motas): el menú «Acciones» se despliega por fuera y se
  recortaría. El menú se abre **alineado a la derecha** del botón: con los
  botones centrados, abierto hacia la derecha llegaba a 437 px en un móvil
  de 390.
- **«Historial de planes»** (tarjeta propia, debajo de los datos;
  `HistorialPlanes.tsx` + `getPlanesAdquiridos(id, conPagos)`): cada
  membresía comprada, de la más reciente a la más antigua, con plan,
  modalidad y clases, fechas, importe (el que se cobró entonces) y estado
  (● Vigente · ◇ Próximo · ○ Terminado, neutro: lo que terminó es historia,
  no alarma). Arriba, «N planes comprados · $X en total».
  - **«Pagado» / «Debe $X» solo para el mostrador**: los pagos solo se
    piden con `conPagos`, porque RLS no se los da a la instructora y la
    consulta devolvería vacío (saldría «debe» de todo). Para ella, `pagado`
    va `null` y no se pinta.
  - La pastilla va en una caja de ancho fijo (`w-28`): «Próximo» y
    «Terminado» no miden igual y las columnas bailaban.
  - La consulta arranca en paralelo con el resto de la ficha (promesa creada
    antes del segundo `await`), sin sumar un viaje a la base.
- Debajo, la tarjeta «Clases» de siempre (última asistencia e historial).
  Se quitó su nota «Los pagos todavía no se muestran aquí».
- Probado contra Supabase local con un adulto y un menor con acudiente, a
  1280 y 390 px, sin desplazamiento lateral.
- Pendiente: el formulario de **Editar datos** no tiene el campo Dirección
  (la conserva al guardar, pero no la deja cambiar).
- **Gotcha de desarrollo**: si después de un `npm run build` el servidor de
  desarrollo da 404 en `/admin/usuarios/[id]` con un id que existe, es la
  caché: borrar `.next` y arrancar de nuevo. En producción no pasa.

#### Asignar plan y cobrar (ficha del cliente) — oct 2026

Botón **«Asignar plan»** (sin plan) o **«Renovar»** (con plan) en la cabecera
de la ficha. Solo Administración y Recepción: a la instructora no se le enseña.

- **Una función de base, `registrar_membresia`, en UNA transacción**
  (migración `20261001150000`): crea la membresía y el pago juntos o ninguno.
  Con dos `insert` desde la app, un fallo a medias dejaría una membresía sin
  pagar o un pago sin membresía. `security invoker`: RLS sigue mandando.
- **Renovar: hoy o al acabar el actual** (dic 2026, pedido del estudio;
  migración `20261214120000_renovar_empieza_hoy`). Pasó con una clienta:
  compró una clase suelta, la gastó, compró el paquete de 4 y no podía
  reservar, porque el paquete se quedó en cola detrás del plan agotado.
  Ahora, con un plan vivo, «Asignar plan / Renovar» pregunta **«¿Desde
  cuándo?» → Desde hoy · Cuando acabe el actual** (`Opciones`).
  - **Sugerencia** (`empiezaSugerido`, `lib/admin/renovar.ts`, con tests):
    hoy si no tiene plan vivo o ya no le quedan clases; al acabar el actual
    si aún le quedan (así no pierde días). Sin plan vivo no se pregunta: hoy.
  - **Desde hoy**: el actual sigue hasta su fecha y **las clases se suman**
    (`saldo_clases`, la ficha y `/mi-cuenta` ya sumaban las membresías que
    cubren hoy). Al reservar se gasta primero la que vence antes
    (`membresia_para`); lo que no use del plan viejo antes de su fecha se
    pierde, como siempre.
  - En la base, `registrar_membresia` gana un 4.º argumento `p_al_acabar`
    (default `false` = hoy). Se borró la versión de 3: con el default, la
    llamada corta sería ambigua. Solo la campaña con `inicio_membresias`
    fija otro día.
  - «Pocas clases» (`clientes_pocas_clases`) suma ahora por cliente: si no,
    quien acaba de renovar seguiría saliendo por la clase del plan viejo.
  ~~Renovar antes de tiempo no pisa los días pagados~~ (historia). El pago
  es de HOY. El precio se copia del plan. Un plan retirado no se vende ni se renueva.
- El diálogo **anuncia antes de cobrar** empieza / vence / se cobra hoy, con el
  mismo cálculo que la función (la fuente de verdad es la base).
- **EXECUTE revocado a `anon` POR NOMBRE**: Supabase lo concede a `anon` y
  `authenticated` directamente en cada función nueva, así que revocar a
  PUBLIC no basta. Verificado con `has_function_privilege`.
- **«Inactiva» se cuenta desde la última asistencia O desde que pagó**
  (`greatest`, en la misma migración). Sin registro de asistencias, todo
  cliente nuevo salía «Inactiva» el primer día. Cambió un cliente de ejemplo
  (pagó después de su última visita): Activa 12 · Inactiva 1.

#### Área de cliente (`/registro`, `/login`, `/mi-cuenta`) — oct 2026 (paso 10)

Decisiones del usuario (2 oct 2026): **registro libre + acceso desde
recepción**; **reservar exige un plan vigente**; **se cancela hasta 2 horas
antes**.

- **`/registro`** crea la cuenta y la ficha («Sin plan»), deja la sesión
  abierta y lleva a `/mi-cuenta`. Pide ahora **documento** (C.C., C.E. o
  pasaporte; los menores se dan de alta en recepción con su acudiente).
  - **Una cédula que ya está en el estudio NO se enlaza a una cuenta
    nueva**: el correo no se verifica (el SMTP gratuito de Supabase solo envía
    a los miembros del proyecto), así que cualquiera podría quedarse con la
    ficha de otro. Se le dice «Ya eres cliente: pide el acceso en recepción».
  - Crea la cuenta y la ficha con la clave `service_role` (quien se registra
    no tiene sesión aún). **Sin `SUPABASE_SERVICE_ROLE_KEY` el registro dice
    que no está disponible.** Si la ficha falla, borra la cuenta.
  - El enlace «política de privacidad» (a `#`) se unió al de términos (PDF).
  - **Desde el 17 oct 2026 pide la ficha completa, todo obligatorio**
    (decisión del usuario): nombre completo (nombre y apellido), documento,
    **fecha de nacimiento**, correo, teléfono, **dirección de residencia** y
    **contacto de emergencia**. **En 3 pasos** (decisión del usuario: «que no
    se vea tan largo»): Tus datos (nombre, documento, nacimiento, teléfono,
    dirección) → Contacto de emergencia (+ **su EPS** + acudiente) → Tu
    cuenta (correo, contraseña, términos).
    - **EPS obligatoria desde dic 2026** (decisión del usuario), en el
      paso de emergencia: es lo que preguntan al llamar a urgencias. Lista
      cerrada de `catalogos.ts` + «Otra» con campo de texto, como el alta del
      panel y Mi perfil. La regla está en `erroresRegistro` (el servidor la
      vuelve a pasar): vacía → «Elige tu EPS»; «Otra» sin escribir → «Escribe
      el nombre de tu EPS» (con el foco en el texto). Solo en la app: la base
      no la exige, porque las fichas antiguas y las altas de recepción
      pueden no tenerla. Barra de progreso no navegable; «Siguiente» valida
    solo el paso visible, «Crear mi cuenta» todo, y un error de un paso
    anterior (también del servidor) devuelve a ese paso con el foco puesto.
    - **Errores en `--color-error` (#8f2d24), no en el `red-600` de
      Tailwind** (decisión del usuario: «rojo oscuro más serio»), en toda la
      web pública: `TextField`, registro y `/mi-cuenta` (el aviso de
      credenciales del login va en dorado, a propósito). El contorno de
      foco global (dorado, fuera de capas) pasa a rojo con `aria-invalid`.
    - **Los menores ya se registran solos**, con su acudiente: entra la
      **T.I.** (el R.C. no). El recuadro «Tu acudiente» (nombre, cédula,
      teléfono, y «es mi contacto de emergencia», que DERIVA en vivo) aparece
      solo cuando la fecha dice que es menor. Entonces la casilla de términos
      dice «Soy el acudiente de X: autorizo su registro y acepto…».
    - Las reglas viven en **`lib/cliente/registro.ts`** (`erroresRegistro`),
      compartidas con `registrarCliente`, que las vuelve a pasar y decide la
      edad con `hoyEnBogota()`. A un adulto se le ignora el acudiente aunque
      lo mande. Un menor con C.C. es error; un adulto no puede ponerse a sí
      mismo como emergencia (un menor sí: su móvil puede ser el de su madre).
    - Nombres guardados con **`nombrePropio()`** (`lib/validacion.ts`), también
      en el alta y la edición del panel y en el alta de equipo.
    - **`clientes.direccion`** es columna nueva (migración
      `20261017130000_direccion_cliente`): admite NULL (clientes antiguos y
      altas de recepción) con `check` de 5–200 caracteres. La ficha del panel
      la enseña desde el 18 oct 2026, con emergencia y acudiente (ver «Ficha
      del cliente — estilo JainSportBox»).
- **Registros sin plan se borran solos a los 10 días** (18 nov 2026,
  decisión del usuario, sin aviso previo). Cron `borrar-registros-sin-plan`
  cada noche a las 03:30 de Bogotá → `borrar_registros_sin_plan(10)`
  (migración `20261118120000`). Borra la ficha y su cuenta web solo si NO
  tiene ninguna membresía, pago, reserva ni lista de espera, no está de baja
  y se creó (`creado_en`) hace más de 10 días. Vale igual para altas de
  recepción y de la web. La cuenta se conserva si es también del equipo.
  Interna: EXECUTE revocado a todos. 6 tests de base (172). También en
  `supabase/restaurar/despues-de-restaurar.sql`.
- **«Acceso web»** en la ficha del cliente (recepción y administración): el
  único camino para los clientes que ya existen. Contraseña temporal mostrada
  una vez, como con el equipo; si ya tiene acceso, genera otra. **Desde
  el 18 oct 2026, al entrar con ella por primera vez tiene que elegir la
  suya** (`/cambiar-contrasena`, ver «Equipo»).
  **Desde oct 2026 el botón se llama «Crear contraseña web»** («Nueva
  contraseña web» si ya tiene cuenta): «Dar acceso web» no decía qué hacía
  (feedback del usuario). La solución de fondo —que el cliente se registre
  solo y confirme su correo— necesita SMTP propio (ver §8).
- **El correo es OBLIGATORIO y único** (oct 2026, decisión del usuario:
  «no tiene sentido un cliente sin correo»; migración
  `20261018120000_correo_obligatorio`). Es su usuario para la web.
  - La base lo exige con un **trigger** al crear la ficha o al cambiar el
    correo (`clientes_exigen_correo`, que además lo guarda en minúsculas), y
    no con un `check … not valid`: ese salta en cualquier update de una ficha
    antigua sin correo (marcar asistencia, dar de baja) y la rompería.
  - Índice único `clientes_correo_unico` sobre `lower(correo)`. Un 23505 en
    el alta o la edición se traduce al campo que chocó (`repetido()`).
  - El alta avisa en vivo si el correo ya es de otro cliente
    (`correosExistentes`), y la edición lo pide también a las fichas viejas
    sin correo (no está entre los campos que pueden seguir vacíos).
  - **Tras el alta, «Crear contraseña web» sale en la misma pantalla de
    éxito**: recepción le da la contraseña con la persona delante, sin ir a
    la ficha.
  - El registro web ya dejaba al cliente como «Sin plan» con su cuenta (no
    hace falta activarlo); ahora, si el correo ya es de una ficha, le dice
    que pida su contraseña en recepción.
  - 2 tests de base (92). Probado en el navegador: alta sin correo
    (bloquea), con correo → contraseña → el cliente entra a `/mi-cuenta`;
    registro web → aparece en «Sin plan».
- **`/login`** es una sola puerta: perfil del equipo → `/admin`; ficha de
  cliente → `/mi-cuenta`; ninguna → se cierra la sesión. `?siguiente=` solo
  vale dentro de la zona de cada uno. Un cliente que escribe `/admin` va a su
  área; alguien del equipo que entra a `/mi-cuenta`, al panel.
- **`/mi-cuenta`**: su plan (o «Aún no tienes un plan» con WhatsApp), sus
  próximas clases (3 a la vista + «Ver todas») con «Cancelar», y la agenda de
  los próximos 14 días por día, con «Reservar». Cabecera verde con motas, sin
  goteo; «Contraseña» reutiliza el diálogo del panel.
  **Desde oct 2026 va en cuatro secciones, con el MISMO armazón que el
  panel** (decisión del usuario): `ClienteSidebar` (barra lateral verde con
  motas, nombre y plan arriba, «Ver la web» y «Cerrar sesión» abajo; cajón
  con ☰ en móvil, con el `SidebarContext` del panel) y `ClienteTopbar` (en
  escritorio titula la sección desde la ruta, `seccionesCliente.tsx`; el
  título es un `<p>` porque cada página tiene su `<h1>`). Hubo un día unas
  pestañas bajo la cabecera (`NavCliente`), retiradas por esto.
  **Desde dic 2026, en el MÓVIL no hay cabecera ni cajón** (decisión del
  usuario): navega con una **barra fija abajo** (`BarraCliente.tsx`), una
  píldora flotante **clara** (`bg-white/95`, borde beige, `shadow-lift`;
  se probó verde con motas y el usuario la quiso «más bien fondo claro»)
  con **Inicio · Reservar · Planes · Perfil** (icono + texto; el activo en
  cápsula verde con texto arena, `aria-current`; «Perfil» sale del campo
  `corto` de `seccionesCliente.tsx`). Lateral y cabecera son ahora solo de
  escritorio (`hidden lg:…`), sin ☰, scrim ni ✕.
  - **«Cerrar sesión» está al final de Mi perfil**, DENTRO de la tarjeta del
    formulario, centrado bajo una raya (suelto debajo «se veía aparte»,
    decisión del usuario). Es un `<form>` propio con `cerrarSesion` (no se
    pueden anidar formularios; nunca un enlace). En escritorio sigue también
    en la lateral.
  - El `<main>` lleva `pb-[calc(6.5rem+env(safe-area-inset-bottom))]` en el
    móvil para que la barra no tape el final de la página.
  - Los avisos suben por encima de la barra con
    `<ToastProvider sobreBarra>` (prop nueva; el panel no la usa y no cambia).
  - La barra va a `z-40`: los diálogos (`Modal`, `z-50`, la hoja de la clase
    incluida) quedan por encima.
  - Sin cabecera, **el isotipo verde (52 px, enlace a `/mi-cuenta`) abre el
    Inicio en el móvil** (en `PanelCliente`, `lg:hidden`): la marca sigue en
    pantalla. Estuvo en el `layout`, en las cuatro secciones, y el usuario lo
    quiso solo en Inicio («en los otros apartados sobra»). El saludo de Inicio ganó
    aire (`mt-3`, `pb-2`, «Hola» a 2,75 rem); el usuario lo veía apretado.
  - **Inicio** (`/mi-cuenta`): saludo, plan, próximas clases y lista de
    espera, más «Reservar una clase».
  - **Reservar** (`/mi-cuenta/reservar`): lo que le queda del plan y la
    agenda. Es el mismo `PanelCliente` con `vista="reservar"`: comparten las
    reglas (qué día cubre el plan, qué se puede cancelar) y el aviso.
  - **Planes** (`/mi-cuenta/planes`): catálogo a la venta por modalidad, con
    precio por clase, «Tu plan» marcado y **«Lo quiero · WhatsApp»** que abre
    el chat del estudio con el plan ya escrito («Hola, soy X (correo). Me
    interesa el plan Origen de Mat (8 de Mat, $260.000)…»). Aquí no se paga:
    lo activa recepción al cobrar. Sin plan, Inicio y Reservar llevan aquí.
  - ~~**Mi cuenta**~~ → **Mi perfil** desde el 8 nov 2026 (ver «Mi perfil
    del cliente»). Antes: datos en solo lectura y «Cambiar contraseña».
- **El panel de la instructora** ya no tiene Planes, Finanzas ni
  Estadísticas (decisión del usuario, oct 2026): `Seccion.ocultaA` en
  `secciones.tsx` + `seccionesDe(rol)` en la lateral.
  **Desde el 15 nov 2026 tampoco Dashboard ni Usuarios** (decisión del
  usuario): solo **Clases** (su inicio: entra directa ahí) y Configuración →
  Mi perfil. Cerrado en tres capas:
  - **Menú**: `ocultaA` en las dos secciones; `inicioDe(rol)` da su pantalla
    de inicio (login, `/cambiar-contrasena`, `/mi-cuenta` y el logo).
  - **URL**: `exigirSeccion(href)` (`lib/admin/acceso.ts`) en la primera
    línea de cada página de una sección oculta (también en el
    `generateMetadata` de la ficha, que lleva el nombre en el título). Un
    test (`secciones.test.ts`) recorre `app/admin/**/page.tsx` y falla si
    una página de esas secciones no la llama.
  - **Base**: ya no lee fichas ni membresías (ver `docs/BASE_DE_DATOS.md` →
    RLS). En la agenda ve los nombres de quien va a SUS clases
    (`nombres_en_mis_clases`); en las de otras, solo el recuento
    (`nombresOcultos` en `ClaseEnAgenda`, y el diálogo dice «Quién reservó
    lo ven recepción y quien da la clase»).
  - Probado atacando la API con su sesión: `clientes`, `clientes_vigentes`,
    `membresias` y `pagos` → `[]`; `saldo_clases` y `disponibles_para` →
    42501; `clientes_pocas_clases` → `[]`. Administración, igual que antes.
- **Las reglas viven en la BASE** (migración `20261002130000`), no en la
  página: el cliente puede llamar a la API con su sesión.
  - `reservar_mi_clase`: plan vigente **el día de la clase** (no hoy), clase
    futura y no cancelada, sin repetir; el aforo, el trigger de siempre.
  - `cancelar_mi_reserva`: hasta 2 h antes.
  - `agenda_cliente`: solo clases futuras, con el nombre de la instructora y
    los cupos libres, **sin** exponer `equipo` (correos, teléfonos) ni las
    reservas de otros.
  - El cliente **no puede escribir en `reservas`**: solo a través de esas
    funciones. Lee solo su ficha, sus membresías y sus reservas.
  - Todas con EXECUTE revocado a `public` y `anon`.
- La pantalla **anuncia** las reglas antes de pulsar (botón «Sin plan ese
  día», «Llena», «Faltan menos de 2 h: escríbenos»); la hora llega del
  servidor para que no haya error de hidratación en el límite.
- Probado como cliente contra la API (ve 1 ficha, 0 del equipo, solo sus
  reservas; no puede insertar en `reservas`; anon y personal rechazados) y en
  el navegador (registro, cédula y correo repetidos, reservar, cancelar,
  `/admin` → `/mi-cuenta`, acceso web desde recepción). Arreglado por el
  camino: dos botones se anunciaban igual («Cancelar… de las 07:00» en días
  distintos); ahora llevan el día.

#### Inicio del cliente rediseñado (`/mi-cuenta`) — 8 nov 2026

Feedback del usuario: «se ve extremadamente vacía». Referencia: el Inicio de
`DEMO adminGym` (`HomeView.vue`). Piezas en `components/cliente/inicio/` y
cálculos puros en `lib/cliente/inicio.ts` (con tests).

- **Cabecera**: la fecha de hoy como eyebrow, «Hola, X» y cuántas clases
  tiene reservadas.
- **Tarjeta del plan en VERDE de marca con motas** (`HeroFX` sin goteo,
  decisión del usuario): una barra por modalidad («11 de 12 clases»), pastilla
  de estado (● Activo · ◇ Empieza en 7 días · ▲ Vence en 3 días), fechas y
  «Ver planes» / «Renovar». Sin plan, vencido o de baja: el porqué y los
  botones, en la misma tarjeta.
  - **Arreglo**: con un plan pagado que aún no empieza, la tarjeta decía
    «Vigente hasta…» sin ninguna clase (el saldo solo contaba membresías que
    cubren HOY). Ahora `getMiCuenta` cuenta la próxima si hoy no hay ninguna,
    y devuelve `inicio`.
- **Tu próxima clase**, grande (ficha de día, hora, tipo, instructora,
  «Empieza en 40 min» si es hoy) con Cambiar / Cancelar. El resto de reservas
  va debajo en «También reservaste», **como mucho 3**; si hay más, «Ver todas
  tus reservas en Reservar →» (dic 2026, decisión del usuario: antes se
  desplegaban aquí). En las dos, **Cambiar en verde lleno y Cancelar
  neutro** (se probó Cancelar en rojo de contorno y el usuario lo quiso
  neutro). Sin plan ni reservas, no se pinta. **«Cambiar» abre la hoja de
  la clase ya en el paso «Cambiar tu clase»** (día → hora; ver Reservar),
  y ahí «No cambiar» la cierra. Antes desplegaba aquí mismo un selector.
- ~~**Con cupo para ti**~~ (3 clases para reservar con un toque) **se quitó
  en dic 2026** (decisión del usuario): en Reservar habría salido repetida
  (esas clases ya están en la agenda) y con la barra inferior Reservar está
  a un toque. Sin reservas, «Tu próxima clase» ya lleva «Reservar una clase».
- **Tus clases**: calendario del mes (‹ ›, hasta 6 meses atrás) con ●
  asistió · sin marcar (en la leyenda, **«Tomada»** desde dic 2026: «sin
  marcar» no se entendía desde el lado del cliente) · ○ no vino · anillo =
  reservada, y «N clases
  tomadas» en una línea pequeña bajo el nombre del mes (dic 2026, decisión
  del usuario: antes era un bloque aparte con la cifra grande). **Hoy va en
  negrita con un punto dorado debajo**, sin aro: el aro verde se veía negro
  y un aro dorado ya es «reservada». `.font-cifra` fija peso 300 y le gana
  a `font-bold`: por eso es `font-bold!`. Es una `<table>` con el estado de cada día en texto para
  lectores. «Sin marcar» cuenta como clase tomada (se descontó y lo normal
  es que viniera); «No vino» no. Un momento se dejó en solo «tomada /
  reservada» creyendo que el estudio no pasaba lista, y se devolvió: sí se
  pasa lista desde la agenda («Asistencia»), así que las cuatro marcas valen.
- **Nueva función de base `mi_historial(desde, hasta)`** (migración
  `20261108120000_mi_historial`): las reservas YA EMPEZADAS del propio cliente
  con fecha, tipo, instructora, asistencia y si la canceló el estudio. Mismo
  patrón que `agenda_cliente` (`security definer`, `mi_cliente_id()`, EXECUTE
  revocado a `public` y `anon`), máximo un año. 5 tests de base (133).
  `getMiHistorial` **no lanza**: sin la migración el calendario sale vacío.
- **Descartado por el usuario** (no volver a ponerlo): el aviso verde
  «¡Listo! Reservaste…» al reservar (en Inicio y en Reservar; el cambio ya se
  ve: la clase sube a «Tu próxima clase» o el botón pasa a «✓ Reservada»;
  los errores sí se avisan), la tira «Tu semana», la tarjeta «El estudio»
  (dirección, WhatsApp, teléfono) y la **racha** de semanas seguidas.
- Probado a 390 y 1280 px con un cliente con plan por empezar y otro con el
  plan vencido: sin desplazamiento lateral ni errores de consola.
- **Reservar (`/mi-cuenta/reservar`), rehecha en dic 2026** (decisión del
  usuario: la tabla Hora × Reformer × Mat y la semana con ‹ › «se veían muy
  extrañas»). Piezas en `components/cliente/reservar/`, reglas puras en
  `lib/cliente/reservar.ts` (con tests). De arriba abajo, igual en móvil y
  escritorio:
  - **Te quedan** (`SaldoClases`): cifra grande por modalidad de su plan
    («1 clase de Mat · de 8»), barra de lo que queda y «Hasta el …». Sin
    clases, «Ya usaste todas tus clases · Ver planes».
  - **Tus reservas** (`MisReservas`): todas las próximas (y las de lista de
    espera) en una fila que se desliza de lado; cada ficha abre su hoja
    (Cambiar, Cancelar, Salir de la espera).
  - **Clases para ti**: una sola **tira de 14 días** deslizable (`TiraDias`,
    `DIAS_AGENDA_CLIENTE`), con «2 clases» = las que puede reservar ese día.
    Sin flechas de semana ni leyenda. Tuvo un punto dorado para «tienes
    clase ese día» y el usuario lo quitó (sobraba).
  - **Pestañas Todas · Reformer · Mat** (`PestanasClase`, mismo aspecto y
    teclado que las de Planes), **solo con un plan de más de una modalidad**
    (Fusión; dic 2026, decisión del usuario). Cada una dice cuántas le
    quedan («12 te quedan»; Todas, la suma). Filtran la tira y las clases
    del día; **no «Tus reservas»**. Las privadas solo en «Todas». Van entre
    el título (con las flechas) y la tira (`entre` de `FilaDeslizable`).
  - **Las clases del día como tarjetas** (`ClasesDelDia` + `BloqueClase`):
    hora grande, tipo · instructora, estado con palabras («4 libres», «✓ Tu
    clase», «Sin clases de Reformer»…) y a la derecha «Reservar» (verde),
    «En espera» (clase llena: apuntarse a la lista; el lector oye «Unirme a
    la lista de espera»), «Gestionar» (las suyas, en verde lleno) o «Ver»,
    todas del mismo ancho (`w-28`) y alto para que queden en columna. Cada
    tarjeta es UN botón que abre la hoja (la pastilla es un `<span>`).
  - **De entrada, solo las de su plan** (`esParaMi`): las suyas, las de
    espera y las de su modalidad (`modalidadesDe(saldo)`) en días que su
    plan cubre, aunque estén llenas o sin clases. «Ver todas las clases (N
    más)» enseña el resto apagado bajo «Otras clases». Sin plan, todo se ve
    desde el principio.
  - Abre en hoy si hoy hay algo suyo o reservable; si no, en el primer día
    que lo tenga (`diaInicial`).
  - Se borraron `TiraSemana`, `DiaPorHoras`, `SemanaTabla`, `CeldaClase` y
    `semanasDeAgenda` / `diasDeSemana` / `horasDe` / `porSala`.
  - Las dos filas deslizables usan **`FilaDeslizable`**: a sangre en el
    móvil (`-mx-4`) y no en `lg`, con `data-lenis-prevent-horizontal`. Con
    ratón (`pointer: fine`) lleva **flechas ‹ › en la línea del título**,
    que se apagan en los extremos: sin ellas no había forma de moverla («no
    me deja navegar»), y encima de las fichas tapaban la hora. Además se
    **arrastra con el ratón** como con el dedo (cursor de mano; un arrastre
    no abre la ficha donde se suelta), mismo método que el carrusel de la
    portada. El dedo y el trackpad son nativos. El
    `scroll-padding` es igual al relleno: sin él, el ajuste (`snap`) pegaba
    la primera ficha al borde y se veía cortada («desfasado»). La rejilla de tarjetas lleva
    `grid-cols-1` explícito: con la columna implícita (`auto`) medía su
    contenido y desbordaba a 402 px en un móvil de 390.
  - **Hoja de la clase** (`HojaClase`, sobre el `Modal` del panel, que en el
    móvil sale desde abajo): hora, instructora y cupos. Al reservar, solo un
    aviso con «Puedes cancelarla hasta 2 horas antes sin que se descuente
    de tu plan» (decisión del usuario: fuera el «te quedarán 11»). Según el
    estado: Reservar · Cancelar reserva / Cambiar por
    otra · Unirme a / Salir de la lista de espera · Ver los planes /
    WhatsApp. Al salir bien se cierra **sin aviso**; el error se queda
    dentro. La hoja guarda la clase por **id**: tras reservar, la agenda se
    vuelve a pedir.
    **La acción principal va en verde de marca** (Reservar, Unirme a la
    lista de espera, Cambiar por otra, Confirmar cambio, Ver los planes;
    dic 2026, decisión del usuario): el dorado queda de acento (tintes,
    barras), no de botón. También «Reservar una clase» de Inicio. La
    excepción es la tarjeta verde del plan: ahí el botón sigue dorado,
    porque uno verde no se vería.
  - **Cambiar una reserva** (dic 2026, decisión del usuario: el desplegable
    con las dos semanas enteras era «gigante»). «Cambiar por otra» pasa la
    hoja al paso **«Cambiar tu clase»**: «Ahora tienes Mat · mañana · 18:00»,
    **¿Qué día?** (la misma `TiraDias`, con `unidad="horario"`, solo con los
    días que tienen otra clase a la que pasarla; abre en el día de la
    reserva si ese día hay otra hora) y **¿A qué hora?** (filas con hora,
    tipo · instructora y cupos; la elegida se pone en verde, sin círculo ni
    ✓, y otro toque la quita). Reglas en
    `diasConOpciones` / `diaInicialCambio` (`reservar.ts`, con tests).
    En ese paso el pie es **«No cambiar» + «Confirmar cambio»**, sin
    «Cancelar reserva»: ahí se leía como «cancelar el cambio».
    «No cambiar» vuelve al detalle de la reserva.
  - Probado con Playwright a 390 y 1280 px: sin desplazamiento lateral ni
    errores; elegir día, «Ver todas», abrir la hoja desde una tarjeta y
    desde «Tus reservas».
  - Historia (nov 2026): antes hubo tarjetas sueltas por hora («muy
    sueltas»), luego la tabla Hora · Reformer · Mat con la semana ‹ › y, en
    escritorio, la semana entera en una tabla horas × días.
- **Gotcha de entorno**: el `~/.npmrc` del PC tiene
  `legacy-peer-deps=true`, así que `npm install` se salta `vite` (peer de
  Vitest) y **borra 700 líneas del `package-lock.json`**. Instalar con
  `npm install --legacy-peer-deps=false` y comprobar que el lockfile no cambia.

#### Actividad de reservas (panel de la campana) — 21 nov 2026

Pedido del usuario: saber cuándo alguien reserva o cancela una clase, **en la
web y sin servicios externos** (WhatsApp o correo, más adelante). Decisiones
suyas: **campana en la barra lateral + página con el historial**; **todos los
movimientos, diciendo quién los hizo**; **Administración y Recepción ven todo,
la instructora solo lo de sus clases**. Migración
`20261121120000_actividad_reservas`.

- **Lo escribe un TRIGGER sobre `reservas`** (`reservas_dejan_actividad`,
  tabla `actividad_reservas`), no la app: una reserva nace o muere por siete
  caminos (reservar y cancelar del cliente, reprogramar, apuntar y quitar,
  mover, lista de espera, dar de baja) y varios son funciones de base.
  - Cada aviso copia nombre del cliente, fecha, hora y tipo de la clase, y
    quién lo hizo: se sigue leyendo aunque la clase se mueva o se borre.
  - **Origen**: «Cliente» (su sesión es la del cliente), «Equipo» (con el
    nombre de quien lo hizo) o «Lista de espera». La lista de espera corre
    con la sesión de quien LIBERÓ el cupo, así que `promover_lista_espera` se
    marca con `set_config('reforme.origen', 'lista_espera', true)` y lo apaga
    al salir del bucle.
  - **Sin sesión no se apunta nada**: la semilla local llenaba la campana
    con cientos de avisos, y restaurar una copia haría lo mismo.
  - **Reprogramar y mover son UN aviso «Cambió»**, con la clase de antes y
    la nueva: en la misma transacción, la reserva nueva convierte la
    cancelación anterior del mismo cliente (`txid_current()`).
  - Al dar de baja, la cancelación dice «Al darla de baja».
  - Los triggers AFTER van por orden alfabético: `reservas_dejan_…` corre antes
    que `reservas_liberan_cupo`, así la cancelación queda antes que la entrada
    de la lista de espera que provoca.
- **Lectura**: RLS `to authenticated` — mostrador todo, instructora las filas
  de sus clases (la de antes o la de después de un cambio). Nadie escribe por
  la API. Sin el `to authenticated`, leerla sin sesión daba «permission
  denied for function mi_equipo_id» en vez de cero filas.
- **Lo visto**: tabla `actividad_vista` (una marca por cuenta).
  `marcar_actividad_vista()` la mueve a ahora y devuelve la anterior;
  `actividad_sin_ver()` cuenta lo posterior **sin lo que hizo uno mismo**.
  Sin marca, la última semana.
- **Campana** (`AppSidebar`, bajo la cuenta, fuera de la lista de secciones):
  «Actividad» con el número sin ver, solo en escritorio. **En el móvil, la
  campana va en la esquina derecha de la cabecera** (`AdminTopbar`, dic
  2026, decisión del usuario) con el número en una pastilla dorada, y el
  logo queda centrado entre el ☰ y ella; el cajón ya no la lleva. Antes era
  una fila del cajón con un punto dorado en el ☰, y había que abrirlo para
  verla. El número vive en `ActividadContext`:
  el primero llega del layout; después pregunta **cada minuto**, al volver a
  la pestaña y al cambiar de página (server action `contarActividadSinVer`).
  Se descartó Supabase Realtime: un minuto no cambia nada en recepción.
  `getActividadSinVer` **no lanza**: sin la migración el panel abre igual.
- **Desde dic 2026 es un PANEL LATERAL, no una página** (decisión del
  usuario: «una página solo de notificaciones no es necesaria»). La campana
  (cabecera en el móvil, lateral en escritorio) abre `CajonActividad`, que
  entra por la derecha: todo el ancho en el móvil, 420 px en escritorio. Se
  cierra con la ✕, tocando fuera o con Escape (el foco vuelve a la campana).
  `/admin/actividad` redirige a la pantalla de inicio de cada rol.
  - Lista agrupada por día de Colombia (el día se queda pegado arriba al
    bajar), del más nuevo al más viejo, 30 días y como mucho 300. Pastilla
    Reserva ● verde · Cancelación ○ ámbar · Cambio ↻ neutro; «Hace 5 min»;
    la clase («Mat · lun 23 de nov · 09:00», tachada la de antes en un
    cambio); y quién («Desde su cuenta», «Desde el panel · Ana», «Entró sola
    desde la lista de espera»). El nombre lleva a la ficha solo para el
    mostrador, y al pulsarlo el panel se cierra.
  - **Un solo filtro, qué pasó** (decisión del usuario), como cuatro
    segmentos con su recuento debajo; el elegido en verde de marca, no en
    dorado (decisión del usuario). «Quién lo hizo» se quitó: ya lo dice
    cada fila. Como pastillas sueltas no cabían ni en los 420 px.
  - **Abrir el panel marca lo visto EN EL SERVIDOR** (server action
    `leerActividad`, que llama a `getActividad`) y vuelve a pedir el número,
    que baja a cero. Se lee desde el clic, no desde un efecto: solo cuando
    alguien mira. Lo nuevo desde la vez anterior lleva «Nuevo» y un filete
    dorado. Si llega algo con el panel abierto, «Hay N nuevos · Ver».
  - El estado (abierto, cargando, datos, error) vive en `ActividadContext`.
    El panel está siempre montado y oculto con `visibility`, como la lateral:
    entra y sale deslizándose y, oculto, no se tabula.
- `ACTIVIDAD` en `secciones.tsx` va **fuera de `SECCIONES`** (no es una
  pastilla del menú) pero dentro de `seccionActual`, para que la ruta vieja
  no se tome por el Dashboard (lo comprueba `secciones.test.ts`).
- 14 tests de base (186) y 6 de Vitest (146). Probado en el navegador contra
  la base local a 1280 y 390 px: la campana cuenta, baja a cero al entrar,
  sube con un movimiento nuevo, «Nuevo» marcado, filtros; sin errores ni
  desplazamiento lateral.
- Pendiente: avisar al CLIENTE (WhatsApp/correo), y quizá borrar los avisos
  de más de unos meses (hoy se guardan todos; un estudio genera pocos).

**shadcn/ui se evaluó y se descartó (jul 2026).** Se probó instalar el bloque
`@efferd/dashboard-3` en la rama `shadcn-dashboard-3`, ya borrada. Qué se aprendió,
por si se vuelve a plantear:
- `shadcn init` **no borra** `globals.css`, añade un `@theme inline` al final —
  pero ese bloque **redefine `--color-chart-1..5`** apuntando a grises de croma 0,
  y como va después, **gana por cascada**: los cuatro gráficos saldrían en escala
  de grises, justo lo que prohíbe la nota de accesibilidad de este mismo archivo.
- El init también inyecta **Geist** en `layout.tsx` con `variable: '--font-sans'`,
  que pisa a Lato **en toda la web pública**, no solo en el panel.
- En Windows el sistema de ficheros es *case-insensitive*: el `button.tsx` de
  shadcn **colisiona con `ui/Button.tsx`**, el botón de marca con sheen y ripple.
- El bloque en sí era un panel de **soporte técnico** (CSAT, tiempo de primera
  respuesta) y su rejilla era un `sm:grid-cols-2 lg:grid-cols-4` — más simple que
  este bento. De él solo se aprovecharon dos ideas, reescritas a mano con los
  tokens de marca: `Variacion` y la lista a sangre.

**Paleta de gráficos ≠ paleta de marca.** El verde `#284435` y el dorado
`#BE9B69` **fallan** como colores de datos (validado con el verificador de
accesibilidad): son tan apagados que se leen como gris y no se distinguen entre sí
en daltonismo. Los colores de datos viven en `globals.css` como
`--color-chart-1..4` (`#31875C`, `#C68F28`, `#C24A24`, `#8B4A8F`) y pasan las seis
comprobaciones sobre fondo arena. Restricciones que arrastran:
- **máximo 4 series** por gráfico (una 5ª se agrupa en "Otros", no se inventa color);
- el dorado queda en 2.64:1 → **siempre etiqueta visible + tabla de datos**;
- se asignan **en orden fijo**, nunca cíclico;
- `--color-estado-*` (ok/aviso/grave) están **reservados** y no se usan como serie.

**Matiz para las tarjetas oscuras.** Todo lo anterior se midió sobre **fondo arena**
y como colores para **distinguir series entre sí**. Sobre `verde-900` y con **una
sola serie** no se cumple ninguna de las dos cosas: no hay pares que separar, así
que el color no codifica categoría — solo tiene que verse. Ahí sí vale el dorado de
marca: `dorado-light` da **7.79:1** sobre verde-900, frente a los **3.21:1** del
`chart-1`, que además es verde sobre verde. La tabla de datos se sigue exigiendo.
Implementado en la constante `PALETA` de `charts/LineChart.tsx` (prop `tono`), que
**solo cambia colores, nunca la geometría**. Los estados tienen su par claro para
fondo oscuro: `--color-estado-ok-claro` / `--color-estado-grave-claro`.

Build y lint verificados. Nueve rutas: las ocho anteriores más `/admin/clases`.
(Desde oct 2026 todo `/admin` es `ƒ`, dinámico, por la sesión.)

## Mobile-first (dispositivo principal de los usuarios)

El móvil es el dispositivo principal → cada cambio se valida primero en móvil.
Convenciones ya aplicadas: alturas de hero con `min-h-[100svh]` (no `100vh`, evita el salto
por la barra del navegador); objetivos táctiles ≥ 44px; CTAs a ancho completo en móvil;
todos los efectos respetan `prefers-reduced-motion`.

**Todo el contenido va CENTRADO en móvil** y pasa a alineación izquierda solo cuando la
sección abre a varias columnas (patrón `text-center <bp>:text-left`, con
`mx-auto <bp>:mx-0` en los bloques con `max-w-*` y `items-center <bp>:items-start` en los
flex). Breakpoint por sección: hero `sm`, tarjetas de pilares y footer `md`, resto `lg`.
Excepción deliberada: las **etiquetas y campos de formulario siguen alineados a la
izquierda** (legibilidad); solo se centra su encabezado.


## 7. Estado del proyecto (actualizado 2 oct 2026)

> Esta sección sustituye a las antiguas «Fases» y «Qué está construido» de jul
> 2026, que daban el panel por «solo UI con datos de ejemplo». Desde oct 2026
> el panel trabaja contra **Supabase** de verdad. El detalle de cada pantalla
> está en §6; aquí va la foto de conjunto.

### Dónde vive cada cosa

| Pieza | Dónde |
|---|---|
| Código | `github.com/Jhonbic/Reforme-studio-pilates`, rama `main` |
| Web | Vercel, **https://www.reformestudiopilates.com** (y `reforme-studio-pilates.vercel.app`); push a `main` → despliegue |
| Base de datos y cuentas | Supabase, proyecto **`ngjybazethrflxtuyhhx`** («PilatesReforme»). Desde el 24 oct 2026 está en la **organización del estudio** (cuenta de Google de Reforme, org `pxgyxdevjqhpzfskjwpm`), transferido desde la de `jhonespa123@gmail.com`, que sigue como miembro. Misma URL, claves, datos y cron: no hubo que tocar Vercel. Antes, `gdmxiqvmtegusevkqtgt`: ver «Mudanza de proyecto» |
| Entorno local | `npx supabase start` (Docker) + `npm run dev`. Ver `docs/BASE_DE_DATOS.md` |
| Esquema | `supabase/migrations/` — todas aplicadas en producción (las últimas, `20261108120000_mi_historial` a `20261108150000_campana_planes`, el 8 nov 2026 con `supabase db push`, justo antes del push; copia previa en `../respaldo-reforme-ngjy-2026-11-08-area-cliente/`) |

### Variables de entorno

| Variable | Para qué | Dónde |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | URL del proyecto | `.env.local` y Vercel |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Clave pública (RLS manda) | `.env.local` y Vercel |
| `SUPABASE_SERVICE_ROLE_KEY` | Crear cuentas: registro de clientes, alta de miembros, contraseñas temporales y quitar la marca de «debe cambiarla» | `.env.local` · Vercel (Secret; confirmado por el usuario el 7 nov 2026) |
| `NEXT_PUBLIC_SITE_URL` | Opcional. URL pública para `sitemap`, `robots` y la imagen al compartir | Sin ella: `https://www.reformestudiopilates.com` (`src/lib/sitio.ts`) |

`SUPABASE_SERVICE_ROLE_KEY` se salta toda la seguridad de la base: nunca con
prefijo `NEXT_PUBLIC_`. Solo la lee `src/lib/supabase/admin.ts` (`server-only`).

### Qué está construido

| Ruta | Lee de | Guarda | Quién |
|---|---|---|---|
| `/` | — | — | Público. Landing completa, con imagen para compartir (`opengraph-image.tsx`) |
| `/robots.txt`, `/sitemap.xml` | — | — | Público. Fuera `/admin` y `/mi-cuenta` |
| `/login` | Supabase Auth | Sesión | Público. Equipo → `/admin`, clientes → `/mi-cuenta` |
| `/registro` | — | cuenta + ficha de cliente | Público (necesita `SUPABASE_SERVICE_ROLE_KEY`) |
| `/mi-cuenta` | Supabase (RLS del cliente) | reservar, cancelar, contraseña | Clientes con cuenta |
| `/admin` | Supabase | — | Equipo. Dinero solo Administración |
| `/admin/usuarios` (Clientes) | Supabase | — | Equipo. Filtros, paginación, CSV |
| `/admin/usuarios` (Equipo) | Supabase | alta de miembro (con su cuenta y temporal), rol, nueva temporal, desactivar/reactivar perfil | Gestión: solo Administración |
| `/cambiar-contrasena` | Supabase Auth | contraseña propia tras una temporal | Quien entró con una temporal (equipo o cliente) |
| `/admin/usuarios/nuevo` | Supabase | alta de cliente (sin plan) | Administración y Recepción |
| `/admin/usuarios/[id]` | Supabase | asignar plan y cobrar / renovar · acceso web | Administración y Recepción |
| `/admin/clases` | Supabase | programar, editar, cancelar, eliminar; apuntar y quitar reservas | Cambios: Administración y Recepción |
| `/admin/planes` | Supabase | crear, editar, retirar, borrar | Cambios: solo Administración |
| `/admin/finanzas` | Supabase | registrar gasto con comprobante | Solo Administración |
| `/admin/estadisticas` | Supabase | — | Solo Administración. Copia de `admingymdemo` + bloque de clases |
| `/admin/configuracion` → Mi perfil | Sesión | cambiar contraseña, cerrar sesión | Todo el equipo (lo del estudio, solo Administración) |

Todas las escrituras son **server actions** en `src/lib/admin/acciones.ts` (y
`src/lib/auth/acciones.ts` para entrar y salir). Cada una vuelve a validar los
datos y el rol en el servidor, y RLS lo vuelve a impedir en la base.

### El plan por pasos (oct 2026)

**Fase A — Autenticación** 
1. Login real, `proxy.ts` protege `/admin`, perfil obligatorio. Registrarse
   ya no da acceso (antes daba rol de Recepción a cualquiera).
2. Publicado: variables en Vercel, cuenta de administración en el remoto.

**Fase B — El panel lee datos reales** 
3. Usuarios (clientes y ficha). Semilla reducida a 20 clientes.
4. Finanzas (rediseño con la estructura de JainSportBox) y Planes.
5. Dashboard. Se borró de `mock.ts` todo lo que ya no se leía.

**Fase C — El panel guarda** 
6. Alta de cliente. Nuevo estado «Sin plan».
7. Gastos con comprobante · CRUD de planes · asignar plan y cobrar.
8. Equipo: dar y quitar acceso, roles, contraseñas.

**Fase D — Clases y clientes** ⏳
9. Tablas `clases` y `reservas`; la agenda guarda, usa el equipo real, y
   el mostrador apunta y quita reservas.
10. `/registro` real, `/mi-cuenta`, reservar y cancelar (reglas en la
    base), acceso web desde recepción.
11. Calidad: Vitest (37) + pgTAP (20) + CI en GitHub Actions, `robots`,
    `sitemap`, imagen para compartir, rejilla validada de 390 a 1920.

**El plan de 11 pasos está completo.** Lo que queda está en §8.

### Mudanza de proyecto de Supabase (2 oct 2026)

La web nació contra `gdmxiqvmtegusevkqtgt`, pero el proyecto del estudio es
**`ngjybazethrflxtuyhhx`** («PilatesReforme»), en otra cuenta de Supabase
(decisión del usuario). Se mudó así:

- `ngjy…` tenía **otro esquema**: el de la rama `recuperar-contrasena`
  (commit `15068f2` de Jhonbic, 30 sep), sin `perfiles` y con el acceso
  colgando de `equipo`, y sin las 8 migraciones de oct. **No tenía datos**
  (0 clientes, 0 planes) y solo una cuenta (`jhonespa123`). Se vació el
  esquema `public` y se aplicaron las 12 migraciones de `main`.
- Se copiaron **todos** los datos de `gdmx…`: cuentas (con sus contraseñas),
  clientes, planes, membresías, pagos, gastos, presupuestos, equipo, clases y
  reservas. Sin sesiones ni tokens: no valen con otro proyecto. Recuentos
  idénticos (20 · 4 · 22 · 22 · 5 · 5 · 207 · 749; pagos 7.365.000).
- **Dos cuentas de Administración**: `jhonlespa12@gmail.com` (la de `gdmx…`)
  y `jhonespa123@gmail.com` (la que ya había en `ngjy…`).
- Copias de seguridad de los dos proyectos **fuera del repo** (tienen datos
  personales y contraseñas cifradas):
  `../respaldo-reforme-gdmx-2026-10-02/` y `../respaldo-reforme-ngjy-2026-10-02/`.
- `gdmx…` se queda intacto como respaldo. Borrarlo cuando todo esté probado.
- La rama `recuperar-contrasena` se quedó sin base que case con ella. Si se
  quiere algo de ahí (la recuperación de contraseña está en pendientes), hay
  que traerlo a `main` adaptado al esquema de `main`.

### Arreglos que salieron por el camino

Problemas encontrados al conectar cada pantalla; quedan aquí porque son fáciles
de repetir:

- **Registro abierto** → cualquiera con la clave pública se creaba una cuenta
  con rol de Recepción y leía los clientes. Cerrado (`20261001120000`).
- **Base de datos en UTC** → desde las 19:00 de Colombia `current_date` daba
  mañana (altas, vencimientos, «pago no futuro»). Pasada a `America/Bogota`
  (`20261001130000`). En la app, «hoy» es `hoyEnBogota()`.
- **Teléfonos** → el alta los mandaba formateados («+57 …») y la base solo
  acepta 10 dígitos: ningún alta habría entrado.
- **Cliente sin plan salía «Activa»** → nuevo estado «Sin plan».
- **Todo cliente nuevo salía «Inactiva»** (no hay registro de asistencias) →
  los 30 días cuentan desde la última visita o desde el pago.
- **Funciones nuevas ejecutables por la clave pública** → Supabase concede
  EXECUTE a `anon` por nombre; hay que revocárselo a `public` **y** a `anon`.
- **Borrar un plan** → la base no deja borrar uno que alguien contrató; el
  diálogo ofrece «Marcar como no se vende».
- **Server actions cortan en 1 MB** → `bodySizeLimit: "4mb"` para los
  comprobantes (Vercel corta en 4,5 MB).
- **Next.js 16.2.11 con fallos críticos publicados** (oct 2026: ejecución
  remota de código en `next/og` y en la optimización de imágenes, que esta
  web usa) → 16.4.0. `npm audit --omit=dev`: 0 vulnerabilidades. Lo que queda
  en `npm audit` a secas es del lint (`eslint-config-next`) y no llega a
  producción.
  **22 oct 2026: otra vez** — 16.0–16.4.0 con ejecución remota de código en
  la optimización de imágenes con SVG (GHSA-2464-fhr4-w9xw) y caída por
  server actions (GHSA-p3m5-59mp-jv5r) → **16.4.2**. `next build` lo detectó
  solo y se paró con un `SecurityFatalError` (al reintentar sigue). Si vuelve
  a pasar: `npm audit --omit=dev` y subir a la versión de parche.
- **Cabeceras de seguridad** en `next.config.ts` para todas las rutas: CSP
  mínimo (`frame-ancestors 'none'`, `object-src`, `base-uri`, `form-action`),
  `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy` y `Permissions-Policy`
  sin cámara, micrófono ni ubicación; sin `X-Powered-By`. El CSP **no
  lleva `script-src`**: haría falta un nonce en cada página. Si se añade,
  probar el mapa de la portada, las fuentes y la imagen para compartir.
- **Registro protegido contra robots** (migración `20261014120000`), sin
  servicios externos (un CAPTCHA pide cuenta y claves):
  - **Campo trampa** invisible (fuera de pantalla, sin tabulación,
    `aria-hidden`): si llega con texto, no se registra.
  - **Tiempo mínimo**: enviado a menos de 3 s de abrir el formulario, no.
  - **Límite por conexión**: 10 intentos por hora desde la misma IP y 60 en
    total (tabla `intentos_registro`). Se guarda el **hash** de la IP, no la
    IP, y las filas se borran al día. RLS sin políticas: solo el servidor
    (`service_role`). Se cuenta ANTES de mirar si el documento existe, así
    tampoco sirve para averiguar en bucle quién es cliente.
  - El mensaje a un robot es genérico («No se pudo completar el
    registro…»): no le dice qué lo delató. Si la tabla fallara, deja pasar
    (y lo registra): la protección no puede cerrar el registro.
  - Si algún día hay spam de verdad, el siguiente escalón es Cloudflare
    Turnstile (gratis; necesita sus dos claves en Vercel).
- **Pantalla de carga al cambiar de módulo** (feedback del usuario: «da la
  sensación de que se queda pegado»). `loading.tsx` en cada ruta de `/admin`
  y en `/mi-cuenta`, todos con `components/admin/CargandoPanel.tsx`: barra
  dorada que avanza arriba + esqueleto de tarjetas + «Cargando…» para
  lectores de pantalla. Sale con **150 ms de retraso** para no parpadear en
  las cargas rápidas, y quieta con `prefers-reduced-motion`. El menú marca la
  sección nueva al instante y el botón pulsado lleva un punto que late
  (`useLinkStatus`) por si la ruta no estaba precargada. Un `loading.tsx`
  por carpeta, no solo en `/admin`: sin él, entrar en una ruta anidada (la
  ficha de un cliente) se quedaba esperando sin pantalla de carga.
  Comprobado con la red ralentizada: la carga sale a los 50–230 ms.

## 8. Pendientes

### Lo que tiene que hacer alguien (no es código)

> **23 oct 2026 — producción vaciada para presentar** (decisión del
> usuario). Se borraron todos los clientes, membresías, pagos, reservas,
> clases, gastos, presupuestos, el equipo de ejemplo y TODAS las cuentas
> (también las `prueba-*@reforme.local`). Queda **una sola cuenta,
> `reformestudiopilates@gmail.com` (Administración)**, creada con contraseña
> temporal: al entrar pide elegir la propia. Se conservan los 9 planes
> reales, las dos salas (8 personas) y las horas del estudio (L–V 07–10 y
> 15–19, sábado 08–15; apagadas y sin instructora). Sobraba una franja suelta
> de lunes a las 05:00 y se quitó. Copia previa en
> `../respaldo-reforme-ngjy-2026-10-23-limpieza/` (fuera del repo: tiene
> datos personales). Siguiente paso del estudio: dar de alta al equipo real
> y programar las clases desde la agenda. Varios pendientes de abajo sobre
> datos de ejemplo quedan resueltos con esto.


- [ ] **Aplicar `20261214120000_renovar_empieza_hoy` en producción** (`supabase
      db push`) a la vez que el push a `main`. Sin ella las ventas siguen
      funcionando pero se ponen en cola como antes, y «Cuando acabe el
      actual» falla con «la función no existe».
- [ ] **Aplicar `20261209120000_planes_publicos` en producción** (`supabase
      db push`) a la vez que el push a `main`. Sin ella la portada no se rompe:
      solo no enseña los planes y registra el error.
- [ ] **Vercel: las TRES variables de Supabase del proyecto `ngjy…`**
      (`NEXT_PUBLIC_SUPABASE_URL` = `https://ngjybazethrflxtuyhhx.supabase.co`,
      la `anon` y la `service_role` de ese proyecto) y Redeploy. Con la URL de
      un proyecto y una clave de otro, Supabase responde «Invalid API key».
- [ ] **Borrar el proyecto `gdmxiqvmtegusevkqtgt`** cuando producción esté
      probada contra `ngjy…`.
- [x] ~~**Añadir `SUPABASE_SERVICE_ROLE_KEY` en Vercel**~~ — ya estaba, con el
      valor correcto (comprobado por el usuario, 7 nov 2026). Debe estar en
      Production y Preview, como *Secret*, y con un despliegue posterior. Antes: **Sin ella, en producción no funcionan ni el registro
      de clientes, ni el alta de miembros, ni las contraseñas temporales (equipo y «Crear contraseña web»), ni el cambio obligatorio al primer inicio.** Valor: Supabase → Project
      Settings → API → `service_role`.
- [ ] **Cambiar la contraseña de la cuenta de administración** del remoto: la
      temporal se compartió por chat. Configuración → Mi perfil → «Cambiar contraseña».
- [ ] **Quitar el equipo de ejemplo del remoto** (Juliana Cardona, Daniela
      Ospina, Mariana Restrepo, Carolina Muñoz, Alejandra Torres) y añadir al
      equipo real. Si se les da acceso, se crean cuentas con correos falsos.
- [ ] **Cuando el estudio tenga datos reales**, decidir qué hacer con los 20
      clientes de ejemplo (`supabase/seed.sql`). La semilla **no** se debe volver
      a lanzar contra el remoto con datos reales: empieza con un `truncate`.
- [x] ~~Planes reales~~ — cargados en producción el 6 oct 2026 (imágenes del
      estudio), todos de **30 días**: Mat (Inicio 4 · Origen 8 · Armonía 12),
      Reformer (Esencia 4 · Equilibrio 8 · Evolución 12) y Fusión (Inicio
      4+4 $470.000 · Esencial 8+4 $580.000 · Equilibrio 12+4 $680.000, precios
      del 8 oct 2026; `clases_incluidas` = el total). Las membresías ya
      vendidas conservan el precio con el que se vendieron. Fusión Evolución
      (16+4) se cargó y se borró el mismo día a petición del usuario.
      La modalidad va en la descripción hasta que exista el campo. Los 4 de
      ejemplo se borraron y sus 23 membresías pasaron a planes reales
      (Clase suelta → Inicio, Mensual → Origen, Pack 10 → Equilibrio,
      Trimestral → Fusión Esencial). Copia previa en
      `../respaldo-reforme-ngjy-2026-10-06-planes/`. `supabase/seed.sql`
      sigue sembrando los planes de ejemplo en LOCAL.
      **Ese traspaso dejó membresías incoherentes**: conservaron la
      duración y el precio del plan viejo (90 días en Fusión Esencial, 60 en
      Equilibrio, **1 día** en Inicio) con las clases de un plan de 30. El 9
      oct 2026 se **borraron todos los clientes de producción** (21, con sus
      membresías, pagos, reservas y 4 cuentas web; copia en JSON en
      `../respaldo-reforme-ngjy-2026-10-09-clientes/`) y se crearon tres de
      prueba con `registrar_membresia`: «Prueba Mat» (Origen), «Prueba
      Reformer» (Equilibrio) y «Prueba Fusión» (Fusión Esencial), documentos
      9000000001–3. Salen con 30 días, sus clases y el pago completo; al
      reservar descuentan de la modalidad correcta y la otra la rechazan
      (probado en una transacción deshecha). Borrarlos cuando haya clientes
      reales.
- [ ] **Confirmar con el estudio las modalidades de clase** (`tipo_clase`:
      Reformer · Mat · Privada, ahora un enum de la base) y los cupos de
      `catalogos.ts`. Reformer y Mat están confirmadas por sus planes;
      «Privada» sigue siendo una suposición.
- [ ] **Armar el horario real** desde la agenda: pulsar cada hora libre y
      crear la clase con «todos los lunes…» (antes, dar de alta al equipo
      real). Ver «Clases semanales desde la agenda».
      **9 oct 2026: agenda vacía otra vez** (decisión del usuario): se
      borraron las 57 clases que quedaban y se apagaron las 8 franjas
      encendidas (sin instructora), para que el cron no las vuelva a crear.
      Copia en `../respaldo-reforme-ngjy-2026-10-09-clases/`.
- [ ] **`public/terminos-y-condiciones.pdf`** no existe: el alta de cliente
      enlaza ahí → 404 en un documento legal. Lo aporta el estudio.

### Contenido que falta aportar

- [ ] Fotos reales del estudio (hoy solo hay logo y degradados).
- [x] ~~Favicon real~~ — con el isotipo (23 oct 2026).
- [ ] SVG oficial del logo. El PNG solo está en el hero; Navbar, Footer y
      AuthShell usan el isotipo recreado a mano (`Logo.tsx`).
- [ ] Destino para los `href="#"`: «¿Olvidaste tu contraseña?» en `/login`, y
      términos y privacidad en `/registro`.

### Lo que pide el estudio y falta (su lista de 10 módulos, oct 2026)

El estudio mandó una tabla de módulos (Dashboard, Clientes, Valoración física,
Planes, Reservas, Asistencia, Notificaciones, Financiero, Instructores,
Configuración). Lo que falta, por módulo:

1. ~~**Dashboard**: meta de 60 clientes, ingresos del mes y pagos
   pendientes~~ (hecho, «Meta, ingresos y pagos pendientes»).
2. **Clientes**: historial de planes, reservas, asistencias y pagos en la
   ficha; clases compradas / usadas / disponibles.
3. **Valoración física** (sección de la ficha): todo — valoración inicial
   (peso, estatura, IMC, % grasa, masa muscular…), seguimientos, quién la
   hizo, evolución en tabla o gráfica. Solo usuarios autorizados.
4. **Planes**: ~~modalidad y descuento al reservar~~ (hecho, «Clases por
   plan»). Las salas que permite cada plan salen de su modalidad.
5. **Reservas**: ~~reservar solo lo que permite el plan~~, ~~salas~~, ~~lista
   de espera y reprogramar~~ (hecho).
6. **Asistencia**: ~~marcar asistió / no vino e historial~~ (hecho,
   «Asistencia»); falta la política de cancelación configurable.
7. **Notificaciones automáticas** (WhatsApp y/o correo): ~~que el equipo se
   entere de reservas y cancelaciones~~ (hecho en la web, «Actividad de
   reservas»); al cliente, todo: confirmación de
   reserva, recordatorio de clase, cancelaciones, plan por vencer o vencido,
   pocas clases. Personalizables.
8. **Financiero**: ~~Daviplata y «otros»~~, ~~pagos pendientes y abonos~~
   (hechos); falta ventas y la cartera vencida en Finanzas.
9. **Instructores**: salas e historial completo de clases dictadas.
10. **Configuración**: ~~salas, horario semanal, cupos, política de
    cancelación y días no laborables~~ (hecho, «Configuración»).

**La base de casi todo es el sistema de clases por plan** (modalidad +
bolsas de clases + descuento al reservar/asistir): de él dependen 2, 4, 5 y 6
y el aviso de «pocas clases» del 7.

### Funcionalidad pendiente (pasos 9–11 y más)

- [x] ~~Agenda de clases en la base~~ — hecho en el paso 9 (ver §6, Clases).
- [x] ~~Plantilla semanal del horario~~ — «Horario semanal» (ver §6).
- [x] ~~Días festivos~~ — «Días cerrados» en Configuración.
- [ ] **Vista «Hoy» para pasar lista** (las clases del día con su gente y
      los botones de asistencia, en una pantalla) y, para la instructora,
      «Mis clases» como entrada.
- [ ] **Avisar a quien tenía reservada una clase cancelada**: hoy hay que
      llamar a mano (la lista está en «Quién reservó»).
- [x] ~~Registro de asistencias~~ — hecho (ver §6, Asistencia).
- [ ] **Asistencia en Estadísticas**: tasa de «reserva y no viene» por
      cliente y por horario. Esperar unas semanas de marcas reales.
- [x] ~~`/registro` real y área de cliente~~ — hecho en el paso 10.
- [x] ~~Registro sin protección contra spam~~ — campo trampa, tiempo mínimo
      y límite por IP (ver §7, «Arreglos que salieron por el camino»).
- [ ] **Verificar el correo** al registrarse: necesita SMTP propio en
      Supabase. Con él se podría enlazar sola una cédula existente.
- [ ] **Quitar el acceso web** a un cliente (hoy solo se da o se cambia la
      contraseña). La lista de espera ya existe (paso 5).
- [ ] **Recuperar contraseña** desde `/login`. Necesita SMTP propio en Supabase
      (el gratuito solo envía a los miembros del proyecto de Supabase).
- [x] ~~Ficha del cliente: editar datos y dar de baja~~ — hecho (ver §6,
      «Editar datos y dar de baja»).
- [x] ~~Ficha del cliente: historial de membresías~~ — «Historial de planes»
      (18 oct 2026), con lo pagado y lo que debe de cada una.
- [ ] **Ficha del cliente: detalle de cada pago** (fecha y método de cada
      abono): hoy se ve en Finanzas.
- [ ] **Borrar un gasto** (la base lo permite a Administración; no hay botón) y
      **devoluciones** (los pagos no se editan ni se borran, por diseño).
- [ ] **Presupuestos**: se leen en Finanzas pero no hay pantalla para
      editarlos; hoy solo los mete la semilla.
- [ ] **Dashboard: pestaña «Enviados»** como en JainSportBox (a quién ya se le
      recordó la renovación o se le felicitó). Necesita una tabla.
- [ ] **Copiar JainSportBox en el resto del panel** (el dashboard ya está,
      oct 2026): ficha del cliente completa, acciones en la fila de
      Usuarios, menú agrupado y títulos con descripción.
- [ ] **Género del cliente** en el alta y el registro, si se quiere el bloque
      «Género» de Estadísticas como en la demo.
- [x] ~~Notificaciones de la campana~~ — la campana se quitó (18 oct 2026,
      decisión del usuario). Las notificaciones al CLIENTE (WhatsApp/correo)
      siguen pendientes en la lista del estudio.

### Calidad

- [x] ~~Cero tests y cero CI~~ — paso 11: Vitest, pgTAP y GitHub Actions.
- [ ] **Tests de navegador (Playwright) en la CI**: login, alta, reservar.
      Hoy se prueban a mano.
- [x] ~~Rejilla bento sin validar a 768 y 1920~~ — validada de 390 a 1920:
      sin scroll horizontal ni gráficos estirados. Arreglado por el camino: a
      768 px la cifra «−$ 10.800.000» se salía de su tarjeta (tres por fila);
      ahora la letra sigue al ancho entre 24 y 36 px (`StatTile`).
- [x] ~~Sin `robots`, `sitemap` ni imagen Open Graph~~ — hechos. La imagen
      usa el logo oficial, Cormorant y Lato (`assets/fonts/`, OFL).
- [x] ~~Dominio propio~~ — conectado el 23 oct 2026 (ver §3, Despliegue).
- [ ] **Pasar el dominio a una cuenta del estudio** (hoy en la Hostinger del
      desarrollador anterior) y anotar la fecha de vencimiento.
- [ ] **Supabase → Authentication → URL Configuration**: Site URL
      `https://www.reformestudiopilates.com` y añadirla a Redirect URLs.
- [x] ~~Tres «hoy» distintos~~ — `getHoy()` desapareció en el paso 9. Quedan
      `hoyEnBogota()` / `horaEnBogota()` (servidor) y `hoyLocalIso()`
      (formularios en el navegador).
