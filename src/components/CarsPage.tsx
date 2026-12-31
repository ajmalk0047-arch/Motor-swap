import { useMemo, useState } from 'react';
import { ArrowLeft, Loader2, LocateFixed, MapPin, Search, SlidersHorizontal, X } from 'lucide-react';
import { BodyType, CarListing, FuelType, TransmissionType } from '../types';
import { INDIAN_CITIES, formatINR, formatNumberIN } from '../lib/format';
import {
  GeoCoords,
  findNearestCity,
  formatDistanceKm,
  getCityCoords,
  haversineDistanceKm,
} from '../lib/geo';
import { CarImage } from './CarImage';

interface CarsPageProps {
  listings: CarListing[];
  onSelectCar: (car: CarListing) => void;
  onOpenSellModal: () => void;
  onOpenDashboard: () => void;
  onBackHome: () => void;
}

type SortOption = 'newest' | 'nearest' | 'price_asc' | 'price_desc' | 'mileage_asc';
type RadiusOption = 'exact' | 'any' | '50' | '150' | '350' | '600' | '1000';

const BODY_FILTERS: ('All' | BodyType)[] = ['All', 'SUV', 'Sedan', 'Hatchback', 'MPV'];
const FUEL_FILTERS: ('All' | FuelType)[] = ['All', 'Petrol', 'Hybrid', 'Diesel', 'Electric', 'CNG'];

const TRANSMISSION_FILTERS: ('All' | TransmissionType)[] = ['All', 'Automatic', 'Manual'];
const OWNERSHIP_FILTERS: ('All' | '1st Owner' | '2nd Owner' | '3rd Owner')[] = [
  'All',
  '1st Owner',
  '2nd Owner',
  '3rd Owner',
];
const MAX_PRICE_OPTIONS: { label: string; value: string }[] = [
  { label: 'Any Price', value: 'All' },
  { label: 'Under ₹10L', value: '1000000' },
  { label: 'Under ₹20L', value: '2000000' },
  { label: 'Under ₹30L', value: '3000000' },
  { label: 'Under ₹50L', value: '5000000' },
];
const MIN_YEAR_OPTIONS: { label: string; value: string }[] = [
  { label: 'Any Year', value: 'All' },
  { label: '2023 & newer', value: '2023' },
  { label: '2022 & newer', value: '2022' },
  { label: '2021 & newer', value: '2021' },
  { label: '2020 & newer', value: '2020' },
  { label: '2018 & newer', value: '2018' },
];

export function CarsPage({
  listings,
  onSelectCar,
  onOpenSellModal,
  onOpenDashboard,
  onBackHome,
}: CarsPageProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBody, setSelectedBody] = useState<'All' | BodyType>('All');
  const [selectedMake, setSelectedMake] = useState('All');
  const [selectedModel, setSelectedModel] = useState('All');
  const [selectedFuel, setSelectedFuel] = useState<'All' | FuelType>('All');
  const [selectedTransmission, setSelectedTransmission] = useState<'All' | TransmissionType>('All');
  const [selectedMaxPrice, setSelectedMaxPrice] = useState('All');
  const [selectedMinYear, setSelectedMinYear] = useState('All');
  const [selectedOwnership, setSelectedOwnership] = useState<'All' | '1st Owner' | '2nd Owner' | '3rd Owner'>('All');
  const [selectedCity, setSelectedCity] = useState('All');
  const [radiusKm, setRadiusKm] = useState<RadiusOption>('exact');
  const [userLocation, setUserLocation] = useState<{ coords: GeoCoords; label: string } | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [locationError, setLocationError] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('newest');

  const activeListings = useMemo(
    () => listings.filter((car) => car.status === 'active' && car.feePaid),
    [listings]
  );

  const availableMakes = useMemo(
    () => Array.from(new Set(activeListings.map((car) => car.make))).sort((a, b) => a.localeCompare(b)),
    [activeListings]
  );

  const availableModels = useMemo(() => {
    const source =
      selectedMake === 'All'
        ? activeListings
        : activeListings.filter((car) => car.make === selectedMake);
    return Array.from(new Set(source.map((car) => car.model))).sort((a, b) => a.localeCompare(b));
  }, [activeListings, selectedMake]);

  const cityCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const car of activeListings) {
      counts[car.city] = (counts[car.city] || 0) + 1;
    }
    return counts;
  }, [activeListings]);

  const availableCities = useMemo(() => {
    const set = new Set([...activeListings.map((car) => car.city), ...INDIAN_CITIES]);
    return Array.from(set).sort((a, b) => {
      const diff = (cityCounts[b] || 0) - (cityCounts[a] || 0);
      return diff !== 0 ? diff : a.localeCompare(b);
    });
  }, [activeListings, cityCounts]);

  const referenceLocation = useMemo(() => {
    if (userLocation) return userLocation;
    if (selectedCity !== 'All') {
      const coords = getCityCoords(selectedCity);
      if (coords) return { coords, label: selectedCity };
    }
    return null;
  }, [userLocation, selectedCity]);

  const distanceByCarId = useMemo(() => {
    const map: Record<string, number> = {};
    if (!referenceLocation) return map;
    for (const car of activeListings) {
      const carCoords = getCityCoords(car.city);
      if (carCoords) {
        map[car.id] = haversineDistanceKm(referenceLocation.coords, carCoords);
      }
    }
    return map;
  }, [activeListings, referenceLocation]);

  const handleUseMyLocation = () => {
    if (!('geolocation' in navigator)) {
      setLocationError('Location detection is not supported in this browser. Choose a city manually.');
      return;
    }

    setLocationError('');
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const coords: GeoCoords = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        };
        const nearest = findNearestCity(coords);
        setUserLocation({ coords, label: nearest.city });
        setSelectedCity('All');
        setRadiusKm('any');
        setSortBy('nearest');
        setIsLocating(false);
      },
      (err) => {
        setIsLocating(false);
        if (err.code === err.PERMISSION_DENIED) {
          setLocationError('Location access was blocked. Pick a city from the dropdown instead.');
        } else {
          setLocationError('Could not detect your location right now. Pick a city manually.');
        }
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 }
    );
  };

  const handleSelectCity = (city: string) => {
    setLocationError('');
    setSelectedCity(city);
    setUserLocation(null);
    if (city === 'All') {
      setRadiusKm('any');
      if (sortBy === 'nearest') setSortBy('newest');
    } else {
      setRadiusKm('exact');
    }
  };

  const handleClearLocation = () => {
    setUserLocation(null);
    setSelectedCity('All');
    setRadiusKm('any');
    setLocationError('');
    if (sortBy === 'nearest') setSortBy('newest');
  };

  const filteredCars = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const numericRadius =
      radiusKm !== 'exact' && radiusKm !== 'any' ? Number(radiusKm) : null;

    const list = activeListings.filter((car) => {
      if (selectedBody !== 'All' && car.bodyType !== selectedBody) return false;
      if (selectedMake !== 'All' && car.make !== selectedMake) return false;
      if (selectedModel !== 'All' && car.model !== selectedModel) return false;
      if (selectedFuel !== 'All' && car.fuel !== selectedFuel) return false;
      if (selectedTransmission !== 'All' && car.transmission !== selectedTransmission) return false;
      if (selectedMaxPrice !== 'All' && car.price > Number(selectedMaxPrice)) return false;
      if (selectedMinYear !== 'All' && car.year < Number(selectedMinYear)) return false;
      if (selectedOwnership !== 'All' && car.ownership !== selectedOwnership) return false;

      if (userLocation) {
        if (numericRadius !== null) {
          const dist = distanceByCarId[car.id];
          if (dist === undefined || dist > numericRadius) return false;
        }
      } else if (selectedCity !== 'All') {
        if (radiusKm === 'exact') {
          if (car.city !== selectedCity) return false;
        } else if (numericRadius !== null) {
          const dist = distanceByCarId[car.id];
          if (dist === undefined || dist > numericRadius) return false;
        }
      }

      if (query) {
        const hay = `${car.title} ${car.make} ${car.model} ${car.city} ${car.fuel} ${car.bodyType} ${car.transmission} ${car.ownership}`.toLowerCase();
        return hay.includes(query);
      }
      return true;
    });

    return [...list].sort((a, b) => {
      switch (sortBy) {
        case 'nearest': {
          const da = distanceByCarId[a.id] ?? Number.POSITIVE_INFINITY;
          const db = distanceByCarId[b.id] ?? Number.POSITIVE_INFINITY;
          return da - db;
        }
        case 'price_asc':
          return a.price - b.price;
        case 'price_desc':
          return b.price - a.price;
        case 'mileage_asc':
          return a.mileageKm - b.mileageKm;
        case 'newest':
        default:
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
    });
  }, [
    activeListings,
    searchQuery,
    selectedBody,
    selectedMake,
    selectedModel,
    selectedFuel,
    selectedTransmission,
    selectedMaxPrice,
    selectedMinYear,
    selectedOwnership,
    selectedCity,
    radiusKm,
    userLocation,
    distanceByCarId,
    sortBy,
  ]);

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedBody('All');
    setSelectedMake('All');
    setSelectedModel('All');
    setSelectedFuel('All');
    setSelectedTransmission('All');
    setSelectedMaxPrice('All');
    setSelectedMinYear('All');
    setSelectedOwnership('All');
    setSelectedCity('All');
    setUserLocation(null);
    setRadiusKm('exact');
    setLocationError('');
    setSortBy('newest');
  };

  const hasActiveLocation = Boolean(userLocation) || selectedCity !== 'All';
  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    selectedBody !== 'All' ||
    selectedMake !== 'All' ||
    selectedModel !== 'All' ||
    selectedFuel !== 'All' ||
    selectedTransmission !== 'All' ||
    selectedMaxPrice !== 'All' ||
    selectedMinYear !== 'All' ||
    selectedOwnership !== 'All' ||
    hasActiveLocation;

  return (
    <div className="max-w-[1200px] mx-auto px-6 lg:px-8 py-6 lg:py-8">
      {/* Compact Top Bar: Back + Count on Left, Location Filter on Right */}
      <div className="pb-5 border-b border-[#E3E2DD] dark:border-[#2A2F37] space-y-2.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#52565E] dark:text-[#B1B6C0] hover:text-[#141517] dark:hover:text-[#F2F3F5] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Home
            </button>
            <span className="text-xs text-[#6C7078] dark:text-[#8E94A0] tabular-nums whitespace-nowrap">
              {filteredCars.length} of {activeListings.length} cars
            </span>
          </div>

          <div className="flex flex-wrap items-center sm:justify-end gap-2">
            <div className="relative inline-flex items-center">
              <MapPin className="w-3.5 h-3.5 text-[#0F5132] dark:text-[#57C28D] absolute left-2.5 pointer-events-none" />
              <select
                value={userLocation ? '__gps__' : selectedCity}
                onChange={(e) => {
                  if (e.target.value !== '__gps__') {
                    handleSelectCity(e.target.value);
                  }
                }}
                aria-label="Filter by city location"
                className="pl-8 pr-3 py-1.5 text-xs sm:text-sm bg-[#FFFFFF] dark:bg-[#171A1F] border border-[#E3E2DD] dark:border-[#2A2F37] rounded-lg text-[#141517] dark:text-[#F2F3F5] cursor-pointer min-w-[150px]"
              >
                {userLocation && (
                  <option value="__gps__">Near {userLocation.label} (GPS)</option>
                )}
                <option value="All">All Locations ({activeListings.length})</option>
                {availableCities.map((city) => (
                  <option key={city} value={city}>
                    {city} ({cityCounts[city] || 0})
                  </option>
                ))}
              </select>
            </div>

            {hasActiveLocation && (
              <select
                value={radiusKm}
                onChange={(e) => setRadiusKm(e.target.value as RadiusOption)}
                aria-label="Filter by distance radius"
                className="px-2.5 py-1.5 text-xs sm:text-sm bg-[#FFFFFF] dark:bg-[#171A1F] border border-[#E3E2DD] dark:border-[#2A2F37] rounded-lg text-[#141517] dark:text-[#F2F3F5] cursor-pointer"
              >
                {!userLocation && <option value="exact">Exact city</option>}
                <option value="any">Any distance</option>
                <option value="50">Within 50 km</option>
                <option value="150">Within 150 km</option>
                <option value="350">Within 350 km</option>
                <option value="600">Within 600 km</option>
                <option value="1000">Within 1,000 km</option>
              </select>
            )}

            <button
              type="button"
              onClick={handleUseMyLocation}
              disabled={isLocating}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs sm:text-sm font-medium text-[#0F5132] dark:text-[#57C28D] bg-[#E8F1EC] dark:bg-[#143024] border border-[#0F5132]/25 dark:border-[#57C28D]/25 rounded-lg hover:bg-[#D8EAE0] dark:hover:bg-[#1B3E2E] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isLocating ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Locating...
                </>
              ) : (
                <>
                  <LocateFixed className="w-3.5 h-3.5" />
                  Near Me
                </>
              )}
            </button>

            {hasActiveLocation && (
              <button
                type="button"
                onClick={handleClearLocation}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#52565E] dark:text-[#B1B6C0] border border-[#E3E2DD] dark:border-[#2A2F37] rounded-lg hover:text-[#141517] dark:hover:text-[#F2F3F5] hover:bg-[#EFEEEA] dark:hover:bg-[#262B33] transition-colors cursor-pointer"
                aria-label="Clear location filter"
              >
                <X className="w-3.5 h-3.5" />
                Clear
              </button>
            )}
          </div>
        </div>

        {locationError && (
          <p className="text-xs font-medium text-[#B42318] dark:text-[#F97066] sm:text-right">
            {locationError}
          </p>
        )}
        {!locationError && userLocation && (
          <p className="text-xs text-[#52565E] dark:text-[#B1B6C0] sm:text-right">
            Nearest city: <strong className="text-[#141517] dark:text-[#F2F3F5]">{userLocation.label}</strong>
          </p>
        )}
      </div>

      {/* Filter Toolbar */}
      <div className="py-5 mb-7 border-b border-[#E3E2DD] dark:border-[#2A2F37] space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <div
              className="inline-flex items-center p-1 bg-[#EFEEEA] dark:bg-[#22262D] rounded-lg"
              role="group"
              aria-label="Filter by body type"
            >
              {BODY_FILTERS.map((body) => (
                <button
                  key={body}
                  type="button"
                  onClick={() => setSelectedBody(body)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    selectedBody === body
                      ? 'bg-[#FFFFFF] dark:bg-[#171A1F] text-[#141517] dark:text-[#F2F3F5] shadow-xs'
                      : 'text-[#52565E] dark:text-[#B1B6C0] hover:text-[#141517] dark:hover:text-[#F2F3F5]'
                  }`}
                >
                  {body}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <label className="relative flex items-center flex-1 sm:flex-initial min-w-[200px]">
              <Search className="w-4 h-4 text-[#6C7078] dark:text-[#8E94A0] absolute left-3 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search make, model, or city"
                className="w-full pl-9 pr-3 py-2 text-sm bg-[#FFFFFF] dark:bg-[#171A1F] border border-[#E3E2DD] dark:border-[#2A2F37] rounded-lg text-[#141517] dark:text-[#F2F3F5] placeholder:text-[#6C7078] dark:placeholder:text-[#787F8C] focus:border-[#0F5132] dark:focus:border-[#57C28D]"
              />
            </label>

            <div className="flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-[#6C7078] dark:text-[#8E94A0] hidden sm:block" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                aria-label="Sort cars"
                className="px-3 py-2 text-sm bg-[#FFFFFF] dark:bg-[#171A1F] border border-[#E3E2DD] dark:border-[#2A2F37] rounded-lg text-[#141517] dark:text-[#F2F3F5] cursor-pointer"
              >
                <option value="newest">Newest</option>
                {referenceLocation && <option value="nearest">Nearest First</option>}
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="mileage_asc">Lowest Mileage</option>
              </select>
            </div>
          </div>
        </div>

        {/* Detailed Filter Controls */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
          <select
            value={selectedMake}
            onChange={(e) => {
              setSelectedMake(e.target.value);
              setSelectedModel('All');
            }}
            aria-label="Filter by car make"
            className="w-full px-3 py-2 text-xs sm:text-sm bg-[#FFFFFF] dark:bg-[#171A1F] border border-[#E3E2DD] dark:border-[#2A2F37] rounded-lg text-[#141517] dark:text-[#F2F3F5] cursor-pointer"
          >
            <option value="All">All Makes</option>
            {availableMakes.map((make) => (
              <option key={make} value={make}>
                {make}
              </option>
            ))}
          </select>

          <select
            value={selectedModel}
            onChange={(e) => setSelectedModel(e.target.value)}
            aria-label="Filter by car model"
            className="w-full px-3 py-2 text-xs sm:text-sm bg-[#FFFFFF] dark:bg-[#171A1F] border border-[#E3E2DD] dark:border-[#2A2F37] rounded-lg text-[#141517] dark:text-[#F2F3F5] cursor-pointer"
          >
            <option value="All">All Models</option>
            {availableModels.map((model) => (
              <option key={model} value={model}>
                {model}
              </option>
            ))}
          </select>

          <select
            value={selectedFuel}
            onChange={(e) => setSelectedFuel(e.target.value as 'All' | FuelType)}
            aria-label="Filter by fuel type"
            className="w-full px-3 py-2 text-xs sm:text-sm bg-[#FFFFFF] dark:bg-[#171A1F] border border-[#E3E2DD] dark:border-[#2A2F37] rounded-lg text-[#141517] dark:text-[#F2F3F5] cursor-pointer"
          >
            {FUEL_FILTERS.map((fuel) => (
              <option key={fuel} value={fuel}>
                {fuel === 'All' ? 'All Fuels' : fuel}
              </option>
            ))}
          </select>

          <select
            value={selectedTransmission}
            onChange={(e) => setSelectedTransmission(e.target.value as 'All' | TransmissionType)}
            aria-label="Filter by transmission"
            className="w-full px-3 py-2 text-xs sm:text-sm bg-[#FFFFFF] dark:bg-[#171A1F] border border-[#E3E2DD] dark:border-[#2A2F37] rounded-lg text-[#141517] dark:text-[#F2F3F5] cursor-pointer"
          >
            {TRANSMISSION_FILTERS.map((transmission) => (
              <option key={transmission} value={transmission}>
                {transmission === 'All' ? 'Transmission' : transmission}
              </option>
            ))}
          </select>

          <select
            value={selectedMaxPrice}
            onChange={(e) => setSelectedMaxPrice(e.target.value)}
            aria-label="Filter by maximum price"
            className="w-full px-3 py-2 text-xs sm:text-sm bg-[#FFFFFF] dark:bg-[#171A1F] border border-[#E3E2DD] dark:border-[#2A2F37] rounded-lg text-[#141517] dark:text-[#F2F3F5] cursor-pointer"
          >
            {MAX_PRICE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <select
            value={selectedMinYear}
            onChange={(e) => setSelectedMinYear(e.target.value)}
            aria-label="Filter by model year"
            className="w-full px-3 py-2 text-xs sm:text-sm bg-[#FFFFFF] dark:bg-[#171A1F] border border-[#E3E2DD] dark:border-[#2A2F37] rounded-lg text-[#141517] dark:text-[#F2F3F5] cursor-pointer"
          >
            {MIN_YEAR_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <select
            value={selectedOwnership}
            onChange={(e) =>
              setSelectedOwnership(e.target.value as 'All' | '1st Owner' | '2nd Owner' | '3rd Owner')
            }
            aria-label="Filter by ownership"
            className="w-full px-3 py-2 text-xs sm:text-sm bg-[#FFFFFF] dark:bg-[#171A1F] border border-[#E3E2DD] dark:border-[#2A2F37] rounded-lg text-[#141517] dark:text-[#F2F3F5] cursor-pointer"
          >
            {OWNERSHIP_FILTERS.map((owner) => (
              <option key={owner} value={owner}>
                {owner === 'All' ? 'Ownership' : owner}
              </option>
            ))}
          </select>
        </div>

        {hasActiveFilters && (
          <div className="flex justify-end">
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#52565E] dark:text-[#B1B6C0] hover:text-[#141517] dark:hover:text-[#F2F3F5] underline underline-offset-4 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              Clear all filters
            </button>
          </div>
        )}
      </div>

      {/* Cars Grid */}
      {filteredCars.length === 0 ? (
        <div className="py-16 text-center bg-[#FFFFFF] dark:bg-[#171A1F] border border-[#E3E2DD] dark:border-[#2A2F37] rounded-xl px-6">
          <h2 className="font-display text-xl font-semibold text-[#141517] dark:text-[#F2F3F5]">
            No matching cars found
          </h2>
          <p className="mt-2 text-sm text-[#52565E] dark:text-[#B1B6C0]">
            Try adjusting your make, model, fuel, transmission, price, year, or location filters.
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="mt-5 px-4 py-2 text-sm font-medium text-[#141517] dark:text-[#F2F3F5] border border-[#E3E2DD] dark:border-[#2A2F37] rounded-lg hover:bg-[#EFEEEA] dark:hover:bg-[#262B33] transition-colors cursor-pointer"
            >
              Reset Filters
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
          {filteredCars.map((car) => (
            <article
              key={car.id}
              onClick={() => onSelectCar(car)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectCar(car);
                }
              }}
              tabIndex={0}
              role="button"
              aria-label={`View details for ${car.year} ${car.title}`}
              className="group bg-[#FFFFFF] dark:bg-[#171A1F] border border-[#E3E2DD] dark:border-[#2A2F37] rounded-xl overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md cursor-pointer focus-visible:ring-2 focus-visible:ring-[#0F5132] dark:focus-visible:ring-[#57C28D]"
            >
              <div className="aspect-[4/3] w-full bg-[#EFEEEA] dark:bg-[#22262D] overflow-hidden">
                <CarImage
                  src={car.imageUrl}
                  alt={`${car.year} ${car.title}`}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
              </div>
              <div className="p-5 flex-1 flex flex-col">
                <div className="flex items-center justify-between gap-2 text-xs font-medium text-[#6C7078] dark:text-[#8E94A0] tracking-wide">
                  <p className="truncate">
                    {car.year} · {car.bodyType} · {car.city}
                  </p>
                  {referenceLocation && distanceByCarId[car.id] !== undefined && (
                    <span className="inline-flex items-center gap-1 text-[#0F5132] dark:text-[#57C28D] font-mono tabular-nums shrink-0">
                      <MapPin className="w-3 h-3" />
                      {formatDistanceKm(distanceByCarId[car.id])}
                    </span>
                  )}
                </div>
                <h2 className="mt-1.5 font-display text-lg font-semibold text-[#141517] dark:text-[#F2F3F5] leading-snug group-hover:text-[#0F5132] dark:group-hover:text-[#6FD1A0] transition-colors">
                  {car.title}
                </h2>
                <p className="mt-1.5 text-sm text-[#52565E] dark:text-[#B1B6C0] tabular-nums">
                  {formatNumberIN(car.mileageKm)} km · {car.fuel} · {car.transmission}
                </p>
                <div className="mt-auto pt-4 flex items-baseline justify-between border-t border-[#F0EFEA] dark:border-[#23272F] mt-4">
                  <span className="font-mono text-lg font-semibold text-[#141517] dark:text-[#F2F3F5] tabular-nums">
                    {formatINR(car.price)}
                  </span>
                  <span className="text-xs font-medium text-[#0F5132] dark:text-[#57C28D] group-hover:underline">
                    View details
                  </span>
                </div>
              </div>
            </article>
          ))}

          {filteredCars.length % 3 !== 0 && !hasActiveFilters && (
            <div className="bg-[#141517] text-white rounded-xl p-8 dark:bg-[#1B1F25] dark:text-[#F2F3F5] dark:border dark:border-[#2C323B] flex flex-col justify-between min-h-[340px]">
              <div>
                <p className="text-xs font-medium text-[#A3C4B3]">For private owners</p>
                <h2 className="mt-3 font-display text-2xl font-bold leading-tight text-balance">
                  Put your car in front of direct buyers for ₹50.
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-[#C9CACE]">
                  Post compressed photos, set your asking price, and manage active or pending ads anytime from your Seller Dashboard.
                </p>
              </div>
              <div className="mt-8 flex flex-col gap-3">
                <button
                  type="button"
                  onClick={onOpenSellModal}
                  className="w-full py-2.5 px-4 text-sm font-semibold text-[#141517] bg-white rounded-lg hover:bg-[#EFEEEA] dark:bg-[#F2F3F5] dark:text-[#0F1114] dark:hover:bg-[#DFE2E7] transition-colors cursor-pointer"
                >
                  List Your Car — ₹50
                </button>
                <button
                  type="button"
                  onClick={onOpenDashboard}
                  className="w-full py-2 text-xs font-medium text-[#C9CACE] hover:text-white underline underline-offset-4 transition-colors cursor-pointer"
                >
                  Open Seller Dashboard
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
