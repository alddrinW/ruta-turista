'use client';

import { useEffect, useState, useCallback } from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import {
  BarChart3,
  Building2,
  Tags,
  CreditCard,
  Users,
  Plus,
  Trash2,
  Check,
  Calendar,
  Upload,
  X,
} from 'lucide-react';
import { apiFetch, API_BASE_URL } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import type { RouteWaypointInput } from '@/components/RouteBuilderMap';

const MapLocationPicker = dynamic(() => import('@/components/MapLocationPicker'), {
  ssr: false,
  loading: () => (
    <div className="flex h-56 w-full items-center justify-center rounded-2xl border border-zinc-200 bg-slate-50 text-xs text-zinc-500">
      Cargando selector de mapa...
    </div>
  ),
});

const RouteBuilderMap = dynamic(() => import('@/components/RouteBuilderMap'), {
  ssr: false,
  loading: () => (
    <div className="flex h-80 w-full items-center justify-center rounded-2xl border border-zinc-200 bg-slate-50 text-xs text-zinc-500">
      Cargando constructor de rutas...
    </div>
  ),
});

interface AdminMetrics {
  totalUsers: number;
  totalPlaces: number;
  totalCategories: number;
  activeMemberships: number;
  totalBookings: number;
  redeemedCoupons: number;
  activeCoupons: number;
  totalReviews: number;
  bookingsRevenueUsd: number;
  membershipsRevenueUsd: number;
  placesByCategory: Array<{ category: string; count: number }>;
  recentBookings: Array<{
    id: string;
    bookingCode: string;
    totalUsd: number;
    status: string;
    user: { fullName: string };
    place: { name: string };
  }>;
  recentCoupons: Array<{
    id: string;
    code: string;
    status: string;
    user: { fullName: string };
    place: { name: string };
  }>;
}

interface CategoryRow {
  id: string;
  slug: string;
  name: string;
  iconName: string;
  sortOrder: number;
  isActive: boolean;
  _count?: { places: number };
}

interface PlaceRow {
  id: string;
  name: string;
  category: string;
  locality: string;
  address: string;
  latitude: number;
  longitude: number;
  coverImageUrl: string;
  openHours: string;
  isOpenNow: boolean;
  memberDiscountPct: number;
  season?: { id: string; name: string } | null;
}

interface PlanRow {
  id: string;
  name: string;
  description: string;
  priceUsd: number;
  durationDays: number;
  benefits: string[];
  isActive: boolean;
}

interface MembershipRow {
  id: string;
  passCode: string;
  status: 'ACTIVE' | 'EXPIRED' | 'CANCELLED';
  amountPaidUsd: number;
  expiresAt: string;
  user: { fullName: string; email: string };
  plan: { name: string };
}

interface SeasonRow {
  id: string;
  name: string;
  subtitle: string;
  description?: string;
  startDate?: string;
  endDate?: string;
  isActive: boolean;
  routes?: Array<{
    id: string;
    name: string;
    description?: string;
    totalDistanceKm: number;
    estimatedMinutes: number;
    difficulty: 'Suave' | 'Moderada' | 'Exigente';
    polyline?: Array<{ lat: number; lng: number; label?: string }>;
    segments: Array<{ id: string; name: string; distanceKm: number; estimatedMinutes: number }>;
  }>;
}

interface UserRow {
  id: string;
  email: string;
  fullName: string;
  role: 'ADMIN' | 'MERCHANT' | 'TOURIST';
  isActive: boolean;
}

type AdminTab = 'stats' | 'places' | 'categories' | 'memberships' | 'seasons_users';

export default function AdminPage() {
  const { user, token, loading } = useAuth();
  const router = useRouter();
  const [tab, setTab] = useState<AdminTab>('stats');
  const [feedback, setFeedback] = useState<string | null>(null);

  const [metrics, setMetrics] = useState<AdminMetrics | null>(null);
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [places, setPlaces] = useState<PlaceRow[]>([]);
  const [plans, setPlans] = useState<PlanRow[]>([]);
  const [memberships, setMemberships] = useState<MembershipRow[]>([]);
  const [seasons, setSeasons] = useState<SeasonRow[]>([]);
  const [users, setUsers] = useState<UserRow[]>([]);

  // Form: Nuevo Negocio
  const [pName, setPName] = useState('');
  const [pCategory, setPCategory] = useState('RESTAURANT');
  const [pSeasonId, setPSeasonId] = useState('');
  const [pLocality, setPLocality] = useState('Loja');
  const [pAddress, setPAddress] = useState('');
  const [pLat, setPLat] = useState(-3.99313);
  const [pLng, setPLng] = useState(-79.20422);
  const [pHours, setPHours] = useState('08:00 - 21:00');
  const [pDiscount, setPDiscount] = useState('15');
  const [pGallery, setPGallery] = useState<string[]>([]);
  const [uploadingImages, setUploadingImages] = useState(false);
  const [pDesc, setPDesc] = useState('');

  // Wizard de Temporada + Ruta por pasos en la misma pestaña
  const [seasonStep, setSeasonStep] = useState<1 | 2>(1);
  const [editingSeasonId, setEditingSeasonId] = useState<string | null>(null);
  const [sName, setSName] = useState('');
  const [sSubtitle, setSSubtitle] = useState('');
  const [sDesc, setSDesc] = useState('');
  const [sStartDate, setSStartDate] = useState('2026-08-01');
  const [sEndDate, setSEndDate] = useState('2026-08-30');

  // Constructor Interactivo de Rutas (Paso 2)
  const [editingRouteId, setEditingRouteId] = useState<string | null>(null);
  const [rSeasonId, setRSeasonId] = useState('');
  const [rName, setRName] = useState('');
  const [rDesc, setRDesc] = useState('');
  const [rDifficulty, setRDifficulty] = useState<'Suave' | 'Moderada' | 'Exigente'>('Suave');
  const [rMode, setRMode] = useState<'WALKING' | 'TRANSIT' | 'CYCLING' | 'DRIVING'>('WALKING');
  const [rWaypoints, setRWaypoints] = useState<RouteWaypointInput[]>([]);

  // Form: Nueva Categoría
  const [cName, setCName] = useState('');
  const [cOrder, setCOrder] = useState('10');

  // Form: Nuevo Plan de Membresía
  const [mName, setMName] = useState('');
  const [mPrice, setMPrice] = useState('14.99');
  const [mDays, setMDays] = useState('60');
  const [mDesc, setMDesc] = useState('');

  // Edición en línea de planes
  const [editingPlan, setEditingPlan] = useState<Record<string, { name: string; priceUsd: string; durationDays: string; description: string }>>({});

  const loadAll = useCallback(async () => {
    if (!token || user?.role !== 'ADMIN') return;
    const [m, c, p, pl, mem, s, u] = await Promise.all([
      apiFetch<AdminMetrics>('/admin/metrics', {}, token),
      apiFetch<CategoryRow[]>('/categories?all=true', {}, token),
      apiFetch<PlaceRow[]>('/admin/places', {}, token),
      apiFetch<PlanRow[]>('/admin/memberships/plans', {}, token),
      apiFetch<MembershipRow[]>('/admin/memberships', {}, token),
      apiFetch<SeasonRow[]>('/seasons', {}, token),
      apiFetch<UserRow[]>('/admin/users', {}, token),
    ]);
    setMetrics(m);
    setCategories(c);
    setPlaces(p);
    setPlans(pl);
    setMemberships(mem);
    setSeasons(s);
    setUsers(u);
    if (s.length && !rSeasonId) setRSeasonId(s[0].id);
    if (c.length && !pCategory) setPCategory(c[0].slug);

    const draft: Record<string, { name: string; priceUsd: string; durationDays: string; description: string }> = {};
    for (const item of pl) {
      draft[item.id] = {
        name: item.name,
        priceUsd: String(item.priceUsd),
        durationDays: String(item.durationDays),
        description: item.description,
      };
    }
    setEditingPlan(draft);
  }, [token, user, pCategory]);

  useEffect(() => {
    if (!loading && (!user || user.role !== 'ADMIN')) {
      router.push('/login');
      return;
    }
    if (token && user?.role === 'ADMIN') {
      loadAll().catch(() => {});
    }
  }, [loading, user, token, router, loadAll]);

  const showMessage = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 4000);
  };

  const handleUploadImages = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0 || !token) return;
    const remainingSlots = 4 - pGallery.length;
    if (remainingSlots <= 0) {
      showMessage('Máximo 4 imágenes por negocio.');
      return;
    }

    const selected = Array.from(files).slice(0, remainingSlots);
    const formData = new FormData();
    selected.forEach((file) => formData.append('images', file));

    setUploadingImages(true);
    try {
      const res = await fetch(`${API_BASE_URL}/uploads/images`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error subiendo imágenes.');
      setPGallery((prev) => [...prev, ...(data.urls || [])].slice(0, 4));
      showMessage('Imágenes subidas a Cloudinary.');
    } catch (err) {
      showMessage(err instanceof Error ? err.message : 'Error al subir imágenes.');
    } finally {
      setUploadingImages(false);
      e.target.value = '';
    }
  };

  const handleCreatePlace = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    if (pGallery.length === 0) {
      showMessage('Sube al menos 1 imagen (máximo 4) antes de registrar.');
      return;
    }
    try {
      await apiFetch(
        '/admin/places',
        {
          method: 'POST',
          body: JSON.stringify({
            name: pName,
            category: pCategory,
            seasonId: pSeasonId || null,
            locality: pLocality,
            address: pAddress,
            latitude: pLat,
            longitude: pLng,
            openHours: pHours,
            memberDiscountPct: Number(pDiscount),
            galleryUrls: pGallery,
            description: pDesc,
          }),
        },
        token
      );
      setPName('');
      setPAddress('');
      setPDesc('');
      setPGallery([]);
      await loadAll();
      showMessage('Negocio registrado y visible en el mapa.');
    } catch (err) {
      showMessage(err instanceof Error ? err.message : 'Error al registrar negocio.');
    }
  };

  const handleTogglePlaceOpen = async (place: PlaceRow) => {
    if (!token) return;
    await apiFetch(
      `/admin/places/${place.id}`,
      { method: 'PATCH', body: JSON.stringify({ isOpenNow: !place.isOpenNow }) },
      token
    );
    await loadAll();
  };

  const handleDeletePlace = async (id: string) => {
    if (!token) return;
    await apiFetch(`/admin/places/${id}`, { method: 'DELETE' }, token);
    await loadAll();
    showMessage('Negocio eliminado.');
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    try {
      await apiFetch(
        '/categories',
        {
          method: 'POST',
          body: JSON.stringify({ name: cName, sortOrder: Number(cOrder) }),
        },
        token
      );
      setCName('');
      await loadAll();
      showMessage('Categoría creada correctamente.');
    } catch (err) {
      showMessage(err instanceof Error ? err.message : 'No se pudo crear la categoría.');
    }
  };

  const handleToggleCategory = async (cat: CategoryRow) => {
    if (!token) return;
    await apiFetch(
      `/categories/${cat.id}`,
      { method: 'PATCH', body: JSON.stringify({ isActive: !cat.isActive }) },
      token
    );
    await loadAll();
  };

  const handleSavePlan = async (planId: string) => {
    if (!token) return;
    const draft = editingPlan[planId];
    if (!draft) return;
    await apiFetch(
      `/admin/memberships/plans/${planId}`,
      {
        method: 'PATCH',
        body: JSON.stringify({
          name: draft.name,
          priceUsd: Number(draft.priceUsd),
          durationDays: Number(draft.durationDays),
          description: draft.description,
        }),
      },
      token
    );
    await loadAll();
    showMessage('Plan de membresía actualizado.');
  };

  const handleTogglePlanActive = async (plan: PlanRow) => {
    if (!token) return;
    await apiFetch(
      `/admin/memberships/plans/${plan.id}`,
      { method: 'PATCH', body: JSON.stringify({ isActive: !plan.isActive }) },
      token
    );
    await loadAll();
  };

  const handleCreatePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    await apiFetch(
      '/admin/memberships/plans',
      {
        method: 'POST',
        body: JSON.stringify({
          name: mName,
          priceUsd: Number(mPrice),
          durationDays: Number(mDays),
          description: mDesc,
          benefits: ['Descuentos QR en comercios afiliados', 'Tarifa hotelera preferencial'],
        }),
      },
      token
    );
    setMName('');
    setMDesc('');
    await loadAll();
    showMessage('Nuevo plan de membresía creado.');
  };

  const handleUpdateMembershipStatus = async (
    id: string,
    status: 'ACTIVE' | 'EXPIRED' | 'CANCELLED'
  ) => {
    if (!token) return;
    await apiFetch(
      `/admin/memberships/${id}`,
      { method: 'PATCH', body: JSON.stringify({ status }) },
      token
    );
    await loadAll();
    showMessage('Estado de membresía actualizado.');
  };

  const handleSaveSeasonStep1 = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    try {
      if (editingSeasonId) {
        await apiFetch(
          `/admin/seasons/${editingSeasonId}`,
          {
            method: 'PATCH',
            body: JSON.stringify({
              name: sName,
              subtitle: sSubtitle,
              description: sDesc,
              startDate: sStartDate,
              endDate: sEndDate,
            }),
          },
          token
        );
        setRSeasonId(editingSeasonId);
        showMessage('Temporada actualizada. Continúa trazando su ruta.');
      } else {
        const created = await apiFetch<{ id: string }>(
          '/admin/seasons',
          {
            method: 'POST',
            body: JSON.stringify({
              name: sName,
              subtitle: sSubtitle,
              description: sDesc,
              startDate: sStartDate,
              endDate: sEndDate,
              isActive: true,
            }),
          },
          token
        );
        setRSeasonId(created.id);
        showMessage('Temporada creada. Ahora traza su ruta en el mapa.');
      }
      setEditingSeasonId(null);
      setSName('');
      setSSubtitle('');
      setSDesc('');
      await loadAll();
      setSeasonStep(2);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      showMessage(err instanceof Error ? err.message : 'Error al guardar temporada.');
    }
  };

  const handleEditSeason = (s: SeasonRow) => {
    setEditingSeasonId(s.id);
    setSName(s.name);
    setSSubtitle(s.subtitle);
    setSDesc(s.description || '');
    if (s.startDate) setSStartDate(s.startDate.slice(0, 10));
    if (s.endDate) setSEndDate(s.endDate.slice(0, 10));
    setSeasonStep(1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteSeason = async (id: string) => {
    if (!token) return;
    await apiFetch(`/admin/seasons/${id}`, { method: 'DELETE' }, token);
    await loadAll();
    showMessage('Temporada eliminada.');
  };

  const handleToggleSeason = async (s: SeasonRow) => {
    if (!token) return;
    await apiFetch(
      `/admin/seasons/${s.id}`,
      { method: 'PATCH', body: JSON.stringify({ isActive: !s.isActive }) },
      token
    );
    await loadAll();
  };

  const handleSaveRouteStep2 = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !rSeasonId) return;
    if (rWaypoints.length < 2) {
      showMessage('Selecciona al menos 2 puntos o negocios en el mapa para trazar la ruta.');
      return;
    }
    try {
      if (editingRouteId) {
        await apiFetch(
          `/admin/routes/${editingRouteId}`,
          {
            method: 'PATCH',
            body: JSON.stringify({
              name: rName,
              description: rDesc,
              difficulty: rDifficulty,
              transportMode: rMode,
              waypoints: rWaypoints,
            }),
          },
          token
        );
        showMessage('Ruta actualizada correctamente.');
      } else {
        await apiFetch(
          '/admin/routes',
          {
            method: 'POST',
            body: JSON.stringify({
              seasonId: rSeasonId,
              name: rName,
              description: rDesc,
              difficulty: rDifficulty,
              transportMode: rMode,
              waypoints: rWaypoints,
            }),
          },
          token
        );
        showMessage('Ruta trazada y guardada en la temporada.');
      }
      setEditingRouteId(null);
      setRName('');
      setRDesc('');
      setRWaypoints([]);
      await loadAll();
    } catch (err) {
      showMessage(err instanceof Error ? err.message : 'Error al guardar la ruta.');
    }
  };

  const handleEditRoute = (
    seasonId: string,
    rt: NonNullable<SeasonRow['routes']>[number]
  ) => {
    setEditingRouteId(rt.id);
    setRSeasonId(seasonId);
    setRName(rt.name);
    setRDesc(rt.description || '');
    setRDifficulty(rt.difficulty || 'Suave');
    const pts = (rt.polyline || []).map((p, i) => ({
      lat: p.lat,
      lng: p.lng,
      label: p.label || `Punto ${i + 1}`,
    }));
    setRWaypoints(pts);
    setSeasonStep(2);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteRoute = async (routeId: string) => {
    if (!token) return;
    await apiFetch(`/admin/routes/${routeId}`, { method: 'DELETE' }, token);
    await loadAll();
    showMessage('Ruta eliminada.');
  };

  const handleUpdateUserRole = async (u: UserRow, role: 'ADMIN' | 'MERCHANT' | 'TOURIST') => {
    if (!token) return;
    await apiFetch(
      `/admin/users/${u.id}`,
      { method: 'PATCH', body: JSON.stringify({ role }) },
      token
    );
    await loadAll();
    showMessage('Rol de usuario actualizado.');
  };

  if (loading || !user) {
    return (
      <div className="w-full px-4 py-12 sm:px-6 lg:px-8">
        <div className="h-32 animate-pulse rounded-2xl bg-zinc-100" />
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-4rem)] w-full bg-white px-4 py-8 sm:px-6 lg:px-8">
      <div className="w-full space-y-8">
        <div className="flex flex-col justify-between gap-4 border-b border-zinc-200 pb-6 md:flex-row md:items-center">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
              Administración General
            </h1>
            <p className="mt-1 text-sm text-zinc-500">
              Control de negocios, categorías, membresías, temporadas y estadísticas
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {[
              { id: 'stats', label: 'Estadísticas', icon: BarChart3 },
              { id: 'places', label: 'Negocios', icon: Building2 },
              { id: 'categories', label: 'Categorías', icon: Tags },
              { id: 'memberships', label: 'Membresías', icon: CreditCard },
              { id: 'seasons_users', label: 'Temporadas y Usuarios', icon: Users },
            ].map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setTab(item.id as AdminTab)}
                  className={`flex h-10 items-center gap-2 rounded-xl px-4 text-sm font-medium transition ${
                    active
                      ? 'bg-zinc-900 text-white'
                      : 'border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        {feedback && (
          <div className="rounded-xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
            {feedback}
          </div>
        )}

        {/* TAB 1: ESTADÍSTICAS */}
        {tab === 'stats' && metrics && (
          <div className="space-y-10">
            <div className="grid grid-cols-2 gap-6 border-b border-zinc-200 pb-8 md:grid-cols-4">
              <div>
                <p className="text-xs font-medium text-zinc-500">Ingresos Reservas</p>
                <p className="mt-1 text-3xl font-bold tabular-nums text-zinc-900">
                  ${metrics.bookingsRevenueUsd.toFixed(2)}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-zinc-500">Ingresos Membresías</p>
                <p className="mt-1 text-3xl font-bold tabular-nums text-zinc-900">
                  ${metrics.membershipsRevenueUsd.toFixed(2)}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-zinc-500">Negocios / Categorías</p>
                <p className="mt-1 text-3xl font-bold tabular-nums text-zinc-900">
                  {metrics.totalPlaces} / {metrics.totalCategories}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-zinc-500">Cupones Canjeados</p>
                <p className="mt-1 text-3xl font-bold tabular-nums text-zinc-900">
                  {metrics.redeemedCoupons}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-zinc-500">Usuarios Totales</p>
                <p className="mt-1 text-2xl font-bold tabular-nums text-zinc-900">
                  {metrics.totalUsers}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-zinc-500">Membresías Activas</p>
                <p className="mt-1 text-2xl font-bold tabular-nums text-zinc-900">
                  {metrics.activeMemberships}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-zinc-500">Reservas Totales</p>
                <p className="mt-1 text-2xl font-bold tabular-nums text-zinc-900">
                  {metrics.totalBookings}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-zinc-500">Reseñas Publicadas</p>
                <p className="mt-1 text-2xl font-bold tabular-nums text-zinc-900">
                  {metrics.totalReviews}
                </p>
              </div>
            </div>

            <div className="grid gap-10 lg:grid-cols-2">
              <section className="space-y-3">
                <h2 className="text-lg font-semibold text-zinc-900">
                  Distribución por Categoría
                </h2>
                <div className="divide-y divide-zinc-100 border-t border-b border-zinc-200">
                  {metrics.placesByCategory.map((item) => (
                    <div key={item.category} className="flex items-center justify-between py-3">
                      <span className="text-sm font-medium text-zinc-800">{item.category}</span>
                      <span className="text-sm font-bold tabular-nums text-zinc-900">
                        {item.count}
                      </span>
                    </div>
                  ))}
                </div>
              </section>

              <section className="space-y-3">
                <h2 className="text-lg font-semibold text-zinc-900">
                  Actividad Reciente (Reservas)
                </h2>
                <div className="divide-y divide-zinc-100 border-t border-b border-zinc-200">
                  {metrics.recentBookings.map((b) => (
                    <div key={b.id} className="flex items-center justify-between py-3">
                      <div>
                        <p className="text-sm font-semibold text-zinc-900">{b.place.name}</p>
                        <p className="text-xs text-zinc-500">
                          {b.bookingCode} • {b.user.fullName}
                        </p>
                      </div>
                      <span className="text-sm font-bold text-zinc-900">
                        ${b.totalUsd.toFixed(2)}
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          </div>
        )}

        {/* TAB 2: NEGOCIOS */}
        {tab === 'places' && (
          <div className="grid gap-10 lg:grid-cols-5">
            <form onSubmit={handleCreatePlace} className="space-y-3 lg:col-span-2">
              <h2 className="flex items-center gap-2 text-lg font-semibold text-zinc-900">
                <Plus className="h-5 w-5" />
                Registrar Nuevo Negocio
              </h2>
              <input
                type="text"
                required
                value={pName}
                onChange={(e) => setPName(e.target.value)}
                placeholder="Nombre del establecimiento"
                className="h-11 w-full rounded-xl border border-zinc-200 px-4 text-sm outline-none"
              />
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={pCategory}
                  onChange={(e) => setPCategory(e.target.value)}
                  className="h-11 rounded-xl border border-zinc-200 bg-white px-3 text-sm outline-none"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.slug}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <select
                  value={pSeasonId}
                  onChange={(e) => setPSeasonId(e.target.value)}
                  className="h-11 rounded-xl border border-zinc-200 bg-white px-3 text-sm outline-none"
                >
                  <option value="">Todas las temporadas</option>
                  {seasons.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  value={pLocality}
                  onChange={(e) => setPLocality(e.target.value)}
                  placeholder="Localidad (Loja, Catamayo...)"
                  className="h-11 rounded-xl border border-zinc-200 px-4 text-sm outline-none"
                />
                <input
                  type="text"
                  required
                  value={pHours}
                  onChange={(e) => setPHours(e.target.value)}
                  placeholder="Horario (08:00 - 21:00)"
                  className="h-11 rounded-xl border border-zinc-200 px-4 text-sm outline-none"
                />
              </div>
              <input
                type="text"
                required
                value={pAddress}
                onChange={(e) => setPAddress(e.target.value)}
                placeholder="Dirección exacta"
                className="h-11 w-full rounded-xl border border-zinc-200 px-4 text-sm outline-none"
              />
              <MapLocationPicker
                latitude={pLat}
                longitude={pLng}
                onChange={(lat, lng) => {
                  setPLat(lat);
                  setPLng(lng);
                }}
              />
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-zinc-700">
                    Imágenes del carrusel ({pGallery.length}/4)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={90}
                    value={pDiscount}
                    onChange={(e) => setPDiscount(e.target.value)}
                    placeholder="% Dcto"
                    className="h-9 w-24 rounded-xl border border-zinc-200 px-3 text-xs outline-none"
                  />
                </div>
                {pGallery.length < 4 && (
                  <label className="flex h-12 cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-zinc-300 bg-slate-50 text-xs font-medium text-zinc-700 hover:bg-slate-100">
                    <Upload className="h-4 w-4" />
                    {uploadingImages ? 'Subiendo a Cloudinary...' : 'Subir imágenes (máx. 4)'}
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      disabled={uploadingImages}
                      onChange={handleUploadImages}
                      className="hidden"
                    />
                  </label>
                )}
                {pGallery.length > 0 && (
                  <div className="grid grid-cols-4 gap-2">
                    {pGallery.map((url, idx) => (
                      <div key={url} className="relative h-16 overflow-hidden rounded-xl border border-zinc-200">
                        <img src={url} alt={`Foto ${idx + 1}`} className="h-full w-full object-cover" />
                        <button
                          type="button"
                          onClick={() =>
                            setPGallery((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/70 text-white"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <textarea
                required
                rows={3}
                value={pDesc}
                onChange={(e) => setPDesc(e.target.value)}
                placeholder="Descripción del negocio para el turista"
                className="w-full rounded-xl border border-zinc-200 p-3 text-sm outline-none"
              />
              <button
                type="submit"
                className="h-11 w-full rounded-xl bg-zinc-900 text-sm font-medium text-white hover:bg-zinc-800"
              >
                Registrar Negocio
              </button>
            </form>

            <div className="space-y-3 lg:col-span-3">
              <h2 className="text-lg font-semibold text-zinc-900">
                Catálogo de Negocios ({places.length})
              </h2>
              <div className="divide-y divide-zinc-200 border-t border-b border-zinc-200">
                {places.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between gap-4 py-3.5"
                  >
                    <div>
                      <p className="text-sm font-semibold text-zinc-900">{p.name}</p>
                      <p className="text-xs text-zinc-500">
                        {p.category} • {p.locality} • {p.memberDiscountPct}% dcto
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleTogglePlaceOpen(p)}
                        className={`rounded-xl border px-3 py-1.5 text-xs font-medium ${
                          p.isOpenNow
                            ? 'border-emerald-200 text-emerald-700'
                            : 'border-zinc-200 text-zinc-500'
                        }`}
                      >
                        {p.isOpenNow ? 'Abierto' : 'Cerrado'}
                      </button>
                      <button
                        onClick={() => handleDeletePlace(p.id)}
                        className="flex h-8 w-8 items-center justify-center rounded-xl border border-zinc-200 text-zinc-500 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: CATEGORÍAS */}
        {tab === 'categories' && (
          <div className="grid gap-10 lg:grid-cols-3">
            <form onSubmit={handleCreateCategory} className="space-y-3">
              <h2 className="flex items-center gap-2 text-lg font-semibold text-zinc-900">
                <Plus className="h-5 w-5" />
                Crear Categoría
              </h2>
              <input
                type="text"
                required
                value={cName}
                onChange={(e) => setCName(e.target.value)}
                placeholder="Nombre (ej. Miradores, Transporte)"
                className="h-11 w-full rounded-xl border border-zinc-200 px-4 text-sm outline-none"
              />
              <input
                type="number"
                value={cOrder}
                onChange={(e) => setCOrder(e.target.value)}
                placeholder="Orden en pantalla"
                className="h-11 w-full rounded-xl border border-zinc-200 px-4 text-sm outline-none"
              />
              <button
                type="submit"
                className="h-11 w-full rounded-xl bg-zinc-900 text-sm font-medium text-white hover:bg-zinc-800"
              >
                Guardar Categoría
              </button>
            </form>

            <div className="space-y-3 lg:col-span-2">
              <h2 className="text-lg font-semibold text-zinc-900">
                Categorías Visibles en Web y APK ({categories.length})
              </h2>
              <div className="divide-y divide-zinc-200 border-t border-b border-zinc-200">
                {categories.map((cat) => (
                  <div
                    key={cat.id}
                    className="flex items-center justify-between py-3.5"
                  >
                    <div>
                      <p className="text-sm font-semibold text-zinc-900">{cat.name}</p>
                      <p className="text-xs text-zinc-500">
                        Clave: {cat.slug} • Negocios: {cat._count?.places ?? 0}
                      </p>
                    </div>
                    <button
                      onClick={() => handleToggleCategory(cat)}
                      className={`rounded-xl border px-3 py-1.5 text-xs font-medium ${
                        cat.isActive
                          ? 'border-emerald-200 text-emerald-700'
                          : 'border-zinc-200 text-zinc-500'
                      }`}
                    >
                      {cat.isActive ? 'Visible' : 'Oculta'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: MEMBRESÍAS */}
        {tab === 'memberships' && (
          <div className="space-y-10">
            <div className="grid gap-10 lg:grid-cols-3">
              <form onSubmit={handleCreatePlan} className="space-y-3">
                <h2 className="flex items-center gap-2 text-lg font-semibold text-zinc-900">
                  <Plus className="h-5 w-5" />
                  Nuevo Plan de Membresía
                </h2>
                <input
                  type="text"
                  required
                  value={mName}
                  onChange={(e) => setMName(e.target.value)}
                  placeholder="Nombre del plan"
                  className="h-11 w-full rounded-xl border border-zinc-200 px-4 text-sm outline-none"
                />
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={mPrice}
                    onChange={(e) => setMPrice(e.target.value)}
                    placeholder="Precio USD"
                    className="h-11 rounded-xl border border-zinc-200 px-4 text-sm outline-none"
                  />
                  <input
                    type="number"
                    required
                    value={mDays}
                    onChange={(e) => setMDays(e.target.value)}
                    placeholder="Días vigencia"
                    className="h-11 rounded-xl border border-zinc-200 px-4 text-sm outline-none"
                  />
                </div>
                <textarea
                  required
                  rows={2}
                  value={mDesc}
                  onChange={(e) => setMDesc(e.target.value)}
                  placeholder="Descripción del plan"
                  className="w-full rounded-xl border border-zinc-200 p-3 text-sm outline-none"
                />
                <button
                  type="submit"
                  className="h-11 w-full rounded-xl bg-zinc-900 text-sm font-medium text-white hover:bg-zinc-800"
                >
                  Crear Plan
                </button>
              </form>

              <div className="space-y-4 lg:col-span-2">
                <h2 className="text-lg font-semibold text-zinc-900">
                  Editar Planes de Membresía
                </h2>
                <div className="space-y-4">
                  {plans.map((plan) => {
                    const draft = editingPlan[plan.id];
                    if (!draft) return null;
                    return (
                      <div
                        key={plan.id}
                        className="space-y-3 rounded-2xl border border-zinc-200 p-5"
                      >
                        <div className="grid gap-3 sm:grid-cols-3">
                          <input
                            type="text"
                            value={draft.name}
                            onChange={(e) =>
                              setEditingPlan((prev) => ({
                                ...prev,
                                [plan.id]: { ...prev[plan.id], name: e.target.value },
                              }))
                            }
                            className="h-10 rounded-xl border border-zinc-200 px-3 text-sm font-semibold"
                          />
                          <input
                            type="number"
                            step="0.01"
                            value={draft.priceUsd}
                            onChange={(e) =>
                              setEditingPlan((prev) => ({
                                ...prev,
                                [plan.id]: { ...prev[plan.id], priceUsd: e.target.value },
                              }))
                            }
                            className="h-10 rounded-xl border border-zinc-200 px-3 text-sm"
                          />
                          <input
                            type="number"
                            value={draft.durationDays}
                            onChange={(e) =>
                              setEditingPlan((prev) => ({
                                ...prev,
                                [plan.id]: { ...prev[plan.id], durationDays: e.target.value },
                              }))
                            }
                            className="h-10 rounded-xl border border-zinc-200 px-3 text-sm"
                          />
                        </div>
                        <input
                          type="text"
                          value={draft.description}
                          onChange={(e) =>
                            setEditingPlan((prev) => ({
                              ...prev,
                              [plan.id]: { ...prev[plan.id], description: e.target.value },
                            }))
                          }
                          className="h-10 w-full rounded-xl border border-zinc-200 px-3 text-sm"
                        />
                        <div className="flex items-center justify-between pt-1">
                          <button
                            onClick={() => handleTogglePlanActive(plan)}
                            className={`text-xs font-semibold ${
                              plan.isActive ? 'text-emerald-700' : 'text-zinc-400'
                            }`}
                          >
                            {plan.isActive ? 'Plan Visible (clic para ocultar)' : 'Plan Oculto (clic para activar)'}
                          </button>
                          <button
                            onClick={() => handleSavePlan(plan.id)}
                            className="flex h-9 items-center gap-1.5 rounded-xl bg-blue-600 px-4 text-xs font-medium text-white hover:bg-blue-700"
                          >
                            <Check className="h-3.5 w-3.5" />
                            Guardar cambios
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <section className="space-y-3 border-t border-zinc-200 pt-8">
              <h2 className="text-lg font-semibold text-zinc-900">
                Membresías Emitidas a Turistas
              </h2>
              <div className="divide-y divide-zinc-200 border-t border-b border-zinc-200">
                {memberships.map((m) => (
                  <div
                    key={m.id}
                    className="flex flex-col justify-between gap-3 py-3.5 sm:flex-row sm:items-center"
                  >
                    <div>
                      <p className="text-sm font-semibold text-zinc-900">
                        {m.user.fullName} — {m.plan.name}
                      </p>
                      <p className="text-xs text-zinc-500">
                        {m.passCode} • ${m.amountPaidUsd.toFixed(2)} USD • Estado: {m.status}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      {(['ACTIVE', 'EXPIRED', 'CANCELLED'] as const).map((st) => (
                        <button
                          key={st}
                          onClick={() => handleUpdateMembershipStatus(m.id, st)}
                          className={`rounded-xl border px-3 py-1 text-xs font-medium ${
                            m.status === st
                              ? 'border-zinc-900 bg-zinc-900 text-white'
                              : 'border-zinc-200 text-zinc-700'
                          }`}
                        >
                          {st}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        {/* TAB 5: TEMPORADAS Y USUARIOS */}
        {tab === 'seasons_users' && (
          <div className="space-y-10">
            {/* Flujo por pasos en la misma pestaña: Datos de Temporada -> Trazar Ruta */}
            <section className="space-y-6 border-b border-zinc-200 pb-8">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-6">
                  <button
                    type="button"
                    onClick={() => {
                      setSeasonStep(1);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className={`border-b-2 pb-2 text-sm font-semibold transition ${
                      seasonStep === 1
                        ? 'border-zinc-900 text-zinc-900'
                        : 'border-transparent text-zinc-400 hover:text-zinc-700'
                    }`}
                  >
                    1. Datos de Temporada
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSeasonStep(2);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className={`border-b-2 pb-2 text-sm font-semibold transition ${
                      seasonStep === 2
                        ? 'border-zinc-900 text-zinc-900'
                        : 'border-transparent text-zinc-400 hover:text-zinc-700'
                    }`}
                  >
                    2. Trazar Ruta en Mapa
                  </button>
                </div>
                {editingSeasonId && seasonStep === 1 && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingSeasonId(null);
                      setSName('');
                      setSSubtitle('');
                      setSDesc('');
                    }}
                    className="text-xs font-medium text-zinc-500 hover:text-zinc-900"
                  >
                    Cancelar edición
                  </button>
                )}
              </div>

              {seasonStep === 1 ? (
                <form
                  onSubmit={handleSaveSeasonStep1}
                  className="grid gap-4 md:grid-cols-2"
                >
                  <div className="space-y-3">
                    <input
                      type="text"
                      required
                      value={sName}
                      onChange={(e) => setSName(e.target.value)}
                      placeholder="Nombre (ej. Semana Santa Loja)"
                      className="h-11 w-full rounded-xl border border-zinc-200 px-4 text-sm outline-none"
                    />
                    <input
                      type="text"
                      required
                      value={sSubtitle}
                      onChange={(e) => setSSubtitle(e.target.value)}
                      placeholder="Subtítulo (ej. Circuito Religioso Abril)"
                      className="h-11 w-full rounded-xl border border-zinc-200 px-4 text-sm outline-none"
                    />
                    <div className="grid grid-cols-2 gap-3">
                      <input
                        type="date"
                        required
                        value={sStartDate}
                        onChange={(e) => setSStartDate(e.target.value)}
                        className="h-11 rounded-xl border border-zinc-200 px-3 text-sm outline-none"
                      />
                      <input
                        type="date"
                        required
                        value={sEndDate}
                        onChange={(e) => setSEndDate(e.target.value)}
                        className="h-11 rounded-xl border border-zinc-200 px-3 text-sm outline-none"
                      />
                    </div>
                  </div>
                  <div className="flex flex-col justify-between space-y-3">
                    <textarea
                      required
                      rows={4}
                      value={sDesc}
                      onChange={(e) => setSDesc(e.target.value)}
                      placeholder="Descripción de la temporada"
                      className="w-full flex-1 rounded-xl border border-zinc-200 p-3 text-sm outline-none"
                    />
                    <div className="flex gap-3">
                      <button
                        type="submit"
                        className="h-11 flex-1 rounded-xl bg-zinc-900 text-sm font-medium text-white hover:bg-zinc-800"
                      >
                        {editingSeasonId
                          ? 'Actualizar y continuar al mapa'
                          : 'Crear y continuar al mapa'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSeasonStep(2);
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="h-11 rounded-xl border border-zinc-200 px-4 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
                      >
                        Ir al mapa
                      </button>
                    </div>
                  </div>
                </form>
              ) : (
                <div className="grid gap-8 lg:grid-cols-5">
                  <div className="space-y-3 lg:col-span-3">
                    <RouteBuilderMap
                      places={places}
                      waypoints={rWaypoints}
                      onAddWaypoint={(wp) => setRWaypoints((prev) => [...prev, wp])}
                    />
                    {rWaypoints.length > 0 && (
                      <div className="space-y-2 rounded-2xl border border-zinc-200 p-4">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-zinc-900">
                            Paradas trazadas ({rWaypoints.length})
                          </span>
                          <button
                            type="button"
                            onClick={() => setRWaypoints([])}
                            className="text-xs font-medium text-red-600 hover:underline"
                          >
                            Limpiar trazo
                          </button>
                        </div>
                        <div className="divide-y divide-zinc-100">
                          {rWaypoints.map((wp, idx) => (
                            <div
                              key={idx}
                              className="flex items-center justify-between py-2 text-xs"
                            >
                              <span className="font-medium text-zinc-800">
                                {idx + 1}. {wp.label}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  setRWaypoints((prev) =>
                                    prev.filter((_, i) => i !== idx)
                                  )
                                }
                                className="text-zinc-400 hover:text-red-600"
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  <form onSubmit={handleSaveRouteStep2} className="space-y-3 lg:col-span-2">
                    <select
                      value={rSeasonId}
                      onChange={(e) => setRSeasonId(e.target.value)}
                      required
                      disabled={Boolean(editingRouteId)}
                      className="h-11 w-full rounded-xl border border-zinc-200 bg-white px-3 text-sm outline-none disabled:opacity-60"
                    >
                      {seasons.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      required
                      value={rName}
                      onChange={(e) => setRName(e.target.value)}
                      placeholder="Nombre de la ruta"
                      className="h-11 w-full rounded-xl border border-zinc-200 px-4 text-sm outline-none"
                    />
                    <div className="grid grid-cols-2 gap-3">
                      <select
                        value={rMode}
                        onChange={(e) =>
                          setRMode(
                            e.target.value as
                              | 'WALKING'
                              | 'TRANSIT'
                              | 'CYCLING'
                              | 'DRIVING'
                          )
                        }
                        className="h-11 rounded-xl border border-zinc-200 bg-white px-3 text-sm outline-none"
                      >
                        <option value="WALKING">Caminando</option>
                        <option value="TRANSIT">Transporte</option>
                        <option value="CYCLING">Bicicleta</option>
                        <option value="DRIVING">Vehículo</option>
                      </select>
                      <select
                        value={rDifficulty}
                        onChange={(e) =>
                          setRDifficulty(
                            e.target.value as 'Suave' | 'Moderada' | 'Exigente'
                          )
                        }
                        className="h-11 rounded-xl border border-zinc-200 bg-white px-3 text-sm outline-none"
                      >
                        <option value="Suave">Suave</option>
                        <option value="Moderada">Moderada</option>
                        <option value="Exigente">Exigente</option>
                      </select>
                    </div>
                    <textarea
                      required
                      rows={3}
                      value={rDesc}
                      onChange={(e) => setRDesc(e.target.value)}
                      placeholder="Descripción del recorrido y negocios incluidos"
                      className="w-full rounded-xl border border-zinc-200 p-3 text-sm outline-none"
                    />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingRouteId(null);
                          setSeasonStep(1);
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="h-11 rounded-xl border border-zinc-200 px-4 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
                      >
                        Anterior
                      </button>
                      <button
                        type="submit"
                        className="h-11 flex-1 rounded-xl bg-blue-600 text-sm font-medium text-white hover:bg-blue-700"
                      >
                        {editingRouteId ? 'Actualizar Ruta' : 'Guardar Ruta'}
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </section>

            {/* Listado CRUD de Temporadas y Rutas Registradas */}
            <section className="space-y-3">
              <h2 className="flex items-center gap-2 text-lg font-semibold text-zinc-900">
                <Calendar className="h-5 w-5" />
                Temporadas y Rutas Registradas ({seasons.length})
              </h2>
              <div className="divide-y divide-zinc-200 border-t border-b border-zinc-200">
                {seasons.map((s) => (
                  <div key={s.id} className="space-y-3 py-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-zinc-900">{s.name}</p>
                        <p className="text-xs text-zinc-500">{s.subtitle}</p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          onClick={() => {
                            setEditingRouteId(null);
                            setRSeasonId(s.id);
                            setRName('');
                            setRDesc('');
                            setRWaypoints([]);
                            setSeasonStep(2);
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          className="rounded-xl border border-blue-200 px-3 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-50"
                        >
                          Trazar ruta
                        </button>
                        <button
                          onClick={() => handleEditSeason(s)}
                          className="rounded-xl border border-zinc-200 px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
                        >
                          Editar
                        </button>
                        <button
                          onClick={() => handleToggleSeason(s)}
                          className={`rounded-xl border px-3 py-1.5 text-xs font-medium ${
                            s.isActive
                              ? 'border-emerald-200 text-emerald-700'
                              : 'border-zinc-200 text-zinc-500'
                          }`}
                        >
                          {s.isActive ? 'Activa' : 'Inactiva'}
                        </button>
                        <button
                          onClick={() => handleDeleteSeason(s.id)}
                          className="flex h-8 w-8 items-center justify-center rounded-xl border border-zinc-200 text-zinc-400 hover:text-red-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    {s.routes && s.routes.length > 0 && (
                      <div className="space-y-2 border-l-2 border-blue-200 pl-3">
                        {s.routes.map((r) => (
                          <div
                            key={r.id}
                            className="flex flex-wrap items-center justify-between gap-2 text-xs"
                          >
                            <span className="font-medium text-zinc-800">
                              {r.name} • {r.totalDistanceKm} km • {r.estimatedMinutes} min ({r.segments.length} tramos)
                            </span>
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => handleEditRoute(s.id, r)}
                                className="font-medium text-blue-600 hover:underline"
                              >
                                Editar
                              </button>
                              <button
                                onClick={() => handleDeleteRoute(r.id)}
                                className="text-zinc-400 hover:text-red-600"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </section>

            <section className="space-y-3">
              <h2 className="text-lg font-semibold text-zinc-900">
                Usuarios del Sistema ({users.length})
              </h2>
              <div className="overflow-x-auto border-t border-b border-zinc-200">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-zinc-200 text-xs font-semibold text-zinc-500">
                    <tr>
                      <th className="py-3 pr-4">Nombre</th>
                      <th className="py-3 pr-4">Correo</th>
                      <th className="py-3 pr-4">Rol</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100">
                    {users.map((u) => (
                      <tr key={u.id}>
                        <td className="py-3 pr-4 font-medium text-zinc-900">{u.fullName}</td>
                        <td className="py-3 pr-4 text-zinc-600">{u.email}</td>
                        <td className="py-3 pr-4">
                          <select
                            value={u.role}
                            onChange={(e) =>
                              handleUpdateUserRole(
                                u,
                                e.target.value as 'ADMIN' | 'MERCHANT' | 'TOURIST'
                              )
                            }
                            className="h-9 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs font-semibold text-zinc-800"
                          >
                            <option value="TOURIST">TOURIST</option>
                            <option value="MERCHANT">MERCHANT</option>
                            <option value="ADMIN">ADMIN</option>
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
