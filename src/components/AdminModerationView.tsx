import { useMemo, useState } from 'react';
import { Ban, CheckCircle2, Download, ShieldAlert, RotateCcw } from 'lucide-react';
import { CarListing, ScamReport, SellerAccount } from '../types';
import { csvEscape, formatDateTime, formatShortDate } from '../lib/format';

interface AdminModerationViewProps {
  sellers: SellerAccount[];
  listings: CarListing[];
  reports: ScamReport[];
  onBanSeller: (sellerId: string, reason: string) => void;
  onRestoreSeller: (sellerId: string) => void;
  onUpdateReportStatus: (reportId: string, status: ScamReport['status']) => void;
}

export function AdminModerationView({
  sellers,
  listings,
  reports,
  onBanSeller,
  onRestoreSeller,
  onUpdateReportStatus,
}: AdminModerationViewProps) {
  const [banTarget, setBanTarget] = useState<SellerAccount | null>(null);
  const [banReason, setBanReason] = useState('Reported for advance payment scam');

  const sellerAccountsOnly = useMemo(
    () => sellers.filter((s) => s.role !== 'admin'),
    [sellers]
  );

  const listingCountBySeller = useMemo(() => {
    const map: Record<string, number> = {};
    for (const car of listings) {
      map[car.sellerId] = (map[car.sellerId] || 0) + 1;
    }
    return map;
  }, [listings]);

  const openReportsBySeller = useMemo(() => {
    const map: Record<string, number> = {};
    for (const rep of reports) {
      if (rep.status === 'open') {
        map[rep.sellerId] = (map[rep.sellerId] || 0) + 1;
      }
    }
    return map;
  }, [reports]);

  const totalOpenReports = reports.filter((r) => r.status === 'open').length;
  const bannedCount = sellerAccountsOnly.filter((s) => s.status === 'banned').length;
  const bannedIds = new Set(sellerAccountsOnly.filter((s) => s.status === 'banned').map((s) => s.id));
  const hiddenListingsCount = listings.filter((c) => bannedIds.has(c.sellerId) && c.status === 'active').length;

  const exportSellerRecords = () => {
    const headers = [
      'Seller ID',
      'Full Name',
      'Email',
      'Phone',
      'City',
      'ID Proof Type',
      'ID Last 4',
      'Status',
      'Open Scam Reports',
      'Ban Reason',
      'Joined Date',
    ];
    const rows = sellerAccountsOnly.map((s) =>
      [
        csvEscape(s.id),
        csvEscape(s.fullName),
        csvEscape(s.email),
        csvEscape(s.phone),
        csvEscape(s.city),
        csvEscape(s.idProofType || 'Email & Phone'),
        csvEscape(s.idProofLast4 || 'Verified'),
        csvEscape(s.status),
        csvEscape(openReportsBySeller[s.id] || 0),
        csvEscape(s.banReason || ''),
        csvEscape(formatShortDate(s.createdAt)),
      ].join(',')
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'motor-swap-seller-records.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8">
      {/* Moderation Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 pb-6 border-b border-[#E3E2DD] dark:border-[#2A2F37]">
        <div>
          <p className="text-xs font-medium text-[#6C7078] dark:text-[#8E94A0]">Registered Sellers</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-[#141517] dark:text-[#F2F3F5] tabular-nums">
            {sellerAccountsOnly.length}
          </p>
        </div>
        <div>
          <p className="text-xs font-medium text-[#6C7078] dark:text-[#8E94A0]">Open Scam Reports</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-[#B42318] dark:text-[#F97066] tabular-nums">
            {totalOpenReports}
          </p>
        </div>
        <div>
          <p className="text-xs font-medium text-[#6C7078] dark:text-[#8E94A0]">Banned Sellers</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-[#141517] dark:text-[#F2F3F5] tabular-nums">
            {bannedCount}
          </p>
        </div>
        <div>
          <p className="text-xs font-medium text-[#6C7078] dark:text-[#8E94A0]">Ads Auto-Hidden</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-[#141517] dark:text-[#F2F3F5] tabular-nums">
            {hiddenListingsCount}
          </p>
        </div>
      </div>

      {/* Scam Reports Queue */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-4">
          <h2 className="font-display text-xl font-bold text-[#141517] dark:text-[#F2F3F5]">Scam Reports Queue</h2>
          <p className="text-xs text-[#6C7078] dark:text-[#8E94A0] tabular-nums">{reports.length} total reports</p>
        </div>

        {reports.length === 0 ? (
          <div className="bg-[#FFFFFF] dark:bg-[#171A1F] border border-[#E3E2DD] dark:border-[#2A2F37] rounded-xl py-10 text-center text-sm text-[#52565E] dark:text-[#B1B6C0]">
            No scam reports submitted.
          </div>
        ) : (
          <div className="bg-[#FFFFFF] dark:bg-[#171A1F] border border-[#E3E2DD] dark:border-[#2A2F37] rounded-xl divide-y divide-[#E3E2DD] dark:divide-[#2A2F37]">
            {reports
              .slice()
              .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
              .map((rep) => {
                const seller = sellers.find((s) => s.id === rep.sellerId);
                const isBanned = seller?.status === 'banned';

                return (
                  <div
                    key={rep.id}
                    className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                  >
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
                        <span
                          className={`inline-flex items-center gap-1 font-semibold ${
                            rep.status === 'open'
                              ? 'text-[#B42318] dark:text-[#F97066]'
                              : rep.status === 'action_taken'
                                ? 'text-[#8A5300] dark:text-[#F5B94C]'
                                : 'text-[#0F5132] dark:text-[#57C28D]'
                          }`}
                        >
                          <ShieldAlert className="w-3.5 h-3.5" />
                          {rep.status === 'open'
                            ? 'Open Report'
                            : rep.status === 'action_taken'
                              ? 'Seller Banned'
                              : 'Reviewed'}
                        </span>
                        <span className="text-[#6C7078] dark:text-[#8E94A0]">·</span>
                        <span className="font-medium text-[#141517] dark:text-[#F2F3F5]">{rep.reason}</span>
                        <span className="text-[#6C7078] dark:text-[#8E94A0]">·</span>
                        <span className="text-[#6C7078] dark:text-[#8E94A0] tabular-nums">{formatDateTime(rep.createdAt)}</span>
                      </div>
                      <p className="text-sm font-semibold text-[#141517] dark:text-[#F2F3F5]">
                        Seller: {rep.sellerName} · Car: {rep.listingTitle}
                      </p>
                      <p className="text-sm text-[#52565E] dark:text-[#B1B6C0] max-w-2xl leading-relaxed">{rep.details}</p>
                      <p className="text-xs text-[#6C7078] dark:text-[#8E94A0]">
                        Reported by {rep.reporterName} ({rep.reporterPhone})
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {!isBanned && seller && (
                        <button
                          type="button"
                          onClick={() => {
                            setBanTarget(seller);
                            setBanReason(rep.reason);
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#B42318] rounded-lg hover:bg-[#912018] dark:bg-[#C93B2F] dark:hover:bg-[#B02E23] cursor-pointer whitespace-nowrap"
                        >
                          <Ban className="w-3.5 h-3.5" />
                          Ban Seller &amp; Hide Ads
                        </button>
                      )}
                      {rep.status === 'open' && (
                        <button
                          type="button"
                          onClick={() => onUpdateReportStatus(rep.id, 'reviewed')}
                          className="px-3 py-1.5 text-xs font-medium text-[#141517] dark:text-[#F2F3F5] border border-[#E3E2DD] dark:border-[#2A2F37] rounded-lg hover:bg-[#EFEEEA] dark:hover:bg-[#262B33] cursor-pointer whitespace-nowrap"
                        >
                          Mark Reviewed
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
          </div>
        )}
      </div>

      {/* Verified Seller Records Table */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold text-[#141517] dark:text-[#F2F3F5]">Seller Accountability Records</h2>
            <p className="text-xs text-[#6C7078] dark:text-[#8E94A0]">
              Private verification details kept strictly for admin review and scam tracing.
            </p>
          </div>
          <button
            type="button"
            onClick={exportSellerRecords}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-[#141517] dark:text-[#F2F3F5] bg-[#FFFFFF] dark:bg-[#171A1F] border border-[#E3E2DD] dark:border-[#2A2F37] rounded-lg hover:bg-[#EFEEEA] dark:hover:bg-[#262B33] cursor-pointer self-start sm:self-auto whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Export Seller Records CSV
          </button>
        </div>

        <div className="bg-[#FFFFFF] dark:bg-[#171A1F] border border-[#E3E2DD] dark:border-[#2A2F37] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E3E2DD] dark:border-[#2A2F37] bg-[#F7F7F5] dark:bg-[#0F1114] text-xs font-medium text-[#52565E] dark:text-[#B1B6C0]">
                  <th className="py-3.5 px-5 whitespace-nowrap">Seller</th>
                  <th className="py-3.5 px-5 whitespace-nowrap">Contact</th>
                  <th className="py-3.5 px-5 whitespace-nowrap">ID Reference</th>
                  <th className="py-3.5 px-5 whitespace-nowrap">City</th>
                  <th className="py-3.5 px-5 whitespace-nowrap text-right">Ads</th>
                  <th className="py-3.5 px-5 whitespace-nowrap">Status</th>
                  <th className="py-3.5 px-5 whitespace-nowrap text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E3E2DD] dark:divide-[#2A2F37] text-sm">
                {sellerAccountsOnly.map((seller) => {
                  const openReps = openReportsBySeller[seller.id] || 0;
                  return (
                    <tr key={seller.id} className="hover:bg-[#FAFAF8] dark:hover:bg-[#1E2228]">
                      <td className="py-4 px-5">
                        <p className="font-semibold text-[#141517] dark:text-[#F2F3F5]">{seller.fullName}</p>
                        <p className="text-xs text-[#6C7078] dark:text-[#8E94A0] tabular-nums">
                          Joined {formatShortDate(seller.createdAt)}
                        </p>
                      </td>
                      <td className="py-4 px-5">
                        <p className="font-mono text-xs text-[#141517] dark:text-[#F2F3F5]">{seller.email}</p>
                        <p className="font-mono text-xs text-[#52565E] dark:text-[#B1B6C0] tabular-nums">{seller.phone}</p>
                      </td>
                      <td className="py-4 px-5 whitespace-nowrap">
                        {seller.idProofType && seller.idProofLast4 ? (
                          <>
                            <p className="text-xs text-[#52565E] dark:text-[#B1B6C0]">{seller.idProofType}</p>
                            <p className="font-mono text-xs font-medium text-[#141517] dark:text-[#F2F3F5]">
                              ••••{seller.idProofLast4}
                            </p>
                          </>
                        ) : (
                          <p className="text-xs font-medium text-[#0F5132] dark:text-[#57C28D]">
                            Email &amp; Phone Verified
                          </p>
                        )}
                      </td>
                      <td className="py-4 px-5 text-xs text-[#52565E] dark:text-[#B1B6C0] whitespace-nowrap">
                        {seller.city}
                      </td>
                      <td className="py-4 px-5 text-right font-mono text-xs text-[#141517] dark:text-[#F2F3F5] tabular-nums">
                        {listingCountBySeller[seller.id] || 0}
                      </td>
                      <td className="py-4 px-5 whitespace-nowrap">
                        {seller.status === 'banned' ? (
                          <div>
                            <span className="text-xs font-semibold text-[#B42318] dark:text-[#F97066]">Banned</span>
                            {seller.banReason && (
                              <p className="text-xs text-[#6C7078] dark:text-[#8E94A0] max-w-[180px] truncate" title={seller.banReason}>
                                {seller.banReason}
                              </p>
                            )}
                          </div>
                        ) : seller.status === 'flagged' || openReps > 0 ? (
                          <span className="text-xs font-semibold text-[#8A5300] dark:text-[#F5B94C]">
                            Flagged ({openReps})
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F5132] dark:text-[#57C28D]">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Active
                          </span>
                        )}
                      </td>
                      <td className="py-4 px-5 text-right whitespace-nowrap">
                        {seller.status === 'banned' ? (
                          <button
                            type="button"
                            onClick={() => onRestoreSeller(seller.id)}
                            className="inline-flex items-center gap-1 text-xs font-medium text-[#0F5132] dark:text-[#57C28D] hover:underline cursor-pointer"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            Restore
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setBanTarget(seller);
                              setBanReason('Suspicious or scam listing');
                            }}
                            className="inline-flex items-center gap-1 text-xs font-medium text-[#B42318] dark:text-[#F97066] hover:underline cursor-pointer"
                          >
                            <Ban className="w-3.5 h-3.5" />
                            Ban Seller
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Ban Confirmation Modal */}
      {banTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setBanTarget(null);
          }}
        >
          <div className="bg-[#FFFFFF] dark:bg-[#171A1F] rounded-xl w-full max-w-md border border-[#E3E2DD] dark:border-[#2A2F37] shadow-xl p-6 space-y-4">
            <div>
              <h3 className="font-display text-xl font-bold text-[#141517] dark:text-[#F2F3F5]">
                Ban {banTarget.fullName}?
              </h3>
              <p className="mt-1.5 text-sm text-[#52565E] dark:text-[#B1B6C0]">
                This blocks {banTarget.email} from signing in and hides all of their active car ads from the public marketplace. Their contact record and ₹50 receipts remain preserved.
              </p>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#52565E] dark:text-[#B1B6C0] mb-1">
                Reason for Suspension
              </label>
              <input
                type="text"
                value={banReason}
                onChange={(e) => setBanReason(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#E3E2DD] dark:border-[#2A2F37] rounded-lg text-[#141517] dark:text-[#F2F3F5]"
              />
            </div>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setBanTarget(null)}
                className="px-4 py-2 text-sm font-medium text-[#52565E] dark:text-[#B1B6C0] border border-[#E3E2DD] dark:border-[#2A2F37] rounded-lg hover:bg-[#EFEEEA] dark:hover:bg-[#262B33] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onBanSeller(banTarget.id, banReason.trim() || 'Fraudulent activity');
                  setBanTarget(null);
                }}
                className="px-4 py-2 text-sm font-semibold text-white bg-[#B42318] rounded-lg hover:bg-[#912018] dark:bg-[#C93B2F] dark:hover:bg-[#B02E23] cursor-pointer"
              >
                Confirm Ban
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
