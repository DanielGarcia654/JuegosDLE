# -dles MX Suite

Suite de juegos diarios estilo `-dle` tropicalizados para México y LATAM, impulsados por motores reutilizables en **Astro + Tailwind v4 + React + TypeScript**.

## Estructura

- `Motor/` — Aplicación principal (Astro + React) y motores reutilizables:
  - `configuracion/` — Registro central de juegos, temas, reglas y carga de catálogos.
  - `src/engines/price-dle/` — Motor de adivinanza de precios (`Clásico` y `Mostrador`).
  - `src/engines/attribute-dle/` — Motor de atributos y distancia (Metrodle: `Clásico` y `Radar`).
- `Simidle/` — Scripts de ingesta VTEX y catálogo curado de productos cotidianos y souvenirs en MXN.
- `Metrodle/` — Ingesta desde Wikipedia y catálogo de estaciones del Metro CDMX.
- `Medicdle/` — Catálogo clínico/farmacológico para médicos y estudiantes de salud.
- `3B/` — Carpeta reservada para el catálogo de **3Bdle**.
- `Ben10dle/` — Carpeta reservada para el motor de atributos en español latino (**Ben10dle**).

## Desarrollo local

```bash
cd Motor
pnpm install
pnpm dev
```
