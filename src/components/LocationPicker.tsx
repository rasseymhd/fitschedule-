'use client';

import { APIProvider, Map, AdvancedMarker, Pin } from '@vis.gl/react-google-maps';

interface Props {
  lat: number;
  lng: number;
  onChange: (lat: number, lng: number) => void;
}

export default function LocationPicker({ lat, lng, onChange }: Props) {
  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

  if (!apiKey) {
    return (
      <div className="form-row full">
        <label>Latitude</label>
        <input
          type="number"
          step="0.0001"
          value={lat}
          onChange={(e) => onChange(parseFloat(e.target.value) || 0, lng)}
        />
        <label style={{ marginTop: 10 }}>Longitude</label>
        <input
          type="number"
          step="0.0001"
          value={lng}
          onChange={(e) => onChange(lat, parseFloat(e.target.value) || 0)}
        />
        <div style={{ fontSize: 12, color: 'var(--ink-faint)', marginTop: 6 }}>
          Set NEXT_PUBLIC_GOOGLE_MAPS_API_KEY to use the interactive map picker instead.
        </div>
      </div>
    );
  }

  return (
    <div className="form-row full">
      <label>Click the map or drag the pin to set the exact location</label>
      <div className="gym-picker-map">
        <APIProvider apiKey={apiKey}>
          <Map
            mapId="DEMO_MAP_ID"
            center={{ lat, lng }}
            defaultZoom={13}
            gestureHandling="greedy"
            mapTypeControl={false}
            streetViewControl={false}
            onClick={(e) => {
              if (e.detail.latLng) onChange(e.detail.latLng.lat, e.detail.latLng.lng);
            }}
            style={{ width: '100%', height: '100%' }}
          >
            <AdvancedMarker
              position={{ lat, lng }}
              draggable
              onDragEnd={(e) => {
                const pos = e.latLng;
                if (pos) onChange(pos.lat(), pos.lng());
              }}
            >
              <Pin background="#A8FF3E" borderColor="#0A0C0A" glyphColor="#0A0C0A" />
            </AdvancedMarker>
          </Map>
        </APIProvider>
      </div>
      <div className="latlng-readout" style={{ fontSize: 12, color: 'var(--ink-faint)', marginTop: 8 }}>
        Lat <span style={{ color: 'var(--neon)' }}>{lat.toFixed(5)}</span> · Lng{' '}
        <span style={{ color: 'var(--neon)' }}>{lng.toFixed(5)}</span>
      </div>
    </div>
  );
}
