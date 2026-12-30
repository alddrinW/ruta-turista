# HU-003: Cambio de Temporada Turística (Peregrino / Artes Vivas)

- **Código:** HU-003 | **Prioridad:** Alta | **Estado:** Completada
- **Definición:** Como turista, quiero alternar entre la Ruta del Peregrino (Agosto) y Artes Vivas (Noviembre) para ver los tramos y comercios de cada temporada.
- **Contexto de Negocio:** La provincia de Loja concentra su flujo turístico en estas dos temporadas anuales.
- **Precondiciones:** Temporadas y polilíneas cargadas en `Season`, `Route`, `RouteSegment`.
- **Flujo Principal:** Al seleccionar una temporada, el mapa traza la polilínea oficial de la ruta y filtra los comercios asociados.
- **Flujos Alternativos:** Selección "Todas las temporadas" muestra el catálogo completo.
- **Criterios Gherkin:**
  - *Dado* el selector de temporada, *cuando* elige "Ruta del Peregrino", *entonces* se trazan los 71 km desde El Cisne a Loja.
  - *Dado* el selector, *cuando* elige "Artes Vivas", *entonces* se centra en el casco céntrico de Loja.
  - *Dado* el listado de tramos, *cuando* se consulta, *entonces* muestra distancia y puntos clave.
- **Reglas de Negocio:** Tres tramos oficiales de agosto (21 km, 13 km, 37 km).
- **UI/UX:** Botones redondeados de temporada y polilínea azul `#2563EB`.
- **Endpoints/BD:** `GET /api/seasons`, `GET /api/routes` | Tablas `Season`, `Route`, `RouteSegment`.
- **Pruebas:** Verificado con Vitest sobre PostgreSQL real.
