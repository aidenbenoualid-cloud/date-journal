'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Map, MapRef, Marker, Popup, useMap } from '@vis.gl/react-maplibre';
import 'maplibre-gl/dist/maplibre-gl.css';
import type { StyleSpecification } from 'maplibre-gl';
import Link from 'next/link';
import { ChevronRight, Navigation } from 'lucide-react';
import { categoryOf } from '../lib/categories';
import { loadMapStyle } from '../lib/mapStyle';
import { LatLon, getLocation } from '../lib/search';
import { Restaurant } from '../lib/visits';
import { Place } from '../types';
import StarRating from './StarRating';
import { Spinner } from './ui';

// Lives inside the map so it can frame the pins right away, before any tiles load
function FitPins({ places }: { places: Place[] }) {
  const { current: map } = useMap();
  const hasFitted = useRef(false);
  const points = places.map((p) => `${p.latitude},${p.longitude}`).join('|');

  useEffect(() => {
    if (!map || !places.length) return;
    const lats = places.map((p) => p.latitude);
    const lons = places.map((p) => p.longitude);
    map.fitBounds(
      [[Math.min(...lons), Math.min(...lats)], [Math.max(...lons), Math.max(...lats)]],
      { padding: { top: 170, bottom: 190, left: 48, right: 48 }, maxZoom: 15, duration: hasFitted.current ? 700 : 0 },
    );
    hasFitted.current = true;
  }, [map, points]);

  return null;
}

function LocationDot({ at }: { at: LatLon }) {
  return (
    <Marker longitude={at.lon} latitude={at.lat} anchor="center" style={{ zIndex: 0, pointerEvents: 'none' }}>
      <span role="img" aria-label="Your location" className="relative flex h-5 w-5 items-center justify-center">
        <span className="absolute h-full w-full animate-ping rounded-full bg-[#2F7BF6]/40 [animation-duration:2.5s]" />
        <span className="relative h-5 w-5 rounded-full border-[3px] border-white bg-[#2F7BF6] shadow-[0_1px_6px_rgba(45,27,18,0.4)]" />
      </span>
    </Marker>
  );
}

export default function PlacesMap({ restaurants }: { restaurants: Restaurant[] }) {
  const mapRef = useRef<MapRef>(null);
  const [style, setStyle] = useState<StyleSpecification | string | null>(null);
  const [openKey, setOpenKey] = useState<string | null>(null);

  const [here, setHere] = useState<LatLon | null>(null);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState('');

  useEffect(() => { loadMapStyle().then(setStyle); }, []);

  useEffect(() => {
    if (!navigator.geolocation) return;
    const id = navigator.geolocation.watchPosition(
      ({ coords }) => setHere({ lat: coords.latitude, lon: coords.longitude }),
      (err) => { if (err.code === err.PERMISSION_DENIED) setHere(null); },
      { enableHighAccuracy: true, maximumAge: 10_000 },
    );
    return () => navigator.geolocation.clearWatch(id);
  }, []);

  useEffect(() => {
    if (!locationError) return;
    const timer = setTimeout(() => setLocationError(''), 4000);
    return () => clearTimeout(timer);
  }, [locationError]);

  // The map library opens the credit by default; close it as soon as it appears, then leave it to taps
  const creditCollapsed = useRef(false);
  function collapseCredit() {
    if (creditCollapsed.current) return;
    const credit = mapRef.current?.getContainer().querySelector('.maplibregl-ctrl-attrib.maplibregl-compact-show');
    if (!credit) return;
    credit.classList.remove('maplibregl-compact-show');
    credit.removeAttribute('open');
    creditCollapsed.current = true;
  }

  async function goToMe() {
    setLocationError('');
    setOpenKey(null);
    let at = here;
    if (!at) {
      setLocating(true);
      try {
        at = await getLocation({ enableHighAccuracy: true, timeout: 10_000 });
        setHere(at);
      } catch (err: any) {
        setLocationError(err?.code === 1 ? 'Location access is off for this site.' : 'Couldn’t find your location. Try again.');
        return;
      } finally {
        setLocating(false);
      }
    }
    mapRef.current?.flyTo({ center: [at.lon, at.lat], zoom: 16, duration: 700 });
  }

  const pins = useMemo(() => restaurants.flatMap((r) => {
    const place = r.visits.find((v) => v.latitude !== 0 || v.longitude !== 0);
    return place ? [{ ...r, place }] : [];
  }), [restaurants]);

  const open = pins.find((p) => p.key === openKey);

  if (!style) return <div className="h-full w-full bg-cream" />;

  return (
    <div className="relative h-full w-full">
      <Map
        ref={mapRef}
        mapStyle={style}
        initialViewState={{ longitude: -73.57, latitude: 45.5, zoom: 11 }}
        style={{ width: '100%', height: '100%' }}
        attributionControl={{ compact: true }}
        dragRotate={false}
        pitchWithRotate={false}
        touchPitch={false}
        onLoad={(e) => { e.target.touchZoomRotate.disableRotation(); collapseCredit(); }}
        onStyleData={collapseCredit}
        onSourceData={collapseCredit}
        onClick={() => setOpenKey(null)}
      >
        {here && <LocationDot at={here} />}
        <FitPins places={pins.map((p) => p.place)} />
        {pins.map(({ key, place }) => {
          const { color, icon: Icon } = categoryOf(place.category);
          return (
            <Marker
              key={key}
              longitude={place.longitude}
              latitude={place.latitude}
              anchor="bottom"
              style={{ zIndex: key === openKey ? 2 : 1 }}
              onClick={(e) => {
                e.originalEvent.stopPropagation();
                setOpenKey(key);
                mapRef.current?.easeTo({ center: [place.longitude, place.latitude], offset: [0, 40], duration: 450 });
              }}
            >
              <button
                type="button"
                aria-label={place.name}
                className={`relative block h-12 w-10 origin-bottom transition-transform ${key === openKey ? 'scale-125' : 'hover:scale-110'}`}
              >
                <span
                  className="absolute left-0 top-0 flex h-10 w-10 -rotate-45 items-center justify-center border-[2.5px] border-white"
                  style={{ backgroundColor: color, borderRadius: '50% 50% 50% 6px', boxShadow: '-3px 4px 10px rgba(45,27,18,0.28)' }}
                >
                  <Icon size={18} color="#fff" className="rotate-45" aria-hidden />
                </span>
              </button>
            </Marker>
          );
        })}

        {open && (
          <Popup
            key={open.key}
            longitude={open.place.longitude}
            latitude={open.place.latitude}
            anchor="bottom"
            offset={64}
            closeButton={false}
            closeOnClick={false}
            maxWidth="none"
            style={{ zIndex: 3 }}
          >
            <Link href={`/place/${open.latest.id}`} className="flex w-60 items-center gap-2 p-4 text-brown-dark">
              <span className="min-w-0 flex-1">
                <span className="block truncate font-display text-base font-semibold">{open.latest.name}</span>
                <span className="mb-1.5 block truncate text-xs text-brown-light">{open.place.address}</span>
                <span className="flex items-center gap-2 text-xs text-brown-mid">
                  <StarRating value={Math.round(open.rating)} readonly size="sm" />
                  {open.visits.length > 1 && `${open.visits.length} visits`}
                </span>
              </span>
              <ChevronRight size={18} className="flex-shrink-0 text-primary" aria-hidden />
            </Link>
          </Popup>
        )}
      </Map>

      <button
        type="button"
        onClick={goToMe}
        disabled={locating}
        aria-label="Go to my location"
        title="Go to my location"
        className="map-locate absolute right-2.5 z-[5] flex h-12 w-12 items-center justify-center rounded-full border border-line bg-white text-primary shadow-float transition active:scale-90"
      >
        {locating ? <Spinner size={20} /> : <Navigation size={20} className="-translate-x-px translate-y-px fill-primary" aria-hidden />}
      </button>
      {locationError && (
        <p role="alert" className="map-locate absolute right-[4.25rem] z-[5] flex h-12 items-center rounded-full bg-white px-4 text-sm font-medium text-brown-dark shadow-float">
          {locationError}
        </p>
      )}
    </div>
  );
}
