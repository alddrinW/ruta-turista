import { Router } from 'express';
import { z } from 'zod';
import { MembershipStatus } from '@prisma/client';
import { prisma } from '../config/prisma';
import { requireAuth } from '../middleware/auth';

const router = Router();

/**
 * GET /api/memberships/plans
 * Lista los planes de membresía turística disponibles.
 */
router.get('/plans', async (_req, res, next) => {
  try {
    const plans = await prisma.membershipPlan.findMany({
      where: { isActive: true },
      orderBy: { priceUsd: 'asc' },
    });
    res.json(plans);
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/memberships/my
 * Obtiene el historial y estado actual de membresía del turista autenticado.
 */
router.get('/my', requireAuth, async (req, res, next) => {
  try {
    const memberships = await prisma.membership.findMany({
      where: { userId: req.user!.userId },
      include: { plan: true },
      orderBy: { purchasedAt: 'desc' },
    });
    res.json(memberships);
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/memberships/subscribe
 * Adquiere un pase de membresía turística y genera su código de pase único.
 */
router.post('/subscribe', requireAuth, async (req, res, next) => {
  try {
    const { planId, paymentMethod } = z
      .object({
        planId: z.string().uuid(),
        paymentMethod: z.enum(['PAYPHONE', 'DEUNA', 'AHORITA']).default('PAYPHONE'),
      })
      .parse(req.body);

    const plan = await prisma.membershipPlan.findUnique({ where: { id: planId } });
    if (!plan || !plan.isActive) {
      res.status(404).json({ error: 'Plan de membresía no disponible.' });
      return;
    }

    // Marcar membresías previas activas como expiradas si renueva
    await prisma.membership.updateMany({
      where: { userId: req.user!.userId, status: MembershipStatus.ACTIVE },
      data: { status: MembershipStatus.EXPIRED },
    });

    const expiresAt = new Date(Date.now() + plan.durationDays * 24 * 60 * 60 * 1000);
    const passCode = `LOJA-${Math.random().toString(36).substring(2, 6).toUpperCase()}-${Date.now().toString().slice(-4)}`;
    const paymentRef = `${paymentMethod}-TXN-${Date.now().toString().slice(-6)}`;

    const membership = await prisma.membership.create({
      data: {
        userId: req.user!.userId,
        planId: plan.id,
        status: MembershipStatus.ACTIVE,
        passCode,
        expiresAt,
        paymentRef,
        amountPaidUsd: plan.priceUsd,
      },
      include: { plan: true },
    });

    res.status(201).json(membership);
  } catch (err) {
    next(err);
  }
});

export default router;
