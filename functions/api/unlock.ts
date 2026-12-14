import { invalidateOverviewCache, json, type Env } from './_auth';

let unlockColsMigrated = false;

export const onRequestPost = async (context: { request: Request; env: Env }) => {
  try {
    if (!context.env.DB) return json({ ok: false, error: 'Database unavailable.' }, 500);
    const body = (await context.request.json().catch(() => ({}))) as Record<string, any>;
    const raw = String(body.query || body.email || body.code || '').trim();
    if (!raw || raw.length < 4) {
      return json({ ok: false, unlocked: false, error: 'Please enter your purchase email or unlock code.' }, 400);
    }

    const normalizedEmail = raw.toLowerCase();
    const normalizedCode = raw.toUpperCase();

    const row = await context.env.DB.prepare(
      "SELECT order_id, buyer_email, unlock_code, status FROM orders WHERE status = 'paid' AND (LOWER(buyer_email) = ? OR UPPER(unlock_code) = ? OR UPPER(order_id) = ?) ORDER BY id DESC LIMIT 1"
    )
      .bind(normalizedEmail, normalizedCode, normalizedCode)
      .first<{ order_id: string; buyer_email: string; unlock_code: string; status: string }>();

    if (!row) {
      return json(
        {
          ok: true,
          unlocked: false,
          error: 'No paid order found for that email or code yet. Please wait 15 seconds after checkout and try again.',
        },
        200
      );
    }

    // Paid order attribution closure: backfill orders.referrer & log deduped unlock_success event
    try {
      if (!unlockColsMigrated) {
        try { await context.env.DB.prepare("ALTER TABLE orders ADD COLUMN referrer TEXT DEFAULT ''").run(); } catch {}
        try { await context.env.DB.prepare("ALTER TABLE events ADD COLUMN sid TEXT DEFAULT ''").run(); } catch {}
        unlockColsMigrated = true;
      }
      const rawReferrer = String(body.referrer || '').slice(0, 200);
      const referrer = /(^|[|/:\s])(mfos\.top|localhost|127\.0\.0\.1)(\b|[:/]|$)/i.test(rawReferrer) ? '' : rawReferrer;
      const sid = String(body.sid || '').replace(/[^a-z0-9_-]/gi, '').slice(0, 24);
      const country = String((context.request as any).cf?.country || '').slice(0, 8);
      let wroteStats = false;
      if (referrer) {
        await context.env.DB.prepare(
          "UPDATE orders SET referrer = ? WHERE order_id = ? AND (referrer IS NULL OR referrer = '')"
        )
          .bind(referrer, row.order_id)
          .run();
        wroteStats = true;
      }
      const existingEv = await context.env.DB.prepare(
        "SELECT 1 FROM events WHERE type = 'unlock_success' AND meta = ? AND created_at >= datetime('now', '-180 days') LIMIT 1"
      )
        .bind(row.order_id)
        .first();
      if (!existingEv) {
        await context.env.DB.prepare(
          "INSERT INTO events (type, path, meta, referrer, country, sid) VALUES ('unlock_success', '/api/unlock', ?, ?, ?, ?)"
        )
          .bind(row.order_id, referrer, country, sid)
          .run();
        wroteStats = true;
      }
      if (wroteStats) invalidateOverviewCache();
    } catch {}

    return json({
      ok: true,
      unlocked: true,
      unlockCode: row.unlock_code,
      orderId: row.order_id,
    });
  } catch (e: any) {
    return json({ ok: false, error: e?.message || 'Unlock verification failed.' }, 500);
  }
};
