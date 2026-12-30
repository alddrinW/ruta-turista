import { Router } from 'express';
import { prisma } from '../config/prisma';
import { env } from '../config/env';

const router = Router();

/**
 * GET /api/config/map
 * Expone la configuración OpenStreetMap y OSRM desde .env para Web y Mobile.
 */
router.get('/config/map', (_req, res) => {
  res.json({
    osmTileUrl: env.osmTileUrl,
    osmTileAttribution: env.osmTileAttribution,
    osrmApiUrl: env.osrmApiUrl,
    nominatimApiUrl: env.nominatimApiUrl,
    defaultCenter: {
      lat: -3.99313,
      lng: -79.20422,
      zoom: 13,
    },
  });
});

/**
 * GET /api/seasons
 * Lista todas las temporadas turísticas con sus rutas y tramos.
 */
router.get('/seasons', async (_req, res, next) => {
  try {
    const seasons = await prisma.season.findMany({
      orderBy: { startDate: 'asc' },
      include: {
        routes: {
          include: {
            segments: { orderBy: { order: 'asc' } },
          },
        },
        _count: {
          select: { places: true },
        },
      },
    });
    res.json(seasons);
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/routes
 * Lista rutas turísticas filtrables por temporada.
 */
router.get('/routes', async (req, res, next) => {
  try {
    const { seasonId } = req.query;
    const routes = await prisma.route.findMany({
      where: seasonId ? { seasonId: String(seasonId) } : undefined,
      include: {
        season: true,
        segments: { orderBy: { order: 'asc' } },
      },
    });
    res.json(routes);
  } catch (err) {
    next(err);
  }
});

export default router;
