import { json, type Env } from './_auth';
import { SITE } from '../../src/config/site';

const BOT_RE = /bot|crawler|spider|headless|curl|wget|python|httpclient|scrapy|playwright|puppeteer/i;
const TOKEN_RE = /^[a-f0-9]{24,48}$/;

function isValidOrigin(req: Request): boolean {
  const origin = req.headers.get('Origin') || req.headers.get('Referer') || '';
  if (!origin) return false;
  try {
    const h = new URL(origin).hostname.toLowerCase();
    return h === SITE.domain || h === 'www.' + SITE.domain || h === 'localhost' || h === '127.0.0.1';
  } catch {
    return false;
  }
}

let photoDropsTableReady = false;

async function ensurePhotoDropsTable(db: any) {
  if (photoDropsTableReady) return;
  await db.prepare(
    `CREATE TABLE IF NOT EXISTS photo_drops (
      token TEXT PRIMARY KEY,
      data_url TEXT NOT NULL,
      expires_at INTEGER NOT NULL
    )`
  ).run();
  photoDropsTableReady = true;
}

export const onRequestPost = async (context: { request: Request; env: Env }) => {
  const ua = context.request.headers.get('User-Agent') || '';
  if (!ua || BOT_RE.test(ua) || !isValidOrigin(context.request)) {
    return json({ ok: false, error: 'Forbidden' }, 403);
  }
  if (!context.env.DB) return json({ ok: false, error: 'Storage unavailable' }, 503);

  try {
    const body = (await context.request.json().catch(() => ({}))) as { token?: string; dataUrl?: string };
    const token = String(body.token || '').trim().toLowerCase();
    const dataUrl = String(body.dataUrl || '').trim();

    if (!TOKEN_RE.test(token)) return json({ ok: false, error: 'Invalid transfer token' }, 400);
    if (!/^data:image\/(jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(dataUrl)) {
      return json({ ok: false, error: 'Only JPEG/PNG images are supported' }, 400);
    }
    if (dataUrl.length > 420_000) {
      return json({ ok: false, error: 'Image too large after compression (max ~300 KB)' }, 413);
    }

    await ensurePhotoDropsTable(context.env.DB);
    const now = Date.now();
    await context.env.DB.prepare('DELETE FROM photo_drops WHERE expires_at < ?').bind(now).run();
    await context.env.DB.prepare(
      `INSERT INTO photo_drops (token, data_url, expires_at) VALUES (?, ?, ?)
       ON CONFLICT(token) DO UPDATE SET data_url = excluded.data_url, expires_at = excluded.expires_at`
    ).bind(token, dataUrl, now + 300_000).run();

    return json({ ok: true, expiresInSec: 300 });
  } catch {
    return json({ ok: false, error: 'Upload failed' }, 500);
  }
};

export const onRequestGet = async (context: { request: Request; env: Env }) => {
  const ua = context.request.headers.get('User-Agent') || '';
  if (!ua || BOT_RE.test(ua) || !isValidOrigin(context.request)) {
    return json({ ok: false, error: 'Forbidden' }, 403);
  }
  if (!context.env.DB) return json({ ok: false, ready: false }, 200);

  try {
    const url = new URL(context.request.url);
    const token = String(url.searchParams.get('token') || '').trim().toLowerCase();
    if (!TOKEN_RE.test(token)) return json({ ok: false, error: 'Invalid token' }, 400);

    await ensurePhotoDropsTable(context.env.DB);
    const now = Date.now();
    const row = await context.env.DB.prepare('SELECT data_url, expires_at FROM photo_drops WHERE token = ?').bind(token).first<{ data_url: string; expires_at: number }>();
    if (!row || Number(row.expires_at) < now) {
      if (row) await context.env.DB.prepare('DELETE FROM photo_drops WHERE token = ?').bind(token).run();
      return json({ ok: true, ready: false }, 200);
    }

    // Burn-after-reading: physically delete immediately on pickup
    await context.env.DB.prepare('DELETE FROM photo_drops WHERE token = ?').bind(token).run();
    return json({ ok: true, ready: true, dataUrl: row.data_url }, 200);
  } catch {
    return json({ ok: true, ready: false }, 200);
  }
};
