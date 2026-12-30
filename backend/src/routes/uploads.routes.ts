import { Router } from 'express';
import multer from 'multer';
import { v2 as cloudinary } from 'cloudinary';
import { env } from '../config/env';
import { requireAuth, requireRole } from '../middleware/auth';

const router = Router();

cloudinary.config({
  cloud_name: env.cloudinary.cloudName,
  api_key: env.cloudinary.apiKey,
  api_secret: env.cloudinary.apiSecret,
});

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 4 },
});

function uploadBufferToCloudinary(buffer: Buffer): Promise<string> {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: 'ruta_turista/places', resource_type: 'image' },
      (error, result) => {
        if (error || !result) {
          reject(error || new Error('Error al subir imagen a Cloudinary.'));
          return;
        }
        resolve(result.secure_url);
      }
    );
    stream.end(buffer);
  });
}

/**
 * POST /api/uploads/images
 * Sube hasta 4 imágenes a Cloudinary y devuelve las URLs seguras.
 */
router.post(
  '/images',
  requireAuth,
  requireRole('ADMIN', 'MERCHANT'),
  upload.array('images', 4),
  async (req, res, next) => {
    try {
      const files = req.files as Express.Multer.File[] | undefined;
      if (!files || files.length === 0) {
        res.status(400).json({ error: 'Debes adjuntar al menos una imagen (máximo 4).' });
        return;
      }

      if (!env.cloudinary.cloudName || !env.cloudinary.apiKey || !env.cloudinary.apiSecret) {
        res.status(500).json({ error: 'Credenciales de Cloudinary no configuradas en el servidor.' });
        return;
      }

      const urls = await Promise.all(files.map((f) => uploadBufferToCloudinary(f.buffer)));
      res.status(201).json({ urls });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
