# Documentación Técnica Integral — La Ruta del Turista

## 1. Arquitectura General del Sistema

El sistema sigue una arquitectura desacoplada en tres capas independientes respaldadas por PostgreSQL 16 local:

```
┌─────────────────────────┐      HTTP / REST (JSON + JWT)      ┌──────────────────────────────┐
│  Web PWA (Next.js 15)   │ ─────────────────────────────────► │  Backend API (Express + TS)  │
│  Puerto: 3000           │                                    │  Puerto: 4000                │
│  Leaflet + OSM (.env)   │ ◄───────────────────────────────── │  Prisma ORM + Zod + JWT      │
└─────────────────────────┘                                    └──────────────┬───────────────┘
                                                                              │
┌─────────────────────────┐      HTTP / REST (JSON + JWT)                     │ SQL (TCP 5434)
│  Mobile APK (Flutter 3) │ ──────────────────────────────────────────────────┤
│  flutter_map + OSM      │                                                   ▼
│  qr_flutter + .env      │                                    ┌──────────────────────────────┐
└─────────────────────────┘                                    │  PostgreSQL 16 (Docker)      │
                                                               │  ruta_turista_db             │
                                                               └──────────────────────────────┘
```

## 2. Modelo de Datos (PostgreSQL + Prisma)
- **`User`:** Autenticación JWT con roles `ADMIN`, `MERCHANT`, `TOURIST`.
- **`Season`:** Temporadas oficiales (`ruta-del-peregrino`, `artes-vivas-independencia`).
- **`Route` & `RouteSegment`:** Polilíneas georreferenciadas de los 3 tramos de El Cisne–Loja (71 km) y el circuito cultural de Artes Vivas (6.4 km).
- **`Place`:** Comercios afiliados y puntos de interés con coordenadas reales, calificación, horarios y galería.
- **`MembershipPlan` & `Membership`:** Planes de membresía y pases activos con código único (`LOJA-VIP-...`).
- **`Promotion` & `CouponQR`:** Promociones activas y códigos QR dinámicos de un solo uso (`ACTIVE` -> `REDEEMED`).
- **`HotelRoom` & `HotelBooking`:** Habitaciones con tarifa regular y tarifa automática de miembro.

## 3. Endpoints Principales (`/api`)
- `GET /api/health` — Estado de salud del servicio.
- `GET /api/config/map` — Configuración OpenStreetMap/OSRM desde `.env`.
- `POST /api/auth/register` | `POST /api/auth/login` | `GET /api/auth/me`
- `GET /api/seasons` | `GET /api/routes`
- `GET /api/places` | `GET /api/places/:idOrSlug` | `GET /api/places/route-plan` | `POST /api/places` | `POST /api/places/:id/reviews`
- `GET /api/categories` | `POST /api/categories` | `PATCH /api/categories/:id` | `DELETE /api/categories/:id`
- `GET /api/memberships/plans` | `GET /api/memberships/my` | `POST /api/memberships/subscribe`
- `GET /api/promotions` | `POST /api/promotions` | `GET /api/coupons/my` | `POST /api/coupons/generate` | `POST /api/coupons/validate`
- `GET /api/bookings/my` | `GET /api/bookings/merchant` | `POST /api/bookings` | `PATCH /api/bookings/:id/status`
- `GET /api/admin/metrics` | `GET /api/admin/places` | `POST /api/admin/places` | `PATCH /api/admin/places/:id` | `DELETE /api/admin/places/:id` | `GET /api/admin/memberships/plans` | `POST /api/admin/memberships/plans` | `PATCH /api/admin/memberships/plans/:id` | `GET /api/admin/memberships` | `PATCH /api/admin/memberships/:id` | `PATCH /api/admin/seasons/:id` | `GET /api/admin/users` | `PATCH /api/admin/users/:id`

## 4. Flujo Real de Interacción Entre Roles
1. **Turista** explora el mapa OpenStreetMap (Web o APK Flutter), filtra por temporada y selecciona un establecimiento o hotel.
2. **Turista** adquiere su pase de membresía (`POST /api/memberships/subscribe`), genera un cupón QR (`POST /api/coupons/generate`) o confirma una reserva hotelera con tarifa automática de miembro (`POST /api/bookings`).
3. **Comercio** inicia sesión en `/comercio`, escanea/ingresa el código QR del turista (`POST /api/coupons/validate`) para validarlo en un solo uso, publica nuevas promociones y gestiona reservas entrantes.
4. **Administrador** supervisa métricas globales, usuarios y establecimientos desde `/admin`.
