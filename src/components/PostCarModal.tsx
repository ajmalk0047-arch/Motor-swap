import { useState, useEffect, useRef, FormEvent, ChangeEvent } from 'react';
import { X, Upload, Crop, CheckCircle2, ArrowLeft, ShieldCheck } from 'lucide-react';
import {
  BodyType,
  CarListing,
  FuelType,
  PaymentConfig,
  PaymentMethod,
  SellerAccount,
  TransmissionType,
} from '../types';
import {
  CURRENT_SELLER_NAME,
  LISTING_FEE_INR,
  formatINR,
} from '../lib/format';
import { INDIA_STATES_AND_DISTRICTS, normalizeToDistrict } from '../lib/indiaDistricts';
import { CarImage } from './CarImage';
import { PhotoEditorModal } from './PhotoEditorModal';
import { GPayQrCard } from './GPayQrCard';
import {
  CompressionResult,
  formatFileSize,
} from '../lib/imageCompression';

interface CarFormPayload {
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
  sellerName: string;
  sellerPhone: string;
}

interface PostCarModalProps {
  currentSeller: SellerAccount;
  paymentConfig: PaymentConfig;
  editingCar?: CarListing | null;
  onClose: () => void;
  onSaveEdit: (carId: string, data: CarFormPayload) => void;
  onCreateListing: (
    data: CarFormPayload,
    options: { paymentMethod: PaymentMethod; paymentReference: string; publishImmediately: boolean }
  ) => void;
}

export function PostCarModal({
  currentSeller,
  paymentConfig,
  editingCar,
  onClose,
  onSaveEdit,
  onCreateListing,
}: PostCarModalProps) {
  const isEditing = Boolean(editingCar);

  const [step, setStep] = useState<'details' | 'checkout'>('details');
  const [make, setMake] = useState(editingCar?.make ?? '');
  const [model, setModel] = useState(editingCar?.model ?? '');
  const [variant, setVariant] = useState(editingCar?.variant ?? '');
  const [year, setYear] = useState(String(editingCar?.year ?? 2023));
  const [price, setPrice] = useState(editingCar ? String(editingCar.price) : '');
  const [mileageKm, setMileageKm] = useState(editingCar ? String(editingCar.mileageKm) : '');
  const [fuel, setFuel] = useState<FuelType>(editingCar?.fuel ?? 'Petrol');
  const [transmission, setTransmission] = useState<TransmissionType>(editingCar?.transmission ?? 'Automatic');
  const [bodyType, setBodyType] = useState<BodyType>(editingCar?.bodyType ?? 'SUV');
  const [ownership, setOwnership] = useState<'1st Owner' | '2nd Owner' | '3rd Owner'>(
    editingCar?.ownership ?? '1st Owner'
  );
  const [city, setCity] = useState(
    normalizeToDistrict(editingCar?.city ?? currentSeller.city ?? 'Bengaluru Urban')
  );
  const [registrationCode, setRegistrationCode] = useState(editingCar?.registrationCode ?? 'KA-01');
  const [color, setColor] = useState(editingCar?.color ?? 'Pearl White');
  const [insuranceValidTill, setInsuranceValidTill] = useState(
    editingCar?.insuranceValidTill ?? 'Dec 2027'
  );
  const [description, setDescription] = useState(editingCar?.description ?? '');
  const [imageUrl, setImageUrl] = useState(editingCar?.imageUrl ?? '');
  const [sellerName, setSellerName] = useState(editingCar?.sellerName ?? currentSeller.fullName);
  const [sellerPhone, setSellerPhone] = useState(editingCar?.sellerPhone ?? '');
  const [error, setError] = useState('');
  const [compressionInfo, setCompressionInfo] = useState<CompressionResult | null>(null);
  const [editorSource, setEditorSource] = useState<{
    url: string;
    originalBytes: number;
    isObjectUrl: boolean;
  } | null>(null);
  const editorObjectUrlRef = useRef<string | null>(null);
  const modalScrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (modalScrollRef.current) {
      modalScrollRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [step]);

  useEffect(() => {
    return () => {
      if (editorObjectUrlRef.current) {
        URL.revokeObjectURL(editorObjectUrlRef.current);
        editorObjectUrlRef.current = null;
      }
    };
  }, []);

  const closeEditor = () => {
    if (editorObjectUrlRef.current) {
      URL.revokeObjectURL(editorObjectUrlRef.current);
      editorObjectUrlRef.current = null;
    }
    setEditorSource(null);
  };

  // Checkout state for ₹50 fee (Google Pay QR)
  const [gpayId, setGpayId] = useState('');

  const buildPayload = (): CarFormPayload => ({
    make: make.trim(),
    model: model.trim(),
    variant: variant.trim(),
    year: Number(year),
    price: Number(price),
    mileageKm: Number(mileageKm),
    fuel,
    transmission,
    bodyType,
    ownership,
    city,
    registrationCode: registrationCode.trim().toUpperCase(),
    color: color.trim() || 'Standard',
    insuranceValidTill: insuranceValidTill.trim() || 'Valid',
    description:
      description.trim() ||
      `Well-maintained ${year} ${make.trim()} ${model.trim()} available for direct inspection in ${city}.`,
    imageUrl,
    sellerName: sellerName.trim() || currentSeller.fullName || CURRENT_SELLER_NAME,
    sellerPhone: sellerPhone.trim(),
  });

  const validateDetails = (): boolean => {
    if (!imageUrl) {
      setError('Please upload a real photo of your car from your device before continuing.');
      return false;
    }
    if (!make.trim() || !model.trim()) {
      setError('Please enter both car make and model.');
      return false;
    }
    const yr = Number(year);
    if (!Number.isFinite(yr) || yr < 1995 || yr > new Date().getFullYear() + 1) {
      setError('Please enter a valid manufacturing year.');
      return false;
    }
    const amt = Number(price);
    if (!Number.isFinite(amt) || amt < 25000) {
      setError('Please enter an asking price of at least ₹25,000.');
      return false;
    }
    const km = Number(mileageKm);
    if (!Number.isFinite(km) || km < 0) {
      setError('Please enter a valid odometer reading in km.');
      return false;
    }
    if (sellerPhone.replace(/\D/g, '').length < 10) {
      setError('Please enter a valid 10-digit contact phone number for buyers.');
      return false;
    }
    setError('');
    return true;
  };

  const handlePhotoUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    // Reset input value so re-selecting the same file triggers onChange
    e.target.value = '';
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file (JPG, PNG, or WebP).');
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      setError('Please choose an image smaller than 20 MB.');
      return;
    }

    setError('');
    if (editorObjectUrlRef.current) {
      URL.revokeObjectURL(editorObjectUrlRef.current);
    }
    const objectUrl = URL.createObjectURL(file);
    editorObjectUrlRef.current = objectUrl;
    setEditorSource({
      url: objectUrl,
      originalBytes: file.size,
      isObjectUrl: true,
    });
  };

  const handleOpenCurrentPhotoEditor = () => {
    if (!imageUrl) return;
    setError('');
    setEditorSource({
      url: imageUrl,
      originalBytes: compressionInfo?.originalBytes ?? 0,
      isObjectUrl: false,
    });
  };

  const handleDetailsSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!validateDetails()) return;
    if (isEditing && editingCar) {
      onSaveEdit(editingCar.id, buildPayload());
      return;
    }
    setStep('checkout');
  };

  const handlePayAndSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleanRef = gpayId.trim();
    const isUpi = /^[^\s@]+@[^\s@]+$/.test(cleanRef);
    const isUtr = /^[A-Za-z0-9-]{8,30}$/.test(cleanRef);
    if (!isUpi && !isUtr) {
      setError('Enter your 12-digit UTR / transaction ID or a valid Google Pay UPI ID (e.g. name@okaxis).');
      return;
    }
    setError('');
    onCreateListing(buildPayload(), {
      paymentMethod: 'Google Pay',
      paymentReference: cleanRef,
      publishImmediately: true,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="post-car-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={modalScrollRef}
        className="bg-[#FFFFFF] dark:bg-[#171A1F] rounded-xl w-full max-w-3xl max-h-[92vh] overflow-y-auto border border-[#E3E2DD] dark:border-[#2A2F37] shadow-xl"
      >
        {/* Modal Header */}
        <div className="sticky top-0 z-10 bg-[#FFFFFF] dark:bg-[#171A1F] border-b border-[#E3E2DD] dark:border-[#2A2F37] px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            {step === 'checkout' && !isEditing && (
              <button
                type="button"
                onClick={() => {
                  setStep('details');
                  setError('');
                }}
                className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-[#52565E] dark:text-[#B1B6C0] hover:bg-[#EFEEEA] dark:hover:bg-[#262B33] cursor-pointer shrink-0"
                aria-label="Back to car details"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <div className="min-w-0">
              <p className="text-xs font-medium text-[#0F5132] dark:text-[#57C28D]">
                {isEditing
                  ? 'No extra fee to edit'
                  : step === 'details'
                    ? 'Step 1 of 2 · Car Details'
                    : 'Step 2 of 2 · Payment Portal — Scan ₹50 Google Pay QR'}
              </p>
              <h2 id="post-car-title" className="font-display text-xl font-bold text-[#141517] dark:text-[#F2F3F5] truncate">
                {isEditing
                  ? `Edit ${editingCar?.title}`
                  : step === 'checkout'
                    ? 'Pay ₹50 Listing Fee'
                    : 'List Your Car'}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 inline-flex items-center justify-center rounded-lg text-[#52565E] dark:text-[#B1B6C0] hover:bg-[#EFEEEA] dark:hover:bg-[#262B33] cursor-pointer shrink-0"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {step === 'details' ? (
          <form onSubmit={handleDetailsSubmit} className="p-6 space-y-6">
            {/* Photo Upload (No demo photos) */}
            <div>
              <label className="block text-sm font-semibold text-[#141517] dark:text-[#F2F3F5] mb-2">
                Vehicle Photo *
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                <div className="sm:col-span-5 aspect-[4/3] rounded-lg overflow-hidden bg-[#F7F7F5] dark:bg-[#0F1114] border border-dashed border-[#C9C7C0] dark:border-[#3A414E] flex items-center justify-center">
                  {imageUrl ? (
                    <CarImage src={imageUrl} alt="Uploaded vehicle preview" className="w-full h-full object-cover" />
                  ) : (
                    <label className="flex flex-col items-center justify-center gap-2 p-4 text-center cursor-pointer w-full h-full hover:bg-[#EFEEEA]/60 dark:hover:bg-[#1E2228] transition-colors">
                      <Upload className="w-6 h-6 text-[#6C7078] dark:text-[#8E94A0]" />
                      <span className="text-xs font-medium text-[#52565E] dark:text-[#B1B6C0]">
                        Click to upload your car photo
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handlePhotoUpload}
                        className="hidden"
                      />
                    </label>
                  )}
                </div>
                <div className="sm:col-span-7 space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-white bg-[#141517] hover:bg-[#2A2C30] dark:bg-[#F2F3F5] dark:text-[#0F1114] dark:hover:bg-[#DFE2E7] rounded-lg transition-colors cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      {imageUrl ? 'Replace Car Photo' : 'Upload Photo from Device'}
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handlePhotoUpload}
                        className="hidden"
                      />
                    </label>
                    {imageUrl && (
                      <button
                        type="button"
                        onClick={handleOpenCurrentPhotoEditor}
                        className="inline-flex items-center gap-2 px-3 py-2 text-xs font-medium text-[#0F5132] dark:text-[#57C28D] border border-[#0F5132]/30 dark:border-[#57C28D]/30 rounded-lg transition-colors hover:bg-[#E8F1EC] dark:hover:bg-[#143024] cursor-pointer"
                      >
                        <Crop className="w-3.5 h-3.5" />
                        Crop / Adjust Photo
                      </button>
                    )}
                  </div>
                  {compressionInfo ? (
                    <p className="text-xs font-medium text-[#0F5132] dark:text-[#57C28D] font-mono tabular-nums">
                      {compressionInfo.originalBytes > 0
                        ? `Compressed ${formatFileSize(compressionInfo.originalBytes)} → ${formatFileSize(compressionInfo.compressedBytes)}`
                        : `Cropped & compressed to ${formatFileSize(compressionInfo.compressedBytes)}`}{' '}
                      ({compressionInfo.width}×{compressionInfo.height} px)
                    </p>
                  ) : (
                    <p className="text-xs text-[#6C7078] dark:text-[#8E94A0]">
                      Upload a real photo of your car (JPG, PNG, or WebP). You can crop, rotate, and adjust lighting — automatically compressed to 20 KB or less.
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Core Specs */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#52565E] dark:text-[#B1B6C0] mb-1">Make *</label>
                <input
                  type="text"
                  value={make}
                  onChange={(e) => setMake(e.target.value)}
                  placeholder="e.g. Hyundai"
                  required
                  className="w-full px-3 py-2 text-sm border border-[#E3E2DD] dark:border-[#2A2F37] rounded-lg text-[#141517] dark:text-[#F2F3F5]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#52565E] dark:text-[#B1B6C0] mb-1">Model *</label>
                <input
                  type="text"
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  placeholder="e.g. Creta"
                  required
                  className="w-full px-3 py-2 text-sm border border-[#E3E2DD] dark:border-[#2A2F37] rounded-lg text-[#141517] dark:text-[#F2F3F5]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#52565E] dark:text-[#B1B6C0] mb-1">Variant</label>
                <input
                  type="text"
                  value={variant}
                  onChange={(e) => setVariant(e.target.value)}
                  placeholder="e.g. SX (O) Turbo"
                  className="w-full px-3 py-2 text-sm border border-[#E3E2DD] dark:border-[#2A2F37] rounded-lg text-[#141517] dark:text-[#F2F3F5]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#52565E] dark:text-[#B1B6C0] mb-1">Asking Price (₹) *</label>
                <input
                  type="number"
                  min={25000}
                  step={1000}
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="e.g. 1250000"
                  required
                  className="w-full px-3 py-2 text-sm border border-[#E3E2DD] dark:border-[#2A2F37] rounded-lg text-[#141517] dark:text-[#F2F3F5] font-mono tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#52565E] dark:text-[#B1B6C0] mb-1">Year *</label>
                <input
                  type="number"
                  min={1995}
                  max={new Date().getFullYear() + 1}
                  value={year}
                  onChange={(e) => setYear(e.target.value)}
                  required
                  className="w-full px-3 py-2 text-sm border border-[#E3E2DD] dark:border-[#2A2F37] rounded-lg text-[#141517] dark:text-[#F2F3F5] font-mono tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#52565E] dark:text-[#B1B6C0] mb-1">Kilometers Driven *</label>
                <input
                  type="number"
                  min={0}
                  step={100}
                  value={mileageKm}
                  onChange={(e) => setMileageKm(e.target.value)}
                  placeholder="e.g. 24000"
                  required
                  className="w-full px-3 py-2 text-sm border border-[#E3E2DD] dark:border-[#2A2F37] rounded-lg text-[#141517] dark:text-[#F2F3F5] font-mono tabular-nums"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#52565E] dark:text-[#B1B6C0] mb-1">Body Type</label>
                <select
                  value={bodyType}
                  onChange={(e) => setBodyType(e.target.value as BodyType)}
                  className="w-full px-3 py-2 text-sm border border-[#E3E2DD] dark:border-[#2A2F37] rounded-lg bg-[#FFFFFF] dark:bg-[#171A1F] text-[#141517] dark:text-[#F2F3F5]"
                >
                  <option value="SUV">SUV</option>
                  <option value="Sedan">Sedan</option>
                  <option value="Hatchback">Hatchback</option>
                  <option value="MPV">MPV</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#52565E] dark:text-[#B1B6C0] mb-1">Fuel</label>
                <select
                  value={fuel}
                  onChange={(e) => setFuel(e.target.value as FuelType)}
                  className="w-full px-3 py-2 text-sm border border-[#E3E2DD] dark:border-[#2A2F37] rounded-lg bg-[#FFFFFF] dark:bg-[#171A1F] text-[#141517] dark:text-[#F2F3F5]"
                >
                  <option value="Petrol">Petrol</option>
                  <option value="Diesel">Diesel</option>
                  <option value="Hybrid">Hybrid</option>
                  <option value="Electric">Electric</option>
                  <option value="CNG">CNG</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#52565E] dark:text-[#B1B6C0] mb-1">Transmission</label>
                <select
                  value={transmission}
                  onChange={(e) => setTransmission(e.target.value as TransmissionType)}
                  className="w-full px-3 py-2 text-sm border border-[#E3E2DD] dark:border-[#2A2F37] rounded-lg bg-[#FFFFFF] dark:bg-[#171A1F] text-[#141517] dark:text-[#F2F3F5]"
                >
                  <option value="Automatic">Automatic</option>
                  <option value="Manual">Manual</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#52565E] dark:text-[#B1B6C0] mb-1">Ownership</label>
                <select
                  value={ownership}
                  onChange={(e) => setOwnership(e.target.value as '1st Owner' | '2nd Owner' | '3rd Owner')}
                  className="w-full px-3 py-2 text-sm border border-[#E3E2DD] dark:border-[#2A2F37] rounded-lg bg-[#FFFFFF] dark:bg-[#171A1F] text-[#141517] dark:text-[#F2F3F5]"
                >
                  <option value="1st Owner">1st Owner</option>
                  <option value="2nd Owner">2nd Owner</option>
                  <option value="3rd Owner">3rd Owner</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#52565E] dark:text-[#B1B6C0] mb-1">District</label>
                <select
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#E3E2DD] dark:border-[#2A2F37] rounded-lg bg-[#FFFFFF] dark:bg-[#171A1F] text-[#141517] dark:text-[#F2F3F5]"
                >
                  {INDIA_STATES_AND_DISTRICTS.map((group) => (
                    <optgroup key={group.state} label={group.state}>
                      {group.districts.map((district) => (
                        <option key={`${group.state}-${district}`} value={district}>
                          {district}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#52565E] dark:text-[#B1B6C0] mb-1">RTO Code</label>
                <input
                  type="text"
                  value={registrationCode}
                  onChange={(e) => setRegistrationCode(e.target.value)}
                  placeholder="KA-01"
                  className="w-full px-3 py-2 text-sm border border-[#E3E2DD] dark:border-[#2A2F37] rounded-lg text-[#141517] dark:text-[#F2F3F5] font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#52565E] dark:text-[#B1B6C0] mb-1">Color</label>
                <input
                  type="text"
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#E3E2DD] dark:border-[#2A2F37] rounded-lg text-[#141517] dark:text-[#F2F3F5]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#52565E] dark:text-[#B1B6C0] mb-1">Insurance Valid</label>
                <input
                  type="text"
                  value={insuranceValidTill}
                  onChange={(e) => setInsuranceValidTill(e.target.value)}
                  placeholder="Dec 2027"
                  className="w-full px-3 py-2 text-sm border border-[#E3E2DD] dark:border-[#2A2F37] rounded-lg text-[#141517] dark:text-[#F2F3F5]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#52565E] dark:text-[#B1B6C0] mb-1">Seller Name</label>
                <input
                  type="text"
                  value={sellerName}
                  onChange={(e) => setSellerName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#E3E2DD] dark:border-[#2A2F37] rounded-lg text-[#141517] dark:text-[#F2F3F5]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#52565E] dark:text-[#B1B6C0] mb-1">Contact Phone *</label>
                <input
                  type="tel"
                  value={sellerPhone}
                  onChange={(e) => setSellerPhone(e.target.value)}
                  placeholder="Enter your 10-digit mobile number"
                  required
                  className="w-full px-3 py-2 text-sm border border-[#E3E2DD] dark:border-[#2A2F37] rounded-lg text-[#141517] dark:text-[#F2F3F5]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#52565E] dark:text-[#B1B6C0] mb-1">Description</label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Highlight service history, tyres, accessories, and inspection availability."
                className="w-full px-3 py-2 text-sm border border-[#E3E2DD] dark:border-[#2A2F37] rounded-lg text-[#141517] dark:text-[#F2F3F5] resize-none"
              />
            </div>

            {error && (
              <p className="text-xs font-medium text-[#B42318] dark:text-[#F97066]">{error}</p>
            )}

            <div className="pt-4 border-t border-[#E3E2DD] dark:border-[#2A2F37] flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 text-sm font-medium text-[#52565E] dark:text-[#B1B6C0] hover:text-[#141517] dark:hover:text-[#F2F3F5] border border-[#E3E2DD] dark:border-[#2A2F37] rounded-lg hover:bg-[#EFEEEA] dark:hover:bg-[#262B33] transition-colors cursor-pointer"
              >
                Cancel
              </button>

              <button
                type="submit"
                className="px-6 py-2.5 text-sm font-semibold text-white bg-[#0F5132] rounded-lg hover:bg-[#0B3D25] dark:bg-[#177245] dark:hover:bg-[#1D8753] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isEditing ? 'Save Changes' : 'Continue to ₹50 Payment'}
              </button>
            </div>
            {!isEditing && (
              <p className="text-xs text-[#6C7078] dark:text-[#8E94A0] text-center sm:text-right">
                Flat ₹50 Google Pay payment is required to submit your listing.
              </p>
            )}
          </form>
        ) : (
          <form onSubmit={handlePayAndSubmit} className="p-6 space-y-5">
            {/* Compact Listing & Fee Header */}
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#E3E2DD] dark:border-[#2A2F37]">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-20 aspect-[4/3] rounded-lg overflow-hidden bg-[#EFEEEA] dark:bg-[#22262D] shrink-0">
                  <CarImage src={imageUrl} alt="Car summary" className="w-full h-full object-cover" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-[#6C7078] dark:text-[#8E94A0] truncate">{year} · {bodyType} · {city}</p>
                  <h3 className="font-display text-base font-bold text-[#141517] dark:text-[#F2F3F5] truncate">
                    {make} {model} {variant}
                  </h3>
                  <p className="font-mono text-xs font-medium text-[#52565E] dark:text-[#B1B6C0] tabular-nums">
                    Asking {formatINR(Number(price) || 0)} · ₹0 sale commission
                  </p>
                </div>
              </div>
              <div className="text-right shrink-0">
                <p className="text-[11px] font-medium text-[#6C7078] dark:text-[#8E94A0]">Listing Fee</p>
                <p className="font-mono text-xl font-bold text-[#0F5132] dark:text-[#57C28D] tabular-nums">
                  {formatINR(LISTING_FEE_INR, true)}
                </p>
              </div>
            </div>

            {/* Google Pay QR Code — immediately visible at the top of Step 2 */}
            <GPayQrCard
              paymentConfig={paymentConfig}
              amount={LISTING_FEE_INR}
              note={`Motor Swap ${make} ${model}`.trim()}
            />

            {/* Quick 3-step instructions */}
            <div className="grid grid-cols-3 gap-2 text-center text-[11px]">
              <div className="rounded-lg bg-[#F7F7F5] dark:bg-[#0F1114] border border-[#E3E2DD] dark:border-[#2A2F37] px-2 py-2">
                <p className="font-semibold text-[#141517] dark:text-[#F2F3F5]">1. Scan &amp; Pay</p>
                <p className="text-[#6C7078] dark:text-[#8E94A0]">Pay ₹50 via GPay QR</p>
              </div>
              <div className="rounded-lg bg-[#F7F7F5] dark:bg-[#0F1114] border border-[#E3E2DD] dark:border-[#2A2F37] px-2 py-2">
                <p className="font-semibold text-[#141517] dark:text-[#F2F3F5]">2. Enter UTR</p>
                <p className="text-[#6C7078] dark:text-[#8E94A0]">Paste transaction ID</p>
              </div>
              <div className="rounded-lg bg-[#F7F7F5] dark:bg-[#0F1114] border border-[#E3E2DD] dark:border-[#2A2F37] px-2 py-2">
                <p className="font-semibold text-[#141517] dark:text-[#F2F3F5]">3. Admin Approval</p>
                <p className="text-[#6C7078] dark:text-[#8E94A0]">Goes live once accepted</p>
              </div>
            </div>

            {/* Transaction Reference Input */}
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-[#52565E] dark:text-[#B1B6C0] mb-1">
                  Google Pay UTR / Transaction ID (or Payer UPI ID)
                </label>
                <input
                  type="text"
                  value={gpayId}
                  onChange={(e) => setGpayId(e.target.value)}
                  placeholder="e.g. 436512345678 or name@okaxis"
                  required
                  className="w-full px-3 py-2.5 text-sm border border-[#E3E2DD] dark:border-[#2A2F37] bg-[#FFFFFF] dark:bg-[#0F1114] rounded-lg text-[#141517] dark:text-[#F2F3F5] font-mono"
                />
                <p className="mt-1 text-xs text-[#6C7078] dark:text-[#8E94A0]">
                  Saved on your ₹50 listing receipt so the admin can verify your payment.
                </p>
              </div>

              <p className="flex items-center gap-2 text-xs text-[#8A5300] dark:text-[#F5B94C] font-medium pt-0.5">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                After you submit, your listing enters Pending Review and goes live only when the admin approves it.
              </p>

              <p className="flex items-center gap-2 text-xs text-[#6C7078] dark:text-[#8E94A0]">
                <ShieldCheck className="w-4 h-4 text-[#0F5132] dark:text-[#57C28D] shrink-0" />
                Flat ₹50 listing fee — ₹0 commission on the final car sale.
              </p>
            </div>

            {error && (
              <p className="text-xs font-medium text-[#B42318] dark:text-[#F97066]">{error}</p>
            )}

            <div className="pt-4 border-t border-[#E3E2DD] dark:border-[#2A2F37] flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setStep('details')}
                className="px-4 py-2.5 text-sm font-medium text-[#52565E] dark:text-[#B1B6C0] hover:text-[#141517] dark:hover:text-[#F2F3F5] cursor-pointer"
              >
                Back
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-semibold text-white bg-[#0F5132] rounded-lg hover:bg-[#0B3D25] dark:bg-[#177245] dark:hover:bg-[#1D8753] transition-colors cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                Submit Payment Proof
              </button>
            </div>
          </form>
        )}
      </div>

      {editorSource && (
        <PhotoEditorModal
          sourceUrl={editorSource.url}
          originalBytes={editorSource.originalBytes}
          onCancel={closeEditor}
          onApply={(result) => {
            setImageUrl(result.dataUrl);
            setCompressionInfo(result);
            setError('');
            closeEditor();
          }}
        />
      )}
    </div>
  );
}
