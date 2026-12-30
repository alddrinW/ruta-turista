# Especificación de Requisitos de Software (SRS) — La Ruta del Turista

## 1. Propósito y Contexto
**La Ruta del Turista** es una plataforma integral (API REST + PostgreSQL + Web Next.js + App Móvil Flutter APK) diseñada para dinamizar la economía local y el turismo de la provincia de Loja, Ecuador, durante sus dos picos anuales de afluencia:
1. **Temporada Ruta del Peregrino (Agosto):** Romería de la Virgen de El Cisne (>70 km divididos en 3 tramos: El Cisne – San Pedro de la Bendita, San Pedro – Catamayo, Catamayo – Catedral de Loja).
2. **Temporada Artes Vivas e Independencia (Noviembre, 12–22 de noviembre):** Circuito teatral, cultural, gastronómico y hotelero en el casco céntrico de Loja.

## 2. Arquitectura Separada Frontend / Backend / Mobile
- **Backend (`backend/`):** Node.js + Express + TypeScript + Prisma ORM + PostgreSQL 16.
- **Frontend Web (`frontend/`):** Next.js 15 (App Router) + Tailwind CSS v4 + Motion + Leaflet (OpenStreetMap).
- **Mobile App (`mobile/`):** Flutter 3 + `flutter_map` (OpenStreetMap) + `qr_flutter` + `shared_preferences`.

## 3. Roles y Flujos Reales de Interacción
- **Turista (`TOURIST`):** Explora mapas OpenStreetMap, filtra por temporada y categoría, planifica rutas con pasos, adquiere pase de membresía, genera cupones QR de un solo uso y reserva hoteles con descuento automático.
- **Comercio Afiliado (`MERCHANT`):** Accede a `/comercio`, publica promociones, visualiza reservas hoteleras y valida/canjea códigos QR de turistas en tienda (transacción atómica de un solo uso).
- **Administrador (`ADMIN`):** Accede a `/admin`, supervisa métricas globales en tiempo real desde PostgreSQL, usuarios registrados y catálogo de establecimientos.

## 4. Requisitos No Funcionales
- Persistencia 100% real en PostgreSQL local sin datos quemados ni mocks.
- Configuración externalizada de OpenStreetMap y OSRM mediante archivos `.env`.
- Sesiones JWT persistentes entre recargas web y reinicios de la aplicación móvil.
