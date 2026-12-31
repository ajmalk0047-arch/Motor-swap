export type ListingStatus = 'active' | 'pending_review' | 'pending_payment' | 'sold';

export type BodyType = 'SUV' | 'Sedan' | 'Hatchback' | 'MPV';

export type FuelType = 'Petrol' | 'Diesel' | 'Hybrid' | 'Electric' | 'CNG';

export type TransmissionType = 'Automatic' | 'Manual';

export type PaymentMethod = 'Google Pay';

export type FeeStatus = 'paid' | 'pending' | 'refunded';

export type AppView = 'home' | 'cars' | 'dashboard' | 'seller_login' | 'admin_portal';

export type SellerRole = 'seller' | 'admin';

export type SellerAccountStatus = 'active' | 'flagged' | 'banned';

export type IdProofType = 'PAN Card' | 'Driving Licence' | 'Voter ID' | 'Passport';

export type ScamReportReason =
  | 'Advance payment scam'
  | 'Fake car photos'
  | 'Wrong odometer / history'
  | 'Unreachable seller'
  | 'Other';

export interface SellerAccount {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  city: string;
  idProofType?: IdProofType;
  idProofLast4?: string;
  emailVerified?: boolean;
  passwordSalt: string;
  passwordHash: string;
  role: SellerRole;
  status: SellerAccountStatus;
  banReason?: string;
  bannedAt?: string;
  createdAt: string;
}

export interface ScamReport {
  id: string;
  listingId: string;
  listingTitle: string;
  sellerId: string;
  sellerName: string;
  reporterName: string;
  reporterPhone: string;
  reason: ScamReportReason;
  details: string;
  status: 'open' | 'reviewed' | 'action_taken';
  createdAt: string;
}

export interface CarListing {
  id: string;
  sellerId: string;
  sellerName: string;
  sellerPhone: string;
  title: string;
  make: string;
  model: string;
  variant: string;
  year: number;
  price: number;
  mileageKm: number;
  fuel: FuelType;
  transmission: TransmissionType;
  bodyType: BodyType;
  ownership: '1st Owner' | '2nd Owner' | '3rd Owner';
  city: string;
  registrationCode: string;
  color: string;
  insuranceValidTill: string;
  description: string;
  imageUrl: string;
  status: ListingStatus;
  feePaid: boolean;
  feeReceiptId?: string;
  viewsCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentRecord {
  id: string;
  receiptId: string;
  listingId: string;
  listingTitle: string;
  sellerId: string;
  amount: number;
  currency: 'INR';
  method: PaymentMethod;
  reference: string;
  status: FeeStatus;
  paidAt: string;
  note: string;
}

export interface BuyerInquiry {
  id: string;
  listingId: string;
  listingTitle: string;
  buyerName: string;
  buyerPhone: string;
  message: string;
  createdAt: string;
  resolved: boolean;
}

export interface PaymentConfig {
  upiId: string;
  payeeName: string;
  qrImageUrl?: string;
  updatedAt?: string;
}

export interface AppDataState {
  listings: CarListing[];
  payments: PaymentRecord[];
  inquiries: BuyerInquiry[];
  sellers: SellerAccount[];
  reports: ScamReport[];
  paymentConfig: PaymentConfig;
  currentSellerId: string | null;
}
