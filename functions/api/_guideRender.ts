import type { Env } from './_auth';
import { SITE } from '../../src/config/site';

export interface DynamicGuideRow {
  slug: string;
  title: string;
  seo_title: string;
  description: string;
  category: string;
  read_time: string;
  intro: string;
  sections_json: string;
  comparison_table_json: string;
  step_checklist_json: string;
  copyable_box_json: string;
  faqs_json: string;
  cta_label: string;
  cta_href: string;
  cover_image?: string;
  cover_alt?: string;
  status: string;
  created_at: string;
  updated_at: string;
}

const BLOG_BASE = ((SITE as any).blogBasePath || '/guides').replace(/\/+$/, '');
const BLOG_LABEL = (SITE as any).blogLabel || (BLOG_BASE === '/blog' ? 'Blog' : 'Guides');

const THEME = {
  name: SITE.name,
  domain: SITE.domain,
  url: SITE.url,
  basePath: BLOG_BASE,
  blogLabel: BLOG_LABEL,
  bg: SITE.guideTheme.bg,
  cardBg: SITE.guideTheme.cardBg,
  border: SITE.guideTheme.border,
  ink: SITE.guideTheme.ink,
  muted: SITE.guideTheme.muted,
  accent: SITE.guideTheme.accent,
  accentSoft: SITE.guideTheme.accentSoft,
  serif: SITE.guideTheme.serif,
  defaultCtaLabel: SITE.primaryCtaLabel,
  defaultCtaHref: SITE.primaryCtaHref,
  defaultCtaPitch: SITE.guideTheme.ctaPitch,
  navLinks: SITE.guideTheme.navLinks,
  staticGuidesFallback: [] as { slug: string; title: string; description: string }[],
};

let guidesSchemaReady = false;

export async function ensureGuidesTable(db: Env['DB']) {
  if (!db || guidesSchemaReady) return;
  await db.prepare(`
    CREATE TABLE IF NOT EXISTS published_guides (
      slug TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      seo_title TEXT DEFAULT '',
      description TEXT DEFAULT '',
      category TEXT DEFAULT 'Guide',
      read_time TEXT DEFAULT '5 min read',
      intro TEXT DEFAULT '',
      sections_json TEXT DEFAULT '[]',
      comparison_table_json TEXT DEFAULT '',
      step_checklist_json TEXT DEFAULT '[]',
      copyable_box_json TEXT DEFAULT '',
      faqs_json TEXT DEFAULT '[]',
      cta_label TEXT DEFAULT '',
      cta_href TEXT DEFAULT '/editor/',
      cover_image TEXT DEFAULT '',
      cover_alt TEXT DEFAULT '',
      status TEXT DEFAULT 'draft',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `).run();
  try { await db.prepare("ALTER TABLE published_guides ADD COLUMN cover_image TEXT DEFAULT ''").run(); } catch {}
  try { await db.prepare("ALTER TABLE published_guides ADD COLUMN cover_alt TEXT DEFAULT ''").run(); } catch {}
  guidesSchemaReady = true;
}

function safeImgUrl(u: unknown): string {
  const s = String(u || '').trim();
  if (!s) return '';
  if (s.startsWith('/') && !s.startsWith('//')) return s;
  if (/^https:\/\//i.test(s)) return s;
  return '';
}

function safeLinkUrl(u: unknown): string {
  const s = String(u || '').trim();
  if (!s) return '';
  if (s.startsWith('/') && !s.startsWith('//')) return s;
  if (/^https?:\/\//i.test(s)) return s;
  return '';
}

function absImgUrl(u: string): string {
  if (!u) return `${THEME.url}/og-cover.png`;
  return u.startsWith('/') ? `${THEME.url}${u}` : u;
}

/**
 * Safely render inline Markdown links [Anchor Text](url), **bold**, and `code`
 * while strictly escaping all raw HTML to prevent XSS.
 */
function renderRichText(text: string): string {
  const raw = String(text || '');
  if (!raw) return '';
  const tokens = raw.split(/(\[[^\]]+\]\([^)\s]+\)|\*\*[^*\n]+\*\*|`[^`\n]+`)/g);
  return tokens
    .map((tok) => {
      const lm = tok.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/);
      if (lm) {
        const href = safeLinkUrl(lm[2]);
        if (!href) return esc(lm[1]);
        const isInternal = href.startsWith('/') || href.toLowerCase().startsWith(THEME.url.toLowerCase());
        return isInternal
          ? `<a class="inl" href="${esc(href)}">${esc(lm[1])}</a>`
          : `<a class="inl" href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(lm[1])}</a>`;
      }
      const bm = tok.match(/^\*\*([^*\n]+)\*\*$/);
      if (bm) return `<strong>${esc(bm[1])}</strong>`;
      const cm = tok.match(/^`([^`\n]+)`$/);
      if (cm) return `<code class="ic">${esc(cm[1])}</code>`;
      return esc(tok);
    })
    .join('');
}

function renderInlineBlock(text: string): string {
  const raw = String(text || '').trim();
  if (!raw) return '';
  // Support standalone or embedded Markdown image syntax: ![alt](url)
  const parts = raw.split(/(!\[[^\]]*\]\([^)]+\))/g);
  return parts
    .map((part) => {
      const m = part.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
      if (m) {
        const url = safeImgUrl(m[2]);
        if (!url) return '';
        const alt = m[1].trim() || 'Article illustration';
        return `<figure class="inline-fig"><img src="${esc(url)}" alt="${esc(alt)}" loading="lazy" decoding="async" />${m[1].trim() ? `<figcaption>${esc(m[1].trim())}</figcaption>` : ''}</figure>`;
      }
      const t = part.trim();
      return t ? `<p class="p">${renderRichText(t)}</p>` : '';
    })
    .join('');
}

function esc(v: unknown): string {
  return String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] || c));
}

function safeJson<T>(raw: string | undefined | null, fallback: T): T {
  if (!raw) return fallback;
  try { return JSON.parse(raw) as T; } catch { return fallback; }
}

export async function getDynamicGuide(db: Env['DB'], slug: string, includeDraft = false): Promise<DynamicGuideRow | null> {
  if (!db || !/^[a-z0-9][a-z0-9-]{2,80}$/.test(slug)) return null;
  try {
    const sql = includeDraft
      ? 'SELECT * FROM published_guides WHERE slug = ? LIMIT 1'
      : "SELECT * FROM published_guides WHERE slug = ? AND status = 'published' LIMIT 1";
    return (await db.prepare(sql).bind(slug).first<DynamicGuideRow>()) || null;
  } catch {
    return null;
  }
}

export async function listPublishedGuides(db: Env['DB']): Promise<Pick<DynamicGuideRow, 'slug' | 'title' | 'description' | 'category' | 'read_time' | 'cover_image' | 'cover_alt' | 'updated_at'>[]> {
  if (!db) return [];
  try {
    const res = await db
      .prepare("SELECT slug, title, description, category, read_time, cover_image, cover_alt, updated_at FROM published_guides WHERE status = 'published' ORDER BY updated_at DESC LIMIT 100")
      .all<Pick<DynamicGuideRow, 'slug' | 'title' | 'description' | 'category' | 'read_time' | 'cover_image' | 'cover_alt' | 'updated_at'>>();
    return res.results || [];
  } catch {
    return [];
  }
}

export function renderDynamicGuideHtml(row: DynamicGuideRow, related: Pick<DynamicGuideRow, 'slug' | 'title'>[] = []): string {
  const sections = safeJson<{ heading: string; body?: string; paragraphs?: string[]; bullets?: string[]; image?: string | { url?: string; alt?: string; caption?: string } }[]>(row.sections_json, []);
  const table = safeJson<{ caption?: string; headers: string[]; rows: string[][] } | null>(row.comparison_table_json, null);
  const checklist = safeJson<string[]>(row.step_checklist_json, []);
  const copyBox = safeJson<{ label: string; content: string } | null>(row.copyable_box_json, null);
  const faqs = safeJson<{ q: string; a: string }[]>(row.faqs_json, []);
  const canonical = `${THEME.url}${THEME.basePath}/${row.slug}/`;
  const pageTitle = row.seo_title || `${row.title} | ${THEME.name}`;
  const isDraft = row.status !== 'published';
  const ctaHref = row.cta_href && /^\/(?!\/)/.test(row.cta_href) ? row.cta_href : THEME.defaultCtaHref;
  const ctaLabel = row.cta_label || THEME.defaultCtaLabel;
  const coverUrl = safeImgUrl(row.cover_image);
  const coverAlt = String(row.cover_alt || row.title || '').trim();
  const ogImageUrl = absImgUrl(coverUrl);

  const ldGraph: any[] = [
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: THEME.url },
        { '@type': 'ListItem', position: 2, name: THEME.blogLabel, item: `${THEME.url}${THEME.basePath}/` },
        { '@type': 'ListItem', position: 3, name: row.title, item: canonical },
      ],
    },
    {
      '@type': 'Article',
      headline: row.title,
      description: row.description,
      image: ogImageUrl,
      datePublished: (row.created_at || '').slice(0, 10) || undefined,
      dateModified: (row.updated_at || '').slice(0, 10) || undefined,
      mainEntityOfPage: canonical,
      publisher: { '@type': 'Organization', name: THEME.name, url: THEME.url },
    },
  ];
  if (faqs.length > 0) {
    ldGraph.push({
      '@type': 'FAQPage',
      mainEntity: faqs.map((f) => ({
        '@type': 'Question',
        name: f.q,
        acceptedAnswer: { '@type': 'Answer', text: f.a },
      })),
    });
  }

  // Hero Visual: Real cover image when provided, or a clean editorial visual key-takeaway card so no guide is ever plain text only
  const highlights = (checklist.length ? checklist : sections.map((s) => s.heading)).slice(0, 3);
  const heroVisualHtml = coverUrl
    ? `<figure class="hero-fig"><img src="${esc(coverUrl)}" alt="${esc(coverAlt)}" loading="eager" decoding="async" />${row.cover_alt ? `<figcaption>${esc(row.cover_alt)}</figcaption>` : ''}</figure>`
    : `<div class="visual-brief"><div class="vb-top"><span>${esc(row.category || THEME.blogLabel)} · AT A GLANCE</span><span>${esc(THEME.domain)}</span></div><div class="vb-grid">${highlights.map((h, i) => `<div class="vb-item"><div class="vb-num">0${i + 1}</div><div class="vb-txt">${esc(h)}</div></div>`).join('')}</div></div>`;

  let prefilledToolHref = ctaHref;
  try {
    const tu = new URL(ctaHref || '/', SITE.url);
    if (!tu.searchParams.has('from')) tu.searchParams.set('from', 'guide');
    if (row.slug && !tu.searchParams.has('topic')) tu.searchParams.set('topic', row.slug);
    prefilledToolHref = `${tu.pathname}${tu.search}${tu.hash}`;
  } catch {}
  const isPrintableSite = /label|print|craft|canvas|funeral|wedding|seating|template|waiver|lease|bill/.test(
    `${(SITE as any).archetype || ''} ${SITE.slug} ${SITE.tagline}`.toLowerCase()
  );
  const midToolSub = isPrintableSite
    ? 'Browser-local · 300 DPI output · Zero subscription required'
    : (SITE.monetization === 'affiliate'
        ? 'Independent 2026 comparison · 100% free · Zero paywall'
        : 'Browser-local · Verified 2026 data · Zero signup required');
  const midToolCardHtml = `<aside class="mid-tool-card"><div><div class="mid-tool-kicker">INTERACTIVE WORKBENCH · PRE-CONFIGURED</div><div class="mid-tool-title">Apply this guide directly inside ${esc(THEME.name)}</div><div class="mid-tool-sub">${esc(midToolSub)}</div></div><a class="mid-tool-btn" href="${esc(prefilledToolHref)}">${esc(ctaLabel)}</a></aside>`;

  const sectionsHtml = sections.map((sec, idx) => {
    const paras = Array.isArray(sec.paragraphs) && sec.paragraphs.length ? sec.paragraphs : (sec.body ? sec.body.split(/\n{2,}/) : []);
    const pHtml = paras.map((p) => renderInlineBlock(p)).join('');
    let secImgHtml = '';
    if (sec.image) {
      const imgObj = typeof sec.image === 'string' ? { url: sec.image, alt: sec.heading, caption: '' } : sec.image;
      const sUrl = safeImgUrl(imgObj?.url);
      if (sUrl) {
        secImgHtml = `<figure class="inline-fig"><img src="${esc(sUrl)}" alt="${esc(imgObj?.alt || sec.heading)}" loading="lazy" decoding="async" />${imgObj?.caption ? `<figcaption>${esc(imgObj.caption)}</figcaption>` : ''}</figure>`;
      }
    }
    const bHtml = Array.isArray(sec.bullets) && sec.bullets.length
      ? `<ul class="ul">${sec.bullets.map((b) => `<li>${renderRichText(b)}</li>`).join('')}</ul>`
      : '';
    return `<section class="sec"><h2>${esc(sec.heading)}</h2>${secImgHtml}${pHtml}${bHtml}</section>${idx === 0 ? midToolCardHtml : ''}`;
  }).join('');

  const tableHtml = table && Array.isArray(table.headers) && Array.isArray(table.rows) && table.rows.length
    ? `<section class="card" style="overflow-x:auto">${table.caption ? `<h2 style="margin-top:0">${esc(table.caption)}</h2>` : ''}<table class="tbl"><thead><tr>${table.headers.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${table.rows.map((r) => `<tr>${r.map((c) => `<td>${renderRichText(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></section>`
    : '';

  const checklistHtml = checklist.length
    ? `<section class="card soft"><h2 style="margin-top:0">Quick Action Checklist</h2><ul class="chk">${checklist.map((c) => `<li><span>✓</span><span>${renderRichText(c)}</span></li>`).join('')}</ul></section>`
    : '';

  const copyHtml = copyBox && copyBox.content
    ? `<section class="card soft"><div class="copy-hd"><strong>${esc(copyBox.label || 'Ready-to-Use Template')}</strong><button type="button" class="copy-btn" onclick="navigator.clipboard.writeText(this.parentElement.nextElementSibling.textContent);this.textContent='✓ Copied';">Copy Text</button></div><pre class="pre">${esc(copyBox.content)}</pre></section>`
    : '';

  const faqHtml = faqs.length
    ? `<section class="card"><h2 style="margin-top:0">Frequently Asked Questions</h2>${faqs.map((f) => `<div class="faq"><h3>${esc(f.q)}</h3><p class="p">${renderRichText(f.a)}</p></div>`).join('')}</section>`
    : '';

  const relHtml = related.length
    ? `<section class="card"><div class="kicker">More ${esc(THEME.blogLabel)}</div><div class="rel">${related.slice(0, 6).map((r) => `<a href="${esc(THEME.basePath)}/${esc(r.slug)}/">${esc(r.title)} →</a>`).join('')}</div></section>`
    : '';

  const rawGuideDesc = String(row.description || '').replace(/\s+/g, ' ').trim();
  const safeGuideDesc =
    rawGuideDesc.length > 158
      ? rawGuideDesc.slice(0, 157).replace(/\s+\S*$/, '').replace(/[,;:\s-]+$/, '') + '…'
      : rawGuideDesc;

  return `<!doctype html>
<html lang="${esc((SITE as any).lang || 'en')}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
  <title>${esc(pageTitle)}</title>
  <meta name="description" content="${esc(safeGuideDesc)}" />
  ${isDraft ? '<meta name="robots" content="noindex, nofollow" />' : '<meta name="robots" content="index, follow" />'}
  <link rel="canonical" href="${esc(canonical)}" />
  <meta property="og:title" content="${esc(pageTitle)}" />
  <meta property="og:description" content="${esc(safeGuideDesc)}" />
  <meta property="og:url" content="${esc(canonical)}" />
  <meta property="og:type" content="article" />
  <meta property="og:image" content="${esc(ogImageUrl)}" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:image" content="${esc(ogImageUrl)}" />
  <script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': ldGraph }).replace(/</g, '\\u003c')}</script>
  <style>
    *{box-sizing:border-box}
    body{margin:0;background:${THEME.bg};color:${THEME.ink};font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;line-height:1.65;-webkit-font-smoothing:antialiased}
    a{color:inherit}
    .hdr{position:sticky;top:0;z-index:20;background:rgba(255,255,255,.94);backdrop-filter:blur(8px);border-bottom:1px solid ${THEME.border}}
    .hdr-in{max-width:1040px;margin:0 auto;padding:14px 20px;display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap}
    .brand{font-weight:800;font-size:16px;text-decoration:none;letter-spacing:-.01em}
    .nav{display:flex;align-items:center;gap:16px;flex-wrap:wrap;font-size:13px;font-weight:600;color:${THEME.muted}}
    .nav a{text-decoration:none}.nav a:hover{color:${THEME.ink}}
    .nav .btn-sm{background:${THEME.accent};color:#fff;padding:7px 14px;border-radius:9px}
    .wrap{max-width:820px;margin:0 auto;padding:32px 20px 64px}
    .draft-bar{background:#FEF3C7;border:1px solid #F59E0B;color:#92400E;padding:10px 14px;border-radius:10px;font-size:12px;font-weight:700;margin-bottom:20px}
    .crumb{font-size:12px;color:${THEME.muted};margin-bottom:16px}
    .crumb a{text-decoration:none}.crumb a:hover{text-decoration:underline}
    .badge{display:inline-block;background:${THEME.accentSoft};color:${THEME.accent};border:1px solid ${THEME.border};border-radius:999px;padding:3px 11px;font-size:12px;font-weight:700}
    h1{font-family:${THEME.serif};font-size:clamp(28px,4.5vw,38px);line-height:1.2;margin:12px 0;font-weight:700;letter-spacing:-.015em}
    h2{font-family:${THEME.serif};font-size:21px;line-height:1.3;margin:0 0 10px;font-weight:700}
    h3{font-size:15px;margin:0 0 6px;font-weight:700}
    .intro{font-size:16px;color:${THEME.muted};margin:0 0 18px}
    .top-cta{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;background:${THEME.accentSoft};border:1px solid ${THEME.border};border-left:4px solid ${THEME.accent};border-radius:12px;padding:12px 16px;margin:0 0 22px}
    .top-cta-txt{font-size:13.5px;color:${THEME.ink};font-weight:600;max-width:540px}
    .top-cta a{background:${THEME.accent};color:#fff;text-decoration:none;padding:9px 16px;border-radius:10px;font-size:13px;font-weight:700;white-space:nowrap}
    .top-cta a:hover{opacity:.92}
    .mid-tool-card{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:14px;background:${THEME.card};border:1px solid ${THEME.border};border-left:4px solid ${THEME.accent};border-radius:14px;padding:16px 18px;margin:22px 0}
    .mid-tool-kicker{font-size:11px;font-weight:800;letter-spacing:.08em;color:${THEME.accent};text-transform:uppercase;margin-bottom:4px}
    .mid-tool-title{font-size:15.5px;font-weight:800;color:${THEME.ink}}
    .mid-tool-sub{font-size:12.5px;color:${THEME.muted};margin-top:2px}
    .mid-tool-btn{background:${THEME.accent};color:#fff;text-decoration:none;padding:10px 16px;border-radius:10px;font-size:13px;font-weight:700;white-space:nowrap}
    .mid-tool-btn:hover{opacity:.92}
    .hero-fig{margin:0 0 22px;border-radius:16px;overflow:hidden;border:1px solid ${THEME.border};background:#fff}
    .hero-fig img{display:block;width:100%;max-height:420px;object-fit:cover}
    .hero-fig figcaption,.inline-fig figcaption{padding:10px 14px;font-size:12px;color:${THEME.muted};background:${THEME.bg};border-top:1px solid ${THEME.border}}
    .inline-fig{margin:16px 0;border-radius:12px;overflow:hidden;border:1px solid ${THEME.border};background:#fff}
    .inline-fig img{display:block;width:100%;max-height:460px;object-fit:contain;background:${THEME.bg}}
    .visual-brief{margin:0 0 22px;border-radius:16px;border:1px solid ${THEME.border};background:linear-gradient(135deg,${THEME.accentSoft} 0%,#fff 100%);padding:18px 20px}
    .vb-top{display:flex;justify-content:space-between;gap:12px;font-size:11px;font-weight:800;letter-spacing:.07em;text-transform:uppercase;color:${THEME.accent};margin-bottom:12px}
    .vb-grid{display:grid;gap:10px;grid-template-columns:repeat(auto-fit,minmax(200px,1fr))}
    .vb-item{background:#fff;border:1px solid ${THEME.border};border-radius:11px;padding:12px}
    .vb-num{font-size:11px;font-weight:800;color:${THEME.accent};font-family:ui-monospace,monospace}
    .vb-txt{font-size:13px;font-weight:600;color:${THEME.ink};margin-top:4px;line-height:1.4}
    .card{background:${THEME.cardBg};border:1px solid ${THEME.border};border-radius:16px;padding:24px;margin-top:20px}
    .card.soft{background:${THEME.accentSoft}}
    .sec{margin-bottom:24px}.sec:last-child{margin-bottom:0}
    .p{font-size:14.5px;color:${THEME.muted};margin:8px 0 0}
    .inl{color:${THEME.accent};font-weight:600;text-decoration:underline;text-underline-offset:3px}
    .inl:hover{opacity:.8}
    .ic{background:${THEME.bg};border:1px solid ${THEME.border};border-radius:5px;padding:1px 5px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:.9em}
    .ul{margin:10px 0 0;padding-left:20px;font-size:14.5px;color:${THEME.muted}}.ul li{margin:6px 0}
    .tbl{width:100%;border-collapse:collapse;font-size:13px;margin-top:8px}
    .tbl th,.tbl td{text-align:left;padding:9px 12px;border-bottom:1px solid ${THEME.border}}
    .tbl th{font-weight:700;background:${THEME.bg}}
    .chk{list-style:none;padding:0;margin:10px 0 0}.chk li{display:flex;gap:8px;margin:8px 0;font-size:14px}
    .chk li span:first-child{color:${THEME.accent};font-weight:800}
    .copy-hd{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:10px;font-size:12px;text-transform:uppercase;letter-spacing:.05em}
    .copy-btn{background:${THEME.ink};color:#fff;border:0;border-radius:7px;padding:5px 10px;font-size:11px;font-weight:700;cursor:pointer}
    .pre{white-space:pre-wrap;background:#fff;border:1px solid ${THEME.border};border-radius:10px;padding:12px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12.5px;margin:0}
    .cta{background:${THEME.ink};color:#fff;border-radius:16px;padding:26px;margin-top:22px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:16px}
    .cta p{margin:6px 0 0;font-size:13.5px;opacity:.85;max-width:480px}
    .cta a{background:${THEME.accent};color:#fff;text-decoration:none;padding:12px 20px;border-radius:12px;font-size:14px;font-weight:700;white-space:nowrap}
    .faq{padding:12px 0;border-bottom:1px solid ${THEME.border}}.faq:last-child{border-bottom:0;padding-bottom:0}
    .kicker{font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:.08em;color:${THEME.muted};margin-bottom:10px}
    .rel{display:flex;flex-wrap:wrap;gap:8px}
    .rel a{font-size:12.5px;font-weight:600;text-decoration:none;border:1px solid ${THEME.border};background:${THEME.bg};padding:7px 12px;border-radius:9px}
    .ftr{border-top:1px solid ${THEME.border};background:#fff;padding:24px 20px;font-size:12px;color:${THEME.muted};text-align:center}
    .ftr a{margin:0 8px;text-decoration:none}.ftr a:hover{text-decoration:underline}
  </style>
</head>
<body>
  <header class="hdr">
    <div class="hdr-in">
      <a class="brand" href="/">${esc(THEME.name)}</a>
      <nav class="nav">
        ${THEME.navLinks.map(([lbl, href]) => `<a href="${esc(href)}">${esc(lbl)}</a>`).join('')}
        <a class="btn-sm" href="${esc(THEME.defaultCtaHref)}">${esc(THEME.defaultCtaLabel)}</a>
      </nav>
    </div>
  </header>
  <main class="wrap">
    ${isDraft ? '<div class="draft-bar">⚠️ DRAFT PREVIEW (Admin Only · noindex) — Publish via POST /api/admin/guides with status="published" to make live.</div>' : ''}
    <nav class="crumb"><a href="/">Home</a> / <a href="${esc(THEME.basePath)}/">${esc(THEME.blogLabel)}</a> / <span>${esc(row.category || 'Guide')}</span></nav>
    <span class="badge">${esc(row.category || 'Guide')} · ${esc(row.read_time || '5 min read')}</span>
    <h1>${esc(row.title)}</h1>
    <p class="intro">${renderRichText(row.intro || row.description)}</p>
    <div class="top-cta">
      <div class="top-cta-txt">${esc(THEME.defaultCtaPitch)}</div>
      <a href="${esc(ctaHref)}">${esc(ctaLabel)}</a>
    </div>
    ${heroVisualHtml}
    <div class="card">${sectionsHtml}</div>
    ${tableHtml}
    ${checklistHtml}
    ${copyHtml}
    <div class="cta">
      <div>
        <h2 style="color:#fff;margin:0">Put This Guide Into Action</h2>
        <p>${esc(THEME.defaultCtaPitch)}</p>
      </div>
      <a href="${esc(ctaHref)}">${esc(ctaLabel)}</a>
    </div>
    ${faqHtml}
    ${relHtml}
  </main>
  <footer class="ftr">
    <span>© ${new Date().getFullYear()} ${esc(THEME.name)}</span>
    <a href="/about/">About</a><a href="/privacy/">Privacy</a><a href="/terms/">Terms</a><a href="/refund/">Refund</a>
  </footer>
  <script>
    (function () {
      try {
        var REF_MAP = {
          a: 'blog:writeas', b: 'backlink:dir', c: 'blog:github_gist', d: 'blog:devto', e: 'social:pixelfed', f: 'social:facebook', g: 'social:gumroad', h: 'blog:hashnode', i: 'video:instagram', j: 'social:lemmy', k: 'video:tiktok', l: 'social:linkedin', m: 'blog:medium', n: 'blog:buttondown', o: 'social:discord', p: 'social:pinterest', q: 'social:misskey', r: 'blog:telegraph', s: 'social:mastodon', t: 'social:tumblr', u: 'social:bluesky', v: 'video:pinterest', w: 'blog:wordpress', x: 'social:x', y: 'video:youtube', z: 'blog:ghost', tg: 'social:telegram', ss: 'blog:substack',
          'chatgpt.com': 'seo:chatgpt', chatgpt: 'seo:chatgpt', 'perplexity.ai': 'seo:perplexity', perplexity: 'seo:perplexity',
          'claude.ai': 'seo:claude', claude: 'seo:claude', 'gemini.google.com': 'seo:gemini', gemini: 'seo:gemini',
          'copilot.microsoft.com': 'seo:copilot', copilot: 'seo:copilot',
          devto: 'blog:devto', hn: 'blog:hashnode', hashnode: 'blog:hashnode', wp: 'blog:wordpress', wordpress: 'blog:wordpress', md: 'blog:medium', medium: 'blog:medium', substack: 'blog:substack', telegraph: 'blog:telegraph', gist: 'blog:github_gist', writeas: 'blog:writeas', ghost: 'blog:ghost', buttondown: 'blog:buttondown', blog: 'blog:other',
          pin: 'social:pinterest', fb: 'social:facebook', facebook: 'social:facebook', pinterest: 'social:pinterest', tb: 'social:tumblr', tumblr: 'social:tumblr', mstd: 'social:mastodon', mastodon: 'social:mastodon', bsky: 'social:bluesky', bluesky: 'social:bluesky', telegram: 'social:telegram', gm: 'social:gumroad', gumroad: 'social:gumroad', li: 'social:linkedin', linkedin: 'social:linkedin', discord: 'social:discord', lemmy: 'social:lemmy', pixelfed: 'social:pixelfed', misskey: 'social:misskey', xcom: 'social:x', twitter: 'social:x', social: 'social:other',
          yt: 'video:youtube', youtube: 'video:youtube', tt: 'video:tiktok', tiktok: 'video:tiktok', ig: 'video:instagram', instagram: 'video:instagram', pinv: 'video:pinterest', video: 'video:other',
          backlink: 'backlink:dir'
        };
        var u = new URL(location.href);
        var rawRefParam = (u.searchParams.get('r') || u.searchParams.get('ref') || u.searchParams.get('utm_source') || '').toLowerCase().trim();
        var extRef = '';
        if (document.referrer) {
          try {
            var ru = new URL(document.referrer);
            var rHost = ru.hostname.toLowerCase().replace(/^www\./, '');
            var ownH = location.hostname.toLowerCase().replace(/^www\./, '');
            if (rHost && rHost !== ownH && rHost !== 'localhost' && rHost !== '127.0.0.1') {
              extRef = document.referrer.slice(0, 140);
            }
          } catch (e) {}
        }
        var attr = '';
        if (rawRefParam) {
          var m = rawRefParam.match(/^([a-z]{1,2})(\d+)$/) || rawRefParam.match(/^([a-z0-9_.-]+?)(?:-([a-z0-9]+))?$/);
          var baseKey = REF_MAP[rawRefParam] ? rawRefParam : (m ? m[1] : rawRefParam);
          var postTag = !REF_MAP[rawRefParam] && m && m[2] ? ('#' + m[2]) : '';
          var mapped = REF_MAP[baseKey] || ('social:' + baseKey.slice(0, 20));
          attr = mapped + postTag + (extRef ? ('|' + extRef) : '');
          try { localStorage.setItem('_ref', attr.slice(0, 195)); localStorage.setItem('_ref_exp', String(Date.now() + 14 * 86400000)); } catch (e) {}
          try { sessionStorage.setItem('_ref', attr.slice(0, 195)); } catch (e) {}
          u.searchParams.delete('r'); u.searchParams.delete('ref'); u.searchParams.delete('utm_source'); u.searchParams.delete('utm_medium'); u.searchParams.delete('utm_campaign');
          history.replaceState(null, '', u.pathname + (u.search ? u.search : '') + (u.hash || ''));
        } else {
          try { var exp = Number(localStorage.getItem('_ref_exp') || 0); if (exp && Date.now() < exp) attr = localStorage.getItem('_ref') || ''; } catch (e) {}
          if (!attr) { try { attr = sessionStorage.getItem('_ref') || ''; } catch (e) {} }
          if (!attr && extRef) {
            try {
              var rh = new URL(extRef).hostname.toLowerCase().replace(/^www\./, '');
              if (/(google\.|bing\.com|duckduckgo\.com|yahoo\.com|yandex\.|baidu\.com|chatgpt\.com|perplexity\.ai|claude\.ai|gemini\.google\.com|copilot\.microsoft\.com|search\.brave\.com|ecosia\.org|kagi\.com)/.test(rh)) attr = 'seo:' + rh + '|落地:' + location.pathname;
              else if (/(dev\.to|hashnode\.com|medium\.com|wordpress\.com|substack\.com|telegra\.ph|gist\.github\.com|write\.as)/.test(rh)) attr = 'blog:' + rh + '|' + extRef;
              else if (/(youtube\.com|youtu\.be|tiktok\.com|instagram\.com)/.test(rh)) attr = 'video:' + rh + '|' + extRef;
              else if (/(pinterest\.|tumblr\.com|mastodon|bsky\.app|gumroad\.com|quora\.com|t\.me|telegram|twitter\.com|x\.com|reddit\.com|facebook\.com|linkedin\.com)/.test(rh)) attr = 'social:' + rh + '|' + extRef;
              else attr = 'backlink:' + rh + '|' + extRef;
              try { localStorage.setItem('_ref', attr.slice(0, 195)); localStorage.setItem('_ref_exp', String(Date.now() + 14 * 86400000)); } catch (e) {}
              try { sessionStorage.setItem('_ref', attr.slice(0, 195)); } catch (e) {}
            } catch (e) {}
          }
        }
        window.__ref = attr;
        if (!location.pathname.startsWith('/admin')) {
          var isAdm = false; try { isAdm = localStorage.getItem('_adm') === '1'; } catch (e) {}
          var sid = ''; try { sid = sessionStorage.getItem('_sid') || ''; if (!sid) { sid = Math.random().toString(36).slice(2, 10); sessionStorage.setItem('_sid', sid); } } catch (e) {}
          if (!isAdm) fetch('/api/track', { method: 'POST', headers: { 'Content-Type': 'application/json' }, keepalive: true, body: JSON.stringify({ type: 'pageview', path: location.pathname, referrer: attr || extRef || '', sid: sid }) }).catch(function () {});
        }
      } catch (e) {}
    })();
  </script>
</body>
</html>`;
}

export async function appendDynamicGuidesToSitemap(staticXml: string, db: Env['DB']): Promise<string> {
  const rows = await listPublishedGuides(db);
  if (!rows.length) return staticXml;
  const additions = rows
    .map((r) => ({
      url: `${THEME.url}${THEME.basePath}/${r.slug}/`,
      lastmod: (() => {
        const d = new Date(r.updated_at || r.created_at || Date.now());
        return Number.isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
      })(),
    }))
    .filter((item) => !staticXml.includes(`<loc>${item.url}</loc>`))
    .map((item) => `<url><loc>${item.url}</loc><lastmod>${item.lastmod}</lastmod></url>`)
    .join('');
  if (!additions) return staticXml;
  return staticXml.replace('</urlset>', `${additions}</urlset>`);
}

export async function injectDynamicGuidesIntoIndex(html: string, db: Env['DB']): Promise<string> {
  const rows = await listPublishedGuides(db);
  if (!rows.length) return html;
  const cards = rows
    .filter((r) => !html.includes(`${THEME.basePath}/${r.slug}/`) && !html.includes(`${THEME.basePath}/${r.slug}"`))
    .map((r) => {
      const cUrl = safeImgUrl(r.cover_image);
      const imgHtml = cUrl ? `<img src="${esc(cUrl)}" alt="${esc(r.cover_alt || r.title)}" loading="lazy" style="display:block;width:100%;height:156px;object-fit:cover;border-bottom:1px solid ${THEME.border}" />` : '';
      return `<a href="${esc(THEME.basePath)}/${esc(r.slug)}/" style="display:block;overflow:hidden;border:1px solid ${THEME.border};background:#fff;border-radius:14px;text-decoration:none;color:${THEME.ink}">${imgHtml}<div style="padding:18px"><div style="font-size:11px;font-weight:700;color:${THEME.accent};text-transform:uppercase;letter-spacing:.05em">${esc(r.category || 'Guide')} · ${esc(r.read_time || '5 min read')}</div><div style="font-size:16px;font-weight:700;margin-top:6px">${esc(r.title)}</div><p style="font-size:13px;color:${THEME.muted};margin:6px 0 0;line-height:1.5">${esc(r.description)}</p></div></a>`;
    })
    .join('');
  if (!cards) return html;
  const block = `<section style="max-width:1024px;margin:24px auto 48px;padding:0 20px"><h2 style="font-size:18px;font-weight:800;margin:0 0 14px;color:${THEME.ink}">Latest ${esc(THEME.blogLabel)}</h2><div style="display:grid;gap:14px;grid-template-columns:repeat(auto-fill,minmax(280px,1fr))">${cards}</div></section>`;
  return html.includes('</main>') ? html.replace('</main>', `${block}</main>`) : html.replace('</body>', `${block}</body>`);
}

export async function renderGuidesIndexFallback(db: Env['DB']): Promise<string> {
  const dynamic = await listPublishedGuides(db);
  const all = [
    ...dynamic.map((r) => ({ slug: r.slug, title: r.title, description: r.description, category: r.category || THEME.blogLabel })),
    ...THEME.staticGuidesFallback.map((r) => ({ slug: r.slug, title: r.title, description: r.description, category: THEME.blogLabel })),
  ];
  const cards = all.map((g) => `<a class="card" style="display:block;text-decoration:none;margin-top:0" href="${esc(THEME.basePath)}/${esc(g.slug)}/"><span class="badge">${esc(g.category)}</span><h2 style="margin-top:10px;font-size:18px">${esc(g.title)}</h2><p class="p">${esc(g.description)}</p></a>`).join('');
  return `<!doctype html>
<html lang="${esc((SITE as any).lang || 'en')}"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1" /><link rel="icon" type="image/svg+xml" href="/favicon.svg" />
<title>${esc(THEME.blogLabel)} &amp; Checklists | ${esc(THEME.name)}</title>
<meta name="description" content="Practical guides, checklists, and field notes from ${esc(THEME.name)}." />
<link rel="canonical" href="${esc(THEME.url)}${esc(THEME.basePath)}/" />
<style>
*{box-sizing:border-box}body{margin:0;background:${THEME.bg};color:${THEME.ink};font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;line-height:1.6}
.hdr{background:#fff;border-bottom:1px solid ${THEME.border}}.hdr-in{max-width:1040px;margin:0 auto;padding:14px 20px;display:flex;justify-content:space-between;align-items:center}
.brand{font-weight:800;text-decoration:none;color:${THEME.ink}}.wrap{max-width:960px;margin:0 auto;padding:36px 20px 64px}
.grid{display:grid;gap:16px;grid-template-columns:repeat(auto-fill,minmax(290px,1fr));margin-top:24px}
.card{background:#fff;border:1px solid ${THEME.border};border-radius:16px;padding:20px;color:${THEME.ink}}
.badge{display:inline-block;background:${THEME.accentSoft};color:${THEME.accent};border-radius:999px;padding:2px 10px;font-size:11px;font-weight:700}
.p{font-size:13.5px;color:${THEME.muted};margin:6px 0 0}
</style></head><body>
<header class="hdr"><div class="hdr-in"><a class="brand" href="/">${esc(THEME.name)}</a><a href="${esc(THEME.defaultCtaHref)}" style="background:${THEME.accent};color:#fff;text-decoration:none;padding:8px 14px;border-radius:9px;font-size:13px;font-weight:700">${esc(THEME.defaultCtaLabel)}</a></div></header>
<main class="wrap"><h1 style="margin:0;font-size:32px">${esc(THEME.name)} ${esc(THEME.blogLabel)}</h1><p class="p">Actionable references, practical workflows, and printable checklists.</p><div class="grid">${cards}</div></main>
</body></html>`;
}
