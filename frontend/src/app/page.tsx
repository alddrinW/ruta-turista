'use client';

import dynamic from 'next/dynamic';
import { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Search,
  Navigation,
  Star,
  QrCode,
  BedDouble,
  Clock,
  MapPin,
  X,
  CheckCircle2,
  ArrowRight,
  Route as RouteIcon,
} from 'lucide-react';
import { apiFetch, OSM_CONFIG } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { ImageCarousel } from '@/components/ImageCarousel';
import Link from 'next/link';

const OpenStreetMapView = dynamic(() => import('@/components/OpenStreetMapView'), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center bg-slate-50 text-sm text-zinc-500">
      Cargando mapa OpenStreetMap...
    </div>
  ),
});

interface Season {
  id: string;
  slug: string;
  name: string;
  subtitle: string;
  routes: Array<{
    id: string;
    name: string;
    totalDistanceKm: number;
    estimatedMinutes: number;
    difficulty: string;
    polyline: Array<{ lat: number; lng: number }>;
    segments: Array<{
      id: string;
      order: number;
      name: string;
      dateLabel: string;
      distanceKm: number;
      estimatedMinutes: number;
      highlights: string;
      polyline: Array<{ lat: number; lng: number }>;
    }>;
  }>;
}

interface PlaceDetail {
  id: string;
  name: string;
  slug: string;
  category: string;
  locality: string;
  description: string;
  address: string;
  latitude: number;
  longitude: number;
  phone?: string;
  openHours: string;
  isOpenNow: boolean;
  rating: number;
  reviewCount: number;
  coverImageUrl: string;
  galleryUrls: string[];
  memberDiscountPct: number;
  promotions: Array<{
    id: string;
    title: string;
    description: string;
    discountLabel: string;
    terms: string;
  }>;
  rooms: Array<{
    id: string;
    name: string;
    description: string;
    capacity: number;
    basePriceUsd: number;
    memberPriceUsd: number;
    imageUrl: string;
  }>;
}

interface CategoryItem {
  id: string;
  slug: string;
  name: string;
}

export default function HomePage() {
  const { user, token } = useAuth();
  const [seasons, setSeasons] = useState<Season[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [selectedSeasonId, setSelectedSeasonId] = useState<string>('ALL');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [search, setSearch] = useState('');
  const [places, setPlaces] = useState<PlaceDetail[]>([]);
  const [loading, setLoading] = useState(true);

  const [selectedPlace, setSelectedPlace] = useState<PlaceDetail | null>(null);
  const [mapCenter, setMapCenter] = useState<[number, number]>([
    OSM_CONFIG.defaultLat,
    OSM_CONFIG.defaultLng,
  ]);
  const [mapZoom, setMapZoom] = useState<number>(13);

  const [routePlan, setRoutePlan] = useState<{
    distanceKm: number;
    geometry: Array<{ lat: number; lng: number }>;
    modes: Array<{
      mode: string;
      label: string;
      durationMinutes: number;
      costUsd: number;
      options: Array<{
        id: string;
        tag: string;
        durationMinutes: number;
        distanceKm: number;
        costUsd: number;
        steps: Array<{ type: string; title: string; detail: string }>;
      }>;
    }>;
  } | null>(null);

  const [bookingFeedback, setBookingFeedback] = useState<string | null>(null);
  const [couponFeedback, setCouponFeedback] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<Season[]>('/seasons').then(setSeasons).catch(() => {});
    apiFetch<CategoryItem[]>('/categories').then(setCategories).catch(() => {});
  }, []);

  useEffect(() => {
    const params = new URLSearchParams();
    if (selectedSeasonId !== 'ALL') params.set('seasonId', selectedSeasonId);
    if (selectedCategory !== 'ALL') params.set('category', selectedCategory);
    if (search.trim()) params.set('search', search.trim());

    setLoading(true);
    apiFetch<PlaceDetail[]>(`/places?${params.toString()}`)
      .then((data) => {
        setPlaces(data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [selectedSeasonId, selectedCategory, search]);

  const activeSeason = useMemo(
    () => seasons.find((s) => s.id === selectedSeasonId) || null,
    [seasons, selectedSeasonId]
  );

  const activePolyline = useMemo(() => {
    if (routePlan?.geometry?.length) return routePlan.geometry;
    if (activeSeason?.routes?.[0]?.polyline) return activeSeason.routes[0].polyline;
    return [];
  }, [routePlan, activeSeason]);

  const handleSelectPlace = async (place: { id: string; latitude: number; longitude: number }) => {
    setBookingFeedback(null);
    setCouponFeedback(null);
    setRoutePlan(null);
    setMapCenter([place.latitude, place.longitude]);
    setMapZoom(15);
    try {
      const detail = await apiFetch<PlaceDetail>(`/places/${place.id}`);
      setSelectedPlace(detail);
    } catch {
      // ignore
    }
  };

  const handleCalculateRoute = async (place: PlaceDetail) => {
    try {
      const plan = await apiFetch<typeof routePlan>(
        `/places/route-plan?fromLat=${OSM_CONFIG.defaultLat}&fromLng=${OSM_CONFIG.defaultLng}&toLat=${place.latitude}&toLng=${place.longitude}`
      );
      setRoutePlan(plan);
      setMapZoom(13);
    } catch {
      // ignore
    }
  };

  const handleGenerateCoupon = async (promotionId: string) => {
    if (!token) {
      setCouponFeedback('Inicia sesión como turista para generar tu cupón QR.');
      return;
    }
    try {
      const res = await apiFetch<{ code: string }>('/coupons/generate', {
        method: 'POST',
        body: JSON.stringify({ promotionId }),
      }, token);
      setCouponFeedback(`Cupón generado: ${res.code}. Disponible en tu billetera de Membresía.`);
    } catch (err) {
      setCouponFeedback(err instanceof Error ? err.message : 'No se pudo generar el cupón.');
    }
  };

  const handleQuickReserve = async (roomId: string) => {
    if (!token) {
      setBookingFeedback('Inicia sesión como turista para confirmar tu reserva.');
      return;
    }
    try {
      const checkIn = new Date(Date.now() + 86400000 * 2).toISOString();
      const checkOut = new Date(Date.now() + 86400000 * 4).toISOString();
      const res = await apiFetch<{ bookingCode: string; totalUsd: number }>('/bookings', {
        method: 'POST',
        body: JSON.stringify({ roomId, checkIn, checkOut, guests: 2 }),
      }, token);
      setBookingFeedback(`Reserva confirmada (${res.bookingCode}) por $${res.totalUsd.toFixed(2)} USD.`);
    } catch (err) {
      setBookingFeedback(err instanceof Error ? err.message : 'No se pudo completar la reserva.');
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-4rem)] w-full flex-col lg:flex-row bg-white">
      {/* Panel izquierdo: Búsqueda, Temporadas, Catálogo y Detalle */}
      <aside className="flex w-full flex-col border-b border-zinc-200 bg-white lg:h-[calc(100vh-4rem)] lg:w-[460px] lg:shrink-0 lg:border-b-0 lg:border-r">
        <div className="space-y-4 border-b border-zinc-100 p-5">
          <div className="flex items-center justify-between">
            <h1 className="text-xl font-bold tracking-tight text-zinc-900">
              Explorar Loja
            </h1>
            {user?.activeMembership && (
              <span className="text-xs font-medium text-emerald-700">
                Pase {user.activeMembership.passCode}
              </span>
            )}
          </div>

          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar hoteles, cafés, rutas o localidades..."
              className="h-11 w-full rounded-xl border border-zinc-200 bg-white pl-10 pr-4 text-sm text-zinc-900 outline-none transition focus:border-zinc-400"
            />
          </div>

          <div className="flex gap-2 overflow-x-auto pb-1">
            <button
              onClick={() => {
                setSelectedSeasonId('ALL');
                setRoutePlan(null);
                setMapCenter([OSM_CONFIG.defaultLat, OSM_CONFIG.defaultLng]);
                setMapZoom(13);
              }}
              className={`shrink-0 rounded-xl px-3.5 py-2 text-xs font-medium transition ${
                selectedSeasonId === 'ALL'
                  ? 'bg-zinc-900 text-white'
                  : 'border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50'
              }`}
            >
              Todas las temporadas
            </button>
            {seasons.map((season) => (
              <button
                key={season.id}
                onClick={() => {
                  setSelectedSeasonId(season.id);
                  setRoutePlan(null);
                  setMapZoom(season.slug === 'ruta-del-peregrino' ? 11 : 14);
                }}
                className={`shrink-0 rounded-xl px-3.5 py-2 text-xs font-medium transition ${
                  selectedSeasonId === season.id
                    ? 'bg-zinc-900 text-white'
                    : 'border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50'
                }`}
              >
                {season.name}
              </button>
            ))}
          </div>

          <div className="flex gap-1.5 overflow-x-auto pb-1">
            <button
              onClick={() => setSelectedCategory('ALL')}
              className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                selectedCategory === 'ALL'
                  ? 'bg-blue-600 text-white'
                  : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
              }`}
            >
              Todos
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.slug)}
                className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  selectedCategory === cat.slug
                    ? 'bg-blue-600 text-white'
                    : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          <AnimatePresence mode="wait">
            {selectedPlace ? (
              <motion.div
                key={selectedPlace.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
                className="space-y-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold text-zinc-900">
                      {selectedPlace.name}
                    </h2>
                    <div className="mt-1 flex items-center gap-2 text-xs text-zinc-500">
                      <span className="flex items-center gap-1 font-semibold text-amber-600">
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                        {selectedPlace.rating}
                      </span>
                      <span>({selectedPlace.reviewCount} reseñas)</span>
                      <span>•</span>
                      <span>{selectedPlace.locality}</span>
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      setSelectedPlace(null);
                      setRoutePlan(null);
                    }}
                    className="flex h-8 w-8 items-center justify-center rounded-xl border border-zinc-200 text-zinc-500 hover:bg-zinc-50"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <ImageCarousel
                  images={
                    selectedPlace.galleryUrls?.length
                      ? selectedPlace.galleryUrls
                      : [selectedPlace.coverImageUrl]
                  }
                  alt={selectedPlace.name}
                  heightClass="h-44"
                />

                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => handleCalculateRoute(selectedPlace)}
                    className="flex h-10 items-center gap-2 rounded-xl bg-zinc-900 px-4 text-xs font-medium text-white transition hover:bg-zinc-800"
                  >
                    <Navigation className="h-3.5 w-3.5" />
                    Cómo llegar
                  </button>
                  <Link
                    href="/membresia"
                    className="flex h-10 items-center gap-2 rounded-xl border border-zinc-200 bg-white px-4 text-xs font-medium text-zinc-900 transition hover:bg-zinc-50"
                  >
                    <QrCode className="h-3.5 w-3.5" />
                    Mi Pase QR
                  </Link>
                </div>

                <div className="space-y-1.5 border-t border-zinc-100 pt-4 text-sm text-zinc-600">
                  <p className="flex items-center gap-2 text-xs text-zinc-500">
                    <MapPin className="h-3.5 w-3.5" />
                    {selectedPlace.address}
                  </p>
                  <p className="flex items-center gap-2 text-xs text-emerald-700">
                    <Clock className="h-3.5 w-3.5" />
                    {selectedPlace.openHours}
                  </p>
                  <p className="pt-1 text-sm leading-relaxed text-zinc-700">
                    {selectedPlace.description}
                  </p>
                </div>

                {routePlan && (
                  <div className="space-y-3 border-t border-zinc-100 pt-4">
                    <h3 className="flex items-center gap-2 text-sm font-semibold text-zinc-900">
                      <RouteIcon className="h-4 w-4 text-blue-600" />
                      Opciones de ruta ({routePlan.distanceKm} km)
                    </h3>
                    <div className="divide-y divide-zinc-100">
                      {routePlan.modes.map((m) => (
                        <div key={m.mode} className="flex items-center justify-between py-2.5">
                          <div>
                            <p className="text-sm font-medium text-zinc-900">{m.label}</p>
                            <p className="text-xs text-zinc-500">
                              {m.options[0]?.steps[0]?.title}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="text-sm font-semibold text-zinc-900">
                              {m.durationMinutes} min
                            </p>
                            <p className="text-xs text-zinc-500">
                              {m.costUsd > 0 ? `$${m.costUsd.toFixed(2)}` : 'Gratis'}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {selectedPlace.promotions?.length > 0 && (
                  <div className="space-y-3 border-t border-zinc-100 pt-4">
                    <h3 className="text-sm font-semibold text-zinc-900">
                      Cupones QR disponibles
                    </h3>
                    {couponFeedback && (
                      <p className="rounded-xl bg-emerald-50 p-3 text-xs font-medium text-emerald-800">
                        {couponFeedback}
                      </p>
                    )}
                    <div className="divide-y divide-zinc-100">
                      {selectedPlace.promotions.map((promo) => (
                        <div key={promo.id} className="py-3">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="text-sm font-semibold text-zinc-900">
                                {promo.title}
                              </p>
                              <p className="mt-0.5 text-xs text-zinc-500">
                                {promo.description}
                              </p>
                            </div>
                            <button
                              onClick={() => handleGenerateCoupon(promo.id)}
                              className="shrink-0 rounded-xl bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
                            >
                              Generar QR
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {selectedPlace.rooms?.length > 0 && (
                  <div className="space-y-3 border-t border-zinc-100 pt-4">
                    <h3 className="flex items-center gap-2 text-sm font-semibold text-zinc-900">
                      <BedDouble className="h-4 w-4 text-zinc-700" />
                      Habitaciones disponibles
                    </h3>
                    {bookingFeedback && (
                      <p className="flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-xs font-medium text-emerald-800">
                        <CheckCircle2 className="h-4 w-4 shrink-0" />
                        {bookingFeedback}
                      </p>
                    )}
                    <div className="divide-y divide-zinc-100">
                      {selectedPlace.rooms.map((room) => (
                        <div key={room.id} className="flex items-center justify-between gap-3 py-3">
                          <div>
                            <p className="text-sm font-semibold text-zinc-900">{room.name}</p>
                            <p className="text-xs text-zinc-500">
                              Capacidad {room.capacity} pers. • Miembro ${room.memberPriceUsd.toFixed(2)} / noche
                            </p>
                          </div>
                          <button
                            onClick={() => handleQuickReserve(room.id)}
                            className="shrink-0 rounded-xl bg-zinc-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-zinc-800"
                          >
                            Reservar
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </motion.div>
            ) : (
              <motion.div
                key="list"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="space-y-4"
              >
                {activeSeason && activeSeason.routes?.length > 0 && (
                  <div className="space-y-3 border-b border-zinc-100 pb-4">
                    <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
                      {activeSeason.subtitle}
                    </p>
                    {activeSeason.routes.map((rt) => (
                      <div key={rt.id} className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs font-bold text-zinc-900">
                          <span>{rt.name}</span>
                          <span className="text-blue-600">
                            {rt.totalDistanceKm} km • {rt.estimatedMinutes} min
                          </span>
                        </div>
                        <div className="divide-y divide-zinc-100">
                          {rt.segments.map((seg) => (
                            <div key={seg.id} className="py-1.5">
                              <div className="flex items-center justify-between text-xs font-medium text-zinc-800">
                                <span>{seg.name}</span>
                                <span>
                                  {seg.distanceKm} km ({seg.estimatedMinutes} min)
                                </span>
                              </div>
                              <p className="mt-0.5 text-xs text-zinc-500">
                                {seg.highlights}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {loading ? (
                  <div className="space-y-3">
                    {[1, 2, 3, 4].map((i) => (
                      <div key={i} className="h-20 animate-pulse rounded-2xl bg-zinc-100" />
                    ))}
                  </div>
                ) : places.length === 0 ? (
                  <div className="py-12 text-center text-sm text-zinc-500">
                    No se encontraron comercios para los filtros seleccionados.
                  </div>
                ) : (
                  <div className="divide-y divide-zinc-100">
                    {places.map((place) => (
                      <button
                        key={place.id}
                        onClick={() => handleSelectPlace(place)}
                        className="flex w-full items-center gap-3.5 py-3.5 text-left transition hover:bg-zinc-50/70"
                      >
                        <img
                          src={place.coverImageUrl}
                          alt={place.name}
                          className="h-16 w-16 shrink-0 rounded-2xl object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-zinc-900">
                            {place.name}
                          </p>
                          <p className="mt-0.5 text-xs text-zinc-500">
                            {place.locality} • {place.openHours}
                          </p>
                          <div className="mt-1 flex items-center gap-3 text-xs">
                            <span className="flex items-center gap-1 font-medium text-amber-600">
                              <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                              {place.rating}
                            </span>
                            {place.memberDiscountPct > 0 && (
                              <span className="font-medium text-blue-600">
                                {place.memberDiscountPct}% dcto miembros
                              </span>
                            )}
                          </div>
                        </div>
                        <ArrowRight className="h-4 w-4 shrink-0 text-zinc-400" />
                      </button>
                    ))}
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </aside>

      {/* Canvas derecho: Mapa OpenStreetMap a pantalla completa */}
      <section className="relative h-[460px] flex-1 lg:h-[calc(100vh-4rem)]">
        <OpenStreetMapView
          places={places}
          selectedPlace={selectedPlace}
          onSelectPlace={handleSelectPlace}
          routePolyline={activePolyline}
          center={mapCenter}
          zoom={mapZoom}
        />
      </section>
    </div>
  );
}
