'use client';

import { useState } from 'react';
import { APIProvider, Map, AdvancedMarker, InfoWindow, Pin } from '@vis.gl/react-google-maps';
import Link from 'next/link';
import type { Gym } from '@/lib/types';

export default function GymsMap({ gyms }: { gyms: Gym[] }) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

  if (!apiKey) {
    return (
      <div className="card gym-map-card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--ink-faint)', fontSize: 13 }}>
        Set NEXT_PUBLIC_GOOGLE_MAPS_API_KEY to show the map.
      </div>
    );
  }

  const active = gyms.find((g) => g.id === activeId) || null;

  return (
    <div className="card gym-map-card">
      <APIProvider apiKey={apiKey}>
        <Map
          mapId="DEMO_MAP_ID"
          defaultCenter={{ lat: 4.19, lng: 73.52 }}
          defaultZoom={12}
          gestureHandling="greedy"
          disableDefaultUI={false}
          mapTypeControl={false}
          streetViewControl={false}
          style={{ width: '100%', height: '100%' }}
        >
          {gyms.map((g) => (
            <AdvancedMarker
              key={g.id}
              position={{ lat: g.lat, lng: g.lng }}
              onClick={() => setActiveId(g.id)}
              title={g.name}
            >
              <Pin background="#A8FF3E" borderColor="#0A0C0A" glyphColor="#0A0C0A" />
            </AdvancedMarker>
          ))}

          {active && (
            <InfoWindow
              position={{ lat: active.lat, lng: active.lng }}
              onCloseClick={() => setActiveId(null)}
            >
              <div style={{ fontFamily: 'sans-serif', minWidth: 160 }}>
                <div style={{ fontWeight: 700, marginBottom: 4 }}>{active.name}</div>
                <div style={{ fontSize: 12, color: '#555', marginBottom: 8 }}>{active.location}</div>
                <Link
                  href={`/trainers?gym=${active.id}`}
                  style={{
                    display: 'inline-block',
                    fontSize: 12,
                    fontWeight: 600,
                    background: '#A8FF3E',
                    color: '#0A0C0A',
                    borderRadius: 999,
                    padding: '6px 14px',
                    textDecoration: 'none'
                  }}
                >
                  See trainers
                </Link>
              </div>
            </InfoWindow>
          )}
        </Map>
      </APIProvider>
    </div>
  );
}
