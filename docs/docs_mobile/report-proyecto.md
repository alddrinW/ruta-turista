# Reporte Técnico Mobile App (Flutter APK) — La Ruta del Turista

- **Stack:** Flutter 3.47.4 + Dart 3.13.3 + `flutter_map` (OpenStreetMap) + `qr_flutter` + `flutter_dotenv` + `shared_preferences`.
- **Pantallas implementadas:**
  - `MapHomeScreen`: Mapa OpenStreetMap con pines fotográficos redondeados, columna flotante de acciones, hoja inferior con búsqueda por categorías/temporadas, detalle de lugar, planificador multimodal de rutas y pasos detallados.
  - `PlaceHeroScreen`: Vista hero con fotografía a pantalla superior, calificación, horario, generación de cupón QR y reserva hotelera.
  - `WalletScreen`: Pase de membresía, cupones QR escaneables y reservas.
  - `AuthScreen`: Inicio de sesión y registro con persistencia JWT.
- **Configuración `.env`:** `mobile/.env` y `mobile/.env.example` para `API_BASE_URL` y `OSM_TILE_URL`.
- **APK Compilado:** `mobile/build/app/outputs/flutter-apk/app-release.apk`.
