import { Platform } from 'react-native';

/** Turns the error Supabase adds to the address after a failed sign-in into a sentence, or null when there is none. */
export function authErrorFromUrl(href: string): string | null {
  const u = new URL(href);
  const p = new URLSearchParams(u.hash.replace(/^#/, ''));
  for (const [k, v] of u.searchParams) if (!p.has(k)) p.set(k, v);
  if (!p.get('error')) return null;
  if (p.get('error_code') === 'otp_expired') return 'That sign-in link has expired or was already used. Send yourself a new one.';
  if (p.get('error') === 'access_denied') return 'Google sign-in was cancelled.';
  return 'Google sign-in didn’t finish. Try again, or use your email below.';
}

// Read once at startup, before the router moves the visitor and the address loses it
let pending: string | null = Platform.OS === 'web' && typeof window !== 'undefined' ? authErrorFromUrl(window.location.href) : null;

/** The sign-in error from the last redirect, handed out once. */
export function takeAuthError(): string | null {
  const e = pending;
  pending = null;
  return e;
}
