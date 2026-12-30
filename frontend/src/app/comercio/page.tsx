'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { QrCode, Plus, Building2, CalendarCheck } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';

interface MerchantPlace {
  id: string;
  name: string;
  locality: string;
  category: string;
  memberDiscountPct: number;
}

interface MerchantBooking {
  id: string;
  bookingCode: string;
  nights: number;
  totalUsd: number;
  status: string;
  user: { fullName: string; email: string };
  place: { name: string };
  room: { name: string };
}

export default function ComercioPage() {
  const { user, token, loading } = useAuth();
  const router = useRouter();
  const [places, setPlaces] = useState<MerchantPlace[]>([]);
  const [bookings, setBookings] = useState<MerchantBooking[]>([]);
  const [qrCodeInput, setQrCodeInput] = useState('');
  const [qrResult, setQrResult] = useState<{ ok: boolean; msg: string } | null>(null);

  const [promoPlaceId, setPromoPlaceId] = useState('');
  const [promoTitle, setPromoTitle] = useState('');
  const [promoDesc, setPromoDesc] = useState('');
  const [promoPct, setPromoPct] = useState(15);
  const [promoMsg, setPromoMsg] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!token || !user) return;
    const [p, b] = await Promise.all([
      apiFetch<MerchantPlace[]>(`/places?ownerId=${user.id}`, {}, token),
      apiFetch<MerchantBooking[]>('/bookings/merchant', {}, token),
    ]);
    setPlaces(p);
    if (p.length && !promoPlaceId) setPromoPlaceId(p[0].id);
    setBookings(b);
  }, [token, user, promoPlaceId]);

  useEffect(() => {
    if (!loading && (!user || (user.role !== 'MERCHANT' && user.role !== 'ADMIN'))) {
      router.push('/login');
      return;
    }
    if (token && user) {
      loadData().catch(() => {});
    }
  }, [loading, user, token, router, loadData]);

  const handleValidateQr = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setQrResult(null);
    try {
      const res = await apiFetch<{ message: string; coupon: { user: { fullName: string }; promotion: { title: string } } }>(
        '/coupons/validate',
        { method: 'POST', body: JSON.stringify({ code: qrCodeInput }) },
        token
      );
      setQrResult({
        ok: true,
        msg: `${res.message} (${res.coupon.user.fullName} — ${res.coupon.promotion.title})`,
      });
      setQrCodeInput('');
    } catch (err) {
      setQrResult({
        ok: false,
        msg: err instanceof Error ? err.message : 'Cupón inválido.',
      });
    }
  };

  const handleCreatePromo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !promoPlaceId) return;
    setPromoMsg(null);
    try {
      await apiFetch(
        '/promotions',
        {
          method: 'POST',
          body: JSON.stringify({
            placeId: promoPlaceId,
            title: promoTitle,
            description: promoDesc,
            discountPct: Number(promoPct),
            discountLabel: `${promoPct}% DCTO`,
            terms: 'Válido presentando QR de miembro en el establecimiento.',
          }),
        },
        token
      );
      setPromoTitle('');
      setPromoDesc('');
      setPromoMsg('Promoción publicada en el catálogo.');
    } catch (err) {
      setPromoMsg(err instanceof Error ? err.message : 'Error al publicar promoción.');
    }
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
      <div className="w-full space-y-10">
        <div className="border-b border-zinc-200 pb-6">
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
            Panel de Comercio Afiliado
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            {user.fullName} • Gestión de cupones QR, promociones y reservas
          </p>
        </div>

        <div className="grid gap-10 lg:grid-cols-2">
          {/* Validador QR en Tienda */}
          <section className="space-y-4">
            <h2 className="flex items-center gap-2 text-lg font-semibold text-zinc-900">
              <QrCode className="h-5 w-5 text-blue-600" />
              Validar Cupón QR de Turista
            </h2>
            <form onSubmit={handleValidateQr} className="space-y-3">
              <input
                type="text"
                required
                value={qrCodeInput}
                onChange={(e) => setQrCodeInput(e.target.value)}
                placeholder="Ej. QR-LOJA-CAFE-2026"
                className="h-11 w-full rounded-xl border border-zinc-200 px-4 font-mono text-sm outline-none focus:border-zinc-400"
              />
              <button
                type="submit"
                className="h-10 rounded-xl bg-zinc-900 px-5 text-sm font-medium text-white hover:bg-zinc-800"
              >
                Validar y Canjear
              </button>
            </form>
            {qrResult && (
              <div
                className={`rounded-xl px-4 py-3 text-sm font-medium ${
                  qrResult.ok
                    ? 'bg-emerald-50 text-emerald-800'
                    : 'bg-red-50 text-red-700'
                }`}
              >
                {qrResult.msg}
              </div>
            )}
          </section>

          {/* Publicar Nueva Promoción */}
          <section className="space-y-4">
            <h2 className="flex items-center gap-2 text-lg font-semibold text-zinc-900">
              <Plus className="h-5 w-5" />
              Publicar Promoción
            </h2>
            <form onSubmit={handleCreatePromo} className="space-y-3">
              <select
                value={promoPlaceId}
                onChange={(e) => setPromoPlaceId(e.target.value)}
                className="h-11 w-full rounded-xl border border-zinc-200 bg-white px-4 text-sm outline-none"
              >
                {places.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.locality})
                  </option>
                ))}
              </select>
              <input
                type="text"
                required
                value={promoTitle}
                onChange={(e) => setPromoTitle(e.target.value)}
                placeholder="Título de la promoción"
                className="h-11 w-full rounded-xl border border-zinc-200 px-4 text-sm outline-none"
              />
              <div className="grid grid-cols-3 gap-3">
                <input
                  type="text"
                  required
                  value={promoDesc}
                  onChange={(e) => setPromoDesc(e.target.value)}
                  placeholder="Descripción breve"
                  className="col-span-2 h-11 rounded-xl border border-zinc-200 px-4 text-sm outline-none"
                />
                <input
                  type="number"
                  min={1}
                  max={90}
                  value={promoPct}
                  onChange={(e) => setPromoPct(Number(e.target.value))}
                  className="h-11 rounded-xl border border-zinc-200 px-4 text-sm outline-none"
                />
              </div>
              <button
                type="submit"
                className="h-10 rounded-xl bg-blue-600 px-5 text-sm font-medium text-white hover:bg-blue-700"
              >
                Publicar Promoción
              </button>
              {promoMsg && <p className="text-xs font-medium text-emerald-700">{promoMsg}</p>}
            </form>
          </section>
        </div>

        {/* Mis Establecimientos */}
        <section className="space-y-4 border-t border-zinc-200 pt-8">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-zinc-900">
            <Building2 className="h-5 w-5" />
            Establecimientos Asociados
          </h2>
          <div className="divide-y divide-zinc-200 border-t border-b border-zinc-200">
            {places.map((p) => (
              <div key={p.id} className="flex items-center justify-between py-3.5">
                <div>
                  <p className="text-sm font-semibold text-zinc-900">{p.name}</p>
                  <p className="text-xs text-zinc-500">
                    {p.locality} • {p.category}
                  </p>
                </div>
                <span className="text-sm font-medium text-blue-600">
                  {p.memberDiscountPct}% dcto miembro
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* Reservas Recibidas */}
        <section className="space-y-4 border-t border-zinc-200 pt-8">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-zinc-900">
            <CalendarCheck className="h-5 w-5" />
            Reservas Hoteleras Recibidas
          </h2>
          {bookings.length === 0 ? (
            <p className="text-sm text-zinc-500">Sin reservas registradas.</p>
          ) : (
            <div className="divide-y divide-zinc-200 border-t border-b border-zinc-200">
              {bookings.map((b) => (
                <div key={b.id} className="flex items-center justify-between py-3.5">
                  <div>
                    <p className="text-sm font-semibold text-zinc-900">
                      {b.bookingCode} • {b.user.fullName}
                    </p>
                    <p className="text-xs text-zinc-500">
                      {b.place.name} — {b.room.name} ({b.nights} noches)
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-zinc-900">
                      ${b.totalUsd.toFixed(2)} USD
                    </p>
                    <p className="text-xs text-emerald-700">{b.status}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
