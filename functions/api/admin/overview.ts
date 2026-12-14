import { getCachedOverview, getSettingsMap, isAuthenticated, json, setCachedOverview, type Env } from '../_auth';
import { SITE } from '../../../src/config/site';

let overviewColsMigrated = false;

function isSelfOrInternalRef(rawRef: string, ownHost: string): boolean {
  const r = String(rawRef || '').trim().toLowerCase();
  if (!r) return false;
  const normOwn = String(ownHost || '').toLowerCase().replace(/^www\./, '');
  const isInternalHost = (h: string) => {
    const nh = h.toLowerCase().replace(/^www\./, '');
    return (Boolean(normOwn) && nh === normOwn) || nh === 'admin.local' || nh === 'localhost' || nh === '127.0.0.1';
  };
  const strippedPrefix = r.replace(/^(backlink|social):(?:www\.)?/, '');
  if (strippedPrefix !== r) {
    const hostPart = strippedPrefix.split(/[|/#?\s]/)[0];
    if (isInternalHost(hostPart)) return true;
  }
  const urlMatch = r.match(/https?:\/\/[^\s|]+/);
  if (urlMatch) {
    try {
      const u = new URL(urlMatch[0]);
      if (isInternalHost(u.hostname)) return true;
    } catch {}
  }
  try {
    if (/^[a-z0-9.-]+(?::\d+)?(\/|$)/.test(r)) {
      const u = new URL('https://' + r);
      if (isInternalHost(u.hostname)) return true;
    }
  } catch {}
  return false;
}

function classifyChannel(rawRef: string): string {
  const r = String(rawRef || '').trim().toLowerCase();
  if (!r || r === 'direct' || r.startsWith('direct|')) return 'direct';
  if (r.startsWith('seo:')) return 'seo';
  const head = r.split('|')[0];
  if (/(chatgpt\.com|chatgpt|perplexity\.ai|perplexity|claude\.ai|gemini\.google\.com|copilot\.microsoft\.com|google\.|bing\.com|duckduckgo\.com|yahoo\.com|yandex\.|baidu\.com|search\.brave\.com|ecosia\.org|kagi\.com)/.test(head)) return 'seo';
  if (r.startsWith('blog:')) return 'blog';
  if (r.startsWith('video:')) return 'video';
  if (r.startsWith('backlink:')) return 'backlink';
  if (r.startsWith('social:')) return 'social';
  if (/(dev\.to|hashnode\.com|medium\.com|wordpress\.com|substack\.com|write\.as|telegra\.ph|gist\.github\.com|buttondown\.|quora\.com)/.test(head)) return 'blog';
  if (/(youtube\.com|youtu\.be|tiktok\.com|instagram\.com)/.test(head)) return 'video';
  if (/(pinterest\.|pin\.it|bsky\.app|pixelfed\.|mastodon|t\.me|telegram|twitter\.com|x\.com|t\.co|reddit\.com|redd\.it|flipboard\.com|flickr\.com|gumroad\.com|slideshare\.net|issuu\.com|lemmy\.|misskey\.|discord\.|tumblr\.com|behance\.net|dribbble\.com|wakelet\.com|facebook\.com|fb\.me|linkedin\.com|lnkd\.in|news\.ycombinator\.com)/.test(head)) return 'social';
  return 'backlink';
}

function extractLandingPath(rawRef: string): string {
  const m = String(rawRef || '').match(/\|(?:lp|落地):(\/[^|\s]{0,120})/);
  return m ? m[1] : '';
}

function sqlCutoff(daysAgo: number): string {
  return new Date(Date.now() - daysAgo * 86_400_000).toISOString().slice(0, 19).replace('T', ' ');
}

export const onRequestGet = async (context: { request: Request; env: Env }) => {
  if (!(await isAuthenticated(context.request, context.env))) {
    return json({ ok: false, error: 'Unauthorized' }, 401);
  }
  if (!context.env.DB) return json({ ok: false, error: 'DB unavailable' }, 500);

  const reqUrl = new URL(context.request.url);
  const ownHost = reqUrl.hostname.toLowerCase().replace(/^www\./, '');
  const daysParam = reqUrl.searchParams.get('days') || 'all';
  const fresh = reqUrl.searchParams.get('fresh') === '1';
  const daysNum = daysParam === '7' ? 7 : daysParam === '14' ? 14 : daysParam === '30' ? 30 : 0;
  const cacheKey = daysNum ? String(daysNum) : 'all';

  if (!fresh) {
    const cached = getCachedOverview(cacheKey, 45_000);
    if (cached) return json(cached);
  }

  if (!overviewColsMigrated) {
    try { await context.env.DB.prepare("ALTER TABLE events ADD COLUMN sid TEXT DEFAULT ''").run(); } catch {}
    try { await context.env.DB.prepare("ALTER TABLE orders ADD COLUMN referrer TEXT DEFAULT ''").run(); } catch {}
    overviewColsMigrated = true;
  }

  const ctaPrefix = (SITE.primaryCtaHref || '/editor/').replace(/\/+$/, '') || '/editor';
  const isToolPath = (p: string) => p.startsWith(ctaPrefix) || p.startsWith('/editor');
  const cutoffPeriod = daysNum > 0 ? sqlCutoff(daysNum) : '';
  const cutoff2d = sqlCutoff(2);
  const cutoff30d = sqlCutoff(30);

  // Single-pass D1 read (1 scan of events instead of 12 separate full-table scans -> ~92% lower D1 rows_read)
  const [eventsRes, ordersRes, settings] = await Promise.all([
    context.env.DB.prepare(
      `SELECT id, type, path, meta, referrer, country, sid, created_at
       FROM events
       WHERE created_at >= datetime('now', '-365 days')
       ORDER BY id DESC
       LIMIT 25000`
    ).all(),
    context.env.DB.prepare(`SELECT * FROM orders ORDER BY id DESC LIMIT 500`).all(),
    getSettingsMap(context.env.DB),
  ]);

  const rows = (eventsRes.results || []) as any[];
  const allOrders = (ordersRes.results || []) as any[];

  let pageviews = 0, editorVisits = 0, previews = 0, modalShown = 0, checkouts = 0, printDownloads = 0, affiliateClicks = 0, leadQuoteClicks = 0, uxFrictionCount = 0;
  const uniqPv = new Set<string>();
  const uniqEd = new Set<string>();
  const uniqPrev = new Set<string>();
  const uniqCk = new Set<string>();
  const uniqAff = new Set<string>();
  const lpMap = new Map<string, { path: string; pv: number; previews: number; checkouts: number; clicks: number }>();

  const dailyMap = new Map<string, { day: string; pv: number; editorVisits: number; previews: number; checkouts: number; clicks: number }>();
  const hourlyMap = new Map<string, { hour: string; pv: number; editorVisits: number; previews: number; checkouts: number; clicks: number }>();
  const pageMap = new Map<string, number>();
  const tplMap = new Map<string, number>();
  const countryMap = new Map<string, number>();
  const refCntMap = new Map<string, number>();
  const emptySearchMap = new Map<string, number>();
  const notFoundMap = new Map<string, number>();
  const uxFrictionMap = new Map<string, number>();
  const feedbackItems: Array<{ path: string; detail: string; created_at: string }> = [];
  const recentEvents: any[] = [];

  const chMap: Record<string, { channel: string; pv: number; mid: number; previews: number; checkouts: number; clicks: number; orders: number; revenueUsd: number }> = {
    seo: { channel: 'seo', pv: 0, mid: 0, previews: 0, checkouts: 0, clicks: 0, orders: 0, revenueUsd: 0 },
    backlink: { channel: 'backlink', pv: 0, mid: 0, previews: 0, checkouts: 0, clicks: 0, orders: 0, revenueUsd: 0 },
    blog: { channel: 'blog', pv: 0, mid: 0, previews: 0, checkouts: 0, clicks: 0, orders: 0, revenueUsd: 0 },
    social: { channel: 'social', pv: 0, mid: 0, previews: 0, checkouts: 0, clicks: 0, orders: 0, revenueUsd: 0 },
    video: { channel: 'video', pv: 0, mid: 0, previews: 0, checkouts: 0, clicks: 0, orders: 0, revenueUsd: 0 },
    direct: { channel: 'direct', pv: 0, mid: 0, previews: 0, checkouts: 0, clicks: 0, orders: 0, revenueUsd: 0 },
  };
  const refMap: Record<string, { ref: string; channel: string; pv: number; mid: number; previews: number; checkouts: number; clicks: number; orders: number; revenueUsd: number }> = {};

  for (const ev of rows) {
    const type = String(ev.type || '');
    const p = String(ev.path || '');
    const meta = String(ev.meta || '');
    const rawRefOrig = String(ev.referrer || '').trim();
    const rawR = isSelfOrInternalRef(rawRefOrig, ownHost) ? '' : rawRefOrig;
    const country = String(ev.country || '');
    const sid = String(ev.sid || '');
    const createdAt = String(ev.created_at || '');
    const isEd = isToolPath(p);

    // 365-day daily & 48h hourly always computed regardless of ?days filter
    const day = createdAt.slice(0, 10);
    if (day) {
      let d = dailyMap.get(day);
      if (!d) { d = { day, pv: 0, editorVisits: 0, previews: 0, checkouts: 0, clicks: 0 }; dailyMap.set(day, d); }
      if (type === 'pageview') { d.pv++; if (isEd) d.editorVisits++; }
      else if (type === 'tool_interact') d.editorVisits++;
      else if (type === 'preview_download') d.previews++;
      else if (type === 'checkout_click') d.checkouts++;
      else if (type === 'affiliate_click' || type === 'outbound_click' || type === 'lead_quote_click') d.clicks++;
    }
    if (createdAt >= cutoff2d) {
      const hour = createdAt.slice(0, 13);
      if (hour) {
        let h = hourlyMap.get(hour);
        if (!h) { h = { hour, pv: 0, editorVisits: 0, previews: 0, checkouts: 0, clicks: 0 }; hourlyMap.set(hour, h); }
        if (type === 'pageview') { h.pv++; if (isEd) h.editorVisits++; }
        else if (type === 'tool_interact') h.editorVisits++;
        else if (type === 'preview_download') h.previews++;
        else if (type === 'checkout_click') h.checkouts++;
        else if (type === 'affiliate_click' || type === 'outbound_click' || type === 'lead_quote_click') h.clicks++;
      }
    }

    // 30-day product signal monitor
    if (createdAt >= cutoff30d) {
      if (type === 'search_empty' && meta) emptySearchMap.set(meta, (emptySearchMap.get(meta) || 0) + 1);
      else if (type === 'not_found' && p && p !== '/404' && p !== '/404/') notFoundMap.set(p, (notFoundMap.get(p) || 0) + 1);
      else if (type === 'feedback' && meta && feedbackItems.length < 20) feedbackItems.push({ path: p, detail: meta, created_at: createdAt });
    }

    // Period-filtered metrics
    if (cutoffPeriod && createdAt < cutoffPeriod) continue;

    if (type === 'pageview') {
      pageviews++;
      if (sid) uniqPv.add(sid);
      if (isEd) { editorVisits++; if (sid) uniqEd.add(sid); }
      if (p) pageMap.set(p, (pageMap.get(p) || 0) + 1);
      if (country) countryMap.set(country, (countryMap.get(country) || 0) + 1);
      if (rawR && !rawR.startsWith('direct|')) refCntMap.set(rawR, (refCntMap.get(rawR) || 0) + 1);
    } else if (type === 'tool_interact') {
      editorVisits++;
      if (sid) uniqEd.add(sid);
    } else if (type === 'preview_download') {
      previews++;
      if (sid) uniqPrev.add(sid);
      if (meta) tplMap.set(meta, (tplMap.get(meta) || 0) + 1);
    } else if (type === 'upgrade_modal_shown') {
      modalShown++;
    } else if (type === 'checkout_click') {
      checkouts++;
      if (sid) uniqCk.add(sid);
      if (meta) tplMap.set(meta, (tplMap.get(meta) || 0) + 1);
    } else if (type === 'print_download') {
      printDownloads++;
      if (meta) tplMap.set(meta, (tplMap.get(meta) || 0) + 1);
    } else if (type === 'affiliate_click' || type === 'outbound_click') {
      affiliateClicks++;
      if (sid) uniqAff.add(sid);
    } else if (type === 'lead_quote_click') {
      leadQuoteClicks++;
      if (sid) uniqAff.add(sid);
    } else if (type === 'ux_friction') {
      uxFrictionCount++;
      const sig = meta || 'unknown';
      uxFrictionMap.set(sig, (uxFrictionMap.get(sig) || 0) + 1);
    }

    const lp = extractLandingPath(rawR) || (type === 'pageview' ? p : '');
    if (lp && (type === 'pageview' || type === 'preview_download' || type === 'checkout_click' || type === 'affiliate_click' || type === 'outbound_click' || type === 'lead_quote_click')) {
      let lpe = lpMap.get(lp);
      if (!lpe) { lpe = { path: lp, pv: 0, previews: 0, checkouts: 0, clicks: 0 }; lpMap.set(lp, lpe); }
      if (type === 'pageview') lpe.pv++;
      else if (type === 'preview_download') lpe.previews++;
      else if (type === 'checkout_click') lpe.checkouts++;
      else lpe.clicks++;
    }

    if (recentEvents.length < 60 && (
      type === 'checkout_click' || type === 'upgrade_modal_shown' || type === 'preview_download' || type === 'print_download' || type === 'unlock_success' ||
      type === 'affiliate_click' || type === 'outbound_click' || type === 'lead_quote_click' ||
      (type === 'pageview' && isEd)
    )) {
      recentEvents.push({ id: ev.id, type, path: p, meta, referrer: rawR, country, created_at: createdAt });
    }

    const ch = classifyChannel(rawR);
    if (type === 'pageview') { chMap[ch].pv++; if (isEd) chMap[ch].mid++; }
    else if (type === 'tool_interact') chMap[ch].mid++;
    else if (type === 'preview_download') chMap[ch].previews++;
    else if (type === 'checkout_click') chMap[ch].checkouts++;
    else if (type === 'affiliate_click' || type === 'outbound_click' || type === 'lead_quote_click') chMap[ch].clicks++;

    if (rawR && !rawR.startsWith('direct|')) {
      const refKey = rawR.split('|')[0].slice(0, 64);
      if (refKey && refKey !== 'direct') {
        if (!refMap[refKey]) refMap[refKey] = { ref: refKey, channel: ch, pv: 0, mid: 0, previews: 0, checkouts: 0, clicks: 0, orders: 0, revenueUsd: 0 };
        if (type === 'pageview') { refMap[refKey].pv++; if (isEd) refMap[refKey].mid++; }
        else if (type === 'tool_interact') refMap[refKey].mid++;
        else if (type === 'preview_download') refMap[refKey].previews++;
        else if (type === 'checkout_click') refMap[refKey].checkouts++;
        else if (type === 'affiliate_click' || type === 'outbound_click' || type === 'lead_quote_click') refMap[refKey].clicks++;
      }
    }
  }

  const paidOrders = allOrders.filter((o) => o.status === 'paid');
  const periodPaidOrders = cutoffPeriod ? paidOrders.filter((o) => String(o.created_at || '') >= cutoffPeriod) : paidOrders;

  for (const o of periodPaidOrders) {
    const rawRefOrig = String(o.referrer || '').trim();
    const rawR = isSelfOrInternalRef(rawRefOrig, ownHost) ? '' : rawRefOrig;
    const amt = Number(o.amount_usd || 0);
    const ch = classifyChannel(rawR);
    chMap[ch].orders += 1;
    chMap[ch].revenueUsd = Math.round((chMap[ch].revenueUsd + amt) * 100) / 100;
    if (rawR) {
      const refKey = rawR.split('|')[0].slice(0, 64);
      if (refKey) {
        if (!refMap[refKey]) refMap[refKey] = { ref: refKey, channel: ch, pv: 0, mid: 0, previews: 0, checkouts: 0, clicks: 0, orders: 0, revenueUsd: 0 };
        refMap[refKey].orders += 1;
        refMap[refKey].revenueUsd = Math.round((refMap[refKey].revenueUsd + amt) * 100) / 100;
      }
    }
  }

  const channelBreakdown = Object.values(chMap);
  const sortRefs = (a: any, b: any) => (b.orders - a.orders) || (b.checkouts - a.checkouts) || (b.clicks - a.clicks) || (b.previews - a.previews) || (b.pv - a.pv);
  const allRefs = Object.values(refMap);
  const trackedRefs = allRefs.filter((r) => r.ref.includes('#')).sort(sortRefs).slice(0, 200);
  const otherRefs = allRefs.filter((r) => !r.ref.includes('#')).sort(sortRefs).slice(0, 20);
  const refBreakdown = [...trackedRefs, ...otherRefs];

  const revenueUsd = paidOrders.reduce((acc, o) => acc + Number(o.amount_usd || 0), 0);
  const periodRevenueUsd = periodPaidOrders.reduce((acc, o) => acc + Number(o.amount_usd || 0), 0);

  const payload = {
    ok: true,
    days: cacheKey,
    totals: {
      pageviews,
      editorVisits,
      previews,
      modalShown,
      printDownloads,
      checkoutClicks: checkouts,
      affiliateClicks,
      leadQuoteClicks,
      totalAffClicks: affiliateClicks + leadQuoteClicks,
      paidOrders: daysNum ? periodPaidOrders.length : paidOrders.length,
      revenueUsd: Math.round((daysNum ? periodRevenueUsd : revenueUsd) * 100) / 100,
    },
    funnel: {
      pageviews,
      editorVisits,
      previews,
      modalShown,
      checkoutClicks: checkouts,
      affiliateClicks,
      leadQuoteClicks,
      printDownloads,
      paidOrders: daysNum ? periodPaidOrders.length : paidOrders.length,
      uniqueSessions: {
        pageviews: uniqPv.size,
        editorVisits: uniqEd.size,
        previews: uniqPrev.size,
        checkouts: uniqCk.size,
        clicks: uniqAff.size,
        conversions: new Set([...uniqCk, ...uniqAff]).size,
      },
    },
    truncated: rows.length >= 25000,
    landingPages: Array.from(lpMap.values())
      .sort((a, b) => (b.checkouts - a.checkouts) || (b.clicks - a.clicks) || (b.previews - a.previews) || (b.pv - a.pv))
      .slice(0, 12),
    recentEvents,
    channelBreakdown,
    refBreakdown,
    daily: Array.from(dailyMap.values()).sort((a, b) => a.day.localeCompare(b.day)),
    hourly: Array.from(hourlyMap.values()).sort((a, b) => a.hour.localeCompare(b.hour)),
    topPages: Array.from(pageMap.entries()).map(([path, pv]) => ({ path, pv })).sort((a, b) => b.pv - a.pv).slice(0, 12),
    emptySearches: Array.from(emptySearchMap.entries()).map(([query, cnt]) => ({ query, cnt })).sort((a, b) => b.cnt - a.cnt).slice(0, 15),
    notFoundPages: Array.from(notFoundMap.entries()).filter(([, cnt]) => cnt >= 2).map(([path, cnt]) => ({ path, cnt })).sort((a, b) => b.cnt - a.cnt).slice(0, 12),
    feedbackItems,
    uxFriction: {
      total: uxFrictionCount,
      signals: Array.from(uxFrictionMap.entries())
        .map(([signal, cnt]) => ({ signal, cnt }))
        .sort((a, b) => b.cnt - a.cnt)
        .slice(0, 5),
    },
    topTemplates: Array.from(tplMap.entries()).map(([template, cnt]) => ({ template, cnt })).sort((a, b) => b.cnt - a.cnt).slice(0, 10),
    topCountries: Array.from(countryMap.entries()).map(([country, cnt]) => ({ country, cnt })).sort((a, b) => b.cnt - a.cnt).slice(0, 10),
    topReferrers: Array.from(refCntMap.entries()).map(([referrer, cnt]) => ({ referrer, cnt })).sort((a, b) => b.cnt - a.cnt).slice(0, 10),
    orders: allOrders.slice(0, 100),
    settings,
    resendSecretBound: Boolean(context.env.RESEND_API_KEY),
  };

  setCachedOverview(cacheKey, payload);
  return json(payload);
};
