import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { env } from '../config/env';
import { requireAuth, requireRole } from '../middleware/auth';

const router = Router();

const createPlaceSchema = z.object({
  seasonId: z.string().uuid().optional().nullable(),
  name: z.string().min(2),
  category: z.string().min(2),
  locality: z.string().min(2),
  description: z.string().min(10),
  address: z.string().min(4),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  phone: z.string().optional(),
  openHours: z.string().min(2),
  coverImageUrl: z.string().url(),
  galleryUrls: z.array(z.string().url()).optional(),
  memberDiscountPct: z.number().int().min(0).max(80).optional(),
});

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/**
 * GET /api/places
 * Lista comercios y puntos turísticos con filtros por temporada, categoría, localidad y búsqueda.
 */
router.get('/', async (req, res, next) => {
  try {
    const { seasonId, category, locality, search, ownerId } = req.query;
    const places = await prisma.place.findMany({
      where: {
        ...(seasonId ? { seasonId: String(seasonId) } : {}),
        ...(category ? { category: String(category) } : {}),
        ...(locality ? { locality: { contains: String(locality), mode: 'insensitive' } } : {}),
        ...(ownerId ? { ownerId: String(ownerId) } : {}),
        ...(search
          ? {
              OR: [
                { name: { contains: String(search), mode: 'insensitive' } },
                { description: { contains: String(search), mode: 'insensitive' } },
                { locality: { contains: String(search), mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      include: {
        season: { select: { id: true, slug: true, name: true } },
        promotions: { where: { isActive: true } },
        rooms: { where: { isActive: true } },
      },
      orderBy: [{ rating: 'desc' }, { name: 'asc' }],
    });
    res.json(places);
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/places/route-plan
 * Calcula opciones de ruta entre dos puntos usando OSRM (OpenStreetMap) con respaldo Haversine.
 */
router.get('/route-plan', async (req, res, next) => {
  try {
    const fromLat = Number(req.query.fromLat ?? -3.99313);
    const fromLng = Number(req.query.fromLng ?? -79.20422);
    const toLat = Number(req.query.toLat ?? -3.9889);
    const toLng = Number(req.query.toLng ?? -79.2015);

    const directKm = Math.max(0.2, Number(haversineKm(fromLat, fromLng, toLat, toLng).toFixed(2)));
    let geometry: Array<{ lat: number; lng: number }> = [
      { lat: fromLat, lng: fromLng },
      { lat: toLat, lng: toLng },
    ];
    let osrmDistanceKm = directKm;

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 3000);
      const osrmUrl = `${env.osrmApiUrl}/route/v1/driving/${fromLng},${fromLat};${toLng},${toLat}?overview=full&geometries=geojson`;
      const resp = await fetch(osrmUrl, { signal: controller.signal });
      clearTimeout(timeout);
      if (resp.ok) {
        const json = (await resp.json()) as {
          routes?: Array<{ distance: number; geometry: { coordinates: [number, number][] } }>;
        };
        const first = json.routes?.[0];
        if (first && first.geometry?.coordinates?.length) {
          osrmDistanceKm = Math.max(0.2, Number((first.distance / 1000).toFixed(2)));
          geometry = first.geometry.coordinates.map(([lng, lat]) => ({ lat, lng }));
        }
      }
    } catch {
      // Fallback limpio si OSRM externo no responde en entornos offline
    }

    const walkMinutes = Math.max(4, Math.round((osrmDistanceKm / 4.5) * 60));
    const bikeMinutes = Math.max(2, Math.round((osrmDistanceKm / 14) * 60));
    const driveMinutes = Math.max(2, Math.round((osrmDistanceKm / 32) * 60));
    const transitMinutes = Math.max(5, Math.round((osrmDistanceKm / 24) * 60) + 4);

    const transitCost = osrmDistanceKm > 10 ? 2.5 : 0.35;
    const transitLines = osrmDistanceKm > 10 ? ['Cooperativa Loja', 'Ruta Catamayo'] : ['Línea 6', 'Línea 12'];

    res.json({
      distanceKm: osrmDistanceKm,
      geometry,
      modes: [
        {
          mode: 'TRANSIT',
          label: 'Transporte',
          durationMinutes: transitMinutes,
          costUsd: transitCost,
          options: [
            {
              id: 'fastest',
              tag: 'Más rápida',
              durationMinutes: transitMinutes,
              distanceKm: osrmDistanceKm,
              costUsd: transitCost,
              lines: transitLines,
              walkMeters: 250,
              steps: [
                { type: 'WALK', title: 'Camina hasta la parada cercana', detail: '3 min • 250 m' },
                {
                  type: 'TRANSIT',
                  title: `Aborda ${transitLines.join(' → ')}`,
                  detail: `${Math.max(3, transitMinutes - 3)} min • Tarifa $${transitCost.toFixed(2)}`,
                },
              ],
            },
            {
              id: 'direct',
              tag: 'Ruta directa',
              durationMinutes: transitMinutes + 6,
              distanceKm: Number((osrmDistanceKm * 1.08).toFixed(2)),
              costUsd: Number((transitCost * 0.85).toFixed(2)),
              lines: [transitLines[0]],
              walkMeters: 420,
              steps: [
                { type: 'WALK', title: 'Camina hacia avenida principal', detail: '5 min • 420 m' },
                {
                  type: 'TRANSIT',
                  title: `Unidad ${transitLines[0]}`,
                  detail: `${transitMinutes + 1} min • Sin transbordos`,
                },
              ],
            },
          ],
        },
        {
          mode: 'WALKING',
          label: 'Caminando',
          durationMinutes: walkMinutes,
          costUsd: 0,
          options: [
            {
              id: 'walk-scenic',
              tag: 'Sendero peatonal',
              durationMinutes: walkMinutes,
              distanceKm: osrmDistanceKm,
              costUsd: 0,
              lines: [],
              walkMeters: Math.round(osrmDistanceKm * 1000),
              steps: [
                {
                  type: 'WALK',
                  title: 'Recorrido peatonal por la ruta turística',
                  detail: `${walkMinutes} min • ${osrmDistanceKm} km`,
                },
              ],
            },
          ],
        },
        {
          mode: 'CYCLING',
          label: 'Bicicleta',
          durationMinutes: bikeMinutes,
          costUsd: 0,
          options: [
            {
              id: 'bike-main',
              tag: 'Ciclovía / Vía segura',
              durationMinutes: bikeMinutes,
              distanceKm: osrmDistanceKm,
              costUsd: 0,
              lines: [],
              walkMeters: 0,
              steps: [
                {
                  type: 'CYCLING',
                  title: 'Trayecto en bicicleta',
                  detail: `${bikeMinutes} min • ${osrmDistanceKm} km`,
                },
              ],
            },
          ],
        },
        {
          mode: 'DRIVING',
          label: 'Vehículo',
          durationMinutes: driveMinutes,
          costUsd: Number((osrmDistanceKm * 0.45).toFixed(2)),
          options: [
            {
              id: 'drive-main',
              tag: 'Vía principal',
              durationMinutes: driveMinutes,
              distanceKm: osrmDistanceKm,
              costUsd: Number((osrmDistanceKm * 0.45).toFixed(2)),
              lines: [],
              walkMeters: 0,
              steps: [
                {
                  type: 'DRIVING',
                  title: 'Conduce por vía intercantonal / urbana',
                  detail: `${driveMinutes} min • ${osrmDistanceKm} km`,
                },
              ],
            },
          ],
        },
      ],
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/places/:idOrSlug
 * Obtiene el detalle completo de un comercio o punto turístico, sus habitaciones, promociones y reseñas.
 */
router.get('/:idOrSlug', async (req, res, next) => {
  try {
    const key = String(req.params.idOrSlug);
    const place = await prisma.place.findFirst({
      where: { OR: [{ id: key }, { slug: key }] },
      include: {
        season: true,
        owner: { select: { id: true, fullName: true, phone: true } },
        promotions: { where: { isActive: true }, orderBy: { createdAt: 'desc' } },
        rooms: { where: { isActive: true }, orderBy: { basePriceUsd: 'asc' } },
        reviews: {
          include: { user: { select: { id: true, fullName: true, avatarUrl: true } } },
          orderBy: { createdAt: 'desc' },
          take: 20,
        },
      },
    });

    if (!place) {
      res.status(404).json({ error: 'Lugar o comercio no encontrado.' });
      return;
    }

    res.json(place);
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/places
 * Crea un nuevo comercio afiliado (solo MERCHANT o ADMIN).
 */
router.post('/', requireAuth, requireRole('MERCHANT', 'ADMIN'), async (req, res, next) => {
  try {
    const data = createPlaceSchema.parse(req.body);
    const baseSlug = data.name
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    const slug = `${baseSlug}-${Date.now().toString().slice(-4)}`;

    const place = await prisma.place.create({
      data: {
        ownerId: req.user!.userId,
        seasonId: data.seasonId || null,
        name: data.name,
        slug,
        category: data.category,
        locality: data.locality,
        description: data.description,
        address: data.address,
        latitude: data.latitude,
        longitude: data.longitude,
        phone: data.phone,
        openHours: data.openHours,
        coverImageUrl: data.coverImageUrl,
        galleryUrls: data.galleryUrls || [data.coverImageUrl],
        memberDiscountPct: data.memberDiscountPct ?? 10,
      },
    });

    res.status(201).json(place);
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/places/:id/reviews
 * Publica una reseña real de usuario y recalcula el promedio del lugar.
 */
router.post('/:id/reviews', requireAuth, async (req, res, next) => {
  try {
    const body = z
      .object({
        rating: z.number().int().min(1).max(5),
        comment: z.string().min(3).max(500),
      })
      .parse(req.body);

    const place = await prisma.place.findUnique({ where: { id: String(req.params.id) } });
    if (!place) {
      res.status(404).json({ error: 'Lugar no encontrado.' });
      return;
    }

    const review = await prisma.placeReview.create({
      data: {
        placeId: place.id,
        userId: req.user!.userId,
        rating: body.rating,
        comment: body.comment,
      },
      include: { user: { select: { id: true, fullName: true, avatarUrl: true } } },
    });

    const stats = await prisma.placeReview.aggregate({
      where: { placeId: place.id },
      _avg: { rating: true },
      _count: { rating: true },
    });

    await prisma.place.update({
      where: { id: place.id },
      data: {
        rating: Number((stats._avg.rating || place.rating).toFixed(1)),
        reviewCount: stats._count.rating,
      },
    });

    res.status(201).json(review);
  } catch (err) {
    next(err);
  }
});

export default router;
