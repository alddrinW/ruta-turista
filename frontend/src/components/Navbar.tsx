'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { MapPin, QrCode, Building2, ShieldCheck, LogOut, User } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

/**
 * Barra de navegación superior fija (64px) con anclaje consistente y sin saltos visuales.
 */
export function Navbar() {
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  const handleLogout = () => {
    logout();
    router.push('/');
  };

  return (
    <header className="sticky top-0 z-40 h-16 w-full border-b border-zinc-200 bg-white/90 backdrop-blur-md">
      <div className="flex h-full w-full items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-2.5 text-zinc-900">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-zinc-900 text-white">
              <MapPin className="h-4 w-4" />
            </span>
            <span className="text-base font-semibold tracking-tight">
              La Ruta del Turista
            </span>
          </Link>

          <nav className="hidden items-center gap-5 md:flex">
            <Link
              href="/"
              className={`text-sm font-medium transition-colors ${
                pathname === '/' ? 'text-zinc-900' : 'text-zinc-500 hover:text-zinc-900'
              }`}
            >
              Mapa y Rutas
            </Link>

            {user?.role === 'TOURIST' && (
              <Link
                href="/membresia"
                className={`flex items-center gap-1.5 text-sm font-medium transition-colors ${
                  pathname === '/membresia'
                    ? 'text-zinc-900'
                    : 'text-zinc-500 hover:text-zinc-900'
                }`}
              >
                <QrCode className="h-4 w-4" />
                Membresía y Reservas
              </Link>
            )}

            {user?.role === 'MERCHANT' && (
              <Link
                href="/comercio"
                className={`flex items-center gap-1.5 text-sm font-medium transition-colors ${
                  pathname === '/comercio'
                    ? 'text-zinc-900'
                    : 'text-zinc-500 hover:text-zinc-900'
                }`}
              >
                <Building2 className="h-4 w-4" />
                Panel Comercio
              </Link>
            )}

            {user?.role === 'ADMIN' && (
              <Link
                href="/admin"
                className={`flex items-center gap-1.5 text-sm font-medium transition-colors ${
                  pathname === '/admin'
                    ? 'text-zinc-900'
                    : 'text-zinc-500 hover:text-zinc-900'
                }`}
              >
                <ShieldCheck className="h-4 w-4" />
                Administración
              </Link>
            )}
          </nav>
        </div>

        <div className="flex items-center gap-3">
          {user ? (
            <div className="flex items-center gap-3">
              <div className="hidden items-center gap-2 text-right sm:flex">
                <User className="h-4 w-4 text-zinc-500" />
                <span className="text-sm font-medium text-zinc-900">
                  {user.fullName}
                </span>
              </div>
              <button
                onClick={handleLogout}
                className="flex h-9 items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-50"
              >
                <LogOut className="h-3.5 w-3.5" />
                Salir
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2.5">
              <Link
                href="/login"
                className="flex h-9 items-center rounded-xl border border-zinc-200 bg-white px-4 text-sm font-medium text-zinc-900 transition-colors hover:bg-zinc-50"
              >
                Ingresar
              </Link>
              <Link
                href="/register"
                className="flex h-9 items-center rounded-xl bg-zinc-900 px-4 text-sm font-medium text-white transition-colors hover:bg-zinc-800"
              >
                Crear cuenta
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
