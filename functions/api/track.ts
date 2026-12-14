import { json, type Env } from './_auth';
import { SITE } from '../../src/config/site';

const BOT_UA_RE =
  /bot|crawl|spider|slurp|curl|wget|python|httpx|axios|go-http|java\/|node-fetch|undici|headless|phantom|playwright|puppeteer|selenium|lighthouse|pingdom|uptime|checker|scraper|bytespider|gptbot|claudebot|anthropic|ahrefs|semrush|mj12|dotbot|petalbot|yandex|baiduspider|sogou|facebookexternalhit|twitterbot|bingpreview|applebot|duckduckbot|amazonbot|meta-externalagent|ccbot/i;

const SCANNER_PATH_RE =
  /\.(php|env|git|asp|aspx|jsp|cgi|sql|bak|zip|tar|gz|yml|yaml|xml|ini|log|map|js|css|ico|png|jpg|webp|woff2?)$|\/(wp-admin|wp-content|wp-includes|xmlrpc|phpmyadmin|vendor|node_modules|\.well-known\/security)/i;
const feedbackBuckets = new Map<string, number[]>();
let sidMigrated = false;

export const onRequestPost = async (context: { request: Request; env: Env }) => {
  try {
    if (!context.env.DB) return json({ ok: true });
    const ua = context.request.headers.get('User-Agent') || '';
    const purpose = context.request.headers.get('Purpose') || context.request.headers.get('Sec-Purpose') || '';
    const origin = context.request.headers.get('Origin') || context.request.headers.get('Referer') || '';
    const sameOriginRe = new RegExp('^https://(www\\.)?' + SITE.domain.replace(/\./g, '\\.') + '(/|$)', 'i');
    if (!ua || BOT_UA_RE.test(ua) || /prefetch|preview/i.test(purpose) || !sameOriginRe.test(origin)) {
      return json({ ok: true });
    }
    const body = (await context.request.json().catch(() => ({}))) as Record<string, any>;
    const type = String(body.type || 'pageview').slice(0, 40);
    const path = String(body.path || '/').slice(0, 200);
    if (!path.startsWith('/') || path.startsWith('//')) return json({ ok: true });
    if (path.startsWith('/admin')) return json({ ok: true });
    if (type === 'not_found') {
      if (SCANNER_PATH_RE.test(path) || !/^\/[a-z0-9][a-z0-9/_-]{1,80}$/i.test(path)) {
        return json({ ok: true });
      }
    }
    let meta = String(body.meta || body.template || '').slice(0, 120);
    if (type === 'feedback') {
      const ip = context.request.headers.get('CF-Connecting-IP') || 'anon';
      const now = Date.now();
      const hits = (feedbackBuckets.get(ip) || []).filter((ts) => now - ts < 900_000);
      if (hits.length >= 3) return json({ ok: false, error: 'Rate limit reached' }, 429);
      const cleaned = meta.replace(/<[^>]*>/g, '').replace(/[\r\n\t]+/g, ' ').trim();
      if (!cleaned) return json({ ok: false, error: 'Empty feedback' }, 400);
      if (/https?:\/\/|www\./i.test(cleaned)) return json({ ok: false, error: 'Links are not allowed' }, 400);
      hits.push(now);
      feedbackBuckets.set(ip, hits);
      if (feedbackBuckets.size > 500) {
        for (const [k, v] of feedbackBuckets) {
          if (v.every((ts) => now - ts >= 900_000)) feedbackBuckets.delete(k);
        }
      }
      meta = cleaned.slice(0, 120);
    }
    const rawReferrer = String(body.referrer || '').slice(0, 200);
    // Strip internal/HQ referrers server-side (never hardcode HQ hostnames inside public frontend HTML)
    const referrer = /(^|[|/:\s])(mfos\.top|localhost|127\.0\.0\.1)(\b|[:/]|$)/i.test(rawReferrer) ? '' : rawReferrer;
    const country = String((context.request as any).cf?.country || '').slice(0, 8);

    const sid = String(body.sid || '').replace(/[^a-z0-9_-]/gi, '').slice(0, 24);
    if (!sidMigrated) {
      try { await context.env.DB.prepare("ALTER TABLE events ADD COLUMN sid TEXT DEFAULT ''").run(); } catch {}
      sidMigrated = true;
    }
    try {
      await context.env.DB.prepare(
        'INSERT INTO events (type, path, meta, referrer, country, sid) VALUES (?, ?, ?, ?, ?, ?)'
      )
        .bind(type, path, meta, referrer, country, sid)
        .run();
    } catch {
      await context.env.DB.prepare(
        'INSERT INTO events (type, path, meta, referrer, country) VALUES (?, ?, ?, ?, ?)'
      )
        .bind(type, path, meta, referrer, country)
        .run();
    }

    return json({ ok: true });
  } catch {
    return json({ ok: true });
  }
};
