import { isAuthenticated, json, type Env } from '../_auth';
import { invalidateOverviewCache } from '../_auth';
import { SITE } from '../../../src/config/site';

function makeCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const arr = new Uint8Array(8);
  crypto.getRandomValues(arr);
  return `${SITE.initials}-` + Array.from(arr, (b) => chars[b % chars.length]).join('');
}

export const onRequestPost = async (context: { request: Request; env: Env }) => {
  if (!(await isAuthenticated(context.request, context.env))) {
    return json({ ok: false, error: 'Unauthorized' }, 401);
  }
  if (!context.env.DB) return json({ ok: false, error: 'DB unavailable' }, 500);

  const body = (await context.request.json().catch(() => ({}))) as Record<string, any>;
  const email = String(body.email || '').trim().toLowerCase();
  if (!email || !email.includes('@')) {
    return json({ ok: false, error: 'Valid buyer email is required' }, 400);
  }
  const amount = Number(body.amount || SITE.priceUsd) || SITE.priceUsd;
  const code = String(body.code || makeCode()).trim().toUpperCase();
  const orderId = `MAN_${Date.now()}`;

  await context.env.DB.prepare(
    `INSERT INTO orders (order_id, buyer_email, unlock_code, amount_usd, provider, status)
     VALUES (?, ?, ?, ?, 'manual', 'paid')`
  )
    .bind(orderId, email, code, amount)
    .run();

  invalidateOverviewCache();
  return json({ ok: true, orderId, unlockCode: code });
};

export const onRequestPatch = async (context: { request: Request; env: Env }) => {
  if (!(await isAuthenticated(context.request, context.env))) {
    return json({ ok: false, error: 'Unauthorized' }, 401);
  }
  if (!context.env.DB) return json({ ok: false, error: 'DB unavailable' }, 500);
  const body = (await context.request.json().catch(() => ({}))) as { id?: number; status?: string };
  if (!body.id || !['paid', 'refunded', 'pending'].includes(String(body.status || ''))) {
    return json({ ok: false, error: 'Invalid id or status' }, 400);
  }
  await context.env.DB.prepare('UPDATE orders SET status = ? WHERE id = ?')
    .bind(body.status, Number(body.id))
    .run();
  invalidateOverviewCache();
  return json({ ok: true });
};

export const onRequestDelete = async (context: { request: Request; env: Env }) => {
  if (!(await isAuthenticated(context.request, context.env))) {
    return json({ ok: false, error: 'Unauthorized' }, 401);
  }
  if (!context.env.DB) return json({ ok: false, error: 'DB unavailable' }, 500);
  const id = Number(new URL(context.request.url).searchParams.get('id') || 0);
  if (!id) return json({ ok: false, error: 'Missing id' }, 400);
  await context.env.DB.prepare('DELETE FROM orders WHERE id = ?').bind(id).run();
  invalidateOverviewCache();
  return json({ ok: true });
};
