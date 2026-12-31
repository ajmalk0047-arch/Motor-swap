import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Download,
  Edit3,
  Plus,
  Receipt,
  Search,
  Trash2,
  AlertCircle,
  MessageSquare,
  LogOut,
  ShieldAlert,
  ShieldCheck,
  QrCode,
  Lock,
} from 'lucide-react';
import {
  BuyerInquiry,
  CarListing,
  ListingStatus,
  PaymentConfig,
  PaymentRecord,
  ScamReport,
  SellerAccount,
} from '../types';
import {
  LISTING_FEE_INR,
  csvEscape,
  formatDateTime,
  formatINR,
  formatNumberIN,
  formatShortDate,
  getStatusLabel,
} from '../lib/format';
import { CarImage } from './CarImage';
import { AdminModerationView } from './AdminModerationView';
import { AdminPaymentSettings } from './AdminPaymentSettings';
import { ChangePasswordCard } from './ChangePasswordCard';

interface SellerDashboardProps {
  currentSeller: SellerAccount;
  sellers: SellerAccount[];
  reports: ScamReport[];
  listings: CarListing[];
  payments: PaymentRecord[];
  inquiries: BuyerInquiry[];
  paymentConfig: PaymentConfig;
  onSavePaymentConfig: (next: PaymentConfig) => void;
  onChangePassword: (passwordSalt: string, passwordHash: string) => void;
  onOpenAdminPortal?: () => void;
  onSignOut: () => void;
  onOpenSellModal: () => void;
  onEditCar: (car: CarListing) => void;
  onDeleteCar: (carId: string) => void;
  onPayFeeForCar: (car: CarListing) => void;
  onUpdateStatus: (carId: string, status: ListingStatus) => void;
  onViewReceipt: (payment: PaymentRecord) => void;
  onToggleInquiryResolved: (inquiryId: string) => void;
  onViewCarDetails: (car: CarListing) => void;
  onBanSeller: (sellerId: string, reason: string) => void;
  onRestoreSeller: (sellerId: string) => void;
  onUpdateReportStatus: (reportId: string, status: ScamReport['status']) => void;
}

type DashboardTab = 'listings' | 'payments' | 'inquiries' | 'safety' | 'payment_qr' | 'security';
type ListingFilter = 'all' | 'active' | 'pending' | 'sold';

export function SellerDashboard({
  currentSeller,
  sellers,
  reports,
  listings,
  payments,
  inquiries,
  paymentConfig,
  onSavePaymentConfig,
  onChangePassword,
  onOpenAdminPortal,
  onSignOut,
  onOpenSellModal,
  onEditCar,
  onDeleteCar,
  onPayFeeForCar,
  onUpdateStatus,
  onViewReceipt,
  onToggleInquiryResolved,
  onViewCarDetails,
  onBanSeller,
  onRestoreSeller,
  onUpdateReportStatus,
}: SellerDashboardProps) {
  const isAdmin = currentSeller.role === 'admin';
  const [activeTab, setActiveTab] = useState<DashboardTab>(isAdmin ? 'safety' : 'listings');
  const [listingFilter, setListingFilter] = useState<ListingFilter>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [confirmDeleteCar, setConfirmDeleteCar] = useState<CarListing | null>(null);

  const myListings = useMemo(
    () =>
      isAdmin
        ? listings
        : listings.filter((car) => car.sellerId === currentSeller.id),
    [listings, currentSeller.id, isAdmin]
  );

  const myListingIds = useMemo(() => new Set(myListings.map((c) => c.id)), [myListings]);

  const myPayments = useMemo(
    () =>
      payments
        .filter((p) => (isAdmin ? true : p.sellerId === currentSeller.id))
        .sort((a, b) => new Date(b.paidAt).getTime() - new Date(a.paidAt).getTime()),
    [payments, currentSeller.id, isAdmin]
  );

  const openReportCount = useMemo(
    () => reports.filter((r) => r.status === 'open').length,
    [reports]
  );

  const myInquiries = useMemo(
    () =>
      inquiries
        .filter((inq) => myListingIds.has(inq.listingId))
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
    [inquiries, myListingIds]
  );

  const stats = useMemo(() => {
    const active = myListings.filter((c) => c.status === 'active').length;
    const pending = myListings.filter(
      (c) => c.status === 'pending_review' || c.status === 'pending_payment'
    ).length;
    const totalFees = myPayments
      .filter((p) => p.status === 'paid')
      .reduce((sum, p) => sum + p.amount, 0);
    const openInquiries = myInquiries.filter((i) => !i.resolved).length;
    return { active, pending, totalFees, openInquiries };
  }, [myListings, myPayments, myInquiries]);

  const filteredListings = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    return myListings
      .filter((car) => {
        if (listingFilter === 'active' && car.status !== 'active') return false;
        if (
          listingFilter === 'pending' &&
          car.status !== 'pending_review' &&
          car.status !== 'pending_payment'
        ) {
          return false;
        }
        if (listingFilter === 'sold' && car.status !== 'sold') return false;
        if (query) {
          const hay = `${car.title} ${car.city} ${car.fuel} ${car.registrationCode}`.toLowerCase();
          return hay.includes(query);
        }
        return true;
      })
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  }, [myListings, listingFilter, searchTerm]);

  const inquiryCountByCar = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const inq of myInquiries) {
      counts[inq.listingId] = (counts[inq.listingId] || 0) + 1;
    }
    return counts;
  }, [myInquiries]);

  const exportPaymentCsv = () => {
    const headers = ['Receipt ID', 'Date', 'Car Listed', 'Method', 'Reference', 'Amount (INR)', 'Status'];
    const rows = myPayments.map((p) =>
      [
        csvEscape(p.receiptId),
        csvEscape(formatDateTime(p.paidAt)),
        csvEscape(p.listingTitle),
        csvEscape(p.method),
        csvEscape(p.reference),
        csvEscape(p.amount.toFixed(2)),
        csvEscape(p.status),
      ].join(',')
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'motor-swap-fee-history.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  const renderStatusText = (status: ListingStatus) => {
    switch (status) {
      case 'active':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F5132] dark:text-[#57C28D]">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            Active
          </span>
        );
      case 'pending_review':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8A5300] dark:text-[#F5B94C]">
            <Clock className="w-3.5 h-3.5 shrink-0" />
            Pending Review
          </span>
        );
      case 'pending_payment':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B42318] dark:text-[#F97066]">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            Pending ₹50 Fee
          </span>
        );
      case 'sold':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#52565E] dark:text-[#B1B6C0]">
            Sold
          </span>
        );
    }
  };

  return (
    <div className="max-w-[1200px] mx-auto px-6 lg:px-8 py-10 lg:py-12">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-8 border-b border-[#E3E2DD] dark:border-[#2A2F37]">
        <div>
          <p className="text-xs font-medium text-[#6C7078] dark:text-[#8E94A0]">
            {isAdmin ? 'Admin & verified seller' : 'Verified seller'} · {currentSeller.fullName} · {currentSeller.email} · {currentSeller.phone}
          </p>
          <h1 className="mt-1 font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#141517] dark:text-[#F2F3F5]">
            {isAdmin ? 'Admin & Seller Dashboard' : 'Seller Dashboard'}
          </h1>
          <p className="mt-1.5 text-sm text-[#52565E] dark:text-[#B1B6C0]">
            {isAdmin
              ? 'Review scam reports, ban offending sellers, inspect verified records, and manage listings.'
              : 'Manage active and pending car listings, edit or delete ads, and track your flat ₹50 fee receipts.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
          {isAdmin && onOpenAdminPortal && (
            <button
              type="button"
              onClick={onOpenAdminPortal}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-[#0F5132] dark:text-[#57C28D] bg-[#E8F1EC] dark:bg-[#143024] border border-[#0F5132]/25 dark:border-[#57C28D]/25 rounded-lg hover:bg-[#D8EAE0] dark:hover:bg-[#1B3E2E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4" />
              Admin Portal
            </button>
          )}
          <button
            type="button"
            onClick={onOpenSellModal}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#0F5132] rounded-lg hover:bg-[#0B3D25] dark:bg-[#177245] dark:hover:bg-[#1D8753] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            New Car Ad (₹50)
          </button>
          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-sm font-medium text-[#52565E] dark:text-[#B1B6C0] bg-[#FFFFFF] dark:bg-[#171A1F] border border-[#E3E2DD] dark:border-[#2A2F37] rounded-lg hover:text-[#141517] dark:hover:text-[#F2F3F5] hover:bg-[#EFEEEA] dark:hover:bg-[#262B33] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </div>

      {/* 4-column Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8 py-8 border-b border-[#E3E2DD] dark:border-[#2A2F37]">
        <div>
          <p className="text-xs font-medium text-[#6C7078] dark:text-[#8E94A0]">Active Listings</p>
          <p className="mt-1 font-mono text-3xl font-semibold text-[#141517] dark:text-[#F2F3F5] tabular-nums">
            {stats.active}
          </p>
        </div>
        <div>
          <p className="text-xs font-medium text-[#6C7078] dark:text-[#8E94A0]">Pending Listings</p>
          <p className="mt-1 font-mono text-3xl font-semibold text-[#141517] dark:text-[#F2F3F5] tabular-nums">
            {stats.pending}
          </p>
        </div>
        <div>
          <p className="text-xs font-medium text-[#6C7078] dark:text-[#8E94A0]">Total ₹50 Fees Paid</p>
          <p className="mt-1 font-mono text-3xl font-semibold text-[#0F5132] dark:text-[#57C28D] tabular-nums">
            {formatINR(stats.totalFees)}
          </p>
        </div>
        <div>
          <p className="text-xs font-medium text-[#6C7078] dark:text-[#8E94A0]">Open Inquiries</p>
          <p className="mt-1 font-mono text-3xl font-semibold text-[#141517] dark:text-[#F2F3F5] tabular-nums">
            {stats.openInquiries}
          </p>
        </div>
      </div>

      {/* Primary Section Tabs */}
      <div className="pt-8 pb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div
          className="inline-flex items-center p-1 bg-[#EFEEEA] dark:bg-[#22262D] rounded-lg self-start"
          role="tablist"
          aria-label="Seller dashboard sections"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'listings'}
            onClick={() => setActiveTab('listings')}
            className={`px-4 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'listings'
                ? 'bg-[#FFFFFF] dark:bg-[#171A1F] text-[#141517] dark:text-[#F2F3F5] shadow-xs'
                : 'text-[#52565E] dark:text-[#B1B6C0] hover:text-[#141517] dark:hover:text-[#F2F3F5]'
            }`}
          >
            My Listings ({myListings.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'payments'}
            onClick={() => setActiveTab('payments')}
            className={`px-4 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'payments'
                ? 'bg-[#FFFFFF] dark:bg-[#171A1F] text-[#141517] dark:text-[#F2F3F5] shadow-xs'
                : 'text-[#52565E] dark:text-[#B1B6C0] hover:text-[#141517] dark:hover:text-[#F2F3F5]'
            }`}
          >
            ₹50 Fee History ({myPayments.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'inquiries'}
            onClick={() => setActiveTab('inquiries')}
            className={`px-4 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'inquiries'
                ? 'bg-[#FFFFFF] dark:bg-[#171A1F] text-[#141517] dark:text-[#F2F3F5] shadow-xs'
                : 'text-[#52565E] dark:text-[#B1B6C0] hover:text-[#141517] dark:hover:text-[#F2F3F5]'
            }`}
          >
            Inquiries ({myInquiries.length})
          </button>
          {isAdmin && (
            <>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'safety'}
                onClick={() => setActiveTab('safety')}
                className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'safety'
                    ? 'bg-[#FFFFFF] dark:bg-[#171A1F] text-[#B42318] dark:text-[#F97066] shadow-xs'
                    : 'text-[#B42318] dark:text-[#F97066] hover:text-[#912018]'
                }`}
              >
                <ShieldAlert className="w-3.5 h-3.5" />
                Trust &amp; Safety ({openReportCount})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'payment_qr'}
                onClick={() => setActiveTab('payment_qr')}
                className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'payment_qr'
                    ? 'bg-[#FFFFFF] dark:bg-[#171A1F] text-[#0F5132] dark:text-[#57C28D] shadow-xs'
                    : 'text-[#52565E] dark:text-[#B1B6C0] hover:text-[#141517] dark:hover:text-[#F2F3F5]'
                }`}
              >
                <QrCode className="w-3.5 h-3.5" />
                Payment QR
              </button>
            </>
          )}
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'security'}
            onClick={() => setActiveTab('security')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'security'
                ? 'bg-[#FFFFFF] dark:bg-[#171A1F] text-[#141517] dark:text-[#F2F3F5] shadow-xs'
                : 'text-[#52565E] dark:text-[#B1B6C0] hover:text-[#141517] dark:hover:text-[#F2F3F5]'
            }`}
          >
            <Lock className="w-3.5 h-3.5" />
            Password
          </button>
        </div>

        {activeTab === 'payments' && myPayments.length > 0 && (
          <button
            type="button"
            onClick={exportPaymentCsv}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-[#141517] dark:text-[#F2F3F5] bg-[#FFFFFF] dark:bg-[#171A1F] border border-[#E3E2DD] dark:border-[#2A2F37] rounded-lg hover:bg-[#EFEEEA] dark:hover:bg-[#262B33] transition-colors self-start sm:self-auto whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
        )}
      </div>

      {/* TAB 1: MY LISTINGS */}
      {activeTab === 'listings' && (
        <div className="space-y-6">
          {/* Status filter + search */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'active', label: `Active (${stats.active})` },
                  { id: 'pending', label: `Pending (${stats.pending})` },
                  {
                    id: 'sold',
                    label: `Sold (${myListings.filter((c) => c.status === 'sold').length})`,
                  },
                ] as { id: ListingFilter; label: string }[]
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setListingFilter(item.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    listingFilter === item.id
                      ? 'bg-[#141517] text-white border-[#141517] dark:bg-[#F2F3F5] dark:text-[#0F1114] dark:border-[#F2F3F5]'
                      : 'bg-[#FFFFFF] dark:bg-[#171A1F] text-[#52565E] dark:text-[#B1B6C0] border-[#E3E2DD] dark:border-[#2A2F37] hover:text-[#141517] dark:hover:text-[#F2F3F5]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <label className="relative flex items-center sm:w-64">
              <Search className="w-4 h-4 text-[#6C7078] dark:text-[#8E94A0] absolute left-3 pointer-events-none" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Filter my ads"
                className="w-full pl-9 pr-3 py-2 text-sm bg-[#FFFFFF] dark:bg-[#171A1F] border border-[#E3E2DD] dark:border-[#2A2F37] rounded-lg text-[#141517] dark:text-[#F2F3F5]"
              />
            </label>
          </div>

          {filteredListings.length === 0 ? (
            <div className="bg-[#FFFFFF] dark:bg-[#171A1F] border border-[#E3E2DD] dark:border-[#2A2F37] rounded-xl py-16 px-6 text-center">
              <h2 className="font-display text-xl font-semibold text-[#141517] dark:text-[#F2F3F5]">
                No listings in this view
              </h2>
              <p className="mt-2 text-sm text-[#52565E] dark:text-[#B1B6C0]">
                Post a new car for a flat ₹50 fee or switch the status filter above.
              </p>
              <button
                type="button"
                onClick={onOpenSellModal}
                className="mt-5 px-5 py-2.5 text-sm font-semibold text-white bg-[#0F5132] rounded-lg hover:bg-[#0B3D25] dark:bg-[#177245] dark:hover:bg-[#1D8753] transition-colors cursor-pointer"
              >
                List Your Car — ₹50
              </button>
            </div>
          ) : (
            <div className="bg-[#FFFFFF] dark:bg-[#171A1F] border border-[#E3E2DD] dark:border-[#2A2F37] rounded-xl divide-y divide-[#E3E2DD] dark:divide-[#2A2F37] overflow-hidden">
              {filteredListings.map((car) => {
                const carInquiries = inquiryCountByCar[car.id] || 0;
                const linkedPayment = myPayments.find((p) => p.receiptId === car.feeReceiptId);

                return (
                  <div
                    key={car.id}
                    className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-5"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center gap-4 min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() => onViewCarDetails(car)}
                        className="w-full sm:w-36 aspect-[4/3] rounded-lg overflow-hidden bg-[#EFEEEA] dark:bg-[#22262D] shrink-0 cursor-pointer"
                      >
                        <CarImage
                          src={car.imageUrl}
                          alt={`${car.year} ${car.title}`}
                          className="w-full h-full object-cover hover:scale-[1.03] transition-transform"
                        />
                      </button>

                      <div className="min-w-0 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                          {renderStatusText(car.status)}
                          <span className="text-xs text-[#6C7078] dark:text-[#8E94A0]" aria-hidden="true">·</span>
                          <span className="text-xs text-[#52565E] dark:text-[#B1B6C0] font-mono tabular-nums">
                            {car.feePaid ? `₹50 Paid` : `₹50 Due`}
                          </span>
                          {car.feeReceiptId && (
                            <>
                              <span className="text-xs text-[#6C7078] dark:text-[#8E94A0]" aria-hidden="true">·</span>
                              <button
                                type="button"
                                onClick={() => linkedPayment && onViewReceipt(linkedPayment)}
                                className="text-xs font-mono text-[#0F5132] dark:text-[#57C28D] hover:underline cursor-pointer tabular-nums"
                              >
                                {car.feeReceiptId}
                              </button>
                            </>
                          )}
                          {linkedPayment && car.status === 'pending_review' && (
                            <>
                              <span className="text-xs text-[#6C7078] dark:text-[#8E94A0]" aria-hidden="true">·</span>
                              <span className="text-xs font-mono text-[#8A5300] dark:text-[#F5B94C] tabular-nums">
                                Ref: {linkedPayment.reference}
                              </span>
                            </>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => onViewCarDetails(car)}
                          className="block text-left font-display text-lg font-semibold text-[#141517] dark:text-[#F2F3F5] hover:text-[#0F5132] dark:hover:text-[#6FD1A0] transition-colors cursor-pointer truncate max-w-full"
                        >
                          {car.year} {car.title}
                        </button>

                        <p className="text-xs sm:text-sm text-[#52565E] dark:text-[#B1B6C0] tabular-nums">
                          {formatNumberIN(car.mileageKm)} km · {car.fuel} · {car.transmission} · {car.city}
                        </p>

                        <p className="text-xs text-[#6C7078] dark:text-[#8E94A0] tabular-nums">
                          Updated {formatShortDate(car.updatedAt)} · {car.viewsCount} views · {carInquiries}{' '}
                          {carInquiries === 1 ? 'inquiry' : 'inquiries'}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row lg:flex-col items-start sm:items-center lg:items-end justify-between gap-3 shrink-0 border-t lg:border-t-0 pt-4 lg:pt-0 border-[#F0EFEA] dark:border-[#23272F]">
                      <p className="font-mono text-xl font-semibold text-[#141517] dark:text-[#F2F3F5] tabular-nums">
                        {formatINR(car.price)}
                      </p>

                      <div className="flex flex-wrap items-center gap-2">
                        {(car.status === 'pending_payment' || !car.feePaid) && (
                          <button
                            type="button"
                            onClick={() => onPayFeeForCar(car)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#0F5132] rounded-lg hover:bg-[#0B3D25] dark:bg-[#177245] dark:hover:bg-[#1D8753] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            Pay ₹50 & Publish
                          </button>
                        )}

                        {car.status === 'pending_review' && car.feePaid && isAdmin && (
                          <button
                            type="button"
                            onClick={() => onUpdateStatus(car.id, 'active')}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#0F5132] rounded-lg hover:bg-[#0B3D25] dark:bg-[#177245] dark:hover:bg-[#1D8753] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            Approve &amp; Go Live
                          </button>
                        )}

                        {car.status === 'pending_review' && car.feePaid && !isAdmin && (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#8A5300] dark:text-[#F5B94C] bg-[#FEF6E7] dark:bg-[#2F2411] border border-[#F5D699] dark:border-[#5E4518] rounded-lg whitespace-nowrap shrink-0">
                            <Clock className="w-3.5 h-3.5 shrink-0" />
                            Awaiting admin approval
                          </span>
                        )}

                        {car.status === 'active' && (
                          <button
                            type="button"
                            onClick={() => onUpdateStatus(car.id, 'sold')}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#141517] dark:text-[#F2F3F5] border border-[#E3E2DD] dark:border-[#2A2F37] rounded-lg hover:bg-[#EFEEEA] dark:hover:bg-[#262B33] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            Mark Sold
                          </button>
                        )}

                        {car.status === 'sold' && car.feePaid && (
                          <button
                            type="button"
                            onClick={() => onUpdateStatus(car.id, 'active')}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#0F5132] dark:text-[#57C28D] border border-[#E3E2DD] dark:border-[#2A2F37] rounded-lg hover:bg-[#E8F1EC] dark:hover:bg-[#183A2B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            Relist Active
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => onEditCar(car)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#141517] dark:text-[#F2F3F5] border border-[#E3E2DD] dark:border-[#2A2F37] rounded-lg hover:bg-[#EFEEEA] dark:hover:bg-[#262B33] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          Edit
                        </button>

                        <button
                          type="button"
                          onClick={() => setConfirmDeleteCar(car)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#B42318] dark:text-[#F97066] border border-[#E3E2DD] dark:border-[#2A2F37] rounded-lg hover:bg-[#FEF3F2] dark:hover:bg-[#3A1B1D] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          aria-label={`Delete ${car.title}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: ₹50 PAYMENT HISTORY */}
      {activeTab === 'payments' && (
        <div className="space-y-4">
          {myPayments.length === 0 ? (
            <div className="bg-[#FFFFFF] dark:bg-[#171A1F] border border-[#E3E2DD] dark:border-[#2A2F37] rounded-xl py-16 px-6 text-center">
              <h2 className="font-display text-xl font-semibold text-[#141517] dark:text-[#F2F3F5]">
                No fee payments yet
              </h2>
              <p className="mt-2 text-sm text-[#52565E] dark:text-[#B1B6C0]">
                Every flat {formatINR(LISTING_FEE_INR)} seller listing charge will appear here with a printable receipt.
              </p>
            </div>
          ) : (
            <div className="bg-[#FFFFFF] dark:bg-[#171A1F] border border-[#E3E2DD] dark:border-[#2A2F37] rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#E3E2DD] dark:border-[#2A2F37] bg-[#F7F7F5] dark:bg-[#0F1114] text-xs font-medium text-[#52565E] dark:text-[#B1B6C0]">
                      <th className="py-3.5 px-5 whitespace-nowrap">Receipt ID</th>
                      <th className="py-3.5 px-5 whitespace-nowrap">Date</th>
                      <th className="py-3.5 px-5 whitespace-nowrap">Car Listed</th>
                      <th className="py-3.5 px-5 whitespace-nowrap">Method</th>
                      <th className="py-3.5 px-5 whitespace-nowrap text-right">Amount</th>
                      <th className="py-3.5 px-5 whitespace-nowrap">Status</th>
                      <th className="py-3.5 px-5 whitespace-nowrap text-right">Receipt</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E3E2DD] dark:divide-[#2A2F37] text-sm">
                    {myPayments.map((payment) => (
                      <tr key={payment.id} className="hover:bg-[#FAFAF8] dark:hover:bg-[#1E2228] transition-colors">
                        <td className="py-4 px-5 font-mono text-xs font-medium text-[#141517] dark:text-[#F2F3F5] tabular-nums whitespace-nowrap">
                          {payment.receiptId}
                        </td>
                        <td className="py-4 px-5 text-xs text-[#52565E] dark:text-[#B1B6C0] font-mono tabular-nums whitespace-nowrap">
                          {formatShortDate(payment.paidAt)}
                        </td>
                        <td className="py-4 px-5 font-medium text-[#141517] dark:text-[#F2F3F5] min-w-[200px]">
                          {payment.listingTitle}
                        </td>
                        <td className="py-4 px-5 text-[#52565E] dark:text-[#B1B6C0] whitespace-nowrap">
                          <span>{payment.method}</span>
                          <span className="block text-xs font-mono text-[#6C7078] dark:text-[#8E94A0]">{payment.reference}</span>
                        </td>
                        <td className="py-4 px-5 text-right font-mono font-semibold text-[#141517] dark:text-[#F2F3F5] tabular-nums whitespace-nowrap">
                          {formatINR(payment.amount, true)}
                        </td>
                        <td className="py-4 px-5 whitespace-nowrap">
                          <span className="text-xs font-semibold text-[#0F5132] dark:text-[#57C28D]">
                            {payment.status === 'paid'
                              ? 'Paid'
                              : payment.status === 'refunded'
                                ? 'Refunded'
                                : 'Pending'}
                          </span>
                        </td>
                        <td className="py-4 px-5 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => onViewReceipt(payment)}
                            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0F5132] dark:text-[#57C28D] hover:underline cursor-pointer"
                          >
                            <Receipt className="w-3.5 h-3.5" />
                            View
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="border-t border-[#E3E2DD] dark:border-[#2A2F37] bg-[#F7F7F5] dark:bg-[#0F1114]">
                      <td colSpan={4} className="py-3.5 px-5 text-xs font-medium text-[#52565E] dark:text-[#B1B6C0]">
                        Total flat ₹50 listing charges paid ({myPayments.length}{' '}
                        {myPayments.length === 1 ? 'ad' : 'ads'})
                      </td>
                      <td className="py-3.5 px-5 text-right font-mono text-sm font-semibold text-[#141517] dark:text-[#F2F3F5] tabular-nums">
                        {formatINR(stats.totalFees, true)}
                      </td>
                      <td colSpan={2} />
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: BUYER INQUIRIES */}
      {activeTab === 'inquiries' && (
        <div>
          {myInquiries.length === 0 ? (
            <div className="bg-[#FFFFFF] dark:bg-[#171A1F] border border-[#E3E2DD] dark:border-[#2A2F37] rounded-xl py-16 px-6 text-center">
              <MessageSquare className="w-7 h-7 text-[#6C7078] dark:text-[#8E94A0] mx-auto mb-3 stroke-[1.5]" />
              <h2 className="font-display text-xl font-semibold text-[#141517] dark:text-[#F2F3F5]">
                No buyer inquiries yet
              </h2>
              <p className="mt-2 text-sm text-[#52565E] dark:text-[#B1B6C0]">
                Messages sent by buyers on your active car pages will show up here.
              </p>
            </div>
          ) : (
            <div className="bg-[#FFFFFF] dark:bg-[#171A1F] border border-[#E3E2DD] dark:border-[#2A2F37] rounded-xl divide-y divide-[#E3E2DD] dark:divide-[#2A2F37]">
              {myInquiries.map((inq) => (
                <div
                  key={inq.id}
                  className="p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
                      <span className="font-semibold text-[#141517] dark:text-[#F2F3F5]">{inq.buyerName}</span>
                      <span className="text-[#6C7078] dark:text-[#8E94A0]" aria-hidden="true">·</span>
                      <span className="font-mono text-[#52565E] dark:text-[#B1B6C0] tabular-nums">{inq.buyerPhone}</span>
                      <span className="text-[#6C7078] dark:text-[#8E94A0]" aria-hidden="true">·</span>
                      <span className="text-[#6C7078] dark:text-[#8E94A0] tabular-nums">{formatDateTime(inq.createdAt)}</span>
                    </div>
                    <p className="text-xs font-medium text-[#0F5132] dark:text-[#57C28D]">
                      For {inq.listingTitle}
                    </p>
                    <p className="text-sm text-[#52565E] dark:text-[#B1B6C0] max-w-2xl leading-relaxed">
                      {inq.message}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onToggleInquiryResolved(inq.id)}
                    className={`px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      inq.resolved
                        ? 'bg-[#E8F1EC] dark:bg-[#143024] border-[#C6DFD1] dark:border-[#245940] text-[#0F5132] dark:text-[#57C28D]'
                        : 'bg-[#FFFFFF] dark:bg-[#171A1F] border-[#E3E2DD] dark:border-[#2A2F37] text-[#141517] dark:text-[#F2F3F5] hover:bg-[#EFEEEA] dark:hover:bg-[#262B33]'
                    }`}
                  >
                    {inq.resolved ? 'Marked Contacted' : 'Mark Contacted'}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: ADMIN TRUST & SAFETY */}
      {isAdmin && activeTab === 'safety' && (
        <AdminModerationView
          sellers={sellers}
          listings={listings}
          reports={reports}
          onBanSeller={onBanSeller}
          onRestoreSeller={onRestoreSeller}
          onUpdateReportStatus={onUpdateReportStatus}
        />
      )}

      {/* TAB 5: ADMIN GOOGLE PAY QR SETTINGS */}
      {isAdmin && activeTab === 'payment_qr' && (
        <AdminPaymentSettings
          paymentConfig={paymentConfig}
          onSavePaymentConfig={onSavePaymentConfig}
        />
      )}

      {/* TAB 6: CHANGE PASSWORD */}
      {activeTab === 'security' && (
        <ChangePasswordCard
          account={currentSeller}
          onPasswordChanged={onChangePassword}
        />
      )}

      {/* In-Page Delete Confirmation Modal (no window.confirm) */}
      {confirmDeleteCar && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setConfirmDeleteCar(null);
          }}
        >
          <div className="bg-[#FFFFFF] dark:bg-[#171A1F] rounded-xl w-full max-w-md border border-[#E3E2DD] dark:border-[#2A2F37] shadow-xl p-6 space-y-5">
            <div>
              <h2 id="delete-modal-title" className="font-display text-xl font-bold text-[#141517] dark:text-[#F2F3F5]">
                Delete this car listing?
              </h2>
              <p className="mt-2 text-sm text-[#52565E] dark:text-[#B1B6C0] leading-relaxed">
                This will permanently remove{' '}
                <strong className="text-[#141517] dark:text-[#F2F3F5]">
                  {confirmDeleteCar.year} {confirmDeleteCar.title}
                </strong>{' '}
                ({getStatusLabel(confirmDeleteCar.status)}) from your dashboard and the marketplace. Past ₹50 fee receipts stay recorded in your payment history.
              </p>
            </div>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteCar(null)}
                className="px-4 py-2 text-sm font-medium text-[#52565E] dark:text-[#B1B6C0] border border-[#E3E2DD] dark:border-[#2A2F37] rounded-lg hover:bg-[#EFEEEA] dark:hover:bg-[#262B33] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteCar(confirmDeleteCar.id);
                  setConfirmDeleteCar(null);
                }}
                className="px-4 py-2 text-sm font-semibold text-white bg-[#B42318] rounded-lg hover:bg-[#912018] dark:bg-[#C93B2F] dark:hover:bg-[#B02E23] cursor-pointer"
              >
                Delete Listing
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
