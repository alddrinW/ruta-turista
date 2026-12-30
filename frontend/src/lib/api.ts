export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';

export const OSM_CONFIG = {
  tileUrl:
    process.env.NEXT_PUBLIC_OSM_TILE_URL ||
    'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
  attribution:
    process.env.NEXT_PUBLIC_OSM_ATTRIBUTION || '© OpenStreetMap contributors',
  defaultLat: Number(process.env.NEXT_PUBLIC_DEFAULT_LAT || -3.99313),
  defaultLng: Number(process.env.NEXT_PUBLIC_DEFAULT_LNG || -79.20422),
};

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
    cache: 'no-store',
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'Error en la comunicación con el servidor.');
  }
  return data as T;
}
