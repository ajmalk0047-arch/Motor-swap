import { AppDataState } from '../types';
import { SEED_DATA } from './seed';

const STORAGE_KEY = 'gadififty_state_v1';

export function loadAppState(): AppDataState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return SEED_DATA;
    }
    const parsed = JSON.parse(raw) as Partial<AppDataState>;
    if (!Array.isArray(parsed.listings) || !Array.isArray(parsed.payments) || !Array.isArray(parsed.inquiries)) {
      return SEED_DATA;
    }
    const normalizedPayments = parsed.payments.map((p) => ({
      ...p,
      method: 'Google Pay' as const,
      reference:
        typeof p.reference === 'string' && p.reference.toLowerCase().includes('card ending')
          ? 'ajmal@oksbi'
          : p.reference,
    }));
    const baseSellers =
      Array.isArray(parsed.sellers) && parsed.sellers.length > 0 ? parsed.sellers : SEED_DATA.sellers;
    const normalizedSellers = baseSellers.map((s) =>
      s.email.toLowerCase() === 'ajmalk0047@gmail.com' ? { ...s, role: 'admin' as const } : s
    );
    return {
      listings: parsed.listings,
      payments: normalizedPayments,
      inquiries: parsed.inquiries,
      sellers: normalizedSellers,
      reports: Array.isArray(parsed.reports) ? parsed.reports : SEED_DATA.reports,
      paymentConfig:
        parsed.paymentConfig &&
        typeof parsed.paymentConfig === 'object' &&
        (parsed.paymentConfig.upiId?.trim() || parsed.paymentConfig.qrImageUrl)
          ? {
              upiId: typeof parsed.paymentConfig.upiId === 'string' ? parsed.paymentConfig.upiId : '',
              payeeName:
                typeof parsed.paymentConfig.payeeName === 'string' && parsed.paymentConfig.payeeName.trim()
                  ? parsed.paymentConfig.payeeName
                  : SEED_DATA.paymentConfig.payeeName,
              qrImageUrl:
                typeof parsed.paymentConfig.qrImageUrl === 'string'
                  ? parsed.paymentConfig.qrImageUrl
                  : undefined,
              updatedAt:
                typeof parsed.paymentConfig.updatedAt === 'string'
                  ? parsed.paymentConfig.updatedAt
                  : undefined,
            }
          : SEED_DATA.paymentConfig,
      currentSellerId: typeof parsed.currentSellerId === 'string' ? parsed.currentSellerId : null,
    };
  } catch {
    return SEED_DATA;
  }
}

export function saveAppState(state: AppDataState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota or private browsing errors gracefully
  }
}
