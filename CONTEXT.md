# CONTEXT — JuegosDLE

Estado y arquitectura del proyecto, para retomarlo sin releer todo. Última actualización: 2026-12-12.

## Qué es
Suite de juegos de adivinanza estilo Wordle ("-dle"), en español, hechos en México. Sitio estático en **juegosdle.app**, gratis, sin cuentas; el progreso vive en `localStorage`. Se monetiza con **Google AdSense** (cuenta `ca-pub-3926981460438591`, **en revisión** desde dic 2026).
Autor: Daniel García. Contacto público: ver `Motor/configuracion/sitio.ts`.

| Juego | Ruta | Motor | Estado |
|---|---|---|---|
| Simidle (precio en MXN de productos de farmacia) | `/simidle` | `price-dle` | activo |
| Metrodle (estaciones del Metro CDMX) | `/metrodle` | `attribute-dle` | activo |
| Medicdle, 3Bdle | — | — | `coming-soon` (solo en config) |

## Estructura
```
Motor/                  App Astro 5 + React 19 + Tailwind 4 (se despliega desde Motor/dist)
  configuracion/        juegos.ts (registro de juegos), sitio.ts (dominio, email, AdSense, fechas),
                        types.ts, loadCatalog.ts (carga catálogos JSON)
  src/layouts/          BaseLayout (head, footer, bloque "Más juegos"), InfoPage (páginas de texto)
  src/pages/            index (portal), simidle, metrodle, acerca, contacto, guia-metro,
                        guia-precios, privacidad, aviso-legal, 404
  src/components/       AdSlot, MoreGames, SeoSection de cada juego (texto + FAQ + JSON-LD)
  src/engines/
    price-dle/          Simidle: PriceDleApp, ClassicMode, CheckoutMode, gameLogic.ts
    attribute-dle/      Metrodle: MetrodleApp (1 archivo grande), metroLogic.ts, IconReveal,
                        HeatMap, StationGuide, stationIcons.js (dibujos propios)
    shared/             randomSeed.ts, NextGameModal, NextGameCard
  public/               ads.txt, robots.txt, sitemap.xml (a mano), verificación de Google
Simidle/ Metrodle/ Medicdle/   data/ (catálogos JSON) + scripts/ de ingesta
Promo/                  carteles/QR/hojas B/N para stickers
wrangler.jsonc          Cloudflare, sirve ./Motor/dist
```

## Comandos
Estando en `Motor/`. **No usar `npx astro`** (la carpeta raíz se llama `-dles`, el guion rompe npx):
- `node node_modules/astro/astro.js build` · `... preview --port 4399`
- `node node_modules/typescript/bin/tsc --noEmit -p .` (typecheck)

## Reglas de juego (Metrodle)
Modos y intentos: Clásico 6, Radar 6, Papa caliente 6, Difuso 5 (constantes `METRO_*_MAX_GUESSES` en `metroLogic.ts`).
- Clásico: 6 pistas por intento (línea, profundidad, alcaldía, año, afluencia, rumbo). Tabla = tarjeta con nombre + 6 casillas iguales (3×2 en celular, 6×1 desde `sm`).
- Difuso: dibujo pixelado; color de la línea desde el 4.º intento (`COLOR_FROM_MISSES` en `IconReveal.tsx`), nítido solo en el 5.º, alcaldía como pista final.
- Texto: usar "profundidad" / "más profunda", nunca "honda".
- Simidle: Clásico 6 intentos (`configuracion/juegos.ts`), Mostrador 5 rondas.

## Reto del día y modo al azar (decisión importante, 17-dic-2026)
**Hay reto diario compartido otra vez**: la semilla del día es la fecha (`America/Mexico_City`), así que todos los jugadores ven la misma estación/producto durante 24 h y cambia a las 00:00. Recargar nunca cambia la respuesta.
- El modo al azar (botón 🎲 / «Practicar») usa `freshSeed()` (`shared/randomSeed.ts`) y evita lo visto hace poco (`<juego>:recent:v1`, exclusión suave si el pool queda < 20).
- Se respeta una semilla guardada del día solo si ya hay una partida en curso con ella (progreso de la etapa de semillas al azar por visita).
- Estadísticas y rachas se cuentan por día (zona `America/Mexico_City`).
- Antes de hidratar, la semilla inicial es la fecha (para que SSR coincida); el Difuso muestra un placeholder hasta hidratar.

## Navegación / monetización
- Fin de partida: `NextGameCard` (botón grande al otro juego) y `NextGameModal` (una vez por juego y día, ~1.6 s después de terminar).
- `BaseLayout` agrega `MoreGames` en páginas de juego; el footer enlaza Inicio, juegos, Acerca, Contacto, Privacidad, Aviso legal.
- `/` es un portal (ya no duplica Simidle). Las guías se generan en build con los datos de los catálogos.
- **Simidle fuera de la monetización (dic 2026):** `noindex`, sin script ni `AdSlot` de AdSense, fuera del sitemap (igual que `/guia-precios`). Seguirá jugable y enlazado como puente; el catálogo usa fotos/textos de Farmacias Similares, así que quitar `noindex` solo después de que AdSense apruebe el sitio.
- Fichas por línea: `/metro/linea-X` salen de `configuracion/lineasMetro.ts` (solo líneas con texto). Fechas de apertura verificadas contra https://www.metro.cdmx.gob.mx/cronologia-del-metro. La pista «Año» del juego = año de inauguración de la estación (primera apertura con cualquier línea), no el de la línea.
- Anuncios: `AdSlot` al final de cada juego (slots en `sitio.ts`). No hay anuncios en portal ni páginas informativas.

## Contenido y políticas (AdSense)
Familiar: sin contenido adulto, violencia ni odio; el catálogo de Simidle ya excluye salud sexual y no tiene productos con receta. Datos de Metro: Wikipedia es (CC BY-SA 4.0). Sin afiliación con Farmacias Similares ni el STC (Aviso legal). Dibujos del Difuso son propios.

## Pendiente / ideas
- Esperar resultado de AdSense; si piden más contenido, sumar artículos (ahora solo 2 guías).
- Añadir `og:image`; medir PageSpeed con el sitio publicado.
- Mantener `sitemap.xml` y `lastUpdated` / `lastUpdatedIso` en `sitio.ts` al publicar cambios.
- Confirmar con el autor el plazo de respuesta mostrado en `/contacto` (3 a 5 días hábiles).
- Medicdle y 3Bdle: solo placeholders.
- Cambios de la sesión del 2026-12-12 sin commit al momento de escribir esto.

## Estadísticas anónimas (D1)
- Cliente: `Motor/src/engines/shared/track.ts` (`trackGameEnd`) manda al terminar una partida: juego, modo, práctica, gano, intentos, puntos. Solo en juegosdle.app.
- Servidor: `src/worker.js` → `POST /api/e` (valida origen y campos con lista permitida, 204 siempre, no guarda IP). Escribe en la tabla `partidas` de D1 (binding `DB`); si no hay binding, no hace nada.
- Esquema y consultas listas: `db/schema.sql`, `db/consultas.sql`. Base: `juegosdle-stats`. El binding `d1_databases` se añade a `wrangler.jsonc` cuando exista el `database_id`.
- Aviso de privacidad (sección 3) y aviso legal (sección 5) describen esta medición. Correo de contacto: juegosdle.app@gmail.com.

## Fichas de línea (/metro/linea-X)
Tienen página las 12 líneas (texto en `LINE_EDITORIAL`, Motor/configuracion/lineasMetro.ts). Las estaciones se listan en orden de recorrido (`lineRoutes.ts`), no alfabético. En el texto usar solo totales acumulados de estaciones: la tabla oficial cuenta de forma irregular las estaciones por tramo. Las aclaraciones de «estación con año anterior» van en los consejos, no en la historia (la línea de tiempo toma el primer año de cada párrafo). Fechas, tramos, kilómetros y estaciones por tramo salen de la tabla «Inauguraciones y ampliaciones» de https://www.metro.cdmx.gob.mx/cronologia-del-metro (esa página no trae cierres ni renovaciones: no afirmar nada de eso sin otra fuente). Las pistas salen del catálogo del juego. El texto del encabezado pasa a oscuro cuando el blanco no llega a 3:1 (líneas 3, 7 y 12).
