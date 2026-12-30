# HU-006: Adquisición de Pase de Membresía Turística

- **Código:** HU-006 | **Prioridad:** Alta | **Estado:** Completada
- **Definición:** Como turista, quiero adquirir un pase de membresía para desbloquear descuentos QR y tarifas hoteleras preferenciales.
- **Contexto de Negocio:** Fomentar el consumo cruzado entre establecimientos afiliados de Loja.
- **Precondiciones:** Planes activos en `MembershipPlan` y usuario autenticado.
- **Flujo Principal:** El turista selecciona un plan (`Pase Temporada Loja` o `Pase Anual Explorador`), confirma el pago y recibe su `passCode` único en `Membership`.
- **Flujos Alternativos:** Si ya tenía una membresía previa, se expira automáticamente antes de activar la nueva.
- **Criterios Gherkin:**
  - *Dado* un turista sin pase, *cuando* adquiere un plan, *entonces* su cuenta pasa a tener membresía `ACTIVE`.
  - *Dado* un turista con pase activo, *cuando* consulta `/api/auth/me`, *entonces* visualiza su `passCode`.
  - *Dado* un usuario no autenticado, *cuando* intenta suscribirse, *entonces* recibe HTTP `401`.
- **Reglas de Negocio:** Vigencia calculada según `durationDays` del plan.
- **UI/UX:** Tarjetas limpias en `/membresia` (Web) y `WalletScreen` (Flutter).
- **Endpoints/BD:** `GET /api/memberships/plans`, `GET /api/memberships/my`, `POST /api/memberships/subscribe` | Tablas `MembershipPlan`, `Membership`.
- **Pruebas:** Verificado contra PostgreSQL real.
