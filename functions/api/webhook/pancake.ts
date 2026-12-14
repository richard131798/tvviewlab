import { invalidateOverviewCache, json, type Env } from '../_auth';
import { SITE } from '../../../src/config/site';

let orderReferrerMigrated = false;

function escHtml(v: unknown): string {
  return String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] || c));
}

const SIGNATURE_TOLERANCE_MS = 45 * 60 * 1000;

// Waffo Pancake platform-level Production Webhook RSA Public Key (SPKI PEM)
const WAFFO_PROD_PUBLIC_KEY_PEM = `-----BEGIN PUBLIC KEY-----
MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAz+xApdTIb4ua+DgZKQ54
iBsD82ybyhGCLRETONW4Jgbb3A8DUM1LqBk6r/CmTOCHqLalTQHNigvP3R5zkDNX
iRJz6gA4MJ/+8K0+mnEE2RISQzN+Qu65TNd6svb+INm/kMaftY4uIXr6y6kchtTJ
dwnQhcKdAL2v7h7IFnkVelQsKxDdb2PqX8xX/qwd01iXvMcpCCaXovUwZsxH2QN5
ZKBTseJivbhUeyJCco4fdUyxOMHe2ybCVhyvim2uxAl1nkvL5L8RCWMCAV55LLo0
9OhmLahz/DYNu13YLVP6dvIT09ZFBYU6Owj1NxdinTynlJCFS9VYwBgmftosSE1U
dwIDAQAB
-----END PUBLIC KEY-----`;

function parseSignatureHeader(header: string): Record<string, string> {
  const parts: Record<string, string> = {};
  for (const pair of header.split(',')) {
    const [key, ...rest] = pair.split('=');
    if (key && rest.length > 0) parts[key.trim()] = rest.join('=').trim();
  }
  return parts;
}

function base64ToUint8Array(b64: string): Uint8Array {
  const binary = atob(b64.replace(/\s+/g, ''));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function pemToSpkiBytes(pem: string): Uint8Array {
  return base64ToUint8Array(
    pem
      .replace(/-----BEGIN PUBLIC KEY-----/g, '')
      .replace(/-----END PUBLIC KEY-----/g, '')
      .replace(/\s+/g, '')
  );
}

async function verifyWaffoSignature(rawBody: string, sigHeader: string, pem: string): Promise<boolean> {
  const { t, v1 } = parseSignatureHeader(sigHeader);
  if (!t || !v1) return false;
  const ts = Number(t);
  if (!Number.isFinite(ts) || Math.abs(Date.now() - ts) > SIGNATURE_TOLERANCE_MS) return false;
  try {
    const key = await crypto.subtle.importKey(
      'spki',
      pemToSpkiBytes(pem),
      { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
      false,
      ['verify']
    );
    return await crypto.subtle.verify(
      'RSASSA-PKCS1-v1_5',
      key,
      base64ToUint8Array(v1),
      new TextEncoder().encode(`${t}.${rawBody}`)
    );
  } catch {
    return false;
  }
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
    const sigHeader = (
      context.request.headers.get('X-Waffo-Signature') ||
      context.request.headers.get('x-waffo-signature') ||
      ''
    ).trim();

    if (!sigHeader) return json({ ok: false, error: 'Missing X-Waffo-Signature header.' }, 401);

    const settings: Record<string, string> = {};
    let dbReadFailed = false;
    try {
      const { results } = await context.env.DB.prepare('SELECT key, value FROM settings').all<{ key: string; value: string }>();
      for (const row of results || []) settings[row.key] = row.value;
    } catch {
      dbReadFailed = true;
    }
    if (dbReadFailed) {
      return json({ ok: false, error: 'Database temporarily unavailable. Please retry.' }, 503);
    }

    const pem = settings.pancake_public_key?.includes('BEGIN PUBLIC KEY')
      ? settings.pancake_public_key
      : WAFFO_PROD_PUBLIC_KEY_PEM;

    const valid = await verifyWaffoSignature(rawBody, sigHeader, pem);
    if (!valid) return json({ ok: false, error: 'Invalid RSA-SHA256 signature.' }, 401);

    const body = JSON.parse(rawBody || '{}') as Record<string, any>;
    const expectedStoreId = (settings.pancake_store_id || '').trim();
    const storeId = String(body.storeId || '').trim();
    if (expectedStoreId && storeId && storeId !== expectedStoreId) {
      return json({ ok: false, error: 'Store ID mismatch.' }, 403);
    }

    const mode = String(body.mode || 'prod').toLowerCase();
    const eventType = String(body.eventType || '').toLowerCase();
    const data = (body.data || {}) as Record<string, any>;
    const email = String(data.buyerEmail || '').trim().toLowerCase();
    const orderId = String(data.orderId || body.eventId || body.id || `ORD_${Date.now()}`).trim().slice(0, 64);

    if (mode === 'test') {
      return json({ ok: true, mode: 'test', eventType, orderId });
    }

    if (eventType === 'order.completed') {
      const rawAmount =
        (typeof data.listPrice === 'object' && data.listPrice !== null
          ? data.listPrice.subtotal ?? data.listPrice.total
          : data.listPrice) ??
        data.chargedAmount ??
        data.amount ??
        SITE.priceUsd;
      const amountUsd = Number.isFinite(Number(rawAmount)) && Number(rawAmount) > 0 ? Number(rawAmount) : SITE.priceUsd;
      const unlockCode = generateUnlockCode();

      
      // Direct paid-order attribution closure: explicit webhook metadata -> 45-min recent checkout_click fallback (zero new D1 indexes)
      let orderReferrer = '';
      try {
        if (!orderReferrerMigrated) {
          try { await context.env.DB.prepare("ALTER TABLE orders ADD COLUMN referrer TEXT DEFAULT ''").run(); } catch {}
          orderReferrerMigrated = true;
        }
        const rawMetaRef = String(
          body?.data?.metadata?.mf_attr || body?.data?.passthrough || body?.metadata?.mf_attr || data?.metadata?.mf_attr || data?.passthrough || ''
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
           VALUES (?, ?, ?, ?, 'pancake', 'paid', ?)
           ON CONFLICT(order_id) DO UPDATE SET status = 'paid', buyer_email = excluded.buyer_email, referrer = COALESCE(NULLIF(orders.referrer, ''), excluded.referrer)`
        )
          .bind(orderId, email || `buyer@${SITE.domain}`, unlockCode, amountUsd, orderReferrer)
          .run();
      } catch {
        await context.env.DB.prepare(
          `INSERT INTO orders (order_id, buyer_email, unlock_code, amount_usd, provider, status)
           VALUES (?, ?, ?, ?, 'pancake', 'paid')
           ON CONFLICT(order_id) DO UPDATE SET status = 'paid', buyer_email = excluded.buyer_email`
        )
          .bind(orderId, email || `buyer@${SITE.domain}`, unlockCode, amountUsd)
          .run();
      }

      // Fetch persisted unlock code (safe on webhook retries) & email buyer via Resend
      const saved = await context.env.DB.prepare('SELECT unlock_code FROM orders WHERE order_id = ?')
        .bind(orderId)
        .first<{ unlock_code?: string }>();
      const finalCode = saved?.unlock_code || unlockCode;

      const resendKey = (settings.resend_api_key_override || '').trim() || context.env.RESEND_API_KEY || '';
      const resendFrom = (settings.resend_from || '').trim() || `${SITE.name} <${SITE.email}>`;

      if (resendKey && email && email.includes('@')) {
        try {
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
              html: `<div style="font-family:Georgia,serif;max-width:560px;margin:0 auto;padding:24px;color:#1c1917;background:#faf8f4;border-radius:12px;">
                <h2 style="color:${escHtml(SITE.guideTheme.accent)};margin:0 0 12px;">Thank you for your order!</h2>
                <p style="font-family:Arial,sans-serif;font-size:14px;line-height:1.6;">Your <strong>${escHtml(SITE.productName)}</strong> is now unlocked. You can use the code below or click the button to activate full access immediately.</p>
                <div style="background:#ffffff;border:1px solid #d6dfd6;border-radius:10px;padding:16px;text-align:center;margin:20px 0;">
                  <p style="font-family:Arial,sans-serif;font-size:12px;color:#647368;margin:0 0 6px;text-transform:uppercase;letter-spacing:1px;">Your Unlock Code</p>
                  <p style="font-family:monospace;font-size:24px;font-weight:700;color:${escHtml(SITE.guideTheme.accent)};margin:0;letter-spacing:2px;">${escHtml(finalCode)}</p>
                </div>
                <p style="text-align:center;margin:24px 0;">
                  <a href="${escHtml(SITE.url + String((SITE as any).unlockTargetHref || SITE.primaryCtaHref || '/'))}#unlock=${encodeURIComponent(finalCode)}" style="display:inline-block;background:${escHtml(SITE.guideTheme.accent)};color:#ffffff;text-decoration:none;font-family:Arial,sans-serif;font-size:14px;font-weight:600;padding:12px 24px;border-radius:999px;">1-Click Unlock &amp; Access Your Pack →</a>
                </p>
                <p style="font-family:Arial,sans-serif;font-size:12px;color:#78716c;">Tip: You can unlock using either the code above or your checkout email (<code>${escHtml(email)}</code>). Need help? Reply to this email anytime.</p>
              </div>`,
            }),
          });
        } catch {
          // Non-blocking: order is already safely stored in D1
        }
      }

      invalidateOverviewCache();
      return json({ ok: true, action: 'recorded', order_id: orderId });
    }

    if (eventType === 'refund.succeeded') {
      const r1 = await context.env.DB.prepare(
        "UPDATE orders SET status = 'refunded' WHERE order_id = ? AND provider = 'pancake' AND status = 'paid'"
      )
        .bind(orderId)
        .run();
      if (email && Number((r1 as any)?.meta?.changes || 0) === 0) {
        await context.env.DB.prepare(
          "UPDATE orders SET status = 'refunded' WHERE LOWER(buyer_email) = ? AND provider = 'pancake' AND status = 'paid'"
        )
          .bind(email)
          .run();
      }
      invalidateOverviewCache();
      return json({ ok: true, action: 'refunded', order_id: orderId });
    }

    return json({ ok: true, ignored: true, eventType });
  } catch (e: any) {
    return json({ ok: false, error: e?.message || 'Webhook error.' }, 500);
  }
};
