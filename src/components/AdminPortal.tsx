import { FormEvent, useMemo, useState } from 'react';
import {
  AlertCircle,
  Ban,
  CarFront,
  CheckCircle2,
  Clock,
  Lock,
  LogOut,
  QrCode,
  Receipt,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  ShieldOff,
  UserPlus,
  Users,
  XCircle,
} from 'lucide-react';
import {
  CarListing,
  PaymentConfig,
  PaymentRecord,
  ScamReport,
  SellerAccount,
} from '../types';
import {
  INDIAN_CITIES,
  formatDateTime,
  formatINR,
  formatShortDate,
  generateId,
  getStatusLabel,
} from '../lib/format';
import { generateSalt, hashPassword, verifySellerPassword } from '../lib/auth';
import { CarImage } from './CarImage';
import { AdminModerationView } from './AdminModerationView';
import { AdminPaymentSettings } from './AdminPaymentSettings';
import { ChangePasswordCard } from './ChangePasswordCard';

interface AdminPortalProps {
  currentSeller: SellerAccount | null;
  sellers: SellerAccount[];
  listings: CarListing[];
  payments: PaymentRecord[];
  reports: ScamReport[];
  paymentConfig: PaymentConfig;
  onAdminAuthenticated: (account: SellerAccount) => void;
  onCreateAdmin: (account: SellerAccount) => void;
  onPromoteToAdmin: (sellerId: string) => void;
  onDemoteAdmin: (sellerId: string) => void;
  onApproveListing: (carId: string) => void;
  onRejectListing: (carId: string) => void;
  onBanSeller: (sellerId: string, reason: string) => void;
  onRestoreSeller: (sellerId: string) => void;
  onUpdateReportStatus: (reportId: string, status: ScamReport['status']) => void;
  onSavePaymentConfig: (next: PaymentConfig) => void;
  onChangePassword: (passwordSalt: string, passwordHash: string) => void;
  onViewReceipt: (payment: PaymentRecord) => void;
  onViewCarDetails: (car: CarListing) => void;
  onOpenSellerDashboard: () => void;
  onOpenSellerLogin: () => void;
  onSignOut: () => void;
}

type AdminTab = 'approvals' | 'admins' | 'payment_qr' | 'safety' | 'security';
type ApprovalFilter = 'pending_review' | 'active' | 'pending_payment' | 'all';
type MemberFilter = 'all' | 'admin' | 'seller' | 'banned';

const PRIMARY_OWNER_EMAIL = 'ajmalk0047@gmail.com';

export function AdminPortal({
  currentSeller,
  sellers,
  listings,
  payments,
  reports,
  paymentConfig,
  onAdminAuthenticated,
  onCreateAdmin,
  onPromoteToAdmin,
  onDemoteAdmin,
  onApproveListing,
  onRejectListing,
  onBanSeller,
  onRestoreSeller,
  onUpdateReportStatus,
  onSavePaymentConfig,
  onChangePassword,
  onViewReceipt,
  onViewCarDetails,
  onOpenSellerDashboard,
  onOpenSellerLogin,
  onSignOut,
}: AdminPortalProps) {
  const isAdmin = currentSeller?.role === 'admin';

  // Admin Sign In state (when signed out or signed in as non-admin seller)
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [submittingLogin, setSubmittingLogin] = useState(false);
  const [failedAttempts, setFailedAttempts] = useState<number>(() => {
    try {
      return Number(window.localStorage.getItem('motorswap_admin_attempts') || 0);
    } catch {
      return 0;
    }
  });
  const [lockUntil, setLockUntil] = useState<number>(() => {
    try {
      return Number(window.localStorage.getItem('motorswap_admin_lock_until') || 0);
    } catch {
      return 0;
    }
  });

  // Portal state
  const [activeTab, setActiveTab] = useState<AdminTab>('approvals');
  const [approvalFilter, setApprovalFilter] = useState<ApprovalFilter>('pending_review');
  const [memberFilter, setMemberFilter] = useState<MemberFilter>('all');
  const [memberSearch, setMemberSearch] = useState('');

  // Add Administrator form
  const [showAddAdmin, setShowAddAdmin] = useState(false);
  const [newAdminName, setNewAdminName] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminPhone, setNewAdminPhone] = useState('');
  const [newAdminCity, setNewAdminCity] = useState('Bengaluru');
  const [newAdminPassword, setNewAdminPassword] = useState('');
  const [newAdminError, setNewAdminError] = useState('');
  const [creatingAdmin, setCreatingAdmin] = useState(false);

  const pendingApprovals = useMemo(
    () => listings.filter((car) => car.status === 'pending_review' && car.feePaid),
    [listings]
  );

  const adminAccounts = useMemo(
    () => sellers.filter((s) => s.role === 'admin'),
    [sellers]
  );

  const openReportCount = useMemo(
    () => reports.filter((r) => r.status === 'open').length,
    [reports]
  );

  const paymentByListingId = useMemo(() => {
    const map: Record<string, PaymentRecord> = {};
    for (const p of payments) {
      if (!map[p.listingId] || new Date(p.paidAt).getTime() > new Date(map[p.listingId].paidAt).getTime()) {
        map[p.listingId] = p;
      }
    }
    return map;
  }, [payments]);

  const sellerById = useMemo(() => {
    const map: Record<string, SellerAccount> = {};
    for (const s of sellers) map[s.id] = s;
    return map;
  }, [sellers]);

  const listingCountBySeller = useMemo(() => {
    const map: Record<string, number> = {};
    for (const car of listings) {
      map[car.sellerId] = (map[car.sellerId] || 0) + 1;
    }
    return map;
  }, [listings]);

  const filteredApprovals = useMemo(() => {
    return listings
      .filter((car) => {
        if (approvalFilter === 'all') return true;
        return car.status === approvalFilter;
      })
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  }, [listings, approvalFilter]);

  const filteredMembers = useMemo(() => {
    const q = memberSearch.trim().toLowerCase();
    return sellers
      .filter((s) => {
        if (memberFilter === 'admin' && s.role !== 'admin') return false;
        if (memberFilter === 'seller' && s.role !== 'seller') return false;
        if (memberFilter === 'banned' && s.status !== 'banned') return false;
        if (q) {
          return (
            s.fullName.toLowerCase().includes(q) ||
            s.email.toLowerCase().includes(q) ||
            s.phone.toLowerCase().includes(q) ||
            s.city.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => {
        if (a.role !== b.role) return a.role === 'admin' ? -1 : 1;
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });
  }, [sellers, memberFilter, memberSearch]);

  const handleAdminLogin = async (e: FormEvent) => {
    e.preventDefault();
    setLoginError('');
    const now = Date.now();
    if (lockUntil > now) {
      const secs = Math.ceil((lockUntil - now) / 1000);
      setLoginError(`Portal locked due to too many failed attempts. Try again in ${secs}s.`);
      return;
    }

    const recordFailure = (message: string) => {
      const nextAttempts = failedAttempts + 1;
      setFailedAttempts(nextAttempts);
      try {
        window.localStorage.setItem('motorswap_admin_attempts', String(nextAttempts));
      } catch {
        // Ignore storage errors
      }
      if (nextAttempts >= 5) {
        const until = Date.now() + 60_000;
        setLockUntil(until);
        try {
          window.localStorage.setItem('motorswap_admin_lock_until', String(until));
        } catch {
          // Ignore storage errors
        }
        setLoginError('Access locked for 60 seconds after 5 failed sign-in attempts.');
      } else {
        setLoginError(`${message} (${5 - nextAttempts} attempts remaining)`);
      }
    };

    const normalizedEmail = loginEmail.trim().toLowerCase();
    const account = sellers.find((s) => s.email.toLowerCase() === normalizedEmail);
    if (!account || account.role !== 'admin') {
      recordFailure('Access denied. Invalid administrator credentials.');
      return;
    }

    setSubmittingLogin(true);
    try {
      const ok = await verifySellerPassword(account, loginPassword);
      if (!ok) {
        recordFailure('Access denied. Invalid administrator credentials.');
        return;
      }
      if (account.status === 'banned') {
        setLoginError('This administrator account is suspended.');
        return;
      }
      setFailedAttempts(0);
      setLockUntil(0);
      try {
        window.localStorage.removeItem('motorswap_admin_attempts');
        window.localStorage.removeItem('motorswap_admin_lock_until');
      } catch {
        // Ignore storage errors
      }
      onAdminAuthenticated(account);
    } finally {
      setSubmittingLogin(false);
    }
  };

  const handleCreateAdminSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setNewAdminError('');
    const normalizedEmail = newAdminEmail.trim().toLowerCase();
    if (!newAdminName.trim() || !normalizedEmail || !newAdminPhone.trim()) {
      setNewAdminError('Please enter name, email, and phone number.');
      return;
    }
    if (sellers.some((s) => s.email.toLowerCase() === normalizedEmail)) {
      setNewAdminError('An account with this email already exists. Promote them from the list below instead.');
      return;
    }
    if (newAdminPassword.length < 6) {
      setNewAdminError('Password must be at least 6 characters.');
      return;
    }
    setCreatingAdmin(true);
    try {
      const salt = generateSalt();
      const hashed = await hashPassword(newAdminPassword, salt);
      const account: SellerAccount = {
        id: generateId('admin'),
        fullName: newAdminName.trim(),
        email: normalizedEmail,
        phone: newAdminPhone.trim(),
        city: newAdminCity,
        emailVerified: true,
        passwordSalt: salt,
        passwordHash: hashed,
        role: 'admin',
        status: 'active',
        createdAt: new Date().toISOString(),
      };
      onCreateAdmin(account);
      setNewAdminName('');
      setNewAdminEmail('');
      setNewAdminPhone('');
      setNewAdminPassword('');
      setShowAddAdmin(false);
    } finally {
      setCreatingAdmin(false);
    }
  };

  if (currentSeller && !isAdmin) {
    return (
      <div className="max-w-[560px] mx-auto px-6 py-20 text-center space-y-5">
        <div className="w-14 h-14 rounded-2xl bg-[#FEF3F2] dark:bg-[#2F1617] text-[#B42318] dark:text-[#F97066] flex items-center justify-center mx-auto">
          <Lock className="w-7 h-7" />
        </div>
        <div className="space-y-2">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#141517] dark:text-[#F2F3F5]">
            Admin Portal Locked
          </h1>
          <p className="text-sm text-[#52565E] dark:text-[#B1B6C0] leading-relaxed">
            This portal is restricted to site administrators only. Your current account ({currentSeller.email}) does not have administrator access.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={onOpenSellerDashboard}
            className="px-5 py-2.5 text-sm font-semibold text-white bg-[#141517] rounded-lg hover:bg-[#2A2C30] dark:bg-[#F2F3F5] dark:text-[#0F1114] dark:hover:bg-[#DFE2E7] cursor-pointer"
          >
            Back to Seller Dashboard
          </button>
          <button
            type="button"
            onClick={onSignOut}
            className="px-4 py-2.5 text-sm font-medium text-[#52565E] dark:text-[#B1B6C0] border border-[#E3E2DD] dark:border-[#2A2F37] rounded-lg hover:bg-[#EFEEEA] dark:hover:bg-[#262B33] cursor-pointer"
          >
            Sign Out
          </button>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    const isLockedOut = lockUntil > Date.now();
    return (
      <div className="max-w-[460px] mx-auto px-6 py-16 lg:py-20">
        <div className="bg-[#FFFFFF] dark:bg-[#171A1F] border border-[#E3E2DD] dark:border-[#2A2F37] rounded-xl p-6 sm:p-8 shadow-sm">
          <div className="flex flex-col items-center text-center mb-6 space-y-2">
            <div className="w-12 h-12 rounded-xl bg-[#E8F1EC] dark:bg-[#143024] text-[#0F5132] dark:text-[#57C28D] flex items-center justify-center">
              <Lock className="w-6 h-6" />
            </div>
            <h1 className="font-display text-2xl font-bold text-[#141517] dark:text-[#F2F3F5]">
              Admin Portal Locked
            </h1>
            <p className="text-xs text-[#6C7078] dark:text-[#8E94A0]">
              Authorized administrators only. Enter your credentials to unlock.
            </p>
          </div>

          <form onSubmit={handleAdminLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#52565E] dark:text-[#B1B6C0] mb-1">
                Email Address
              </label>
              <input
                type="email"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="Enter email address"
                required
                disabled={isLockedOut}
                autoComplete="email"
                className="w-full px-3.5 py-2.5 text-sm border border-[#E3E2DD] dark:border-[#2A2F37] bg-[#FFFFFF] dark:bg-[#0F1114] rounded-lg text-[#141517] dark:text-[#F2F3F5] disabled:opacity-60"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#52565E] dark:text-[#B1B6C0] mb-1">
                Password
              </label>
              <input
                type="password"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="Enter password"
                required
                disabled={isLockedOut}
                autoComplete="current-password"
                className="w-full px-3.5 py-2.5 text-sm border border-[#E3E2DD] dark:border-[#2A2F37] bg-[#FFFFFF] dark:bg-[#0F1114] rounded-lg text-[#141517] dark:text-[#F2F3F5] disabled:opacity-60"
              />
            </div>

            {loginError && (
              <div className="flex items-start gap-2 text-xs font-medium text-[#B42318] dark:text-[#F97066] bg-[#FEF3F2] dark:bg-[#2F1617] px-3.5 py-2.5 rounded-lg">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{loginError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submittingLogin || isLockedOut}
              className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#0F5132] rounded-lg hover:bg-[#0B3D25] dark:bg-[#177245] dark:hover:bg-[#1D8753] disabled:opacity-60 transition-colors cursor-pointer"
            >
              {isLockedOut ? 'Temporarily Locked' : submittingLogin ? 'Unlocking...' : 'Unlock Admin Portal'}
            </button>
          </form>

          <div className="mt-6 pt-4 border-t border-[#E3E2DD] dark:border-[#2A2F37] text-center">
            <button
              type="button"
              onClick={onOpenSellerLogin}
              className="text-xs font-medium text-[#52565E] dark:text-[#B1B6C0] hover:text-[#141517] dark:hover:text-[#F2F3F5] hover:underline cursor-pointer"
            >
              Seller Sign In
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1200px] mx-auto px-6 lg:px-8 py-10 lg:py-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-8 border-b border-[#E3E2DD] dark:border-[#2A2F37]">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F5132] dark:text-[#57C28D]">
            <ShieldCheck className="w-4 h-4" />
            Administrator Portal · {currentSeller.fullName} ({currentSeller.email})
          </p>
          <h1 className="mt-1 font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#141517] dark:text-[#F2F3F5]">
            Admin Control Center
          </h1>
          <p className="mt-1.5 text-sm text-[#52565E] dark:text-[#B1B6C0]">
            Approve cars submitted with ₹50 Google Pay receipts, manage administrators and sellers, and configure your payment QR code.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
          <button
            type="button"
            onClick={onOpenSellerDashboard}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-[#141517] dark:text-[#F2F3F5] bg-[#FFFFFF] dark:bg-[#171A1F] border border-[#E3E2DD] dark:border-[#2A2F37] rounded-lg hover:bg-[#EFEEEA] dark:hover:bg-[#262B33] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <CarFront className="w-4 h-4" />
            My Seller Dashboard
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

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8 py-8 border-b border-[#E3E2DD] dark:border-[#2A2F37]">
        <div>
          <p className="text-xs font-medium text-[#6C7078] dark:text-[#8E94A0]">Pending Car Approvals</p>
          <p className="mt-1 font-mono text-3xl font-semibold text-[#8A5300] dark:text-[#F5B94C] tabular-nums">
            {pendingApprovals.length}
          </p>
        </div>
        <div>
          <p className="text-xs font-medium text-[#6C7078] dark:text-[#8E94A0]">Administrators</p>
          <p className="mt-1 font-mono text-3xl font-semibold text-[#0F5132] dark:text-[#57C28D] tabular-nums">
            {adminAccounts.length}
          </p>
        </div>
        <div>
          <p className="text-xs font-medium text-[#6C7078] dark:text-[#8E94A0]">Registered Accounts</p>
          <p className="mt-1 font-mono text-3xl font-semibold text-[#141517] dark:text-[#F2F3F5] tabular-nums">
            {sellers.length}
          </p>
        </div>
        <div>
          <p className="text-xs font-medium text-[#6C7078] dark:text-[#8E94A0]">Open Scam Reports</p>
          <p className="mt-1 font-mono text-3xl font-semibold text-[#B42318] dark:text-[#F97066] tabular-nums">
            {openReportCount}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="pt-8 pb-6 overflow-x-auto">
        <div
          className="inline-flex items-center p-1 bg-[#EFEEEA] dark:bg-[#22262D] rounded-lg"
          role="tablist"
          aria-label="Admin Portal sections"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'approvals'}
            onClick={() => setActiveTab('approvals')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'approvals'
                ? 'bg-[#FFFFFF] dark:bg-[#171A1F] text-[#141517] dark:text-[#F2F3F5] shadow-xs'
                : 'text-[#52565E] dark:text-[#B1B6C0] hover:text-[#141517] dark:hover:text-[#F2F3F5]'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            Car Approvals ({pendingApprovals.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'admins'}
            onClick={() => setActiveTab('admins')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'admins'
                ? 'bg-[#FFFFFF] dark:bg-[#171A1F] text-[#141517] dark:text-[#F2F3F5] shadow-xs'
                : 'text-[#52565E] dark:text-[#B1B6C0] hover:text-[#141517] dark:hover:text-[#F2F3F5]'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            Admins &amp; Sellers ({sellers.length})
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
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'safety'}
            onClick={() => setActiveTab('safety')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'safety'
                ? 'bg-[#FFFFFF] dark:bg-[#171A1F] text-[#B42318] dark:text-[#F97066] shadow-xs'
                : 'text-[#52565E] dark:text-[#B1B6C0] hover:text-[#141517] dark:hover:text-[#F2F3F5]'
            }`}
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            Trust &amp; Safety ({openReportCount})
          </button>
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
      </div>

      {/* TAB 1: CAR APPROVALS */}
      {activeTab === 'approvals' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                ['pending_review', `Pending Review (${pendingApprovals.length})`],
                ['active', 'Live on Site'],
                ['pending_payment', 'Awaiting Payment'],
                ['all', `All Cars (${listings.length})`],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setApprovalFilter(key)}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-full border transition-colors cursor-pointer ${
                  approvalFilter === key
                    ? 'bg-[#141517] text-white border-[#141517] dark:bg-[#F2F3F5] dark:text-[#0F1114] dark:border-[#F2F3F5]'
                    : 'bg-[#FFFFFF] dark:bg-[#171A1F] text-[#52565E] dark:text-[#B1B6C0] border-[#E3E2DD] dark:border-[#2A2F37] hover:bg-[#EFEEEA] dark:hover:bg-[#262B33]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {filteredApprovals.length === 0 ? (
            <div className="bg-[#FFFFFF] dark:bg-[#171A1F] border border-[#E3E2DD] dark:border-[#2A2F37] rounded-xl py-12 px-6 text-center space-y-2">
              <CheckCircle2 className="w-7 h-7 text-[#0F5132] dark:text-[#57C28D] mx-auto" />
              <p className="font-semibold text-sm text-[#141517] dark:text-[#F2F3F5]">
                {approvalFilter === 'pending_review'
                  ? 'All caught up — no cars waiting for approval.'
                  : 'No cars match this filter.'}
              </p>
              <p className="text-xs text-[#6C7078] dark:text-[#8E94A0]">
                When sellers submit a car and pay ₹50 via your Google Pay QR code, it appears here for you to verify and display.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredApprovals.map((car) => {
                const seller = sellerById[car.sellerId];
                const payment = paymentByListingId[car.id];
                const isPending = car.status === 'pending_review' && car.feePaid;

                return (
                  <div
                    key={car.id}
                    className="bg-[#FFFFFF] dark:bg-[#171A1F] border border-[#E3E2DD] dark:border-[#2A2F37] rounded-xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center gap-4"
                  >
                    <button
                      type="button"
                      onClick={() => onViewCarDetails(car)}
                      className="w-full sm:w-36 aspect-[4/3] rounded-lg overflow-hidden bg-[#EFEEEA] dark:bg-[#22262D] shrink-0 cursor-pointer"
                    >
                      <CarImage src={car.imageUrl} alt={car.title} className="w-full h-full object-cover" />
                    </button>

                    <div className="flex-1 min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded font-semibold ${
                            car.status === 'pending_review'
                              ? 'bg-[#FEF6E7] text-[#8A5300] dark:bg-[#2F2411] dark:text-[#F5B94C]'
                              : car.status === 'active'
                                ? 'bg-[#E8F1EC] text-[#0F5132] dark:bg-[#143024] dark:text-[#57C28D]'
                                : 'bg-[#EFEEEA] text-[#52565E] dark:bg-[#22262D] dark:text-[#B1B6C0]'
                          }`}
                        >
                          {getStatusLabel(car.status)}
                        </span>
                        <span className="text-[#6C7078] dark:text-[#8E94A0]">
                          Updated {formatDateTime(car.updatedAt)}
                        </span>
                      </div>

                      <h3 className="font-display text-lg font-bold text-[#141517] dark:text-[#F2F3F5] truncate">
                        {car.title}
                      </h3>
                      <p className="text-xs text-[#52565E] dark:text-[#B1B6C0]">
                        <span className="font-mono font-semibold text-[#141517] dark:text-[#F2F3F5]">{formatINR(car.price)}</span>
                        {' · '}
                        {car.year} · {car.fuel} · {car.transmission} · {car.city}
                      </p>
                      <p className="text-xs text-[#6C7078] dark:text-[#8E94A0]">
                        Posted by <strong className="text-[#141517] dark:text-[#F2F3F5]">{car.sellerName}</strong>
                        {seller?.role === 'admin' && ' (Admin)'}
                        {' · '}
                        {car.sellerPhone}
                        {seller?.email && ` · ${seller.email}`}
                      </p>
                      {payment && (
                        <div className="inline-flex flex-wrap items-center gap-2 pt-0.5 text-xs">
                          <span className="font-mono px-2 py-0.5 rounded bg-[#F7F7F5] dark:bg-[#0F1114] border border-[#E3E2DD] dark:border-[#2A2F37] text-[#141517] dark:text-[#F2F3F5]">
                            GPay Ref: {payment.reference}
                          </span>
                          <button
                            type="button"
                            onClick={() => onViewReceipt(payment)}
                            className="inline-flex items-center gap-1 text-[#0F5132] dark:text-[#57C28D] font-medium hover:underline cursor-pointer"
                          >
                            <Receipt className="w-3.5 h-3.5" />
                            View ₹50 Receipt
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {isPending && (
                        <>
                          <button
                            type="button"
                            onClick={() => onApproveListing(car.id)}
                            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0F5132] rounded-lg hover:bg-[#0B3D25] dark:bg-[#177245] dark:hover:bg-[#1D8753] cursor-pointer whitespace-nowrap"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                            Approve &amp; Display
                          </button>
                          <button
                            type="button"
                            onClick={() => onRejectListing(car.id)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#B42318] dark:text-[#F97066] border border-[#B42318]/30 dark:border-[#F97066]/30 rounded-lg hover:bg-[#FEF3F2] dark:hover:bg-[#2F1617] cursor-pointer whitespace-nowrap"
                          >
                            <XCircle className="w-4 h-4" />
                            Send Back
                          </button>
                        </>
                      )}
                      {car.status === 'active' && (
                        <button
                          type="button"
                          onClick={() => onRejectListing(car.id)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#52565E] dark:text-[#B1B6C0] border border-[#E3E2DD] dark:border-[#2A2F37] rounded-lg hover:bg-[#EFEEEA] dark:hover:bg-[#262B33] cursor-pointer whitespace-nowrap"
                        >
                          Hide from Site
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: ADMINISTRATORS & SELLERS */}
      {activeTab === 'admins' && (
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  ['all', `All (${sellers.length})`],
                  ['admin', `Admins (${adminAccounts.length})`],
                  ['seller', `Sellers (${sellers.filter((s) => s.role === 'seller').length})`],
                  ['banned', `Banned (${sellers.filter((s) => s.status === 'banned').length})`],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setMemberFilter(key)}
                  className={`px-3.5 py-1.5 text-xs font-medium rounded-full border transition-colors cursor-pointer ${
                    memberFilter === key
                      ? 'bg-[#141517] text-white border-[#141517] dark:bg-[#F2F3F5] dark:text-[#0F1114] dark:border-[#F2F3F5]'
                      : 'bg-[#FFFFFF] dark:bg-[#171A1F] text-[#52565E] dark:text-[#B1B6C0] border-[#E3E2DD] dark:border-[#2A2F37] hover:bg-[#EFEEEA] dark:hover:bg-[#262B33]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <div className="relative flex-1 sm:w-56">
                <Search className="w-3.5 h-3.5 text-[#6C7078] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={memberSearch}
                  onChange={(e) => setMemberSearch(e.target.value)}
                  placeholder="Search name, email..."
                  className="w-full pl-8 pr-3 py-2 text-xs border border-[#E3E2DD] dark:border-[#2A2F37] bg-[#FFFFFF] dark:bg-[#171A1F] rounded-lg text-[#141517] dark:text-[#F2F3F5]"
                />
              </div>
              <button
                type="button"
                onClick={() => setShowAddAdmin((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0F5132] rounded-lg hover:bg-[#0B3D25] dark:bg-[#177245] dark:hover:bg-[#1D8753] whitespace-nowrap cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5" />
                Add Admin
              </button>
            </div>
          </div>

          {showAddAdmin && (
            <form
              onSubmit={handleCreateAdminSubmit}
              className="bg-[#FFFFFF] dark:bg-[#171A1F] border border-[#E3E2DD] dark:border-[#2A2F37] rounded-xl p-5 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-bold text-[#141517] dark:text-[#F2F3F5]">
                  Create New Administrator Account
                </h3>
                <button
                  type="button"
                  onClick={() => setShowAddAdmin(false)}
                  className="text-xs text-[#6C7078] hover:text-[#141517] dark:hover:text-[#F2F3F5] cursor-pointer"
                >
                  Cancel
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <input
                  type="text"
                  value={newAdminName}
                  onChange={(e) => setNewAdminName(e.target.value)}
                  placeholder="Full Name *"
                  required
                  className="px-3 py-2 text-sm border border-[#E3E2DD] dark:border-[#2A2F37] bg-[#FFFFFF] dark:bg-[#0F1114] rounded-lg text-[#141517] dark:text-[#F2F3F5]"
                />
                <input
                  type="email"
                  value={newAdminEmail}
                  onChange={(e) => setNewAdminEmail(e.target.value)}
                  placeholder="Email Address *"
                  required
                  className="px-3 py-2 text-sm border border-[#E3E2DD] dark:border-[#2A2F37] bg-[#FFFFFF] dark:bg-[#0F1114] rounded-lg text-[#141517] dark:text-[#F2F3F5]"
                />
                <input
                  type="tel"
                  value={newAdminPhone}
                  onChange={(e) => setNewAdminPhone(e.target.value)}
                  placeholder="Phone Number *"
                  required
                  className="px-3 py-2 text-sm border border-[#E3E2DD] dark:border-[#2A2F37] bg-[#FFFFFF] dark:bg-[#0F1114] rounded-lg text-[#141517] dark:text-[#F2F3F5]"
                />
                <select
                  value={newAdminCity}
                  onChange={(e) => setNewAdminCity(e.target.value)}
                  className="px-3 py-2 text-sm border border-[#E3E2DD] dark:border-[#2A2F37] bg-[#FFFFFF] dark:bg-[#0F1114] rounded-lg text-[#141517] dark:text-[#F2F3F5]"
                >
                  {INDIAN_CITIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <input
                  type="password"
                  value={newAdminPassword}
                  onChange={(e) => setNewAdminPassword(e.target.value)}
                  placeholder="Temporary Password (min 6) *"
                  required
                  className="px-3 py-2 text-sm border border-[#E3E2DD] dark:border-[#2A2F37] bg-[#FFFFFF] dark:bg-[#0F1114] rounded-lg text-[#141517] dark:text-[#F2F3F5]"
                />
                <button
                  type="submit"
                  disabled={creatingAdmin}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-[#0F5132] rounded-lg hover:bg-[#0B3D25] disabled:opacity-60 cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4" />
                  {creatingAdmin ? 'Adding...' : 'Create Admin'}
                </button>
              </div>
              {newAdminError && (
                <p className="text-xs font-medium text-[#B42318] dark:text-[#F97066]">{newAdminError}</p>
              )}
            </form>
          )}

          <div className="bg-[#FFFFFF] dark:bg-[#171A1F] border border-[#E3E2DD] dark:border-[#2A2F37] rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E3E2DD] dark:border-[#2A2F37] bg-[#F7F7F5] dark:bg-[#0F1114] text-xs font-medium text-[#52565E] dark:text-[#B1B6C0]">
                    <th className="py-3.5 px-5 whitespace-nowrap">Member</th>
                    <th className="py-3.5 px-5 whitespace-nowrap">Contact</th>
                    <th className="py-3.5 px-5 whitespace-nowrap">Role</th>
                    <th className="py-3.5 px-5 whitespace-nowrap text-right">Cars</th>
                    <th className="py-3.5 px-5 whitespace-nowrap">Status</th>
                    <th className="py-3.5 px-5 whitespace-nowrap text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E3E2DD] dark:divide-[#2A2F37] text-sm">
                  {filteredMembers.map((member) => {
                    const isOwner = member.email.toLowerCase() === PRIMARY_OWNER_EMAIL;
                    const isSelf = member.id === currentSeller.id;
                    return (
                      <tr key={member.id} className="hover:bg-[#FAFAF8] dark:hover:bg-[#1E2228]">
                        <td className="py-4 px-5">
                          <p className="font-semibold text-[#141517] dark:text-[#F2F3F5]">
                            {member.fullName}
                            {isOwner && (
                              <span className="ml-2 text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded bg-[#E8F1EC] text-[#0F5132] dark:bg-[#143024] dark:text-[#57C28D]">
                                Owner
                              </span>
                            )}
                          </p>
                          <p className="text-xs text-[#6C7078] dark:text-[#8E94A0] tabular-nums">
                            {member.city} · Joined {formatShortDate(member.createdAt)}
                          </p>
                        </td>
                        <td className="py-4 px-5">
                          <p className="font-mono text-xs text-[#141517] dark:text-[#F2F3F5]">{member.email}</p>
                          <p className="font-mono text-xs text-[#52565E] dark:text-[#B1B6C0] tabular-nums">{member.phone}</p>
                        </td>
                        <td className="py-4 px-5 whitespace-nowrap">
                          {member.role === 'admin' ? (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F5132] dark:text-[#57C28D]">
                              <ShieldCheck className="w-3.5 h-3.5" />
                              Admin
                            </span>
                          ) : (
                            <span className="text-xs font-medium text-[#52565E] dark:text-[#B1B6C0]">Seller</span>
                          )}
                        </td>
                        <td className="py-4 px-5 text-right font-mono text-xs text-[#141517] dark:text-[#F2F3F5] tabular-nums">
                          {listingCountBySeller[member.id] || 0}
                        </td>
                        <td className="py-4 px-5 whitespace-nowrap">
                          {member.status === 'banned' ? (
                            <span className="text-xs font-semibold text-[#B42318] dark:text-[#F97066]">Banned</span>
                          ) : member.status === 'flagged' ? (
                            <span className="text-xs font-semibold text-[#8A5300] dark:text-[#F5B94C]">Flagged</span>
                          ) : (
                            <span className="text-xs font-semibold text-[#0F5132] dark:text-[#57C28D]">Active</span>
                          )}
                        </td>
                        <td className="py-4 px-5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-3">
                            {member.role === 'seller' && member.status !== 'banned' && (
                              <button
                                type="button"
                                onClick={() => onPromoteToAdmin(member.id)}
                                className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F5132] dark:text-[#57C28D] hover:underline cursor-pointer"
                              >
                                <ShieldCheck className="w-3.5 h-3.5" />
                                Make Admin
                              </button>
                            )}
                            {member.role === 'admin' && !isOwner && !isSelf && (
                              <button
                                type="button"
                                onClick={() => onDemoteAdmin(member.id)}
                                className="inline-flex items-center gap-1 text-xs font-medium text-[#8A5300] dark:text-[#F5B94C] hover:underline cursor-pointer"
                              >
                                <ShieldOff className="w-3.5 h-3.5" />
                                Remove Admin
                              </button>
                            )}
                            {!isOwner && !isSelf && member.status !== 'banned' && (
                              <button
                                type="button"
                                onClick={() => onBanSeller(member.id, 'Suspended by administrator')}
                                className="inline-flex items-center gap-1 text-xs font-medium text-[#B42318] dark:text-[#F97066] hover:underline cursor-pointer"
                              >
                                <Ban className="w-3.5 h-3.5" />
                                Ban
                              </button>
                            )}
                            {member.status === 'banned' && (
                              <button
                                type="button"
                                onClick={() => onRestoreSeller(member.id)}
                                className="inline-flex items-center gap-1 text-xs font-medium text-[#0F5132] dark:text-[#57C28D] hover:underline cursor-pointer"
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                                Restore
                              </button>
                            )}
                            {(isOwner || isSelf) && (
                              <span className="text-[11px] text-[#6C7078] dark:text-[#8E94A0]">
                                {isSelf ? 'You' : 'Protected'}
                              </span>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: PAYMENT QR */}
      {activeTab === 'payment_qr' && (
        <AdminPaymentSettings
          paymentConfig={paymentConfig}
          onSavePaymentConfig={onSavePaymentConfig}
        />
      )}

      {/* TAB 4: TRUST & SAFETY */}
      {activeTab === 'safety' && (
        <AdminModerationView
          sellers={sellers}
          listings={listings}
          reports={reports}
          onBanSeller={onBanSeller}
          onRestoreSeller={onRestoreSeller}
          onUpdateReportStatus={onUpdateReportStatus}
        />
      )}

      {/* TAB 5: CHANGE PASSWORD */}
      {activeTab === 'security' && (
        <ChangePasswordCard
          account={currentSeller}
          onPasswordChanged={onChangePassword}
        />
      )}
    </div>
  );
}
