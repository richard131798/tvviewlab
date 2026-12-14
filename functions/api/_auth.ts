import { SITE } from '../../src/config/site';

export interface Env {
  DB?: D1Database;
  ADMIN_PASSWORD?: string;
  SESSION_SECRET?: string;
  RESEND_API_KEY?: string;
  ASSETS?: { fetch(req: Request | string): Promise<Response> };
}

export function json(data: unknown, status = 200, extraHeaders: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...extraHeaders,
    },
  });
}

async function hmacSign(message: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(message));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function createSessionCookie(env: Env): Promise<string> {
  const secret = env.SESSION_SECRET;
  if (!secret) throw new Error('SESSION_SECRET is not configured');
  const payload = `admin:${Date.now() + 7 * 86400 * 1000}`;
  const sig = await hmacSign(payload, secret);
  const token = btoa(`${payload}:${sig}`);
  return `${SITE.cookieName}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${7 * 86400}`;
}

export function clearSessionCookie(): string {
  return `${SITE.cookieName}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function verifySecretEqual(a: string, b: string): Promise<boolean> {
  const enc = new TextEncoder();
  const [ha, hb] = await Promise.all([
    crypto.subtle.digest('SHA-256', enc.encode(a)),
    crypto.subtle.digest('SHA-256', enc.encode(b)),
  ]);
  const ba = new Uint8Array(ha);
  const bb = new Uint8Array(hb);
  let diff = 0;
  for (let i = 0; i < ba.length; i++) diff |= ba[i] ^ bb[i];
  return diff === 0;
}

export async function isAuthenticated(request: Request, env: Env): Promise<boolean> {
  if (!env.SESSION_SECRET) return false;
  const cookie = request.headers.get('Cookie') || '';
  const escaped = SITE.cookieName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = cookie.match(new RegExp(`(?:^|;\\s*)${escaped}=([^;]+)`));
  if (!match) return false;
  try {
    const decoded = atob(match[1]);
    const parts = decoded.split(':');
    if (parts.length !== 3) return false;
    const [role, expStr, sig] = parts;
    if (role !== 'admin') return false;
    const exp = Number(expStr);
    if (!Number.isFinite(exp) || Date.now() > exp) return false;
    const expected = await hmacSign(`${role}:${expStr}`, env.SESSION_SECRET);
    return timingSafeEqual(expected, sig);
  } catch {
    return false;
  }
}

export async function getSettingsMap(db?: D1Database): Promise<Record<string, string>> {
  if (!db) return {};
  try {
    const { results } = await db.prepare('SELECT key, value FROM settings').all<{ key: string; value: string }>();
    const map: Record<string, string> = {};
    for (const row of results || []) map[row.key] = row.value;
    return map;
  } catch {
    return {};
  }
}

// Isolate-level short-lived D1 read caches (prevents D1 rows_read storms; cleared on admin writes)
const _overviewCache = new Map<string, { ts: number; body: unknown }>();
let _mwSettingsCache: { ts: number; map: Record<string, string> } | null = null;
let _pubConfigCache: { ts: number; body: unknown } | null = null;
let _affiliatesCache: { ts: number; raw: string } | null = null;

export function getCachedOverview(key: string, ttlMs = 45_000): unknown | null {
  const hit = _overviewCache.get(key);
  if (hit && Date.now() - hit.ts < ttlMs) return hit.body;
  return null;
}
export function setCachedOverview(key: string, body: unknown): void {
  _overviewCache.set(key, { ts: Date.now(), body });
}
export function invalidateOverviewCache(): void {
  _overviewCache.clear();
}
export function invalidateMiddlewareSettingsCache(): void {
  _mwSettingsCache = null;
  _pubConfigCache = null;
  _affiliatesCache = null;
}
export function getCachedPublicConfig(ttlMs = 60_000): unknown | null {
  if (_pubConfigCache && Date.now() - _pubConfigCache.ts < ttlMs) return _pubConfigCache.body;
  return null;
}
export function setCachedPublicConfig(body: unknown): void {
  _pubConfigCache = { ts: Date.now(), body };
}
export async function getCachedAffiliatesJson(db: any, ttlMs = 60_000): Promise<string> {
  if (!db) return '[]';
  if (_affiliatesCache && Date.now() - _affiliatesCache.ts < ttlMs) return _affiliatesCache.raw;
  try {
    const row = (await db.prepare("SELECT value FROM settings WHERE key = 'affiliates_json' LIMIT 1").first()) as { value?: string } | null;
    const raw = String(row?.value || '[]');
    _affiliatesCache = { ts: Date.now(), raw };
    return raw;
  } catch {
    return '[]';
  }
}
export async function getCachedMiddlewareSettings(db: any, ttlMs = 60_000): Promise<Record<string, string>> {
  if (_mwSettingsCache && Date.now() - _mwSettingsCache.ts < ttlMs) return _mwSettingsCache.map;
  const { results } = await db.prepare(
    "SELECT key, value FROM settings WHERE key IN ('gsc_verification','bing_verification','head_custom_html','ads_enabled','ads_lazy_load','ads_exclude_paths','ads_head_html','ads_txt','ad_slot_top','ad_slot_in_article','ad_slot_bottom','ad_slot_sidebar')"
  ).all();
  const map: Record<string, string> = {};
  for (const r of (results || []) as Array<{ key: string; value: string }>) {
    map[r.key] = (r.value || '').trim();
  }
  _mwSettingsCache = { ts: Date.now(), map };
  return map;
}
