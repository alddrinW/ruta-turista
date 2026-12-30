# HU-007: Generación de Cupones QR Dinámicos de un Solo Uso

- **Código:** HU-007 | **Prioridad:** Alta | **Estado:** Completada
- **Definición:** Como turista miembro, quiero generar un código QR dinámico para una promoción y presentarlo en el comercio afiliado.
- **Contexto de Negocio:** Materializar descuentos directos sin fricción en punto de venta.
- **Precondiciones:** Membresía `ACTIVE` vigente y promoción activa.
- **Flujo Principal:** El turista solicita el cupón (`POST /api/coupons/generate`), el servidor crea el registro `CouponQR` con vigencia de 24h y se renderiza como QR escaneable.
- **Flujos Alternativos:** Si el turista no tiene membresía activa, el backend responde HTTP `403`.
- **Criterios Gherkin:**
  - *Dado* un turista VIP, *cuando* genera un cupón, *entonces* obtiene un código `QR-LOJA-...` en estado `ACTIVE`.
  - *Dado* un turista sin membresía, *cuando* intenta generar cupón, *entonces* recibe mensaje de requisito de pase.
  - *Dado* la billetera QR, *cuando* abre `/membresia` o `WalletScreen`, *entonces* ve el código QR renderizado.
- **Reglas de Negocio:** Expiración automática a 24 horas y uso único.
- **UI/UX:** Renderizado SVG (`qrcode.react`) y nativo (`qr_flutter`).
- **Endpoints/BD:** `GET /api/promotions`, `GET /api/coupons/my`, `POST /api/coupons/generate` | Tablas `Promotion`, `CouponQR`.
- **Pruebas:** Verificado con Vitest sobre PostgreSQL real.
