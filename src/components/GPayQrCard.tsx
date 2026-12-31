import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, ExternalLink, QrCode } from 'lucide-react';
import { PaymentConfig } from '../types';
import { formatINR } from '../lib/format';

interface GPayQrCardProps {
  paymentConfig: PaymentConfig;
  amount: number;
  note: string;
  compact?: boolean;
}

export function buildUpiPaymentLink(
  upiId: string,
  payeeName: string,
  amount: number,
  note: string
): string {
  const params = new URLSearchParams({
    pa: upiId.trim(),
    pn: payeeName.trim() || 'Motor Swap',
    am: amount.toFixed(2),
    cu: 'INR',
    tn: note.trim() || 'Motor Swap Listing Fee',
  });
  return `upi://pay?${params.toString()}`;
}

export function GPayQrCard({
  paymentConfig,
  amount,
  note,
  compact = false,
}: GPayQrCardProps) {
  const cleanUpi = paymentConfig.upiId.trim();
  const hasValidUpi = /^[^\s@]+@[^\s@]+$/.test(cleanUpi);
  const hasUploadedQr = Boolean(paymentConfig.qrImageUrl);
  const upiLink = hasValidUpi
    ? buildUpiPaymentLink(cleanUpi, paymentConfig.payeeName, amount, note)
    : '';

  const [generatedQrUrl, setGeneratedQrUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let cancelled = false;
    if (!hasValidUpi || hasUploadedQr) {
      setGeneratedQrUrl('');
      return;
    }

    QRCode.toDataURL(upiLink, {
      width: 280,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#141517',
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (!cancelled) setGeneratedQrUrl(url);
      })
      .catch(() => {
        if (!cancelled) setGeneratedQrUrl('');
      });

    return () => {
      cancelled = true;
    };
  }, [upiLink, hasValidUpi, hasUploadedQr]);

  const handleCopyUpi = async () => {
    if (!hasValidUpi) return;
    try {
      await navigator.clipboard.writeText(cleanUpi);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failures gracefully
    }
  };

  const qrSrc = paymentConfig.qrImageUrl || generatedQrUrl;

  if (!hasUploadedQr && !hasValidUpi) {
    return (
      <div className="bg-[#F7F7F5] dark:bg-[#0F1114] border border-dashed border-[#C9C7C0] dark:border-[#3A414E] rounded-xl p-5 text-center space-y-2">
        <div className="w-11 h-11 rounded-xl bg-[#FFFFFF] dark:bg-[#171A1F] border border-[#E3E2DD] dark:border-[#2A2F37] flex items-center justify-center mx-auto text-[#52565E] dark:text-[#B1B6C0]">
          <QrCode className="w-5 h-5" />
        </div>
        <p className="text-sm font-semibold text-[#141517] dark:text-[#F2F3F5]">
          Google Pay QR not configured yet
        </p>
        <p className="text-xs text-[#6C7078] dark:text-[#8E94A0] max-w-sm mx-auto leading-relaxed">
          Sign in as Admin and open the <strong>Payment QR</strong> tab to enter your real Google Pay UPI ID or upload your GPay QR screenshot.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-[#F7F7F5] dark:bg-[#0F1114] border border-[#E3E2DD] dark:border-[#2A2F37] rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row items-center gap-4 sm:gap-5">
      {/* Crisp white quiet-zone QR container for reliable scanning even in dark mode */}
      <div
        className={`bg-white p-2.5 rounded-xl border border-[#E3E2DD] shrink-0 shadow-xs flex items-center justify-center ${
          compact ? 'w-36 h-36' : 'w-48 h-48'
        }`}
      >
        {qrSrc ? (
          <img
            src={qrSrc}
            alt={`Google Pay QR code to pay ${formatINR(amount)} to ${paymentConfig.payeeName || 'Motor Swap'}`}
            className="w-full h-full object-contain rounded-md"
          />
        ) : (
          <div className="text-xs text-[#6C7078] text-center">Generating QR...</div>
        )}
      </div>

      <div className="flex-1 min-w-0 text-center sm:text-left space-y-2.5">
        <div>
          <p className="text-xs font-medium text-[#0F5132] dark:text-[#57C28D]">
            Scan with Google Pay or any UPI app
          </p>
          <p className="mt-0.5 font-display text-lg font-bold text-[#141517] dark:text-[#F2F3F5]">
            Pay {formatINR(amount, true)} to {paymentConfig.payeeName || 'Motor Swap'}
          </p>
        </div>

        {hasValidUpi && (
          <div className="inline-flex items-center gap-2 max-w-full px-3 py-1.5 rounded-lg bg-[#FFFFFF] dark:bg-[#171A1F] border border-[#E3E2DD] dark:border-[#2A2F37]">
            <span className="font-mono text-xs text-[#141517] dark:text-[#F2F3F5] truncate">
              {cleanUpi}
            </span>
            <button
              type="button"
              onClick={handleCopyUpi}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#0F5132] dark:text-[#57C28D] hover:underline shrink-0 cursor-pointer"
              aria-label="Copy Google Pay UPI ID"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  Copy
                </>
              )}
            </button>
          </div>
        )}

        {hasValidUpi && (
          <div>
            <a
              href={upiLink}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#141517] dark:text-[#F2F3F5] bg-[#FFFFFF] dark:bg-[#171A1F] border border-[#E3E2DD] dark:border-[#2A2F37] rounded-lg hover:bg-[#EFEEEA] dark:hover:bg-[#262B33] transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Open Google Pay App ({formatINR(amount)})
            </a>
          </div>
        )}

        <p className="text-[11px] text-[#6C7078] dark:text-[#8E94A0] leading-relaxed">
          {hasUploadedQr
            ? 'Showing the uploaded Google Pay QR code. Enter your 12-digit UTR / transaction ID below after paying.'
            : 'Pre-filled with ₹50 listing charge. After paying, enter your 12-digit UTR / transaction ID below.'}
        </p>
      </div>
    </div>
  );
}
