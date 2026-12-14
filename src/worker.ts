import { getCachedMiddlewareSettings, isAuthenticated, type Env as BaseEnv } from '../functions/api/_auth';
import {
  getDynamicGuide,
  listPublishedGuides,
  renderDynamicGuideHtml,
  appendDynamicGuidesToSitemap,
  injectDynamicGuidesIntoIndex,
  renderGuidesIndexFallback,
} from '../functions/api/_guideRender';
import {
  onRequestGet as guidesGet,
  onRequestPost as guidesPost,
  onRequestPatch as guidesPatch,
  onRequestDelete as guidesDelete,
} from '../functions/api/admin/guides';
import { onRequestGet as configGet } from '../functions/api/config';
import { onRequestGet as goGet } from '../functions/api/go';
import { onRequestPost as trackPost } from '../functions/api/track';
import { handleTelemetryProxy } from '../functions/api/_telemetryProxy';
import { onRequestPost as unlockPost } from '../functions/api/unlock';
import { onRequestPost as unlockResendPost } from '../functions/api/unlock-resend';
import { onRequestPost as draftEmailPost } from '../functions/api/draft-email';
import { onRequestGet as photoDropGet, onRequestPost as photoDropPost } from '../functions/api/photo-drop';
import { onRequestPost as pancakeWebhookPost } from '../functions/api/webhook/pancake';
import { onRequestPost as payhipWebhookPost } from '../functions/api/webhook/payhip';
import { onRequestPost as creemWebhookPost } from '../functions/api/webhook/creem';
import { onRequestPost as gumroadWebhookPost } from '../functions/api/webhook/gumroad';
import { onRequestPost as loginPost, onRequestDelete as loginDelete } from '../functions/api/admin/login';
import { onRequestGet as overviewGet } from '../functions/api/admin/overview';
import { onRequestPost as settingsPost } from '../functions/api/admin/settings';
import {
  onRequestPost as ordersPost,
  onRequestPatch as ordersPatch,
  onRequestDelete as ordersDelete,
} from '../functions/api/admin/orders';
import { onRequestPost as indexnowPost } from '../functions/api/admin/indexnow';
import { onRequestPost as testEmailPost } from '../functions/api/admin/test-email';
import { onRequest as htmlMiddleware } from '../functions/_middleware';
import { handleAiCatalog, handleMcpRequest, handleMcpServerCard } from '../functions/api/_mcp';
import { SITE } from './config/site';
import { SITE_MCP_QUERIES, SITE_MCP_TOOLS } from './lib/mcp-tools';

const BLOG_BASE = ((SITE as any).blogBasePath || '/guides').replace(/\/+$/, '');
const BLOG_SLUG_RE = new RegExp(`^${BLOG_BASE.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}/([a-z0-9][a-z0-9-]{2,80})/?$`);

export interface WorkerEnv extends BaseEnv {
  ASSETS: { fetch(req: Request | string): Promise<Response> };
}

function withSecurityHeaders(res: Response, pathname = '', searchParams?: URLSearchParams): Response {
  const headers = new Headers(res.headers);
  const isAllowedEmbed =
    searchParams?.get('embed') === '1' &&
    !pathname.startsWith('/admin') &&
    !pathname.startsWith('/api/');
  headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
  if (isAllowedEmbed) {
    headers.delete('X-Frame-Options');
    headers.set('Content-Security-Policy', 'frame-ancestors *');
    headers.set('X-Robots-Tag', 'noindex, follow');
  } else {
    headers.set('X-Frame-Options', 'SAMEORIGIN');
  }
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  if (pathname.startsWith('/pins/')) headers.set('Access-Control-Allow-Origin', '*');
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers });
}

const rateBuckets = new Map<string, number[]>();
function isRateLimited(request: Request, bucket: string, max: number, windowMs: number): boolean {
  const ip = request.headers.get('CF-Connecting-IP') || request.headers.get('X-Forwarded-For') || 'unknown';
  const key = `${bucket}:${ip}`;
  const now = Date.now();
  const list = (rateBuckets.get(key) || []).filter((ts) => now - ts < windowMs);
  if (list.length >= max) {
    rateBuckets.set(key, list);
    return true;
  }
  list.push(now);
  rateBuckets.set(key, list);
  if (rateBuckets.size > 2000) {
    for (const [k, v] of rateBuckets) {
      if (!v.length || now - v[v.length - 1] > 900000) rateBuckets.delete(k);
    }
  }
  return false;
}

function tooManyRequests(): Response {
  return new Response(JSON.stringify({ ok: false, error: 'Too many requests. Please wait a few minutes and try again.' }), {
    status: 429,
    headers: { 'Content-Type': 'application/json', 'Retry-After': '60' },
  });
}

function withCache(res: Response, cacheControl: string): Response {
  const headers = new Headers(res.headers);
  headers.set('Cache-Control', cacheControl);
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers });
}

function stripHeadBody(res: Response, method: string): Response {
  if (method !== 'HEAD') return res;
  return new Response(null, { status: res.status, statusText: res.statusText, headers: res.headers });
}

export default {
  async fetch(request: Request, env: WorkerEnv, ctx: any): Promise<Response> {
    const url = new URL(request.url);
    if (url.hostname === `www.${SITE.domain}`) {
      return Response.redirect(`https://${SITE.domain}${url.pathname}${url.search}`, 301);
    }
    const path = url.pathname;
    const method = request.method.toUpperCase();
    const fnCtx: any = { request, env, waitUntil: ctx?.waitUntil?.bind(ctx) };

    // Common visitor & payment-reviewer path redirects (prevents real 404s on /pricing, /price, /plans, /contact)
    if (
      path === '/pricing' ||
      path === '/pricing/' ||
      path === '/price' ||
      path === '/price/' ||
      path === '/plans' ||
      path === '/plans/'
    ) {
      const target = (SITE as any).primaryCtaHref || (SITE as any).ctaHref || '/';
      const dest = new URL(target, `https://${SITE.domain}`);
      for (const [k, v] of url.searchParams.entries()) dest.searchParams.set(k, v);
      return Response.redirect(dest.toString(), 301);
    }
    if (path === '/contact' || path === '/contact/') {
      const contactReq = new Request(`${url.origin}/contact/`, { method: 'GET', headers: request.headers });
      const contactAsset = await env.ASSETS.fetch(contactReq);
      if (contactAsset.status === 200) {
        const wrapped = await htmlMiddleware({ request, env, next: async () => contactAsset });
        return stripHeadBody(withSecurityHeaders(wrapped, path, url.searchParams), method);
      }
      return Response.redirect(`https://${SITE.domain}/about/${url.search}`, 301);
    }

    // Read-only Agentic Discovery & Streamable HTTP MCP endpoints (ARD 1.0 + SEP-2127 + MCP 2025-03-26)
    if (path === '/.well-known/ai-catalog.json' && (method === 'GET' || method === 'HEAD' || method === 'OPTIONS')) {
      if (method === 'OPTIONS') return handleMcpRequest(request, env, SITE, SITE_MCP_TOOLS);
      return stripHeadBody(handleAiCatalog(SITE, SITE_MCP_QUERIES), method);
    }
    if (path === '/mcp/server-card' && (method === 'GET' || method === 'HEAD' || method === 'OPTIONS')) {
      if (method === 'OPTIONS') return handleMcpRequest(request, env, SITE, SITE_MCP_TOOLS);
      return stripHeadBody(handleMcpServerCard(SITE, SITE_MCP_TOOLS), method);
    }
    if (path === '/mcp' || path === '/mcp/') {
      if (method === 'POST' && isRateLimited(request, 'mcp', 30, 60_000)) return tooManyRequests();
      return handleMcpRequest(request, env, SITE, SITE_MCP_TOOLS);
    }

    // Strict 301 trailing-slash canonicalizer for Astro trailingSlash:'always' sites
    // (Prevents GSC split-authority between /path and /path/; remove if switching to trailingSlash:'never')
    if (
      (method === 'GET' || method === 'HEAD') &&
      path !== '/' &&
      !path.endsWith('/') &&
      !path.startsWith('/api/') &&
      !path.startsWith('/_astro/') &&
      !path.startsWith('/pins/') &&
      !/\.[a-z0-9]{1,8}$/i.test(path)
    ) {
      return Response.redirect(`${url.origin}${path}/${url.search}`, 301);
    }

    if (path === '/ads.txt' && (method === 'GET' || method === 'HEAD')) {
      let body = '';
      if (env.DB) {
        try {
          const map = await getCachedMiddlewareSettings(env.DB);
          body = (map.ads_txt || '').trim();
        } catch {}
      }
      return new Response(method === 'HEAD' ? null : (body || '# ads.txt managed dynamically via /admin/') + '\n', {
        status: 200,
        headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=600' },
      });
    }
    if (path === '/api/config' && method === 'GET') {
      const res = await configGet(fnCtx);
      return withCache(res, 'public, max-age=60, s-maxage=300');
    }
    if (path === '/api/go' && (method === 'GET' || method === 'HEAD')) return goGet(fnCtx);
    if (path.startsWith('/api/m/')) return handleTelemetryProxy(request, env);
    if (path === '/api/track' && method === 'POST') {
      if (isRateLimited(request, 'track', 60, 60_000)) return tooManyRequests();
      return trackPost(fnCtx);
    }
    if (path === '/api/photo-drop' && method === 'GET') return photoDropGet(fnCtx);
    if (path === '/api/photo-drop' && method === 'POST') {
      if (isRateLimited(request, 'photo_drop', 20, 300_000)) return tooManyRequests();
      return photoDropPost(fnCtx);
    }
    if (path === '/api/unlock' && method === 'POST') {
      if (isRateLimited(request, 'unlock', 20, 300_000)) return tooManyRequests();
      return unlockPost(fnCtx);
    }
    if (path === '/api/unlock/resend' && method === 'POST') {
      if (isRateLimited(request, 'resend', 3, 900_000)) return tooManyRequests();
      return unlockResendPost(fnCtx);
    }
    if (path === '/api/draft-email' && method === 'POST') return draftEmailPost(fnCtx);
    if (path === '/api/webhook/pancake' && method === 'POST') return pancakeWebhookPost(fnCtx);
    if (path === '/api/webhook/payhip' && method === 'POST') return payhipWebhookPost(fnCtx);
    if (path === '/api/webhook/creem' && method === 'POST') return creemWebhookPost(fnCtx);
    if (path === '/api/webhook/gumroad' && method === 'POST') return gumroadWebhookPost(fnCtx);
    if (path === '/api/admin/login' && method === 'POST') {
      if (isRateLimited(request, 'admin_login', 10, 300_000)) return tooManyRequests();
      return loginPost(fnCtx);
    }
    if (path === '/api/admin/login' && method === 'DELETE') return loginDelete();
    if (path === '/api/admin/overview' && method === 'GET') return overviewGet(fnCtx);
    if (path === '/api/admin/settings' && method === 'POST') return settingsPost(fnCtx);
    if (path === '/api/admin/orders' && method === 'POST') return ordersPost(fnCtx);
    if (path === '/api/admin/orders' && method === 'PATCH') return ordersPatch(fnCtx);
    if (path === '/api/admin/orders' && method === 'DELETE') return ordersDelete(fnCtx);
    if (path === '/api/admin/indexnow' && method === 'POST') return indexnowPost(fnCtx);
    if (path === '/api/admin/test-email' && method === 'POST') return testEmailPost(fnCtx);
    if (path === '/api/admin/guides' && method === 'GET') return guidesGet(fnCtx);
    if (path === '/api/admin/guides' && method === 'POST') return guidesPost(fnCtx);
    if (path === '/api/admin/guides' && method === 'PATCH') return guidesPatch(fnCtx);
    if (path === '/api/admin/guides' && method === 'DELETE') return guidesDelete(fnCtx);

    if (path === '/sitemap-0.xml' && (method === 'GET' || method === 'HEAD') && env.DB) {
      const staticSm = await env.ASSETS.fetch(method === 'HEAD' ? new Request(request.url, { method: 'GET', headers: request.headers }) : request);
      if (staticSm.ok) {
        const merged = method === 'HEAD' ? null : await appendDynamicGuidesToSitemap(await staticSm.text(), env.DB);
        return new Response(merged, {
          status: 200,
          headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=300' },
        });
      }
    }

    if ((path === BLOG_BASE || path === `${BLOG_BASE}/`) && (method === 'GET' || method === 'HEAD') && env.DB) {
      const assetReq = method === 'HEAD' ? new Request(request.url, { method: 'GET', headers: request.headers }) : request;
      const staticIdx = await env.ASSETS.fetch(assetReq);
      const baseHtml = staticIdx.ok
        ? await injectDynamicGuidesIntoIndex(await staticIdx.text(), env.DB)
        : await renderGuidesIndexFallback(env.DB);
      const wrapped = await htmlMiddleware({
        request,
        env,
        next: async () =>
          new Response(baseHtml, {
            status: 200,
            headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=300, s-maxage=1800' },
          }),
      });
      return stripHeadBody(withSecurityHeaders(wrapped, path, url.searchParams), method);
    }

    const guideMatch = (method === 'GET' || method === 'HEAD') && env.DB ? path.match(BLOG_SLUG_RE) : null;
    if (guideMatch) {
      const assetReq = method === 'HEAD' ? new Request(request.url, { method: 'GET', headers: request.headers }) : request;
      const staticGuide = await env.ASSETS.fetch(assetReq);
      if (staticGuide.status !== 404) {
        const wrapped = await htmlMiddleware({ request, env, next: async () => staticGuide });
        return stripHeadBody(withSecurityHeaders(wrapped, path, url.searchParams), method);
      }
      const isAdmin = await isAuthenticated(request, env);
      const row = await getDynamicGuide(env.DB, guideMatch[1], isAdmin);
      if (row) {
        const related = (await listPublishedGuides(env.DB)).filter((g) => g.slug !== row.slug);
        const html = renderDynamicGuideHtml(row, related);
        const cache = row.status === 'published' ? 'public, max-age=300, s-maxage=3600' : 'no-store';
        const wrapped = await htmlMiddleware({
          request,
          env,
          next: async () =>
            new Response(html, { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': cache } }),
        });
        return stripHeadBody(withSecurityHeaders(wrapped, path, url.searchParams), method);
      }
    }

    const assetResponse = await htmlMiddleware({
      request,
      env,
      next: () => env.ASSETS.fetch(request),
    });

    return withSecurityHeaders(assetResponse, path, url.searchParams);
  },
};
