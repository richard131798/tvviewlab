/**
 * MoneyFactory Standardized Client Checkout, Unlock, Draft Backup & Funnel Helper
 *
 * Prevents every recurring client-side bug caught across Sites #1–#9:
 *  - Always reads `/api/config` `checkoutUrl` (with fallback to `checkout_url`/`paymentUrl`)
 *  - Strictly enforces `ok && unlocked` on `/api/unlock` (never loose `ok || unlocked`)
 *  - Strips `#unlock=CODE` immediately via `history.replaceState` (zero code leak in URL)
 *  - Separates `upgrade_modal_shown`, `preview_download`, `print_download`, and `checkout_click`
 *  - Encodes `#draft=` as compact URL-safe base64url for pure-transactional Resend backup
 */

export interface CheckoutConfig {
  checkoutUrl: string;
  backupCheckoutUrl: string;
  priceUsd: number;
}

export interface UnlockResult {
  ok: boolean;
  unlocked: boolean;
  error?: string;
}

export function trackEvent(type: string, meta = ''): void {
  try {
    if (localStorage.getItem('_adm') === '1') return;
  } catch {}
  const w = window as any;
  fetch('/api/track', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    keepalive: true,
    body: JSON.stringify({
      type,
      path: location.pathname,
      meta,
      referrer: String(w.__ref || '').slice(0, 200),
      sid: String(w.__sid || '').slice(0, 24),
    }),
  }).catch(() => {});
}

export async function fetchLiveCheckoutConfig(): Promise<CheckoutConfig> {
  try {
    const r = await fetch('/api/config');
    if (!r.ok) return { checkoutUrl: '', backupCheckoutUrl: '', priceUsd: 19.9 };
    const cfg: any = await r.json();
    return {
      checkoutUrl: String(cfg?.checkoutUrl || cfg?.checkout_url || cfg?.paymentUrl || '').trim(),
      backupCheckoutUrl: String(cfg?.backupCheckoutUrl || cfg?.backup_checkout_url || '').trim(),
      priceUsd: Number(cfg?.priceUsd || 19.9),
    };
  } catch {
    return { checkoutUrl: '', backupCheckoutUrl: '', priceUsd: 19.9 };
  }
}

export async function wireCheckoutLink(
  anchor: HTMLAnchorElement | null,
  options?: { unconfiguredEl?: HTMLElement | null; getMeta?: () => string }
): Promise<CheckoutConfig> {
  const cfg = await fetchLiveCheckoutConfig();
  if (anchor && cfg.checkoutUrl) {
    anchor.href = cfg.checkoutUrl;
    if (options?.unconfiguredEl) options.unconfiguredEl.classList.add('hidden');
  }
  if (anchor) {
    anchor.addEventListener('click', (e) => {
      const href = (anchor.getAttribute('href') || '').trim();
      if (!href || href === '#' || !/^https:\/\//.test(href)) {
        e.preventDefault();
        if (options?.unconfiguredEl) options.unconfiguredEl.classList.remove('hidden');
        return;
      }
      trackEvent('checkout_click', options?.getMeta ? options.getMeta() : '');
    });
  }
  return cfg;
}

export async function verifyUnlockCode(rawInput: string): Promise<UnlockResult> {
  const val = String(rawInput || '').trim();
  if (!val) return { ok: false, unlocked: false, error: 'Enter your purchase email or unlock code.' };
  try {
    const body = val.includes('@') ? { email: val } : { code: val };
    const r = await fetch('/api/unlock', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const j: any = await r.json().catch(() => ({}));
    const unlocked = Boolean(r.ok && j && j.ok && j.unlocked);
    if (unlocked) {
      try { localStorage.setItem('_unlocked', '1'); } catch {}
    }
    return {
      ok: unlocked,
      unlocked,
      error: unlocked ? undefined : String(j?.error || 'Code or email not found yet — check your receipt email.'),
    };
  } catch {
    return { ok: false, unlocked: false, error: 'Network error — please try again.' };
  }
}

export function consumeHashUnlockCode(): string {
  const m = (location.hash || '').match(/unlock=([A-Za-z0-9_-]+)/);
  if (!m || !m[1]) return '';
  try {
    history.replaceState(null, '', location.pathname + location.search);
  } catch {}
  return m[1];
}

export function encodeDraftBase64Url(obj: unknown): string {
  const bytes = new TextEncoder().encode(JSON.stringify(obj));
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function decodeDraftBase64Url<T = Record<string, unknown>>(token: string): T | null {
  try {
    const norm = token.replace(/-/g, '+').replace(/_/g, '/');
    const padded = norm + '='.repeat((4 - (norm.length % 4)) % 4);
    const bin = atob(padded);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const obj = JSON.parse(new TextDecoder().decode(bytes));
    return obj && typeof obj === 'object' ? (obj as T) : null;
  } catch {
    return null;
  }
}

export async function sendDraftEmail(params: {
  email: string;
  draftTitle: string;
  draftState: unknown;
}): Promise<{ ok: boolean; error?: string }> {
  const email = String(params.email || '').trim();
  if (!email) return { ok: false, error: 'Enter a valid email address.' };
  const draftUrl = `${location.origin}${location.pathname}#draft=${encodeDraftBase64Url(params.draftState)}`;
  try {
    const r = await fetch('/api/draft-email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email,
        draftUrl,
        draftTitle: String(params.draftTitle || 'Saved Draft').slice(0, 80),
      }),
    });
    const j: any = await r.json().catch(() => ({}));
    return { ok: Boolean(r.ok && j && j.ok), error: j?.error };
  } catch {
    return { ok: false, error: 'Network error sending draft link.' };
  }
}
