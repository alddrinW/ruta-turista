# Credenciales, Seed y Configuración Local — La Ruta del Turista

## 1. Credenciales de Acceso (Seed Real en PostgreSQL)

Todos los usuarios creados por el seeder (`backend/prisma/seed.ts`) comparten la contraseña:
**`RutaLoja2026!`**

| Rol | Nombre | Correo Electrónico | Contraseña | Ruta Web Dedicada |
| :--- | :--- | :--- | :--- | :--- |
| **ADMIN** | Alddrin Venegas Cordero | `admin@rutadelaturista.ec` | `/fr` | `/admin` |
| **MERCHANT** (Hoteles) | Carolina Jaramillo | `hotel.loja@rutadelaturista.ec` | `RutaLoja2026!` | `/comercio` |
| **MERCHANT** (Gastronomía/Comercio) | Mateo Bustamante | `comercio.catamayo@rutadelaturista.ec` | `RutaLoja2026!` | `/comercio` |
| **TOURIST** (Con Membresía VIP Activa) | Valeria Burneo | `turista.vip@rutadelaturista.ec` | `RutaLoja2026!` | `/membresia` |
| **TOURIST** (Invitado / Sin Membresía) | Carlos Mendoza | `carlos.mendoza@rutadelaturista.ec` | `RutaLoja2026!` | `/membresia` |

---

## 2. Base de Datos PostgreSQL Local (Docker)

- **Contenedor:** `ruta_turista_pg` (`postgres:16-alpine`)
- **Puerto local:** `5434`
- **Base de datos:** `ruta_turista_db`
- **Usuario:** `ruta_admin`
- **Contraseña:** `RutaTurista2026!`
- **Cadena de conexión:**
  ```env
  DATABASE_URL="postgresql://ruta_admin:RutaTurista2026!@127.0.0.1:5434/ruta_turista_db?schema=public"
  ```

### Comandos para reiniciar y poblar el seed:
```bash
docker compose up -d
cd backend
npx prisma migrate deploy
npx tsx prisma/seed.ts
```

---

## 3. Datos Poblados en el Seed (`backend/prisma/seed.ts`)

1. **Temporadas Oficiales (2):**
   - **Ruta del Peregrino** (Agosto): Trayecto de 71 km dividido en 3 tramos (`El Cisne - San Pedro`, `San Pedro - Catamayo`, `Catamayo - Catedral de Loja`).
   - **Artes Vivas e Independencia** (12 al 22 de noviembre): Circuito cultural en el casco céntrico de Loja (`Catedral`, `San Sebastián`, `Teatro Nacional Benjamín Carrión`).
2. **Lugares y Comercios Afiliados (12):**
   - `Grand Victoria Boutique Hotel` (Loja)
   - `Hostería Bellavista Catamayo` (Catamayo)
   - `Posada del Peregrino El Cisne` (El Cisne)
   - `Café Indio Lojano` (Loja)
   - `Salón Lolita Gastronomía Lojana` (Loja)
   - `Asadero El Valle de Catamayo` (Catamayo)
   - `Teatro Nacional Benjamín Carrión` (Loja)
   - `Santuario Nacional de El Cisne` (El Cisne)
   - `Catedral de Loja` (Loja)
   - `Punto de Hidratación San Pedro` (San Pedro de la Bendita)
   - `Taller Artesanal Saraguro & Loja` (Loja)
   - `Farmacia Santa Marianita` (San Pedro de la Bendita)
3. **Habitaciones Hoteleras (4):** Con tarifa regular y tarifa automática de miembro.
4. **Promociones Activas (4):** Descuentos del 12% al 25% para canje con QR.
5. **Planes de Membresía (2):** `Pase Temporada Loja` ($9.99) y `Pase Anual Explorador` ($24.99).
6. **Cupones QR Iniciales (2):**
   - `QR-LOJA-CAFE-2026` (Estado `ACTIVE`, listo para probar validación en `/comercio` con `comercio.catamayo@rutadelaturista.ec`).
   - `QR-LOJA-LOLITA-1002` (Estado `REDEEMED`).
7. **Reservas Hoteleras Iniciales (2):** `RES-LOJA-4012` y `RES-CATA-2091`.

---

## 4. Configuración de OpenStreetMap en `.env`

### Backend (`backend/.env`):
```env
OSM_TILE_URL="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
OSM_TILE_ATTRIBUTION="© OpenStreetMap contributors"
OSRM_API_URL="https://router.project-osrm.org"
NOMINATIM_API_URL="https://nominatim.openstreetmap.org"
```

### Frontend Web (`frontend/.env.local`):
```env
NEXT_PUBLIC_API_URL="http://localhost:4000/api"
NEXT_PUBLIC_OSM_TILE_URL="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
NEXT_PUBLIC_OSM_ATTRIBUTION="© OpenStreetMap contributors"
NEXT_PUBLIC_OSRM_API_URL="https://router.project-osrm.org"
NEXT_PUBLIC_DEFAULT_LAT="-3.99313"
NEXT_PUBLIC_DEFAULT_LNG="-79.20422"
```

### Mobile App Flutter (`mobile/.env`):
```env
API_BASE_URL=http://10.0.2.2:4000/api
OSM_TILE_URL=https://tile.openstreetmap.org/{z}/{x}/{y}.png
OSM_USER_AGENT=com.lojarutaturista.app
DEFAULT_LAT=-3.99313
DEFAULT_LNG=-79.20422
```
*(Nota: Si instalas el APK en un teléfono físico, cambia `10.0.2.2` por la IP local de tu PC en `mobile/.env` antes de compilar).*
