# Reporte Técnico Backend — La Ruta del Turista

- **Stack:** Node.js + Express + TypeScript + Prisma ORM + PostgreSQL 16 (Docker puerto `5434`).
- **Migración inicial:** `backend/prisma/migrations/20261216205241_init/migration.sql`.
- **Seed ejecutado:** `backend/prisma/seed.ts` con 5 usuarios (3 roles), 2 temporadas oficiales de Loja, 2 rutas con 5 tramos georreferenciados, 12 establecimientos reales, 4 habitaciones hoteleras, 4 promociones, 2 planes de membresía, 2 cupones QR y 2 reservas hoteleras.
- **Pruebas reales:** 9/9 pruebas de integración en `backend/tests/api.integration.test.ts` ejecutadas y aprobadas contra PostgreSQL local real.
- **Limpieza:** Cero scripts temporales de prueba en el repositorio.
