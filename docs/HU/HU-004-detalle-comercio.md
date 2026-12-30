# HU-004: Detalle de Comercio, Galería y Reseñas

- **Código:** HU-004 | **Prioridad:** Alta | **Estado:** Completada
- **Definición:** Como turista, quiero ver la ficha completa de un comercio con calificación, horarios y fotografías reales para decidir mi visita.
- **Contexto de Negocio:** Dar confianza al visitante con información verídica y reseñas de otros turistas.
- **Precondiciones:** Registro existente en `Place`.
- **Flujo Principal:** Al tocar un pin o elemento de lista, se abre el panel/hoja inferior con galería horizontal, calificación, dirección, horario y reseñas.
- **Flujos Alternativos:** Usuario autenticado puede publicar nueva reseña en `POST /api/places/:id/reviews`.
- **Criterios Gherkin:**
  - *Dado* un lugar seleccionado, *cuando* se abre su detalle, *entonces* muestra rating, conteo de reseñas y galería.
  - *Dado* un turista autenticado, *cuando* envía una reseña, *entonces* se recalcula el promedio en PostgreSQL.
  - *Dado* un slug inexistente, *cuando* se consulta, *entonces* devuelve HTTP `404`.
- **Reglas de Negocio:** Rating de 1 a 5 estrellas validado por Zod.
- **UI/UX:** Inspirado en las capturas adjuntas: hoja blanca redondeada y vista hero en móvil.
- **Endpoints/BD:** `GET /api/places/:idOrSlug`, `POST /api/places/:id/reviews` | Tablas `Place`, `PlaceReview`.
- **Pruebas:** Verificado en API y UI Web/Mobile.
