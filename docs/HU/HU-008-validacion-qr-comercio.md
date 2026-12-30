# HU-008: Validación y Canje de Cupones QR por Comercios

- **Código:** HU-008 | **Prioridad:** Alta | **Estado:** Completada
- **Definición:** Como comercio afiliado, quiero validar el código QR de un turista para aplicar el descuento y marcarlo como canjeado.
- **Contexto de Negocio:** Evitar reutilización fraudulenta de cupones en establecimientos.
- **Precondiciones:** Usuario con rol `MERCHANT` o `ADMIN` y cupón en estado `ACTIVE`.
- **Flujo Principal:** El comercio ingresa o escanea el código en `/comercio`, el servidor verifica pertenencia y estado, y actualiza `status = REDEEMED` con `redeemedAt`.
- **Flujos Alternativos:** Reintentar canjear un cupón ya usado devuelve HTTP `409`; cupón de otro comercio devuelve `403`.
- **Criterios Gherkin:**
  - *Dado* un cupón activo del comercio, *cuando* se valida, *entonces* pasa a `REDEEMED`.
  - *Dado* un cupón ya canjeado, *cuando* se intenta validar de nuevo, *entonces* el backend rechaza con HTTP `409`.
  - *Dado* un cupón de otro local, *cuando* un comercio ajeno intenta validarlo, *entonces* recibe HTTP `403`.
- **Reglas de Negocio:** Garantía estricta de un solo uso por cupón.
- **UI/UX:** Formulario directo en `/comercio` con retroalimentación inmediata.
- **Endpoints/BD:** `POST /api/coupons/validate` | Tabla `CouponQR`.
- **Pruebas:** Verificado en test de integración Vitest (primer canje 200, segundo 409).
