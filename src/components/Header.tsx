import { useState } from 'react';
import { Menu, Moon, Sun, X } from 'lucide-react';
import { AppView, SellerAccount } from '../types';

interface HeaderProps {
  activeView: AppView;
  currentSeller: SellerAccount | null;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onNavigate: (view: AppView, sectionId?: string) => void;
  onOpenSellModal: () => void;
}

export function Header({
  activeView,
  currentSeller,
  theme,
  onToggleTheme,
  onNavigate,
  onOpenSellModal,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNavClick = (view: AppView, sectionId?: string) => {
    setMobileMenuOpen(false);
    onNavigate(view, sectionId);
  };

  const sellerNavLabel = currentSeller
    ? currentSeller.role === 'admin'
      ? 'Admin Dashboard'
      : 'Seller Dashboard'
    : 'Seller Login';
  const sellerNavTarget: AppView = currentSeller ? 'dashboard' : 'seller_login';

  return (
    <header className="sticky top-0 z-40 bg-[#F7F7F5]/95 dark:bg-[#0F1114]/95 backdrop-blur-sm border-b border-[#E3E2DD] dark:border-[#2A2F37]">
      <div className="max-w-[1200px] mx-auto px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand logo & wordmark */}
        <button
          type="button"
          onClick={() => handleNavClick('home')}
          className="inline-flex items-center gap-2.5 font-display text-xl font-bold tracking-tight text-[#141517] dark:text-[#F2F3F5] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <img
            src="/assets/aistudio/IMG_20261231_163827_78c535de.png"
            alt="Motor Swap logo"
            className="w-10 h-10 rounded-lg object-cover shrink-0 border border-[#E3E2DD] dark:border-[#2A2F37]"
          />
          <span>Motor Swap</span>
        </button>

        {/* Zone 2: Clean single-line text navigation links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#52565E] dark:text-[#B1B6C0]" aria-label="Primary">
          <button
            type="button"
            onClick={() => handleNavClick('cars')}
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
              activeView === 'cars'
                ? 'border-[#141517] text-[#141517] dark:border-[#F2F3F5] dark:text-[#F2F3F5]'
                : 'border-transparent hover:text-[#141517] hover:border-[#C9C7C0] dark:hover:text-[#F2F3F5] dark:hover:border-[#3E4550]'
            }`}
          >
            Browse Cars
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('home', 'how-it-works')}
            className="whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent hover:text-[#141517] hover:border-[#C9C7C0] dark:hover:text-[#F2F3F5] dark:hover:border-[#3E4550] transition-colors cursor-pointer"
          >
            How It Works
          </button>
          <button
            type="button"
            onClick={() => handleNavClick(sellerNavTarget)}
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
              activeView === 'dashboard' || activeView === 'seller_login'
                ? 'border-[#141517] text-[#141517] dark:border-[#F2F3F5] dark:text-[#F2F3F5]'
                : 'border-transparent hover:text-[#141517] hover:border-[#C9C7C0] dark:hover:text-[#F2F3F5] dark:hover:border-[#3E4550]'
            }`}
          >
            {sellerNavLabel}
          </button>
        </nav>

        {/* Zone 3: Primary action + compact theme toggle */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onToggleTheme}
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-[#E3E2DD] dark:border-[#2A2F37] bg-[#FFFFFF] dark:bg-[#171A1F] text-[#141517] dark:text-[#F2F3F5] hover:bg-[#EFEEEA] dark:hover:bg-[#22262D] transition-colors cursor-pointer shrink-0"
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onOpenSellModal();
            }}
            className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-sm font-medium text-white bg-[#141517] hover:bg-[#2A2C30] dark:bg-[#F2F3F5] dark:text-[#0F1114] dark:hover:bg-[#DFE2E7] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Sell Your Car
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg text-[#141517] dark:text-[#F2F3F5] hover:bg-[#EFEEEA] dark:hover:bg-[#22262D] transition-colors"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="md:hidden border-t border-[#E3E2DD] dark:border-[#2A2F37] bg-[#FFFFFF] dark:bg-[#171A1F] px-6 py-4 space-y-2">
          <button
            type="button"
            onClick={() => handleNavClick('cars')}
            className="block w-full text-left py-2.5 text-sm font-medium text-[#141517] dark:text-[#F2F3F5] whitespace-nowrap"
          >
            Browse Cars
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('home', 'how-it-works')}
            className="block w-full text-left py-2.5 text-sm font-medium text-[#141517] dark:text-[#F2F3F5] whitespace-nowrap"
          >
            How It Works
          </button>
          <button
            type="button"
            onClick={() => handleNavClick(sellerNavTarget)}
            className="block w-full text-left py-2.5 text-sm font-medium text-[#141517] dark:text-[#F2F3F5] whitespace-nowrap"
          >
            {sellerNavLabel}
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onOpenSellModal();
            }}
            className="w-full mt-2 py-2.5 px-4 text-sm font-medium text-white bg-[#141517] dark:bg-[#F2F3F5] dark:text-[#0F1114] rounded-lg whitespace-nowrap"
          >
            Sell Your Car — ₹50
          </button>
        </div>
      )}
    </header>
  );
}
