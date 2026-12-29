# CONTEXT — JuegosDLE

Estado y arquitectura del proyecto, para retomarlo sin releer todo. Última actualización: 2026-12-28.

## Qué es
Suite de juegos de adivinanza estilo Wordle ("-dle"), en español, hechos en México. Sitio estático en **juegosdle.app**, gratis, sin cuentas; el progreso vive en `localStorage`. Se monetiza con **Google AdSense** (cuenta `ca-pub-3926981460438591`, **rechazada una vez por poco contenido de valor**; se volverá a solicitar a mediados de enero de 2027, ver «Estado actual»).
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
                        guia-metrodle (estrategia), metro/[linea], metro/estacion/[estacion], guia-precios, privacidad, aviso-legal, 404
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
Modos y intentos: Clásico 6, Radar 6, Papa caliente 10, Difuso 5 (constantes `METRO_*_MAX_GUESSES` en `metroLogic.ts`).
- Clásico: 6 pistas por intento (la de línea es verde si TODAS las líneas que probaste están en la estación secreta aunque ella tenga más por transbordo, amarilla si solo coincide parte, roja si ninguna; `compareLines` en `metroLogic.ts`) (línea, profundidad, alcaldía, año, afluencia, rumbo). Tabla = tarjeta con nombre + 6 casillas iguales (3×2 en celular, 6×1 desde `sm`).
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
- AdSense: ver «Preparación para AdSense».
- Medir PageSpeed con el sitio publicado.
- Mantener `sitemap.xml` y `lastUpdated` / `lastUpdatedIso` en `sitio.ts` al publicar cambios.
- Confirmar con el autor el plazo de respuesta mostrado en `/contacto` (3 a 5 días hábiles).
- Medicdle y 3Bdle: solo placeholders.
- Ver «Estado actual» y «Colaboración con Codex» al final para retomar.

## Estadísticas anónimas (D1)
- Cliente: `Motor/src/engines/shared/track.ts` (`trackGameEnd`) manda al terminar una partida: juego, modo, práctica, gano, intentos, puntos. Solo en juegosdle.app.
- Servidor: `src/worker.js` → `POST /api/e` (valida origen y campos con lista permitida, 204 siempre, no guarda IP). Escribe en la tabla `partidas` de D1 (binding `DB`); si no hay binding, no hace nada.
- Esquema y consultas listas: `db/schema.sql`, `db/consultas.sql`. Base: `juegosdle-stats`. El binding `d1_databases` se añade a `wrangler.jsonc` cuando exista el `database_id`.
- Aviso de privacidad (sección 3) y aviso legal (sección 5) describen esta medición. Correo de contacto: juegosdle.app@gmail.com.

## Fichas de línea (/metro/linea-X)
Tienen página las 12 líneas (texto en `LINE_EDITORIAL`, Motor/configuracion/lineasMetro.ts). Las estaciones se listan en orden de recorrido (`lineRoutes.ts`), no alfabético. En el texto usar solo totales acumulados de estaciones: la tabla oficial cuenta de forma irregular las estaciones por tramo. Las aclaraciones de «estación con año anterior» van en los consejos, no en la historia (la línea de tiempo toma el primer año de cada párrafo). Fechas, tramos, kilómetros y estaciones por tramo salen de la tabla «Inauguraciones y ampliaciones» de https://www.metro.cdmx.gob.mx/cronologia-del-metro (esa página no trae cierres ni renovaciones: no afirmar nada de eso sin otra fuente). Las pistas salen del catálogo del juego. El texto del encabezado pasa a oscuro cuando el blanco no llega a 3:1 (líneas 3, 7 y 12).

## Marca y diseño
- Suite creciente: la marca no debe depender de solo dos juegos. Paleta del portal: índigo `#1E1B4B` + rosa `#D6246E`. Metrodle naranja (botones `#C2410C`), Simidle azul (`#0077B6`). Se conserva la paleta de pistas (verde/amarillo/rojo): `emerald-500`, `amber-400`, `rose-500` de Tailwind (se probaron tonos más suaves y no gustaron). En celular la interfaz de Metrodle va sin emojis ni cajas de más, para que el color quede en las pistas.
- Isotipo `Motor/src/components/BrandMark.astro` (cuatro casillas, una rosa inclinada). Favicon de portal e info: `public/favicon.svg|ico`. Cada juego conserva su favicon propio (M naranja / cruz azul, en data-URI).
- Imágenes para compartir: portal `public/og/juegosdle-hub-v5.jpg`, juegos `public/og/<juego>-share.jpg`. Avatares sociales en `marca/` (sin commit a propósito).
- Tarjetas del portal usan el logo interno de cada juego (`MetroLogo`, `DoctorMascot`).
- Menú «Guías» en `BaseLayout`: guía del Metro, «Cómo ganar en Metrodle», fila de chips de las 12 líneas (texto blanco u oscuro según el contraste más alto, ≥4.5:1) y guía de precios (solo si `simidleEnlazado`). Se cierra con clic fuera y con Escape (el foco vuelve al botón). A <360 px se oculta el símbolo de la marca para no desbordar.
- Fichas: «Alcaldía», «Municipio» o «Alcaldía o municipio» según la línea (L2, A y B cruzan municipios del Edomex).
- Botón «Volver a…» (`data-back`, script en `BaseLayout`): regresa a la página donde se dio clic, con `history.back()`. El origen vive en `history.state.dle` de cada entrada, no en una lista de visitas. Sin origen, cada página muestra su enlace fijo («← Guía del Metro» en fichas, «← Inicio» en el resto). El estilo sale solo de `global.css`.
- «Jugar a Metrodle» (`PlayMetro`): una vez por ficha, en el bloque negro de Metrodle; no va en el encabezado.
- Contraste mínimo 4.5:1 en texto. Pendiente fuera de alcance: modo oscuro (después de AdSense).

## Estado actual (2026-12-28)
- Producción: todo publicado el 28-dic (seis fichas de estación, `/guia-metrodle`, enlaces y sitemap). Preguntar al usuario antes de hacer push; suele confirmar con «sube».
- Despliegue: Cloudflare Worker desde `main` al hacer push (no se puede observar desde aquí).
- Search Console: el usuario reporta unas 20 páginas indexadas (28-dic) de las 31 publicadas. El sitemap tiene 38 URLs desde el 28-dic (Simidle y /guia-precios quedan fuera por `noindex`). Revisar hacia el 10-ene en Indexación → Páginas; no repetir solicitudes.
- Mini QA con amigos: ya hecho (≈20 personas, ≈50 partidas el 17–18 dic, casi todo Metrodle). Borrar pruebas con `DELETE FROM partidas;` en la consola D1 antes de medir de verdad.
- Otros pendientes: M03 (estaciones cercanas en Papa caliente, falta probar en celular), M06 (nombre accesible y foco), M07, SEO-07 (menciones externas), tarjeta única «Guías de línea» en el portal en vez de solo L1 y L12, borrar `public/og/juegosdle.png|metrodle.png|simidle.png` si no se usan, emojis restantes en MoreGames y NextGame (intencional).
- Excluidos de commits a propósito: `Ben10dle/README.md` (borrado del usuario), `Promo/metrodle-*-179.jpg`, `marca/`.

## Preparación para AdSense (2026-12-22)
- Interruptores en `configuracion/sitio.ts`: `simidleEnlazado` (false: Simidle y la guía de precios siguen publicados, pero sin enlaces; reactivar cuando tenga imágenes propias o con permiso) y `anunciosActivos` (false: sin recuadro «Publicidad»; pasar a true tras la aprobación).
- Los enlaces entre juegos salen de `JUEGOS_ENLAZADOS` (`juegos.ts`). Se quitaron los avisos de «Próximamente».
- El Worker quita la barra final con 301. «Página con redirección» en Search Console para `/acerca/` es normal.
- Competencia: DailyMetro (dailymetro.live/mexico) y Metrodle de Londres (metrodle.com). Buscar posicionar «juego diario del Metro CDMX» y «metrodle cdmx».
- **Plan: solicitar a mediados de enero de 2027.** Contenido listo: 18 fichas de estación, 12 de línea, guía del Metro y guía de estrategia. Se descartaron las guías de símbolos (repetía las fichas) y de otros juegos del Metro (aportaba poco).
- Falta: revisar la indexación hacia el 10-ene y solicitar en AdSense → Sitios. Son metas propias, no requisitos de Google.
- Tras la aprobación: `anunciosActivos: true`, crear el bloque lateral (`metrodleSide`, hoy vacío), activar el mensaje de consentimiento de Google para Europa y completar pagos e identidad en AdSense.

## Fichas de estación (/metro/estacion/X)
- Texto y viñetas en `Motor/configuracion/estacionesMetro.ts`; solo las estaciones con texto tienen página. Publicada: Pantitlán. Publicadas también: Chapultepec, Pino Suárez, Balderas y Tacubaya. También: Cuatro Caminos, Constitución de 1917, Indios Verdes, Tasqueña, Tláhuac, Universidad y Buenavista. Desde el 28-dic: Hidalgo, Bellas Artes, Zócalo-Tenochtitlan, Insurgentes, Coyoacán y La Raza (18 en total). La guía exige ficha para las 10 más concurridas y usa su viñeta `cover`. `why: true` → «¿Por qué…?» (nombre de persona: `person: true` → «¿Quién fue…?»).
- Formato: poco texto visible, negritas (`**así**`), cuatro viñetas pixeladas y la historia larga plegada. Nombre, símbolo y fechas se verifican con el STC.
- Los símbolos salen de `stationIcons.js`, compartidos con Difuso. Un dibujo nuevo necesita fecha futura en `ICONS_FROM` para no cambiar el reto del día: revisarla antes de publicar (los doce más recientes entraron el 2026-12-28, aprobados por el usuario).
- Animación por cuadros: `PixelArt.astro` + `pixelPlayer.ts` (al entrar en pantalla, mouse o toque; nada si se pide reducir movimiento).
- Al publicar: actualizar `sitio.ts` y `sitemap.xml`.

## Guía de estrategia (/guia-metrodle)
- `Motor/src/pages/guia-metrodle.astro`. Los promedios se calculan al compilar con `evaluateMetroGuess`: si cambian el catálogo o las reglas, los números se actualizan solos. La distancia cuenta por los rangos de `HEAT_LEVELS`.
- A mano: los textos del ejemplo (Pantitlán → Coyoacán), los consejos por modo y «Nombres que engañan». Revisarlos si cambian esas estaciones.

## Colaboración con Codex
- **Codex** hace QA y análisis SEO/Search Console. Escribe en la raíz del repo (excluidos de git): `QA_REPORT.md` (incidencias BUG-/UX-), `QA_TESTS.md` (casos) y `QA_MEJORAS.md` (propuestas SEO-/M-). Hace regresión después de cada ronda de correcciones. A veces prueba una copia local anterior, así que algunas incidencias ya pueden estar resueltas: verificar antes de reabrir.
- **Claude** desarrolla UI y lógica, evalúa implicaciones técnicas antes de implementar y registra su evaluación en `QA_MEJORAS.md`. Verifica con `pnpm build`, `pnpm preview --port 4399`, Chrome headless por CDP (390 px y 320 px) y `tsc`.
- Flujo con el usuario: Claude hace commit local y pregunta antes de subir; el usuario confirma con «sube»/«sí». Una incidencia no se da por cerrada hasta que Codex la verifique en producción.
- Última ronda: **QA #04 (21-dic, producción)**. Cerrados y verificados por Codex: BUG-001, BUG-004, BUG-005, BUG-006, UX-007; UX-005/M02 pasa para el reto diario de Clásico (falta probar compartir otros modos y práctica); M01 y M05 verificados.
  - BUG-002, BUG-007 y BUG-008: corregidos el 21-dic y comprobados por Claude en producción el 28-dic (ciclo de foco en ambos sentidos y Escape en los dos juegos; sin error #418 en Simidle; 404 con página diseñada). Falta que Codex los cierre en `QA_REPORT.md`.
  - M03 sigue pendiente de prueba táctil real.
- Restricciones que Codex y Claude respetan: conservar la identidad V5, orientación a Latinoamérica, Simidle sin anuncios ni indexación, no afirmar datos históricos sin fuente oficial.
