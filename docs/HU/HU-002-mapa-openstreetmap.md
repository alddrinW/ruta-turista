# HU-002: Exploración Geolocalizada en Mapa OpenStreetMap

- **Código:** HU-002 | **Prioridad:** Alta | **Estado:** Completada
- **Definición:** Como turista, quiero visualizar los comercios y atractivos en un mapa interactivo OpenStreetMap con pines fotográficos para descubrir la oferta local.
- **Contexto de Negocio:** Aumentar la visibilidad de negocios fuera de las calles principales de Loja, Catamayo, San Pedro y El Cisne.
- **Precondiciones:** Datos georreferenciados en tabla `Place` y variables OSM en `.env`.
- **Flujo Principal:** Web (Leaflet) y Mobile (`flutter_map`) cargan teselas desde `OSM_TILE_URL` y renderizan marcadores fotográficos desde `GET /api/places`.
- **Flujos Alternativos:** Filtros por categoría o búsqueda textual vacíos muestran estado limpio.
- **Criterios Gherkin:**
  - *Dado* el mapa inicial, *cuando* carga la vista, *entonces* se muestran los 12 lugares reales de Loja con pines fotográficos.
  - *Dado* un término de búsqueda, *cuando* el usuario escribe "Café", *entonces* el mapa filtra los marcadores coincidentes.
  - *Dado* un cambio de URL de teselas en `.env`, *cuando* se reinicia la app, *entonces* usa el proveedor configurado.
- **Reglas de Negocio:** Coordenadas reales de la provincia de Loja.
- **UI/UX:** Pines squircle `48x48`, borde blanco, sombra suave y etiqueta inferior.
- **Endpoints/BD:** `GET /api/places`, `GET /api/config/map` | Tabla `Place`.
- **Pruebas:** Verificado en PostgreSQL real y compilación Next.js/Flutter.
