'use client';

import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import { OSM_CONFIG } from '@/lib/api';

interface MapLocationPickerProps {
  latitude: number;
  longitude: number;
  onChange: (lat: number, lng: number) => void;
}

const pinIcon = L.divIcon({
  className: 'picker-pin',
  html: `
    <div style="width:28px;height:28px;border-radius:9999px;background:#2563EB;border:3px solid #ffffff;box-shadow:0 4px 12px rgba(37,99,235,0.45);transform:translate(-50%,-50%);"></div>
  `,
  iconSize: [28, 28],
  iconAnchor: [14, 14],
});

function ClickHandler({ onChange }: { onChange: (lat: number, lng: number) => void }) {
  useMapEvents({
    click(e) {
      onChange(
        Number(e.latlng.lat.toFixed(6)),
        Number(e.latlng.lng.toFixed(6))
      );
    },
  });
  return null;
}

/**
 * Selector interactivo de ubicación en mapa OpenStreetMap para registrar negocios.
 */
export default function MapLocationPicker({
  latitude,
  longitude,
  onChange,
}: MapLocationPickerProps) {
  return (
    <div className="overflow-hidden rounded-2xl border border-zinc-200">
      <div className="h-56 w-full">
        <MapContainer
          center={[latitude, longitude]}
          zoom={13}
          className="h-full w-full z-0"
        >
          <TileLayer url={OSM_CONFIG.tileUrl} attribution={OSM_CONFIG.attribution} />
          <ClickHandler onChange={onChange} />
          <Marker position={[latitude, longitude]} icon={pinIcon} />
        </MapContainer>
      </div>
      <div className="flex items-center justify-between bg-slate-50 px-3.5 py-2 text-xs text-zinc-600">
        <span>Haz clic en el mapa para ubicar el negocio</span>
        <span className="font-mono font-medium text-zinc-900">
          {latitude.toFixed(4)}, {longitude.toFixed(4)}
        </span>
      </div>
    </div>
  );
}
