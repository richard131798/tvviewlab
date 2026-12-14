import { getSettingsMap, json, type Env } from './_auth';
import { SITE } from '../../src/config/site';

function escHtml(v: unknown): string {
  return String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] || c));
}

export const onRequestPost = async (context: { request: Request; env: Env }) => {
  try {
    if (!context.env.DB) return json({ ok: false, error: 'Database unavailable.' }, 500);
    const body = (await context.request.json().catch(() => ({}))) as { email?: string };
    const email = String(body.email || '').trim().toLowerCase();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return json({ ok: false, error: 'Please enter a valid purchase email address.' }, 400);
    }

    const row = await context.env.DB.prepare(
      "SELECT order_id, buyer_email, unlock_code FROM orders WHERE status = 'paid' AND LOWER(buyer_email) = ? ORDER BY id DESC LIMIT 1"
    )
      .bind(email)
      .first<{ order_id: string; buyer_email: string; unlock_code: string }>();

    if (row) {
      const settings = await getSettingsMap(context.env.DB);
      const apiKey = (settings.resend_api_key_override || '').trim() || context.env.RESEND_API_KEY || '';
      const from = (settings.resend_from || '').trim() || `${SITE.name} <${SITE.email}>`;
      if (apiKey) {
        await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from,
            to: [row.buyer_email],
            subject: `Your ${SITE.name} Unlock Code (Resent)`,
            html: `<div style="font-family:Georgia,serif;max-width:540px;margin:0 auto;padding:24px;border:1px solid #e7e2d9;border-radius:12px;color:#1c1917;">
              <h2 style="margin:0 0 12px;color:${escHtml(SITE.guideTheme.accent)};">Your ${escHtml(SITE.productName)} Unlock Code</h2>
              <p style="font-family:Arial,sans-serif;font-size:14px;line-height:1.6;color:#44403c;">Here is the unlock code for your ${escHtml(SITE.name)} order (<code>${escHtml(row.order_id)}</code>):</p>
              <div style="margin:18px 0;padding:14px;background:#faf8f5;border:1px solid #d9d2c5;border-radius:8px;text-align:center;font-family:monospace;font-size:20px;font-weight:bold;letter-spacing:2px;color:#1c1917;">${escHtml(row.unlock_code)}</div>
              <p style="font-family:Arial,sans-serif;font-size:13px;line-height:1.6;color:#57534e;">Click <a href="${escHtml(SITE.url + String((SITE as any).unlockTargetHref || SITE.primaryCtaHref || '/'))}#unlock=${encodeURIComponent(row.unlock_code)}" style="color:${escHtml(SITE.guideTheme.accent)};font-weight:bold;">1-Click Unlock &amp; Access Your Pack →</a> (or enter this code / your purchase email on ${escHtml(SITE.domain)}) to unlock full access on this device.</p>
              <p style="font-family:Arial,sans-serif;font-size:12px;color:#78716c;margin-top:20px;">Need help? Simply reply to this email.</p>
            </div>`,
          }),
        }).catch(() => {});
      }
    }

    return json({
      ok: true,
      message: "If a paid order exists for that email, we've resent your unlock code. Please check your inbox and spam folder.",
    });
  } catch (e: any) {
    return json({ ok: false, error: e?.message || 'Failed to resend unlock code.' }, 500);
  }
};
