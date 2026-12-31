import { ChangeEvent, FormEvent, useState } from 'react';
import { CheckCircle2, QrCode, Trash2, Upload } from 'lucide-react';
import { PaymentConfig } from '../types';
import { LISTING_FEE_INR } from '../lib/format';
import { GPayQrCard } from './GPayQrCard';

interface AdminPaymentSettingsProps {
  paymentConfig: PaymentConfig;
  onSavePaymentConfig: (next: PaymentConfig) => void;
}

function resizeQrImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the QR image file.'));
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const img = new Image();
      img.onerror = () => reject(new Error('The selected file is not a valid image.'));
      img.onload = () => {
        const maxSide = 640;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(dataUrl);
          return;
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/png'));
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

export function AdminPaymentSettings({
  paymentConfig,
  onSavePaymentConfig,
}: AdminPaymentSettingsProps) {
  const [upiId, setUpiId] = useState(paymentConfig.upiId);
  const [payeeName, setPayeeName] = useState(paymentConfig.payeeName || 'Motor Swap');
  const [qrImageUrl, setQrImageUrl] = useState<string | undefined>(paymentConfig.qrImageUrl);
  const [error, setError] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);

  const previewConfig: PaymentConfig = {
    upiId: upiId.trim(),
    payeeName: payeeName.trim() || 'Motor Swap',
    qrImageUrl,
  };

  const handleUploadQr = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setError('Please upload a valid PNG, JPG, or WebP screenshot of your Google Pay QR.');
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      setError('Please choose an image smaller than 15 MB.');
      return;
    }

    setError('');
    setSavedNotice(false);
    try {
      const resized = await resizeQrImage(file);
      setQrImageUrl(resized);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to process QR image.');
    }
  };

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    const cleanUpi = upiId.trim();
    if (cleanUpi && !/^[^\s@]+@[^\s@]+$/.test(cleanUpi)) {
      setError('Please enter a valid Google Pay UPI ID (for example, yourname@okaxis).');
      return;
    }
    if (!cleanUpi && !qrImageUrl) {
      setError('Enter your Google Pay UPI ID or upload your GPay QR screenshot before saving.');
      return;
    }
    setError('');
    onSavePaymentConfig({
      upiId: cleanUpi,
      payeeName: payeeName.trim() || 'Motor Swap',
      qrImageUrl,
      updatedAt: new Date().toISOString(),
    });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 3000);
  };

  const handleClearAll = () => {
    setUpiId('');
    setPayeeName('Motor Swap');
    setQrImageUrl(undefined);
    setError('');
    setSavedNotice(false);
    onSavePaymentConfig({
      upiId: '',
      payeeName: 'Motor Swap',
      qrImageUrl: undefined,
      updatedAt: new Date().toISOString(),
    });
  };

  return (
    <div className="space-y-6">
      <div className="bg-[#FFFFFF] dark:bg-[#171A1F] border border-[#E3E2DD] dark:border-[#2A2F37] rounded-xl p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-[#E3E2DD] dark:border-[#2A2F37]">
          <div>
            <h2 className="font-display text-xl font-bold text-[#141517] dark:text-[#F2F3F5] flex items-center gap-2">
              <QrCode className="w-5 h-5 text-[#0F5132] dark:text-[#57C28D]" />
              Google Pay QR &amp; Payment Settings
            </h2>
            <p className="mt-1 text-sm text-[#52565E] dark:text-[#B1B6C0]">
              Add your real Google Pay UPI ID to auto-generate a scannable ₹50 QR code, or upload your GPay QR screenshot directly.
            </p>
          </div>
        </div>

        <form onSubmit={handleSave} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#52565E] dark:text-[#B1B6C0] mb-1">
                Your Google Pay UPI ID
              </label>
              <input
                type="text"
                value={upiId}
                onChange={(e) => {
                  setUpiId(e.target.value);
                  setSavedNotice(false);
                }}
                placeholder="yourname@okaxis"
                className="w-full px-3 py-2.5 text-sm border border-[#E3E2DD] dark:border-[#2A2F37] bg-[#FFFFFF] dark:bg-[#0F1114] rounded-lg font-mono text-[#141517] dark:text-[#F2F3F5]"
              />
              <p className="mt-1 text-xs text-[#6C7078] dark:text-[#8E94A0]">
                Auto-generates a ₹50 scannable UPI QR and mobile GPay link.
              </p>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#52565E] dark:text-[#B1B6C0] mb-1">
                Payee Name Shown in GPay
              </label>
              <input
                type="text"
                value={payeeName}
                onChange={(e) => {
                  setPayeeName(e.target.value);
                  setSavedNotice(false);
                }}
                placeholder="Motor Swap"
                className="w-full px-3 py-2.5 text-sm border border-[#E3E2DD] dark:border-[#2A2F37] bg-[#FFFFFF] dark:bg-[#0F1114] rounded-lg text-[#141517] dark:text-[#F2F3F5]"
              />
              <p className="mt-1 text-xs text-[#6C7078] dark:text-[#8E94A0]">
                Sellers see this name when scanning your QR code.
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-medium text-[#52565E] dark:text-[#B1B6C0]">
              Or Upload Your Google Pay QR Screenshot (optional)
            </label>
            <div className="flex flex-wrap items-center gap-2.5">
              <label className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-[#141517] dark:text-[#F2F3F5] border border-[#E3E2DD] dark:border-[#2A2F37] rounded-lg hover:bg-[#EFEEEA] dark:hover:bg-[#262B33] transition-colors cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                {qrImageUrl ? 'Replace QR Screenshot' : 'Upload GPay QR Image'}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleUploadQr}
                  className="hidden"
                />
              </label>

              {qrImageUrl && (
                <button
                  type="button"
                  onClick={() => {
                    setQrImageUrl(undefined);
                    setSavedNotice(false);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#B42318] dark:text-[#F97066] border border-[#E3E2DD] dark:border-[#2A2F37] rounded-lg hover:bg-[#FEF3F2] dark:hover:bg-[#3A1B1D] transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Remove Uploaded Image
                </button>
              )}
            </div>
            <p className="text-xs text-[#6C7078] dark:text-[#8E94A0]">
              If you upload a QR screenshot, sellers see it directly. Otherwise, the QR code is generated from your UPI ID above.
            </p>
          </div>

          <div className="pt-2 space-y-2">
            <p className="text-xs font-semibold text-[#141517] dark:text-[#F2F3F5]">
              Live Checkout Preview
            </p>
            <GPayQrCard
              paymentConfig={previewConfig}
              amount={LISTING_FEE_INR}
              note="Motor Swap ₹50 Listing Fee"
            />
          </div>

          {error && (
            <p className="text-xs font-medium text-[#B42318] dark:text-[#F97066]">{error}</p>
          )}
          {savedNotice && (
            <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0F5132] dark:text-[#57C28D]">
              <CheckCircle2 className="w-4 h-4" />
              Google Pay QR settings saved. Sellers will see this QR code during ₹50 checkout.
            </p>
          )}

          <div className="pt-4 border-t border-[#E3E2DD] dark:border-[#2A2F37] flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={handleClearAll}
              className="px-4 py-2 text-xs font-medium text-[#52565E] dark:text-[#B1B6C0] border border-[#E3E2DD] dark:border-[#2A2F37] rounded-lg hover:text-[#141517] dark:hover:text-[#F2F3F5] hover:bg-[#EFEEEA] dark:hover:bg-[#262B33] cursor-pointer"
            >
              Reset Settings
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#0F5132] rounded-lg hover:bg-[#0B3D25] dark:bg-[#177245] dark:hover:bg-[#1D8753] transition-colors cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              Save GPay QR Settings
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
