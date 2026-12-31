import { ArrowRight } from 'lucide-react';
import { LISTING_FEE_INR, formatINR } from '../lib/format';

interface MarketplaceViewProps {
  onOpenSellModal: () => void;
  onBrowseCars: () => void;
}

export function MarketplaceView({
  onOpenSellModal,
  onBrowseCars,
}: MarketplaceViewProps) {
  return (
    <div className="w-full">
      {/* Hero Section */}
      <section className="max-w-[1200px] mx-auto px-6 lg:px-8 pt-4 sm:pt-6 lg:pt-8 pb-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-10 items-start lg:items-center">
          <div className="lg:col-span-5 flex flex-col justify-start lg:justify-center">
            <p className="text-xs font-medium tracking-wide text-[#0F5132] dark:text-[#57C28D] mb-2.5 sm:mb-3">
              Direct car marketplace · Zero brokerage
            </p>
            <h1 className="font-display text-[clamp(2.35rem,4vw,3.5rem)] leading-[1.06] font-bold tracking-tight text-[#141517] dark:text-[#F2F3F5] text-balance">
              List and sell your car for a flat ₹50.
            </h1>
            <p className="mt-3 sm:mt-4 text-base leading-relaxed text-[#52565E] dark:text-[#B1B6C0] max-w-[44ch]">
              Pay one transparent seller charge of {formatINR(LISTING_FEE_INR)} via Google Pay to publish your ad. Buyers contact you directly with no commission deducted when you sell.
            </p>
            <div className="mt-5 sm:mt-6 w-full grid grid-cols-2 gap-2.5 sm:gap-3.5">
              <button
                type="button"
                onClick={onOpenSellModal}
                className="group relative overflow-hidden inline-flex items-center justify-center gap-1 sm:gap-2 h-11 sm:h-12 px-2.5 sm:px-5 rounded-xl text-[12px] sm:text-sm font-semibold tracking-[-0.01em] text-[#000000] bg-[#f6f6f6] border border-[#000000] shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_1px_2px_rgba(10,36,24,0.16),0_8px_18px_-8px_rgba(15,81,50,0.45)] hover:-translate-y-[1px] hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_2px_4px_rgba(10,36,24,0.18),0_12px_22px_-8px_rgba(15,81,50,0.52)] active:translate-y-0 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F5132]/50 focus-visible:ring-offset-2 focus-visible:ring-offset-[#F7F7F5] dark:focus-visible:ring-offset-[#0F1114] transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] whitespace-nowrap cursor-pointer"
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/20 to-transparent animate-btn-sheen"
                />
                <span className="relative z-10">List Your Car — ₹50</span>
                <ArrowRight className="relative z-10 w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-1" />
              </button>
              <button
                type="button"
                onClick={onBrowseCars}
                className="group relative overflow-hidden inline-flex items-center justify-center gap-1 sm:gap-2 h-11 sm:h-12 px-2.5 sm:px-5 rounded-xl text-[12px] sm:text-sm font-semibold tracking-[-0.01em] text-[#000000] bg-[#ffffff] border border-[#000000] shadow-[inset_0_1px_0_rgba(255,255,255,0.26),0_1px_2px_rgba(10,32,76,0.16),0_8px_18px_-8px_rgba(11,96,214,0.48)] hover:-translate-y-[1px] hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.32),0_2px_4px_rgba(10,32,76,0.18),0_12px_22px_-8px_rgba(11,96,214,0.56)] active:translate-y-0 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B60D6]/50 focus-visible:ring-offset-2 focus-visible:ring-offset-[#F7F7F5] dark:focus-visible:ring-offset-[#0F1114] transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] whitespace-nowrap cursor-pointer"
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/20 to-transparent animate-btn-sheen"
                />
                <span className="relative z-10">Browse Cars</span>
                <ArrowRight className="relative z-10 w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-1" />
              </button>
            </div>
          </div>

          <div className="lg:col-span-7 flex justify-center lg:justify-end">
            <div className="relative w-full max-w-[340px] sm:max-w-[520px] lg:max-w-[620px] aspect-[3/2] overflow-hidden rounded-xl bg-[#141517]">
              <img
                src="/assets/aistudio/IMG_20261231_171724_cd0bf1ee.png"
                alt="Motor Swap mechanic handing car keys to a smiling buyer with his cheering family beside a blue sports car with a red bow"
                className="w-full h-full object-cover object-center"
              />
            </div>
          </div>
        </div>

        {/* 2-column flat-fee strip below hero */}
        <div className="mt-10 pt-8 border-t border-[#E3E2DD] dark:border-[#2A2F37] grid grid-cols-2 max-w-md gap-6 lg:gap-12">
          <div>
            <p className="font-mono text-2xl font-semibold text-[#141517] dark:text-[#F2F3F5] tabular-nums">₹50</p>
            <p className="mt-1 text-sm text-[#52565E] dark:text-[#B1B6C0]">Flat seller listing fee</p>
          </div>
          <div>
            <p className="font-mono text-2xl font-semibold text-[#141517] dark:text-[#F2F3F5] tabular-nums">0%</p>
            <p className="mt-1 text-sm text-[#52565E] dark:text-[#B1B6C0]">Commission on final sale</p>
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section id="how-it-works" className="max-w-[1200px] mx-auto px-6 lg:px-8 py-16 border-t border-[#E3E2DD] dark:border-[#2A2F37]">
        <div className="max-w-xl">
          <h2 className="font-display text-3xl font-bold tracking-tight text-[#141517] dark:text-[#F2F3F5]">
            How Selling Works
          </h2>
          <p className="mt-2 text-sm text-[#52565E] dark:text-[#B1B6C0]">
            Three straightforward steps from listing your car to closing a direct sale with the buyer.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-8 lg:gap-12">
          <div className="pt-5 border-t border-[#141517] dark:border-[#D4D7DD]">
            <p className="font-mono text-xs font-medium text-[#0F5132] dark:text-[#57C28D]">01. Details</p>
            <h3 className="mt-2 font-display text-xl font-semibold text-[#141517] dark:text-[#F2F3F5]">
              Post your car specs
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#52565E] dark:text-[#B1B6C0]">
              Enter model year, kilometers driven, fuel type, ownership history, asking price, and upload a photo (auto-compressed to 20 KB or less).
            </p>
          </div>
          <div className="pt-5 border-t border-[#141517] dark:border-[#D4D7DD]">
            <p className="font-mono text-xs font-medium text-[#0F5132] dark:text-[#57C28D]">02. Flat Fee</p>
            <h3 className="mt-2 font-display text-xl font-semibold text-[#141517] dark:text-[#F2F3F5]">
              Pay ₹50 once
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#52565E] dark:text-[#B1B6C0]">
              Complete the single {formatINR(LISTING_FEE_INR)} seller listing charge via Google Pay. Receive an instant receipt inside your dashboard.
            </p>
          </div>
          <div className="pt-5 border-t border-[#141517] dark:border-[#D4D7DD]">
            <p className="font-mono text-xs font-medium text-[#0F5132] dark:text-[#57C28D]">03. Direct Sale</p>
            <h3 className="mt-2 font-display text-xl font-semibold text-[#141517] dark:text-[#F2F3F5]">
              Keep 100% of the sale
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#52565E] dark:text-[#B1B6C0]">
              Edit your ad, track pending reviews, and respond to buyer inquiries directly from the Seller Dashboard with zero brokerage fees.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
