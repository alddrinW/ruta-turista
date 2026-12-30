'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { QRCodeSVG } from 'qrcode.react';
import { CreditCard, QrCode, BedDouble, CheckCircle2 } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';

interface MembershipPlan {
  id: string;
  name: string;
  description: string;
  priceUsd: number;
  durationDays: number;
  benefits: string[];
}

interface CouponItem {
  id: string;
  code: string;
  status: 'ACTIVE' | 'REDEEMED' | 'EXPIRED';
  qrPayload: string;
  expiresAt: string;
  promotion: { title: string; discountLabel: string };
  place: { name: string; locality: string };
}

interface BookingItem {
  id: string;
  bookingCode: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  totalUsd: number;
  discountAppliedUsd: number;
  status: string;
  place: { name: string; locality: string };
  room: { name: string };
}

export default function MembresiaPage() {
  const { user, token, loading, refreshUser } = useAuth();
  const router = useRouter();
  const [plans, setPlans] = useState<MembershipPlan[]>([]);
  const [coupons, setCoupons] = useState<CouponItem[]>([]);
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [busyPlan, setBusyPlan] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!token) return;
    const [p, c, b] = await Promise.all([
      apiFetch<MembershipPlan[]>('/memberships/plans'),
      apiFetch<CouponItem[]>('/coupons/my', {}, token),
      apiFetch<BookingItem[]>('/bookings/my', {}, token),
    ]);
    setPlans(p);
    setCoupons(c);
    setBookings(b);
  }, [token]);

  useEffect(() => {
    if (!loading && !user) {
      router.push('/login');
      return;
    }
    if (token) {
      loadData().catch(() => {});
    }
  }, [loading, user, token, router, loadData]);

  const handleSubscribe = async (planId: string) => {
    if (!token) return;
    setBusyPlan(planId);
    setFeedback(null);
    try {
      await apiFetch(
        '/memberships/subscribe',
        {
          method: 'POST',
          body: JSON.stringify({ planId, paymentMethod: 'PAYPHONE' }),
        },
        token
      );
      await refreshUser();
      await loadData();
      setFeedback('Membresía activada correctamente.');
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Error al activar membresía.');
    } finally {
      setBusyPlan(null);
    }
  };

  const handleCancelBooking = async (bookingId: string) => {
    if (!token) return;
    await apiFetch(
      `/bookings/${bookingId}/status`,
      { method: 'PATCH', body: JSON.stringify({ status: 'CANCELLED' }) },
      token
    );
    await loadData();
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
        <div className="flex flex-col justify-between gap-4 border-b border-zinc-200 pb-6 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
              Membresía y Reservas
            </h1>
            <p className="mt-1 text-sm text-zinc-500">
              {user.fullName} • {user.email}
            </p>
          </div>
          {user.activeMembership && (
            <div className="flex items-center gap-2 text-sm font-semibold text-emerald-700">
              <CheckCircle2 className="h-4 w-4" />
              Pase Activo: {user.activeMembership.passCode}
            </div>
          )}
        </div>

        {feedback && (
          <div className="rounded-xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
            {feedback}
          </div>
        )}

        {/* Planes de Membresía */}
        <section className="space-y-4">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-zinc-900">
            <CreditCard className="h-5 w-5" />
            Planes de Pase Turista
          </h2>
          <div className="grid gap-6 md:grid-cols-2">
            {plans.map((plan) => (
              <div
                key={plan.id}
                className="flex flex-col justify-between rounded-2xl border border-zinc-200 bg-white p-6"
              >
                <div className="space-y-3">
                  <div className="flex items-baseline justify-between">
                    <h3 className="text-base font-bold text-zinc-900">{plan.name}</h3>
                    <span className="text-xl font-bold text-zinc-900">
                      ${plan.priceUsd.toFixed(2)}
                    </span>
                  </div>
                  <p className="text-sm text-zinc-600">{plan.description}</p>
                  <ul className="space-y-1.5 pt-2 text-xs text-zinc-600">
                    {plan.benefits.map((b, i) => (
                      <li key={i} className="flex items-center gap-2">
                        <span className="h-1.5 w-1.5 rounded-full bg-blue-600" />
                        {b}
                      </li>
                    ))}
                  </ul>
                </div>
                <button
                  onClick={() => handleSubscribe(plan.id)}
                  disabled={busyPlan === plan.id}
                  className="mt-6 h-10 w-full rounded-xl bg-zinc-900 text-sm font-medium text-white transition hover:bg-zinc-800 disabled:opacity-50"
                >
                  {busyPlan === plan.id ? 'Procesando...' : 'Adquirir con PayPhone'}
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* Cupones QR Dinámicos */}
        <section className="space-y-4 border-t border-zinc-200 pt-8">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-zinc-900">
            <QrCode className="h-5 w-5" />
            Mis Cupones QR
          </h2>
          {coupons.length === 0 ? (
            <p className="text-sm text-zinc-500">
              Aún no has generado cupones QR. Selecciona un comercio en el mapa para generar uno.
            </p>
          ) : (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {coupons.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center gap-4 rounded-2xl border border-zinc-200 bg-white p-5"
                >
                  <div className="shrink-0 rounded-xl bg-white p-2 border border-zinc-100">
                    <QRCodeSVG value={c.code} size={88} />
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="truncate text-sm font-bold text-zinc-900">
                      {c.place.name}
                    </p>
                    <p className="text-xs text-zinc-600">{c.promotion.title}</p>
                    <p className="font-mono text-xs font-semibold text-zinc-900">
                      {c.code}
                    </p>
                    <p
                      className={`text-xs font-semibold ${
                        c.status === 'ACTIVE' ? 'text-emerald-700' : 'text-zinc-400'
                      }`}
                    >
                      {c.status === 'ACTIVE' ? 'Disponible para canje' : 'Canjeado'}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Reservas Hoteleras */}
        <section className="space-y-4 border-t border-zinc-200 pt-8">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-zinc-900">
            <BedDouble className="h-5 w-5" />
            Mis Reservas Hoteleras
          </h2>
          {bookings.length === 0 ? (
            <p className="text-sm text-zinc-500">No registras reservas hoteleras aún.</p>
          ) : (
            <div className="divide-y divide-zinc-200 border-t border-b border-zinc-200">
              {bookings.map((b) => (
                <div
                  key={b.id}
                  className="flex flex-col justify-between gap-4 py-4 sm:flex-row sm:items-center"
                >
                  <div>
                    <p className="text-sm font-bold text-zinc-900">
                      {b.place.name} — {b.room.name}
                    </p>
                    <p className="text-xs text-zinc-500">
                      Código: {b.bookingCode} • {b.nights} noches • {b.place.locality}
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="text-sm font-bold text-zinc-900">
                        ${b.totalUsd.toFixed(2)} USD
                      </p>
                      <p className="text-xs text-emerald-700">
                        {b.discountAppliedUsd > 0
                          ? `Ahorro miembro $${b.discountAppliedUsd.toFixed(2)}`
                          : b.status}
                      </p>
                    </div>
                    {b.status === 'CONFIRMED' && (
                      <button
                        onClick={() => handleCancelBooking(b.id)}
                        className="rounded-xl border border-zinc-200 px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
                      >
                        Cancelar
                      </button>
                    )}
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
