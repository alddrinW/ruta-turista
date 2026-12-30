'use client';

import { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import { OSM_CONFIG } from '@/lib/api';

export interface MapPlaceItem {
  id: string;
  name: string;
  slug: string;
  category: string;
  locality: string;
  latitude: number;
  longitude: number;
  rating: number;
  coverImageUrl: string;
  isOpenNow: boolean;
  openHours: string;
  memberDiscountPct: number;
}

interface OpenStreetMapViewProps {
  places: MapPlaceItem[];
  selectedPlace: MapPlaceItem | null;
  onSelectPlace: (place: MapPlaceItem) => void;
  routePolyline?: Array<{ lat: number; lng: number }>;
  center?: [number, number];
  zoom?: number;
}

function MapUpdater({ center, zoom }: { center: [number, number]; zoom: number }) {
  const map = useMap();
  useEffect(() => {
    map.flyTo(center, zoom, { duration: 0.65 });
  }, [center, zoom, map]);
  return null;
}

function createPhotoMarkerIcon(place: MapPlaceItem, isSelected: boolean) {
  const ring = isSelected ? 'border-blue-600 ring-4 ring-blue-500/25 scale-110' : 'border-white';
  return L.divIcon({
    className: 'custom-photo-marker',
    html: `
      <div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-100%);">
        <div class="${ring}" style="width:46px;height:46px;border-radius:14px;border-width:2.5px;border-style:solid;overflow:hidden;box-shadow:0 8px 20px rgba(15,23,42,0.22);background:#fff;">
          <img src="${place.coverImageUrl}" alt="${place.name}" style="width:100%;height:100%;object-fit:cover;" />
        </div>
        <div style="margin-top:4px;padding:2px 6px;border-radius:8px;background:rgba(255,255,255,0.94);color:#09090b;font-size:11px;font-weight:600;white-space:nowrap;box-shadow:0 2px 8px rgba(0,0,0,0.12);max-width:130px;overflow:hidden;text-overflow:ellipsis;">
          ${place.name}
        </div>
      </div>
    `,
    iconSize: [46, 68],
    iconAnchor: [23, 46],
  });
}

/**
 * Mapa interactivo basado en OpenStreetMap (tile URL configurable desde .env).
 */
export default function OpenStreetMapView({
  places,
  selectedPlace,
  onSelectPlace,
  routePolyline = [],
  center = [OSM_CONFIG.defaultLat, OSM_CONFIG.defaultLng],
  zoom = 13,
}: OpenStreetMapViewProps) {
  const polylinePositions: [number, number][] = routePolyline.map((p) => [p.lat, p.lng]);

  return (
    <MapContainer
      center={center}
      zoom={zoom}
      className="h-full w-full z-0"
      zoomControl={false}
    >
      <TileLayer url={OSM_CONFIG.tileUrl} attribution={OSM_CONFIG.attribution} />
      <MapUpdater center={center} zoom={zoom} />

      {polylinePositions.length > 1 && (
        <Polyline
          positions={polylinePositions}
          pathOptions={{ color: '#2563EB', weight: 5, opacity: 0.85 }}
        />
      )}

      {places.map((place) => (
        <Marker
          key={place.id}
          position={[place.latitude, place.longitude]}
          icon={createPhotoMarkerIcon(place, selectedPlace?.id === place.id)}
          eventHandlers={{
            click: () => onSelectPlace(place),
          }}
        />
      ))}
    </MapContainer>
  );
}
