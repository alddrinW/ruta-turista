# HU-010: Consola Administrativa de Métricas y Usuarios

- **Código:** HU-010 | **Prioridad:** Media | **Estado:** Completada
- **Definición:** Como administrador, quiero consultar métricas agregadas y usuarios registrados desde PostgreSQL para supervisar la operación de la plataforma.
- **Contexto de Negocio:** Monitorear adopción de membresías, reservas y comercios durante las temporadas de agosto y noviembre.
- **Precondiciones:** Usuario autenticado con rol `ADMIN`.
- **Flujo Principal:** `/admin` consulta `GET /api/admin/metrics` y `GET /api/admin/users`, mostrando conteos reales en tiempo real.
- **Flujos Alternativos:** Acceso por rol distinto a `ADMIN` devuelve HTTP `403` y redirige a `/login`.
- **Criterios Gherkin:**
  - *Dado* un administrador autenticado, *cuando* abre `/admin`, *entonces* visualiza métricas reales de PostgreSQL.
  - *Dado* un turista intentando consultar `/api/admin/metrics`, *cuando* envía su token, *entonces* recibe HTTP `403`.
  - *Dado* nuevos registros en BD, *cuando* recarga `/admin`, *entonces* los totales se actualizan automáticamente.
- **Reglas de Negocio:** Métricas calculadas con agregaciones `count` y `aggregate` de Prisma.
- **UI/UX:** Grilla limpia en blanco puro con números tabulares (`tabular-nums`).
- **Endpoints/BD:** `GET /api/admin/metrics`, `GET /api/admin/users` | Todas las tablas principales.
- **Pruebas:** Verificado con Vitest sobre PostgreSQL real.
