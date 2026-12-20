'use client';
import { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import Link from 'next/link';
import { renderToStaticMarkup } from 'react-dom/server';
import { ChevronRight } from 'lucide-react';
import { Place } from '../types';
import { categoryOf } from '../lib/categories';
import StarRating from './StarRating';

// Fix Leaflet's default icon paths being broken by webpack
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

function makeIcon(category: string) {
  const { color, icon: Icon } = categoryOf(category);
  const svg = renderToStaticMarkup(<Icon size={18} color="#fff" strokeWidth={2} />);
  return L.divIcon({
    className: '',
    html: `<div style="
      width:40px;height:40px;border-radius:50% 50% 50% 6px;transform:rotate(-45deg);
      background:${color};border:2.5px solid #fff;
      display:flex;align-items:center;justify-content:center;
      box-shadow:-3px 4px 10px rgba(45,27,18,0.28);
    "><div style="transform:rotate(45deg)">${svg}</div></div>`,
    iconSize: [40, 40],
    iconAnchor: [20, 46],
    popupAnchor: [0, -44],
  });
}

function FitBounds({ places }: { places: Place[] }) {
  const map = useMap();
  useEffect(() => {
    if (!places.length) return;
    const bounds = L.latLngBounds(places.map((p) => [p.latitude, p.longitude]));
    map.fitBounds(bounds, { paddingTopLeft: [48, 170], paddingBottomRight: [48, 120], maxZoom: 15 });
  }, [places, map]);
  return null;
}

interface Props {
  places: Place[];
  className?: string;
}

export default function LeafletMap({ places, className = '' }: Props) {
  return (
    <MapContainer
      center={[45.5, -73.57]}
      zoom={12}
      className={`w-full h-full z-0 ${className}`}
      zoomControl={false}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <FitBounds places={places.filter((p) => p.latitude !== 0 || p.longitude !== 0)} />
      {places.map((place) =>
        place.latitude !== 0 || place.longitude !== 0 ? (
          <Marker
            key={place.id}
            position={[place.latitude, place.longitude]}
            icon={makeIcon(place.category)}
          >
            <Popup closeButton={false} autoPanPaddingTopLeft={[20, 150]} autoPanPaddingBottomRight={[20, 110]}>
              <Link href={`/place/${place.id}`} className="flex w-56 items-center gap-2 p-4 !text-brown-dark">
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-display text-base font-semibold">{place.name}</span>
                  <span className="mb-1.5 block truncate text-xs text-brown-light">{place.address}</span>
                  <StarRating value={place.rating} readonly size="sm" />
                </span>
                <ChevronRight size={18} className="flex-shrink-0 text-primary" aria-hidden />
              </Link>
            </Popup>
          </Marker>
        ) : null,
      )}
    </MapContainer>
  );
}
