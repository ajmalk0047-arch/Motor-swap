import { X, Printer, Download, CheckCircle2 } from 'lucide-react';
import { PaymentRecord } from '../types';
import { CURRENT_SELLER_NAME, formatDateTime, formatINR } from '../lib/format';

interface ReceiptModalProps {
  payment: PaymentRecord;
  sellerName?: string;
  onClose: () => void;
}

export function ReceiptModal({ payment, sellerName, onClose }: ReceiptModalProps) {
  const displayName = sellerName || CURRENT_SELLER_NAME;
  const handleDownload = () => {
    const content = [
      'Motor Swap — Official ₹50 Listing Fee Receipt',
      '-------------------------------------------',
      `Receipt ID:      ${payment.receiptId}`,
      `Date & Time:     ${formatDateTime(payment.paidAt)}`,
      `Seller:          ${displayName}`,
      `Vehicle Listed:  ${payment.listingTitle}`,
      `Payment Method:  ${payment.method}`,
      `Reference:       ${payment.reference}`,
      `Listing Charge:  ${formatINR(payment.amount, true)}`,
      `Sale Commission: ₹0.00 (0%)`,
      `Status:          ${payment.status.toUpperCase()}`,
      `Notes:           ${payment.note}`,
      '',
      'Thank you for listing with Motor Swap.',
    ].join('\n');

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${payment.receiptId}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="receipt-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-[#FFFFFF] dark:bg-[#171A1F] rounded-xl w-full max-w-md border border-[#E3E2DD] dark:border-[#2A2F37] shadow-xl overflow-hidden printable-receipt">
        <div className="px-6 py-4 border-b border-[#E3E2DD] dark:border-[#2A2F37] flex items-center justify-between gap-4 no-print">
          <h2 id="receipt-title" className="font-display text-lg font-bold text-[#141517] dark:text-[#F2F3F5]">
            Fee Receipt
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 inline-flex items-center justify-center rounded-lg text-[#52565E] dark:text-[#B1B6C0] hover:bg-[#EFEEEA] dark:hover:bg-[#262B33] cursor-pointer"
            aria-label="Close receipt"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div className="flex items-start justify-between gap-4 pb-5 border-b border-[#E3E2DD] dark:border-[#2A2F37]">
            <div>
              <p className="font-display text-xl font-bold text-[#141517] dark:text-[#F2F3F5]">Motor Swap</p>
              <p className="text-xs text-[#6C7078] dark:text-[#8E94A0] mt-0.5">Flat ₹50 Seller Listing Charge</p>
            </div>
            <div className="text-right">
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F5132] dark:text-[#57C28D]">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {payment.status === 'paid' ? 'Paid' : payment.status === 'refunded' ? 'Refunded' : 'Pending'}
              </span>
              <p className="font-mono text-xs text-[#52565E] dark:text-[#B1B6C0] mt-0.5 tabular-nums">{payment.receiptId}</p>
            </div>
          </div>

          <dl className="space-y-3 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-[#6C7078] dark:text-[#8E94A0]">Car Listed</dt>
              <dd className="font-medium text-[#141517] dark:text-[#F2F3F5] text-right">{payment.listingTitle}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-[#6C7078] dark:text-[#8E94A0]">Seller</dt>
              <dd className="text-[#141517] dark:text-[#F2F3F5] text-right">{displayName}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-[#6C7078] dark:text-[#8E94A0]">Date & Time</dt>
              <dd className="font-mono text-xs text-[#141517] dark:text-[#F2F3F5] text-right tabular-nums">
                {formatDateTime(payment.paidAt)}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-[#6C7078] dark:text-[#8E94A0]">Payment Method</dt>
              <dd className="text-[#141517] dark:text-[#F2F3F5] text-right">{payment.method}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-[#6C7078] dark:text-[#8E94A0]">Reference</dt>
              <dd className="font-mono text-xs text-[#141517] dark:text-[#F2F3F5] text-right">{payment.reference}</dd>
            </div>
          </dl>

          <div className="pt-4 border-t border-[#E3E2DD] dark:border-[#2A2F37] space-y-2 text-sm">
            <div className="flex justify-between text-[#52565E] dark:text-[#B1B6C0]">
              <span>Listing Fee</span>
              <span className="font-mono tabular-nums text-[#141517] dark:text-[#F2F3F5]">{formatINR(payment.amount, true)}</span>
            </div>
            <div className="flex justify-between text-[#52565E] dark:text-[#B1B6C0]">
              <span>Sale Commission</span>
              <span className="font-mono tabular-nums text-[#0F5132] dark:text-[#57C28D]">₹0.00</span>
            </div>
            <div className="flex justify-between pt-2 border-t border-[#E3E2DD] dark:border-[#2A2F37] font-semibold text-[#141517] dark:text-[#F2F3F5]">
              <span>Total Paid</span>
              <span className="font-mono text-lg tabular-nums">{formatINR(payment.amount, true)}</span>
            </div>
          </div>

          <p className="text-xs text-[#6C7078] dark:text-[#8E94A0]">{payment.note}</p>
        </div>

        <div className="px-6 py-4 bg-[#F7F7F5] dark:bg-[#0F1114] border-t border-[#E3E2DD] dark:border-[#2A2F37] flex items-center justify-end gap-3 no-print">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#141517] dark:text-[#F2F3F5] bg-[#FFFFFF] dark:bg-[#171A1F] border border-[#E3E2DD] dark:border-[#2A2F37] rounded-lg hover:bg-[#EFEEEA] dark:hover:bg-[#262B33] transition-colors cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            Print
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#141517] rounded-lg hover:bg-[#2A2C30] dark:bg-[#F2F3F5] dark:text-[#0F1114] dark:hover:bg-[#DFE2E7] transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Download Receipt
          </button>
        </div>
      </div>
    </div>
  );
}
