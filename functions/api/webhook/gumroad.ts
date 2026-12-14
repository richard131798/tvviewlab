import { invalidateOverviewCache, json, type Env } from '../_auth';
import { SITE } from '../../../src/config/site';

let orderReferrerMigrated = false;

function escHtml(v: unknown): string {
  return String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] || c));
}

function timingSafeEqual(a: string, b: string): boolean {
  if (!a || !b || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function generateUnlockCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const arr = new Uint8Array(8);
  crypto.getRandomValues(arr);
  return `${SITE.initials}-` + Array.from(arr, (b) => chars[b % chars.length]).join('');
}

async function parsePayload(request: Request): Promise<Record<string, string>> {
  const contentType = (request.headers.get('content-type') || '').toLowerCase();
  const payload: Record<string, string> = {};
  if (contentType.includes('application/json')) {
    const parsed = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    for (const [k, v] of Object.entries(parsed || {})) {
      payload[k] = typeof v === 'object' && v !== null ? JSON.stringify(v) : String(v ?? '');
    }
    return payload;
  }
  const text = await request.text();
  const params = new URLSearchParams(text);
  for (const [k, v] of params.entries()) payload[k] = v;
  return payload;
}

export const onRequestPost = async (context: { request: Request; env: Env }) => {
  try {
    if (!context.env.DB) return json({ ok: false, error: 'Database unavailable.' }, 500);

    const payload = await parsePayload(context.request);
    const settings: Record<string, string> = {};
    let dbReadFailed = false;
    try {
      const { results } = await context.env.DB.prepare('SELECT key, value FROM settings').all<{ key: string; value: string }>();
      for (const row of results || []) settings[row.key] = row.value;
    } catch {
      dbReadFailed = true;
    }

    let expectedSecret = '';
    let expectedSellerId = '';
    let expectedProductId = '';
    let expectedPermalink = '';
    try {
      const providers = settings.payment_providers_json ? JSON.parse(settings.payment_providers_json) : [];
      const gumroad = Array.isArray(providers) ? providers.find((p: any) => p.id === 'gumroad') : null;
      expectedSecret = String(gumroad?.webhookSecret || gumroad?.secretKey || '').trim();
      expectedSellerId = String(gumroad?.sellerId || '').trim();
      expectedProductId = String(gumroad?.productId || '').trim();
      expectedPermalink = String(gumroad?.permalink || '').trim();
      if (!expectedPermalink && gumroad?.checkoutUrl) {
        const m = String(gumroad.checkoutUrl).match(/\/l\/([A-Za-z0-9_-]+)/);
        if (m) expectedPermalink = m[1];
      }
    } catch {}

    const envSecret = String((context.env as any).GUMROAD_WEBHOOK_SECRET || '').trim();
    const activeSecret = expectedSecret || envSecret;

    if (!activeSecret && !expectedSellerId) {
      if (dbReadFailed) return json({ ok: false, error: 'Database temporarily unavailable. Please retry.' }, 503);
      return json({ ok: false, error: 'Gumroad webhook secret not configured in /admin.' }, 403);
    }

    const reqUrl = new URL(context.request.url);
    const urlToken = String(reqUrl.searchParams.get('token') || reqUrl.searchParams.get('secret') || '').trim();
    const headerToken = String(context.request.headers.get('x-gumroad-token') || '').trim();
    const incomingSellerId = String(payload.seller_id || '').trim();

    const tokenValid =
      Boolean(activeSecret) &&
      ((urlToken && timingSafeEqual(urlToken, activeSecret)) ||
        (headerToken && timingSafeEqual(headerToken, activeSecret)));
    const sellerValid =
      Boolean(expectedSellerId) && Boolean(incomingSellerId) && timingSafeEqual(incomingSellerId, expectedSellerId);

    if (activeSecret && !tokenValid) return json({ ok: false, error: 'Invalid Gumroad webhook token.' }, 401);
    if (!activeSecret && !sellerValid) return json({ ok: false, error: 'Invalid Gumroad seller_id.' }, 401);
    if (expectedSellerId && incomingSellerId && !sellerValid) return json({ ok: false, error: 'Gumroad seller_id mismatch.' }, 401);
    if (dbReadFailed) return json({ ok: false, error: 'Database temporarily unavailable. Please retry.' }, 503);

    if (String(payload.test || '').toLowerCase() === 'true' && !payload.sale_id) {
      return json({ ok: true, test: true, message: 'Gumroad webhook verified.' });
    }

    const incomingProductId = String(payload.product_id || '').trim();
    const incomingShortId = String(payload.short_product_id || '').trim();
    const incomingPermalink = String(payload.permalink || payload.product_permalink || '')
      .trim()
      .replace(/^https?:\/\/[^/]+\/l\//i, '')
      .replace(/^\/+|\/+$/g, '');

    if (expectedProductId || expectedPermalink) {
      const idMatches =
        Boolean(expectedProductId) &&
        (incomingProductId === expectedProductId || incomingShortId === expectedProductId);
      const slugMatches =
        Boolean(expectedPermalink) &&
        (incomingPermalink.toLowerCase() === expectedPermalink.toLowerCase() ||
          incomingShortId.toLowerCase() === expectedPermalink.toLowerCase());
      if (!idMatches && !slugMatches) {
        return json({ ok: true, ignored: true, reason: 'product_id_mismatch' });
      }
    }

    const email = String(payload.email || payload.purchaser_email || '').trim().toLowerCase();
    const orderId = String(payload.sale_id || payload.order_number || `GUMROAD_${Date.now()}`).trim().slice(0, 64);
    const resourceName = String(payload.resource_name || '').toLowerCase();
    const isRefunded =
      resourceName === 'refund' ||
      resourceName === 'dispute' ||
      String(payload.refunded || '').toLowerCase() === 'true' ||
      String(payload.disputed || '').toLowerCase() === 'true' ||
      String(payload.chargebacked || '').toLowerCase() === 'true';

    if (isRefunded) {
      await context.env.DB.prepare(
        "UPDATE orders SET status = 'refunded' WHERE order_id = ? OR (LOWER(buyer_email) = ? AND provider = 'gumroad' AND status = 'paid')"
      )
        .bind(orderId, email)
        .run();
      invalidateOverviewCache();
      return json({ ok: true, action: 'refunded', order_id: orderId });
    }

    const rawPrice = Number(payload.price || 0);
    const amountUsd =
      rawPrice >= 100
        ? Number((rawPrice / 100).toFixed(2))
        : rawPrice > 0
          ? Number(rawPrice.toFixed(2))
          : SITE.priceUsd;
    if (rawPrice === 0 && payload.price !== undefined && payload.price !== '') {
      return json({ ok: true, ignored: true, reason: 'free_order_ignored' });
    }

    const unlockCode = generateUnlockCode();
    let orderReferrer = '';
    try {
      if (!orderReferrerMigrated) {
        try { await context.env.DB.prepare("ALTER TABLE orders ADD COLUMN referrer TEXT DEFAULT ''").run(); } catch {}
        orderReferrerMigrated = true;
      }
      const rawRef = String(payload.referrer || payload.url_params || '').trim().slice(0, 200);
      if (rawRef && rawRef !== 'direct') {
        orderReferrer = rawRef;
      } else {
        const recentCk = await context.env.DB.prepare(
          "SELECT referrer FROM events WHERE type = 'checkout_click' AND referrer != '' AND created_at >= datetime('now', '-45 minutes') ORDER BY id DESC LIMIT 1"
        ).first<{ referrer?: string }>();
        if (recentCk?.referrer) orderReferrer = String(recentCk.referrer).slice(0, 200);
      }
    } catch {}

    try {
      await context.env.DB.prepare(
        `INSERT INTO orders (order_id, buyer_email, unlock_code, amount_usd, provider, status, referrer)
         VALUES (?, ?, ?, ?, 'gumroad', 'paid', ?)
         ON CONFLICT(order_id) DO UPDATE SET status = 'paid', buyer_email = excluded.buyer_email, referrer = COALESCE(NULLIF(orders.referrer, ''), excluded.referrer)`
      )
        .bind(orderId, email || `buyer@${SITE.domain}`, unlockCode, amountUsd, orderReferrer)
        .run();
    } catch {
      await context.env.DB.prepare(
        `INSERT INTO orders (order_id, buyer_email, unlock_code, amount_usd, provider, status)
         VALUES (?, ?, ?, ?, 'gumroad', 'paid')
         ON CONFLICT(order_id) DO UPDATE SET status = 'paid', buyer_email = excluded.buyer_email`
      )
        .bind(orderId, email || `buyer@${SITE.domain}`, unlockCode, amountUsd)
        .run();
    }

    const saved = await context.env.DB.prepare('SELECT unlock_code FROM orders WHERE order_id = ?')
      .bind(orderId)
      .first<{ unlock_code?: string }>();
    const finalCode = saved?.unlock_code || unlockCode;

    const resendKey = (settings.resend_api_key_override || '').trim() || context.env.RESEND_API_KEY || '';
    const resendFrom = (settings.resend_from || '').trim() || `${SITE.name} <${SITE.email}>`;

    if (resendKey && email && email.includes('@') && !email.endsWith('@example.test')) {
      await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${resendKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from: resendFrom,
          to: [email],
          subject: `Your ${SITE.name} Compliance Kit Unlock Code: ${finalCode}`,
          html: `<div style="font-family:system-ui,-apple-system,sans-serif;max-width:560px;margin:0 auto;padding:24px;color:#0F172A;background:#F4F7FA;border-radius:12px;border:1px solid #DCE3EC;">
            <h2 style="margin:0 0 10px;color:#0369A1;">Your ${SITE.productName} Is Ready</h2>
            <p style="font-size:14px;line-height:1.6;color:#334155;">Thank you for your order. Use the unlock code below (or enter your purchase email <strong>${escHtml(email)}</strong>) inside the calculator to unlock full Operating Agreement templates, 5-year CSV/PDF reports, and state filing checklists:</p>
            <div style="margin:18px 0;padding:14px;background:#FFFFFF;border:1px solid #0369A1;border-radius:8px;text-align:center;font-family:monospace;font-size:22px;font-weight:bold;letter-spacing:2px;color:#0F172A;">${escHtml(finalCode)}</div>
            <p style="font-size:14px;line-height:1.6;"><a href="${escHtml(SITE.url)}/calculator/#unlock=${encodeURIComponent(finalCode)}" style="display:inline-block;padding:12px 20px;background:#0369A1;color:#FFFFFF;text-decoration:none;border-radius:8px;font-weight:bold;">1-Click Activate Compliance Kit →</a></p>
            <p style="font-size:12px;color:#64748B;margin-top:18px;">Order ID: ${escHtml(orderId)} · Need help? Reply directly to this email.</p>
          </div>`,
        }),
      }).catch(() => {});
    }

    invalidateOverviewCache();
    return json({ ok: true, action: 'paid', order_id: orderId, unlock_code: finalCode });
  } catch (e: any) {
    return json({ ok: false, error: e?.message || 'Gumroad webhook processing failed.' }, 500);
  }
};
