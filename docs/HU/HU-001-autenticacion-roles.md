# HU-001: Autenticación Persistente y Registro por Rol

- **Código:** HU-001 | **Prioridad:** Alta | **Estado:** Completada
- **Definición:** Como visitante o comercio de Loja, quiero registrarme e iniciar sesión con persistencia para acceder a mi flujo dedicado según mi rol.
- **Contexto de Negocio:** Cada actor (`TOURIST`, `MERCHANT`, `ADMIN`) requiere rutas y permisos aislados sin pantallas demo compartidas.
- **Precondiciones:** Servidor backend activo y tabla `User` migrada en PostgreSQL.
- **Flujo Principal:** El usuario envía credenciales a `POST /api/auth/login` o `POST /api/auth/register`, recibe JWT y perfil, y se almacena en `localStorage` (Web) o `SharedPreferences` (Flutter).
- **Flujos Alternativos:** Credenciales inválidas devuelven HTTP `401`; correo duplicado devuelve HTTP `409`.
- **Criterios Gherkin:**
  - *Dado* un usuario registrado, *cuando* ingresa credenciales válidas, *entonces* recibe JWT y es redirigido a su ruta (`/membresia`, `/comercio` o `/admin`).
  - *Dado* un usuario autenticado, *cuando* recarga la aplicación, *entonces* `/api/auth/me` restaura la sesión automáticamente.
  - *Dado* un correo inexistente, *cuando* intenta ingresar, *entonces* se muestra error sin exponer detalles internos.
- **Reglas de Negocio:** Contraseñas cifradas con `bcryptjs` (salt 10).
- **UI/UX:** Modo claro blanco puro, inputs `rounded-xl`, sin badges.
- **Endpoints/BD:** `POST /api/auth/login`, `POST /api/auth/register`, `GET /api/auth/me` | Tabla `User`.
- **Pruebas:** Verificado con Vitest + Supertest sobre PostgreSQL real.
