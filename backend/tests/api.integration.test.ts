import { describe, it, expect, afterAll } from 'vitest';
import request from 'supertest';
import app from '../src/app';
import { prisma } from '../src/config/prisma';

describe('La Ruta del Turista API - Integración con PostgreSQL Real', () => {
  let touristToken = '';
  let merchantToken = '';
  let adminToken = '';
  let generatedCouponCode = '';
  let createdBookingId = '';
  let createdCategoryId = '';
  let createdPlaceId = '';

  afterAll(async () => {
    if (generatedCouponCode) {
      await prisma.couponQR.deleteMany({ where: { code: generatedCouponCode } });
    }
    if (createdBookingId) {
      await prisma.hotelBooking.deleteMany({ where: { id: createdBookingId } });
    }
    if (createdPlaceId) {
      await prisma.place.deleteMany({ where: { id: createdPlaceId } });
    }
    if (createdCategoryId) {
      await prisma.category.deleteMany({ where: { id: createdCategoryId } });
    }
    await prisma.$disconnect();
  });

  it('GET /api/health responde ok', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  it('GET /api/config/map expone OpenStreetMap desde .env', async () => {
    const res = await request(app).get('/api/config/map');
    expect(res.status).toBe(200);
    expect(res.body.osmTileUrl).toContain('openstreetmap.org');
  });

  it('GET /api/seasons devuelve temporadas y tramos reales de Loja', async () => {
    const res = await request(app).get('/api/seasons');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThanOrEqual(2);
  });

  it('GET /api/places devuelve comercios y lugares reales', async () => {
    const res = await request(app).get('/api/places');
    expect(res.status).toBe(200);
    expect(res.body.length).toBeGreaterThanOrEqual(10);
  });

  it('GET /api/places/route-plan calcula opciones de transporte', async () => {
    const res = await request(app)
      .get('/api/places/route-plan')
      .query({ fromLat: -3.9931, fromLng: -79.2042, toLat: -3.9889, toLng: -79.2015 });
    expect(res.status).toBe(200);
    expect(res.body.modes.length).toBe(4);
    expect(res.body.geometry.length).toBeGreaterThanOrEqual(2);
  });

  it('POST /api/auth/login autentica Turista VIP, Comercio y Admin', async () => {
    const tRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'turista.vip@rutadelaturista.ec', password: 'RutaLoja2026!' });
    expect(tRes.status).toBe(200);
    expect(tRes.body.token).toBeTruthy();
    touristToken = tRes.body.token;

    const mRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'comercio.catamayo@rutadelaturista.ec', password: 'RutaLoja2026!' });
    expect(mRes.status).toBe(200);
    merchantToken = mRes.body.token;

    const aRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@rutadelaturista.ec', password: 'RutaLoja2026!' });
    expect(aRes.status).toBe(200);
    adminToken = aRes.body.token;
  });

  it('Flujo completo de Cupón QR: generar como Turista VIP y validar una sola vez como Comercio', async () => {
    const promosRes = await request(app).get('/api/promotions');
    expect(promosRes.status).toBe(200);
    const cafePromo = promosRes.body.find((p: any) => p.place.slug === 'cafe-indio-lojano');
    expect(cafePromo).toBeTruthy();

    const genRes = await request(app)
      .post('/api/coupons/generate')
      .set('Authorization', `Bearer ${touristToken}`)
      .send({ promotionId: cafePromo.id });
    expect(genRes.status).toBe(201);
    generatedCouponCode = genRes.body.code;

    const valRes = await request(app)
      .post('/api/coupons/validate')
      .set('Authorization', `Bearer ${merchantToken}`)
      .send({ code: generatedCouponCode });
    expect(valRes.status).toBe(200);
    expect(valRes.body.coupon.status).toBe('REDEEMED');

    // Segundo intento debe fallar por un solo uso
    const valAgain = await request(app)
      .post('/api/coupons/validate')
      .set('Authorization', `Bearer ${merchantToken}`)
      .send({ code: generatedCouponCode });
    expect(valAgain.status).toBe(409);
  });

  it('POST /api/bookings aplica tarifa automática de miembro en hotel real', async () => {
    const hotelRes = await request(app).get('/api/places/grand-victoria-boutique-hotel');
    expect(hotelRes.status).toBe(200);
    const room = hotelRes.body.rooms[0];

    const bookRes = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${touristToken}`)
      .send({
        roomId: room.id,
        checkIn: new Date(Date.now() + 86400000 * 5).toISOString(),
        checkOut: new Date(Date.now() + 86400000 * 7).toISOString(),
        guests: 2,
        notes: 'Prueba de integración automatizada',
      });
    expect(bookRes.status).toBe(201);
    createdBookingId = bookRes.body.id;
    expect(bookRes.body.unitPriceUsd).toBe(room.memberPriceUsd);
    expect(bookRes.body.discountAppliedUsd).toBeGreaterThan(0);
  });

  it('GET /api/admin/metrics retorna métricas agregadas desde PostgreSQL', async () => {
    const res = await request(app)
      .get('/api/admin/metrics')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.totalPlaces).toBeGreaterThanOrEqual(10);
    expect(Array.isArray(res.body.placesByCategory)).toBe(true);
  });

  it('Admin crea categoría dinámica, registra negocio y edita plan de membresía', async () => {
    const catRes = await request(app)
      .post('/api/categories')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Miradores Nocturnos', iconName: 'mountain' });
    expect(catRes.status).toBe(201);
    createdCategoryId = catRes.body.id;

    const placeRes = await request(app)
      .post('/api/admin/places')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Mirador El Pedestal',
        category: catRes.body.slug,
        locality: 'Loja',
        description: 'Mirador panorámico de la ciudad de Loja con cafetería artesanal.',
        address: 'Colina El Pedestal, Loja',
        latitude: -3.9891,
        longitude: -79.211,
        openHours: '15:00 - 22:00',
        coverImageUrl: 'https://images.unsplash.com/photo-1519681393784-d120267933ba?w=800&q=80',
        memberDiscountPct: 15,
      });
    expect(placeRes.status).toBe(201);
    createdPlaceId = placeRes.body.id;

    const plansRes = await request(app)
      .get('/api/admin/memberships/plans')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(plansRes.status).toBe(200);
    const firstPlan = plansRes.body[0];

    const patchPlanRes = await request(app)
      .patch(`/api/admin/memberships/plans/${firstPlan.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ priceUsd: firstPlan.priceUsd });
    expect(patchPlanRes.status).toBe(200);
  });

  it('Admin realiza CRUD completo de temporadas y rutas en PostgreSQL real', async () => {
    const createdSeason = await request(app)
      .post('/api/admin/seasons')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Temporada Prueba CRUD',
        subtitle: 'Subtítulo inicial',
        description: 'Descripción de temporada para validación CRUD.',
        startDate: '2026-09-01',
        endDate: '2026-09-10',
      });
    expect(createdSeason.status).toBe(201);
    const seasonId = createdSeason.body.id;

    const patchedSeason = await request(app)
      .patch(`/api/admin/seasons/${seasonId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Temporada Editada CRUD' });
    expect(patchedSeason.status).toBe(200);
    expect(patchedSeason.body.name).toBe('Temporada Editada CRUD');

    const routeRes = await request(app)
      .post('/api/admin/routes')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        seasonId,
        name: 'Ruta Peatonal Centro Histórico',
        description: 'Recorrido caminando entre puntos emblemáticos y cafés.',
        difficulty: 'Suave',
        transportMode: 'WALKING',
        waypoints: [
          { lat: -3.9931, lng: -79.2042, label: 'Catedral de Loja' },
          { lat: -3.9922, lng: -79.2058, label: 'Café Indio Lojano' },
        ],
      });
    expect(routeRes.status).toBe(201);

    const patchedRoute = await request(app)
      .patch(`/api/admin/routes/${routeRes.body.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Ruta Peatonal Editada', difficulty: 'Moderada' });
    expect(patchedRoute.status).toBe(200);
    expect(patchedRoute.body.name).toBe('Ruta Peatonal Editada');

    const delRoute = await request(app)
      .delete(`/api/admin/routes/${routeRes.body.id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(delRoute.status).toBe(200);

    const delSeason = await request(app)
      .delete(`/api/admin/seasons/${seasonId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(delSeason.status).toBe(200);
  });
});
