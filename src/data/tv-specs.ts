export interface FaqItem {
  question: string;
  answer: string;
}

export interface HardwarePick {
  partnerSlug: 'lg-g4-oled' | 'sony-bravia-xr' | 'samsung-s95d' | 'sanus-mount' | 'sonos-arc-ultra';
  name: string;
  role: string;
  priceBand: string;
  whyBuy: string;
  skipIf: string;
}

export interface TvSizeSpec {
  slug: string;
  diagonal: number;
  label: string;
  widthCm: number;
  heightCm: number;
  widthIn: number;
  heightIn: number;
  areaSqIn: number;
  areaSqM: number;
  thxDistM: number;
  thxDistFt: number;
  smpteDistM: number;
  smpteDistFt: number;
  max4kAcuityM: number;
  max4kAcuityFt: number;
  full4k60PpdM: number;
  full4k60PpdFt: number;
  vesaMm: string;
  vesaVerticalOffsetCm: number;
  typicalWeightKg: number;
  typicalWeightLb: number;
  consoleMinWidthCm: number;
  consoleMinWidthIn: number;
  optimalCenterHeightCm: number;
  studioDefaultDistM: number;
  relatedCompareSlug: string;
  uniqueIntro: string;
  roomVerdict: string;
  whoShouldSkip: string[];
  bestModels: HardwarePick[];
  faqs: FaqItem[];
}

export interface WorkedScenario {
  room: string;
  distanceLabel: string;
  resultA: string;
  resultB: string;
  winner: string;
  reason: string;
}

export interface ComparisonSpecRow {
  metric: string;
  valueA: string;
  valueB: string;
  delta: string;
}

export interface TvComparisonSpec {
  slug: string;
  kind: 'size' | 'panel';
  title: string;
  shortTitle: string;
  metaDescription: string;
  labelA: string;
  labelB: string;
  diagA?: number;
  diagB?: number;
  areaGainPct?: number;
  priceAUsd: number;
  priceBUsd: number;
  pricePerSqInA?: number;
  pricePerSqInB?: number;
  crossoverFt: number;
  crossoverM: number;
  crossoverRule: string;
  studioUrl: string;
  uniqueIntro: string;
  decisiveVerdict: string;
  whoShouldSkipA: string[];
  whoShouldSkipB: string[];
  specRows: ComparisonSpecRow[];
  scenarios: WorkedScenario[];
  picks: HardwarePick[];
  faqs: FaqItem[];
}

export interface GuideTable {
  caption: string;
  headers: string[];
  rows: string[][];
}

export interface GuideSection {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
  codeBlock?: string;
  table?: GuideTable;
}

export interface GuideArticle {
  slug: string;
  category: string;
  readMinutes: number;
  updatedDate: string;
  title: string;
  metaDescription: string;
  frontProof: string;
  formulaBar: string;
  studioUrl: string;
  relatedCompareSlug: string;
  sections: GuideSection[];
  whoShouldSkipTitle: string;
  whoShouldSkip: string[];
  picks: HardwarePick[];
  faqs: FaqItem[];
}

export const OPTICAL_CONSTANTS = {
  aspectRatio: 16 / 9,
  widthFactor: 16 / Math.sqrt(337), // 0.87157554
  heightFactor: 9 / Math.sqrt(337), // 0.49026124
  thxHfovDeg: 40,
  smpteHfovDeg: 30,
  uhdHorizontalPx: 3840,
  retinaPpdTarget: 60,
  acuityLimitHfovDeg: 32, // 1080p retina cutoff (30 PPD at 1080p = 120 PPD at 4K)
  seatedEyeHeightCm: 106,
  seatedEyeHeightIn: 42,
  maxNeckTiltDeg: 15,
} as const;

export function calcHfovDeg(widthCm: number, distM: number): number {
  const distCm = Math.max(40, distM * 100);
  return (2 * Math.atan(widthCm / (2 * distCm)) * 180) / Math.PI;
}

export function calcPpd4k(hfovDeg: number): number {
  return OPTICAL_CONSTANTS.uhdHorizontalPx / Math.max(1, hfovDeg);
}

export function calcDistForHfovM(widthCm: number, hfovDeg: number): number {
  const rad = (hfovDeg * Math.PI) / 180;
  return widthCm / (2 * Math.tan(rad / 2)) / 100;
}

export function calcAreaSqIn(diagonalIn: number): number {
  return (diagonalIn * diagonalIn * 144) / 337;
}

export const PARTNER_URLS: Record<HardwarePick['partnerSlug'], string> = {
  'lg-g4-oled': '/api/go?p=lg-g4-oled',
  'sony-bravia-xr': '/api/go?p=sony-bravia-xr',
  'samsung-s95d': '/api/go?p=samsung-s95d',
  'sanus-mount': '/api/go?p=sanus-mount',
  'sonos-arc-ultra': '/api/go?p=sonos-arc-ultra',
};

export const TV_SIZES: TvSizeSpec[] = [
  {
    slug: '55-inch',
    diagonal: 55,
    label: '55-Inch 4K TV',
    widthCm: 121.8,
    heightCm: 68.5,
    widthIn: 47.9,
    heightIn: 27.0,
    areaSqIn: 1293,
    areaSqM: 0.83,
    thxDistM: 1.67,
    thxDistFt: 5.5,
    smpteDistM: 2.27,
    smpteDistFt: 7.5,
    max4kAcuityM: 2.12,
    max4kAcuityFt: 7.0,
    full4k60PpdM: 0.97,
    full4k60PpdFt: 3.2,
    vesaMm: '300 × 200',
    vesaVerticalOffsetCm: 8,
    typicalWeightKg: 17.5,
    typicalWeightLb: 38.6,
    consoleMinWidthCm: 142,
    consoleMinWidthIn: 56,
    optimalCenterHeightCm: 106,
    studioDefaultDistM: 1.9,
    relatedCompareSlug: '55-vs-65-inch-tv',
    uniqueIntro:
      'A 55-inch 16:9 display spans 121.8 cm × 68.5 cm (47.9 × 27.0 in) and covers 1,293 sq in of active glass. Using HFOV = 2 × arctan(W / 2D), it hits the 2026 THX 40° cinema field of view at 1.67 m (5.5 ft), drops to SMPTE 30° at 2.27 m (7.5 ft), and loses 4K-over-1080p acuity past 2.12 m (7.0 ft). Treat 55 inches as a close-range bedroom, den, or studio display rather than a primary family living-room screen.',
    roomVerdict:
      'Buy 55 inches only when seated eyes sit between 1.5 m and 2.2 m (5.0 to 7.2 ft) from the glass, or when architectural wall width is capped under 140 cm (55 in). Beyond 2.4 m (8 ft), a 55-inch screen shrinks below 28.5° HFOV and reads like a distant computer monitor.',
    whoShouldSkip: [
      'Skip if your sofa eyes sit farther than 2.4 m (8.0 ft) from the wall: HFOV drops below 28.5°, wiping out all 4K detail advantage over 1080p.',
      'Skip if you have at least 165 cm (65 in) of clean wall width and an extra $250 to $350 budget: stepping up to 65 inches adds +39.7% screen area immediately.',
      'Skip for open-plan living rooms with south-facing windows above 400 lux if choosing an entry OLED without anti-glare optics.',
    ],
    bestModels: [
      {
        partnerSlug: 'lg-g4-oled',
        name: 'LG G4 55" MLA OLED',
        role: 'Reference Dark-Room & Flush Wall Mount',
        priceBand: '$1,799–$2,199',
        whyBuy: 'Micro Lens Array panel reaches 1,450 nits peak HDR with a zero-gap wall bracket in the box and four HDMI 2.1 4K/144Hz ports.',
        skipIf: 'Skip if you plan to place the TV on a shallow tabletop without buying the optional pedestal stand.',
      },
      {
        partnerSlug: 'samsung-s95d',
        name: 'Samsung S95D 55" Matte QD-OLED',
        role: 'Glare-Free Bright Bedroom & Study Pick',
        priceBand: '$1,899–$2,299',
        whyBuy: 'Glare Free matte optical layer breaks up harsh bedroom lamp and window specular reflections while keeping wide QD-OLED color volume.',
        skipIf: 'Skip if your room is pitch-black 90% of the time and you demand glossy ink-black contrast under dim bias lamps.',
      },
      {
        partnerSlug: 'sanus-mount',
        name: 'Sanus Low-Profile Fixed / Tilting Wall Mount',
        role: '300 × 200 VESA Precision Anchor',
        priceBand: '$99–$159',
        whyBuy: 'Supports up to 150 lb with micro-leveling post-install screws so a 106 cm center-height install stays dead-level.',
        skipIf: 'Skip fixed plates if your studs sit off-center and you need lateral sliding or corner articulation.',
      },
    ],
    faqs: [
      {
        question: 'What is the exact viewing distance for a 55-inch 4K TV?',
        answer:
          'At 1.67 m (5.5 ft), a 55-inch screen fills a 40° THX cinema field of view. For mixed broadcast and cinema use, stay inside 1.67 m to 2.27 m (5.5 to 7.5 ft). Past 2.12 m (7.0 ft), 20/20 eyes cannot resolve 4K pixels beyond 1080p.',
      },
      {
        question: 'How wide should a TV console be under a 55-inch TV?',
        answer:
          'A 55-inch panel is 121.8 cm (47.9 in) wide. Use a media console at least 142 cm (56 in) wide so each side retains at least 10 cm (4 in) of visual grounding and bump protection.',
      },
      {
        question: 'Is a 55-inch TV too small for a 9-foot living room?',
        answer:
          'Yes. At 9.0 ft (2.74 m), a 55-inch display subtends only 25.0° HFOV, falling 5° below the 30° SMPTE baseline. Move up to a 65-inch or 77-inch screen for a 9-foot seating layout.',
      },
    ],
  },
  {
    slug: '65-inch',
    diagonal: 65,
    label: '65-Inch 4K TV',
    widthCm: 143.9,
    heightCm: 80.9,
    widthIn: 56.6,
    heightIn: 31.9,
    areaSqIn: 1805,
    areaSqM: 1.16,
    thxDistM: 1.98,
    thxDistFt: 6.5,
    smpteDistM: 2.69,
    smpteDistFt: 8.8,
    max4kAcuityM: 2.51,
    max4kAcuityFt: 8.2,
    full4k60PpdM: 1.15,
    full4k60PpdFt: 3.8,
    vesaMm: '300 × 300',
    vesaVerticalOffsetCm: 10,
    typicalWeightKg: 23.5,
    typicalWeightLb: 51.8,
    consoleMinWidthCm: 165,
    consoleMinWidthIn: 65,
    optimalCenterHeightCm: 106,
    studioDefaultDistM: 2.3,
    relatedCompareSlug: '65-vs-77-inch-tv',
    uniqueIntro:
      'A 65-inch 16:9 display measures 143.9 cm × 80.9 cm (56.6 × 31.9 in), delivering 1,805 sq in of glass (+39.7% larger than 55 inches). Under HFOV = 2 × arctan(W / 2D), it achieves 40° THX immersion at 1.98 m (6.5 ft), hits 30° SMPTE at 2.69 m (8.8 ft), and resolves 4K sharpness over 1080p out to 2.51 m (8.2 ft). It is the disciplined baseline for compact urban living rooms.',
    roomVerdict:
      'Choose 65 inches when your seating distance sits firmly between 1.95 m and 2.65 m (6.4 to 8.7 ft). Once your eyes pass 2.75 m (9.0 ft), 65 inches drops below 30° SMPTE and starts feeling undersized on letterboxed 2.39:1 cinema releases.',
    whoShouldSkip: [
      'Skip if your sofa eyes sit 2.75 m (9.0 ft) or farther from the wall: 65 inches drops to 29.3° HFOV and loses 4K acuity; buy 77 inches instead.',
      'Skip if you watch mostly 2.39:1 widescreen films from 2.6 m (8.5 ft): black letterbox bars trim active image height to just 60.2 cm (23.7 in).',
      'Skip wall-mounting without hitting at least two wood studs: a 23.5 kg (51.8 lb) 65-inch chassis plus a full-motion arm exceeds drywall anchor safety margins.',
    ],
    bestModels: [
      {
        partnerSlug: 'lg-g4-oled',
        name: 'LG G4 65" MLA OLED',
        role: 'Best Overall Dark & Mixed-Light 65"',
        priceBand: '$2,399–$2,799',
        whyBuy: 'Gallery-flat chassis hugs the wall at 24 mm depth with class-leading specular highlight pop and a 5-year panel warranty.',
        skipIf: 'Skip if your room has direct unshaded afternoon sun hitting the glass at 500+ lux.',
      },
      {
        partnerSlug: 'sony-bravia-xr',
        name: 'Sony BRAVIA 9 / XR 65" Mini-LED',
        role: 'High-Lux Daylight Living Room Flagship',
        priceBand: '$2,499–$2,899',
        whyBuy: 'High-density Mini-LED backlight sustains 2,200+ nits fullscreen punch with Sony XR motion processing for sports and bright rooms.',
        skipIf: 'Skip if you view off-axis beyond 30° in a wide sectional sofa where VA contrast fades faster than OLED.',
      },
      {
        partnerSlug: 'sonos-arc-ultra',
        name: 'Sonos Arc Ultra Soundbar',
        role: 'Proportional 117.8 cm Acoustic Anchor',
        priceBand: '$999',
        whyBuy: 'At 117.8 cm (46.4 in) wide, it sits cleanly inside the 143.9 cm (56.6 in) frame width of a 65-inch TV with Sound Motion bass.',
        skipIf: 'Skip if you already run an AVR with discrete left/center/right bookshelf speakers.',
      },
    ],
    faqs: [
      {
        question: 'Is 65 inches big enough for a 10-foot viewing distance?',
        answer:
          'No. At 10.0 ft (3.05 m), a 65-inch screen provides only 26.6° HFOV, well below the 30° SMPTE minimum and 40° THX cinema target. At 10 feet, buy a 77-inch or 85-inch display.',
      },
      {
        question: 'What height should I mount a 65-inch TV from the floor?',
        answer:
          'Place the screen center at 106 cm (42 in) from the floor to match average seated eye height. Because a 65-inch panel is 80.9 cm (31.9 in) tall, the bottom bezel lands at 65.5 cm (25.8 in) above the floor.',
      },
      {
        question: 'How much bigger is a 65-inch TV than a 55-inch TV?',
        answer:
          'Although the diagonal increases by only 18.2%, screen area scales with the square of the diagonal: 1,805 sq in vs 1,293 sq in, a +39.7% jump in physical picture area.',
      },
    ],
  },
  {
    slug: '77-inch',
    diagonal: 77,
    label: '77-Inch 4K TV',
    widthCm: 170.5,
    heightCm: 95.9,
    widthIn: 67.1,
    heightIn: 37.7,
    areaSqIn: 2534,
    areaSqM: 1.63,
    thxDistM: 2.34,
    thxDistFt: 7.7,
    smpteDistM: 3.18,
    smpteDistFt: 10.4,
    max4kAcuityM: 2.97,
    max4kAcuityFt: 9.8,
    full4k60PpdM: 1.36,
    full4k60PpdFt: 4.5,
    vesaMm: '400 × 400',
    vesaVerticalOffsetCm: 12,
    typicalWeightKg: 34.0,
    typicalWeightLb: 75.0,
    consoleMinWidthCm: 190,
    consoleMinWidthIn: 75,
    optimalCenterHeightCm: 106,
    studioDefaultDistM: 2.7,
    relatedCompareSlug: '65-vs-77-inch-tv',
    uniqueIntro:
      'A 77-inch 16:9 screen spans 170.5 cm × 95.9 cm (67.1 × 37.7 in) with 2,534 sq in of surface area, +40.3% larger than a 65-inch panel. By HFOV = 2 × arctan(W / 2D), 77 inches hits 40° THX immersion at 2.34 m (7.7 ft), holds 30° SMPTE out to 3.18 m (10.4 ft), and sustains 4K acuity over 1080p up to 2.97 m (9.8 ft). It is the 2026 optical sweet spot for standard 8-to-10-foot living rooms.',
    roomVerdict:
      '77 inches is the decisive default for North American and European living rooms with 2.3 m to 3.1 m (7.5 to 10.2 ft) seating distances. It delivers real theatrical scale without requiring the two-person stairwell clearance or $4,000+ Mini-LED compromises of 85-inch+ panels.',
    whoShouldSkip: [
      'Skip if your sofa sits closer than 2.0 m (6.5 ft): HFOV exceeds 46°, forcing continuous head turning to read subtitles and HUD corners.',
      'Skip if your media console is narrower than 180 cm (71 in) and you cannot wall-mount: overhanging glass edges create immediate tip-and-bump hazards.',
      'Skip if you sit farther than 3.35 m (11.0 ft) away in a deep family room: HFOV falls below 28.5°; step directly up to 85 or 98 inches.',
    ],
    bestModels: [
      {
        partnerSlug: 'lg-g4-oled',
        name: 'LG G4 77" MLA OLED',
        role: '2026 Flagship Cinema Benchmark',
        priceBand: '$3,299–$3,799',
        whyBuy: 'Delivers infinite OLED black levels across 2,534 sq in with 1,450-nit MLA brightness and zero blooming around subtitles.',
        skipIf: 'Skip if direct skylight glare hits the screen above 500 lux during daytime sports.',
      },
      {
        partnerSlug: 'samsung-s95d',
        name: 'Samsung S95D 77" Matte QD-OLED',
        role: 'Bright Living Room Anti-Glare OLED',
        priceBand: '$3,399–$3,899',
        whyBuy: 'Eliminates mirror-like window reflections on a massive 170.5 cm glass canvas while keeping 100% DCI-P3 color saturation.',
        skipIf: 'Skip if you refuse to route cables through Samsung One Connect box or require Dolby Vision metadata.',
      },
      {
        partnerSlug: 'sanus-mount',
        name: 'Sanus Heavy-Duty Tilt / Full-Motion 400×400 Mount',
        role: 'Dual-Stud 75 lb Safety Anchor',
        priceBand: '$149–$249',
        whyBuy: 'UL-listed steel frame locks across two 16-inch or 24-inch wall studs with post-leveling adjustment for heavy 77-inch OLEDs.',
        skipIf: 'Skip if your LG G4 already includes the official zero-gap flush mount and your wall studs align cleanly.',
      },
    ],
    faqs: [
      {
        question: 'Is 77 inches too big for an 8-foot or 9-foot room?',
        answer:
          'No. At 8.0 ft (2.44 m), a 77-inch TV produces a 38.5° HFOV, almost identical to the 40° THX cinema reference. At 9.0 ft (2.74 m), it produces 34.5° HFOV, ideal for mixed 4K cinema and daily TV.',
      },
      {
        question: 'How high off the floor should the bottom of a 77-inch TV be?',
        answer:
          'To hold the screen center at 106 cm (42 in) eye level, mount the bottom edge of a 77-inch TV (95.9 cm tall) at 58.1 cm (22.9 in) from the floor. Use a low-profile console 40–50 cm tall so a soundbar fits underneath without pushing the screen too high.',
      },
      {
        question: 'Does a 77-inch TV fit through a standard apartment elevator?',
        answer:
          'The boxed dimensions of a 77-inch TV average 190 cm × 114 cm × 23 cm (74.8 × 44.9 × 9.1 in). Measure elevator diagonal height before delivery; most standard residential lifts fit 77-inch boxes upright at an angle, whereas 85-inch boxes frequently fail.',
      },
    ],
  },
  {
    slug: '85-inch',
    diagonal: 85,
    label: '85-Inch 4K TV',
    widthCm: 188.2,
    heightCm: 105.8,
    widthIn: 74.1,
    heightIn: 41.7,
    areaSqIn: 3087,
    areaSqM: 1.99,
    thxDistM: 2.59,
    thxDistFt: 8.5,
    smpteDistM: 3.51,
    smpteDistFt: 11.5,
    max4kAcuityM: 3.28,
    max4kAcuityFt: 10.8,
    full4k60PpdM: 1.51,
    full4k60PpdFt: 4.9,
    vesaMm: '400 × 400',
    vesaVerticalOffsetCm: 14,
    typicalWeightKg: 46.5,
    typicalWeightLb: 102.5,
    consoleMinWidthCm: 210,
    consoleMinWidthIn: 83,
    optimalCenterHeightCm: 106,
    studioDefaultDistM: 3.1,
    relatedCompareSlug: '77-vs-85-inch-tv',
    uniqueIntro:
      'An 85-inch 16:9 panel covers 188.2 cm × 105.8 cm (74.1 × 41.7 in), packing 3,087 sq in (1.99 m²) of light-emitting area, +21.9% more than 77 inches and +71.0% more than 65 inches. Using HFOV = 2 × arctan(W / 2D), it achieves 40° THX immersion at 2.59 m (8.5 ft), holds 30° SMPTE at 3.51 m (11.5 ft), and extends 4K visual acuity to 3.28 m (10.8 ft).',
    roomVerdict:
      'Buy 85 inches for spacious open-concept living rooms and dedicated media rooms where eyes sit 2.9 m to 3.6 m (9.5 to 11.8 ft) away, especially when Mini-LED brightness (2,000+ nits) beats OLED dark-room black levels in your lighting environment.',
    whoShouldSkip: [
      'Skip if your apartment elevator door is narrower than 90 cm or stairwells have tight 90° landings under 215 cm clearance: an 85-inch shipping carton exceeds 205 cm × 125 cm and weighs 62+ kg boxed.',
      'Skip if your sofa sits at 2.4 m (8.0 ft) or closer: HFOV climbs past 42.8°, making low-bitrate 720p/1080p sports broadcasts visibly soft.',
      'Skip cheap edge-lit 85-inch LCD models under $1,100: spanning 1.99 m² without local dimming magnifies gray uniformity clouding and DSE.',
    ],
    bestModels: [
      {
        partnerSlug: 'sony-bravia-xr',
        name: 'Sony BRAVIA 9 85" Mini-LED',
        role: 'Flagship Daylight & Large-Room Reference',
        priceBand: '$3,999–$4,499',
        whyBuy: '2,800-nit peak luminance with Sony XR Backlight Master Drive controls blooming across nearly 2 square meters of glass.',
        skipIf: 'Skip if you sit exclusively in a blackout theater at 2.6 m (8.5 ft) where a 77" or 83" OLED yields cleaner starfields.',
      },
      {
        partnerSlug: 'sanus-mount',
        name: 'Sanus Extra-Large Tilt Wall Mount (Up to 150 lb)',
        role: '102 lb Heavy-Chassis Structural Mount',
        priceBand: '$179–$269',
        whyBuy: 'Wide 24-inch wall plate spans multiple studs and keeps a 46.5 kg (102.5 lb) chassis locked without forward sag.',
        skipIf: 'Skip single-stud or non-reinforced metal-stud installations without toggle-anchor reinforcement plates.',
      },
      {
        partnerSlug: 'sonos-arc-ultra',
        name: 'Sonos Arc Ultra + Sub',
        role: 'Wide-Soundstage Anchor for 188 cm Screen',
        priceBand: '$999+',
        whyBuy: '14-driver Dolby Atmos array matches the physical soundstage width required so dialogue does not feel pinched under an 85-inch canvas.',
        skipIf: 'Skip standalone soundbars without a subwoofer in rooms larger than 35 m² (375 sq ft).',
      },
    ],
    faqs: [
      {
        question: 'What is the ideal viewing distance for an 85-inch 4K TV?',
        answer:
          'Mount an 85-inch TV for seating distances between 2.59 m (8.5 ft, 40° THX cinema) and 3.51 m (11.5 ft, 30° SMPTE mixed viewing). Most living rooms look sharpest around 3.0 m (10.0 ft), delivering 34.8° HFOV.',
      },
      {
        question: 'How low does an 85-inch TV sit at eye level?',
        answer:
          'At 105.8 cm (41.7 in) tall, placing the screen center at 106 cm (42 in) puts the bottom bezel at 53.1 cm (20.9 in) off the floor. Pair it with a low 38–44 cm architectural credenza.',
      },
      {
        question: 'Should I buy an 85-inch Mini-LED or a 77-inch OLED for the same budget?',
        answer:
          'Use the 10-foot and 300-lux rule: if you sit farther than 3.0 m (10 ft) or have bright unshaded windows above 300 lux, buy the 85-inch Mini-LED. If you sit 2.3–2.9 m (7.5–9.5 ft) in controlled light, the 77-inch OLED wins on contrast and viewing angles.',
      },
    ],
  },
  {
    slug: '98-inch',
    diagonal: 98,
    label: '98-Inch 4K TV',
    widthCm: 217.0,
    heightCm: 122.0,
    widthIn: 85.4,
    heightIn: 48.0,
    areaSqIn: 4104,
    areaSqM: 2.65,
    thxDistM: 2.98,
    thxDistFt: 9.8,
    smpteDistM: 4.05,
    smpteDistFt: 13.3,
    max4kAcuityM: 3.78,
    max4kAcuityFt: 12.4,
    full4k60PpdM: 1.74,
    full4k60PpdFt: 5.7,
    vesaMm: '600 × 400',
    vesaVerticalOffsetCm: 16,
    typicalWeightKg: 68.0,
    typicalWeightLb: 149.9,
    consoleMinWidthCm: 238,
    consoleMinWidthIn: 94,
    optimalCenterHeightCm: 106,
    studioDefaultDistM: 3.6,
    relatedCompareSlug: '77-vs-85-inch-tv',
    uniqueIntro:
      'A 98-inch 16:9 display is an architectural wall piece measuring 217.0 cm × 122.0 cm (85.4 × 48.0 in) with 4,104 sq in (2.65 m²) of glass, +32.9% larger than 85 inches and 2.27× larger than 65 inches. By HFOV = 2 × arctan(W / 2D), it achieves 40° THX cinema scale at 2.98 m (9.8 ft), reaches 30° SMPTE at 4.05 m (13.3 ft), and maintains 4K acuity past 3.78 m (12.4 ft).',
    roomVerdict:
      'Choose 98 inches as a direct projector replacement in deep great rooms (3.2 m to 4.3 m / 10.5 to 14 ft seating) where ambient light ruins projector black floors. Verify delivery path dimensions before clicking buy.',
    whoShouldSkip: [
      'Skip if your front hallway, stairwell turn, or elevator cannot clear a 238 cm × 142 cm × 28 cm (94 × 56 × 11 in) box weighing 90+ kg (200 lb) packed.',
      'Skip if your sofa sits closer than 2.9 m (9.5 ft): HFOV exceeds 41° and 122 cm vertical height forces chin-up viewing unless the bottom edge sits just 45 cm off the floor.',
      'Skip wall-mounting on standard drywall without a 3-stud structural ledger or 600 × 400 mount rated to at least 175 lb.',
    ],
    bestModels: [
      {
        partnerSlug: 'sony-bravia-xr',
        name: 'Sony BRAVIA XR 98" Full-Array / Mini-LED',
        role: 'Projector-Killer Daylight Cinema Wall',
        priceBand: '$4,999–$7,999',
        whyBuy: 'XR processor cleans up upscaled 1080p broadcasts across 2.65 m² where weaker processors expose compression macro-blocking.',
        skipIf: 'Skip if you only watch native 4K Blu-ray in a zero-window basement where a 120-inch acoustically transparent projector screen fits.',
      },
      {
        partnerSlug: 'sanus-mount',
        name: 'Sanus Ultra-Heavy Fixed / Tilt 600×400 Mount',
        role: '3-Stud Structural Wall Bracket',
        priceBand: '$249–$349',
        whyBuy: 'Engineered with wide lag-bolt spacing to spread 68 kg (150 lb) dead load safely across three framing studs.',
        skipIf: 'Skip full-motion articulating arms on 98-inch panels: cantilever torque multiplies wall pull-out force dangerously.',
      },
      {
        partnerSlug: 'sonos-arc-ultra',
        name: 'Sonos Arc Ultra + Dual Sub / Era 300 Kit',
        role: 'Large-Room Spatial Audio Pairing',
        priceBand: '$999–$2,499',
        whyBuy: 'Provides wide horizontal dispersion and dedicated Atmos height channels for great rooms above 40 m².',
        skipIf: 'Skip using a single soundbar alone without rear surrounds at 4 m seating distance.',
      },
    ],
    faqs: [
      {
        question: 'How far should I sit from a 98-inch 4K TV?',
        answer:
          'Sit between 2.98 m (9.8 ft) for a 40° THX cinema view and 4.05 m (13.3 ft) for a 30° SMPTE relaxed view. At 3.5 m (11.5 ft), a 98-inch panel delivers 34.4° HFOV and full 4K visual benefit.',
      },
      {
        question: 'Can two people wall-mount a 98-inch TV?',
        answer:
          'No. A 98-inch display weighs 65 to 75 kg (143 to 165 lb) and is 2.17 meters wide. Plan for three strong adults or insured white-glove installation plus a 3-stud 600 × 400 structural wall plate.',
      },
      {
        question: 'Does a 98-inch TV replace a 100-inch UST laser projector?',
        answer:
          'In rooms with any daylight or overhead lamps above 50 lux, yes: a 98-inch Mini-LED delivers 5× to 10× higher real-world ANSI contrast and zero alignment drift compared to a 100-inch UST projector.',
      },
    ],
  },
];

export const COMPARISONS: TvComparisonSpec[] = [
  {
    slug: '55-vs-65-inch-tv',
    kind: 'size',
    title: '55-Inch vs 65-Inch TV: Exact +39.7% Area & Distance Math (2026)',
    shortTitle: '55" vs 65" TV',
    metaDescription:
      'Optical comparison of 55-inch vs 65-inch 4K TVs using HFOV = 2 × arctan(W / 2D): +39.7% area gain, 7.2 ft crossover threshold, and who should skip each.',
    labelA: '55-Inch TV',
    labelB: '65-Inch TV',
    diagA: 55,
    diagB: 65,
    areaGainPct: 39.7,
    priceAUsd: 1399,
    priceBUsd: 1799,
    pricePerSqInA: 1.08,
    pricePerSqInB: 1.0,
    crossoverFt: 7.2,
    crossoverM: 2.2,
    crossoverRule: 'Seated eyes past 2.2 m (7.2 ft) → Buy 65-inch immediately.',
    studioUrl: '/?size=65&dist=2.3',
    uniqueIntro:
      'Stepping from a 55-inch to a 65-inch 16:9 display adds only 10 inches diagonally (+18.2%) yet expands active picture area from 1,293 sq in to 1,805 sq in, a +39.7% optical jump. Using HFOV = 2 × arctan(W / 2D) against 2026 THX (40°), SMPTE (30°), and 4K acuity benchmarks, the decisive crossover sits at 2.2 m (7.2 ft): closer belongs to 55 inches; farther belongs to 65 inches.',
    decisiveVerdict:
      'Buy the 65-inch TV for 85% of living rooms. At $1.00 per square inch vs $1.08 on mid-tier OLEDs, 65 inches delivers +39.7% more picture for roughly 28% more money and unlocks full 4K resolving power out to 2.51 m (8.2 ft). Restrict 55 inches strictly to bedrooms, home offices, or seating distances under 2.2 m (7.2 ft).',
    whoShouldSkipA: [
      'Skip the 55-inch TV if your sofa eyes sit 2.2 m (7.2 ft) or farther from the wall: HFOV falls under 31° and 4K sharpness vanishes past 2.12 m (7.0 ft).',
      'Skip 55 inches if your wall and credenza already exceed 165 cm (65 in) wide: you leave nearly 40% screen immersion unused on the table.',
      'Skip 55 inches for 2.39:1 widescreen cinema: active vertical image height shrinks to 51.0 cm (20.1 in).',
    ],
    whoShouldSkipB: [
      'Skip the 65-inch TV if your eyes sit closer than 1.75 m (5.7 ft) in a compact bedroom or desk setup: HFOV exceeds 44.5° and triggers eye fatigue.',
      'Skip 65 inches if your wall niche or fireplace alcove is narrower than 150 cm (59 in), leaving zero ventilation clearance around the 143.9 cm chassis.',
      'Skip 65 inches if your viewing distance is 2.9 m (9.5 ft) or more: do not stop at 65 inches; jump directly to 77 inches.',
    ],
    specRows: [
      { metric: 'Panel Width × Height', valueA: '121.8 × 68.5 cm (47.9 × 27.0 in)', valueB: '143.9 × 80.9 cm (56.6 × 31.9 in)', delta: '+22.1 cm width' },
      { metric: 'Active Screen Area', valueA: '1,293 sq in (0.83 m²)', valueB: '1,805 sq in (1.16 m²)', delta: '+39.7% area' },
      { metric: 'THX 40° Cinema Distance', valueA: '1.67 m (5.5 ft)', valueB: '1.98 m (6.5 ft)', delta: '+0.31 m (+1.0 ft)' },
      { metric: 'SMPTE 30° Reference Distance', valueA: '2.27 m (7.5 ft)', valueB: '2.69 m (8.8 ft)', delta: '+0.42 m (+1.3 ft)' },
      { metric: 'Max 4K Acuity Limit (32°)', valueA: '2.12 m (7.0 ft)', valueB: '2.51 m (8.2 ft)', delta: '+0.39 m (+1.2 ft)' },
      { metric: 'Typical Mid-Flagship Price / sq in', valueA: '$1.08 / sq in ($1,399)', valueB: '$1.00 / sq in ($1,799)', delta: '-7.4% cost / area' },
      { metric: 'Minimum Console Width', valueA: '142 cm (56 in)', valueB: '165 cm (65 in)', delta: '+23 cm (+9 in)' },
    ],
    scenarios: [
      {
        room: 'Master Bedroom (Foot-of-Bed Wall)',
        distanceLabel: '2.0 m (6.6 ft)',
        resultA: '33.9° HFOV (Balanced)',
        resultB: '39.6° HFOV (Full THX Cinema)',
        winner: '65-Inch if wall ≥ 165 cm; 55-Inch for casual viewing',
        reason: 'At 2.0 m both pass 4K acuity; 65" hits exact THX 40° immersion while 55" keeps dresser surface visually light.',
      },
      {
        room: 'Urban Apartment Living Room',
        distanceLabel: '2.45 m (8.0 ft)',
        resultA: '27.9° HFOV (Undersized, No 4K edge)',
        resultB: '32.7° HFOV (SMPTE + 4K Acuity)',
        winner: '65-Inch TV',
        reason: 'At 8 feet, 55 inches falls below SMPTE 30° and drops outside the 2.12 m 4K acuity window. 65 inches fixes both.',
      },
      {
        room: 'Dual-Purpose Gaming Den',
        distanceLabel: '1.65 m (5.4 ft)',
        resultA: '40.5° HFOV (Exact THX)',
        resultB: '47.1° HFOV (Too Wide for HUDs)',
        winner: '55-Inch TV',
        reason: 'Competitive FPS and racing HUD corners sit outside rapid foveal scan past 45° HFOV; 55 inches hits the exact 40° sweet spot.',
      },
    ],
    picks: [
      {
        partnerSlug: 'lg-g4-oled',
        name: 'LG G4 65" MLA OLED',
        role: 'Best 65" Living Room Upgrade',
        priceBand: '$2,399–$2,799',
        whyBuy: 'Turns a +39.7% canvas jump into wall-flush gallery architecture with 1,450-nit MLA highlights.',
        skipIf: 'Skip if your seating sits under 1.75 m (5.7 ft) or wall width is capped below 150 cm.',
      },
      {
        partnerSlug: 'samsung-s95d',
        name: 'Samsung S95D 55" / 65" Matte QD-OLED',
        role: 'Glare-Controlled Bedroom / Apartment Pick',
        priceBand: '$1,899–$2,699',
        whyBuy: 'Matte anti-reflection coating kills lamp and window mirror reflections at any daytime lux.',
        skipIf: 'Skip if you insist on Dolby Vision support for physical 4K UHD Blu-ray playback.',
      },
    ],
    faqs: [
      {
        question: 'Is the jump from 55 inches to 65 inches actually noticeable?',
        answer:
          'Yes. Because area scales with the square of diagonal length, a 65-inch TV delivers +39.7% more total screen surface (1,805 sq in vs 1,293 sq in) and adds 22.1 cm (8.7 in) of horizontal width.',
      },
      {
        question: 'At what exact distance does a 65-inch TV beat a 55-inch TV?',
        answer:
          'The mathematical crossover is 2.2 m (7.2 ft). Beyond 2.12 m (7.0 ft), a 55-inch screen loses its 4K acuity edge over 1080p, while a 65-inch screen maintains 4K acuity out to 2.51 m (8.2 ft).',
      },
      {
        question: 'Will a 65-inch TV fit on my existing 55-inch wall mount?',
        answer:
          'Check two specs: VESA pattern (many 65-inch sets use 300 × 300 or 400 × 200 vs 300 × 200 on 55-inch sets) and weight rating (at least 60 lb / 27 kg). Most UL-rated medium Sanus brackets handle both cleanly.',
      },
    ],
  },
  {
    slug: '65-vs-77-inch-tv',
    kind: 'size',
    title: '65-Inch vs 77-Inch TV: Exact +40.3% Screen Area & 8.5 ft Rule (2026)',
    shortTitle: '65" vs 77" TV',
    metaDescription:
      'Compare 65-inch vs 77-inch 4K TVs with exact optical geometry: +40.3% screen area, price-per-sq-in math, 8.5 ft crossover distance, and skip criteria.',
    labelA: '65-Inch TV',
    labelB: '77-Inch TV',
    diagA: 65,
    diagB: 77,
    areaGainPct: 40.3,
    priceAUsd: 2299,
    priceBUsd: 3299,
    pricePerSqInA: 1.27,
    pricePerSqInB: 1.3,
    crossoverFt: 8.5,
    crossoverM: 2.6,
    crossoverRule: 'Seated eyes past 2.6 m (8.5 ft) → Buy 77-inch without hesitation.',
    studioUrl: '/?size=77&dist=2.7',
    uniqueIntro:
      'Moving from a 65-inch to a 77-inch TV is the single highest-impact living-room upgrade in consumer optics: active picture area jumps from 1,805 sq in to 2,534 sq in, a massive +40.3% increase at nearly identical cost per square inch ($1.30 vs $1.27). Using HFOV = 2 × arctan(W / 2D) against 2026 THX 40° and SMPTE 30° targets, 2.6 m (8.5 ft) is the hard line where 65 inches becomes too small and 77 inches takes over.',
    decisiveVerdict:
      'If your seated eyes are 2.6 m (8.5 ft) or farther from the wall and you have 190 cm (75 in) of wall span, buy the 77-inch TV. Buyers almost never regret a 77-inch screen after 48 hours of adaptation, whereas buyers sitting at 9 to 10 feet regret settling for 65 inches every movie night.',
    whoShouldSkipA: [
      'Skip the 65-inch TV if your viewing distance is 2.6 m (8.5 ft) or farther: 65 inches drops below 31° HFOV and loses 4K acuity past 2.51 m (8.2 ft).',
      'Skip 65 inches if you watch 2.39:1 Dolby Vision films: letterbox bars crop a 65-inch screen down to a 60.2 cm vertical ribbon, whereas 77 inches retains a cinematic 71.3 cm height.',
      'Skip 65 inches on any wall wider than 3.0 m (10 ft) with high ceilings: the screen looks underscaled against modern architectural furniture.',
    ],
    whoShouldSkipB: [
      'Skip the 77-inch TV if your sofa sits closer than 2.15 m (7.0 ft): HFOV climbs past 43.3°, exposing cable compression noise and requiring eye scanning.',
      'Skip 77 inches if your console is under 175 cm wide and your rental lease prohibits drilling into two wall studs.',
      'Skip 77 inches if your budget ceiling forces you down from a flagship 65" OLED to a dim, non-local-dimming 77" entry LCD: picture contrast beats sheer size below 300 nits.',
    ],
    specRows: [
      { metric: 'Panel Width × Height', valueA: '143.9 × 80.9 cm (56.6 × 31.9 in)', valueB: '170.5 × 95.9 cm (67.1 × 37.7 in)', delta: '+26.6 cm width' },
      { metric: 'Active Screen Area', valueA: '1,805 sq in (1.16 m²)', valueB: '2,534 sq in (1.63 m²)', delta: '+40.3% area' },
      { metric: 'THX 40° Cinema Distance', valueA: '1.98 m (6.5 ft)', valueB: '2.34 m (7.7 ft)', delta: '+0.36 m (+1.2 ft)' },
      { metric: 'SMPTE 30° Reference Distance', valueA: '2.69 m (8.8 ft)', valueB: '3.18 m (10.4 ft)', delta: '+0.49 m (+1.6 ft)' },
      { metric: 'Max 4K Acuity Limit (32°)', valueA: '2.51 m (8.2 ft)', valueB: '2.97 m (9.8 ft)', delta: '+0.46 m (+1.6 ft)' },
      { metric: 'Flagship OLED Price / sq in', valueA: '$1.27 / sq in ($2,299)', valueB: '$1.30 / sq in ($3,299)', delta: '+2.4% cost / area' },
      { metric: 'Typical Chassis Weight', valueA: '23.5 kg (51.8 lb)', valueB: '34.0 kg (75.0 lb)', delta: '+10.5 kg (+23.2 lb)' },
    ],
    scenarios: [
      {
        room: 'Standard 9-Foot Family Living Room',
        distanceLabel: '2.74 m (9.0 ft)',
        resultA: '29.4° HFOV (Below SMPTE 30°)',
        resultB: '34.6° HFOV (Ideal Cinema + TV)',
        winner: '77-Inch TV',
        reason: 'At 9 feet, 65 inches misses both SMPTE 30° and the 8.2 ft 4K acuity ceiling. 77 inches lands squarely in the 35° golden zone.',
      },
      {
        room: 'Compact Condo Living Room',
        distanceLabel: '2.15 m (7.1 ft)',
        resultA: '37.0° HFOV (Near-THX Sweet Spot)',
        resultB: '43.3° HFOV (Aggressive Front-Row)',
        winner: '65-Inch TV',
        reason: 'At 7.1 feet, 65 inches delivers 37° immersion with zero subtitle strain, whereas 77 inches pushes beyond the 40° THX ceiling.',
      },
      {
        room: 'Open-Plan Kitchen + Living Room',
        distanceLabel: '3.10 m (10.2 ft)',
        resultA: '26.1° HFOV (Small)',
        resultB: '30.8° HFOV (Meets SMPTE 30°)',
        winner: '77-Inch TV (or 85-Inch)',
        reason: 'At 10.2 feet, 65 inches feels tiny; 77 inches restores reference 30° cinema framing and legible sports scoreboards.',
      },
    ],
    picks: [
      {
        partnerSlug: 'lg-g4-oled',
        name: 'LG G4 77" MLA OLED',
        role: 'Best 77" All-Around Flagship',
        priceBand: '$3,299–$3,799',
        whyBuy: 'Combines 2,534 sq in of zero-bloom OLED contrast with a flush gallery mount and 5-year panel coverage.',
        skipIf: 'Skip if your sofa is closer than 2.15 m (7.0 ft) or your room exceeds 500 lux direct glare.',
      },
      {
        partnerSlug: 'samsung-s95d',
        name: 'Samsung S95D 77" Matte QD-OLED',
        role: 'Best 77" Bright-Room OLED',
        priceBand: '$3,399–$3,899',
        whyBuy: 'Matte anti-glare finish keeps a 170.5 cm dark panel from turning into a mirror opposite large patio doors.',
        skipIf: 'Skip if you watch primarily in a pitch-dark home theater where glossy MLA black depth edges ahead.',
      },
    ],
    faqs: [
      {
        question: 'Why does 65 to 77 inches add +40.3% area when 77 is only 12 inches bigger?',
        answer:
          'Screen area increases proportionally to the square of diagonal length: (77 / 65)² = 1.4033, which equals exactly +40.3% more physical glass surface (2,534 sq in vs 1,805 sq in).',
      },
      {
        question: 'Is a 77-inch TV worth $1,000 more than a 65-inch OLED?',
        answer:
          'At seating distances of 2.6 m (8.5 ft) or farther, yes. You pay almost the exact same price per square inch ($1.30 vs $1.27) while gaining true 34° to 40° cinema immersion that no picture-mode tweak on a 65-inch panel can replicate.',
      },
      {
        question: 'How tall should my TV stand be for a 77-inch TV?',
        answer:
          'Keep your console between 40 cm and 50 cm (16 to 20 in) tall. A 77-inch panel is 95.9 cm (37.7 in) high, so a taller 75 cm dresser pushes screen center 25 cm above eye level and causes neck strain.',
      },
    ],
  },
  {
    slug: '77-vs-85-inch-tv',
    kind: 'size',
    title: '77-Inch vs 85-Inch TV: +21.9% Area & Distance Math (2026)',
    shortTitle: '77" vs 85" TV',
    metaDescription:
      'Optical and panel-tech battle between 77-inch OLED and 85-inch Mini-LED TVs: +21.9% area math, 10 ft crossover rule, weight, and skip criteria.',
    labelA: '77-Inch (OLED Class)',
    labelB: '85-Inch (Mini-LED Class)',
    diagA: 77,
    diagB: 85,
    areaGainPct: 21.9,
    priceAUsd: 3299,
    priceBUsd: 3999,
    pricePerSqInA: 1.3,
    pricePerSqInB: 1.3,
    crossoverFt: 10.0,
    crossoverM: 3.05,
    crossoverRule: 'Seated eyes past 3.05 m (10.0 ft) or ambient light > 350 lux → Buy 85-inch Mini-LED.',
    studioUrl: '/?size=85&dist=3.2',
    uniqueIntro:
      'Going from 77 inches to 85 inches yields +21.9% more area (3,087 sq in vs 2,534 sq in), roughly half the percentage leap of 65 → 77 inches (+40.3%). Because 77-inch flagships are predominantly OLED while 85-inch flagships are predominantly high-brightness Mini-LED (83-inch OLEDs sit in between), this choice is a geometric AND panel-technology trade-off governed by the 3.05 m (10.0 ft) and 350-lux thresholds.',
    decisiveVerdict:
      'Under 3.05 m (10.0 ft) in a light-controlled room, choose the 77-inch OLED: infinite per-pixel contrast and 178° viewing angles beat a +21.9% area bump. Past 3.05 m (10.0 ft), or in sunny great rooms above 350 lux, buy the 85-inch Mini-LED for 2,200+ nit daylight punch and 35°+ cinema framing.',
    whoShouldSkipA: [
      'Skip 77 inches if your sofa sits 3.2 m (10.5 ft) or farther away: HFOV drops below 30° SMPTE and 4K acuity fades past 2.97 m (9.8 ft).',
      'Skip 77-inch glossy OLED if your great room has unshaded floor-to-ceiling windows pushing 400+ lux across daytime sports.',
      'Skip 77 inches if your feature wall spans 4.5 m (15 ft) wide and swallows a 170.5 cm frame.',
    ],
    whoShouldSkipB: [
      'Skip 85 inches if your apartment lift, doorway, or stairwell cannot clear a 205 cm × 125 cm boxed carton weighing 62 kg.',
      'Skip 85-inch VA Mini-LED if your wide sectional seats family members 35°+ off-center where VA contrast and saturation wash out.',
      'Skip 85 inches if you sit closer than 2.55 m (8.4 ft): HFOV exceeds 40.5° and 1080p streaming artifacts become obvious.',
    ],
    specRows: [
      { metric: 'Panel Width × Height', valueA: '170.5 × 95.9 cm (67.1 × 37.7 in)', valueB: '188.2 × 105.8 cm (74.1 × 41.7 in)', delta: '+17.7 cm width' },
      { metric: 'Active Screen Area', valueA: '2,534 sq in (1.63 m²)', valueB: '3,087 sq in (1.99 m²)', delta: '+21.9% area' },
      { metric: 'THX 40° Cinema Distance', valueA: '2.34 m (7.7 ft)', valueB: '2.59 m (8.5 ft)', delta: '+0.25 m (+0.8 ft)' },
      { metric: 'SMPTE 30° Reference Distance', valueA: '3.18 m (10.4 ft)', valueB: '3.51 m (11.5 ft)', delta: '+0.33 m (+1.1 ft)' },
      { metric: 'Max 4K Acuity Limit (32°)', valueA: '2.97 m (9.8 ft)', valueB: '3.28 m (10.8 ft)', delta: '+0.31 m (+1.0 ft)' },
      { metric: 'Typical Chassis Weight', valueA: '34.0 kg (75.0 lb)', valueB: '46.5 kg (102.5 lb)', delta: '+12.5 kg (+27.5 lb)' },
      { metric: 'Sustained Fullscreen White (APL)', valueA: '240–320 nits (OLED)', valueB: '750–950 nits (Mini-LED)', delta: '+3× bright-room punch' },
    ],
    scenarios: [
      {
        room: 'Dedicated Dim Cinema Room',
        distanceLabel: '2.75 m (9.0 ft)',
        resultA: '34.5° HFOV + Infinite Black',
        resultB: '37.8° HFOV + Minor Subtitle Halo',
        winner: '77-Inch OLED',
        reason: 'In <20 lux rooms, zero blooming around bright objects on black starfields matters far more than a 3.3° HFOV difference.',
      },
      {
        room: 'Bright Open-Plan Great Room',
        distanceLabel: '3.35 m (11.0 ft)',
        resultA: '28.5° HFOV + ABL Dimming on Snow/Hockey',
        resultB: '31.4° HFOV + 850-nit Fullscreen Brightness',
        winner: '85-Inch Mini-LED',
        reason: 'At 11 feet, 85 inches preserves SMPTE 30° framing while overpowering 400-lux daylight reflections effortlessly.',
      },
      {
        room: 'Wide U-Shaped Sectional Living Room',
        distanceLabel: '2.90 m (9.5 ft)',
        resultA: '32.8° HFOV + Perfect 60° Off-Axis Color',
        resultB: '36.0° HFOV + Off-Axis VA Contrast Drop',
        winner: '77-Inch OLED',
        reason: 'Side-seat viewers sitting 35° off-center see intact shadow detail on OLED rather than raised gray blacks.',
      },
    ],
    picks: [
      {
        partnerSlug: 'sony-bravia-xr',
        name: 'Sony BRAVIA 9 85" Mini-LED',
        role: 'Best 85" Daylight Flagship',
        priceBand: '$3,999–$4,499',
        whyBuy: 'Industry-leading local dimming precision and 2,800-nit HDR highlights across a full 1.99 m² display.',
        skipIf: 'Skip if your viewing room is a blackout home theater where a 77" OLED delivers deeper micro-contrast.',
      },
      {
        partnerSlug: 'lg-g4-oled',
        name: 'LG G4 77" MLA OLED',
        role: 'Best 77" Reference Cinema Pick',
        priceBand: '$3,299–$3,799',
        whyBuy: 'Zero local-dimming haloing, instant 0.1 ms pixel response, and wall-hugging industrial design.',
        skipIf: 'Skip if seated eyes sit farther than 3.1 m (10.2 ft) in a sun-drenched room.',
      },
    ],
    faqs: [
      {
        question: 'Is 85 inches noticeably bigger than 77 inches?',
        answer:
          'Yes, by +21.9% in screen area (3,087 sq in vs 2,534 sq in) and +17.7 cm (7.0 in) in width. That jump is meaningful past 3.0 m (10 ft), though smaller than the +40.3% leap from 65 to 77 inches.',
      },
      {
        question: 'Why are 85-inch TVs mostly Mini-LED while 77-inch flagships are OLED?',
        answer:
          'Mother-glass cutting efficiency on Gen 8.5 OLED fabrication yields 77-inch and 83-inch panels economically, whereas Gen 10.5 LCD/Mini-LED lines cut 85-inch and 98-inch sheets with minimal glass waste.',
      },
      {
        question: 'How heavy is an 85-inch TV for drywall mounting?',
        answer:
          'Expect 42 to 52 kg (93 to 115 lb) without the stand. Always lag-bolt a heavy-duty UL-listed 400 × 400 mount directly into at least two solid wood studs.',
      },
    ],
  },
  {
    slug: 'oled-vs-miniled-bright-room',
    kind: 'panel',
    title: 'OLED vs Mini-LED in a Bright Room: 2026 Lux, Reflection & Contrast Test',
    shortTitle: 'OLED vs Mini-LED',
    metaDescription:
      'Decisive bright-room comparison of OLED vs Mini-LED TVs with exact ambient lux cutoffs (150 vs 400+ lux), fullscreen nits, matte coatings, and skip rules.',
    labelA: 'Flagship OLED (MLA / Matte QD)',
    labelB: 'Flagship Mini-LED (VA + High-Zone)',
    priceAUsd: 3299,
    priceBUsd: 3499,
    crossoverFt: 10.0,
    crossoverM: 3.05,
    crossoverRule: 'Direct sun / ambient light > 400 lux at screen → Buy Mini-LED (or Matte QD-OLED). Below 250 lux → Buy OLED.',
    studioUrl: '/?size=77&dist=2.7',
    uniqueIntro:
      'Old advice claimed OLED fails in any room with a window. In 2026, that blanket claim is obsolete: MLA OLED reaches 1,450 nits peak and Matte QD-OLED scatters specular reflections down to <0.8% direct mirror glare. Yet physics still enforces a hard brightness boundary: once ambient room light exceeds 400 lux with direct sun patches on the glass, flagship Mini-LED’s 800-nit sustained fullscreen output beats OLED’s 260-nit ABL ceiling by 3×.',
    decisiveVerdict:
      'Measure your room at peak afternoon light with a free phone lux meter facing the screen. Under 250 lux (curtains, indirect light, evening viewing): buy MLA OLED. Between 250 and 450 lux with side windows: buy Matte QD-OLED (Samsung S95D) or flagship Mini-LED. Above 450 lux with direct sun hitting the wall: buy Mini-LED (Sony BRAVIA 9) exclusively.',
    whoShouldSkipA: [
      'Skip glossy OLED if unshaded south or west windows bounce direct sunlight (>450 lux) onto the screen during daytime news, sports, or remote work.',
      'Skip QD-OLED without a matte coating in sunlit rooms: lacking a front polarizer causes ambient light to lift black levels to a faint magenta-gray tint.',
      'Skip OLED if you leave static stock tickers, bright news chyrons, or desktop taskbars displayed 8+ hours daily.',
    ],
    whoShouldSkipB: [
      'Skip Mini-LED if 75%+ of your viewing happens at night below 30 lux: even 2,000+ dimming zones cannot eliminate subtle blooming on white subtitles and starfields.',
      'Skip VA-panel Mini-LED if wide living-room seating puts viewers 35°+ off-axis: contrast ratio falls by 50% to 70% compared to OLED’s 178° uniformity.',
      'Skip budget Mini-LEDs with fewer than 500 dimming zones: large halo blocks look worse than mid-tier OLED in mixed lighting.',
    ],
    specRows: [
      { metric: 'Sustained Fullscreen White (100% APL)', valueA: '240–320 nits (ABL-limited)', valueB: '750–950 nits (No aggressive ABL)', delta: 'Mini-LED +3× brighter' },
      { metric: '10% HDR Peak Highlight Luminance', valueA: '1,400–1,650 nits (MLA / QD)', valueB: '2,200–2,800 nits (Flagship)', delta: 'Mini-LED +65% peak' },
      { metric: 'Dark-Room Native Contrast (<20 lux)', valueA: 'Infinite (0.000 nit black)', valueB: '45,000:1 to 120,000:1 (Zoned)', delta: 'OLED absolute win' },
      { metric: 'Off-Axis Color & Contrast at 40°', valueA: '96% intact (Self-emissive)', valueB: '45–65% contrast retention (VA)', delta: 'OLED decisive win' },
      { metric: 'Specular Glare Handling (400 lux)', valueA: 'Glossy mirror (WOLED) / Diffused (Matte QD)', valueB: 'Semi-gloss anti-reflective + high APL', delta: 'Matte QD / Mini-LED win' },
      { metric: 'Pixel Response Time (Motion Blur)', valueA: '0.1 ms instantaneous', valueB: '4.5–7.5 ms LCD transition', delta: 'OLED 45× faster' },
      { metric: 'Burn-In Risk (Static News/HUD 8h/day)', valueA: 'Low-to-Moderate over 3–5 years', valueB: 'Zero permanent organic wear', delta: 'Mini-LED zero risk' },
    ],
    scenarios: [
      {
        room: 'Sunroom / Floor-to-Ceiling South Windows',
        distanceLabel: '650 lux daytime · 3.1 m (10.2 ft)',
        resultA: 'ABL dims bright sports turf; glossy mirror glare',
        resultB: '850-nit fullscreen cuts straight through daylight',
        winner: 'Mini-LED (Sony BRAVIA 9)',
        reason: 'Above 450 lux, sheer sustained fullscreen luminance dominates perceptual contrast over dark-room black depth.',
      },
      {
        room: 'Bright Modern Loft with Indirect Daylight',
        distanceLabel: '280 lux daytime · 2.6 m (8.5 ft)',
        resultA: 'Matte QD-OLED removes mirror reflections cleanly',
        resultB: 'Bright, but wider sofa ends lose VA contrast',
        winner: 'Matte QD-OLED (Samsung S95D)',
        reason: 'Between 200 and 400 lux without direct sunbeams on glass, matte optical dispersion preserves OLED depth without mirror reflections.',
      },
      {
        room: 'Evening Cinema & Gaming Living Room',
        distanceLabel: '15 lux evening · 2.4 m (7.9 ft)',
        resultA: 'Zero blooming, 0.1 ms gaming clarity, infinite contrast',
        resultB: 'Visible haloing on white credits and dark sci-fi scenes',
        winner: 'MLA OLED (LG G4)',
        reason: 'Once lamps dim below 50 lux, per-pixel emission produces unmistakable three-dimensional contrast no backlight array matches.',
      },
    ],
    picks: [
      {
        partnerSlug: 'sony-bravia-xr',
        name: 'Sony BRAVIA 9 Mini-LED',
        role: '450+ Lux Bright-Room Champion',
        priceBand: '$2,499–$4,499',
        whyBuy: 'Sustains 850+ nits fullscreen and 2,800-nit peaks with aggressive XR local dimming that crushes daytime glare.',
        skipIf: 'Skip if 80% of your watching is dark-room cinema or wide off-axis seating.',
      },
      {
        partnerSlug: 'samsung-s95d',
        name: 'Samsung S95D Matte QD-OLED',
        role: '200–400 Lux Zero-Reflection OLED',
        priceBand: '$1,899–$3,899',
        whyBuy: 'Only flagship OLED engineered to break up mirror-like window and lamp reflections across bright rooms.',
        skipIf: 'Skip if you sit in a blackout cave where glossy MLA OLED black floors look deeper under ambient stray light.',
      },
      {
        partnerSlug: 'lg-g4-oled',
        name: 'LG G4 MLA OLED',
        role: 'Sub-250 Lux Cinema Reference',
        priceBand: '$1,799–$3,799',
        whyBuy: 'Brightest glossy WOLED polarizer retains ink-black screens even under moderate living-room lamps.',
        skipIf: 'Skip if direct afternoon sun hits the screen face unshaded.',
      },
    ],
    faqs: [
      {
        question: 'How many lux is considered a "bright room" for TV selection?',
        answer:
          'A blackout theater is 0–15 lux. A dimmed evening living room is 20–80 lux. Indirect daytime indoor light is 150–350 lux. Rooms with large unshaded windows or direct sun patches reach 450–1,200+ lux, where Mini-LED clearly outperforms glossy OLED.',
      },
      {
        question: 'Does a matte OLED coating ruin contrast in the dark?',
        answer:
          'In a pitch-black room (<10 lux), matte coatings retain true 0.000-nit OLED blacks because there is no ambient light to scatter. The slight gray lift only appears when a bright lamp shines directly onto the matte surface.',
      },
      {
        question: 'Why does OLED look dimmer on hockey, skiing, or news broadcasts?',
        answer:
          'Automatic Brightness Limiter (ABL) protects organic pixels from overheating when >50% of the screen is bright white, throttling OLED to 240–320 nits while flagship Mini-LED holds 750–950 nits fullscreen.',
      },
    ],
  },
];

export const GUIDES: GuideArticle[] = [
  {
    slug: 'thx-40-vs-smpte-30-viewing-angle',
    category: 'Optical Standards',
    readMinutes: 6,
    updatedDate: '2026-04-10',
    title: 'THX 40° vs SMPTE 30° Viewing Angle: Exact Formula & Table',
    metaDescription:
      'Exact optical geometry of THX 40° vs SMPTE 30° horizontal field of view using HFOV = 2 × arctan(W / 2D), with millimeter room tables and skip rules.',
    frontProof:
      'Every TV viewing distance claim reduces to one trigonometric equation: HFOV = 2 × arctan(W / 2D), where W is active panel width (0.8716 × diagonal for 16:9) and D is eye-to-glass distance. THX specifies a 40° cinema target (D = 1.20 × diagonal); SMPTE EG 18-1994 specifies a 30° minimum reference (D = 1.63 × diagonal).',
    formulaBar: 'HFOV = 2 × arctan(W / 2D)  ·  THX 40° = 1.20 × diag  ·  SMPTE 30° = 1.63 × diag',
    studioUrl: '/?size=77&dist=2.34',
    relatedCompareSlug: '65-vs-77-inch-tv',
    sections: [
      {
        heading: 'The Exact Optical Formula Behind Cinema Immersion',
        paragraphs:
          [
            'Retail sales charts multiply TV diagonal by arbitrary numbers like 1.5 or 2.5 without explaining what changes on your retina. Visual immersion is controlled solely by Horizontal Field of View (HFOV): the angle subtended by the left and right screen edges at the bridge of your nose. Because a 16:9 display has an exact width-to-diagonal ratio of 16 / √337 = 0.87158, two rooms with identical HFOV deliver identical perceived screen size regardless of whether one uses a 55-inch panel at 1.67 m or a 98-inch panel at 2.98 m.',
            'At 40° HFOV (the THX cinema sweet spot), the picture fills your central macular vision plus enough near-peripheral field to trigger cinematic presence without forcing neck rotation. At 30° HFOV (the SMPTE minimum standard), the image remains clear for broadcast news, sports, and casual living-room multitasking, yet 2.39:1 widescreen films begin to lose theatrical scale.',
          ],
        codeBlock: `// Exact 16:9 Horizontal Field of View (degrees)
W_cm   = diagonal_in * 0.8715755 * 2.54
HFOV   = 2 * atan(W_cm / (2 * distance_cm)) * (180 / PI)

// Exact Distance for Target HFOV (meters)
D_THX_40   = W_cm / (2 * tan(20°)) / 100  // = 1.197 × diagonal_in (in inches)
D_SMPTE_30 = W_cm / (2 * tan(15°)) / 100  // = 1.626 × diagonal_in (in inches)`,
      },
      {
        heading: '2026 Verified Benchmark Table: 55" Through 98" Displays',
        paragraphs: [
          'The table below lists verified 2026 optical distances for every major 16:9 television size. Note that the 35° mixed-use midpoint sits cleanly between SMPTE 30° and THX 40° and represents the most durable living-room target for households splitting time between 4K Dolby Vision films, live sports, and console gaming.',
        ],
        table: {
          caption: 'Exact 16:9 TV Viewing Distances by Optical Standard (2026)',
          headers: ['TV Size', 'Panel Width', 'THX 40° Cinema', '35° Mixed Target', 'SMPTE 30° Floor', '4K Acuity Cap (32°)'],
          rows: [
            ['55-inch', '121.8 cm (47.9 in)', '1.67 m (5.5 ft)', '1.93 m (6.3 ft)', '2.27 m (7.5 ft)', '2.12 m (7.0 ft)'],
            ['65-inch', '143.9 cm (56.6 in)', '1.98 m (6.5 ft)', '2.28 m (7.5 ft)', '2.69 m (8.8 ft)', '2.51 m (8.2 ft)'],
            ['77-inch', '170.5 cm (67.1 in)', '2.34 m (7.7 ft)', '2.70 m (8.9 ft)', '3.18 m (10.4 ft)', '2.97 m (9.8 ft)'],
            ['85-inch', '188.2 cm (74.1 in)', '2.59 m (8.5 ft)', '2.98 m (9.8 ft)', '3.51 m (11.5 ft)', '3.28 m (10.8 ft)'],
            ['98-inch', '217.0 cm (85.4 in)', '2.98 m (9.8 ft)', '3.44 m (11.3 ft)', '4.05 m (13.3 ft)', '3.78 m (12.4 ft)'],
          ],
        },
      },
      {
        heading: 'Why 2.39:1 Widescreen Movies Punish 30° SMPTE Setups',
        paragraphs: [
          'A 16:9 television has a 1.78:1 aspect ratio, whereas roughly 70% of major theatrical films are mastered in 2.39:1 Cinemascope. Black letterbox bars immediately remove 25.5% of your active vertical height. On a 65-inch panel (80.9 cm tall), a 2.39:1 movie shrinks to 60.2 cm tall. Viewed from the SMPTE 30° distance of 2.69 m (8.8 ft), your vertical field of view collapses to just 12.8°.',
          'Moving closer to the 40° THX distance (or upgrading from 65 inches to 77 inches at the same 2.7 m sofa line) restores 17.0° of vertical film height. That single geometric shift explains why movie enthusiasts rate the jump from 30° to 38°–40° higher than upgrading from a $1,500 TV to a $4,500 TV of the same diagonal.',
        ],
        bullets: [
          'Pick 38°–42° HFOV if 60%+ of your hours go to 4K HDR movies, prestige dramas, and immersive single-player console games.',
          'Pick 32°–36° HFOV if your room mixes daytime news, 720p/1080p broadcast sports, subtitles, and cinema.',
          'Never drop below 28° HFOV on a primary TV purchase: you pay for a 4K panel while receiving sub-1080p visual detail.',
        ],
      },
    ],
    whoShouldSkipTitle: 'Who Should Skip the 40° THX Cinema Target',
    whoShouldSkip: [
      'Skip 40° THX if 70%+ of your viewing is compressed 720p cable sports or daytime talk shows: sitting at 1.20× diagonal magnifies MPEG macro-blocking and motion judder; stay near 32°–34° HFOV.',
      'Skip 40° THX if you suffer from motion sickness in first-person games or handheld-camera films: wide peripheral motion triggers vestibulo-ocular fatigue past 38°.',
      'Skip 40° THX if your seating arrangement forces neck tilt above 15° (such as above a tall fireplace): close proximity plus high mounting compounds cervical strain.',
    ],
    picks: [
      {
        partnerSlug: 'lg-g4-oled',
        name: 'LG G4 77" MLA OLED',
        role: 'Built for 36°–40° THX Immersion',
        priceBand: '$3,299–$3,799',
        whyBuy: 'Pixel-perfect 4K contrast stays razor clean at 2.34 m (7.7 ft) with zero backlight blooming around subtitles.',
        skipIf: 'Skip if seated eyes sit farther than 3.2 m (10.5 ft) where an 85-inch Mini-LED keeps HFOV above 32°.',
      },
      {
        partnerSlug: 'sanus-mount',
        name: 'Sanus Low-Profile Fixed / Tilt Mount',
        role: 'Reclaim 15–20 cm of Viewing Distance',
        priceBand: '$99–$199',
        whyBuy: 'Pulling a TV flush to the wall removes tabletop stand depth so close sofas hit exact 38°–40° HFOV cleanly.',
        skipIf: 'Skip if your sofa is already farther than 3.0 m and you want the screen closer, not recessed back.',
      },
    ],
    faqs: [
      {
        question: 'Is THX 40° too close for everyday television watching?',
        answer:
          'On native 4K streaming or Blu-ray content, 40° HFOV feels effortless after two evenings of adaptation. For compressed cable news and sports, 34°–36° HFOV (about 1.35× to 1.45× diagonal) offers a cleaner balance.',
      },
      {
        question: 'What is the maximum safe HFOV before eye strain begins?',
        answer:
          'Avoid exceeding 45° HFOV for couch viewing. Above 45° (closer than 1.05× screen diagonal), reading corner subtitles or sports score bugs requires physical head rotation.',
      },
      {
        question: 'Should I measure viewing distance from the wall or from the TV glass?',
        answer:
          'Measure from the viewer’s eyes (headrest position, not front sofa edge) straight to the front glass surface. A tabletop stand moves the glass 20–30 cm closer than a flush wall mount.',
      },
    ],
  },
  {
    slug: '4k-visual-acuity-distance-myth',
    category: 'Human Vision Physics',
    readMinutes: 6,
    updatedDate: '2026-04-10',
    title: '4K Visual Acuity Distance Myth: 60 PPD Snellen Math (2026)',
    metaDescription:
      'Why 20/20 human eyes lose 4K-over-1080p resolution past 1.52× screen diagonal, calculated via 60 PPD arcminute acuity math and real HDR contrast gains.',
    frontProof:
      'Human 20/20 Snellen acuity resolves 1 arcminute per line pair (60 pixels per degree, or 60 PPD). On a 3840 × 2160 4K screen, full pixel-level resolution requires 64° HFOV (0.70× diagonal), while the hard upper ceiling where 4K retains ANY sharpness advantage over 1080p is 32° HFOV (1.52× diagonal: 8.2 ft on 65", 9.8 ft on 77").',
    formulaBar: 'PPD = 3840 / HFOV  ·  Full 4K Limit = 60 PPD (64°)  ·  4K vs 1080p Cutoff = 120 PPD (32°)',
    studioUrl: '/?size=65&dist=2.5',
    relatedCompareSlug: '55-vs-65-inch-tv',
    sections: [
      {
        heading: 'The 1-Arcminute Rule: Calculating Exact Pixels Per Degree (PPD)',
        paragraphs: [
          'The human fovea with 20/20 vision resolves 60 cycles (alternating black and white lines) per visual degree, equivalent to 1 arcminute per pixel pitch for crisp detail recognition. Divide 3,840 horizontal pixels by your viewing HFOV to obtain exact Pixels Per Degree (PPD). When PPD equals 60, individual 4K pixels reach the threshold of human optical resolution. When PPD climbs past 120 (at 32° HFOV), even 1080p pixels shrink to 1 arcminute, meaning a 20/20 observer literally cannot resolve extra spatial pixels from 4K.',
          'This single equation exposes two widespread myths at once. Myth #1: "You can see 4K sharpness on a 55-inch TV from 10 feet away." False — at 10 feet (3.05 m), a 55-inch screen sits at 22.6° HFOV and 170 PPD, far beyond both 4K and 1080p acuity limits. Myth #2: "Therefore 4K TVs are pointless past 9 feet." Also false — because modern 4K streams carry 10-bit Wide Color Gamut (DCI-P3), Dolby Vision/HDR10 high dynamic range, and 3× higher HEVC bitrates that remain glaringly visible even at 15 feet.',
        ],
        codeBlock: `// 4K Horizontal Pixels Per Degree (PPD)
PPD_4K = 3840 / HFOV_deg

// Acuity Zones (20/20 Vision)
PPD < 60   (HFOV > 64°) : Visible pixel structure (too close for TV)
PPD 60-95  (HFOV 40-64°): Full 4K micro-detail resolved (THX cinema zone)
PPD 96-120 (HFOV 32-40°): Partial 4K sharpness gain over 1080p
PPD > 120  (HFOV < 32°) : Zero spatial resolution gain over 1080p (HDR/WCG still visible)`,
      },
      {
        heading: 'Exact 4K Acuity Distance Table (Full Benefit vs Zero-Gain Cutoff)',
        paragraphs: [
          'Use the worked optical table below to check whether your living room actually unlocks 4K spatial sharpness or relies purely on HDR contrast and color volume.',
        ],
        table: {
          caption: '2026 4K vs 1080p & 8K Visual Acuity Distance Cutoffs (20/20 Vision)',
          headers: ['Screen Size', 'Full 60 PPD 4K Peak', 'THX 40° (96 PPD)', '4K vs 1080p Cutoff (32°)', '8K Acuity Cutoff (64°)'],
          rows: [
            ['55-inch', '0.97 m (3.2 ft)', '1.67 m (5.5 ft)', '2.12 m (7.0 ft)', '0.97 m (3.2 ft)'],
            ['65-inch', '1.15 m (3.8 ft)', '1.98 m (6.5 ft)', '2.51 m (8.2 ft)', '1.15 m (3.8 ft)'],
            ['77-inch', '1.36 m (4.5 ft)', '2.34 m (7.7 ft)', '2.97 m (9.8 ft)', '1.36 m (4.5 ft)'],
            ['85-inch', '1.51 m (4.9 ft)', '2.59 m (8.5 ft)', '3.28 m (10.8 ft)', '1.51 m (4.9 ft)'],
            ['98-inch', '1.74 m (5.7 ft)', '2.98 m (9.8 ft)', '3.78 m (12.4 ft)', '1.74 m (5.7 ft)'],
          ],
        },
      },
      {
        heading: 'Why 8K TVs Fail Human Optics Under 98 Inches',
        paragraphs: [
          'Apply the identical Snellen formula to an 8K display (7,680 horizontal pixels). To resolve any spatial sharpness beyond 4K on a 65-inch 8K television, your eyes must sit closer than 1.15 m (3.8 ft), creating a 64° HFOV where you cannot view the whole picture without swinging your head left and right. Even on an 85-inch 8K panel, 4K vs 8K acuity ends at 1.51 m (4.9 ft).',
          'Put your hardware dollars into panel contrast (MLA OLED or high-zone Mini-LED), screen size (+40% area from 65" to 77"), and calibrated HDR tone mapping rather than paying a $2,000+ surcharge for 8K pixels invisible from every living-room couch.',
        ],
        bullets: [
          'Prioritize screen size first until your HFOV reaches at least 34°–38°.',
          'Prioritize contrast and peak HDR brightness second (OLED infinite blacks or 2,000-nit Mini-LED): dynamic range stays visible at any distance.',
          'Ignore 8K resolution claims on every consumer screen under 100 inches.',
        ],
      },
    ],
    whoShouldSkipTitle: 'Who Should Skip Chasing 60 PPD Ultra-Close Seating',
    whoShouldSkip: [
      'Skip sitting at the strict 60 PPD distance (1.15 m on a 65" TV): at 64° HFOV it functions like a wraparound flight simulator, not a comfortable couch layout.',
      'Skip paying extra for 8K televisions under 98 inches: zero native 8K movie catalog exists and human foveal optics cannot distinguish 8K from 4K past 1.5 m.',
      'Skip cheap "4K" TVs with 250-nit SDR panels just for the 4K badge: a dim low-contrast 4K panel looks dramatically flatter than a bright HDR flagship at normal 9-foot viewing distances.',
    ],
    picks: [
      {
        partnerSlug: 'lg-g4-oled',
        name: 'LG G4 MLA OLED (65" / 77")',
        role: 'Maximum Perceived Sharpness via Infinite Micro-Contrast',
        priceBand: '$2,399–$3,799',
        whyBuy: 'Per-pixel contrast boosts MTF acutance so 4K textures look visibly crisper at 90–105 PPD than lower-contrast LCDs.',
        skipIf: 'Skip if your viewing distance exceeds 3.1 m (10.2 ft) without upgrading to 83" or 85".',
      },
      {
        partnerSlug: 'sony-bravia-xr',
        name: 'Sony BRAVIA 9 Mini-LED',
        role: 'Best 4K Upscaling & Daylight Acuity',
        priceBand: '$2,499–$4,499',
        whyBuy: 'XR Clear Image reconstruction cleans up 1080p sports and streaming feeds on 75" and 85" screens.',
        skipIf: 'Skip if your room stays below 50 lux where OLED micro-contrast wins decisively.',
      },
    ],
    faqs: [
      {
        question: 'Can you see 4K on a 65-inch TV from 10 feet away?',
        answer:
          'No for pure spatial pixel sharpness: at 10 ft (3.05 m), a 65-inch TV sits at 26.6° HFOV (144 PPD), past the 8.2 ft 4K acuity cutoff. You still see 4K HDR brightness and wider 10-bit colors, but upgrading to 77 or 85 inches is required to see real 4K detail.',
      },
      {
        question: 'Does 20/15 vision change the 4K viewing distance?',
        answer:
          'Yes. Observers with sharper-than-average 20/15 vision resolve roughly 0.75 arcminutes (80 PPD), extending the 4K vs 1080p cutoff outward by 33% (to 10.9 ft on 65" and 13.0 ft on 77").',
      },
      {
        question: 'Why does 4K look sharper than 1080p even past the acuity distance?',
        answer:
          'Streaming services encode 4K tiers at 15–25 Mbps HEVC with 10-bit HDR, whereas 1080p tiers often starve at 3–5 Mbps H.264. Your eye is noticing cleaner compression and higher contrast, not individual pixels.',
      },
    ],
  },
  {
    slug: 'bright-living-room-oled-reflection-test',
    category: 'Room Optics & Glare',
    readMinutes: 6,
    updatedDate: '2026-04-10',
    title: 'Bright Room OLED Reflection Test: 2026 Lux & Glare Math',
    metaDescription:
      'Quantitative bright-room TV selection using measured lux tiers (20, 150, 350, 600+ lux), specular reflectance %, MLA WOLED vs Matte QD-OLED vs Mini-LED.',
    frontProof:
      'Effective living-room contrast equals (Peak White + Reflected Light) / (Black Floor + Reflected Light). A glossy screen reflecting 4.0% of a 600-lux window injects 7.6 nits of glare onto the glass, collapsing an infinite OLED black floor to a 105:1 real-world contrast ratio unless you control reflectance (<1%) or exceed 800-nit fullscreen luminance.',
    formulaBar: 'Real Contrast = (L_white + L_glare) / (L_black + L_glare)  ·  Danger Zone > 400 lux direct sun',
    studioUrl: '/?size=77&dist=2.7',
    relatedCompareSlug: 'oled-vs-miniled-bright-room',
    sections: [
      {
        heading: 'How Ambient Lux Destroys Paper Contrast Ratios',
        paragraphs: [
          'Dark-room spec sheets quote infinite contrast on OLED and 100,000:1 on Mini-LED, yet living-room contrast collapses the instant room light hits the glass. Every television panel reflects a fixed percentage of incident room illumination back into your eyes, either as mirror-sharp specular glare (glossy glass) or spread across a wide diffuse haze (matte coatings).',
          'Do the exact math: if a bright sunlit wall behind your couch reflects 300 cd/m² onto a glossy screen with 1.2% specular reflectance, the panel bounces 3.6 nits of stray white light straight over dark movie shadows. Now divide a 260-nit OLED fullscreen white scene by 3.6 nits: your real perceived contrast drops to 72:1. On an 850-nit fullscreen Mini-LED with identical reflectance, contrast jumps to 236:1 — more than 3× cleaner visibility during sunlit afternoon broadcasts.',
        ],
        codeBlock: `// Effective Ambient Contrast Ratio
L_glare = Incident_Luminance_nits * Surface_Reflectance_pct
CR_real = (Fullscreen_White_nits + L_glare) / (Native_Black_nits + L_glare)

// Worked Example (Bright Sunlit Room, L_glare = 3.6 nits):
// 260-nit OLED ABL scene  -> (260 + 3.6) / 3.6 = 73:1
// 850-nit Mini-LED scene  -> (850 + 3.6) / 3.6 = 237:1 (3.2x higher punch)`,
      },
      {
        heading: '2026 Four-Tier Ambient Lux Decision Matrix',
        paragraphs: [
          'Before ordering a $2,500+ display, stand at your sofa at 2:00 PM with a free smartphone lux meter pointed toward the TV wall. Match your peak reading directly to the four verified tiers below.',
        ],
        table: {
          caption: 'TV Panel Selection by Measured Room Illuminance (2026)',
          headers: ['Measured Room Lux', 'Lighting Environment', 'Winning Panel Tech', 'Target Fullscreen Nits', 'Optical Reason'],
          rows: [
            ['0–50 lux', 'Blackout cinema / evening lamps', 'Glossy MLA OLED (LG G4)', '240+ nits', 'Zero glare; infinite per-pixel contrast and zero blooming'],
            ['50–200 lux', 'Shaded living room / north windows', 'MLA OLED or QD-OLED', '280+ nits', 'Front polarizer keeps WOLED blacks crisp under indirect light'],
            ['200–450 lux', 'Bright open room, side windows', 'Matte QD-OLED (S95D) or Mini-LED', '300–750 nits', 'Matte diffusion breaks mirror reflections; Mini-LED boosts APL'],
            ['450–1,200+ lux', 'Direct sunbeams / south patio glass', 'Flagship Mini-LED (BRAVIA 9)', '800–950 nits', 'High sustained luminance overpowers direct specular reflections'],
          ],
        },
      },
      {
        heading: 'Window Placement Fixes Worth More Than $1,000 of Panel Upgrades',
        paragraphs: [
          'Light obeys the law of reflection (angle of incidence equals angle of reflection). A window positioned directly opposite the television bounces straight into your eyes, turning even a $4,000 flagship into a vanity mirror. Rotating the seating axis 90° so windows sit perpendicular to the TV cuts direct specular reflection by 70% to 85% for $0.',
          'When room architecture locks the TV opposite a patio door, combine two structural fixes: add 5% openness solar roller shades (cuts 800 lux down to 140 lux while preserving outside views) and choose either a Matte QD-OLED or a high-luminance Mini-LED with a wide-angle anti-reflection layer.',
        ],
        bullets: [
          'Never tilt a TV upward toward recessed ceiling downlights: downward tilt of 5°–8° reflects dark carpet instead of bright ceiling fixtures.',
          'Install 6500K D65 bias lighting behind the TV at 5–10 nits in evening rooms to improve perceived black depth and reduce pupil fatigue.',
          'Avoid placing glossy OLED screens in direct sunbeams: prolonged UV and infrared heat on organic pixels accelerates uneven thermal wear.',
        ],
      },
    ],
    whoShouldSkipTitle: 'Who Should Skip Buying OLED for a Sun-Flooded Room',
    whoShouldSkip: [
      'Skip glossy WOLED if an unshaded glass patio door sits directly behind your sofa and you refuse to pull curtains during weekend afternoon sports.',
      'Skip glossy QD-OLED in bright rooms above 250 lux: without a polarizing filter, ambient light excites quantum dots and turns dark letterbox bars noticeably purple-gray.',
      'Skip cheap edge-lit LCDs marketed as "bright-room TVs" under $900: they peak below 450 nits with poor 4% mirror glass and look worse than mid-tier OLED.',
    ],
    picks: [
      {
        partnerSlug: 'sony-bravia-xr',
        name: 'Sony BRAVIA 9 Mini-LED',
        role: '450+ Lux Direct-Sun Winner',
        priceBand: '$2,499–$4,499',
        whyBuy: '2,800-nit peak and 850-nit sustained fullscreen brightness cut effortlessly through open-plan daylight.',
        skipIf: 'Skip if your viewing happens 80% at night below 30 lux.',
      },
      {
        partnerSlug: 'samsung-s95d',
        name: 'Samsung S95D Matte QD-OLED',
        role: '200–450 Lux Anti-Glare OLED Winner',
        priceBand: '$1,899–$3,899',
        whyBuy: 'Glare Free etched optical layer erases sharp window and chandelier reflections across 55", 65", and 77" sizes.',
        skipIf: 'Skip if your room has direct midday sunlight hitting the screen face for hours.',
      },
    ],
    faqs: [
      {
        question: 'Can direct sunlight damage an OLED television?',
        answer:
          'Yes. Direct sunbeams heat the organic emitter layer unevenly and can leave temporary or permanent bright bands after pixel-refresh cycles. Use solar shades or buy a Mini-LED if sunlight physically strikes the screen.',
      },
      {
        question: 'Is a matte TV coating always better in a bright room?',
        answer:
          'Matte finishes eliminate recognizable mirror shapes (windows, lamps, faces), which dramatically reduces distraction. However, bright direct light still raises overall black haze, so rooms above 450 lux still need high Mini-LED brightness.',
      },
      {
        question: 'Does a 5-degree downward wall-mount tilt reduce glare?',
        answer:
          'Yes, when overhead pendant lights or high clerestory windows cause the reflection. Tilting 5° downward redirects the specular reflection angle toward your floor rug instead of your seated eyes.',
      },
    ],
  },
  {
    slug: 'ultrawide-desk-depth-ergonomics',
    category: 'Desk & Near-Field Optics',
    readMinutes: 6,
    updatedDate: '2026-04-10',
    title: 'Ultrawide & 42-Inch OLED Desk Depth Ergonomics (2026)',
    metaDescription:
      'Exact desk-depth math for 34-in, 38-in, 49-in ultrawide, and 42-in 4K OLED monitors: minimum cm depth, PPD clarity, and skip rules.',
    frontProof:
      'Near-field desk ergonomics cap comfortable horizontal viewing at 50° to 55° HFOV (above 60°, peripheral neck rotation causes trapezius strain) and demand at least 100 PPI / 55 PPD for crisp subpixel text. A 42-inch 16:9 OLED (93.0 cm wide) requires at least 85 cm (33.5 in) eye-to-glass distance — failing on standard 60 cm (24 in) desks.',
    formulaBar: 'Desk HFOV ≤ 55°  ·  42" OLED min eye dist = 85 cm  ·  34" 21:9 min eye dist = 70 cm',
    studioUrl: '/?size=55&dist=1.67',
    relatedCompareSlug: '55-vs-65-inch-tv',
    sections: [
      {
        heading: 'Why 60 cm Desks Break 42-Inch OLED & 49-Inch Super-Ultrawide Setups',
        paragraphs: [
          'Standard home-office desks measure 60 cm (23.6 in) deep. Subtract 12 cm for monitor stand depth and 5 cm of front desk overhang, and your eyes sit roughly 58 to 65 cm from the glass. Plug a 42-inch 16:9 OLED (93.0 cm wide) into HFOV = 2 × arctan(93 / 120): you get a massive 75.5° HFOV and a low 50.8 PPD. Every time you glance from the top-left menu bar to the bottom-right dock, both your neck and eyes sweep across a full cinema front row.',
          'By contrast, increasing desk depth to 80 cm (31.5 in) and wall-mounting or clamp-arming the display pushes eye distance to 85–90 cm. On a 42-inch 4K OLED, 90 cm brings HFOV down to 54.6° and raises clarity to 70.3 PPD, crossing comfortably above the 60 PPD Snellen text threshold.',
        ],
        codeBlock: `// Near-Field Desk HFOV & Text Clarity Check
// 42" 4K OLED (W = 93.0 cm, 3840 px):
//   At 60 cm eye dist -> HFOV = 75.5° | PPD = 50.8 (FAIL: neck strain + visible pixels)
//   At 85 cm eye dist -> HFOV = 57.4° | PPD = 66.9 (PASS: minimum viable depth)
//   At 95 cm eye dist -> HFOV = 52.2° | PPD = 73.6 (OPTIMAL: crisp text + full frame)

// 34" 21:9 Ultrawide (W = 79.7 cm, 3440 px):
//   At 70 cm eye dist -> HFOV = 59.3° | PPD = 58.0 (PASS with 1800R curve)`,
      },
      {
        heading: '2026 Verified Desk-Depth & Monitor Geometry Table',
        paragraphs: [
          'Check your physical desktop depth against the measured eye-distance minimums below before ordering a large-format display or desk-mounted OLED television.',
        ],
        table: {
          caption: 'Minimum Desk Depth & Viewing Distance by Large Desk Display (2026)',
          headers: ['Display Format', 'Active Width × Height', 'Pixel Density (PPI)', 'Min Eye Distance', 'Min Desk Depth', 'HFOV @ Min Dist'],
          rows: [
            ['27" 16:9 4K', '59.7 × 33.6 cm (23.5 × 13.2 in)', '163 PPI', '55 cm (21.7 in)', '60 cm (24 in)', '57.0° (67 PPD)'],
            ['32" 16:9 4K', '70.8 × 39.8 cm (27.9 × 15.7 in)', '138 PPI', '65 cm (25.6 in)', '70 cm (28 in)', '57.2° (67 PPD)'],
            ['34" 21:9 3440×1440', '79.7 × 33.4 cm (31.4 × 13.1 in)', '110 PPI', '70 cm (27.6 in)', '70 cm (28 in)', '59.3° (58 PPD)'],
            ['38" 21:9 3840×1600', '88.0 × 36.7 cm (34.6 × 14.4 in)', '111 PPI', '78 cm (30.7 in)', '75 cm (30 in)', '58.9° (65 PPD)'],
            ['42" 16:9 4K OLED TV', '93.0 × 52.3 cm (36.6 × 20.6 in)', '105 PPI', '85 cm (33.5 in)', '80 cm (31.5 in) + Arm', '57.4° (67 PPD)'],
            ['49" 32:9 5120×1440', '119.3 × 33.6 cm (47.0 × 13.2 in)', '109 PPI', '80 cm (31.5 in)', '80 cm (31.5 in, 1000R)', '73.4° (curved sweep)'],
          ],
        },
      },
      {
        heading: 'Vertical Ergonomics: Why 42-Inch Panels Strain Your Neck Before Your Eyes',
        paragraphs: [
          'Horizontal width gets all the attention, yet vertical height breaks most 42-inch TV-as-monitor builds. A 34-inch ultrawide is only 33.4 cm tall, letting your eyes align naturally with the top third of the screen while keeping a neutral downward gaze of 10° to 15°. A 42-inch 16:9 OLED stands 52.3 cm tall — 57% taller.',
          'To prevent cervical extension on a 42-inch desk display, mount the bottom bezel no higher than 6 to 8 cm above the desktop surface (using a low VESA clamp arm or wall mount) so the top border stays within +5° of seated eye level.',
        ],
        bullets: [
          'Align your seated eye line with the top 25%–33% of a desk monitor (unlike living-room TVs, where eye line targets the exact 50% vertical center).',
          'Require 1000R–1800R curvature on any desk display wider than 85 cm viewed closer than 75 cm to keep focal plane distance uniform across corners.',
          'Set Windows/macOS UI scaling to 125%–150% on 42-inch 4K OLEDs (105 PPI) so WRGB or triangular QD-OLED subpixel text fringing disappears.',
        ],
      },
    ],
    whoShouldSkipTitle: 'Who Should Skip Using a 42-Inch or 48-Inch OLED TV as a Desk Monitor',
    whoShouldSkip: [
      'Skip a 42-inch OLED on any desk shallower than 75 cm (30 in) unless you wall-mount the TV behind the desk or pull your chair back on a keyboard tray.',
      'Skip 42-inch OLEDs for 9-hour daily Excel, legal drafting, or code-only work: 105 PPI non-RGB subpixel layouts render softer text than a 32-inch 4K IPS (138 PPI) and invite static-UI burn-in.',
      'Skip flat 48-inch or 55-inch TVs on desks entirely: at 107 cm to 122 cm wide, edge-to-center focal distance varies by 22%, causing rapid ocular accommodation fatigue.',
    ],
    picks: [
      {
        partnerSlug: 'sanus-mount',
        name: 'Sanus Low-Profile Wall Mount (Behind-Desk Setup)',
        role: 'Reclaim 18 cm of Desk Depth Instantly',
        priceBand: '$99–$159',
        whyBuy: 'Moving a 42-inch or 48-inch screen off its desktop feet onto the rear wall recovers 15 to 20 cm of critical optical eye distance.',
        skipIf: 'Skip wall mounting if you use a motorized sit-stand desk that moves vertically throughout the day.',
      },
      {
        partnerSlug: 'samsung-s95d',
        name: 'Samsung S95D Matte QD-OLED (Near-Field Study TV)',
        role: 'Glare-Free Secondary Study & Sim Rig Display',
        priceBand: '$1,899–$2,299',
        whyBuy: 'Matte surface kills overhead desk-lamp reflections when mounted 1.5 m back for sim racing or studio playback.',
        skipIf: 'Skip placing a 55-inch screen directly on a desktop surface under 1.4 m away.',
      },
    ],
    faqs: [
      {
        question: 'Is a 30-inch (76 cm) deep desk enough for a 42-inch OLED TV?',
        answer:
          'Barely — only if you mount the 42-inch display on a clamp arm or rear wall mount so the glass sits flush with the back edge of the desk, giving you ~85 cm of eye distance. With stock feet on the desk, 76 cm feels too close.',
      },
      {
        question: 'What is the ideal desk depth for a 34-inch ultrawide monitor?',
        answer:
          'A 70 to 75 cm (28 to 30 in) deep desk hits the exact optical sweet spot for a 34-inch 21:9 monitor, placing eyes at 70–75 cm for 55°–59° HFOV and comfortable corner readability.',
      },
      {
        question: 'Why does a 42-inch 4K TV have lower text clarity than a 32-inch 4K monitor?',
        answer:
          'Both pack 3840 × 2160 pixels, so spreading those pixels across 42 inches drops pixel density from 138 PPI down to 105 PPI. Sitting 25 cm farther back equalizes angular PPD, restoring crispness.',
      },
    ],
  },
];

export function getSizeBySlug(slug: string): TvSizeSpec | undefined {
  return TV_SIZES.find((s) => s.slug === slug);
}

export function getComparisonBySlug(slug: string): TvComparisonSpec | undefined {
  return COMPARISONS.find((c) => c.slug === slug);
}

export function getGuideBySlug(slug: string): GuideArticle | undefined {
  return GUIDES.find((g) => g.slug === slug);
}
