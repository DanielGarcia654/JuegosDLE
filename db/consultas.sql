-- Consultas listas para pegar en Cloudflare → Almacenamiento y bases de datos → D1 → juegosdle-stats → Consola.

-- 1) Partidas por día y juego (solo reto del día)
SELECT dia, juego, COUNT(*) AS partidas FROM partidas WHERE practica = 0 GROUP BY dia, juego ORDER BY dia DESC, juego;

-- 2) % de victorias y promedio de intentos por juego y modo (reto del día)
SELECT juego, modo, COUNT(*) AS partidas,
       ROUND(100.0 * SUM(gano) / COUNT(gano), 1) AS pct_victorias,
       ROUND(AVG(CASE WHEN gano = 1 THEN intentos END), 2) AS intentos_promedio_al_ganar
FROM partidas WHERE practica = 0 GROUP BY juego, modo ORDER BY juego, partidas DESC;

-- 3) Distribución de intentos al ganar en el modo clásico de Metrodle
SELECT intentos, COUNT(*) AS veces FROM partidas
WHERE juego = 'metrodle' AND modo = 'classic' AND gano = 1 GROUP BY intentos ORDER BY intentos;

-- 4) Reto del día contra modo al azar
SELECT practica, COUNT(*) AS partidas FROM partidas GROUP BY practica;

-- 5) Simidle checkout: puntaje promedio
SELECT COUNT(*) AS partidas, ROUND(AVG(puntos), 1) AS puntos_promedio, MAX(puntos) AS mejor FROM partidas WHERE modo = 'checkout';

-- 6) Total de filas (para vigilar el límite del plan gratuito)
SELECT COUNT(*) AS total FROM partidas;

-- 7) Metrodle, reto del día: empezadas, terminadas y ganadas por día y modo
SELECT i.dia, i.modo, i.empezadas, COALESCE(p.terminadas, 0) AS terminadas, COALESCE(p.ganadas, 0) AS ganadas
FROM (SELECT dia, modo, COUNT(*) AS empezadas FROM inicios WHERE juego = 'metrodle' AND practica = 0 GROUP BY dia, modo) i
LEFT JOIN (SELECT dia, modo, COUNT(*) AS terminadas, SUM(gano) AS ganadas FROM partidas WHERE juego = 'metrodle' AND practica = 0 GROUP BY dia, modo) p
  ON p.dia = i.dia AND p.modo = i.modo
ORDER BY i.dia DESC, i.modo;
