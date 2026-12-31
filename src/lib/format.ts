export const LISTING_FEE_INR = 50;
export const CURRENT_SELLER_ID = 'seller_me';
export const CURRENT_SELLER_NAME = 'Ajmal K';
export const CURRENT_SELLER_PHONE = '+91 98450 21490';

export const HERO_IMAGE_URL = '/src/assets/images/hero_key_handover_1798714538024.jpg';

export const CAR_PHOTO_PRESETS: { label: string; url: string; bodyType: 'SUV' | 'Sedan' | 'Hatchback' | 'MPV' }[] = [
  {
    label: 'Pearl White SUV',
    url: '/src/assets/images/car_suv_white_1798713283957.jpg',
    bodyType: 'SUV',
  },
  {
    label: 'Silver Sedan',
    url: '/src/assets/images/car_sedan_silver_1798713284019.jpg',
    bodyType: 'Sedan',
  },
  {
    label: 'Crimson Hatchback',
    url: '/src/assets/images/car_hatch_red_1798713284403.jpg',
    bodyType: 'Hatchback',
  },
  {
    label: 'Steel Blue Compact SUV',
    url: '/src/assets/images/car_compact_blue_1798713285446.jpg',
    bodyType: 'SUV',
  },
  {
    label: 'Graphite Family MPV',
    url: '/src/assets/images/car_mpv_graphite_1798713285451.jpg',
    bodyType: 'MPV',
  },
];

export const INDIAN_CITIES = [
  'Bengaluru',
  'Mumbai',
  'Kochi',
  'Chennai',
  'Hyderabad',
  'Pune',
  'New Delhi',
  'Coimbatore',
];

export function formatINR(amount: number, showDecimals = false): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  }).format(amount);
}

export function formatNumberIN(value: number): string {
  return new Intl.NumberFormat('en-IN').format(value);
}

export function formatShortDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatDateTime(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function generateId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

export function generateReceiptId(): string {
  const num = Math.floor(1000 + Math.random() * 9000);
  const year = new Date().getFullYear();
  return `GF-${year}-${num}`;
}

export function getStatusLabel(status: string): string {
  switch (status) {
    case 'active':
      return 'Active';
    case 'pending_review':
      return 'Pending Review';
    case 'pending_payment':
      return 'Pending ₹50 Fee';
    case 'sold':
      return 'Sold';
    default:
      return status;
  }
}

export function csvEscape(value: string | number): string {
  const str = String(value);
  if (/[",\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}
