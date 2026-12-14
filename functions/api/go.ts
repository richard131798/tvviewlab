import { getCachedAffiliatesJson, type Env } from './_auth';
import { SITE } from '../../src/config/site';

const BOT_RE =
  /bot|crawl|spider|slurp|curl|wget|python|httpx|axios|go-http|java\/|node-fetch|undici|headless|phantom|playwright|puppeteer|selenium|lighthouse|pingdom|uptime|checker|scraper|preview|prefetch|fetch|monitor|uptimerobot|bytespider|gptbot|claudebot|anthropic|ahrefs|semrush|mj12|dotbot|petalbot|yandex|baiduspider|sogou|facebookexternalhit|twitterbot|bingpreview|applebot|duckduckbot|amazonbot|meta-externalagent|ccbot/i;

export const onRequestGet = async (context: { request: Request; env: Env; waitUntil?: (p: Promise<any>) => void }) => {
  const url = new URL(context.request.url);
  const slug = (url.searchParams.get('p') || url.searchParams.get('partner') || '').trim().toLowerCase().replace(/[^a-z0-9_-]/g, '');
  const sid = (url.searchParams.get('sid') || '').replace(/[^a-z0-9_-]/gi, '').slice(0, 24);
  const attr = (url.searchParams.get('attr') || '').slice(0, 200);
  const isAdmin = url.searchParams.get('adm') === '1';
  if (!slug || !context.env.DB) {
    return Response.redirect(new URL('/', url.origin).toString(), 302);
  }

  const rawAffiliates = await getCachedAffiliatesJson(context.env.DB);
  let targetUrl = '';
  let explicitlyDisabledInD1 = false;
  try {
    const list = JSON.parse(rawAffiliates || '[]');
    const found = Array.isArray(list) ? list.find((a: any) => a && a.slug === slug) : null;
    if (found) {
      if (found.enabled && found.url && /^https?:\/\//i.test(found.url)) {
        targetUrl = found.url;
      } else {
        explicitlyDisabledInD1 = true;
      }
    }
  } catch {}

  if (!targetUrl && !explicitlyDisabledInD1 && Array.isArray((SITE as any).defaultAffiliates)) {
    const fallback = (SITE as any).defaultAffiliates.find(
      (a: any) => a && a.slug === slug && a.enabled && /^https?:\/\//i.test(String(a.url || ''))
    );
    if (fallback) targetUrl = String(fallback.url);
  }

  if (!targetUrl) {
    return Response.redirect(new URL('/', url.origin).toString(), 302);
  }

  // HEAD probes (uptime monitors / link checkers) get clean 302 with ZERO D1 write
  if (context.request.method === 'HEAD') {
    return new Response(null, { status: 302, headers: { Location: targetUrl } });
  }

  // Bot-filtered & JS-session-verified D1 click log (prevents non-JS crawlers from polluting D1 write quota)
  const ua = context.request.headers.get('User-Agent') || '';
  const purpose = context.request.headers.get('Purpose') || context.request.headers.get('Sec-Purpose') || '';
  const mode = context.request.headers.get('Sec-Fetch-Mode') || '';
  const ref = context.request.headers.get('Referer') || '';
  let sameSiteRef = false;
  if (ref) {
    try {
      sameSiteRef = new URL(ref).hostname.toLowerCase().replace(/^www\./, '') === SITE.domain.toLowerCase().replace(/^www\./, '');
    } catch {}
  }
  const isHumanNav =
    !isAdmin &&
    sid.length >= 6 &&
    ua.length >= 20 &&
    !BOT_RE.test(ua) &&
    !/prefetch|preview/i.test(purpose) &&
    (!mode || mode === 'navigate') &&
    sameSiteRef;

  if (isHumanNav) {
    // 10-minute per-(sid, partner) dedup prevents accidental double-clicks or single-session bot noise
    const write = (async () => {
      try {
        const recent = await context.env.DB.prepare(
          `SELECT 1 FROM events WHERE type = 'affiliate_click' AND meta = ? AND sid = ? AND created_at > datetime('now', '-10 minutes') LIMIT 1`
        ).bind(slug, sid).first();
        if (recent) return;
      } catch {}
      try {
        await context.env.DB.prepare(
          `INSERT INTO events (type, path, meta, referrer, sid) VALUES ('affiliate_click', ?, ?, ?, ?)`
        ).bind('/api/go?p=' + slug, slug, attr, sid).run();
      } catch {
        await context.env.DB.prepare(
          `INSERT INTO events (type, path, meta) VALUES ('affiliate_click', ?, ?)`
        ).bind('/api/go?p=' + slug, slug).run().catch(() => {});
      }
    })();
    if (context.waitUntil) context.waitUntil(write);
    else await write;
  }

  return Response.redirect(targetUrl, 302);
};
