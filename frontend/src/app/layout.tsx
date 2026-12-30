import type { Metadata } from 'next';
import 'leaflet/dist/leaflet.css';
import './globals.css';
import { AuthProvider } from '@/context/AuthContext';
import { Navbar } from '@/components/Navbar';

export const metadata: Metadata = {
  title: 'La Ruta del Turista | Loja, Ecuador',
  description:
    'Plataforma turística, rutas interactivas, membresías QR y reservas hoteleras en la provincia de Loja.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body className="min-h-screen w-full bg-white text-zinc-900 antialiased">
        <AuthProvider>
          <Navbar />
          <main className="w-full">{children}</main>
        </AuthProvider>
      </body>
    </html>
  );
}
