import { SellerAccount } from '../types';

function bytesToHex(bytes: ArrayBuffer | Uint8Array): string {
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  return Array.from(arr)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function generateSalt(): string {
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const buf = new Uint8Array(12);
    crypto.getRandomValues(buf);
    return bytesToHex(buf);
  }
  return Math.random().toString(36).slice(2, 14);
}

/**
 * Deterministic salted hash using Web Crypto SHA-256 so raw passwords
 * are never stored in browser storage.
 */
export async function hashPassword(password: string, salt: string): Promise<string> {
  const input = `${salt}:${password}`;
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const encoded = new TextEncoder().encode(input);
    const digest = await crypto.subtle.digest('SHA-256', encoded);
    return bytesToHex(digest);
  }
  // Minimal fallback for non-secure contexts without subtle crypto
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    hash = (hash * 31 + input.charCodeAt(i)) | 0;
  }
  return `fb_${Math.abs(hash).toString(16)}`;
}

/**
 * Synchronous FNV-1a-style seed hash helper used only to initialize demo preview records.
 */
export function verifySyncOrSeedHash(rawPassword: string, salt: string): string {
  const input = `${salt}:${rawPassword}`;
  let h1 = 0xdeadbeef ^ input.length;
  let h2 = 0x41c6ce57 ^ input.length;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return `s_${(h2 >>> 0).toString(16).padStart(8, '0')}${(h1 >>> 0).toString(16).padStart(8, '0')}`;
}

export async function verifySellerPassword(seller: SellerAccount, candidatePassword: string): Promise<boolean> {
  if (seller.passwordHash.startsWith('s_')) {
    return verifySyncOrSeedHash(candidatePassword, seller.passwordSalt) === seller.passwordHash;
  }
  const hashed = await hashPassword(candidatePassword, seller.passwordSalt);
  return hashed === seller.passwordHash;
}
