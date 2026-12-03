# Pedimesa — guía del proyecto para el equipo (y para Claude)

> Claude Code lee este archivo solo al abrir el repositorio. Si trabajas en otro chat de Claude, pégale este documento al empezar.
> Idioma del equipo: **español** (tuteo). Los nombres en el código también van en español.

## Qué es

Pedimesa es una aplicación para bares y restaurantes, hecha por **InnovaSites**. Cada local tiene:
- una **carta QR** en cada mesa, que el cliente abre en su móvil;
- un **panel** para el dueño, los camareros y la cocina, donde se toman y siguen los pedidos.

Nosotros (InnovaSites) administramos todos los locales desde el **panel de superadmin**.

- Sitio en producción: https://mannered-midnightblue-toad-03.hostingersite.com
- Repositorio: `innovasites3-debug/Pedimesa` (rama `main`)
- Hosting: Hostinger, como aplicación Node.js. **Cada push a `main` se publica automáticamente.**

## Tecnología

- Next.js 16.5 (App Router, JavaScript sin TypeScript), React 19 y *server actions*.
- MySQL mediante `mysql2` (ver `lib/db.js`). **No usa ORM:** el SQL va escrito a mano y con parámetros `?`.
- `qrcode` genera los QR de las mesas. `web-push` envía las notificaciones push; impórtalo **solo con imports con nombre**, porque el import por defecto rompe la compilación.
- Fuentes con `@fontsource`: Inter (paneles), Oswald y Space Mono (marca InnovaSites).
- Tests con `node:test` en `test/*.test.mjs`.
- Node 22 o superior.

```bash
npm install
npm run dev      # desarrollo
npm run build    # usa webpack (next build --webpack); Turbopack NO funciona en Hostinger
npm test         # pruebas unitarias
```

## Configuración (variables de entorno)

Copia `.env.example` a `.env.local` en local. En producción, las variables se ponen en **hPanel → sitio → configuración de la app Node.js**.

| Variable | Para qué |
|---|---|
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | Conexión a MySQL (en Hostinger, la base creada en hPanel → Bases de datos) |
| `SETUP_TOKEN` | Clave larga que solo sirve para crear el primer superadmin en `/instalar` |
| `APP_URL` | Opcional: URL pública del sitio (enlaces de los QR y notificaciones push). Si falta, se deduce del dominio |

**Nunca subas contraseñas ni claves al repositorio.** Las claves VAPID de las notificaciones push se generan solas y se guardan en la tabla `ajustes`.

**Base de datos:** no hace falta crear tablas a mano. Al arrancar, `instrumentation.js` llama a `lib/arranque.js`, que ejecuta `lib/esquema.js` (`CREATE TABLE IF NOT EXISTS …`). En los registros debe aparecer `Base de datos lista`. Para añadir una columna o una tabla, edita `lib/esquema.js` de forma idempotente.

Tablas: `planes`, `locales`, `usuarios`, `sesiones`, `intentos_login`, `categorias`, `productos`, `variantes`, `fotos`, `mesas`, `pedidos`, `pedido_items`, `avisos`, `marcas`, `local_funciones`, `ajustes`, `suscripciones`.

## Roles y paneles — ⚠️ no mezclarlos

| Rol | Dónde entra | Qué ve |
|---|---|---|
| `superadmin` (InnovaSites) | `/admin` | **Solo la plataforma:** locales, planes, estados de membresía, pruebas e informes. **Nunca datos del negocio de un local** (ventas, pedidos, mesas ocupadas). Esta regla la pidió expresamente el dueño del proyecto. |
| `dueno` | `/panel` | Todo lo de su local: pedidos, mesas, menú, equipo y reportes (los reportes solo si la función está activa) |
| `mozo` (camarero) | `/panel` | Pedidos, mesas, toma de pedidos y avisos de mesa |
| `cocina` | `/panel` | Una vista de cocina: columnas «Por preparar» y «En preparación», sin precios, con los botones Empezar y Listo |

Cómo funciona un pedido:
1. El cliente escanea el QR (`/m/[token]`), ve la carta y puede **llamar al camarero** o **pedir la cuenta**.
2. El **camarero toma el pedido** en el panel (`/panel/mesas/[id]`) y lo envía a cocina.
3. Estados del pedido: `nuevo → preparacion → entregado → cobrado` (o `cancelado`). Las reglas de quién puede cambiar cada estado están en `lib/pedidos.js`.
4. Cuando llega un pedido o un aviso, el panel suena y se envía una notificación push con el botón «Atendida».

Más reglas de negocio:
- El plan fija el máximo de mesas y de usuarios del local. **Cambiar el plan no toca las mesas que ya existen.**
- Cada producto admite como máximo 5 fotos JPEG de hasta 800 KB.
- Estados de un local: `prueba`, `activa`, `pago_pendiente`, `suspendida` y `cancelada`. Los locales suspendidos o cancelados no pueden entrar.
- La zona horaria es Bogotá. `prueba_hasta` se guarda en UTC; el final de un día elegido se calcula como `DATE_ADD(fecha, INTERVAL 104399 SECOND)`.

## Mapa del código

- `app/admin/…`: panel de superadmin con la marca InnovaSites (`app/innova.css`, `app/innova.js`). Incluye `page.js` (resumen), `locales/` (lista con filtros y CSV), `locales/nuevo/` (alta en 3 pasos, que muestra la contraseña temporal), `locales/[id]/` (ficha del local: membresía, equipo, logo, colores y funciones) e `informes/`.
- `app/panel/…`: panel de cada local. Incluye `page.js` y `tablero.js` (pedidos en vivo), `mesas/` (mapa, QR imprimibles y toma de pedido), `menu/` (productos y fotos), `equipo/` y `reportes/`. Los estilos están en `app/panel/panel.css`.
- `app/m/[token]/`: la carta pública de cada mesa.
- `app/vidrio.css`: el estilo «Liquid Glass» oscuro que comparten los dos paneles. Las variables que dependen de `--principal` se declaran en el elemento `.vidrio`, no en `html`.
- `app/piezas.js`: componentes comunes (`Cabecera`, `Cifra`, `Barras`). `app/marco.js` es la barra lateral.
- `app/acciones*.js`: *server actions*. `acciones.js` cubre la sesión, el superadmin y la creación de locales; `acciones-local.js`, el panel del local; `acciones-cliente.js`, la carta.
- `app/api/panel/route.js`: datos en vivo del panel (sondeo desde `app/panel/vigilante.js`).
- `lib/`:
  - `db.js`: conexión a MySQL.
  - `esquema.js`: tablas.
  - `sesion.js`: cookie `sesion`, válida 7 días, guardada como hash SHA-256.
  - `claves.js`: contraseñas y tokens.
  - `pedidos.js`: reglas de pedidos.
  - `plataforma.js`: consultas del superadmin.
  - `marca.js`: colores y logo de cada local.
  - `notificar.js`: notificaciones push.

## Trampas conocidas

- **Intercalación de MySQL:** nunca compares dos parámetros o literales entre sí en SQL (por ejemplo `? = ''`), porque da el error *Illegal mix of collations*. Construye el `WHERE` de forma dinámica, como en `filtroLocales` de `lib/plataforma.js`.
- En un `git push` desde Windows puede salir el error `Filename too long` del *repack*. Es inofensivo si después aparece `main -> main`.
- Para revisar una publicación:
  1. El id de compilación del HTML de `/login` cambia cuando termina el despliegue.
  2. Las rutas privadas responden `307` sin sesión, y `/api/panel` responde `401`.
  3. Revisa hPanel → el sitio → **Registros de tiempo de ejecución**.

## Forma de trabajar

- Commits pequeños, con el mensaje en español. Prueba antes de subir: `npm test` y `npm run build`.
- Lo que se sube a `main` sale publicado al momento, así que no subas nada roto.
- Para probar el diseño sin MySQL hemos usado un `lib/db.js` falso y temporal. **Nunca lo subas.** Restáuralo con `git checkout lib/db.js`.

## Pendientes (por orden de prioridad aproximado)

1. **Probar con datos reales** lo que solo se ha probado con datos falsos: enviar pedidos, cambiar estados, subir fotos, crear personal, crear un local y guardar la membresía.
2. **Personalización avanzada de cada local:** hoy, cambiar los colores en la ficha solo afecta a la barra lateral y a algunos acentos, y al dueño del proyecto no le gusta cómo queda. Queremos que el tema del local lo tiña todo (fondo, tarjetas, botones, etiquetas) y que se pueda elegir tipografía, modo claro u oscuro, temas predefinidos y ver una vista previa en vivo. Antes de construirlo, hay que preguntar qué quiere poder personalizar.
3. Ideas a futuro:
   - precios de los planes y cobro mensual;
   - vencimiento automático de las pruebas;
   - reenviar la contraseña temporal;
   - más administradores de InnovaSites;
   - varias sucursales;
   - dominio propio para cada local;
   - imprimir comandas.
