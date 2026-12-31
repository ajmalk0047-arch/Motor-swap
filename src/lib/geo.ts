export interface GeoCoords {
  lat: number;
  lng: number;
}

export const CITY_COORDINATES: Record<string, GeoCoords> = {
  Bengaluru: { lat: 12.9716, lng: 77.5946 },
  Mumbai: { lat: 19.076, lng: 72.8777 },
  Kochi: { lat: 9.9312, lng: 76.2673 },
  Chennai: { lat: 13.0827, lng: 80.2707 },
  Hyderabad: { lat: 17.385, lng: 78.4867 },
  Pune: { lat: 18.5204, lng: 73.8567 },
  'New Delhi': { lat: 28.6139, lng: 77.209 },
  Coimbatore: { lat: 11.0168, lng: 76.9558 },
  Kolkata: { lat: 22.5726, lng: 88.3639 },
  Ahmedabad: { lat: 23.0225, lng: 72.5714 },
  Jaipur: { lat: 26.9124, lng: 75.7873 },
  Chandigarh: { lat: 30.7333, lng: 76.7794 },
  Mysuru: { lat: 12.2958, lng: 76.6394 },
  Thiruvananthapuram: { lat: 8.5241, lng: 76.9366 },
};

const EARTH_RADIUS_KM = 6371;

export function haversineDistanceKm(a: GeoCoords, b: GeoCoords): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);

  const h =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) * Math.sin(dLng / 2);

  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function getCityCoords(city: string): GeoCoords | null {
  return CITY_COORDINATES[city] ?? null;
}

export function findNearestCity(coords: GeoCoords): { city: string; distanceKm: number } {
  let nearestCity = 'Bengaluru';
  let minDistance = Number.POSITIVE_INFINITY;

  for (const [city, cityCoords] of Object.entries(CITY_COORDINATES)) {
    const distance = haversineDistanceKm(coords, cityCoords);
    if (distance < minDistance) {
      minDistance = distance;
      nearestCity = city;
    }
  }

  return { city: nearestCity, distanceKm: minDistance };
}

export function formatDistanceKm(km: number): string {
  if (km < 1) return '< 1 km away';
  if (km < 10) return `${km.toFixed(1)} km away`;
  return `${Math.round(km).toLocaleString('en-IN')} km away`;
}
