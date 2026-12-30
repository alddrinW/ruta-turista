import { Router } from 'express';
import { z } from 'zod';
import { MembershipStatus, UserRole } from '@prisma/client';
import { prisma } from '../config/prisma';
import { env } from '../config/env';
import { requireAuth, requireRole } from '../middleware/auth';

const router = Router();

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
 * GET /api/admin/metrics
 * Retorna estadísticas globales, desglose por categoría y actividad reciente desde PostgreSQL.
 */
router.get('/metrics', requireAuth, requireRole('ADMIN'), async (_req, res, next) => {
  try {
    const [
      totalUsers,
      totalPlaces,
      totalCategories,
      activeMemberships,
      totalBookings,
      redeemedCoupons,
      activeCoupons,
      totalReviews,
      revenueBookings,
      revenueMemberships,
      placesByCategoryRaw,
      recentBookings,
      recentCoupons,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.place.count(),
      prisma.category.count({ where: { isActive: true } }),
      prisma.membership.count({ where: { status: 'ACTIVE' } }),
      prisma.hotelBooking.count(),
      prisma.couponQR.count({ where: { status: 'REDEEMED' } }),
      prisma.couponQR.count({ where: { status: 'ACTIVE' } }),
      prisma.placeReview.count(),
      prisma.hotelBooking.aggregate({ _sum: { totalUsd: true } }),
      prisma.membership.aggregate({ _sum: { amountPaidUsd: true } }),
      prisma.place.groupBy({
        by: ['category'],
        _count: { _all: true },
      }),
      prisma.hotelBooking.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { fullName: true } },
          place: { select: { name: true } },
        },
      }),
      prisma.couponQR.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { fullName: true } },
          place: { select: { name: true } },
        },
      }),
    ]);

    res.json({
      totalUsers,
      totalPlaces,
      totalCategories,
      activeMemberships,
      totalBookings,
      redeemedCoupons,
      activeCoupons,
      totalReviews,
      bookingsRevenueUsd: Number((revenueBookings._sum.totalUsd || 0).toFixed(2)),
      membershipsRevenueUsd: Number((revenueMemberships._sum.amountPaidUsd || 0).toFixed(2)),
      placesByCategory: placesByCategoryRaw.map((row) => ({
        category: row.category,
        count: row._count._all,
      })),
      recentBookings,
      recentCoupons,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/admin/users
 * Lista todos los usuarios registrados en la plataforma.
 */
router.get('/users', requireAuth, requireRole('ADMIN'), async (_req, res, next) => {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        email: true,
        fullName: true,
        phone: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json(users);
  } catch (err) {
    next(err);
  }
});

/**
 * PATCH /api/admin/users/:id
 * Permite al administrador cambiar el rol o activar/desactivar un usuario.
 */
router.patch('/users/:id', requireAuth, requireRole('ADMIN'), async (req, res, next) => {
  try {
    const data = z
      .object({
        role: z.nativeEnum(UserRole).optional(),
        isActive: z.boolean().optional(),
      })
      .parse(req.body);

    const updated = await prisma.user.update({
      where: { id: String(req.params.id) },
      data,
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        isActive: true,
      },
    });
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/admin/places
 * Lista completa de negocios para administración.
 */
router.get('/places', requireAuth, requireRole('ADMIN'), async (_req, res, next) => {
  try {
    const places = await prisma.place.findMany({
      include: {
        owner: { select: { id: true, fullName: true, email: true } },
        season: { select: { id: true, name: true } },
        categoryRef: { select: { id: true, name: true, slug: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json(places);
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/admin/places
 * Registra un nuevo negocio/establecimiento desde el panel de administrador.
 */
router.post('/places', requireAuth, requireRole('ADMIN'), async (req, res, next) => {
  try {
    const data = z
      .object({
        name: z.string().min(2),
        category: z.string().min(2),
        seasonId: z.string().uuid().optional().nullable(),
        ownerId: z.string().uuid().optional(),
        locality: z.string().min(2),
        description: z.string().min(5),
        address: z.string().min(4),
        latitude: z.number().min(-90).max(90),
        longitude: z.number().min(-180).max(180),
        phone: z.string().optional(),
        openHours: z.string().min(2),
        coverImageUrl: z.string().url().optional(),
        galleryUrls: z.array(z.string().url()).min(1).max(4).optional(),
        memberDiscountPct: z.number().int().min(0).max(90).default(10),
        isPartner: z.boolean().default(true),
      })
      .parse(req.body);

    const gallery =
      data.galleryUrls && data.galleryUrls.length > 0
        ? data.galleryUrls.slice(0, 4)
        : data.coverImageUrl
        ? [data.coverImageUrl]
        : [];

    if (gallery.length === 0) {
      res.status(400).json({ error: 'Debes subir al menos 1 imagen (máximo 4).' });
      return;
    }

    const baseSlug = data.name
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    const slug = `${baseSlug}-${Date.now().toString().slice(-4)}`;

    const catRecord = await prisma.category.findFirst({
      where: { OR: [{ slug: data.category }, { id: data.category }] },
    });

    const place = await prisma.place.create({
      data: {
        ownerId: data.ownerId || req.user!.userId,
        seasonId: data.seasonId || null,
        categoryId: catRecord?.id || null,
        category: catRecord?.slug || data.category,
        name: data.name,
        slug,
        locality: data.locality,
        description: data.description,
        address: data.address,
        latitude: data.latitude,
        longitude: data.longitude,
        phone: data.phone,
        openHours: data.openHours,
        coverImageUrl: gallery[0],
        galleryUrls: gallery,
        memberDiscountPct: data.memberDiscountPct,
        isPartner: data.isPartner,
      },
      include: {
        season: { select: { id: true, name: true } },
        categoryRef: { select: { id: true, name: true, slug: true } },
      },
    });

    res.status(201).json(place);
  } catch (err) {
    next(err);
  }
});

/**
 * PATCH /api/admin/places/:id
 * Edita un negocio existente (nombre, categoría, horario, descuento, estado abierto).
 */
router.patch('/places/:id', requireAuth, requireRole('ADMIN'), async (req, res, next) => {
  try {
    const data = z
      .object({
        name: z.string().min(2).optional(),
        category: z.string().min(2).optional(),
        seasonId: z.string().uuid().nullable().optional(),
        locality: z.string().min(2).optional(),
        description: z.string().min(5).optional(),
        address: z.string().min(4).optional(),
        openHours: z.string().min(2).optional(),
        isOpenNow: z.boolean().optional(),
        memberDiscountPct: z.number().int().min(0).max(90).optional(),
        coverImageUrl: z.string().url().optional(),
      })
      .parse(req.body);

    let categoryId: string | undefined;
    let categorySlug: string | undefined;
    if (data.category) {
      const catRecord = await prisma.category.findFirst({
        where: { OR: [{ slug: data.category }, { id: data.category }] },
      });
      categoryId = catRecord?.id;
      categorySlug = catRecord?.slug || data.category;
    }

    const updated = await prisma.place.update({
      where: { id: String(req.params.id) },
      data: {
        ...data,
        ...(categorySlug ? { category: categorySlug } : {}),
        ...(categoryId ? { categoryId } : {}),
      },
    });

    res.json(updated);
  } catch (err) {
    next(err);
  }
});

/**
 * DELETE /api/admin/places/:id
 * Elimina un comercio del catálogo.
 */
router.delete('/places/:id', requireAuth, requireRole('ADMIN'), async (req, res, next) => {
  try {
    await prisma.place.delete({ where: { id: String(req.params.id) } });
    res.json({ message: 'Negocio eliminado correctamente.' });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/admin/memberships/plans
 * Lista todos los planes de membresía (activos e inactivos) para edición.
 */
router.get('/memberships/plans', requireAuth, requireRole('ADMIN'), async (_req, res, next) => {
  try {
    const plans = await prisma.membershipPlan.findMany({
      orderBy: { priceUsd: 'asc' },
      include: { _count: { select: { memberships: true } } },
    });
    res.json(plans);
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/admin/memberships/plans
 * Crea un nuevo plan de membresía.
 */
router.post('/memberships/plans', requireAuth, requireRole('ADMIN'), async (req, res, next) => {
  try {
    const data = z
      .object({
        name: z.string().min(3),
        description: z.string().min(5),
        priceUsd: z.number().positive(),
        durationDays: z.number().int().min(1),
        benefits: z.array(z.string()).min(1),
        isActive: z.boolean().default(true),
      })
      .parse(req.body);

    const slug = `${data.name
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString().slice(-4)}`;

    const plan = await prisma.membershipPlan.create({
      data: {
        slug,
        name: data.name,
        description: data.description,
        priceUsd: data.priceUsd,
        durationDays: data.durationDays,
        benefits: data.benefits,
        isActive: data.isActive,
      },
    });
    res.status(201).json(plan);
  } catch (err) {
    next(err);
  }
});

/**
 * PATCH /api/admin/memberships/plans/:id
 * Edita precio, duración, beneficios o estado de un plan de membresía.
 */
router.patch('/memberships/plans/:id', requireAuth, requireRole('ADMIN'), async (req, res, next) => {
  try {
    const data = z
      .object({
        name: z.string().min(3).optional(),
        description: z.string().min(5).optional(),
        priceUsd: z.number().positive().optional(),
        durationDays: z.number().int().min(1).optional(),
        benefits: z.array(z.string()).optional(),
        isActive: z.boolean().optional(),
      })
      .parse(req.body);

    const updated = await prisma.membershipPlan.update({
      where: { id: String(req.params.id) },
      data,
    });
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/admin/memberships
 * Lista todas las membresías emitidas a turistas.
 */
router.get('/memberships', requireAuth, requireRole('ADMIN'), async (_req, res, next) => {
  try {
    const list = await prisma.membership.findMany({
      include: {
        user: { select: { id: true, fullName: true, email: true } },
        plan: { select: { id: true, name: true, priceUsd: true } },
      },
      orderBy: { purchasedAt: 'desc' },
    });
    res.json(list);
  } catch (err) {
    next(err);
  }
});

/**
 * PATCH /api/admin/memberships/:id
 * Modifica el estado o fecha de vencimiento de una membresía de usuario.
 */
router.patch('/memberships/:id', requireAuth, requireRole('ADMIN'), async (req, res, next) => {
  try {
    const data = z
      .object({
        status: z.nativeEnum(MembershipStatus).optional(),
        expiresAt: z.string().datetime().optional(),
      })
      .parse(req.body);

    const updated = await prisma.membership.update({
      where: { id: String(req.params.id) },
      data: {
        ...(data.status ? { status: data.status } : {}),
        ...(data.expiresAt ? { expiresAt: new Date(data.expiresAt) } : {}),
      },
    });
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/admin/seasons
 * Crea una nueva temporada turística oficial.
 */
router.post('/seasons', requireAuth, requireRole('ADMIN'), async (req, res, next) => {
  try {
    const data = z
      .object({
        name: z.string().min(3),
        subtitle: z.string().min(3),
        description: z.string().min(5),
        startDate: z.string(),
        endDate: z.string(),
        accentColor: z.string().default('#2563EB'),
        isActive: z.boolean().default(true),
      })
      .parse(req.body);

    const slug = `${data.name
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString().slice(-4)}`;

    const season = await prisma.season.create({
      data: {
        slug,
        name: data.name,
        subtitle: data.subtitle,
        description: data.description,
        startDate: new Date(data.startDate),
        endDate: new Date(data.endDate),
        accentColor: data.accentColor,
        isActive: data.isActive,
      },
    });
    res.status(201).json(season);
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/admin/routes
 * Crea una ruta interactiva para una temporada a partir de paradas/negocios seleccionados en el mapa.
 */
router.post('/routes', requireAuth, requireRole('ADMIN'), async (req, res, next) => {
  try {
    const data = z
      .object({
        seasonId: z.string().uuid(),
        name: z.string().min(3),
        description: z.string().min(5),
        difficulty: z.enum(['Suave', 'Moderada', 'Exigente']).default('Moderada'),
        transportMode: z.enum(['WALKING', 'TRANSIT', 'CYCLING', 'DRIVING']).default('WALKING'),
        waypoints: z
          .array(
            z.object({
              lat: z.number().min(-90).max(90),
              lng: z.number().min(-180).max(180),
              label: z.string().min(1),
              placeId: z.string().uuid().optional().nullable(),
            })
          )
          .min(2),
      })
      .parse(req.body);

    const speedKmh =
      data.transportMode === 'WALKING'
        ? 4.5
        : data.transportMode === 'CYCLING'
        ? 14
        : data.transportMode === 'TRANSIT'
        ? 22
        : 32;

    let fullPolyline: Array<{ lat: number; lng: number; label?: string }> = [];
    const segmentsData: Array<{
      order: number;
      name: string;
      dateLabel: string;
      originName: string;
      destinationName: string;
      distanceKm: number;
      estimatedMinutes: number;
      transportMode: string;
      costUsd: number;
      polyline: Array<{ lat: number; lng: number }>;
      highlights: string;
    }> = [];

    let totalDistanceKm = 0;
    let totalMinutes = 0;

    // Intentar trazar por calles reales con OSRM, con respaldo Haversine por tramo
    try {
      const coords = data.waypoints.map((w) => `${w.lng},${w.lat}`).join(';');
      const profile =
        data.transportMode === 'WALKING'
          ? 'foot'
          : data.transportMode === 'CYCLING'
          ? 'bike'
          : 'driving';
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 3500);
      const osrmResp = await fetch(
        `${env.osrmApiUrl}/route/v1/${profile}/${coords}?overview=full&geometries=geojson`,
        { signal: controller.signal }
      );
      clearTimeout(timeout);
      if (osrmResp.ok) {
        const json = (await osrmResp.json()) as {
          routes?: Array<{ geometry?: { coordinates: [number, number][] } }>;
        };
        const coordsList = json.routes?.[0]?.geometry?.coordinates;
        if (coordsList && coordsList.length > 1) {
          fullPolyline = coordsList.map(([lng, lat]) => ({ lat, lng }));
        }
      }
    } catch {
      // Respaldo Haversine si OSRM no responde
    }

    if (fullPolyline.length < 2) {
      fullPolyline = data.waypoints.map((w) => ({ lat: w.lat, lng: w.lng, label: w.label }));
    }

    for (let i = 0; i < data.waypoints.length - 1; i++) {
      const from = data.waypoints[i];
      const to = data.waypoints[i + 1];
      const segKm = Math.max(0.15, Number(haversineKm(from.lat, from.lng, to.lat, to.lng).toFixed(2)));
      const segMin = Math.max(2, Math.round((segKm / speedKmh) * 60));
      totalDistanceKm += segKm;
      totalMinutes += segMin;

      segmentsData.push({
        order: i + 1,
        name: `${from.label} - ${to.label}`,
        dateLabel: 'Temporada activa',
        originName: from.label,
        destinationName: to.label,
        distanceKm: segKm,
        estimatedMinutes: segMin,
        transportMode: data.transportMode,
        costUsd: data.transportMode === 'TRANSIT' ? 0.35 : 0,
        polyline: [
          { lat: from.lat, lng: from.lng },
          { lat: to.lat, lng: to.lng },
        ],
        highlights: `Tramo ${i + 1} hacia ${to.label}`,
      });
    }

    const placeIds = data.waypoints
      .map((w) => w.placeId)
      .filter((id): id is string => Boolean(id));
    if (placeIds.length > 0) {
      await prisma.place.updateMany({
        where: { id: { in: placeIds } },
        data: { seasonId: data.seasonId },
      });
    }

    const route = await prisma.route.create({
      data: {
        seasonId: data.seasonId,
        name: data.name,
        description: data.description,
        totalDistanceKm: Number(totalDistanceKm.toFixed(2)),
        estimatedMinutes: totalMinutes,
        difficulty: data.difficulty,
        polyline: fullPolyline,
        segments: {
          create: segmentsData,
        },
      },
      include: {
        segments: { orderBy: { order: 'asc' } },
      },
    });

    res.status(201).json(route);
  } catch (err) {
    next(err);
  }
});

/**
 * PATCH /api/admin/routes/:id
 * Actualiza una ruta registrada (nombre, descripción, dificultad, modo y/o paradas).
 */
router.patch('/routes/:id', requireAuth, requireRole('ADMIN'), async (req, res, next) => {
  try {
    const id = String(req.params.id);
    const data = z
      .object({
        name: z.string().min(3).optional(),
        description: z.string().min(5).optional(),
        difficulty: z.enum(['Suave', 'Moderada', 'Exigente']).optional(),
        transportMode: z.enum(['WALKING', 'TRANSIT', 'CYCLING', 'DRIVING']).optional(),
        waypoints: z
          .array(
            z.object({
              lat: z.number().min(-90).max(90),
              lng: z.number().min(-180).max(180),
              label: z.string().min(1),
              placeId: z.string().uuid().optional().nullable(),
            })
          )
          .min(2)
          .optional(),
      })
      .parse(req.body);

    const existing = await prisma.route.findUnique({ where: { id } });
    if (!existing) {
      res.status(404).json({ error: 'Ruta no encontrada.' });
      return;
    }

    if (data.waypoints && data.waypoints.length >= 2) {
      const mode = data.transportMode || 'WALKING';
      const speedKmh =
        mode === 'WALKING' ? 4.5 : mode === 'CYCLING' ? 14 : mode === 'TRANSIT' ? 22 : 32;

      let totalDistanceKm = 0;
      let totalMinutes = 0;
      const segmentsData: Array<{
        order: number;
        name: string;
        dateLabel: string;
        originName: string;
        destinationName: string;
        distanceKm: number;
        estimatedMinutes: number;
        transportMode: string;
        costUsd: number;
        polyline: Array<{ lat: number; lng: number }>;
        highlights: string;
      }> = [];

      for (let i = 0; i < data.waypoints.length - 1; i++) {
        const from = data.waypoints[i];
        const to = data.waypoints[i + 1];
        const segKm = Math.max(0.15, Number(haversineKm(from.lat, from.lng, to.lat, to.lng).toFixed(2)));
        const segMin = Math.max(2, Math.round((segKm / speedKmh) * 60));
        totalDistanceKm += segKm;
        totalMinutes += segMin;
        segmentsData.push({
          order: i + 1,
          name: `${from.label} - ${to.label}`,
          dateLabel: 'Temporada activa',
          originName: from.label,
          destinationName: to.label,
          distanceKm: segKm,
          estimatedMinutes: segMin,
          transportMode: mode,
          costUsd: mode === 'TRANSIT' ? 0.35 : 0,
          polyline: [
            { lat: from.lat, lng: from.lng },
            { lat: to.lat, lng: to.lng },
          ],
          highlights: `Tramo ${i + 1} hacia ${to.label}`,
        });
      }

      await prisma.routeSegment.deleteMany({ where: { routeId: id } });
      const updated = await prisma.route.update({
        where: { id },
        data: {
          name: data.name ?? existing.name,
          description: data.description ?? existing.description,
          difficulty: data.difficulty ?? existing.difficulty,
          totalDistanceKm: Number(totalDistanceKm.toFixed(2)),
          estimatedMinutes: totalMinutes,
          polyline: data.waypoints.map((w) => ({ lat: w.lat, lng: w.lng, label: w.label })),
          segments: { create: segmentsData },
        },
        include: { segments: { orderBy: { order: 'asc' } } },
      });
      res.json(updated);
      return;
    }

    const updated = await prisma.route.update({
      where: { id },
      data: {
        ...(data.name ? { name: data.name } : {}),
        ...(data.description ? { description: data.description } : {}),
        ...(data.difficulty ? { difficulty: data.difficulty } : {}),
      },
      include: { segments: { orderBy: { order: 'asc' } } },
    });
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

/**
 * DELETE /api/admin/routes/:id
 * Elimina una ruta de temporada.
 */
router.delete('/routes/:id', requireAuth, requireRole('ADMIN'), async (req, res, next) => {
  try {
    await prisma.route.delete({ where: { id: String(req.params.id) } });
    res.json({ message: 'Ruta eliminada correctamente.' });
  } catch (err) {
    next(err);
  }
});

/**
 * PATCH /api/admin/seasons/:id
 * Edita nombre, subtítulo, descripción, fechas o estado activo de una temporada turística.
 */
router.patch('/seasons/:id', requireAuth, requireRole('ADMIN'), async (req, res, next) => {
  try {
    const data = z
      .object({
        name: z.string().min(3).optional(),
        subtitle: z.string().min(3).optional(),
        description: z.string().min(5).optional(),
        startDate: z.string().optional(),
        endDate: z.string().optional(),
        isActive: z.boolean().optional(),
      })
      .parse(req.body);

    const updated = await prisma.season.update({
      where: { id: String(req.params.id) },
      data: {
        ...(data.name ? { name: data.name } : {}),
        ...(data.subtitle ? { subtitle: data.subtitle } : {}),
        ...(data.description ? { description: data.description } : {}),
        ...(data.startDate ? { startDate: new Date(data.startDate) } : {}),
        ...(data.endDate ? { endDate: new Date(data.endDate) } : {}),
        ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
      },
    });
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

/**
 * DELETE /api/admin/seasons/:id
 * Elimina una temporada turística y sus rutas asociadas.
 */
router.delete('/seasons/:id', requireAuth, requireRole('ADMIN'), async (req, res, next) => {
  try {
    const id = String(req.params.id);
    await prisma.place.updateMany({ where: { seasonId: id }, data: { seasonId: null } });
    await prisma.season.delete({ where: { id } });
    res.json({ message: 'Temporada eliminada correctamente.' });
  } catch (err) {
    next(err);
  }
});

export default router;
