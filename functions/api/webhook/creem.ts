import { invalidateOverviewCache, json, type Env } from '../_auth';
import { SITE } from '../../../src/config/site';

let orderReferrerMigrated = false;

function escHtml(v: unknown): string {
  return String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] || c));
}

async function hmacSha256Hex(secret: string, payload: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sigBuf = await crypto.subtle.sign('HMAC', key, enc.encode(payload));
  return Array.from(new Uint8Array(sigBuf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function generateUnlockCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const arr = new Uint8Array(8);
  crypto.getRandomValues(arr);
  return `${SITE.initials}-` + Array.from(arr, (b) => chars[b % chars.length]).join('');
}

export const onRequestPost = async (context: { request: Request; env: Env }) => {
  try {
    if (!context.env.DB) return json({ ok: false, error: 'Database unavailable.' }, 500);

    const rawBody = await context.request.text();
    let settings: Record<string, string> = {};
    let dbReadFailed = false;
    try {
      const { results } = await context.env.DB.prepare('SELECT key, value FROM settings').all<{ key: string; value: string }>();
      for (const row of results || []) settings[row.key] = row.value;
    } catch {
      dbReadFailed = true;
    }

    let secretKey = '';
    let expectedProductId = '';
    try {
      const providers = settings.payment_providers_json ? JSON.parse(settings.payment_providers_json) : [];
      const creem = Array.isArray(providers) ? providers.find((p: any) => p.id === 'creem') : null;
      secretKey = String(creem?.secretKey || '').trim();
      expectedProductId = String(creem?.productId || creem?.storeId || '').trim();
      if (!expectedProductId && creem?.checkoutUrl) {
        const m = String(creem.checkoutUrl).match(/prod_[A-Za-z0-9]+/);
        if (m) expectedProductId = m[0];
      }
    } catch {}
    if (!secretKey || !secretKey.startsWith('whsec_')) {
      secretKey = String((context.env as any).CREEM_WEBHOOK_SECRET || '').trim();
    }

    if (!secretKey || !secretKey.startsWith('whsec_')) {
      if (dbReadFailed) {
        return json({ ok: false, error: 'Database temporarily unavailable. Please retry.' }, 503);
      }
      return json({ ok: false, error: 'Creem webhook secret (whsec_...) not configured in /admin.' }, 403);
    }

    const incomingSig = String(context.request.headers.get('creem-signature') || '').trim().toLowerCase();
    const expectedSig = await hmacSha256Hex(secretKey, rawBody);
    if (!incomingSig || !timingSafeEqual(incomingSig, expectedSig)) {
      return json({ ok: false, error: 'Invalid Creem webhook signature.' }, 401);
    }

    if (dbReadFailed) {
      return json({ ok: false, error: 'Database temporarily unavailable. Please retry.' }, 503);
    }

    const payload = JSON.parse(rawBody || '{}') as Record<string, any>;
    const eventType = String(payload.eventType || payload.type || '').toLowerCase();
    const obj = (payload.object || payload.data || {}) as Record<string, any>;

    // Multi-site Creem safety: ignore orders belonging to other products on the same Creem account
    const prodId = String(obj?.product?.id || obj?.order?.product || obj?.product_id || '').trim();
    const prodName = String(obj?.product?.name || obj?.order?.product_name || '').toLowerCase();
    if (expectedProductId && !prodId) {
      return json({ ok: true, ignored: true, reason: 'missing_product_id' });
    }
    if (expectedProductId && prodId !== expectedProductId) {
      return json({ ok: true, ignored: true, reason: 'product_id_mismatch', prodId });
    }
    if (!expectedProductId && prodName && !prodName.includes(SITE.payhipProductMatch.toLowerCase())) {
      return json({ ok: true, ignored: true, reason: 'product_name_mismatch', prodName });
    }

    const email = String(
      obj?.customer?.email || obj?.order?.customer?.email || obj?.buyer_email || ''
    ).trim().toLowerCase();

    const orderId = String(
      obj?.order?.id || obj?.id || payload.id || `CREEM_${Date.now()}`
    ).trim().slice(0, 64);

    const rawAmt = Number(obj?.order?.amount ?? obj?.amount ?? Math.round(SITE.priceUsd * 100));
    const amountUsd = rawAmt >= 100 ? Number((rawAmt / 100).toFixed(2)) : rawAmt > 0 ? rawAmt : SITE.priceUsd;

    if (eventType === 'checkout.completed' || eventType === 'order.paid') {
      const unlockCode = generateUnlockCode();
      
      // Direct paid-order attribution closure: explicit webhook metadata -> 45-min recent checkout_click fallback (zero new D1 indexes)
      let orderReferrer = '';
      try {
        if (!orderReferrerMigrated) {
          try { await context.env.DB.prepare("ALTER TABLE orders ADD COLUMN referrer TEXT DEFAULT ''").run(); } catch {}
          orderReferrerMigrated = true;
        }
        const rawMetaRef = String(
          payload?.object?.metadata?.mf_attr || payload?.object?.metadata?.referrer || payload?.data?.metadata?.mf_attr || payload?.metadata?.mf_attr || payload?.passthrough || ''
        ).trim().slice(0, 200);
        if (rawMetaRef) {
          orderReferrer = rawMetaRef;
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
           VALUES (?, ?, ?, ?, 'creem', 'paid', ?)
           ON CONFLICT(order_id) DO UPDATE SET status = 'paid', buyer_email = excluded.buyer_email, referrer = COALESCE(NULLIF(orders.referrer, ''), excluded.referrer)`
        )
          .bind(orderId, email || `buyer@${SITE.domain}`, unlockCode, amountUsd, orderReferrer)
          .run();
      } catch {
        await context.env.DB.prepare(
          `INSERT INTO orders (order_id, buyer_email, unlock_code, amount_usd, provider, status)
           VALUES (?, ?, ?, ?, 'creem', 'paid')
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

      if (resendKey && email && email.includes('@')) {
        await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${resendKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from: resendFrom,
            to: [email],
            subject: `Your ${SITE.name} Unlock Code: ${finalCode}`,
            html: `<div style="font-family:Georgia,serif;max-width:560px;margin:0 auto;padding:24px;color:#1c1917;background:#faf8f4;border-radius:12px;border:1px solid #e7e2d9;">
              <h2 style="margin:0 0 10px;color:${escHtml(SITE.guideTheme.accent)};">Thank you for your order!</h2>
              <p style="font-family:Arial,sans-serif;font-size:14px;line-height:1.6;color:#44403c;">Your ${escHtml(SITE.productName)} is unlocked. Click the button below (or enter your code / purchase email <strong>${escHtml(email)}</strong>) on ${escHtml(SITE.domain)}:</p>
              <div style="margin:18px 0;padding:14px;background:#ffffff;border:1px solid #d9d2c5;border-radius:8px;text-align:center;font-family:monospace;font-size:22px;font-weight:bold;letter-spacing:2px;color:#1c1917;">${escHtml(finalCode)}</div>
              <p style="font-family:Arial,sans-serif;font-size:14px;line-height:1.6;"><a href="${escHtml(SITE.url + String((SITE as any).unlockTargetHref || SITE.primaryCtaHref || '/'))}#unlock=${encodeURIComponent(finalCode)}" style="display:inline-block;padding:10px 18px;background:${escHtml(SITE.guideTheme.accent)};color:#ffffff;text-decoration:none;border-radius:8px;font-weight:bold;">1-Click Unlock &amp; Access Your Pack →</a></p>
              <p style="font-family:Arial,sans-serif;font-size:12px;color:#78716c;margin-top:18px;">Order ID: ${escHtml(orderId)} · Includes unlimited edits &amp; re-downloads. Need help? Simply reply to this email.</p>
            </div>`,
          }),
        }).catch(() => {});
      }

      invalidateOverviewCache();
      return json({ ok: true, action: 'paid', provider: 'creem', order_id: orderId, unlock_code: finalCode });
    }

    if (eventType === 'refund.created' || eventType === 'dispute.created') {
      await context.env.DB.prepare(
        "UPDATE orders SET status = 'refunded' WHERE order_id = ? OR (LOWER(buyer_email) = ? AND provider = 'creem' AND status = 'paid')"
      )
        .bind(orderId, email)
        .run();
      invalidateOverviewCache();
      return json({ ok: true, action: 'refunded', provider: 'creem', order_id: orderId });
    }

    return json({ ok: true, ignored: true, event: eventType || 'unknown' });
  } catch (e: any) {
    return json({ ok: false, error: e?.message || 'Creem webhook processing failed.' }, 500);
  }
};
