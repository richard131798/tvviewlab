import { invalidateOverviewCache, isAuthenticated, json, type Env } from '../_auth';
import { listPublishedGuides } from '../_guideRender';
import { SITE } from '../../../src/config/site';

export const onRequestPost = async (context: { request: Request; env: Env }) => {
  if (!(await isAuthenticated(context.request, context.env))) {
    return json({ ok: false, error: 'Unauthorized' }, 401);
  }
  try {
    const body = (await context.request.clone().json().catch(() => null)) as { urls?: unknown } | null;
    const requestedUrls = Array.isArray(body?.urls)
      ? Array.from(
          new Set(
            body.urls
              .map((u) => String(u || '').trim())
              .filter((u) => u.startsWith(SITE.url + '/') || u === SITE.url)
          )
        )
      : [];

    let urls: string[] = [];
    let mode: 'incremental' | 'full' = 'full';

    if (requestedUrls.length > 0) {
      urls = requestedUrls;
      mode = 'incremental';
    } else {
      const assetRes = context.env.ASSETS
        ? await context.env.ASSETS.fetch(new Request(`${SITE.url}/sitemap-0.xml`))
        : await fetch(`${SITE.url}/sitemap-0.xml`);

      if (!assetRes.ok) {
        return json({ ok: false, error: `Failed to read sitemap-0.xml (${assetRes.status})` }, 502);
      }
      const xml = await assetRes.text();
      urls = Array.from(xml.matchAll(/<loc>([^<]+)<\/loc>/g)).map((m) => m[1]);
      const blogBase = ((SITE as any).blogBasePath || '/guides').replace(/\/+$/, '');
      const dynGuides = await listPublishedGuides(context.env.DB);
      for (const dg of dynGuides) {
        const u = `${SITE.url}${blogBase}/${dg.slug}/`;
        if (!urls.includes(u)) urls.push(u);
      }
    }

    if (!urls.length) return json({ ok: false, error: 'No valid URLs to push' }, 400);

    const pushRes = await fetch('https://www.bing.com/indexnow', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({
        host: SITE.domain,
        key: SITE.indexNowKey,
        keyLocation: `${SITE.url}/${SITE.indexNowKey}.txt`,
        urlList: urls.slice(0, 10000),
      }),
    });

    const record = {
      at: new Date().toISOString(),
      count: urls.length,
      mode,
      status: pushRes.status,
      ok: pushRes.ok,
    };

    // Only persist indexnow_last_push on HTTP 2xx so transient Worker egress 429 never overwrites a prior success
    if (context.env.DB && pushRes.ok) {
      await context.env.DB.prepare(
        `INSERT INTO settings (key, value, updated_at) VALUES ('indexnow_last_push', ?, CURRENT_TIMESTAMP)
         ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = CURRENT_TIMESTAMP`
      )
        .bind(JSON.stringify(record))
        .run();
      invalidateOverviewCache();
    }

    // Authenticated admin response includes key on failure so HQ VPS can execute direct api.indexnow.org fallback
    return json(pushRes.ok ? record : { ...record, key: SITE.indexNowKey });
  } catch (e: any) {
    return json({ ok: false, error: e?.message || 'IndexNow push failed' }, 500);
  }
};
