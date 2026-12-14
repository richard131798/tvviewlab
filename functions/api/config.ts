import { getSettingsMap, json, type Env } from './_auth';
import { getCachedPublicConfig, setCachedPublicConfig } from './_auth';
import { SITE } from '../../src/config/site';

export const onRequestGet = async (context: { request: Request; env: Env }) => {
  const cached = getCachedPublicConfig(60_000);
  if (cached) return json(cached, 200, { 'Cache-Control': 'public, max-age=60' });
  const map = await getSettingsMap(context.env.DB);
  let crossPromo: unknown[] = [];
  if (map.cross_promo_json) {
    try {
      const parsed = JSON.parse(map.cross_promo_json);
      if (Array.isArray(parsed)) crossPromo = parsed;
    } catch {}
  }
  let affiliates: Array<{
    slug: string;
    name: string;
    desc: string;
    badge?: string;
    bestFor?: string;
    priceHint?: string;
    ctaLabel?: string;
  }> = [];
  let hasD1Affiliates = false;
  if (map.affiliates_json) {
    try {
      const parsed = JSON.parse(map.affiliates_json);
      if (Array.isArray(parsed) && parsed.length > 0) {
        hasD1Affiliates = true;
        affiliates = parsed
          .filter((a: any) => a && a.enabled && a.slug && /^https?:\/\//i.test(String(a.url || '')))
          .map((a: any) => ({
            slug: String(a.slug),
            name: String(a.name || a.slug),
            desc: String(a.desc || a.note || ''),
            badge: a.badge ? String(a.badge) : undefined,
            bestFor: a.bestFor ? String(a.bestFor) : undefined,
            priceHint: a.priceHint ? String(a.priceHint) : undefined,
            ctaLabel: a.ctaLabel ? String(a.ctaLabel) : undefined,
          }));
      }
    } catch {}
  }
  if (!hasD1Affiliates && Array.isArray((SITE as any).defaultAffiliates)) {
    affiliates = (SITE as any).defaultAffiliates
      .filter((a: any) => a && a.enabled && a.slug && /^https?:\/\//i.test(String(a.url || '')))
      .map((a: any) => ({
        slug: String(a.slug),
        name: String(a.name || a.slug),
        desc: String(a.desc || a.note || ''),
        badge: a.badge ? String(a.badge) : undefined,
        bestFor: a.bestFor ? String(a.bestFor) : undefined,
        priceHint: a.priceHint ? String(a.priceHint) : undefined,
        ctaLabel: a.ctaLabel ? String(a.ctaLabel) : undefined,
      }));
  }
  const payload = {
    ok: true,
    checkoutUrl: map.checkout_url || '',
    backupCheckoutUrl: map.backup_checkout_url || '',
    priceUsd: Number(map.price_usd || String(SITE.priceUsd)) || SITE.priceUsd,
    crossPromo,
    affiliates,
  };
  setCachedPublicConfig(payload);
  return json(payload, 200, { 'Cache-Control': 'public, max-age=60' });
};
