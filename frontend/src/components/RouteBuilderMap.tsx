'use client';

import { MapContainer, TileLayer, Marker, Polyline, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import { OSM_CONFIG } from '@/lib/api';

export interface RouteWaypointInput {
  lat: number;
  lng: number;
  label: string;
  placeId?: string | null;
}

export interface RoutePlaceOption {
  id: string;
  name: string;
  locality: string;
  latitude: number;
  longitude: number;
  coverImageUrl: string;
}

interface RouteBuilderMapProps {
  places: RoutePlaceOption[];
  waypoints: RouteWaypointInput[];
  onAddWaypoint: (wp: RouteWaypointInput) => void;
}

function MapClickListener({
  waypointCount,
  onAddWaypoint,
}: {
  waypointCount: number;
  onAddWaypoint: (wp: RouteWaypointInput) => void;
}) {
  useMapEvents({
    click(e) {
      onAddWaypoint({
        lat: Number(e.latlng.lat.toFixed(6)),
        lng: Number(e.latlng.lng.toFixed(6)),
        label: `Punto ${waypointCount + 1}`,
        placeId: null,
      });
    },
  });
  return null;
}

function placeIcon(place: RoutePlaceOption, orderIdx: number) {
  const active = orderIdx >= 0;
  const border = active ? 'border-blue-600 ring-4 ring-blue-500/25' : 'border-white';
  return L.divIcon({
    className: 'builder-place-marker',
    html: `
      <div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-100%);">
        <div class="${border}" style="position:relative;width:42px;height:42px;border-radius:12px;border-width:2.5px;border-style:solid;overflow:hidden;box-shadow:0 6px 16px rgba(15,23,42,0.22);background:#fff;">
          <img src="${place.coverImageUrl}" alt="${place.name}" style="width:100%;height:100%;object-fit:cover;" />
        </div>
        <div style="margin-top:3px;padding:1px 6px;border-radius:6px;background:rgba(255,255,255,0.95);color:#09090b;font-size:10px;font-weight:700;white-space:nowrap;box-shadow:0 2px 6px rgba(0,0,0,0.12);max-width:120px;overflow:hidden;text-overflow:ellipsis;">
          ${active ? `${orderIdx + 1}. ` : ''}${place.name}
        </div>
      </div>
    `,
    iconSize: [42, 62],
    iconAnchor: [21, 42],
  });
}

function customDotIcon(orderIdx: number) {
  return L.divIcon({
    className: 'builder-dot-marker',
    html: `
      <div style="width:24px;height:24px;border-radius:9999px;background:#2563EB;color:#fff;font-size:11px;font-weight:700;display:flex;align-items:center;justify-content:center;border:2px solid #fff;box-shadow:0 3px 10px rgba(37,99,235,0.4);transform:translate(-50%,-50%);">
        ${orderIdx + 1}
      </div>
    `,
    iconSize: [24, 24],
    iconAnchor: [12, 12],
  });
}

/**
 * Mapa interactivo para trazar rutas de temporada haciendo clic en negocios o puntos de caminata.
 */
export default function RouteBuilderMap({
  places,
  waypoints,
  onAddWaypoint,
}: RouteBuilderMapProps) {
  const positions: [number, number][] = waypoints.map((w) => [w.lat, w.lng]);

  return (
    <div className="overflow-hidden rounded-2xl border border-zinc-200">
      <div className="h-80 w-full">
        <MapContainer
          center={[OSM_CONFIG.defaultLat, OSM_CONFIG.defaultLng]}
          zoom={13}
          className="h-full w-full z-0"
        >
          <TileLayer url={OSM_CONFIG.tileUrl} attribution={OSM_CONFIG.attribution} />
          <MapClickListener
            waypointCount={waypoints.length}
            onAddWaypoint={onAddWaypoint}
          />

          {positions.length > 1 && (
            <Polyline
              positions={positions}
              pathOptions={{ color: '#2563EB', weight: 5, opacity: 0.85 }}
            />
          )}

          {places.map((p) => {
            const idx = waypoints.findIndex((w) => w.placeId === p.id);
            return (
              <Marker
                key={p.id}
                position={[p.latitude, p.longitude]}
                icon={placeIcon(p, idx)}
                eventHandlers={{
                  click: () =>
                    onAddWaypoint({
                      lat: p.latitude,
                      lng: p.longitude,
                      label: p.name,
                      placeId: p.id,
                    }),
                }}
              />
            );
          })}

          {waypoints
            .map((w, idx) => ({ w, idx }))
            .filter(({ w }) => !w.placeId)
            .map(({ w, idx }) => (
              <Marker
                key={`wp-${idx}`}
                position={[w.lat, w.lng]}
                icon={customDotIcon(idx)}
              />
            ))}
        </MapContainer>
      </div>
      <div className="bg-slate-50 px-3.5 py-2 text-xs text-zinc-600">
        Toca los pines de negocios en el mapa o haz clic libremente para trazar el recorrido.
      </div>
    </div>
  );
}
