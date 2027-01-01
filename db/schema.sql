-- Estadísticas anónimas de partidas de JuegosDLE (Cloudflare D1).
-- Sin IP, sin cookies, sin identificadores de persona ni de dispositivo.
CREATE TABLE IF NOT EXISTS partidas (
  id       INTEGER PRIMARY KEY AUTOINCREMENT,
  ts       INTEGER NOT NULL,            -- epoch en segundos (servidor)
  dia      TEXT    NOT NULL,            -- AAAA-MM-DD, zona America/Mexico_City
  juego    TEXT    NOT NULL,            -- metrodle | simidle
  modo     TEXT    NOT NULL,            -- classic | radar | heat | blur | checkout
  practica INTEGER NOT NULL DEFAULT 0,  -- 1 = modo al azar, 0 = reto del día
  gano     INTEGER,                     -- 1 gana, 0 pierde, NULL en modos sin victoria
  intentos INTEGER NOT NULL,
  puntos   INTEGER                      -- solo checkout
);
CREATE INDEX IF NOT EXISTS idx_partidas_dia ON partidas (dia, juego, modo);

-- Partidas empezadas (primer intento). Solo Metrodle. Desde enero de 2027.
CREATE TABLE IF NOT EXISTS inicios (
  id       INTEGER PRIMARY KEY AUTOINCREMENT,
  ts       INTEGER NOT NULL,
  dia      TEXT    NOT NULL,
  juego    TEXT    NOT NULL,
  modo     TEXT    NOT NULL,
  practica INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_inicios_dia ON inicios (dia, juego, modo);
