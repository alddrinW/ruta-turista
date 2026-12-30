import { PrismaClient, UserRole, PlaceCategory, MembershipStatus, CouponStatus, BookingStatus } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Iniciando seed de datos reales para La Ruta del Turista (Loja, Ecuador)...');

  // Clean existing records in dependency order
  await prisma.placeReview.deleteMany();
  await prisma.couponQR.deleteMany();
  await prisma.hotelBooking.deleteMany();
  await prisma.hotelRoom.deleteMany();
  await prisma.promotion.deleteMany();
  await prisma.membership.deleteMany();
  await prisma.membershipPlan.deleteMany();
  await prisma.routeSegment.deleteMany();
  await prisma.route.deleteMany();
  await prisma.place.deleteMany();
  await prisma.category.deleteMany();
  await prisma.season.deleteMany();
  await prisma.user.deleteMany();

  // 0. Categorías Dinámicas
  const categoriesSeed = [
    { slug: 'HOTEL', name: 'Hoteles', iconName: 'bed', sortOrder: 1 },
    { slug: 'RESTAURANT', name: 'Restaurantes', iconName: 'utensils', sortOrder: 2 },
    { slug: 'CAFE', name: 'Cafeterías', iconName: 'coffee', sortOrder: 3 },
    { slug: 'THEATER', name: 'Teatros', iconName: 'theater', sortOrder: 4 },
    { slug: 'ARTISAN', name: 'Artesanías', iconName: 'palette', sortOrder: 5 },
    { slug: 'HYDRATION', name: 'Hidratación', iconName: 'droplets', sortOrder: 6 },
    { slug: 'PHARMACY', name: 'Farmacias', iconName: 'pill', sortOrder: 7 },
    { slug: 'LANDMARK', name: 'Sitios Históricos', iconName: 'landmark', sortOrder: 8 },
  ];
  const categoryMap: Record<string, string> = {};
  for (const c of categoriesSeed) {
    const created = await prisma.category.create({ data: c });
    categoryMap[c.slug] = created.id;
  }

  const passwordHash = await bcrypt.hash('RutaLoja2026!', 10);

  // 1. Usuarios Reales por Rol
  const admin = await prisma.user.create({
    data: {
      email: 'admin@rutadelaturista.ec',
      passwordHash,
      fullName: 'Alddrin Venegas Cordero',
      phone: '+593 99 120 4501',
      avatarUrl: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200&q=80',
      role: UserRole.ADMIN,
    },
  });

  const merchantHotel = await prisma.user.create({
    data: {
      email: 'hotel.loja@rutadelaturista.ec',
      passwordHash,
      fullName: 'Carolina Jaramillo',
      phone: '+593 7 257 0400',
      avatarUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200&q=80',
      role: UserRole.MERCHANT,
    },
  });

  const merchantGastro = await prisma.user.create({
    data: {
      email: 'comercio.catamayo@rutadelaturista.ec',
      passwordHash,
      fullName: 'Mateo Bustamante',
      phone: '+593 98 441 7890',
      avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&q=80',
      role: UserRole.MERCHANT,
    },
  });

  const touristMember = await prisma.user.create({
    data: {
      email: 'turista.vip@rutadelaturista.ec',
      passwordHash,
      fullName: 'Valeria Burneo',
      phone: '+593 99 812 3344',
      avatarUrl: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=200&q=80',
      role: UserRole.TOURIST,
    },
  });

  const touristGuest = await prisma.user.create({
    data: {
      email: 'carlos.mendoza@rutadelaturista.ec',
      passwordHash,
      fullName: 'Carlos Mendoza',
      phone: '+593 98 765 1122',
      avatarUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200&q=80',
      role: UserRole.TOURIST,
    },
  });

  // 2. Temporadas Turísticas Oficiales
  const seasonPeregrino = await prisma.season.create({
    data: {
      slug: 'ruta-del-peregrino',
      name: 'Ruta del Peregrino',
      subtitle: 'Romería de la Virgen de El Cisne (Agosto)',
      description: 'Trayecto tradicional de más de 70 km dividido en tres tramos desde el Santuario Nacional de El Cisne hasta la Catedral de Loja.',
      startDate: new Date('2026-08-17T05:00:00Z'),
      endDate: new Date('2026-08-20T22:00:00Z'),
      isActive: true,
      accentColor: '#2563EB',
    },
  });

  const seasonArtesVivas = await prisma.season.create({
    data: {
      slug: 'artes-vivas-independencia',
      name: 'Artes Vivas e Independencia',
      subtitle: 'Festival Internacional de Artes Vivas (Noviembre)',
      description: 'Circuito cultural y gastronómico en el casco céntrico de Loja del 12 al 22 de noviembre, abarcando el feriado de Independencia.',
      startDate: new Date('2026-11-12T08:00:00Z'),
      endDate: new Date('2026-11-22T23:59:00Z'),
      isActive: true,
      accentColor: '#0F766E',
    },
  });

  // 3. Rutas y Tramos Georreferenciados (Coordenadas Reales de Loja, Ecuador)
  await prisma.route.create({
    data: {
      seasonId: seasonPeregrino.id,
      name: 'Peregrinación El Cisne - Loja',
      description: 'Recorrido completo de 71 km en tres jornadas históricas con puntos de hidratación, farmacias y hospedaje afiliado.',
      totalDistanceKm: 71.0,
      estimatedMinutes: 1020,
      difficulty: 'Exigente',
      polyline: [
        { lat: -3.8505, lng: -79.4264, label: 'Santuario Nacional de El Cisne' },
        { lat: -3.9120, lng: -79.4105, label: 'Sector Agua del Milagro' },
        { lat: -3.9415, lng: -79.4408, label: 'San Pedro de la Bendita' },
        { lat: -3.9865, lng: -79.3592, label: 'Catamayo' },
        { lat: -3.9985, lng: -79.2850, label: 'Villonaco' },
        { lat: -3.9931, lng: -79.2042, label: 'Catedral de Loja' },
      ],
      segments: {
        create: [
          {
            order: 1,
            name: 'Tramo 1: El Cisne - San Pedro de la Bendita',
            dateLabel: '17 de agosto',
            originName: 'Santuario Nacional de El Cisne',
            destinationName: 'San Pedro de la Bendita',
            distanceKm: 21.0,
            estimatedMinutes: 310,
            transportMode: 'WALKING',
            costUsd: 0,
            highlights: 'Descenso andino, miradores panorámicos y puntos de hidratación comunitarios.',
            polyline: [
              { lat: -3.8505, lng: -79.4264 },
              { lat: -3.8840, lng: -79.4180 },
              { lat: -3.9120, lng: -79.4105 },
              { lat: -3.9415, lng: -79.4408 },
            ],
          },
          {
            order: 2,
            name: 'Tramo 2: San Pedro de la Bendita - Catamayo',
            dateLabel: '18 de agosto',
            originName: 'San Pedro de la Bendita',
            destinationName: 'Parque Central de Catamayo',
            distanceKm: 13.0,
            estimatedMinutes: 185,
            transportMode: 'WALKING',
            costUsd: 0,
            highlights: 'Valle cálido de Catamayo, gastronomía típica y zona hotelera de descanso.',
            polyline: [
              { lat: -3.9415, lng: -79.4408 },
              { lat: -3.9630, lng: -79.3990 },
              { lat: -3.9865, lng: -79.3592 },
            ],
          },
          {
            order: 3,
            name: 'Tramo 3: Catamayo - Catedral de Loja',
            dateLabel: '20 de agosto',
            originName: 'Catamayo',
            destinationName: 'Catedral de Loja',
            distanceKm: 37.0,
            estimatedMinutes: 525,
            transportMode: 'WALKING',
            costUsd: 2.5,
            highlights: 'Ascenso por Villonaco, recepción en la Urna y llegada a la Catedral de Loja.',
            polyline: [
              { lat: -3.9865, lng: -79.3592 },
              { lat: -3.9985, lng: -79.2850 },
              { lat: -3.9950, lng: -79.2310 },
              { lat: -3.9931, lng: -79.2042 },
            ],
          },
        ],
      },
    },
  });

  await prisma.route.create({
    data: {
      seasonId: seasonArtesVivas.id,
      name: 'Circuito Cultural Artes Vivas',
      description: 'Recorrido peatonal y en transporte urbano por teatros, plazas culturales, cafés de especialidad y restaurantes de autor en Loja.',
      totalDistanceKm: 6.4,
      estimatedMinutes: 95,
      difficulty: 'Suave',
      polyline: [
        { lat: -3.9931, lng: -79.2042, label: 'Plaza Central y Catedral' },
        { lat: -3.9974, lng: -79.2028, label: 'Plaza de San Sebastián' },
        { lat: -3.9889, lng: -79.2015, label: 'Teatro Nacional Benjamín Carrión' },
        { lat: -3.9912, lng: -79.2060, label: 'Calle Lourdes' },
      ],
      segments: {
        create: [
          {
            order: 1,
            name: 'Casco Histórico: Catedral - San Sebastián',
            dateLabel: '12 - 22 de noviembre',
            originName: 'Catedral de Loja',
            destinationName: 'Plaza de San Sebastián',
            distanceKm: 1.2,
            estimatedMinutes: 18,
            transportMode: 'WALKING',
            costUsd: 0,
            highlights: 'Murales urbanos, Calle Lourdes y arquitectura patrimonial iluminada.',
            polyline: [
              { lat: -3.9931, lng: -79.2042 },
              { lat: -3.9952, lng: -79.2035 },
              { lat: -3.9974, lng: -79.2028 },
            ],
          },
          {
            order: 2,
            name: 'Eje Teatral: San Sebastián - Teatro Benjamín Carrión',
            dateLabel: '12 - 22 de noviembre',
            originName: 'Plaza de San Sebastián',
            destinationName: 'Teatro Nacional Benjamín Carrión',
            distanceKm: 2.8,
            estimatedMinutes: 25,
            transportMode: 'TRANSIT',
            costUsd: 0.35,
            highlights: 'Escenarios principales del Festival Internacional de Artes Vivas.',
            polyline: [
              { lat: -3.9974, lng: -79.2028 },
              { lat: -3.9920, lng: -79.2018 },
              { lat: -3.9889, lng: -79.2015 },
            ],
          },
        ],
      },
    },
  });

  // 4. Lugares y Comercios Afiliados Reales (Loja, Catamayo, San Pedro, El Cisne)
  const placesData = [
    {
      ownerId: merchantHotel.id,
      seasonId: seasonArtesVivas.id,
      name: 'Grand Victoria Boutique Hotel',
      slug: 'grand-victoria-boutique-hotel',
      category: PlaceCategory.HOTEL,
      locality: 'Loja',
      description: 'Hotel boutique en el corazón de Loja frente al Parque Central, con habitaciones climatizadas, desayuno lojano incluido y tarifa preferencial para miembros.',
      address: 'Bernardo Valdivieso y José Antonio Eguiguren, Loja',
      latitude: -3.9938,
      longitude: -79.2049,
      phone: '+593 7 258 3500',
      openHours: 'Abierto 24 horas',
      isOpenNow: true,
      rating: 4.8,
      reviewCount: 342,
      coverImageUrl: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800&q=80',
      galleryUrls: [
        'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800&q=80',
        'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=800&q=80',
        'https://images.unsplash.com/photo-1590490360182-c33d57733427?w=800&q=80',
      ],
      isPartner: true,
      memberDiscountPct: 20,
    },
    {
      ownerId: merchantHotel.id,
      seasonId: seasonPeregrino.id,
      name: 'Hostería Bellavista Catamayo',
      slug: 'hosteria-bellavista-catamayo',
      category: PlaceCategory.HOTEL,
      locality: 'Catamayo',
      description: 'Alojamiento campestre ideal para el descanso del Tramo 2 en Catamayo. Cuenta con piscina, áreas verdes y servicio de masajes de recuperación.',
      address: 'Av. Isidro Ayora Km 1.5, Catamayo',
      latitude: -3.9879,
      longitude: -79.3545,
      phone: '+593 7 267 6120',
      openHours: 'Abierto 24 horas',
      isOpenNow: true,
      rating: 4.6,
      reviewCount: 198,
      coverImageUrl: 'https://images.unsplash.com/photo-1571896349842-33c89424de2d?w=800&q=80',
      galleryUrls: [
        'https://images.unsplash.com/photo-1571896349842-33c89424de2d?w=800&q=80',
        'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?w=800&q=80',
      ],
      isPartner: true,
      memberDiscountPct: 18,
    },
    {
      ownerId: merchantHotel.id,
      seasonId: seasonPeregrino.id,
      name: 'Posada del Peregrino El Cisne',
      slug: 'posada-del-peregrino-el-cisne',
      category: PlaceCategory.HOTEL,
      locality: 'El Cisne',
      description: 'Hospedaje acogedor a 200 metros del Santuario Nacional de El Cisne con agua caliente, mantas térmicas y desayuno energético desde las 04:30.',
      address: 'Calle 15 de Agosto s/n, El Cisne',
      latitude: -3.8514,
      longitude: -79.4258,
      phone: '+593 99 310 2201',
      openHours: '04:30 - 23:00',
      isOpenNow: true,
      rating: 4.5,
      reviewCount: 127,
      coverImageUrl: 'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?w=800&q=80',
      galleryUrls: [
        'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?w=800&q=80',
        'https://images.unsplash.com/photo-1611892440504-42a792e24d32?w=800&q=80',
      ],
      isPartner: true,
      memberDiscountPct: 15,
    },
    {
      ownerId: merchantGastro.id,
      seasonId: seasonArtesVivas.id,
      name: 'Café Indio Lojano',
      slug: 'cafe-indio-lojano',
      category: PlaceCategory.CAFE,
      locality: 'Loja',
      description: 'Cafetería de especialidad con granos de altura de Vilcabamba y Espíndola, humitas tradicionales y ambiente bohemio durante Artes Vivas.',
      address: 'Calle Lourdes 14-28 y Bolívar, Loja',
      latitude: -3.9922,
      longitude: -79.2058,
      phone: '+593 98 441 7890',
      openHours: '07:30 - 22:00',
      isOpenNow: true,
      rating: 4.9,
      reviewCount: 412,
      coverImageUrl: 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=800&q=80',
      galleryUrls: [
        'https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=800&q=80',
        'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=800&q=80',
      ],
      isPartner: true,
      memberDiscountPct: 15,
    },
    {
      ownerId: merchantGastro.id,
      seasonId: seasonArtesVivas.id,
      name: 'Salón Lolita Gastronomía Lojana',
      slug: 'salon-lolita-gastronomia',
      category: PlaceCategory.RESTAURANT,
      locality: 'Loja',
      description: 'Referente de la cocina tradicional lojana: repe lojano, cecina a la brasa, gallina cuyada y horchata artesanal.',
      address: '18 de Noviembre y Mercadillo, Loja',
      latitude: -3.9961,
      longitude: -79.2022,
      phone: '+593 7 257 3110',
      openHours: '11:30 - 22:30',
      isOpenNow: true,
      rating: 4.7,
      reviewCount: 589,
      coverImageUrl: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=800&q=80',
      galleryUrls: [
        'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=800&q=80',
        'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=800&q=80',
      ],
      isPartner: true,
      memberDiscountPct: 12,
    },
    {
      ownerId: merchantGastro.id,
      seasonId: seasonPeregrino.id,
      name: 'Asadero El Valle de Catamayo',
      slug: 'asadero-valle-catamayo',
      category: PlaceCategory.RESTAURANT,
      locality: 'Catamayo',
      description: 'Cecina catamayense, yuca frita y jugos naturales frescos para reponer energías en la parada intermedia de la romería.',
      address: 'Av. Catamayo y Eugenio Espejo, Catamayo',
      latitude: -3.9862,
      longitude: -79.3588,
      phone: '+593 98 332 9012',
      openHours: '08:00 - 21:30',
      isOpenNow: true,
      rating: 4.6,
      reviewCount: 234,
      coverImageUrl: 'https://images.unsplash.com/photo-1544025162-d76694265947?w=800&q=80',
      galleryUrls: [
        'https://images.unsplash.com/photo-1544025162-d76694265947?w=800&q=80',
      ],
      isPartner: true,
      memberDiscountPct: 10,
    },
    {
      ownerId: admin.id,
      seasonId: seasonArtesVivas.id,
      name: 'Teatro Nacional Benjamín Carrión',
      slug: 'teatro-benjamin-carrion',
      category: PlaceCategory.THEATER,
      locality: 'Loja',
      description: 'Escenario insignia del Festival Internacional de Artes Vivas de Loja, sede de obras internacionales, danza contemporánea y música sinfónica.',
      address: 'Av. Salvador Bustamante Celi, Loja',
      latitude: -3.9889,
      longitude: -79.2015,
      phone: '+593 7 257 9000',
      openHours: '09:00 - 22:00',
      isOpenNow: true,
      rating: 4.9,
      reviewCount: 812,
      coverImageUrl: 'https://images.unsplash.com/photo-1507676184212-d03ab07a01bf?w=800&q=80',
      galleryUrls: [
        'https://images.unsplash.com/photo-1507676184212-d03ab07a01bf?w=800&q=80',
        'https://images.unsplash.com/photo-1503095396549-807759245b35?w=800&q=80',
      ],
      isPartner: true,
      memberDiscountPct: 15,
    },
    {
      ownerId: admin.id,
      seasonId: seasonPeregrino.id,
      name: 'Santuario Nacional de El Cisne',
      slug: 'santuario-nacional-el-cisne',
      category: PlaceCategory.LANDMARK,
      locality: 'El Cisne',
      description: 'Basílica neogótica emblemática de la provincia de Loja y punto de partida oficial de la Ruta del Peregrino cada agosto.',
      address: 'Plaza Central de El Cisne, Loja',
      latitude: -3.8505,
      longitude: -79.4264,
      phone: '+593 7 257 1234',
      openHours: '05:30 - 20:30',
      isOpenNow: true,
      rating: 4.9,
      reviewCount: 1540,
      coverImageUrl: 'https://images.unsplash.com/photo-1548625149-fc4a29cf7092?w=800&q=80',
      galleryUrls: [
        'https://images.unsplash.com/photo-1548625149-fc4a29cf7092?w=800&q=80',
      ],
      isPartner: false,
      memberDiscountPct: 0,
    },
    {
      ownerId: admin.id,
      seasonId: seasonPeregrino.id,
      name: 'Catedral de Loja',
      slug: 'catedral-de-loja',
      category: PlaceCategory.LANDMARK,
      locality: 'Loja',
      description: 'Iglesia matriz en el Parque Central de Loja, destino final de la romería de agosto y corazón del centro histórico.',
      address: 'Bernardo Valdivieso y 10 de Agosto, Loja',
      latitude: -3.9931,
      longitude: -79.2042,
      phone: '+593 7 257 0100',
      openHours: '06:00 - 20:00',
      isOpenNow: true,
      rating: 4.8,
      reviewCount: 1120,
      coverImageUrl: 'https://images.unsplash.com/photo-1518998053901-5348d3961a04?w=800&q=80',
      galleryUrls: [
        'https://images.unsplash.com/photo-1518998053901-5348d3961a04?w=800&q=80',
      ],
      isPartner: false,
      memberDiscountPct: 0,
    },
    {
      ownerId: merchantGastro.id,
      seasonId: seasonPeregrino.id,
      name: 'Punto de Hidratación San Pedro',
      slug: 'punto-hidratacion-san-pedro',
      category: PlaceCategory.HYDRATION,
      locality: 'San Pedro de la Bendita',
      description: 'Estación de hidratación, electrolitos, fruta fresca y primeros auxilios para caminantes del Tramo 1 y Tramo 2.',
      address: 'Parque Central de San Pedro de la Bendita',
      latitude: -3.9415,
      longitude: -79.4408,
      phone: '+593 99 551 0987',
      openHours: '05:00 - 21:00',
      isOpenNow: true,
      rating: 4.8,
      reviewCount: 95,
      coverImageUrl: 'https://images.unsplash.com/photo-1523362628745-0c100150b504?w=800&q=80',
      galleryUrls: [
        'https://images.unsplash.com/photo-1523362628745-0c100150b504?w=800&q=80',
      ],
      isPartner: true,
      memberDiscountPct: 25,
    },
    {
      ownerId: merchantGastro.id,
      seasonId: seasonArtesVivas.id,
      name: 'Taller Artesanal Saraguro & Loja',
      slug: 'taller-artesanal-saraguro-loja',
      category: PlaceCategory.ARTISAN,
      locality: 'Loja',
      description: 'Textiles hechos a mano, cerámica lojana, sombreros y recuerdos culturales elaborados por artesanos locales.',
      address: 'Calle Bolívar y Rocafuerte, Loja',
      latitude: -3.9948,
      longitude: -79.2036,
      phone: '+593 98 214 6677',
      openHours: '09:30 - 20:00',
      isOpenNow: true,
      rating: 4.7,
      reviewCount: 164,
      coverImageUrl: 'https://images.unsplash.com/photo-1528396518501-b53b655eb9b3?w=800&q=80',
      galleryUrls: [
        'https://images.unsplash.com/photo-1528396518501-b53b655eb9b3?w=800&q=80',
      ],
      isPartner: true,
      memberDiscountPct: 15,
    },
    {
      ownerId: merchantGastro.id,
      seasonId: seasonPeregrino.id,
      name: 'Farmacia Santa Marianita',
      slug: 'farmacia-santa-marianita',
      category: PlaceCategory.PHARMACY,
      locality: 'San Pedro de la Bendita',
      description: 'Insumos de recuperación muscular, protector solar, vendajes y atención farmacéutica durante toda la temporada de romería.',
      address: 'Av. Principal frente a la Iglesia, San Pedro',
      latitude: -3.9420,
      longitude: -79.4401,
      phone: '+593 7 266 0112',
      openHours: '06:00 - 22:00',
      isOpenNow: true,
      rating: 4.6,
      reviewCount: 73,
      coverImageUrl: 'https://images.unsplash.com/photo-1587854692152-cbe660dbde88?w=800&q=80',
      galleryUrls: [
        'https://images.unsplash.com/photo-1587854692152-cbe660dbde88?w=800&q=80',
      ],
      isPartner: true,
      memberDiscountPct: 10,
    },
  ];

  const createdPlaces: Record<string, any> = {};
  for (const p of placesData) {
    const place = await prisma.place.create({
      data: {
        ...p,
        categoryId: categoryMap[p.category] || null,
      },
    });
    createdPlaces[p.slug] = place;
  }

  // 5. Habitaciones Hoteleras Reales
  const victoriaSuite = await prisma.hotelRoom.create({
    data: {
      placeId: createdPlaces['grand-victoria-boutique-hotel'].id,
      name: 'Suite Ejecutiva Plaza Central',
      description: 'Cama King, balcón con vista al centro histórico, desayuno lojano y acceso al spa.',
      capacity: 2,
      basePriceUsd: 95.0,
      memberPriceUsd: 76.0,
      totalRooms: 8,
      amenities: ['Wi-Fi Fibra', 'Desayuno incluido', 'Climatización', 'Spa'],
      imageUrl: 'https://images.unsplash.com/photo-1590490360182-c33d57733427?w=800&q=80',
    },
  });

  await prisma.hotelRoom.create({
    data: {
      placeId: createdPlaces['grand-victoria-boutique-hotel'].id,
      name: 'Habitación Doble Artes Vivas',
      description: 'Dos camas plaza y media, escritorio de trabajo y check-out extendido.',
      capacity: 3,
      basePriceUsd: 75.0,
      memberPriceUsd: 60.0,
      totalRooms: 12,
      amenities: ['Wi-Fi Fibra', 'Desayuno incluido', 'TV Smart'],
      imageUrl: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=800&q=80',
    },
  });

  const bellavistaRoom = await prisma.hotelRoom.create({
    data: {
      placeId: createdPlaces['hosteria-bellavista-catamayo'].id,
      name: 'Bungalow Familiar Valle de Catamayo',
      description: 'Cabaña privada rodeada de jardines con acceso directo a piscina temperada.',
      capacity: 4,
      basePriceUsd: 80.0,
      memberPriceUsd: 65.6,
      totalRooms: 6,
      amenities: ['Piscina', 'Parqueadero', 'Desayuno típico', 'Aire acondicionado'],
      imageUrl: 'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?w=800&q=80',
    },
  });

  await prisma.hotelRoom.create({
    data: {
      placeId: createdPlaces['posada-del-peregrino-el-cisne'].id,
      name: 'Habitación Peregrino Doble',
      description: 'Descanso térmico cerca del Santuario con kit de hidratación de bienvenida.',
      capacity: 2,
      basePriceUsd: 40.0,
      memberPriceUsd: 34.0,
      totalRooms: 15,
      amenities: ['Agua caliente', 'Calefacción', 'Desayuno 04:30'],
      imageUrl: 'https://images.unsplash.com/photo-1611892440504-42a792e24d32?w=800&q=80',
    },
  });

  // 6. Promociones Activas para Cupones QR
  const promoCafe = await prisma.promotion.create({
    data: {
      placeId: createdPlaces['cafe-indio-lojano'].id,
      title: '2x1 en Café de Altura + Humita Lojana',
      description: 'Disfruta dos tazas de café filtrado de Vilcabamba con humita tradicional presentando tu QR de miembro.',
      discountPct: 15,
      discountLabel: '15% DCTO + 2x1',
      terms: 'Válido un cupón por visita en horario de 07:30 a 20:00.',
      validFrom: new Date('2026-01-01T00:00:00Z'),
      validUntil: new Date('2026-12-31T23:59:59Z'),
      isActive: true,
    },
  });

  const promoRestaurante = await prisma.promotion.create({
    data: {
      placeId: createdPlaces['salon-lolita-gastronomia'].id,
      title: '12% de descuento en Plato Típico Lojano',
      description: 'Aplicable en cecina a la brasa, repe lojano y bebida de horchata.',
      discountPct: 12,
      discountLabel: '12% DCTO',
      terms: 'No acumulable con otras promociones del local.',
      validFrom: new Date('2026-01-01T00:00:00Z'),
      validUntil: new Date('2026-12-31T23:59:59Z'),
      isActive: true,
    },
  });

  await prisma.promotion.create({
    data: {
      placeId: createdPlaces['punto-hidratacion-san-pedro'].id,
      title: 'Kit Hidratación Peregrino 25% OFF',
      description: 'Botella de electrolitos + fruta energética + recarga de agua purificada.',
      discountPct: 25,
      discountLabel: '25% DCTO',
      terms: 'Exclusivo para titulares de Pase Turista activo.',
      validFrom: new Date('2026-01-01T00:00:00Z'),
      validUntil: new Date('2026-12-31T23:59:59Z'),
      isActive: true,
    },
  });

  await prisma.promotion.create({
    data: {
      placeId: createdPlaces['taller-artesanal-saraguro-loja'].id,
      title: '15% en Tejidos y Cerámica Lojana',
      description: 'Descuento directo en artesanías certificadas del casco céntrico.',
      discountPct: 15,
      discountLabel: '15% DCTO',
      terms: 'Válido en compras superiores a $15 USD.',
      validFrom: new Date('2026-01-01T00:00:00Z'),
      validUntil: new Date('2026-12-31T23:59:59Z'),
      isActive: true,
    },
  });

  // 7. Planes de Membresía
  const planTemporada = await prisma.membershipPlan.create({
    data: {
      slug: 'pase-temporada-loja',
      name: 'Pase Temporada Loja',
      description: 'Acceso completo a descuentos QR y tarifas hoteleras preferenciales por 30 días.',
      priceUsd: 9.99,
      durationDays: 30,
      benefits: [
        'Cupones QR dinámicos ilimitados en comercios afiliados',
        'Hasta 20% de descuento automático en hoteles asociados',
        'Guía de tramos y puntos de hidratación en tiempo real',
      ],
    },
  });

  await prisma.membershipPlan.create({
    data: {
      slug: 'pase-anual-explorador',
      name: 'Pase Anual Explorador',
      description: 'Cobertura para ambas temporadas: Ruta del Peregrino (Agosto) y Artes Vivas (Noviembre).',
      priceUsd: 24.99,
      durationDays: 365,
      benefits: [
        'Todos los beneficios del Pase Temporada durante todo el año',
        'Prioridad en reservas hoteleras de agosto y noviembre',
        'Acceso preferencial en circuitos culturales aliados',
      ],
    },
  });

  // 8. Membresía Activa para Turista VIP
  await prisma.membership.create({
    data: {
      userId: touristMember.id,
      planId: planTemporada.id,
      status: MembershipStatus.ACTIVE,
      passCode: 'LOJA-VIP-2026-8841',
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      paymentRef: 'PAYPHONE-TXN-904812',
      amountPaidUsd: 9.99,
    },
  });

  // 9. Cupón QR Activo y Uno Canjeado de Ejemplo
  await prisma.couponQR.create({
    data: {
      code: 'QR-LOJA-CAFE-2026',
      userId: touristMember.id,
      promotionId: promoCafe.id,
      placeId: createdPlaces['cafe-indio-lojano'].id,
      status: CouponStatus.ACTIVE,
      qrPayload: JSON.stringify({
        code: 'QR-LOJA-CAFE-2026',
        place: 'Café Indio Lojano',
        discount: '15% DCTO + 2x1',
        holder: 'Valeria Burneo',
      }),
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    },
  });

  await prisma.couponQR.create({
    data: {
      code: 'QR-LOJA-LOLITA-1002',
      userId: touristMember.id,
      promotionId: promoRestaurante.id,
      placeId: createdPlaces['salon-lolita-gastronomia'].id,
      status: CouponStatus.REDEEMED,
      qrPayload: JSON.stringify({ code: 'QR-LOJA-LOLITA-1002' }),
      expiresAt: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
      redeemedAt: new Date(),
      redeemedById: merchantGastro.id,
    },
  });

  // 10. Reservas Hoteleras Reales
  await prisma.hotelBooking.create({
    data: {
      bookingCode: 'RES-LOJA-4012',
      userId: touristMember.id,
      placeId: createdPlaces['grand-victoria-boutique-hotel'].id,
      roomId: victoriaSuite.id,
      checkIn: new Date('2026-11-18T15:00:00Z'),
      checkOut: new Date('2026-11-20T12:00:00Z'),
      guests: 2,
      nights: 2,
      unitPriceUsd: 76.0,
      discountAppliedUsd: 38.0,
      totalUsd: 152.0,
      status: BookingStatus.CONFIRMED,
      notes: 'Llegada para apertura del Festival Artes Vivas.',
    },
  });

  await prisma.hotelBooking.create({
    data: {
      bookingCode: 'RES-CATA-2091',
      userId: touristGuest.id,
      placeId: createdPlaces['hosteria-bellavista-catamayo'].id,
      roomId: bellavistaRoom.id,
      checkIn: new Date('2026-08-18T14:00:00Z'),
      checkOut: new Date('2026-08-19T11:00:00Z'),
      guests: 3,
      nights: 1,
      unitPriceUsd: 80.0,
      discountAppliedUsd: 0.0,
      totalUsd: 80.0,
      status: BookingStatus.CONFIRMED,
      notes: 'Descanso tras Tramo 2.',
    },
  });

  // 11. Reseñas Reales
  await prisma.placeReview.createMany({
    data: [
      {
        placeId: createdPlaces['cafe-indio-lojano'].id,
        userId: touristMember.id,
        rating: 5,
        comment: 'Excelente café filtrado de Vilcabamba y el descuento con QR funcionó al instante.',
      },
      {
        placeId: createdPlaces['grand-victoria-boutique-hotel'].id,
        userId: touristMember.id,
        rating: 5,
        comment: 'Ubicación inmejorable frente al Parque Central y tarifa preferencial aplicada sin fricción.',
      },
      {
        placeId: createdPlaces['salon-lolita-gastronomia'].id,
        userId: touristGuest.id,
        rating: 5,
        comment: 'La mejor cecina y repe lojano de la ciudad.',
      },
    ],
  });

  console.log('Seed completado exitosamente.');
}

main()
  .catch((e) => {
    console.error('Error en seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
