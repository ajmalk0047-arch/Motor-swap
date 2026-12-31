import { useState, FormEvent } from 'react';
import { X, CheckCircle2, Phone, Flag } from 'lucide-react';
import { CarListing, ScamReportReason } from '../types';
import { formatINR, formatNumberIN, formatShortDate } from '../lib/format';
import { CarImage } from './CarImage';

interface CarDetailModalProps {
  car: CarListing;
  onClose: () => void;
  onSubmitInquiry: (car: CarListing, buyerName: string, buyerPhone: string, message: string) => void;
  onSubmitReport: (
    car: CarListing,
    reporterName: string,
    reporterPhone: string,
    reason: ScamReportReason,
    details: string
  ) => void;
}

export function CarDetailModal({
  car,
  onClose,
  onSubmitInquiry,
  onSubmitReport,
}: CarDetailModalProps) {
  const [showPhone, setShowPhone] = useState(false);
  const [buyerName, setBuyerName] = useState('');
  const [buyerPhone, setBuyerPhone] = useState('');
  const [message, setMessage] = useState(
    `Hi, I am interested in your ${car.year} ${car.title}. Is it still available for inspection?`
  );
  const [submitted, setSubmitted] = useState(false);
  const [formError, setFormError] = useState('');

  // Report scam state
  const [reportOpen, setReportOpen] = useState(false);
  const [reporterName, setReporterName] = useState('');
  const [reporterPhone, setReporterPhone] = useState('');
  const [reportReason, setReportReason] = useState<ScamReportReason>('Advance payment scam');
  const [reportDetails, setReportDetails] = useState('');
  const [reportSent, setReportSent] = useState(false);
  const [reportError, setReportError] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!buyerName.trim() || !buyerPhone.trim()) {
      setFormError('Please enter your name and phone number.');
      return;
    }
    setFormError('');
    onSubmitInquiry(car, buyerName.trim(), buyerPhone.trim(), message.trim());
    setSubmitted(true);
  };

  const handleReportSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!reporterName.trim() || !reporterPhone.trim() || !reportDetails.trim()) {
      setReportError('Please provide your name, phone number, and what happened.');
      return;
    }
    setReportError('');
    onSubmitReport(
      car,
      reporterName.trim(),
      reporterPhone.trim(),
      reportReason,
      reportDetails.trim()
    );
    setReportSent(true);
  };

  const specs = [
    { label: 'Year', value: String(car.year) },
    { label: 'Driven', value: `${formatNumberIN(car.mileageKm)} km` },
    { label: 'Fuel', value: car.fuel },
    { label: 'Transmission', value: car.transmission },
    { label: 'Ownership', value: car.ownership },
    { label: 'Registration', value: car.registrationCode },
    { label: 'Color', value: car.color },
    { label: 'Insurance', value: car.insuranceValidTill },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="car-detail-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-[#FFFFFF] dark:bg-[#171A1F] rounded-xl w-full max-w-4xl max-h-[90vh] overflow-y-auto shadow-xl border border-[#E3E2DD] dark:border-[#2A2F37]">
        <div className="sticky top-0 z-10 bg-[#FFFFFF] dark:bg-[#171A1F] border-b border-[#E3E2DD] dark:border-[#2A2F37] px-6 py-4 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#6C7078] dark:text-[#8E94A0] truncate">
              {car.bodyType} · {car.city} · Listed {formatShortDate(car.createdAt)}
            </p>
            <h2 id="car-detail-title" className="font-display text-xl font-bold text-[#141517] dark:text-[#F2F3F5] truncate">
              {car.year} {car.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 inline-flex items-center justify-center rounded-lg text-[#52565E] dark:text-[#B1B6C0] hover:bg-[#EFEEEA] dark:hover:bg-[#262B33] hover:text-[#141517] dark:hover:text-[#F2F3F5] transition-colors shrink-0 cursor-pointer"
            aria-label="Close car details"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 space-y-6">
            <div className="aspect-[4/3] w-full rounded-xl overflow-hidden bg-[#EFEEEA] dark:bg-[#22262D]">
              <CarImage
                src={car.imageUrl}
                alt={`${car.year} ${car.title}`}
                className="w-full h-full object-cover"
              />
            </div>

            <div>
              <h3 className="text-sm font-semibold text-[#141517] dark:text-[#F2F3F5] mb-3">Vehicle Specifications</h3>
              <dl className="grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-4 border-t border-[#E3E2DD] dark:border-[#2A2F37] pt-4">
                {specs.map((item) => (
                  <div key={item.label}>
                    <dt className="text-xs text-[#6C7078] dark:text-[#8E94A0]">{item.label}</dt>
                    <dd className="mt-0.5 text-sm font-medium text-[#141517] dark:text-[#F2F3F5] tabular-nums">{item.value}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="border-t border-[#E3E2DD] dark:border-[#2A2F37] pt-4">
              <h3 className="text-sm font-semibold text-[#141517] dark:text-[#F2F3F5] mb-2">Seller Notes</h3>
              <p className="text-sm leading-relaxed text-[#52565E] dark:text-[#B1B6C0]">{car.description}</p>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-4">
            <div className="bg-[#F7F7F5] dark:bg-[#0F1114] border border-[#E3E2DD] dark:border-[#2A2F37] rounded-xl p-5 space-y-5">
              <div>
                <p className="text-xs text-[#6C7078] dark:text-[#8E94A0]">Direct asking price</p>
                <p className="mt-1 font-mono text-3xl font-semibold text-[#141517] dark:text-[#F2F3F5] tabular-nums">
                  {formatINR(car.price)}
                </p>
                <p className="mt-1 text-xs text-[#0F5132] dark:text-[#57C28D]">
                  Zero buyer commission · Verified seller account
                </p>
              </div>

              <div className="border-t border-[#E3E2DD] dark:border-[#2A2F37] pt-4 flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs text-[#6C7078] dark:text-[#8E94A0]">Private Owner</p>
                  <p className="text-sm font-semibold text-[#141517] dark:text-[#F2F3F5]">{car.sellerName}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowPhone((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#141517] dark:text-[#F2F3F5] bg-[#FFFFFF] dark:bg-[#171A1F] border border-[#E3E2DD] dark:border-[#2A2F37] rounded-lg hover:bg-[#EFEEEA] dark:hover:bg-[#262B33] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Phone className="w-3.5 h-3.5" />
                  {showPhone ? car.sellerPhone : 'Show Phone'}
                </button>
              </div>

              <div className="border-t border-[#E3E2DD] dark:border-[#2A2F37] pt-4">
                <h3 className="text-sm font-semibold text-[#141517] dark:text-[#F2F3F5] mb-3">Send an Inquiry</h3>
                {submitted ? (
                  <div className="bg-[#E8F1EC] dark:bg-[#143024] text-[#0F5132] dark:text-[#57C28D] rounded-lg p-4 text-sm space-y-1">
                    <div className="flex items-center gap-2 font-semibold">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      Inquiry sent to seller
                    </div>
                    <p className="text-xs text-[#0B3D25] dark:text-[#8FD8B4]">
                      {car.sellerName} can view your message inside their Seller Dashboard.
                    </p>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} className="space-y-3">
                    <div>
                      <label className="block text-xs font-medium text-[#52565E] dark:text-[#B1B6C0] mb-1">
                        Your Name
                      </label>
                      <input
                        type="text"
                        value={buyerName}
                        onChange={(e) => setBuyerName(e.target.value)}
                        placeholder="e.g. Karthik Rao"
                        className="w-full px-3 py-2 text-sm bg-[#FFFFFF] dark:bg-[#171A1F] border border-[#E3E2DD] dark:border-[#2A2F37] rounded-lg text-[#141517] dark:text-[#F2F3F5]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#52565E] dark:text-[#B1B6C0] mb-1">
                        Phone Number
                      </label>
                      <input
                        type="tel"
                        value={buyerPhone}
                        onChange={(e) => setBuyerPhone(e.target.value)}
                        placeholder="+91 98XXX XXXXX"
                        className="w-full px-3 py-2 text-sm bg-[#FFFFFF] dark:bg-[#171A1F] border border-[#E3E2DD] dark:border-[#2A2F37] rounded-lg text-[#141517] dark:text-[#F2F3F5]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#52565E] dark:text-[#B1B6C0] mb-1">
                        Message
                      </label>
                      <textarea
                        rows={3}
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        className="w-full px-3 py-2 text-sm bg-[#FFFFFF] dark:bg-[#171A1F] border border-[#E3E2DD] dark:border-[#2A2F37] rounded-lg text-[#141517] dark:text-[#F2F3F5] resize-none"
                      />
                    </div>
                    {formError && (
                      <p className="text-xs font-medium text-[#B42318] dark:text-[#F97066]">{formError}</p>
                    )}
                    <button
                      type="submit"
                      className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#141517] rounded-lg hover:bg-[#2A2C30] dark:bg-[#F2F3F5] dark:text-[#0F1114] dark:hover:bg-[#DFE2E7] transition-colors cursor-pointer"
                    >
                      Send Inquiry
                    </button>
                  </form>
                )}
              </div>
            </div>

            {/* Report Scam Seller Trigger */}
            <div className="px-1">
              {!reportOpen ? (
                <button
                  type="button"
                  onClick={() => setReportOpen(true)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6C7078] dark:text-[#8E94A0] hover:text-[#B42318] dark:hover:text-[#FDA29B] transition-colors cursor-pointer"
                >
                  <Flag className="w-3.5 h-3.5" />
                  Report suspicious or scam seller
                </button>
              ) : (
                <div className="border border-[#E3E2DD] dark:border-[#2A2F37] rounded-xl p-4 bg-[#FFFFFF] dark:bg-[#171A1F] space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-semibold text-[#B42318] dark:text-[#F97066] flex items-center gap-1.5">
                      <Flag className="w-3.5 h-3.5" />
                      Report Scam / Fraud
                    </h4>
                    <button
                      type="button"
                      onClick={() => setReportOpen(false)}
                      className="text-xs text-[#6C7078] dark:text-[#8E94A0] hover:text-[#141517] dark:hover:text-[#F2F3F5] cursor-pointer"
                    >
                      Close
                    </button>
                  </div>

                  {reportSent ? (
                    <p className="text-xs text-[#0F5132] dark:text-[#57C28D] font-medium">
                      Report submitted to Trust &amp; Safety. Admins can review the seller&apos;s verified account and suspend them.
                    </p>
                  ) : (
                    <form onSubmit={handleReportSubmit} className="space-y-2.5">
                      <select
                        value={reportReason}
                        onChange={(e) => setReportReason(e.target.value as ScamReportReason)}
                        className="w-full px-3 py-2 text-xs border border-[#E3E2DD] dark:border-[#2A2F37] rounded-lg bg-[#FFFFFF] dark:bg-[#171A1F] text-[#141517] dark:text-[#F2F3F5]"
                      >
                        <option value="Advance payment scam">Advance payment scam</option>
                        <option value="Fake car photos">Fake car photos</option>
                        <option value="Wrong odometer / history">Wrong odometer / history</option>
                        <option value="Unreachable seller">Unreachable seller</option>
                        <option value="Other">Other</option>
                      </select>
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={reporterName}
                          onChange={(e) => setReporterName(e.target.value)}
                          placeholder="Your name"
                          className="w-full px-3 py-1.5 text-xs border border-[#E3E2DD] dark:border-[#2A2F37] rounded-lg text-[#141517] dark:text-[#F2F3F5]"
                        />
                        <input
                          type="tel"
                          value={reporterPhone}
                          onChange={(e) => setReporterPhone(e.target.value)}
                          placeholder="Your phone"
                          className="w-full px-3 py-1.5 text-xs border border-[#E3E2DD] dark:border-[#2A2F37] rounded-lg text-[#141517] dark:text-[#F2F3F5]"
                        />
                      </div>
                      <textarea
                        rows={2}
                        value={reportDetails}
                        onChange={(e) => setReportDetails(e.target.value)}
                        placeholder="Describe why you suspect this listing is a scam..."
                        className="w-full px-3 py-1.5 text-xs border border-[#E3E2DD] dark:border-[#2A2F37] rounded-lg text-[#141517] dark:text-[#F2F3F5] resize-none"
                      />
                      {reportError && <p className="text-xs text-[#B42318] dark:text-[#F97066]">{reportError}</p>}
                      <button
                        type="submit"
                        className="w-full py-2 text-xs font-semibold text-white bg-[#B42318] rounded-lg hover:bg-[#912018] dark:bg-[#C93B2F] dark:hover:bg-[#B02E23] cursor-pointer"
                      >
                        Submit Scam Report
                      </button>
                    </form>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
