import { Router } from 'express';
import { z } from 'zod';
import { BookingStatus } from '@prisma/client';
import { prisma } from '../config/prisma';
import { requireAuth, requireRole } from '../middleware/auth';

const router = Router();

/**
 * GET /api/bookings/my
 * Lista las reservas hoteleras del turista autenticado.
 */
router.get('/my', requireAuth, async (req, res, next) => {
  try {
    const bookings = await prisma.hotelBooking.findMany({
      where: { userId: req.user!.userId },
      include: {
        place: { select: { id: true, name: true, locality: true, address: true, coverImageUrl: true } },
        room: true,
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json(bookings);
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/bookings/merchant
 * Lista reservas recibidas en los hoteles del comercio autenticado (o todas para ADMIN).
 */
router.get('/merchant', requireAuth, requireRole('MERCHANT', 'ADMIN'), async (req, res, next) => {
  try {
    const bookings = await prisma.hotelBooking.findMany({
      where: req.user!.role === 'ADMIN' ? undefined : { place: { ownerId: req.user!.userId } },
      include: {
        user: { select: { id: true, fullName: true, email: true, phone: true } },
        place: { select: { id: true, name: true, locality: true } },
        room: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json(bookings);
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/bookings
 * Crea una reserva hotelera aplicando automáticamente tarifa de miembro si tiene pase activo.
 */
router.post('/', requireAuth, async (req, res, next) => {
  try {
    const data = z
      .object({
        roomId: z.string().uuid(),
        checkIn: z.string().datetime(),
        checkOut: z.string().datetime(),
        guests: z.number().int().min(1).max(8),
        notes: z.string().max(300).optional(),
      })
      .parse(req.body);

    const checkInDate = new Date(data.checkIn);
    const checkOutDate = new Date(data.checkOut);
    const diffMs = checkOutDate.getTime() - checkInDate.getTime();
    const nights = Math.max(1, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));

    if (checkOutDate <= checkInDate) {
      res.status(400).json({ error: 'La fecha de salida debe ser posterior a la de entrada.' });
      return;
    }

    const room = await prisma.hotelRoom.findUnique({
      where: { id: data.roomId },
      include: { place: true },
    });

    if (!room || !room.isActive) {
      res.status(404).json({ error: 'Habitación no disponible.' });
      return;
    }

    if (data.guests > room.capacity) {
      res.status(400).json({ error: `La capacidad máxima de esta habitación es de ${room.capacity} huéspedes.` });
      return;
    }

    const activeMembership = await prisma.membership.findFirst({
      where: { userId: req.user!.userId, status: 'ACTIVE', expiresAt: { gt: new Date() } },
    });

    const unitPrice = activeMembership ? room.memberPriceUsd : room.basePriceUsd;
    const discountApplied = activeMembership
      ? Number(((room.basePriceUsd - room.memberPriceUsd) * nights).toFixed(2))
      : 0;
    const totalUsd = Number((unitPrice * nights).toFixed(2));
    const bookingCode = `RES-LOJA-${Math.floor(1000 + Math.random() * 9000)}`;

    const booking = await prisma.hotelBooking.create({
      data: {
        bookingCode,
        userId: req.user!.userId,
        placeId: room.placeId,
        roomId: room.id,
        checkIn: checkInDate,
        checkOut: checkOutDate,
        guests: data.guests,
        nights,
        unitPriceUsd: unitPrice,
        discountAppliedUsd: discountApplied,
        totalUsd,
        status: BookingStatus.CONFIRMED,
        notes: data.notes,
      },
      include: {
        place: { select: { id: true, name: true, locality: true, address: true } },
        room: true,
      },
    });

    res.status(201).json(booking);
  } catch (err) {
    next(err);
  }
});

/**
 * PATCH /api/bookings/:id/status
 * Actualiza el estado de una reserva (cancelación por turista o gestión por hotel/admin).
 */
router.patch('/:id/status', requireAuth, async (req, res, next) => {
  try {
    const { status } = z
      .object({ status: z.nativeEnum(BookingStatus) })
      .parse(req.body);

    const booking = await prisma.hotelBooking.findUnique({
      where: { id: String(req.params.id) },
      include: { place: true },
    });

    if (!booking) {
      res.status(404).json({ error: 'Reserva no encontrada.' });
      return;
    }

    const isOwner = booking.userId === req.user!.userId;
    const isHotelMerchant = booking.place.ownerId === req.user!.userId;
    const isAdmin = req.user!.role === 'ADMIN';

    if (!isOwner && !isHotelMerchant && !isAdmin) {
      res.status(403).json({ error: 'No autorizado para modificar esta reserva.' });
      return;
    }

    const updated = await prisma.hotelBooking.update({
      where: { id: booking.id },
      data: { status },
    });

    res.json(updated);
  } catch (err) {
    next(err);
  }
});

export default router;
