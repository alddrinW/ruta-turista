import { Router } from 'express';
import { z } from 'zod';
import { CouponStatus } from '@prisma/client';
import { prisma } from '../config/prisma';
import { requireAuth, requireRole } from '../middleware/auth';

const router = Router();

/**
 * GET /api/promotions
 * Lista promociones activas de comercios afiliados.
 */
router.get('/promotions', async (req, res, next) => {
  try {
    const { placeId } = req.query;
    const promotions = await prisma.promotion.findMany({
      where: {
        isActive: true,
        ...(placeId ? { placeId: String(placeId) } : {}),
      },
      include: {
        place: {
          select: {
            id: true,
            name: true,
            slug: true,
            category: true,
            locality: true,
            coverImageUrl: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json(promotions);
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/promotions
 * Permite a un comercio o administrador publicar una nueva promoción.
 */
router.post('/promotions', requireAuth, requireRole('MERCHANT', 'ADMIN'), async (req, res, next) => {
  try {
    const data = z
      .object({
        placeId: z.string().uuid(),
        title: z.string().min(3),
        description: z.string().min(5),
        discountPct: z.number().int().min(1).max(90),
        discountLabel: z.string().min(2),
        terms: z.string().min(3),
      })
      .parse(req.body);

    const place = await prisma.place.findUnique({ where: { id: data.placeId } });
    if (!place) {
      res.status(404).json({ error: 'Comercio no encontrado.' });
      return;
    }

    if (req.user!.role === 'MERCHANT' && place.ownerId !== req.user!.userId) {
      res.status(403).json({ error: 'No eres propietario de este comercio.' });
      return;
    }

    const promo = await prisma.promotion.create({
      data: {
        placeId: data.placeId,
        title: data.title,
        description: data.description,
        discountPct: data.discountPct,
        discountLabel: data.discountLabel,
        terms: data.terms,
        validFrom: new Date(),
        validUntil: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
      },
    });
    res.status(201).json(promo);
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/coupons/my
 * Lista los cupones QR generados por el turista autenticado.
 */
router.get('/coupons/my', requireAuth, async (req, res, next) => {
  try {
    const coupons = await prisma.couponQR.findMany({
      where: { userId: req.user!.userId },
      include: {
        promotion: true,
        place: {
          select: { id: true, name: true, locality: true, address: true, coverImageUrl: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json(coupons);
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/coupons/generate
 * Genera un código QR dinámico de un solo uso para una promoción (requiere membresía activa).
 */
router.post('/coupons/generate', requireAuth, async (req, res, next) => {
  try {
    const { promotionId } = z.object({ promotionId: z.string().uuid() }).parse(req.body);

    const activeMembership = await prisma.membership.findFirst({
      where: {
        userId: req.user!.userId,
        status: 'ACTIVE',
        expiresAt: { gt: new Date() },
      },
    });

    if (!activeMembership) {
      res.status(403).json({ error: 'Necesitas un pase de membresía activo para generar cupones QR.' });
      return;
    }

    const promotion = await prisma.promotion.findUnique({
      where: { id: promotionId },
      include: { place: true },
    });

    if (!promotion || !promotion.isActive) {
      res.status(404).json({ error: 'Promoción no disponible.' });
      return;
    }

    const code = `QR-LOJA-${Math.random().toString(36).substring(2, 6).toUpperCase()}-${Date.now().toString().slice(-4)}`;
    const qrPayload = JSON.stringify({
      code,
      placeId: promotion.placeId,
      place: promotion.place.name,
      discount: promotion.discountLabel,
      passCode: activeMembership.passCode,
    });

    const coupon = await prisma.couponQR.create({
      data: {
        code,
        userId: req.user!.userId,
        promotionId: promotion.id,
        placeId: promotion.placeId,
        status: CouponStatus.ACTIVE,
        qrPayload,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      },
      include: {
        promotion: true,
        place: { select: { id: true, name: true, locality: true, address: true } },
      },
    });

    res.status(201).json(coupon);
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/coupons/validate
 * Valida y canjea un código QR en tienda (un solo uso) por un MERCHANT o ADMIN.
 */
router.post('/coupons/validate', requireAuth, requireRole('MERCHANT', 'ADMIN'), async (req, res, next) => {
  try {
    const { code } = z.object({ code: z.string().min(4) }).parse(req.body);

    const coupon = await prisma.couponQR.findUnique({
      where: { code: code.trim() },
      include: {
        promotion: true,
        place: true,
        user: { select: { id: true, fullName: true, email: true } },
      },
    });

    if (!coupon) {
      res.status(404).json({ error: 'Código QR no encontrado.' });
      return;
    }

    if (req.user!.role === 'MERCHANT' && coupon.place.ownerId !== req.user!.userId) {
      res.status(403).json({ error: 'Este cupón pertenece a otro establecimiento afiliado.' });
      return;
    }

    if (coupon.status === CouponStatus.REDEEMED) {
      res.status(409).json({ error: 'Este cupón QR ya fue canjeado anteriormente.' });
      return;
    }

    if (coupon.expiresAt < new Date() || coupon.status === CouponStatus.EXPIRED) {
      res.status(410).json({ error: 'El código QR ha expirado.' });
      return;
    }

    const redeemed = await prisma.couponQR.update({
      where: { id: coupon.id },
      data: {
        status: CouponStatus.REDEEMED,
        redeemedAt: new Date(),
        redeemedById: req.user!.userId,
      },
      include: {
        promotion: true,
        place: { select: { id: true, name: true } },
        user: { select: { id: true, fullName: true, email: true } },
      },
    });

    res.json({
      message: 'Cupón validado y canjeado correctamente.',
      coupon: redeemed,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
