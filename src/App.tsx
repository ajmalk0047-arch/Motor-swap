import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import {
  AppDataState,
  AppView,
  CarListing,
  ListingStatus,
  PaymentConfig,
  PaymentMethod,
  PaymentRecord,
  ScamReport,
  ScamReportReason,
  SellerAccount,
} from './types';
import { LISTING_FEE_INR, generateId, generateReceiptId } from './lib/format';
import { loadAppState, saveAppState } from './lib/storage';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { MarketplaceView } from './components/MarketplaceView';
import { CarsPage } from './components/CarsPage';
import { SellerDashboard } from './components/SellerDashboard';
import { SellerAuthView } from './components/SellerAuthView';
import { AdminPortal } from './components/AdminPortal';
import { CarDetailModal } from './components/CarDetailModal';
import { PostCarModal } from './components/PostCarModal';
import { FeeCheckoutModal } from './components/FeeCheckoutModal';
import { ReceiptModal } from './components/ReceiptModal';

function getViewFromHash(): AppView {
  const hash = window.location.hash.replace(/^#\/?/, '').split('?')[0];
  if (hash === 'cars') return 'cars';
  if (hash === 'dashboard') return 'dashboard';
  if (hash === 'seller-login') return 'seller_login';
  if (hash === 'admin') return 'admin_portal';
  return 'home';
}

function getHashForView(view: AppView): string {
  switch (view) {
    case 'cars':
      return '#/cars';
    case 'dashboard':
      return '#/dashboard';
    case 'seller_login':
      return '#/seller-login';
    case 'admin_portal':
      return '#/admin';
    case 'home':
    default:
      return '#/';
  }
}

export default function App() {
  const [data, setData] = useState<AppDataState>(() => loadAppState());
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      return window.localStorage.getItem('motorswap_theme') === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });
  const [activeView, setActiveView] = useState<AppView>(() => {
    const initial = getViewFromHash();
    if (initial === 'dashboard' || initial === 'admin_portal') {
      const saved = loadAppState();
      const seller = saved.sellers.find((s) => s.id === saved.currentSellerId);
      if (!seller || seller.status === 'banned') return 'seller_login';
    }
    return initial;
  });
  const [authRedirectNotice, setAuthRedirectNotice] = useState<string | null>(null);
  const [openSellAfterLogin, setOpenSellAfterLogin] = useState(false);

  const [selectedCar, setSelectedCar] = useState<CarListing | null>(null);
  const [isPostModalOpen, setIsPostModalOpen] = useState(false);
  const [editingCar, setEditingCar] = useState<CarListing | null>(null);
  const [checkoutCar, setCheckoutCar] = useState<CarListing | null>(null);
  const [activeReceipt, setActiveReceipt] = useState<PaymentRecord | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    saveAppState(data);
  }, [data]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      window.localStorage.setItem('motorswap_theme', theme);
    } catch {
      // Ignore storage errors gracefully
    }
  }, [theme]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 4000);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  useEffect(() => {
    const onHashChange = () => {
      const next = getViewFromHash();
      if ((next === 'dashboard' || next === 'admin_portal') && !data.currentSellerId) {
        setAuthRedirectNotice('Sign in through Seller Sign In to access your account.');
        setActiveView('seller_login');
        return;
      }
      setActiveView(next);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [data.currentSellerId]);

  useEffect(() => {
    const expectedHash = getHashForView(activeView);
    if (window.location.hash !== expectedHash) {
      window.history.replaceState(null, '', expectedHash);
    }
  }, [activeView]);

  const currentSeller = useMemo(() => {
    if (!data.currentSellerId) return null;
    const found = data.sellers.find((s) => s.id === data.currentSellerId);
    if (!found || found.status === 'banned') return null;
    return found;
  }, [data.currentSellerId, data.sellers]);

  // Hide unpaid listings and listings belonging to banned sellers from the public marketplace
  const visibleMarketplaceListings = useMemo(() => {
    const bannedSellerIds = new Set(
      data.sellers.filter((s) => s.status === 'banned').map((s) => s.id)
    );
    return data.listings.filter(
      (car) => car.feePaid && car.status === 'active' && !bannedSellerIds.has(car.sellerId)
    );
  }, [data.listings, data.sellers]);

  const showToast = (msg: string) => setToastMessage(msg);

  const handleNavigate = (view: AppView, sectionId?: string) => {
    if ((view === 'dashboard' || view === 'admin_portal') && !currentSeller) {
      setAuthRedirectNotice('Sign in through Seller Sign In to access your account.');
      setOpenSellAfterLogin(false);
      setActiveView('seller_login');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setAuthRedirectNotice(null);
    setActiveView(view);
    if (sectionId) {
      window.setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleAuthenticated = (seller: SellerAccount) => {
    setData((prev) => ({ ...prev, currentSellerId: seller.id }));
    setAuthRedirectNotice(null);
    setActiveView('dashboard');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (openSellAfterLogin) {
      setOpenSellAfterLogin(false);
      setEditingCar(null);
      setIsPostModalOpen(true);
    }
    showToast(`Signed in as ${seller.fullName}.`);
  };

  const handleAdminAuthenticated = (account: SellerAccount) => {
    setData((prev) => ({ ...prev, currentSellerId: account.id }));
    setAuthRedirectNotice(null);
    setActiveView('admin_portal');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    showToast(`Signed in to Admin Portal as ${account.fullName}.`);
  };

  const handleRegisterSeller = (newSeller: SellerAccount) => {
    setData((prev) => ({
      ...prev,
      sellers: [newSeller, ...prev.sellers],
      currentSellerId: newSeller.id,
    }));
    setAuthRedirectNotice(null);
    setActiveView('dashboard');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (openSellAfterLogin) {
      setOpenSellAfterLogin(false);
      setEditingCar(null);
      setIsPostModalOpen(true);
    }
    showToast('Verified seller account created.');
  };

  const handleSignOut = () => {
    setData((prev) => ({ ...prev, currentSellerId: null }));
    setActiveView('home');
    setIsPostModalOpen(false);
    setEditingCar(null);
    setCheckoutCar(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    showToast('Signed out of seller account.');
  };

  const handleSelectCar = (car: CarListing) => {
    setSelectedCar(car);
    setData((prev) => ({
      ...prev,
      listings: prev.listings.map((item) =>
        item.id === car.id ? { ...item, viewsCount: item.viewsCount + 1 } : item
      ),
    }));
  };

  const handleOpenCreateModal = () => {
    if (!currentSeller) {
      setAuthRedirectNotice('Please sign in or register as a verified seller to post your car for ₹50.');
      setOpenSellAfterLogin(true);
      setActiveView('seller_login');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setEditingCar(null);
    setIsPostModalOpen(true);
  };

  const handleOpenEditModal = (car: CarListing) => {
    setEditingCar(car);
    setIsPostModalOpen(true);
  };

  const handleCreateListing = (
    payload: Omit<
      CarListing,
      'id' | 'sellerId' | 'title' | 'status' | 'feePaid' | 'feeReceiptId' | 'viewsCount' | 'createdAt' | 'updatedAt'
    >,
    options: {
      paymentMethod: PaymentMethod;
      paymentReference: string;
      publishImmediately: boolean;
    }
  ) => {
    if (!currentSeller) return;
    const cleanRef = options.paymentReference.trim();
    const isUpi = /^[^\s@]+@[^\s@]+$/.test(cleanRef);
    const isUtr = /^[A-Za-z0-9-]{8,30}$/.test(cleanRef);
    if (!isUpi && !isUtr) {
      showToast('A valid ₹50 Google Pay UTR or UPI reference is required before posting.');
      return;
    }

    const now = new Date().toISOString();
    const carId = generateId('car');
    const title = [payload.make, payload.model, payload.variant].filter(Boolean).join(' ').trim();
    const receiptId = generateReceiptId();
    const status: ListingStatus = 'pending_review';

    const newCar: CarListing = {
      ...payload,
      id: carId,
      sellerId: currentSeller.id,
      title,
      status,
      feePaid: true,
      feeReceiptId: receiptId,
      viewsCount: 0,
      createdAt: now,
      updatedAt: now,
    };

    const newPayment: PaymentRecord = {
      id: generateId('pay'),
      receiptId,
      listingId: carId,
      listingTitle: title,
      sellerId: currentSeller.id,
      amount: LISTING_FEE_INR,
      currency: 'INR',
      method: options.paymentMethod,
      reference: cleanRef,
      status: 'paid',
      paidAt: now,
      note: 'Flat listing charge — pending admin approval',
    };

    setData((prev) => ({
      ...prev,
      listings: [newCar, ...prev.listings],
      payments: [newPayment, ...prev.payments],
    }));

    setIsPostModalOpen(false);
    setEditingCar(null);
    setActiveView('dashboard');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setActiveReceipt(newPayment);
    showToast('Payment proof submitted! Your car is in Pending Review until approved by the admin.');
  };

  const handleSaveEdit = (
    carId: string,
    payload: Omit<
      CarListing,
      'id' | 'sellerId' | 'title' | 'status' | 'feePaid' | 'feeReceiptId' | 'viewsCount' | 'createdAt' | 'updatedAt'
    >
  ) => {
    const title = [payload.make, payload.model, payload.variant].filter(Boolean).join(' ').trim();
    const now = new Date().toISOString();

    setData((prev) => ({
      ...prev,
      listings: prev.listings.map((item) =>
        item.id === carId ? { ...item, ...payload, title, updatedAt: now } : item
      ),
      payments: prev.payments.map((p) => (p.listingId === carId ? { ...p, listingTitle: title } : p)),
    }));

    setIsPostModalOpen(false);
    setEditingCar(null);
    showToast('Listing updated successfully.');
  };

  const handleDeleteCar = (carId: string) => {
    setData((prev) => ({
      ...prev,
      listings: prev.listings.filter((item) => item.id !== carId),
    }));
    if (selectedCar?.id === carId) setSelectedCar(null);
    showToast('Car listing deleted.');
  };

  const handleConfirmPendingPayment = (
    car: CarListing,
    method: PaymentMethod,
    reference: string,
    publishNow: boolean
  ) => {
    const cleanRef = reference.trim();
    const isUpi = /^[^\s@]+@[^\s@]+$/.test(cleanRef);
    const isUtr = /^[A-Za-z0-9-]{8,30}$/.test(cleanRef);
    if (!isUpi && !isUtr) {
      showToast('A valid ₹50 Google Pay UTR or UPI reference is required.');
      return;
    }
    const now = new Date().toISOString();
    const receiptId = generateReceiptId();
    const nextStatus: ListingStatus = 'pending_review';

    const newPayment: PaymentRecord = {
      id: generateId('pay'),
      receiptId,
      listingId: car.id,
      listingTitle: car.title,
      sellerId: car.sellerId,
      amount: LISTING_FEE_INR,
      currency: 'INR',
      method,
      reference: cleanRef,
      status: 'paid',
      paidAt: now,
      note: 'Flat listing charge — pending admin approval',
    };

    setData((prev) => ({
      ...prev,
      listings: prev.listings.map((item) =>
        item.id === car.id
          ? { ...item, feePaid: true, feeReceiptId: receiptId, status: nextStatus, updatedAt: now }
          : item
      ),
      payments: [newPayment, ...prev.payments],
    }));

    setCheckoutCar(null);
    setActiveReceipt(newPayment);
    showToast('Payment proof submitted! Your car is in Pending Review until approved by the admin.');
  };

  const handleUpdateStatus = (carId: string, status: ListingStatus) => {
    const target = data.listings.find((item) => item.id === carId);
    if (!target) return;
    if ((status === 'active' || status === 'pending_review') && !target.feePaid) {
      setCheckoutCar(target);
      showToast('Please pay the ₹50 listing fee before publishing this car.');
      return;
    }
    if (status === 'active' && target.status === 'pending_review' && currentSeller?.role !== 'admin') {
      showToast('Only the admin can approve a pending listing after verifying the ₹50 payment.');
      return;
    }

    const now = new Date().toISOString();
    setData((prev) => ({
      ...prev,
      listings: prev.listings.map((item) =>
        item.id === carId ? { ...item, status, updatedAt: now } : item
      ),
    }));
    showToast(
      status === 'active'
        ? 'Listing approved and now live on Browse Cars.'
        : status === 'sold'
          ? 'Listing marked as sold.'
          : 'Listing status updated.'
    );
  };

  const handleSubmitInquiry = (
    car: CarListing,
    buyerName: string,
    buyerPhone: string,
    message: string
  ) => {
    const inquiry = {
      id: generateId('inq'),
      listingId: car.id,
      listingTitle: car.title,
      buyerName,
      buyerPhone,
      message,
      createdAt: new Date().toISOString(),
      resolved: false,
    };
    setData((prev) => ({
      ...prev,
      inquiries: [inquiry, ...prev.inquiries],
    }));
    showToast('Inquiry sent to the seller.');
  };

  const handleToggleInquiryResolved = (inquiryId: string) => {
    setData((prev) => ({
      ...prev,
      inquiries: prev.inquiries.map((inq) =>
        inq.id === inquiryId ? { ...inq, resolved: !inq.resolved } : inq
      ),
    }));
  };

  const handleSubmitReport = (
    car: CarListing,
    reporterName: string,
    reporterPhone: string,
    reason: ScamReportReason,
    details: string
  ) => {
    const report: ScamReport = {
      id: generateId('rep'),
      listingId: car.id,
      listingTitle: car.title,
      sellerId: car.sellerId,
      sellerName: car.sellerName,
      reporterName,
      reporterPhone,
      reason,
      details,
      status: 'open',
      createdAt: new Date().toISOString(),
    };

    setData((prev) => ({
      ...prev,
      reports: [report, ...prev.reports],
      sellers: prev.sellers.map((s) =>
        s.id === car.sellerId && s.status === 'active' ? { ...s, status: 'flagged' } : s
      ),
    }));
    showToast('Scam report submitted for Trust & Safety review.');
  };

  const handleBanSeller = (sellerId: string, reason: string) => {
    if (currentSeller?.role !== 'admin') return;
    const now = new Date().toISOString();
    setData((prev) => ({
      ...prev,
      sellers: prev.sellers.map((s) =>
        s.id === sellerId ? { ...s, status: 'banned', banReason: reason, bannedAt: now } : s
      ),
      reports: prev.reports.map((r) =>
        r.sellerId === sellerId && r.status === 'open' ? { ...r, status: 'action_taken' } : r
      ),
    }));
    showToast('Seller banned and their ads are now hidden from the marketplace.');
  };

  const handleRestoreSeller = (sellerId: string) => {
    if (currentSeller?.role !== 'admin') return;
    setData((prev) => ({
      ...prev,
      sellers: prev.sellers.map((s) =>
        s.id === sellerId
          ? { ...s, status: 'active', banReason: undefined, bannedAt: undefined }
          : s
      ),
    }));
    showToast('Seller account restored.');
  };

  const handleUpdateReportStatus = (reportId: string, status: ScamReport['status']) => {
    if (currentSeller?.role !== 'admin') return;
    setData((prev) => ({
      ...prev,
      reports: prev.reports.map((r) => (r.id === reportId ? { ...r, status } : r)),
    }));
    showToast('Report status updated.');
  };

  const handleRejectListing = (carId: string) => {
    if (currentSeller?.role !== 'admin') return;
    const now = new Date().toISOString();
    setData((prev) => ({
      ...prev,
      listings: prev.listings.map((item) =>
        item.id === carId
          ? { ...item, status: 'pending_payment' as ListingStatus, feePaid: false, updatedAt: now }
          : item
      ),
    }));
    showToast('Listing removed from display and sent back for valid ₹50 payment proof.');
  };

  const handleCreateAdmin = (account: SellerAccount) => {
    if (currentSeller?.role !== 'admin') return;
    setData((prev) => ({
      ...prev,
      sellers: [account, ...prev.sellers],
    }));
    showToast(`Administrator ${account.fullName} added.`);
  };

  const handlePromoteToAdmin = (sellerId: string) => {
    if (currentSeller?.role !== 'admin') return;
    setData((prev) => ({
      ...prev,
      sellers: prev.sellers.map((s) => (s.id === sellerId ? { ...s, role: 'admin' } : s)),
    }));
    showToast('Member promoted to administrator.');
  };

  const handleDemoteAdmin = (sellerId: string) => {
    if (currentSeller?.role !== 'admin') return;
    const target = data.sellers.find((s) => s.id === sellerId);
    if (!target) return;
    if (target.email.toLowerCase() === 'ajmalk0047@gmail.com' || target.id === currentSeller.id) {
      showToast('The primary owner and your current session cannot be demoted.');
      return;
    }
    setData((prev) => ({
      ...prev,
      sellers: prev.sellers.map((s) => (s.id === sellerId ? { ...s, role: 'seller' } : s)),
    }));
    showToast('Administrator privileges removed.');
  };

  const handleChangePassword = (passwordSalt: string, passwordHash: string) => {
    if (!currentSeller) return;
    setData((prev) => ({
      ...prev,
      sellers: prev.sellers.map((s) =>
        s.id === currentSeller.id ? { ...s, passwordSalt, passwordHash } : s
      ),
    }));
    showToast('Password updated successfully.');
  };

  const handleSavePaymentConfig = (next: PaymentConfig) => {
    if (currentSeller?.role !== 'admin') return;
    setData((prev) => ({
      ...prev,
      paymentConfig: next,
    }));
    showToast(
      next.upiId || next.qrImageUrl
        ? 'Google Pay QR settings updated.'
        : 'Google Pay QR settings cleared.'
    );
  };

  const receiptSellerName = useMemo(() => {
    if (!activeReceipt) return undefined;
    return data.sellers.find((s) => s.id === activeReceipt.sellerId)?.fullName;
  }, [activeReceipt, data.sellers]);

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F7F5] dark:bg-[#0F1114] text-[#141517] dark:text-[#F2F3F5] transition-colors duration-200">
      <Header
        activeView={activeView}
        currentSeller={currentSeller}
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        onNavigate={handleNavigate}
        onOpenSellModal={handleOpenCreateModal}
      />

      <main className="flex-1">
        {activeView === 'home' && (
          <MarketplaceView
            onOpenSellModal={handleOpenCreateModal}
            onBrowseCars={() => handleNavigate('cars')}
          />
        )}

        {activeView === 'cars' && (
          <CarsPage
            listings={visibleMarketplaceListings}
            onSelectCar={handleSelectCar}
            onOpenSellModal={handleOpenCreateModal}
            onOpenDashboard={() => handleNavigate('dashboard')}
            onBackHome={() => handleNavigate('home')}
          />
        )}

        {activeView === 'seller_login' && (
          <SellerAuthView
            sellers={data.sellers}
            redirectNotice={authRedirectNotice}
            onAuthenticated={handleAuthenticated}
            onRegisterSeller={handleRegisterSeller}
            onBackToMarketplace={() => handleNavigate('cars')}
          />
        )}

        {activeView === 'admin_portal' && (
          <AdminPortal
            currentSeller={currentSeller}
            sellers={data.sellers}
            listings={data.listings}
            payments={data.payments}
            reports={data.reports}
            paymentConfig={data.paymentConfig}
            onAdminAuthenticated={handleAdminAuthenticated}
            onCreateAdmin={handleCreateAdmin}
            onPromoteToAdmin={handlePromoteToAdmin}
            onDemoteAdmin={handleDemoteAdmin}
            onApproveListing={(carId) => handleUpdateStatus(carId, 'active')}
            onRejectListing={handleRejectListing}
            onBanSeller={handleBanSeller}
            onRestoreSeller={handleRestoreSeller}
            onUpdateReportStatus={handleUpdateReportStatus}
            onSavePaymentConfig={handleSavePaymentConfig}
            onChangePassword={handleChangePassword}
            onViewReceipt={(payment) => setActiveReceipt(payment)}
            onViewCarDetails={handleSelectCar}
            onOpenSellerDashboard={() => handleNavigate('dashboard')}
            onOpenSellerLogin={() => handleNavigate('seller_login')}
            onSignOut={handleSignOut}
          />
        )}

        {activeView === 'dashboard' && currentSeller && (
          <SellerDashboard
            currentSeller={currentSeller}
            sellers={data.sellers}
            reports={data.reports}
            listings={data.listings}
            payments={data.payments}
            inquiries={data.inquiries}
            paymentConfig={data.paymentConfig}
            onSavePaymentConfig={handleSavePaymentConfig}
            onChangePassword={handleChangePassword}
            onOpenAdminPortal={() => handleNavigate('admin_portal')}
            onSignOut={handleSignOut}
            onOpenSellModal={handleOpenCreateModal}
            onEditCar={handleOpenEditModal}
            onDeleteCar={handleDeleteCar}
            onPayFeeForCar={(car) => setCheckoutCar(car)}
            onUpdateStatus={handleUpdateStatus}
            onViewReceipt={(payment) => setActiveReceipt(payment)}
            onToggleInquiryResolved={handleToggleInquiryResolved}
            onViewCarDetails={handleSelectCar}
            onBanSeller={handleBanSeller}
            onRestoreSeller={handleRestoreSeller}
            onUpdateReportStatus={handleUpdateReportStatus}
          />
        )}
      </main>

      <Footer onNavigate={handleNavigate} onOpenSellModal={handleOpenCreateModal} />

      {selectedCar && (
        <CarDetailModal
          car={selectedCar}
          onClose={() => setSelectedCar(null)}
          onSubmitInquiry={handleSubmitInquiry}
          onSubmitReport={handleSubmitReport}
        />
      )}

      {isPostModalOpen && currentSeller && (
        <PostCarModal
          currentSeller={currentSeller}
          paymentConfig={data.paymentConfig}
          editingCar={editingCar}
          onClose={() => {
            setIsPostModalOpen(false);
            setEditingCar(null);
          }}
          onSaveEdit={handleSaveEdit}
          onCreateListing={handleCreateListing}
        />
      )}

      {checkoutCar && (
        <FeeCheckoutModal
          car={checkoutCar}
          paymentConfig={data.paymentConfig}
          onClose={() => setCheckoutCar(null)}
          onConfirmPayment={handleConfirmPendingPayment}
        />
      )}

      {activeReceipt && (
        <ReceiptModal
          payment={activeReceipt}
          sellerName={receiptSellerName}
          onClose={() => setActiveReceipt(null)}
        />
      )}

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 bg-[#141517] text-white px-4 py-3 rounded-lg dark:bg-[#23272F] dark:text-[#F2F3F5] dark:border dark:border-[#343B46] shadow-lg flex items-center gap-2.5 text-sm max-w-[92vw]"
        >
          <CheckCircle2 className="w-4 h-4 text-[#6FCF97] shrink-0" />
          <span className="truncate">{toastMessage}</span>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            className="text-[#9FA3AD] hover:text-white ml-1 cursor-pointer shrink-0"
            aria-label="Dismiss notification"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
