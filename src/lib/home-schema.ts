import { SITE } from '../config/site';

/**
 * Emits TVViewLab's canonical @graph JSON-LD structured data:
 * - WebSite
 * - WebApplication (DesignApplication, free $0 browser studio — zero fabricated ratings/reviews)
 * - FAQPage (4 optical viewing-distance & mounting questions)
 */
export function buildHomeJsonLd(): Record<string, unknown> {
  const siteUrl = SITE.url.replace(/\/+$/, '');

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': `${siteUrl}/#website`,
        name: SITE.name,
        url: `${siteUrl}/`,
        description:
          '1:1 living room OLED scale studio, THX 40° & SMPTE 30° TV viewing distance calculator, and ergonomic wall-mount height planner.',
        inLanguage: 'en-US',
        publisher: {
          '@type': 'Organization',
          '@id': `${siteUrl}/#organization`,
          name: SITE.name,
          url: `${siteUrl}/`,
          email: SITE.email,
          logo: {
            '@type': 'ImageObject',
            url: `${siteUrl}/brand-icon-512.png`,
            width: 512,
            height: 512,
          },
        },
      },
      {
        '@type': 'WebApplication',
        '@id': `${siteUrl}/#webapp`,
        name: `${SITE.name} — 1:1 Living Room OLED Scale & Viewing Distance Studio`,
        url: `${siteUrl}/`,
        image: `${siteUrl}/og-cover.png`,
        description:
          'Interactive 1:1 architectural elevation and top-down viewing-cone studio for 55" to 98" 16:9 TVs. Calculates exact THX 40°, SMPTE 30°, 4K 60 PPD visual acuity, and seated eye-level wall-mount geometry directly in your browser.',
        applicationCategory: 'DesignApplication',
        operatingSystem: 'Any (Browser-Based)',
        browserRequirements: 'Requires modern browser with JavaScript and SVG support',
        isAccessibleForFree: true,
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'USD',
          availability: 'https://schema.org/InStock',
          url: `${siteUrl}/`,
        },
        publisher: {
          '@id': `${siteUrl}/#organization`,
        },
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${siteUrl}/#breadcrumb`,
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: SITE.name,
            item: `${siteUrl}/`,
          },
        ],
      },
      {
        '@type': 'FAQPage',
        '@id': `${siteUrl}/#faq`,
        mainEntity: [
          {
            '@type': 'Question',
            name: 'What is the difference between THX 40° and SMPTE 30° TV viewing distance?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'SMPTE 30° places the 16:9 screen across 30 degrees of your horizontal field of view (roughly 1.6× screen diagonal, or 2.66 m / 8 ft 9 in for a 65-inch TV), which works best for mixed daytime television and sports. THX 40° fills 40 degrees of your field of view (roughly 1.2× screen diagonal, or 1.97 m / 6 ft 6 in for a 65-inch TV), delivering cinema-grade immersion for dark-room 4K movies.',
            },
          },
          {
            '@type': 'Question',
            name: 'Should I buy a 65-inch or 77-inch OLED TV for an 8.5-foot (2.6 m) living room?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'At 2.60 meters (8 ft 6 in), a 77-inch 16:9 OLED delivers a 36.3° horizontal field of view—hitting the balanced 4K living-room sweet spot with +40.3% more screen area than a 65-inch panel. A 65-inch TV at 2.60 m drops to 30.9° HFOV, which is comfortable for casual broadcast TV but noticeably less immersive for widescreen cinema.',
            },
          },
          {
            '@type': 'Question',
            name: 'At what distance can human eyes actually see 4K UHD resolution?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'For 20/20 visual acuity (1 arcminute, or 60 pixels per degree), a 3840-pixel 4K UHD display reaches full pixel-resolving acuity at a 64° horizontal field of view (~1.15 m for 65-inch, ~1.36 m for 77-inch). Between 32° and 42° HFOV (roughly 1.8 m to 2.8 m on a 77-inch screen), 4K retains clear edge sharpness over 1080p; beyond ~24° HFOV, most viewers can no longer distinguish 4K from 1080p.',
            },
          },
          {
            '@type': 'Question',
            name: 'How high should I wall-mount a 65-inch or 77-inch TV?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'Align the vertical center of the TV with your seated eye height—typically 106 cm (42 inches) from the finished floor on a standard living room sofa. For a 65-inch TV (81 cm / 31.9 in active height), that puts the bottom bezel around 65 cm (25.5 in) off the floor; for a 77-inch TV (96 cm / 37.8 in height), mount center at 106–113 cm so the lower bezel cleanly clears a low-profile media console.',
            },
          },
        ],
      },
    ],
  };
}
