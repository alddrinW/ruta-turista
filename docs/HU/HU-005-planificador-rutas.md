# HU-005: Planificador de Rutas Multimodales y Pasos (OSRM)

- **Código:** HU-005 | **Prioridad:** Alta | **Estado:** Completada
- **Definición:** Como turista, quiero calcular cómo llegar a un comercio en transporte público, caminando, bicicleta o vehículo con pasos detallados.
- **Contexto de Negocio:** Reducir la fricción de desplazamiento entre puntos turísticos y comercios afiliados.
- **Precondiciones:** `OSRM_API_URL` configurado en `.env`.
- **Flujo Principal:** Al pulsar "Cómo llegar", el backend consulta OSRM (con respaldo Haversine), traza la ruta en OpenStreetMap y devuelve 4 modos de transporte con pasos y tarifas.
- **Flujos Alternativos:** Si OSRM externo no responde en 3s, se calcula ruta directa Haversine sin interrumpir al usuario.
- **Criterios Gherkin:**
  - *Dado* un destino seleccionado, *cuando* pulsa "Cómo llegar", *entonces* se muestran 4 modos con duración y costo.
  - *Dado* un modo seleccionado en Flutter, *cuando* toca una opción, *entonces* se abre el desglose paso a paso.
  - *Dado* un fallo de red OSRM, *cuando* solicita ruta, *entonces* responde el cálculo Haversine.
- **Reglas de Negocio:** Timeout OSRM de 3000 ms para garantizar latencia baja.
- **UI/UX:** Tarjeta flotante Origen/Destino y lista limpia de opciones de transporte.
- **Endpoints/BD:** `GET /api/places/route-plan` | Servicio OSRM + cálculo geoespacial.
- **Pruebas:** Verificado con Vitest (`route-plan` devuelve 4 modos y geometría).
