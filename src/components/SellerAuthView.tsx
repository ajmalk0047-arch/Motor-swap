import { useState, FormEvent } from 'react';
import { ShieldCheck, Lock, UserPlus, AlertCircle } from 'lucide-react';
import { IdProofType, SellerAccount } from '../types';
import { INDIAN_CITIES, generateId } from '../lib/format';
import { generateSalt, hashPassword, verifySellerPassword } from '../lib/auth';

interface SellerAuthViewProps {
  sellers: SellerAccount[];
  redirectNotice?: string | null;
  onAuthenticated: (seller: SellerAccount) => void;
  onRegisterSeller: (seller: SellerAccount) => void;
  onBackToMarketplace: () => void;
}

export function SellerAuthView({
  sellers,
  redirectNotice,
  onAuthenticated,
  onRegisterSeller,
  onBackToMarketplace,
}: SellerAuthViewProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');

  // Login form state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Registration form state
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('Bengaluru');
  const [idProofType, setIdProofType] = useState<IdProofType>('PAN Card');
  const [idProofLast4, setIdProofLast4] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [agreeTerms, setAgreeTerms] = useState(false);

  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    const normalizedEmail = loginEmail.trim().toLowerCase();
    const account = sellers.find((s) => s.email.toLowerCase() === normalizedEmail);
    if (!account) {
      setError('No seller account found with this email.');
      return;
    }

    setSubmitting(true);
    try {
      const ok = await verifySellerPassword(account, loginPassword);
      if (!ok) {
        setError('Incorrect password. Please try again.');
        return;
      }
      if (account.status === 'banned') {
        setError(
          `This seller account has been suspended${account.banReason ? `: ${account.banReason}` : '.'}`
        );
        return;
      }
      onAuthenticated(account);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    const normalizedEmail = email.trim().toLowerCase();
    if (!fullName.trim() || !normalizedEmail || !phone.trim()) {
      setError('Please enter your full name, email, and phone number.');
      return;
    }
    if (sellers.some((s) => s.email.toLowerCase() === normalizedEmail)) {
      setError('An account with this email already exists. Please sign in instead.');
      return;
    }
    const cleanLast4 = idProofLast4.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
    if (cleanLast4.length !== 4) {
      setError('Please enter the last 4 characters of your ID proof for seller verification.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (!agreeTerms) {
      setError('Please confirm that your contact and vehicle details are accurate.');
      return;
    }

    setSubmitting(true);
    try {
      const salt = generateSalt();
      const hashed = await hashPassword(password, salt);
      const newSeller: SellerAccount = {
        id: generateId('seller'),
        fullName: fullName.trim(),
        email: normalizedEmail,
        phone: phone.trim(),
        city,
        idProofType,
        idProofLast4: cleanLast4,
        passwordSalt: salt,
        passwordHash: hashed,
        role: 'seller',
        status: 'active',
        createdAt: new Date().toISOString(),
      };
      onRegisterSeller(newSeller);
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (demoEmail: string, demoPassword: string) => {
    setMode('login');
    setLoginEmail(demoEmail);
    setLoginPassword(demoPassword);
    setError('');
  };

  return (
    <div className="max-w-[1040px] mx-auto px-6 lg:px-8 py-12 lg:py-16">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
        {/* Left Accountability Context */}
        <div className="lg:col-span-5 space-y-6">
          <div>
            <p className="text-xs font-medium text-[#0F5132] dark:text-[#57C28D]">Separate seller access</p>
            <h1 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#141517] dark:text-[#F2F3F5] text-balance">
              Verified seller accounts protect every buyer.
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[#52565E] dark:text-[#B1B6C0]">
              Every person who posts a car for ₹50 signs in through their own account with verified contact details and an ID proof reference. If a listing is reported as a scam, the account can be traced and suspended immediately.
            </p>
          </div>

          <div className="pt-5 border-t border-[#E3E2DD] dark:border-[#2A2F37] space-y-4">
            <div className="flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-[#0F5132] dark:text-[#57C28D] shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-[#141517] dark:text-[#F2F3F5]">Accountability on every ad</p>
                <p className="text-xs text-[#52565E] dark:text-[#B1B6C0] mt-0.5">
                  Each listing stays linked to the seller&apos;s email, phone number, city, and ID reference (kept private from public browse pages).
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Lock className="w-5 h-5 text-[#0F5132] dark:text-[#57C28D] shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-[#141517] dark:text-[#F2F3F5]">Instant scam suspension</p>
                <p className="text-xs text-[#52565E] dark:text-[#B1B6C0] mt-0.5">
                  Admins can review buyer scam reports, suspend offending sellers, and hide all their active ads with one click.
                </p>
              </div>
            </div>
          </div>

          {/* Demo Accounts Quick Fill */}
          <div className="pt-5 border-t border-[#E3E2DD] dark:border-[#2A2F37] space-y-2.5">
            <p className="text-xs font-semibold text-[#141517] dark:text-[#F2F3F5]">Preview Demo Accounts</p>
            <p className="text-xs text-[#6C7078] dark:text-[#8E94A0]">
              Click any account below to autofill sign-in credentials for testing.
            </p>
            <div className="space-y-2 pt-1">
              <button
                type="button"
                onClick={() => fillDemo('ajmalk0047@gmail.com', 'Seller@123')}
                className="w-full text-left px-3.5 py-2.5 rounded-lg border border-[#E3E2DD] dark:border-[#2A2F37] bg-[#FFFFFF] dark:bg-[#171A1F] hover:bg-[#EFEEEA] dark:hover:bg-[#262B33] transition-colors cursor-pointer"
              >
                <p className="text-xs font-semibold text-[#141517] dark:text-[#F2F3F5]">Seller · Ajmal K</p>
                <p className="font-mono text-xs text-[#52565E] dark:text-[#B1B6C0]">ajmalk0047@gmail.com / Seller@123</p>
              </button>
              <button
                type="button"
                onClick={() => fillDemo('meera@motorswap.demo', 'Seller@123')}
                className="w-full text-left px-3.5 py-2.5 rounded-lg border border-[#E3E2DD] dark:border-[#2A2F37] bg-[#FFFFFF] dark:bg-[#171A1F] hover:bg-[#EFEEEA] dark:hover:bg-[#262B33] transition-colors cursor-pointer"
              >
                <p className="text-xs font-semibold text-[#141517] dark:text-[#F2F3F5]">Seller · Meera Nair (flagged demo)</p>
                <p className="font-mono text-xs text-[#52565E] dark:text-[#B1B6C0]">meera@motorswap.demo / Seller@123</p>
              </button>
              <button
                type="button"
                onClick={() => fillDemo('admin@motorswap.demo', 'Admin@123')}
                className="w-full text-left px-3.5 py-2.5 rounded-lg border border-[#E3E2DD] dark:border-[#2A2F37] bg-[#FFFFFF] dark:bg-[#171A1F] hover:bg-[#E8F1EC] dark:hover:bg-[#183A2B] transition-colors cursor-pointer"
              >
                <p className="text-xs font-semibold text-[#0F5132] dark:text-[#57C28D]">Admin · Trust &amp; Safety Panel</p>
                <p className="font-mono text-xs text-[#52565E] dark:text-[#B1B6C0]">admin@motorswap.demo / Admin@123</p>
              </button>
            </div>
          </div>
        </div>

        {/* Right Auth Card */}
        <div className="lg:col-span-7 bg-[#FFFFFF] dark:bg-[#171A1F] border border-[#E3E2DD] dark:border-[#2A2F37] rounded-xl p-6 sm:p-8">
          {redirectNotice && (
            <div className="mb-5 px-4 py-3 rounded-lg bg-[#E8F1EC] dark:bg-[#143024] text-[#0F5132] dark:text-[#57C28D] text-sm font-medium">
              {redirectNotice}
            </div>
          )}

          <div className="grid grid-cols-2 p-1 bg-[#EFEEEA] dark:bg-[#22262D] rounded-lg mb-6" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`py-2 text-sm font-medium rounded-md transition-colors cursor-pointer ${
                mode === 'login' ? 'bg-[#FFFFFF] dark:bg-[#171A1F] text-[#141517] dark:text-[#F2F3F5] shadow-xs' : 'text-[#52565E] dark:text-[#B1B6C0] hover:text-[#141517] dark:hover:text-[#F2F3F5]'
              }`}
            >
              Seller Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              onClick={() => {
                setMode('register');
                setError('');
              }}
              className={`py-2 text-sm font-medium rounded-md transition-colors cursor-pointer ${
                mode === 'register' ? 'bg-[#FFFFFF] dark:bg-[#171A1F] text-[#141517] dark:text-[#F2F3F5] shadow-xs' : 'text-[#52565E] dark:text-[#B1B6C0] hover:text-[#141517] dark:hover:text-[#F2F3F5]'
              }`}
            >
              Register as Seller
            </button>
          </div>

          {mode === 'login' ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#52565E] dark:text-[#B1B6C0] mb-1">Email Address</label>
                <input
                  type="email"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="seller@example.com"
                  required
                  autoComplete="email"
                  className="w-full px-3.5 py-2.5 text-sm border border-[#E3E2DD] dark:border-[#2A2F37] rounded-lg text-[#141517] dark:text-[#F2F3F5]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#52565E] dark:text-[#B1B6C0] mb-1">Password</label>
                <input
                  type="password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="Enter your password"
                  required
                  autoComplete="current-password"
                  className="w-full px-3.5 py-2.5 text-sm border border-[#E3E2DD] dark:border-[#2A2F37] rounded-lg text-[#141517] dark:text-[#F2F3F5]"
                />
              </div>

              {error && (
                <div className="flex items-start gap-2 text-xs font-medium text-[#B42318] dark:text-[#F97066] bg-[#FEF3F2] dark:bg-[#2F1617] px-3.5 py-2.5 rounded-lg">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#141517] rounded-lg hover:bg-[#2A2C30] dark:bg-[#F2F3F5] dark:text-[#0F1114] dark:hover:bg-[#DFE2E7] disabled:opacity-60 transition-colors cursor-pointer"
              >
                {submitting ? 'Signing in...' : 'Sign In to Seller Dashboard'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegister} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#52565E] dark:text-[#B1B6C0] mb-1">Full Name *</label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Legal name"
                    required
                    className="w-full px-3 py-2 text-sm border border-[#E3E2DD] dark:border-[#2A2F37] rounded-lg text-[#141517] dark:text-[#F2F3F5]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#52565E] dark:text-[#B1B6C0] mb-1">Phone Number *</label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98XXX XXXXX"
                    required
                    className="w-full px-3 py-2 text-sm border border-[#E3E2DD] dark:border-[#2A2F37] rounded-lg text-[#141517] dark:text-[#F2F3F5]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#52565E] dark:text-[#B1B6C0] mb-1">Email Address *</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    required
                    className="w-full px-3 py-2 text-sm border border-[#E3E2DD] dark:border-[#2A2F37] rounded-lg text-[#141517] dark:text-[#F2F3F5]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#52565E] dark:text-[#B1B6C0] mb-1">City</label>
                  <select
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-[#E3E2DD] dark:border-[#2A2F37] rounded-lg bg-[#FFFFFF] dark:bg-[#171A1F] text-[#141517] dark:text-[#F2F3F5]"
                  >
                    {INDIAN_CITIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#52565E] dark:text-[#B1B6C0] mb-1">ID Proof Type *</label>
                  <select
                    value={idProofType}
                    onChange={(e) => setIdProofType(e.target.value as IdProofType)}
                    className="w-full px-3 py-2 text-sm border border-[#E3E2DD] dark:border-[#2A2F37] rounded-lg bg-[#FFFFFF] dark:bg-[#171A1F] text-[#141517] dark:text-[#F2F3F5]"
                  >
                    <option value="PAN Card">PAN Card</option>
                    <option value="Driving Licence">Driving Licence</option>
                    <option value="Voter ID">Voter ID</option>
                    <option value="Passport">Passport</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#52565E] dark:text-[#B1B6C0] mb-1">
                    Last 4 Characters of ID *
                  </label>
                  <input
                    type="text"
                    maxLength={4}
                    value={idProofLast4}
                    onChange={(e) => setIdProofLast4(e.target.value.toUpperCase())}
                    placeholder="e.g. 482K"
                    required
                    className="w-full px-3 py-2 text-sm border border-[#E3E2DD] dark:border-[#2A2F37] rounded-lg text-[#141517] dark:text-[#F2F3F5] font-mono uppercase"
                  />
                </div>
              </div>
              <p className="text-xs text-[#6C7078] dark:text-[#8E94A0] -mt-2">
                Only the last 4 characters are stored for seller accountability. Do not enter your full government ID number in this demo preview.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#52565E] dark:text-[#B1B6C0] mb-1">Password *</label>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Min. 6 characters"
                    required
                    className="w-full px-3 py-2 text-sm border border-[#E3E2DD] dark:border-[#2A2F37] rounded-lg text-[#141517] dark:text-[#F2F3F5]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#52565E] dark:text-[#B1B6C0] mb-1">Confirm Password *</label>
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    required
                    className="w-full px-3 py-2 text-sm border border-[#E3E2DD] dark:border-[#2A2F37] rounded-lg text-[#141517] dark:text-[#F2F3F5]"
                  />
                </div>
              </div>

              <label className="flex items-start gap-2.5 text-xs text-[#52565E] dark:text-[#B1B6C0] cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={agreeTerms}
                  onChange={(e) => setAgreeTerms(e.target.checked)}
                  className="mt-0.5 accent-[#0F5132] dark:accent-[#2FA36C]"
                />
                <span>
                  I confirm these details belong to me and agree that my account can be suspended if any listing is found to be fraudulent.
                </span>
              </label>

              {error && (
                <div className="flex items-start gap-2 text-xs font-medium text-[#B42318] dark:text-[#F97066] bg-[#FEF3F2] dark:bg-[#2F1617] px-3.5 py-2.5 rounded-lg">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold text-white bg-[#0F5132] rounded-lg hover:bg-[#0B3D25] dark:bg-[#177245] dark:hover:bg-[#1D8753] disabled:opacity-60 transition-colors cursor-pointer"
              >
                <UserPlus className="w-4 h-4" />
                {submitting ? 'Creating account...' : 'Create Verified Seller Account'}
              </button>
            </form>
          )}

          <div className="mt-6 pt-5 border-t border-[#E3E2DD] dark:border-[#2A2F37] flex items-center justify-between text-xs text-[#6C7078] dark:text-[#8E94A0]">
            <span>Passwords are stored salted and hashed locally.</span>
            <button
              type="button"
              onClick={onBackToMarketplace}
              className="text-[#141517] dark:text-[#F2F3F5] font-medium hover:underline cursor-pointer whitespace-nowrap"
            >
              Back to Browse Cars
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
