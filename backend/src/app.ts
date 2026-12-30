import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env';
import { errorHandler } from './middleware/errorHandler';
import authRoutes from './routes/auth.routes';
import seasonsRoutes from './routes/seasons.routes';
import placesRoutes from './routes/places.routes';
import membershipsRoutes from './routes/memberships.routes';
import couponsRoutes from './routes/coupons.routes';
import bookingsRoutes from './routes/bookings.routes';
import adminRoutes from './routes/admin.routes';
import categoriesRoutes from './routes/categories.routes';
import uploadsRoutes from './routes/uploads.routes';

const app = express();

app.use(helmet({ crossOriginResourcePolicy: false }));
app.use(
  cors({
    origin: env.corsOrigin === '*' ? true : [env.corsOrigin, 'http://localhost:3000', 'http://127.0.0.1:3000'],
    credentials: true,
  })
);
app.use(express.json({ limit: '2mb' }));
if (env.nodeEnv !== 'test') {
  app.use(morgan('dev'));
}

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'la-ruta-del-turista-api',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api', seasonsRoutes);
app.use('/api/places', placesRoutes);
app.use('/api/categories', categoriesRoutes);
app.use('/api/uploads', uploadsRoutes);
app.use('/api/memberships', membershipsRoutes);
app.use('/api', couponsRoutes);
app.use('/api/bookings', bookingsRoutes);
app.use('/api/admin', adminRoutes);

app.use(errorHandler);

export default app;
