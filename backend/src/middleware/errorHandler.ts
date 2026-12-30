import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';

/**
 * Middleware centralizado para manejo de errores y validaciones Zod.
 */
export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof ZodError) {
    res.status(400).json({
      error: 'Datos de entrada inválidos.',
      details: err.errors.map((e) => ({ field: e.path.join('.'), message: e.message })),
    });
    return;
  }

  if (err instanceof Error) {
    const status = (err as Error & { status?: number }).status || 500;
    res.status(status).json({ error: err.message || 'Error interno del servidor.' });
    return;
  }

  res.status(500).json({ error: 'Error interno del servidor.' });
}
