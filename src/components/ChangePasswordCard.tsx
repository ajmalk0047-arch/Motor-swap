import { FormEvent, useState } from 'react';
import { AlertCircle, CheckCircle2, Lock } from 'lucide-react';
import { SellerAccount } from '../types';
import { generateSalt, hashPassword, verifySellerPassword } from '../lib/auth';

interface ChangePasswordCardProps {
  account: SellerAccount;
  onPasswordChanged: (passwordSalt: string, passwordHash: string) => void;
}

export function ChangePasswordCard({
  account,
  onPasswordChanged,
}: ChangePasswordCardProps) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess(false);

    if (!currentPassword) {
      setError('Please enter your current password.');
      return;
    }
    if (newPassword.length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('New password and confirmation do not match.');
      return;
    }
    if (newPassword === currentPassword) {
      setError('New password must be different from your current password.');
      return;
    }

    setSaving(true);
    try {
      const ok = await verifySellerPassword(account, currentPassword);
      if (!ok) {
        setError('Your current password is incorrect.');
        return;
      }
      const nextSalt = generateSalt();
      const nextHash = await hashPassword(newPassword, nextSalt);
      onPasswordChanged(nextSalt, nextHash);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setSuccess(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-lg bg-[#FFFFFF] dark:bg-[#171A1F] border border-[#E3E2DD] dark:border-[#2A2F37] rounded-xl p-6 space-y-5">
      <div className="flex items-start gap-3 pb-4 border-b border-[#E3E2DD] dark:border-[#2A2F37]">
        <div className="w-10 h-10 rounded-lg bg-[#E8F1EC] dark:bg-[#143024] text-[#0F5132] dark:text-[#57C28D] flex items-center justify-center shrink-0">
          <Lock className="w-5 h-5" />
        </div>
        <div>
          <h2 className="font-display text-lg font-bold text-[#141517] dark:text-[#F2F3F5]">
            Change Password
          </h2>
          <p className="text-xs text-[#6C7078] dark:text-[#8E94A0] mt-0.5">
            Update the password for <strong>{account.email}</strong>. Stored salted and hashed in your browser.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-[#52565E] dark:text-[#B1B6C0] mb-1">
            Current Password
          </label>
          <input
            type="password"
            value={currentPassword}
            onChange={(e) => {
              setCurrentPassword(e.target.value);
              setSuccess(false);
            }}
            placeholder="Enter current password"
            required
            autoComplete="current-password"
            className="w-full px-3.5 py-2.5 text-sm border border-[#E3E2DD] dark:border-[#2A2F37] bg-[#FFFFFF] dark:bg-[#0F1114] rounded-lg text-[#141517] dark:text-[#F2F3F5]"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-[#52565E] dark:text-[#B1B6C0] mb-1">
            New Password
          </label>
          <input
            type="password"
            value={newPassword}
            onChange={(e) => {
              setNewPassword(e.target.value);
              setSuccess(false);
            }}
            placeholder="Minimum 6 characters"
            required
            autoComplete="new-password"
            className="w-full px-3.5 py-2.5 text-sm border border-[#E3E2DD] dark:border-[#2A2F37] bg-[#FFFFFF] dark:bg-[#0F1114] rounded-lg text-[#141517] dark:text-[#F2F3F5]"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-[#52565E] dark:text-[#B1B6C0] mb-1">
            Confirm New Password
          </label>
          <input
            type="password"
            value={confirmPassword}
            onChange={(e) => {
              setConfirmPassword(e.target.value);
              setSuccess(false);
            }}
            placeholder="Re-enter new password"
            required
            autoComplete="new-password"
            className="w-full px-3.5 py-2.5 text-sm border border-[#E3E2DD] dark:border-[#2A2F37] bg-[#FFFFFF] dark:bg-[#0F1114] rounded-lg text-[#141517] dark:text-[#F2F3F5]"
          />
        </div>

        {error && (
          <div className="flex items-start gap-2 text-xs font-medium text-[#B42318] dark:text-[#F97066] bg-[#FEF3F2] dark:bg-[#2F1617] px-3.5 py-2.5 rounded-lg">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="flex items-center gap-2 text-xs font-medium text-[#0F5132] dark:text-[#57C28D] bg-[#E8F1EC] dark:bg-[#143024] px-3.5 py-2.5 rounded-lg">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>Password updated successfully. Use your new password next time you sign in.</span>
          </div>
        )}

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#0F5132] rounded-lg hover:bg-[#0B3D25] dark:bg-[#177245] dark:hover:bg-[#1D8753] disabled:opacity-60 transition-colors cursor-pointer"
        >
          <Lock className="w-4 h-4" />
          {saving ? 'Updating...' : 'Update Password'}
        </button>
      </form>
    </div>
  );
}
