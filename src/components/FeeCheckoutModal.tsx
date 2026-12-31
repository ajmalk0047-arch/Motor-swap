import { useState, FormEvent } from 'react';
import { X, CheckCircle2, ShieldCheck } from 'lucide-react';
import { CarListing, PaymentMethod } from '../types';
import { LISTING_FEE_INR, formatINR } from '../lib/format';
import { CarImage } from './CarImage';

interface FeeCheckoutModalProps {
  car: CarListing;
  onClose: () => void;
  onConfirmPayment: (car: CarListing, method: PaymentMethod, reference: string, publishNow: boolean) => void;
}

export function FeeCheckoutModal({ car, onClose, onConfirmPayment }: FeeCheckoutModalProps) {
  const [gpayId, setGpayId] = useState('ajmal@okaxis');
  const [error, setError] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleanUpi = gpayId.trim();
    if (!/^[^\s@]+@[^\s@]+$/.test(cleanUpi)) {
      setError('Please enter a valid Google Pay UPI ID (e.g. name@okaxis).');
      return;
    }
    setError('');
    onConfirmPayment(car, 'Google Pay', cleanUpi, true);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="fee-checkout-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-[#FFFFFF] dark:bg-[#171A1F] rounded-xl w-full max-w-lg border border-[#E3E2DD] dark:border-[#2A2F37] shadow-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E3E2DD] dark:border-[#2A2F37] flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#0F5132] dark:text-[#57C28D]">Seller listing fee</p>
            <h2 id="fee-checkout-title" className="font-display text-lg font-bold text-[#141517] dark:text-[#F2F3F5]">
              Pay ₹50 via Google Pay
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 inline-flex items-center justify-center rounded-lg text-[#52565E] dark:text-[#B1B6C0] hover:bg-[#EFEEEA] dark:hover:bg-[#262B33] cursor-pointer"
            aria-label="Close payment modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div className="flex items-center gap-4 pb-4 border-b border-[#E3E2DD] dark:border-[#2A2F37]">
            <div className="w-20 aspect-[4/3] rounded-lg overflow-hidden bg-[#EFEEEA] dark:bg-[#22262D] shrink-0">
              <CarImage src={car.imageUrl} alt={car.title} className="w-full h-full object-cover" />
            </div>
            <div className="min-w-0">
              <p className="text-xs text-[#6C7078] dark:text-[#8E94A0]">{car.year} · {car.city}</p>
              <p className="font-semibold text-sm text-[#141517] dark:text-[#F2F3F5] truncate">{car.title}</p>
              <p className="font-mono text-sm text-[#52565E] dark:text-[#B1B6C0] tabular-nums">{formatINR(car.price)}</p>
            </div>
          </div>

          <div className="bg-[#F7F7F5] dark:bg-[#0F1114] border border-[#E3E2DD] dark:border-[#2A2F37] rounded-lg p-4 flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-[#141517] dark:text-[#F2F3F5]">Flat Listing Charge</p>
              <p className="text-xs text-[#6C7078] dark:text-[#8E94A0]">Zero commission on final sale</p>
            </div>
            <p className="font-mono text-xl font-semibold text-[#141517] dark:text-[#F2F3F5] tabular-nums">
              {formatINR(LISTING_FEE_INR, true)}
            </p>
          </div>

          <div className="flex items-center justify-between border border-[#E3E2DD] dark:border-[#2A2F37] bg-[#FFFFFF] dark:bg-[#171A1F] rounded-xl px-4 py-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-[#E8F1EC] dark:bg-[#143024] text-[#0F5132] dark:text-[#57C28D] flex items-center justify-center font-display font-bold text-sm shrink-0">
                G
              </div>
              <div>
                <p className="text-sm font-semibold text-[#141517] dark:text-[#F2F3F5]">Google Pay</p>
                <p className="text-xs text-[#6C7078] dark:text-[#8E94A0]">Only accepted payment method</p>
              </div>
            </div>
            <span className="text-xs font-semibold text-[#0F5132] dark:text-[#57C28D]">Active</span>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#52565E] dark:text-[#B1B6C0] mb-1">Google Pay UPI ID</label>
            <input
              type="text"
              value={gpayId}
              onChange={(e) => setGpayId(e.target.value)}
              placeholder="name@okaxis"
              required
              className="w-full px-3 py-2 text-sm border border-[#E3E2DD] dark:border-[#2A2F37] bg-[#FFFFFF] dark:bg-[#171A1F] rounded-lg font-mono text-[#141517] dark:text-[#F2F3F5]"
            />
            <p className="mt-1 text-xs text-[#6C7078] dark:text-[#8E94A0]">
              Use your GPay handle (@okaxis, @okicici, @oksbi, @okhdfcbank).
            </p>
          </div>

          <p className="flex items-center gap-2 text-xs text-[#0F5132] dark:text-[#57C28D] font-medium">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            Your car goes live on Browse Cars immediately after payment.
          </p>

          <p className="flex items-center gap-2 text-xs text-[#6C7078] dark:text-[#8E94A0]">
            <ShieldCheck className="w-4 h-4 text-[#0F5132] dark:text-[#57C28D] shrink-0" />
            Simulated Google Pay checkout for preview — no real charge is made.
          </p>

          {error && <p className="text-xs font-medium text-[#B42318] dark:text-[#F97066]">{error}</p>}

          <div className="pt-3 border-t border-[#E3E2DD] dark:border-[#2A2F37] flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-[#52565E] dark:text-[#B1B6C0] hover:text-[#141517] dark:hover:text-[#F2F3F5] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#0F5132] rounded-lg hover:bg-[#0B3D25] dark:bg-[#177245] dark:hover:bg-[#1D8753] transition-colors cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              Pay ₹50 with Google Pay
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
