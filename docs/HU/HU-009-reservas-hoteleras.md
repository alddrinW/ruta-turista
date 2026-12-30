# HU-009: Reservas Hoteleras con Tarifa Automática de Miembro

- **Código:** HU-009 | **Prioridad:** Alta | **Estado:** Completada
- **Definición:** Como turista, quiero reservar habitaciones en hoteles afiliados con aplicación automática de mi tarifa de miembro.
- **Contexto de Negocio:** Unificar planificación de rutas con disponibilidad hotelera real y beneficios económicos.
- **Precondiciones:** Habitaciones registradas en `HotelRoom`.
- **Flujo Principal:** Al confirmar reserva (`POST /api/bookings`), el backend verifica si el turista posee membresía activa, aplica `memberPriceUsd` o `basePriceUsd`, calcula noches, descuento y persiste `HotelBooking`.
- **Flujos Alternativos:** Exceder capacidad de huéspedes devuelve HTTP `400`; turista puede cancelar su reserva en `/membresia`.
- **Criterios Gherkin:**
  - *Dado* un turista con membresía activa, *cuando* reserva 2 noches, *entonces* se cobra `memberPriceUsd` y se registra `discountAppliedUsd > 0`.
  - *Dado* un turista sin membresía, *cuando* reserva, *entonces* se cobra `basePriceUsd` sin descuento.
  - *Dado* una reserva confirmada, *cuando* el hotelero entra a `/comercio`, *entonces* visualiza la reserva en tiempo real.
- **Reglas de Negocio:** Validación de fechas (`checkOut > checkIn`) y capacidad máxima.
- **UI/UX:** Flujo rápido desde ficha de hotel y listado en `/membresia` y `/comercio`.
- **Endpoints/BD:** `POST /api/bookings`, `GET /api/bookings/my`, `GET /api/bookings/merchant`, `PATCH /api/bookings/:id/status` | Tablas `HotelRoom`, `HotelBooking`.
- **Pruebas:** Verificado con Vitest sobre PostgreSQL real.
