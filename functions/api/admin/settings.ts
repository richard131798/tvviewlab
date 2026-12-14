import { isAuthenticated, json, type Env } from '../_auth';
import { invalidateOverviewCache, invalidateMiddlewareSettingsCache } from '../_auth';

export const onRequestPost = async (context: { request: Request; env: Env }) => {
  if (!(await isAuthenticated(context.request, context.env))) {
    return json({ ok: false, error: 'Unauthorized' }, 401);
  }
  if (!context.env.DB) return json({ ok: false, error: 'DB unavailable' }, 500);

  const body = (await context.request.json().catch(() => ({}))) as Record<string, string>;
  const allowed = [
    'checkout_url',
    'backup_checkout_url',
    'price_usd',
    'pancake_store_id',
    'payment_providers_json',
    'gsc_verification',
    'bing_verification',
    'ga4_url',
    'indexnow_last_push',
    'head_custom_html',
    'cross_promo_json',
    'backlinks_json',
    'resend_from',
    'resend_domain_id',
    'resend_api_key_override',
    'social_promo_json',
    'smart_ads_enabled',
    'native_ad_html',
    'adsterra_ad_html',
    'ads_enabled',
    'ads_lazy_load',
    'ads_exclude_paths',
    'ads_head_html',
    'ads_txt',
    'dist_channels_json',
    'ai_style_json',
    'ad_slot_top',
    'ad_slot_in_article',
    'ad_slot_bottom',
    'ad_slot_sidebar',
    'affiliates_json',
  ];

  for (const key of allowed) {
    if (key in body) {
      await context.env.DB.prepare(
        `INSERT INTO settings (key, value, updated_at) VALUES (?, ?, CURRENT_TIMESTAMP)
         ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = CURRENT_TIMESTAMP`
      )
        .bind(key, String(body[key] ?? ''))
        .run();
    }
  }

  invalidateOverviewCache();
  invalidateMiddlewareSettingsCache();
  return json({ ok: true });
};
