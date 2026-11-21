import { useEffect, useRef, useState } from 'react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import { MapPin, Loader2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

interface Shift {
  id: string;
  title: string;
  location_address: string;
  location_lat: number | null;
  location_lng: number | null;
  hourly_rate: number;
  shift_date: string;
}

interface ShiftMapProps {
  shifts: Shift[];
  onShiftSelect?: (shiftId: string) => void;
  mapboxToken: string;
  userLocation?: { lat: number; lng: number } | null;
}

const ShiftMap = ({ shifts, onShiftSelect, mapboxToken, userLocation }: ShiftMapProps) => {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const markers = useRef<mapboxgl.Marker[]>([]);

  useEffect(() => {
    if (!mapContainer.current || !mapboxToken) return;

    mapboxgl.accessToken = mapboxToken;

    const center = userLocation 
      ? [userLocation.lng, userLocation.lat] as [number, number]
      : [-74.006, 40.7128] as [number, number]; // Default to NYC

    map.current = new mapboxgl.Map({
      container: mapContainer.current,
      style: 'mapbox://styles/mapbox/light-v11',
      center,
      zoom: 11,
    });

    map.current.addControl(new mapboxgl.NavigationControl(), 'top-right');

    // Add user location marker
    if (userLocation) {
      new mapboxgl.Marker({ color: '#3b82f6' })
        .setLngLat([userLocation.lng, userLocation.lat])
        .setPopup(new mapboxgl.Popup().setHTML('<p class="font-semibold">Your Location</p>'))
        .addTo(map.current);
    }

    return () => {
      map.current?.remove();
    };
  }, [mapboxToken, userLocation]);

  // Update markers when shifts change
  useEffect(() => {
    if (!map.current) return;

    // Clear existing markers
    markers.current.forEach(marker => marker.remove());
    markers.current = [];

    // Add shift markers
    shifts.forEach(shift => {
      if (shift.location_lat && shift.location_lng) {
        const popup = new mapboxgl.Popup({ offset: 25 }).setHTML(`
          <div class="p-2">
            <h3 class="font-semibold text-sm">${shift.title}</h3>
            <p class="text-xs text-gray-600">${shift.location_address}</p>
            <p class="text-sm font-bold text-green-600 mt-1">$${shift.hourly_rate}/hr</p>
          </div>
        `);

        const marker = new mapboxgl.Marker({ color: '#10b981' })
          .setLngLat([shift.location_lng, shift.location_lat])
          .setPopup(popup)
          .addTo(map.current!);

        marker.getElement().addEventListener('click', () => {
          onShiftSelect?.(shift.id);
        });

        markers.current.push(marker);
      }
    });

    // Fit bounds to show all markers
    if (shifts.length > 0) {
      const validShifts = shifts.filter(s => s.location_lat && s.location_lng);
      if (validShifts.length > 0) {
        const bounds = new mapboxgl.LngLatBounds();
        validShifts.forEach(shift => {
          bounds.extend([shift.location_lng!, shift.location_lat!]);
        });
        if (userLocation) {
          bounds.extend([userLocation.lng, userLocation.lat]);
        }
        map.current.fitBounds(bounds, { padding: 50, maxZoom: 13 });
      }
    }
  }, [shifts, onShiftSelect]);

  return (
    <div className="relative w-full h-full min-h-[400px] rounded-lg overflow-hidden">
      <div ref={mapContainer} className="absolute inset-0" />
    </div>
  );
};

interface MapTokenInputProps {
  onTokenSubmit: (token: string) => void;
}

export const MapTokenInput = ({ onTokenSubmit }: MapTokenInputProps) => {
  const [token, setToken] = useState('');

  return (
    <div className="flex flex-col items-center justify-center h-full min-h-[400px] bg-secondary/50 rounded-lg p-6">
      <MapPin className="w-12 h-12 text-muted-foreground mb-4" />
      <h3 className="font-display text-lg font-semibold text-foreground mb-2">
        Enable Map View
      </h3>
      <p className="text-muted-foreground text-sm text-center mb-4 max-w-md">
        To view shifts on a map, enter your Mapbox public token. You can get one for free at{' '}
        <a href="https://mapbox.com" target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">
          mapbox.com
        </a>
      </p>
      <div className="flex gap-2 w-full max-w-md">
        <Input
          value={token}
          onChange={(e) => setToken(e.target.value)}
          placeholder="Enter your Mapbox public token..."
          className="flex-1"
        />
        <Button onClick={() => onTokenSubmit(token)} disabled={!token}>
          Enable
        </Button>
      </div>
    </div>
  );
};

export default ShiftMap;
