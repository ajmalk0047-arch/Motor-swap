import { AppView } from '../types';

interface FooterProps {
  onNavigate: (view: AppView, sectionId?: string) => void;
  onOpenSellModal: () => void;
}

export function Footer({ onNavigate, onOpenSellModal }: FooterProps) {
  return (
    <footer className="border-t border-[#E3E2DD] dark:border-[#2A2F37] bg-[#F7F7F5] dark:bg-[#0F1114] mt-20">
      <div className="max-w-[1200px] mx-auto px-6 lg:px-8 py-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-1">
          <span className="font-display text-lg font-bold text-[#141517] dark:text-[#F2F3F5]">Motor Swap</span>
          <p className="text-sm text-[#52565E] dark:text-[#B1B6C0]">
            Direct private car listings across India. Flat ₹50 seller charge, zero commission on sale.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm font-medium text-[#52565E] dark:text-[#B1B6C0]">
          <button
            type="button"
            onClick={() => onNavigate('cars')}
            className="hover:text-[#141517] dark:hover:text-[#F2F3F5] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Browse Cars
          </button>
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="hover:text-[#141517] dark:hover:text-[#F2F3F5] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Seller Dashboard
          </button>
          <button
            type="button"
            onClick={onOpenSellModal}
            className="hover:text-[#141517] dark:hover:text-[#F2F3F5] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            List a Car (₹50)
          </button>
        </div>
      </div>
      <div className="max-w-[1200px] mx-auto px-6 lg:px-8 pb-8 text-xs text-[#6C7078] dark:text-[#8E94A0] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <span>© {new Date().getFullYear()} Motor Swap Marketplace</span>
        <span>Demo preview: listings and ₹50 checkout receipts are stored locally in your browser.</span>
      </div>
    </footer>
  );
}
