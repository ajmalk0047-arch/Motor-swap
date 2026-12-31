import { useState, FormEvent } from 'react';
import { ShieldCheck, Lock, UserPlus, AlertCircle, MailCheck, CheckCircle2 } from 'lucide-react';
import { SellerAccount } from '../types';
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

  // Registration form state (email verification + phone number only — no ID proof needed)
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('Bengaluru');
  const [sentCode, setSentCode] = useState<string | null>(null);
  const [enteredCode, setEnteredCode] = useState('');
  const [emailVerified, setEmailVerified] = useState(false);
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

  const handleSendVerificationCode = () => {
    setError('');
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setError('Please enter a valid email address before requesting a verification code.');
      return;
    }
    if (sellers.some((s) => s.email.toLowerCase() === normalizedEmail)) {
      setError('An account with this email already exists. Please sign in instead.');
      return;
    }
    const code = String(Math.floor(100000 + Math.random() * 900000));
    setSentCode(code);
    setEnteredCode('');
    setEmailVerified(false);
  };

  const handleVerifyCode = () => {
    setError('');
    if (!sentCode) return;
    if (enteredCode.trim() !== sentCode) {
      setError('That verification code does not match. Please double-check and try again.');
      return;
    }
    setEmailVerified(true);
  };

  const handleRegister = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    const normalizedEmail = email.trim().toLowerCase();
    if (!fullName.trim() || !normalizedEmail || !phone.trim()) {
      setError('Please enter your full name, email address, and phone number.');
      return;
    }
    if (phone.replace(/\D/g, '').length < 10) {
      setError('Please enter a valid 10-digit phone number.');
      return;
    }
    if (sellers.some((s) => s.email.toLowerCase() === normalizedEmail)) {
      setError('An account with this email already exists. Please sign in instead.');
      return;
    }
    if (!emailVerified) {
      setError('Please verify your email address using the 6-digit code before creating your account.');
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
        emailVerified: true,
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

  return (
    <div className="max-w-[1040px] mx-auto px-6 lg:px-8 py-12 lg:py-16">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
        {/* Left Accountability Context */}
        <div className="lg:col-span-5 space-y-6">
          <div>
            <p className="text-xs font-medium text-[#0F5132] dark:text-[#57C28D]">Separate seller access</p>
            <h1 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#141517] dark:text-[#F2F3F5] text-balance">
              Simple email &amp; phone verified seller accounts.
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[#52565E] dark:text-[#B1B6C0]">
              Register in seconds with just your verified email and phone number — no ID proof upload needed. Every car listing stays linked to your account for buyer trust.
            </p>
          </div>

          <div className="pt-5 border-t border-[#E3E2DD] dark:border-[#2A2F37] space-y-4">
            <div className="flex items-start gap-3">
              <MailCheck className="w-5 h-5 text-[#0F5132] dark:text-[#57C28D] shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-[#141517] dark:text-[#F2F3F5]">Email &amp; phone verification</p>
                <p className="text-xs text-[#52565E] dark:text-[#B1B6C0] mt-0.5">
                  No government ID required. Just confirm your email code and phone number to start listing cars for ₹50.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Lock className="w-5 h-5 text-[#0F5132] dark:text-[#57C28D] shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-[#141517] dark:text-[#F2F3F5]">Admin review before going live</p>
                <p className="text-xs text-[#52565E] dark:text-[#B1B6C0] mt-0.5">
                  After submitting car details and paying ₹50 via Google Pay QR, listings are approved by the admin before appearing to buyers.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-[#0F5132] dark:text-[#57C28D] shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-[#141517] dark:text-[#F2F3F5]">Buyer protection</p>
                <p className="text-xs text-[#52565E] dark:text-[#B1B6C0] mt-0.5">
                  Admins can review scam reports, suspend offending accounts, and hide flagged ads instantly.
                </p>
              </div>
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
                mode === 'login'
                  ? 'bg-[#FFFFFF] dark:bg-[#171A1F] text-[#141517] dark:text-[#F2F3F5] shadow-xs'
                  : 'text-[#52565E] dark:text-[#B1B6C0] hover:text-[#141517] dark:hover:text-[#F2F3F5]'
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
                mode === 'register'
                  ? 'bg-[#FFFFFF] dark:bg-[#171A1F] text-[#141517] dark:text-[#F2F3F5] shadow-xs'
                  : 'text-[#52565E] dark:text-[#B1B6C0] hover:text-[#141517] dark:hover:text-[#F2F3F5]'
              }`}
            >
              Register as Seller
            </button>
          </div>

          {mode === 'login' ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#52565E] dark:text-[#B1B6C0] mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="seller@example.com"
                  required
                  autoComplete="email"
                  className="w-full px-3.5 py-2.5 text-sm border border-[#E3E2DD] dark:border-[#2A2F37] bg-[#FFFFFF] dark:bg-[#0F1114] rounded-lg text-[#141517] dark:text-[#F2F3F5]"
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
                  placeholder="Enter your password"
                  required
                  autoComplete="current-password"
                  className="w-full px-3.5 py-2.5 text-sm border border-[#E3E2DD] dark:border-[#2A2F37] bg-[#FFFFFF] dark:bg-[#0F1114] rounded-lg text-[#141517] dark:text-[#F2F3F5]"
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
                    placeholder="Your name"
                    required
                    className="w-full px-3 py-2 text-sm border border-[#E3E2DD] dark:border-[#2A2F37] bg-[#FFFFFF] dark:bg-[#0F1114] rounded-lg text-[#141517] dark:text-[#F2F3F5]"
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
                    className="w-full px-3 py-2 text-sm border border-[#E3E2DD] dark:border-[#2A2F37] bg-[#FFFFFF] dark:bg-[#0F1114] rounded-lg text-[#141517] dark:text-[#F2F3F5]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#52565E] dark:text-[#B1B6C0] mb-1">Email Address *</label>
                  <div className="flex gap-2">
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        setEmailVerified(false);
                        setSentCode(null);
                      }}
                      placeholder="you@example.com"
                      required
                      disabled={emailVerified}
                      className="flex-1 min-w-0 px-3 py-2 text-sm border border-[#E3E2DD] dark:border-[#2A2F37] bg-[#FFFFFF] dark:bg-[#0F1114] rounded-lg text-[#141517] dark:text-[#F2F3F5] disabled:opacity-70"
                    />
                    {!emailVerified && (
                      <button
                        type="button"
                        onClick={handleSendVerificationCode}
                        className="px-3 py-2 text-xs font-semibold text-[#0F5132] dark:text-[#57C28D] border border-[#0F5132]/30 dark:border-[#57C28D]/30 rounded-lg hover:bg-[#E8F1EC] dark:hover:bg-[#143024] whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {sentCode ? 'Resend' : 'Send Code'}
                      </button>
                    )}
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#52565E] dark:text-[#B1B6C0] mb-1">City</label>
                  <select
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-[#E3E2DD] dark:border-[#2A2F37] bg-[#FFFFFF] dark:bg-[#0F1114] rounded-lg text-[#141517] dark:text-[#F2F3F5]"
                  >
                    {INDIAN_CITIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>

              {sentCode && !emailVerified && (
                <div className="rounded-lg border border-[#E3E2DD] dark:border-[#2A2F37] bg-[#F7F7F5] dark:bg-[#0F1114] p-3.5 space-y-2.5">
                  <p className="text-xs text-[#52565E] dark:text-[#B1B6C0]">
                    Verification code generated (local preview — no mail server attached):{' '}
                    <span className="font-mono font-bold text-[#0F5132] dark:text-[#57C28D] tracking-widest">
                      {sentCode}
                    </span>
                  </p>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      maxLength={6}
                      value={enteredCode}
                      onChange={(e) => setEnteredCode(e.target.value.replace(/\D/g, ''))}
                      placeholder="Enter 6-digit code"
                      className="flex-1 px-3 py-2 text-sm border border-[#E3E2DD] dark:border-[#2A2F37] bg-[#FFFFFF] dark:bg-[#171A1F] rounded-lg font-mono tracking-widest text-[#141517] dark:text-[#F2F3F5]"
                    />
                    <button
                      type="button"
                      onClick={handleVerifyCode}
                      className="px-4 py-2 text-xs font-semibold text-white bg-[#0F5132] rounded-lg hover:bg-[#0B3D25] dark:bg-[#177245] dark:hover:bg-[#1D8753] cursor-pointer whitespace-nowrap"
                    >
                      Verify Email
                    </button>
                  </div>
                </div>
              )}

              {emailVerified && (
                <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F5132] dark:text-[#57C28D]">
                  <CheckCircle2 className="w-4 h-4" />
                  Email verified successfully
                </p>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#52565E] dark:text-[#B1B6C0] mb-1">Password *</label>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Min. 6 characters"
                    required
                    className="w-full px-3 py-2 text-sm border border-[#E3E2DD] dark:border-[#2A2F37] bg-[#FFFFFF] dark:bg-[#0F1114] rounded-lg text-[#141517] dark:text-[#F2F3F5]"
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
                    className="w-full px-3 py-2 text-sm border border-[#E3E2DD] dark:border-[#2A2F37] bg-[#FFFFFF] dark:bg-[#0F1114] rounded-lg text-[#141517] dark:text-[#F2F3F5]"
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
                {submitting ? 'Creating account...' : 'Create Seller Account'}
              </button>
            </form>
          )}

          <div className="mt-6 pt-5 border-t border-[#E3E2DD] dark:border-[#2A2F37] flex flex-wrap items-center justify-between gap-2 text-xs text-[#6C7078] dark:text-[#8E94A0]">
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
