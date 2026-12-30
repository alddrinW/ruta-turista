import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { requireAuth, requireRole } from '../middleware/auth';

const router = Router();

/**
 * GET /api/categories
 * Lista categorías activas para Web y Mobile (o todas si ?all=true).
 */
router.get('/', async (req, res, next) => {
  try {
    const includeInactive = req.query.all === 'true';
    const categories = await prisma.category.findMany({
      where: includeInactive ? undefined : { isActive: true },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      include: {
        _count: { select: { places: true } },
      },
    });
    res.json(categories);
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/categories
 * Crea una nueva categoría turística/comercial (solo ADMIN).
 */
router.post('/', requireAuth, requireRole('ADMIN'), async (req, res, next) => {
  try {
    const data = z
      .object({
        name: z.string().min(2).max(60),
        slug: z.string().min(2).max(40).optional(),
        iconName: z.string().min(2).max(40).optional(),
        sortOrder: z.number().int().min(0).optional(),
      })
      .parse(req.body);

    const slug = (
      data.slug ||
      data.name
        .toUpperCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^A-Z0-9]+/g, '_')
        .replace(/(^_|_$)/g, '')
    ).trim();

    const exists = await prisma.category.findUnique({ where: { slug } });
    if (exists) {
      res.status(409).json({ error: 'Ya existe una categoría con ese identificador.' });
      return;
    }

    const category = await prisma.category.create({
      data: {
        name: data.name.trim(),
        slug,
        iconName: data.iconName || 'map-pin',
        sortOrder: data.sortOrder ?? 10,
        isActive: true,
      },
    });

    res.status(201).json(category);
  } catch (err) {
    next(err);
  }
});

/**
 * PATCH /api/categories/:id
 * Actualiza nombre, icono, orden o estado activo de una categoría (solo ADMIN).
 */
router.patch('/:id', requireAuth, requireRole('ADMIN'), async (req, res, next) => {
  try {
    const data = z
      .object({
        name: z.string().min(2).max(60).optional(),
        iconName: z.string().min(2).max(40).optional(),
        sortOrder: z.number().int().min(0).optional(),
        isActive: z.boolean().optional(),
      })
      .parse(req.body);

    const updated = await prisma.category.update({
      where: { id: String(req.params.id) },
      data,
    });
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

/**
 * DELETE /api/categories/:id
 * Elimina una categoría si no tiene comercios asociados (o la desactiva).
 */
router.delete('/:id', requireAuth, requireRole('ADMIN'), async (req, res, next) => {
  try {
    const id = String(req.params.id);
    const count = await prisma.place.count({ where: { categoryId: id } });
    if (count > 0) {
      const deactivated = await prisma.category.update({
        where: { id },
        data: { isActive: false },
      });
      res.json({ message: 'Categoría desactivada porque tiene comercios asociados.', category: deactivated });
      return;
    }
    await prisma.category.delete({ where: { id } });
    res.json({ message: 'Categoría eliminada correctamente.' });
  } catch (err) {
    next(err);
  }
});

export default router;
