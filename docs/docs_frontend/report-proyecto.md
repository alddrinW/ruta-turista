# Reporte Técnico Frontend Web — La Ruta del Turista

- **Stack:** Next.js 15 (App Router) + React 19 + Tailwind CSS v4 + Motion + Leaflet (OpenStreetMap).
- **Rutas implementadas:**
  - `/` — Explorador turístico con mapa OpenStreetMap configurable desde `.env.local`, filtro de temporadas/categorías, detalle de lugar, cálculo de rutas, generación QR y reserva hotelera.
  - `/login` y `/register` — Autenticación persistente JWT con redirección por rol.
  - `/membresia` — Billetera del turista (pase, cupones QR SVG, reservas).
  - `/comercio` — Portal dedicado para comercios (validación de QR en un solo uso, publicación de promociones, reservas recibidas).
  - `/admin` — Consola administrativa con métricas agregadas desde PostgreSQL.
- **Compilación:** `npm run build` completado con 0 errores.
