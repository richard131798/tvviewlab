import { SITE } from '../config/site';
import { TV_SIZES, type HardwarePick, type FaqItem } from '../data/tv-specs';

export type SiteLang = 'en' | 'ja' | 'de';
export type LocalizedLang = 'ja' | 'de';

export interface HreflangLink {
  lang: 'en' | 'ja' | 'de' | 'x-default';
  href: string;
}

function normalizeCanonicalPath(path: string): string {
  const clean = String(path || '/').trim();
  if (!clean || clean === '/') return '/';
  const withLead = clean.startsWith('/') ? clean : `/${clean}`;
  return withLead.endsWith('/') ? withLead : `${withLead}/`;
}

export function buildCanonicalUrl(path: string): string {
  const base = SITE.url.replace(/\/+$/, '');
  return `${base}${normalizeCanonicalPath(path)}`;
}

/**
 * Returns exact 4-tag bidirectional hreflang array (en, ja, de, x-default -> EN)
 * using canonical HTTPS trailing-slash URLs.
 */
export function buildHreflang(enPath: string, jaPath: string, dePath: string): HreflangLink[] {
  const enHref = buildCanonicalUrl(enPath);
  const jaHref = buildCanonicalUrl(jaPath);
  const deHref = buildCanonicalUrl(dePath);
  return [
    { lang: 'en', href: enHref },
    { lang: 'ja', href: jaHref },
    { lang: 'de', href: deHref },
    { lang: 'x-default', href: enHref },
  ];
}

export interface LayoutLocaleCopy {
  brandSub: string;
  homeAria: string;
  navAria: string;
  footerNavAria: string;
  langSwitchAria: string;
  primaryNav: [string, string][];
  mobileExtraLinks: [string, string][];
  menuLabel: string;
  menuAria: string;
  themeAria: string;
  themeLight: string;
  themeNoir: string;
  footerSub: string;
  footerLinks: [string, string][];
  disclosure: string;
  copyrightSuffix: string;
  nextStepsLabel: string;
  nextStepsContinue: string;
  nextStepsOpen: string;
  defaultNextSteps: { href: string; label: string; title: string; desc: string }[];
}

export const LAYOUT_COPY: Record<SiteLang, LayoutLocaleCopy> = {
  en: {
    brandSub: 'Optical Distance Lab · 1:1',
    homeAria: `${SITE.name} Home`,
    navAria: 'Primary',
    footerNavAria: 'Footer',
    langSwitchAria: 'Language selection',
    primaryNav: [
      ['Studio', '/'],
      ['Sizes', '/sizes/'],
      ['Compare', '/compare/'],
      ['Wall Mount', '/wall-mount-height/'],
      ['Guides', '/guides/'],
    ],
    mobileExtraLinks: [
      ['Desk Monitors', '/monitor-distance/'],
      ['Embed Widget', '/editor/'],
      ['About', '/about/'],
    ],
    menuLabel: 'Menu',
    menuAria: 'Open navigation menu',
    themeAria: 'Toggle Stone and Noir gallery lighting',
    themeLight: 'Stone',
    themeNoir: 'Noir',
    footerSub: 'SMPTE EG-18 · THX 40° · 4K Acuity',
    footerLinks: [
      ['Sizes', '/sizes/'],
      ['Compare', '/compare/'],
      ['Wall Mount', '/wall-mount-height/'],
      ['Monitors', '/monitor-distance/'],
      ['Guides', '/guides/'],
      ['Embed', '/editor/'],
      ['About', '/about/'],
      ['Contact', '/contact/'],
      ['Privacy', '/privacy/'],
      ['Terms', '/terms/'],
      ['Refund', '/refund/'],
    ],
    disclosure:
      'TVViewLab is reader-supported. When you buy through curated hardware links, we may earn an affiliate commission at no extra cost to you.',
    copyrightSuffix: '100% Browser-Local',
    nextStepsLabel: 'Recommended Next Steps',
    nextStepsContinue: `Continue on ${SITE.name}`,
    nextStepsOpen: 'Open →',
    defaultNextSteps: [
      {
        href: '/',
        label: 'Interactive Tool',
        title: 'Open 1:1 Studio',
        desc: SITE.tagline,
      },
      {
        href: '/sizes/',
        label: 'Size Matrix',
        title: '55" to 98" Distance Charts',
        desc: 'Compare exact millimeter dimensions, THX 40° and SMPTE 30° viewing distances.',
      },
      {
        href: '/wall-mount-height/',
        label: 'Ergonomics',
        title: 'Wall-Mount Height Calculator',
        desc: 'Calculate seated eye-level center height, VESA bolt offset, and tilt limits.',
      },
    ],
  },
  ja: {
    brandSub: '1:1 光学視聴距離ラボ',
    homeAria: `${SITE.name} 日本語トップ`,
    navAria: 'メインナビゲーション',
    footerNavAria: 'フッターナビゲーション',
    langSwitchAria: '言語切り替え',
    primaryNav: [
      ['シミュレーター', '/ja/'],
      ['サイズ一覧', '/ja/sizes/'],
      ['壁掛け高さ', '/ja/wall-mount-height/'],
      ['モニター距離', '/ja/monitor-distance/'],
    ],
    mobileExtraLinks: [
      ['55型・65型・77型一覧', '/ja/sizes/'],
      ['壁掛け高さ計算', '/ja/wall-mount-height/'],
      ['PCモニター距離', '/ja/monitor-distance/'],
      ['English Studio', '/'],
    ],
    menuLabel: 'メニュー',
    menuAria: 'ナビゲーションメニューを開く',
    themeAria: 'ライトとノワール表示を切り替え',
    themeLight: 'ライト',
    themeNoir: 'ノワール',
    footerSub: 'SMPTE 30° · THX 40° · 4K視力基準',
    footerLinks: [
      ['トップ', '/ja/'],
      ['サイズ一覧', '/ja/sizes/'],
      ['55型', '/ja/sizes/55-inch/'],
      ['65型', '/ja/sizes/65-inch/'],
      ['77型', '/ja/sizes/77-inch/'],
      ['85型', '/ja/sizes/85-inch/'],
      ['98型', '/ja/sizes/98-inch/'],
      ['壁掛け高さ', '/ja/wall-mount-height/'],
      ['モニター距離', '/ja/monitor-distance/'],
      ['サイト情報', '/about/'],
      ['プライバシー', '/privacy/'],
    ],
    disclosure:
      'TVViewLabは読者の皆さまに支えられています。掲載リンク経由で製品をご購入いただいた場合、追加費用なしで提携収益を得ることがあります。',
    copyrightSuffix: 'ブラウザ完結・計測無料',
    nextStepsLabel: '次におすすめの計測ツール',
    nextStepsContinue: `${SITE.name} 日本語版`,
    nextStepsOpen: '開く →',
    defaultNextSteps: [
      {
        href: '/ja/',
        label: '1:1 シミュレーター',
        title: 'テレビ視聴距離・サイズ診断',
        desc: '6畳〜12畳リビングの視聴距離から、THX 40°・SMPTE 30°基準で最適なインチ数を算出します。',
      },
      {
        href: '/ja/wall-mount-height/',
        label: 'エルゴノミクス',
        title: 'テレビ壁掛け高さ計算ツール',
        desc: 'ソファ座面からの目線中央・下端クリアランス・VESA金具ボルト高さをcm単位で計算します。',
      },
      {
        href: '/ja/monitor-distance/',
        label: 'デスク環境',
        title: 'PCモニター・ウルトラワイド距離計算',
        desc: '奥行50〜100cmのデスクで24〜49インチ画面の視野角とPPI鮮明度を検証できます。',
      },
    ],
  },
  de: {
    brandSub: '1:1 Optisches Distanz-Labor',
    homeAria: `${SITE.name} Startseite Deutsch`,
    navAria: 'Hauptnavigation',
    footerNavAria: 'Fußzeilennavigation',
    langSwitchAria: 'Sprachauswahl',
    primaryNav: [
      ['Simulator', '/de/'],
      ['TV-Größen', '/de/sizes/'],
      ['Wandhalterung', '/de/wall-mount-height/'],
      ['Monitor-Abstand', '/de/monitor-distance/'],
    ],
    mobileExtraLinks: [
      ['Alle TV-Größen (55–98 Zoll)', '/de/sizes/'],
      ['Wandhalterung Höhe', '/de/wall-mount-height/'],
      ['Schreibtisch-Monitor', '/de/monitor-distance/'],
      ['English Studio', '/'],
    ],
    menuLabel: 'Menü',
    menuAria: 'Navigationsmenü öffnen',
    themeAria: 'Zwischen Hell- und Noir-Ansicht wechseln',
    themeLight: 'Hell',
    themeNoir: 'Noir',
    footerSub: 'SMPTE 30° · THX 40° · 4K-Sehschärfe',
    footerLinks: [
      ['Simulator', '/de/'],
      ['TV-Größen', '/de/sizes/'],
      ['55 Zoll', '/de/sizes/55-inch/'],
      ['65 Zoll', '/de/sizes/65-inch/'],
      ['77 Zoll', '/de/sizes/77-inch/'],
      ['85 Zoll', '/de/sizes/85-inch/'],
      ['98 Zoll', '/de/sizes/98-inch/'],
      ['Wandhalterung', '/de/wall-mount-height/'],
      ['Monitor-Abstand', '/de/monitor-distance/'],
      ['Über uns', '/about/'],
      ['Datenschutz', '/privacy/'],
    ],
    disclosure:
      'TVViewLab wird durch Leser unterstützt. Wenn Sie über kuratierte Hardware-Links kaufen, erhalten wir ggf. eine Provision ohne Mehrkosten für Sie.',
    copyrightSuffix: '100% lokal im Browser',
    nextStepsLabel: 'Empfohlene nächste Schritte',
    nextStepsContinue: `Weiter auf ${SITE.name}`,
    nextStepsOpen: 'Öffnen →',
    defaultNextSteps: [
      {
        href: '/de/',
        label: '1:1 Simulator',
        title: 'TV-Sitzabstand-Rechner öffnen',
        desc: 'Berechnen Sie Sichtfeld, THX-40°-Kinoabstand und 4K-Auflösungsgrenze direkt in Metern und Zentimetern.',
      },
      {
        href: '/de/wall-mount-height/',
        label: 'Ergonomie',
        title: 'Wandhalterung-Höhe berechnen',
        desc: 'Ermitteln Sie exakte Bildmitte auf Augenhöhe, VESA-Bohrhöhe und Nackenneigung in Grad.',
      },
      {
        href: '/de/monitor-distance/',
        label: 'Arbeitsplatz',
        title: 'Monitor-Sitzabstand-Rechner',
        desc: 'Prüfen Sie Tischtiefe, Pixeldichte (PPI/PPD) und Blickwinkel für 24- bis 49-Zoll-Monitore.',
      },
    ],
  },
};

export interface LocalizedSizeContent {
  slug: string;
  diagonal: number;
  shortName: string;
  pageTitle: string;
  metaDescription: string;
  h1: string;
  tatamiNote?: string;
  roomBandLabel: string;
  uniqueIntro: string;
  roomVerdict: string;
  skipHeading: string;
  whoShouldSkip: string[];
  bestModels: HardwarePick[];
  faqs: FaqItem[];
}

export const LOCALIZED_SIZES: Record<LocalizedLang, Record<string, LocalizedSizeContent>> = {
  ja: {
    '55-inch': {
      slug: '55-inch',
      diagonal: 55,
      shortName: '55型（55インチ）',
      pageTitle: '55型テレビの最適視聴距離と寸法｜6畳・8畳の目安',
      metaDescription:
        '55型（55インチ）4Kテレビの正確な寸法（121.8×68.5cm）、THX映画館基準1.67m、SMPTE標準2.27m、4K解像限界2.12m、壁掛け高さと購入を避けるべき部屋条件を解説。',
      h1: '55型（55インチ）4Kテレビの最適視聴距離と実寸ガイド',
      tatamiNote: '6畳〜8畳リビング・寝室向け',
      roomBandLabel: '6畳〜8畳（視聴距離 1.5〜2.2m）',
      uniqueIntro:
        '55型（55インチ）の16:9画面は幅121.8cm×高さ68.5cm、有効表示面積0.83㎡です。水平視野角の計算式 HFOV = 2 × arctan(W / 2D) に基づくと、THX映画館基準（視野角40°）は1.67m、SMPTE標準（視野角30°）は2.27mとなります。20/20視力で4KとフルHDの精細差を識別できる上限は2.12mのため、日本の6畳〜8畳のワンルームや寝室、書斎の近距離視聴に最適なサイズです。',
      roomVerdict:
        'ソファから画面までの距離が1.5m〜2.2m、または設置壁面の横幅が140cm未満の部屋では55型が最適解となります。一方、視聴距離が2.4mを超える10畳以上のリビングでは水平視野角が28.5°未満まで狭まり、4Kの高精細さと映画の迫力を活かしきれません。',
      skipHeading: '55型を避けるべき部屋・購入前の注意点',
      whoShouldSkip: [
        '視聴距離が2.4m以上ある10畳・12畳リビングには不向きです。視野角が28.5°を切り、4Kの解像度メリットが消失するため65型以上をご検討ください。',
        'テレビボード幅が165cm以上確保でき、予算に3〜5万円の余裕がある場合は、表示面積が+39.7%広がる65型へのステップアップが費用対効果に優れます。',
        '南向きの大きな掃き出し窓があり昼間の照度が400ルクスを超える部屋では、反射防止層のない光沢有機ELモデルを選ぶと映り込みが強くなります。',
      ],
      bestModels: [
        {
          partnerSlug: 'lg-g4-oled',
          name: 'LG G4 55型 MLA有機ELテレビ',
          role: '暗室シネマ・壁密着ギャラリー設置向け',
          priceBand: '約24〜30万円クラス',
          whyBuy: 'マイクロレンズアレイ（MLA）による高輝度HDRと隙間ゼロの純正壁掛け対応に加え、HDMI 2.1（4K/144Hz）を4系統備えます。',
          skipIf: 'テレビ台への据え置き設置で別売スタンドを追加購入したくない場合はご注意ください。',
        },
        {
          partnerSlug: 'samsung-s95d',
          name: 'Samsung S95D 55型 マットQD-OLED',
          role: '明るい寝室・書斎の低反射モデル',
          priceBand: '約26〜32万円クラス',
          whyBuy: '反射防止マット加工が室内照明や窓の映り込みを拡散しつつ、量子ドット有機ELの広い色域を保ちます。',
          skipIf: '完全な暗室で光沢パネル特有の引き締まった黒表現を最優先される場合は不向きです。',
        },
        {
          partnerSlug: 'sanus-mount',
          name: 'Sanus 薄型・チルト対応VESA壁掛け金具',
          role: 'VESA 300×200mm 高剛性アンカー',
          priceBand: '約1.5〜2.4万円クラス',
          whyBuy: '設置後の微細な水平調整機構を備え、目線中央105〜106cmの正確な壁掛け設置を安定して支えます。',
          skipIf: '間柱（スタッド）位置が大きくずれており、左右スライドや首振りアームが必要な場合は別機種をお選びください。',
        },
      ],
      faqs: [
        {
          question: '55型4Kテレビの最適な視聴距離は何メートルですか？',
          answer:
            '映画館並みの没入感を得るTHX基準（視野角40°）では1.67m、テレビ番組やスポーツ中心のSMPTE標準（視野角30°）では2.27mです。4Kの精細感をしっかり体感するには1.67m〜2.12mの範囲が理想です。',
        },
        {
          question: '6畳の部屋に55型テレビは大きすぎますか？',
          answer:
            '視聴距離を1.65m〜2.0m確保できる配置であれば、6畳間でも55型は大きすぎません。視野角34°〜40°の4K最適ゾーンに入り、字幕も首を振らずに読めます。1.4m未満しか離れられない場合は48〜50型が安全です。',
        },
        {
          question: '55型テレビに合うテレビボードの幅は何cm以上が必要ですか？',
          answer:
            '55型の本体幅は約121.8cmです。左右に各10cm以上の余白と接触保護を確保するため、幅142cm以上（理想は150〜160cm）、高さ40〜50cmのローボードが視覚バランスに優れます。',
        },
        {
          question: '55型テレビを壁掛けする際の適切な高さは何cmですか？',
          answer:
            'ソファに座った際の目線高さ（平均105〜106cm）に画面中央を合わせます。55型の画面高は68.5cmのため、テレビ下端は床から約71.8cm、上端は約140.3cmが首に負担のかからない基準位置です。',
        },
      ],
    },
    '65-inch': {
      slug: '65-inch',
      diagonal: 65,
      shortName: '65型（65インチ）',
      pageTitle: '65型テレビの最適視聴距離と寸法｜8畳・10畳の目安',
      metaDescription:
        '65型（65インチ）4Kテレビの実寸（143.9×80.9cm）、THX映画館基準1.98m、SMPTE標準2.69m、4K解像限界2.51m、壁掛け高さと65型を避けるべき部屋を解説。',
      h1: '65型（65インチ）4Kテレビの最適視聴距離と実寸ガイド',
      tatamiNote: '8畳〜10畳リビングの標準サイズ',
      roomBandLabel: '8畳〜10畳（視聴距離 1.95〜2.65m）',
      uniqueIntro:
        '65型（65インチ）の16:9画面は幅143.9cm×高さ80.9cm、画面面積は1.16㎡で、55型から一気に+39.7%拡大します。HFOV = 2 × arctan(W / 2D) の光学計算では、THX映画館基準（視野角40°）が1.98m、SMPTE標準（視野角30°）が2.69m、4Kの解像度優位を識別できる上限が2.51mです。日本のマンションにおける8畳〜10畳リビングの基準サイズと言えます。',
      roomVerdict:
        '視聴距離が1.95m〜2.65mに収まる8畳〜10畳リビングでは、65型が設置性と没入感のバランスに最も優れます。ただし視聴距離が2.75mを超える12畳以上の空間では視野角が30°を下回り、シネスコ映画（2.39:1）で上下黒帯が入ると画面が小さく感じ始めます。',
      skipHeading: '65型を避けるべき部屋・購入前の注意点',
      whoShouldSkip: [
        'ソファから壁まで2.75m以上ある広いリビングでは、65型の視野角が29.3°まで低下し4K解像限界（2.51m）も超えます。最初から77型を選ぶ方が後悔を防げます。',
        '2.39:1のシネスコ映画を中心に2.6m以上で視聴する場合、上下黒帯を除いた映像の有効高さは60.2cmにとどまります。',
        '石膏ボード用アンカーのみでの壁掛けは厳禁です。本体重量約23.5kgに金具重量が加わるため、必ず下地補強合板または2本以上の間柱へ固定してください。',
      ],
      bestModels: [
        {
          partnerSlug: 'lg-g4-oled',
          name: 'LG G4 65型 MLA有機ELテレビ',
          role: '暗室・混合照明の万能フラッグシップ',
          priceBand: '約34〜42万円クラス',
          whyBuy: '奥行24mmのフラット筐体で壁面と一体化し、高輝度HDRと完全な黒表現を両立します。',
          skipIf: '午後の直射日光が遮光カーテンなしで画面に直接当たる環境（500ルクス超）では反射対策が必要です。',
        },
        {
          partnerSlug: 'sony-bravia-xr',
          name: 'Sony BRAVIA 9 / XR 65型 Mini-LED',
          role: '日当たりの良いリビング向け高輝度モデル',
          priceBand: '約36〜45万円クラス',
          whyBuy: '高密度Mini-LEDによる圧倒的なピーク輝度とXR映像処理で、昼間の地デジ・スポーツ観戦でも鮮明です。',
          skipIf: 'L字ソファの端など正面から30°以上斜めに座ることが多い場合は、広視野角な有機ELが有利です。',
        },
        {
          partnerSlug: 'sonos-arc-ultra',
          name: 'Sonos Arc Ultra サウンドバー',
          role: '幅117.8cm・65型と調和する音響設計',
          priceBand: '約15万円クラス',
          whyBuy: '65型（幅143.9cm）の下に美しく収まる横幅と高さ7.5cmの薄型設計で、目線高さを圧迫せずDolby Atmosを実現します。',
          skipIf: 'すでにAVアンプとフロントスピーカー構成を導入済みの場合は不要です。',
        },
      ],
      faqs: [
        {
          question: '65型テレビの視聴距離は2メートルや2.5メートルでちょうど良いですか？',
          answer:
            'はい、まさに最適です。2.0mで水平視野角39.6°（THX映画館基準）、2.5mで32.1°（4K解像限界内）となり、映画鑑賞から普段のテレビ視聴まで最も快適に楽しめます。',
        },
        {
          question: '8畳・10畳のリビングなら55型と65型のどちらを選ぶべきですか？',
          answer:
            '視聴距離が2.2m以上かつ壁面幅に165cm以上の余裕があるなら、迷わず65型をおすすめします。対角は10インチ差でも画面面積は+39.7%大きく、1インチあたりの満足度が大きく向上します。',
        },
        {
          question: '65型テレビの壁掛け高さ（目線中央）は何cmが理想ですか？',
          answer:
            '座面から目の高さが105〜106cmの場合、画面中央を106cmに合わせます。65型の縦寸は80.9cmなので、テレビ下端は床から約65.5cm、上端は約146.5cmになります。',
        },
        {
          question: '65型テレビを置くテレビボードは幅何cm以上が適切ですか？',
          answer:
            '65型の横幅は143.9cmのため、最低でも165cm以上、空間にゆとりを持たせるなら180cm幅・高さ40〜48cmのローボードが最適です。',
        },
      ],
    },
    '77-inch': {
      slug: '77-inch',
      diagonal: 77,
      shortName: '77型（77インチ）',
      pageTitle: '77型テレビの最適視聴距離と寸法｜10畳・12畳の目安',
      metaDescription:
        '77型（77インチ）4K有機ELテレビの実寸（170.5×95.9cm）、THX 40°距離2.34m、SMPTE 30°距離3.18m、4K解像限界2.97m、搬入条件と壁掛け高さを解説。',
      h1: '77型（77インチ）4Kテレビの最適視聴距離と実寸ガイド',
      tatamiNote: '10畳〜12畳リビング・ホームシアター最適解',
      roomBandLabel: '10畳〜12畳（視聴距離 2.3〜3.1m）',
      uniqueIntro:
        '77型（77インチ）の16:9画面は幅170.5cm×高さ95.9cm、有効面積1.63㎡を誇り、65型よりさらに+40.3%広い大画面です。HFOV = 2 × arctan(W / 2D) より、THX映画館基準（視野角40°）は2.34m、SMPTE標準（視野角30°）は3.18m、4K解像限界は2.97mに達します。視聴距離2.4m〜3.0mの戸建て・12畳リビングにおける光学上のスイートスポットです。',
      roomVerdict:
        '視聴距離2.3m〜3.1mを確保できるリビングであれば、77型は自宅を映画館に変える決定的なサイズです。85型ほど搬入経路や重量の制約が厳しくなく、ハイエンド有機ELパネルの選択肢も豊富なため、10〜12畳以上の主役テレビとして最も失敗が少ない選択です。',
      skipHeading: '77型を避けるべき部屋・購入前の注意点',
      whoShouldSkip: [
        'ソファから画面まで2.0m未満しか距離が取れない部屋では視野角が46°を超え、字幕やゲーム画面端を追う際に首や目の疲労が生じます。',
        'テレビボード幅が180cm未満で壁掛け工事もできない賃貸物件では、画面端がボードから大きく張り出して接触・転倒リスクが高まります。',
        '視聴距離が3.35mを超える広い吹き抜けリビングでは77型でも視野角が28.5°未満になるため、85型または98型をご検討ください。',
      ],
      bestModels: [
        {
          partnerSlug: 'lg-g4-oled',
          name: 'LG G4 77型 MLA有機ELテレビ',
          role: 'ホームシアター基準のフラッグシップ有機EL',
          priceBand: '約52〜62万円クラス',
          whyBuy: '1.63㎡の大画面で字幕周囲の白浮き（ブルーミング）が一切起きず、暗室映画鑑賞で圧倒的なコントラストを発揮します。',
          skipIf: '天窓や南側大開口から500ルクス以上の直射光が昼間に当たる場合はマットパネルやMini-LEDが有利です。',
        },
        {
          partnerSlug: 'samsung-s95d',
          name: 'Samsung S95D 77型 マットQD-OLED',
          role: '大窓リビング向け・超低反射有機EL',
          priceBand: '約54〜65万円クラス',
          whyBuy: '幅170.5cmの黒い大画面が昼間に鏡のようになる現象をマット処理で抑え、鮮やかな色彩を維持します。',
          skipIf: '外部接続ボックス（One Connect）の配置スペースをテレビ台内に確保しにくい場合はご確認ください。',
        },
        {
          partnerSlug: 'sanus-mount',
          name: 'Sanus 大型テレビ用 VESA 400×400 壁掛け金具',
          role: '34kgクラスを支える二本間柱・耐荷重設計',
          priceBand: '約2.2〜3.8万円クラス',
          whyBuy: 'UL規格準拠のスチール構造と設置後の微調整機能により、大型77型有機ELを安全に目線位置へ固定できます。',
          skipIf: 'LG G4の純正壁密着ブラケットを使用でき、間柱ピッチが一致する場合は純正品をご活用ください。',
        },
      ],
      faqs: [
        {
          question: '10畳や12畳のリビングで77型テレビは大きすぎませんか？',
          answer:
            '視聴距離が2.4m〜3.0m取れていれば大きすぎません。2.5mで視野角37.6°（THX基準に近い映画館サイズ）、2.8mで33.9°（4K最適帯）となり、数日で自然になじむ迫力ある画面規模です。',
        },
        {
          question: '77型テレビの壁掛け下端高さとテレビボード高さの目安は？',
          answer:
            '目線中央106cmに合わせる場合、画面高95.9cmの77型は下端が床から58.1cmになります。サウンドバーを設置するなら高さ40〜46cmの低めなローボードを組み合わせると視線が上がらず快適です。',
        },
        {
          question: '77型テレビはマンションのエレベーターに入りますか？',
          answer:
            '外箱寸法は平均190×114×23cmです。エレベーターの入口高さと奥行き・対角寸法を事前計測してください。標準的な9人乗りマンションエレベーターの多くは斜め縦入れで搬入可能ですが、廊下の直角クランク幅の確認が必須です。',
        },
        {
          question: '65型から77型にするとどれくらい大きく見えますか？',
          answer:
            '対角は12インチ増ですが面積は二乗で増えるため、画面の面積は+40.3%（1.16㎡ → 1.63㎡）広がります。横幅も26.6cm長くなり、体感の没入感は別次元に向上します。',
        },
      ],
    },
    '85-inch': {
      slug: '85-inch',
      diagonal: 85,
      shortName: '85型（85インチ）',
      pageTitle: '85型テレビの最適視聴距離と寸法｜12畳〜大空間目安',
      metaDescription:
        '85型（85インチ）4Kテレビの実寸（188.2×105.8cm）、THX 40°距離2.59m、SMPTE 30°距離3.51m、4K解像限界3.28m、搬入条件と重量対策を詳解。',
      h1: '85型（85インチ）4Kテレビの最適視聴距離と実寸ガイド',
      tatamiNote: '12畳〜16畳以上の広いリビング向け',
      roomBandLabel: '12畳〜16畳以上（視聴距離 2.6〜3.5m）',
      uniqueIntro:
        '85型（85インチ）の16:9パネルは幅188.2cm×高さ105.8cm、面積1.99㎡（約2㎡）に達し、65型比で+71.0%、77型比でも+21.9%の圧倒的スケールを備えます。HFOV = 2 × arctan(W / 2D) に従うと、THX映画館基準（40°）は2.59m、SMPTE標準（30°）は3.51m、4K解像限界は3.28mとなり、奥行のある戸建てLDKや専用シアタールームに最適です。',
      roomVerdict:
        '視聴距離が2.9m〜3.6mある広いLDKや、明るい日中に高輝度Mini-LEDで迫力ある映像を楽しみたいご家庭には85型が最適です。購入前に必ず玄関ドア・階段踊り場・エレベーターの梱包箱通過寸法（約205×125cm・梱包重量62kg超）を確認してください。',
      skipHeading: '85型を避けるべき部屋・購入前の注意点',
      whoShouldSkip: [
        'エレベーター扉幅が90cm未満、または階段の折り返し天井高が215cm未満の物件では、85型の梱包箱（約205×125cm）が物理的に搬入できません。',
        '視聴距離が2.4m以下の近距離では視野角が42.8°を超え、地デジなどビットレートの低い放送映像の粗さが目立ちます。',
        'ローカルディミング（部分駆動）非搭載の安価なエッジ型85型液晶は、約2㎡の大画面で黒浮きや画面ムラが顕著に出るため避けてください。',
      ],
      bestModels: [
        {
          partnerSlug: 'sony-bravia-xr',
          name: 'Sony BRAVIA 9 85型 Mini-LED',
          role: '明るい大空間リビングの最高峰モデル',
          priceBand: '約65〜78万円クラス',
          whyBuy: '高輝度バックライト制御により約2㎡の画面でもハローを抑え、昼間の大画面スポーツやHDR映画で立体感を描き出します。',
          skipIf: '視聴距離2.6mの完全暗室シアター用途であれば、77型有機ELの方が暗部階調の純度で上回ります。',
        },
        {
          partnerSlug: 'sanus-mount',
          name: 'Sanus 超大型テレビ対応チルト金具（耐荷重68kg）',
          role: '本体46.5kgを支えるワイド壁面プレート',
          priceBand: '約2.8〜4.2万円クラス',
          whyBuy: '複数間柱をまたぐ幅広プレート設計で、85型クラスの重量級筐体でも前傾たわみを防ぎます。',
          skipIf: '補強下地のない軽量鉄骨間仕切り壁への単独設置は避け、事前に壁内補強を行ってください。',
        },
        {
          partnerSlug: 'sonos-arc-ultra',
          name: 'Sonos Arc Ultra + サブウーファー構成',
          role: '幅188cm画面に負けない広音場システム',
          priceBand: '約15万円〜',
          whyBuy: '14ドライバーのDolby Atmos音響が85型の広い映像幅と調和し、セリフの定位感を中央に保ちます。',
          skipIf: '35㎡以上の広いLDKで単体サウンドバーのみ使うと低音量が不足するため、サブウーファー併用を推奨します。',
        },
      ],
      faqs: [
        {
          question: '85型4Kテレビの理想的な視聴距離は何メートルですか？',
          answer:
            '映画重視のTHX 40°で2.59m、普段使い重視のSMPTE 30°で3.51mです。リビングでは3.0m前後（水平視野角34.8°）が4K精細感と快適さの両立に最も優れます。',
        },
        {
          question: '85型テレビを目線高さに壁掛けすると下端は何cmになりますか？',
          answer:
            '画面高が105.8cmあるため、中央を106cmに合わせると下端は床から53.1cmになります。高さ38〜44cmの低床テレビボードと合わせると美しい建築プロポーションになります。',
        },
        {
          question: '同予算なら77型有機ELと85型Mini-LEDのどちらが良いですか？',
          answer:
            '視聴距離3.0m以上、または昼間の外光が300ルクス以上入る明るいリビングなら85型Mini-LEDが優位です。距離2.3〜2.9mで夜の映画鑑賞が中心なら77型有機ELがコントラストと視野角で勝ります。',
        },
        {
          question: '85型テレビを載せるテレビボードの幅は何cm必要ですか？',
          answer:
            '本体幅188.2cmに対し、最低210cm以上（理想は220〜240cm）の耐荷重仕様テレビボードが必要です。',
        },
      ],
    },
    '98-inch': {
      slug: '98-inch',
      diagonal: 98,
      shortName: '98型（98インチ）',
      pageTitle: '98型テレビの最適視聴距離と寸法｜ホームシアター基準',
      metaDescription:
        '98型（98インチ）超大型4Kテレビの寸法（217.0×122.0cm）、THX 40°距離2.98m、SMPTE 30°距離4.05m、VESA 600×400補強要件と搬入チェックを解説。',
      h1: '98型（98インチ）4Kテレビの最適視聴距離と設置基準',
      tatamiNote: '16畳以上・プロジェクター代替シアター向け',
      roomBandLabel: '16畳以上・専用シアター（視聴距離 3.0〜4.1m）',
      uniqueIntro:
        '98型（98インチ）の16:9画面は幅217.0cm×高さ122.0cm、表示面積2.65㎡に達する建築的スケールであり、65型の2.27倍、85型比でも+32.9%の画面面積を誇ります。HFOV = 2 × arctan(W / 2D) に基づくと、THX映画館基準（40°）は2.98m、SMPTE標準（30°）は4.05m、4K解像限界は3.78mです。外光のあるリビングで100インチ級プロジェクターを置き換える有力な選択肢です。',
      roomVerdict:
        '視聴距離3.2m〜4.3mを確保できる大空間リビングや、昼間も照明を落とさずに映画館スケールを楽しみたい空間で98型は圧倒的な威力を発揮します。購入前に梱包箱（約238×142×28cm・約90kg超）の搬入ルートと3本間柱または構造合板下地の確認が絶対条件です。',
      skipHeading: '98型を避けるべき部屋・購入前の注意点',
      whoShouldSkip: [
        '玄関・廊下・階段・エレベーターが約238×142×28cm（重量90kg超）の梱包箱を通せない住宅では搬入不可となります。クレーン搬入費用の事前見積が必要です。',
        '視聴距離が2.9m未満の部屋では視野角が41°を超え、高さ122cmの画面を見上げる姿勢になりやすいため85型以下が快適です。',
        'VESA 600×400mm・耐荷重80kg以上に対応する構造壁（間柱3本または18mm以上構造合板）がない場合、安全に壁掛けできません。',
      ],
      bestModels: [
        {
          partnerSlug: 'sony-bravia-xr',
          name: 'Sony BRAVIA XR 98型 フルアレイ / Mini-LED',
          role: '明るい大空間のプロジェクター代替フラッグシップ',
          priceBand: '約90〜130万円クラス',
          whyBuy: '2.65㎡の超大型画面でもXR超解像処理が地デジや配信動画のブロックノイズを抑え、高い実効コントラストを維持します。',
          skipIf: '完全遮光の専用地下シアターで120インチ以上の音響透過スクリーンを構築したい場合はプロジェクターが適します。',
        },
        {
          partnerSlug: 'sanus-mount',
          name: 'Sanus 98型対応 VESA 600×400 超高耐荷重固定金具',
          role: '本体68kgを3点支持する構造ブラケット',
          priceBand: '約3.8〜5.5万円クラス',
          whyBuy: '幅広いラグボルト配置により68kgの静止荷重を3本の構造柱へ安全に分散します。',
          skipIf: '98型に伸縮式フルモーションアームを使用すると壁面への引き抜きモーメントが過大になるため避けてください。',
        },
        {
          partnerSlug: 'sonos-arc-ultra',
          name: 'Sonos Arc Ultra + サブウーファー＋リアスピーカー',
          role: '40㎡超の大空間向け立体音響セット',
          priceBand: '約15〜35万円クラス',
          whyBuy: '広い水平音場と専用イネーブルドスピーカーにより、視聴距離4mでも大画面に負けない臨場感を構築できます。',
          skipIf: '視聴距離4mの空間でリアスピーカーなしの単体バー運用は音場が遠く感じやすくなります。',
        },
      ],
      faqs: [
        {
          question: '98型テレビの最適な視聴距離は何メートルですか？',
          answer:
            '映画没入のTHX 40°基準で2.98m、標準視聴のSMPTE 30°基準で4.05mです。3.5m前後（視野角34.4°）にソファを配置すると、4Kの精細感と視界全体を包む大迫力を両立できます。',
        },
        {
          question: '98型テレビは2人で壁掛け設置できますか？',
          answer:
            'いいえ、非常に危険です。本体だけで65〜75kg・幅2.17mあるため、必ず大人3〜4名または専門業者の搬入・設置サービスと耐荷重600×400mm金具をご利用ください。',
        },
        {
          question: '98型テレビと100インチ超短焦点レーザープロジェクターはどちらが良いですか？',
          answer:
            '50ルクス以上の外光や間接照明がある通常のリビングでは、98型Mini-LEDテレビの方が実効コントラストで5〜10倍高く、焦点ズレや色あせもなく圧倒的に鮮明です。',
        },
        {
          question: '98型テレビの下端高さとテレビボード幅の目安は？',
          answer:
            '画面中央を目線106cmに合わせると画面高122cmのため下端は床から45cmになります。幅238cm以上・高さ30〜38cmの超低床ボード、または完全壁掛けが推奨されます。',
        },
      ],
    },
  },
  de: {
    '55-inch': {
      slug: '55-inch',
      diagonal: 55,
      shortName: '55 Zoll (139 cm)',
      pageTitle: '55-Zoll-TV Sitzabstand & Maße: THX 40°, SMPTE 30° & 4K',
      metaDescription:
        'Exakte Maße (121,8 × 68,5 cm) & optimaler Sitzabstand für 55-Zoll-4K-TVs: THX 40° (1,67 m), SMPTE 30° (2,27 m), 4K-Grenze (2,12 m) & Kaufberatung.',
      h1: '55-Zoll-Fernseher: Optimaler Sitzabstand & exakte Maße',
      roomBandLabel: 'Kompakte Räume & Schlafzimmer (1,50–2,20 m)',
      uniqueIntro:
        'Ein 55-Zoll-Fernseher im 16:9-Format misst exakt 121,8 × 68,5 cm (0,83 m² aktive Bildfläche). Gemäß der Sichtfeld-Formel HFOV = 2 × arctan(W / 2D) erreicht er die THX-Kino-Empfehlung (40° Sichtfeld) bei 1,67 m, den SMPTE-Standard (30°) bei 2,27 m und die 4K-Auflösungsgrenze gegenüber Full HD bei 2,12 m. Damit eignet sich 55 Zoll präzise für kompakte Stadtwohnungen, Schlafzimmer und Arbeitszimmer mit kurzem Sitzabstand.',
      roomVerdict:
        'Wählen Sie 55 Zoll ausschließlich dann, wenn Ihre Augen zwischen 1,50 m und 2,20 m vom Bildschirm entfernt sind oder Ihre Wandbreite unter 140 cm liegt. Ab 2,40 m Sitzabstand schrumpft ein 55-Zoll-Gerät auf unter 28,5° Sichtfeld und verliert seinen gesamten 4K-Schärfevorteil.',
      skipHeading: 'Wann Sie keinen 55-Zoll-Fernseher kaufen sollten',
      whoShouldSkip: [
        'Verzichten Sie auf 55 Zoll, wenn Ihr Sofa weiter als 2,40 m von der Wand entfernt steht: Unter 28,5° Sichtfeld kann das menschliche Auge 4K nicht mehr von 1080p unterscheiden.',
        'Verzichten Sie auf 55 Zoll, falls Sie mindestens 165 cm Wandbreite und 250–350 € Zusatzbudget haben: Der Sprung auf 65 Zoll liefert sofort +39,7 % mehr Bildfläche.',
        'Verzichten Sie in hellen Südzimmern über 400 Lux auf ein glänzendes Einstiegs-OLED ohne Entspiegelungsschicht, da Fenster sich stark spiegeln.',
      ],
      bestModels: [
        {
          partnerSlug: 'lg-g4-oled',
          name: 'LG G4 55 Zoll MLA OLED',
          role: 'Referenz für dunkle Räume & bündige Wandmontage',
          priceBand: 'ca. 1.700 – 2.100 €',
          whyBuy: 'Micro-Lens-Array-Panel mit bis zu 1.450 Nits Spitzenhelligkeit, flacher Wandhalterung ab Werk und vier HDMI-2.1-Anschlüssen (4K/144 Hz).',
          skipIf: 'Nicht ideal, falls Sie das Gerät ohne separaten Standfuß direkt auf ein schmales Lowboard stellen möchten.',
        },
        {
          partnerSlug: 'samsung-s95d',
          name: 'Samsung S95D 55 Zoll Matt QD-OLED',
          role: 'Entspiegelte Empfehlung für helle Räume',
          priceBand: 'ca. 1.800 – 2.200 €',
          whyBuy: 'Die matte Antireflex-Beschichtung bricht direkte Fenster- und Lampenspiegelungen bei vollem QD-OLED-Farbvolumen.',
          skipIf: 'Verzichten Sie, wenn Sie zu 90 % im stockdunklen Heimkino schauen und eine glänzende Tiefschwarz-Optik bevorzugen.',
        },
        {
          partnerSlug: 'sanus-mount',
          name: 'Sanus Ultra-Flache / Neigbare Wandhalterung',
          role: 'VESA 300 × 200 mm Präzisions-Wandanker',
          priceBand: 'ca. 95 – 150 €',
          whyBuy: 'Feinjustierbare Wasserwaagen-Mechanik sorgt für millimetergenaue Montage auf 105–106 cm Augenhöhe.',
          skipIf: 'Für Eckmontagen oder stark versetzte Wandanker empfiehlt sich stattdessen ein schwenkbarer Vollbewegungsarm.',
        },
      ],
      faqs: [
        {
          question: 'Was ist der optimale Sitzabstand für einen 55-Zoll-4K-Fernseher?',
          answer:
            'Für echtes Kino-Gefühl nach THX (40° Sichtfeld) beträgt der ideale Abstand 1,67 m. Für gemischtes Fernsehen nach SMPTE (30°) liegt die Obergrenze bei 2,27 m. Um 4K-Details gegenüber Full HD klar zu erkennen, sollten Sie nicht weiter als 2,12 m entfernt sitzen.',
        },
        {
          question: 'Wie breit sollte ein Lowboard unter einem 55-Zoll-Fernseher sein?',
          answer:
            'Da ein 55-Zoll-Gerät 121,8 cm breit ist, empfehlen wir ein Lowboard mit mindestens 142 cm Breite (ideal 150–160 cm), damit links und rechts je 10 cm optische Ruhe und Stoßschutz bleiben.',
        },
        {
          question: 'In welcher Höhe sollte ein 55-Zoll-TV an der Wand hängen?',
          answer:
            'Die Bildschirmmitte gehört auf sitzende Augenhöhe von rund 105–106 cm ab Boden. Bei einer Panelhöhe von 68,5 cm liegt die Unterkante damit bei 71,8 cm und die Oberkante bei 140,3 cm.',
        },
        {
          question: 'Ist ein 55-Zoll-Fernseher bei 2,80 m Sitzabstand zu klein?',
          answer:
            'Ja. Bei 2,80 m liefert ein 55-Zoll-Gerät nur noch 24,5° horizontales Sichtfeld — deutlich unter dem SMPTE-Minimum von 30°. Für 2,80 m empfehlen wir zwingend 65 Zoll oder 77 Zoll.',
        },
      ],
    },
    '65-inch': {
      slug: '65-inch',
      diagonal: 65,
      shortName: '65 Zoll (164 cm)',
      pageTitle: '65-Zoll-TV Sitzabstand & Maße: THX 40°, SMPTE 30° & 4K',
      metaDescription:
        'Exakte Maße (143,9 × 80,9 cm) & optimaler Sitzabstand für 65-Zoll-4K-TVs: THX 40° (1,98 m), SMPTE 30° (2,69 m), 4K-Grenze (2,51 m) & Wandhöhe.',
      h1: '65-Zoll-Fernseher: Optimaler Sitzabstand & exakte Maße',
      roomBandLabel: 'Standard-Wohnzimmer (1,95–2,65 m)',
      uniqueIntro:
        'Ein 65-Zoll-Fernseher (164 cm Diagonale) misst exakt 143,9 × 80,9 cm und bietet mit 1,16 m² exakt +39,7 % mehr Bildfläche als ein 55-Zoll-Gerät. Über HFOV = 2 × arctan(W / 2D) liegt die THX-Kino-Empfehlung (40° Sichtfeld) bei 1,98 m, der SMPTE-Standard (30°) bei 2,69 m und die 4K-Auflösungsgrenze bei 2,51 m. Damit bildet 65 Zoll das disziplinierte Standardmaß für europäische Wohnzimmer bis 2,65 m Abstand.',
      roomVerdict:
        'Kaufen Sie 65 Zoll, wenn Ihr realer Augen-zu-Bildschirm-Abstand fest zwischen 1,95 m und 2,65 m liegt. Sobald Sie 2,75 m oder weiter entfernt sitzen, unterschreitet 65 Zoll den SMPTE-30°-Richtwert und wirkt bei 2,39:1-Kinofilmen spürbar zu klein.',
      skipHeading: 'Wann Sie keinen 65-Zoll-Fernseher kaufen sollten',
      whoShouldSkip: [
        'Verzichten Sie auf 65 Zoll ab 2,75 m Sitzabstand: Das horizontale Sichtfeld fällt auf 29,3° und Sie überschreiten die 4K-Auflösungsgrenze von 2,51 m — greifen Sie direkt zu 77 Zoll.',
        'Verzichten Sie auf 65 Zoll, wenn Sie überwiegend 2,39:1-Cinemascope-Filme aus 2,60 m Entfernung sehen: Die schwarzen Balken reduzieren die aktive Bildhöhe auf nur 60,2 cm.',
        'Verzichten Sie auf einfache Gipskarton-Dübel ohne tragfähiges Mauerwerk oder Holzständer: 23,5 kg Eigengewicht plus Hebelarm erfordern Schwerlast-Befestigung.',
      ],
      bestModels: [
        {
          partnerSlug: 'lg-g4-oled',
          name: 'LG G4 65 Zoll MLA OLED',
          role: 'Bester Allround-65-Zöller für Wandmontage',
          priceBand: 'ca. 2.200 – 2.700 €',
          whyBuy: 'Nur 24 mm Bautiefe für bündige Galerie-Montage, starke Spitzenhelligkeit und absolut tiefes OLED-Schwarz ohne Blooming.',
          skipIf: 'Nicht optimal, wenn direkte Nachmittagssonne ungedämpft mit über 500 Lux auf das Glas trifft.',
        },
        {
          partnerSlug: 'sony-bravia-xr',
          name: 'Sony BRAVIA 9 / XR 65 Zoll Mini-LED',
          role: 'Tageslicht-Flaggschiff für helle Wohnzimmer',
          priceBand: 'ca. 2.400 – 2.900 €',
          whyBuy: 'Über 2.200 Nits Mini-LED-Leuchtkraft und erstklassige XR-Bewegungsschärfe für Fußball und helle Südräume.',
          skipIf: 'Sitzen Sie auf einer breiten Eckcouch oft weiter als 30° seitlich, bleibt OLED beim Blickwinkel überlegen.',
        },
        {
          partnerSlug: 'sonos-arc-ultra',
          name: 'Sonos Arc Ultra Soundbar',
          role: 'Proportional passende 117,8-cm-Akustik',
          priceBand: 'ca. 999 €',
          whyBuy: 'Mit 117,8 cm Breite und nur 7,5 cm Höhe passt sie sauber unter ein 143,9 cm breites 65-Zoll-Panel ohne Bildverdeckung.',
          skipIf: 'Überflüssig, falls Sie bereits ein diskretes 5.1-AVR-Lautsprechersystem betreiben.',
        },
      ],
      faqs: [
        {
          question: 'Reicht ein 65-Zoll-Fernseher für 3 Meter Sitzabstand?',
          answer:
            'Optisch nein. Bei 3,00 m Abstand liefert ein 65-Zoll-Gerät nur noch 27,0° horizontales Sichtfeld — deutlich unter dem SMPTE-30°-Standard und weit hinter der 4K-Auflösungsgrenze (2,51 m). Für 3 Meter empfehlen wir 77 Zoll oder 85 Zoll.',
        },
        {
          question: 'Wie viel größer ist ein 65-Zoll-TV im Vergleich zu 55 Zoll?',
          answer:
            'Obwohl die Diagonale nur um 18,2 % wächst, steigt die nutzbare Bildfläche quadratisch um +39,7 % (von 0,83 m² auf 1,16 m²) — im Wohnzimmer ein sofort sichtbarer Unterschied.',
        },
        {
          question: 'Auf welcher Höhe hängt ein 65-Zoll-TV optimal an der Wand?',
          answer:
            'Richten Sie die Bildschirmmitte auf sitzende Augenhöhe von 105–106 cm aus. Bei 80,9 cm Gehäusehöhe liegt die Unterkante bei 65,5 cm und die VESA-Mitte (ca. 10 cm tiefer) bei rund 96 cm.',
        },
        {
          question: 'Wie breit muss ein TV-Lowboard für 65 Zoll mindestens sein?',
          answer:
            'Rechnen Sie mindestens 20 cm Puffer zur Panelbreite von 143,9 cm hinzu: Ein Lowboard mit 165 bis 180 cm Breite und 40 bis 50 cm Höhe bietet die beste Ergonomie.',
        },
      ],
    },
    '77-inch': {
      slug: '77-inch',
      diagonal: 77,
      shortName: '77 Zoll (195 cm)',
      pageTitle: '77-Zoll-TV Sitzabstand & Maße: THX 40°, SMPTE 30° & 4K',
      metaDescription:
        'Exakte Maße (170,5 × 95,9 cm) & optimaler Sitzabstand für 77-Zoll-OLED-TVs: THX 40° (2,34 m), SMPTE 30° (3,18 m), 4K-Grenze (2,97 m) & Montage.',
      h1: '77-Zoll-Fernseher: Optimaler Sitzabstand & exakte Maße',
      roomBandLabel: 'Großes Wohnzimmer & Heimkino (2,30–3,15 m)',
      uniqueIntro:
        'Ein 77-Zoll-Display (195 cm Diagonale) misst 170,5 × 95,9 cm und bietet 1,63 m² aktive Bildfläche — massive +40,3 % mehr als 65 Zoll. Laut HFOV = 2 × arctan(W / 2D) erreicht 77 Zoll volle 40° THX-Kino-Immersion bei 2,34 m, hält den SMPTE-Standard (30°) bis 3,18 m und bewahrt 4K-Detailschärfe bis 2,97 m. Für typische Wohnzimmer mit 2,50 bis 3,00 m Abstand ist 77 Zoll der optische Sweetspot.',
      roomVerdict:
        'Bei 2,30 m bis 3,10 m Sitzabstand ist 77 Zoll die überzeugendste Wahl für modernes Heimkino: Sie erhalten echte Kino-Dimensionen und Top-OLED-Technik ohne die extremen Treppenhaus- und Gewichtsprobleme der 85-Zoll-Klasse.',
      skipHeading: 'Wann Sie keinen 77-Zoll-Fernseher kaufen sollten',
      whoShouldSkip: [
        'Verzichten Sie auf 77 Zoll bei weniger als 2,00 m Sitzabstand: Über 46° Sichtfeld zwingt zu spürbaren Kopfbewegungen bei Untertiteln und Sport-Einblendungen.',
        'Verzichten Sie auf 77 Zoll, wenn Ihr Lowboard schmaler als 180 cm ist und eine Wandmontage im Mietobjekt ausgeschlossen ist.',
        'Verzichten Sie auf 77 Zoll in sehr tiefen Räumen ab 3,35 m Abstand: Dort sinkt das Sichtfeld unter 28,5° — wählen Sie direkt 85 oder 98 Zoll.',
      ],
      bestModels: [
        {
          partnerSlug: 'lg-g4-oled',
          name: 'LG G4 77 Zoll MLA OLED',
          role: 'Heimkino-Referenzklasse im 77-Zoll-Format',
          priceBand: 'ca. 3.100 – 3.700 €',
          whyBuy: 'Unendlicher OLED-Kontrast über 1,63 m² ohne Untertitel-Blooming, gepaart mit 1.450 Nits MLA-Spitzenhelligkeit.',
          skipIf: 'Bei direktem Oberlicht oder unverschatteter Südfensterfront über 500 Lux prüfen Sie ein mattes Panel.',
        },
        {
          partnerSlug: 'samsung-s95d',
          name: 'Samsung S95D 77 Zoll Matt QD-OLED',
          role: 'Spiegelfreier Großbild-OLED für helle Räume',
          priceBand: 'ca. 3.200 – 3.800 €',
          whyBuy: 'Verhindert, dass eine 170,5 cm breite Glasfläche tagsüber zum dunklen Spiegel gegenüber großen Terrassentüren wird.',
          skipIf: 'Nicht passend, wenn Sie Dolby Vision für 4K-UHD-Blu-rays zwingend voraussetzen.',
        },
        {
          partnerSlug: 'sanus-mount',
          name: 'Sanus Schwerlast-Halterung VESA 400 × 400 mm',
          role: 'Geprüfte 34-kg-Wandbefestigung',
          priceBand: 'ca. 140 – 230 €',
          whyBuy: 'UL-geprüfter Stahlrahmen mit nachträglicher Höhen- und Neigungskorrektur für schwere 77-Zoll-OLEDs.',
          skipIf: 'Entbehrlich, wenn Sie die originale LG-G4-Flush-Halterung an einer tragfähigen Wand nutzen können.',
        },
      ],
      faqs: [
        {
          question: 'Ist ein 77-Zoll-Fernseher bei 2,50 m oder 2,80 m zu groß?',
          answer:
            'Keineswegs. Bei 2,50 m ergibt 77 Zoll ein Sichtfeld von 37,6° — fast exakt die THX-Kino-Empfehlung (40°). Bei 2,80 m sind es 33,9° — ideal für gemischtes 4K-Streaming und Kinofilme.',
        },
        {
          question: 'Wie hoch sollte die Unterkante eines 77-Zoll-TVs über dem Boden liegen?',
          answer:
            'Für eine ergonomische Bildmitte bei 106 cm Augenhöhe landet die Unterkante des 95,9 cm hohen Panels bei 58,1 cm. Kombinieren Sie dazu ein niedriges Lowboard (40–46 cm hoch), damit noch Platz für eine Soundbar bleibt.',
        },
        {
          question: 'Passt ein 77-Zoll-Fernseher in einen normalen Aufzug?',
          answer:
            'Der Versandkarton misst durchschnittlich 190 × 114 × 23 cm. In die meisten Standard-Personenaufzüge passt 77 Zoll hochkant diagonal hinein; messen Sie Türhöhe und Kabinendiagonale vor Lieferung genau aus.',
        },
        {
          question: 'Lohnt sich der Aufpreis von 65 Zoll auf 77 Zoll?',
          answer:
            'Ab 2,60 m Sitzabstand eindeutig ja. Sie gewinnen +40,3 % mehr Bildfläche bei nahezu identischem Preis pro Quadratzentimeter und erreichen echtes Heimkino-Sichtfeld über 34°.',
        },
      ],
    },
    '85-inch': {
      slug: '85-inch',
      diagonal: 85,
      shortName: '85 Zoll (215 cm)',
      pageTitle: '85-Zoll-TV Sitzabstand & Maße: THX 40°, SMPTE 30° & 4K',
      metaDescription:
        'Exakte Maße (188,2 × 105,8 cm) & optimaler Sitzabstand für 85-Zoll-4K-TVs: THX 40° (2,59 m), SMPTE 30° (3,51 m), 4K-Grenze (3,28 m) & Transport.',
      h1: '85-Zoll-Fernseher: Optimaler Sitzabstand & exakte Maße',
      roomBandLabel: 'Offene Wohnbereiche & Medienräume (2,60–3,55 m)',
      uniqueIntro:
        'Ein 85-Zoll-Fernseher (215 cm Diagonale) erstreckt sich über 188,2 × 105,8 cm und bringt 1,99 m² Leuchtfläche an die Wand — +21,9 % mehr als 77 Zoll und +71,0 % mehr als 65 Zoll. Nach HFOV = 2 × arctan(W / 2D) liefert er 40° THX-Immersion bei 2,59 m, hält 30° SMPTE bis 3,51 m und bewahrt die 4K-Auflösungsgrenze bis 3,28 m.',
      roomVerdict:
        'Wählen Sie 85 Zoll für großzügige, offene Wohn-Ess-Bereiche mit 2,90 m bis 3,60 m Sitzabstand — insbesondere wenn hohe Mini-LED-Helligkeit bei Tageslicht wichtiger ist als absolute OLED-Dunkelraumkontraste.',
      skipHeading: 'Wann Sie keinen 85-Zoll-Fernseher kaufen sollten',
      whoShouldSkip: [
        'Verzichten Sie auf 85 Zoll ohne vorherige Transportprüfung: Der Versandkarton misst über 205 × 125 cm bei 62+ kg Gewicht und scheitert oft an engen Altbau-Treppenhäusern.',
        'Verzichten Sie auf 85 Zoll bei 2,40 m oder weniger Abstand: Über 42,8° Sichtfeld machen komprimierte TV-Streams (720p/1080p) sichtbar unscharf.',
        'Verzichten Sie auf günstige Edge-LED-Modelle unter 1.200 €: Auf knapp 2 m² fallen Clouding und Dirty-Screen-Effect ohne echtes Local Dimming sofort negativ auf.',
      ],
      bestModels: [
        {
          partnerSlug: 'sony-bravia-xr',
          name: 'Sony BRAVIA 9 85 Zoll Mini-LED',
          role: 'Tageslicht- & Großraum-Referenz',
          priceBand: 'ca. 3.800 – 4.400 €',
          whyBuy: 'Bis zu 2.800 Nits Spitzenhelligkeit mit präziser XR-Backlight-Steuerung auf knapp 2 Quadratmetern Bildfläche.',
          skipIf: 'Im vollständig abgedunkelten Heimkino bei 2,60 m Abstand liefert ein 77-Zoll-OLED sauberere Sternenhimmel.',
        },
        {
          partnerSlug: 'sanus-mount',
          name: 'Sanus Extra-Large Neigbare Halterung (bis 68 kg)',
          role: 'Strukturelle Schwerlast-Wandplatte',
          priceBand: 'ca. 170 – 250 €',
          whyBuy: 'Breite Wandplatte verteilt die 46,5 kg Chassis-Last sicher auf massive Mauerwerks- oder Ständer-Ankerpunkte.',
          skipIf: 'Niemals an unverstärkten Einfach-Gipskartonwänden ohne zusätzliche Stahl-Traversen montieren.',
        },
        {
          partnerSlug: 'sonos-arc-ultra',
          name: 'Sonos Arc Ultra + Sub',
          role: 'Breite Klangbühne für 188 cm Bildbreite',
          priceBand: 'ab ca. 999 €',
          whyBuy: '14-Treiber-Dolby-Atmos-Array füllt die akustische Breite unter einem 85-Zoll-Großbild überzeugend aus.',
          skipIf: 'In Räumen über 35 m² nicht ohne dedizierten Subwoofer betreiben.',
        },
      ],
      faqs: [
        {
          question: 'Welcher Sitzabstand ist für einen 85-Zoll-4K-Fernseher ideal?',
          answer:
            'Planen Sie zwischen 2,59 m (THX 40° Kino) und 3,51 m (SMPTE 30° Alltag). Bei rund 3,00 m Abstand erzielen Sie 34,8° Sichtfeld — gestochen scharfes 4K ohne Augenstress.',
        },
        {
          question: 'Wie tief hängt ein 85-Zoll-TV bei Montage auf Augenhöhe?',
          answer:
            'Bei 105,8 cm Panelhöhe und 106 cm Bildmitte liegt die Unterkante bei 53,1 cm über dem Boden. Verwenden Sie ein niedriges Lowboard mit 38 bis 44 cm Bauhöhe.',
        },
        {
          question: '77-Zoll-OLED oder 85-Zoll-Mini-LED zum gleichen Preis?',
          answer:
            'Nutzen Sie die 3-Meter-und-300-Lux-Regel: Sitzen Sie weiter als 3,00 m entfernt oder in einem sehr hellen Wohnzimmer (>300 Lux), gewinnt der 85-Zoll-Mini-LED. Zwischen 2,30 und 2,90 m bei gedimmtem Licht bleibt der 77-Zoll-OLED ungeschlagen.',
        },
        {
          question: 'Wie breit sollte das Lowboard unter einem 85-Zoll-TV sein?',
          answer:
            'Bei 188,2 cm Gerätebreite empfehlen wir mindestens 210 cm, optisch harmonisch wirken 220 bis 240 cm breite Lowboards.',
        },
      ],
    },
    '98-inch': {
      slug: '98-inch',
      diagonal: 98,
      shortName: '98 Zoll (248 cm)',
      pageTitle: '98-Zoll-TV Sitzabstand & Maße: Heimkino-Referenz (2026)',
      metaDescription:
        'Exakte Maße (217,0 × 122,0 cm) & optimaler Sitzabstand für 98-Zoll-TVs: THX 40° (2,98 m), SMPTE 30° (4,05 m), VESA 600×400 & Statik-Check.',
      h1: '98-Zoll-Fernseher: Optimaler Sitzabstand & Wandplanung',
      roomBandLabel: 'Große Heimkinos & Loft-Wohnräume (3,00–4,10 m)',
      uniqueIntro:
        'Ein 98-Zoll-Fernseher (248 cm Diagonale) ist ein architektonisches Großformat mit 217,0 × 122,0 cm und 2,65 m² Bildfläche — das 2,27-Fache eines 65-Zoll-Geräts und +32,9 % größer als 85 Zoll. Mit HFOV = 2 × arctan(W / 2D) erreicht er 40° THX-Kino-Immersion bei 2,98 m, hält 30° SMPTE bis 4,05 m und bewahrt die 4K-Auflösungsgrenze bis 3,78 m.',
      roomVerdict:
        'Wählen Sie 98 Zoll als direkten Beamer-Ersatz in tiefen Wohnräumen (3,20 m bis 4,30 m Sitzabstand), in denen Restlicht den Schwarzwert einer Leinwand zerstört. Prüfen Sie vor dem Kauf zwingend Transportweg (238 × 142 × 28 cm Karton) und Wandstatik.',
      skipHeading: 'Wann Sie keinen 98-Zoll-Fernseher kaufen sollten',
      whoShouldSkip: [
        'Verzichten Sie auf 98 Zoll, wenn Haustür, Flur, Treppenhaus oder Aufzug keinen Karton mit 238 × 142 × 28 cm und über 90 kg Bruttogewicht passieren lassen.',
        'Verzichten Sie auf 98 Zoll unter 2,90 m Sitzabstand: Über 41° Sichtfeld und 122 cm Höhe zwingen schnell zu einer unbequemen Kopfhaltung.',
        'Verzichten Sie auf Wandmontage an Leichtbauwänden ohne vollflächige Tragkonstruktion und VESA-600×400-Halterung mit mindestens 80 kg Traglast.',
      ],
      bestModels: [
        {
          partnerSlug: 'sony-bravia-xr',
          name: 'Sony BRAVIA XR 98 Zoll Full-Array / Mini-LED',
          role: 'Tageslichttauglicher Beamer-Ersatz',
          priceBand: 'ca. 4.900 – 7.900 €',
          whyBuy: 'Der XR-Prozessor glättet hochskaliertes HD-Fernsehen über 2,65 m², wo einfachere Prozessoren Kompressionsartefakte sichtbar vergrößern.',
          skipIf: 'In einem lichtdichten Kellerkino mit Platz für eine 120-Zoll-Akustikleinwand bleibt ein Laser-Beamer im Vorteil.',
        },
        {
          partnerSlug: 'sanus-mount',
          name: 'Sanus Ultra-Heavy VESA 600 × 400 Wandhalterung',
          role: 'Dreifach-Verankerung für 68 kg Eigengewicht',
          priceBand: 'ca. 240 – 340 €',
          whyBuy: 'Extra breite Montageplatte verteilt 68 kg Totlast sicher in Beton-, Kalksandstein- oder verstärkte Ständerwände.',
          skipIf: 'Verwenden Sie bei 98 Zoll niemals weit ausziehbare Schwenkarme wegen enormer Hebel- und Auszugskräfte.',
        },
        {
          partnerSlug: 'sonos-arc-ultra',
          name: 'Sonos Arc Ultra + Dual Sub / Rear-Set',
          role: 'Raumfüllende Surround-Akustik ab 40 m²',
          priceBand: 'ca. 999 – 2.499 €',
          whyBuy: 'Breite Abstrahlung und echte Atmos-Höhenkanäle halten bei 4 m Sitzabstand mit der 2,17 m breiten Bildwand Schritt.',
          skipIf: 'Vermeiden Sie bei 4 m Abstand eine einzelne Soundbar ohne Rear-Lautsprecher.',
        },
      ],
      faqs: [
        {
          question: 'Wie weit sollte man von einem 98-Zoll-4K-Fernseher entfernt sitzen?',
          answer:
            'Optimal sind 2,98 m (THX 40° Kino) bis 4,05 m (SMPTE 30° Standard). Bei 3,50 m Abstand erleben Sie 34,4° Sichtfeld bei voller 4K-Detailauflösung.',
        },
        {
          question: 'Können zwei Personen einen 98-Zoll-Fernseher an der Wand montieren?',
          answer:
            'Nein. Bei 65 bis 75 kg Gewicht und 2,17 m Breite benötigen Sie zwingend mindestens drei kräftige Helfer oder einen versicherten Fachmontage-Service samt VESA-600×400-Schwerlasthalterung.',
        },
        {
          question: 'Ersetzt ein 98-Zoll-TV einen 100-Zoll-Ultrakurzdistanz-Beamer?',
          answer:
            'In Wohnräumen mit Tageslicht oder indirekter Beleuchtung über 50 Lux klar ja: Ein 98-Zoll-Mini-LED liefert den 5- bis 10-fachen realen ANSI-Kontrast ohne Projektions-Nachjustierung.',
        },
        {
          question: 'Welche Lowboard-Breite passt zu einem 98-Zoll-Fernseher?',
          answer:
            'Da das Display 217,0 cm breit ist, sollte das Möbelstück mindestens 238 cm breit und maximal 35–40 cm hoch sein, damit die Bildmitte nahe der Augenhöhe bleibt.',
        },
      ],
    },
  },
};

export interface SimulatorLocaleStrings {
  unitMetric: string;
  unitImperial: string;
  envDark: string;
  envBright: string;
  sizeLabel: string;
  distLabel: string;
  eyeHeightLabel: string;
  deskDepthLabel: string;
  resolutionLabel: string;
  vesaArmLabel: string;
  mantelToggleLabel: string;
  mantelHeightLabel: string;
  roomPresetLabel: string;
  fovLabel: string;
  frameSizeLabel: string;
  acuityLabel: string;
  mountCenterLabel: string;
  bottomClearanceLabel: string;
  topEdgeLabel: string;
  vesaBoltLabel: string;
  tiltAngleLabel: string;
  ppiLabel: string;
  eyeDistanceLabel: string;
  thxRefLabel: string;
  smpteRefLabel: string;
  acuityCutoffLabel: string;
  ctaPrimaryTvDark: string;
  ctaPrimaryTvBright: string;
  ctaMount: string;
  ctaSoundbar: string;
  ctaMonitor: string;
  disclosureShort: string;
  verdicts: {
    tvTooClose: { badge: string; desc: string };
    tvThx: { badge: string; desc: string };
    tvSweet: { badge: string; desc: string };
    tvSmpte: { badge: string; desc: string };
    tvTooSmall: { badge: string; desc: string };
    wallPass: { badge: string; desc: string };
    wallWarn: { badge: string; desc: string };
    wallDanger: { badge: string; desc: string };
    monPass: { badge: string; desc: string };
    monTight: { badge: string; desc: string };
    monDanger: { badge: string; desc: string };
  };
  svg: {
    elevationTitle: string;
    planTitle: string;
    eyeLine: string;
    floor: string;
    wall: string;
    console: string;
    thxArc: string;
    smpteArc: string;
    desk: string;
    monitor: string;
    sightline: string;
    vesa: string;
  };
  roomPresets: { label: string; distM: number; diag: number }[];
  deskPresets: { label: string; depthCm: number }[];
}

export const SIMULATOR_STRINGS: Record<LocalizedLang, SimulatorLocaleStrings> = {
  ja: {
    unitMetric: 'm / cm',
    unitImperial: 'ft / in',
    envDark: '暗室シネマ（有機EL重視）',
    envBright: '明るいリビング（低反射・高輝度）',
    sizeLabel: 'テレビ画面サイズ（型・インチ）',
    distLabel: '視聴距離（目から画面まで）',
    eyeHeightLabel: '着座時の目線高さ（床から）',
    deskDepthLabel: 'デスクの奥行き',
    resolutionLabel: 'モニター解像度',
    vesaArmLabel: 'モニターアーム使用（視聴距離 +10cm 確保）',
    mantelToggleLabel: 'ローボード・棚の上へ高めに設置する（障害物あり）',
    mantelHeightLabel: '設置台の天板高さ（+12cm 空間確保）',
    roomPresetLabel: '日本の間取り目安：',
    fovLabel: '水平視野角（HFOV）',
    frameSizeLabel: '本体パネル実寸（16:9）',
    acuityLabel: '4K視力鮮明度',
    mountCenterLabel: '壁掛け目線中央',
    bottomClearanceLabel: 'テレビ下端（床から）',
    topEdgeLabel: 'テレビ上端（床から）',
    vesaBoltLabel: 'VESA金具ボルト中心',
    tiltAngleLabel: '見上げ角度（首負担）',
    ppiLabel: '画素密度（PPI / PPD）',
    eyeDistanceLabel: '実効目線距離',
    thxRefLabel: 'THX映画館基準（40°）',
    smpteRefLabel: 'SMPTE標準（30°）',
    acuityCutoffLabel: '4K解像限界（32°）',
    ctaPrimaryTvDark: '暗室向け有機ELテレビを見る →',
    ctaPrimaryTvBright: '明るい部屋向け低反射モデルを見る →',
    ctaMount: '耐荷重VESA壁掛け金具を確認 →',
    ctaSoundbar: '薄型Dolby Atmosサウンドバーを見る →',
    ctaMonitor: '4K有機ELディスプレイを見る →',
    disclosureShort: '※提携リンク経由のご購入で当ラボが収益を得る場合があります（追加費用なし）。',
    verdicts: {
      tvTooClose: {
        badge: '近すぎ（首・目の疲労注意）',
        desc: '水平視野角が44°を超えています。字幕や画面端を見る際に視線移動が大きいため、距離を離すか1サイズ下げてください。',
      },
      tvThx: {
        badge: 'THX映画館基準（36°〜44°）',
        desc: '映画館の特等席に相当する没入ゾーンです。4K HDR映画やゲームで圧倒的な臨場感と精細感を両立できます。',
      },
      tvSweet: {
        badge: '4K最適バランス（32°〜36°）',
        desc: '地デジ・スポーツ・4K映画のすべてを疲れず楽しめる理想帯です。4Kの高精細差もしっかり視認できます。',
      },
      tvSmpte: {
        badge: 'SMPTE標準（29.5°〜32°）',
        desc: 'ニュースや日常視聴には快適ですが、4K解像限界に近づいています。映画の迫力を重視するなら1サイズ上も検討圏内です。',
      },
      tvTooSmall: {
        badge: '距離に対して画面が小さめ',
        desc: '視野角がSMPTE 30°を下回り、4KとフルHDの精細差が分かりにくくなります。1〜2サイズ大きいインチ数を推奨します。',
      },
      wallPass: {
        badge: 'エルゴノミクス合格（10°以内）',
        desc: '首への負担がない自然な水平視線です。長時間の映画鑑賞やゲームでも頸椎疲労を抑えられます。',
      },
      wallWarn: {
        badge: 'やや高め（10°〜15° 注意帯）',
        desc: 'やや見上げる角度になります。リクライニングソファや下向きチルト金具（7°〜10°）の併用をおすすめします。',
      },
      wallDanger: {
        badge: '高すぎ警告（15°超過・首負担）',
        desc: '見上げ角が人間工学の上限15°を超えています。設置位置を下げるか、引き出し昇降式ブラケットへ変更してください。',
      },
      monPass: {
        badge: 'デスク最適範囲（快適）',
        desc: '一目で画面全体を把握できる視野角と60 PPD以上の鮮明度を両立しています。長時間の作業・開発に最適です。',
      },
      monTight: {
        badge: 'やや近距離（アーム推奨）',
        desc: '視野角が広めです。純正スタンドよりモニターアームを使って画面を奥へ下げると眼精疲労を軽減できます。',
      },
      monDanger: {
        badge: '近すぎ警告（奥行き不足）',
        desc: 'デスク奥行きに対して画面が大きすぎ、左右への首振りと文字のにじみが発生します。奥行きを広げるか1サイズ下げてください。',
      },
    },
    svg: {
      elevationTitle: '1:1 正面スケール比較',
      planTitle: '上面 視野角シミュレーション',
      eyeLine: '着座目線',
      floor: '床面 (0 cm)',
      wall: '壁面',
      console: 'テレビ台目安',
      thxArc: 'THX 40°',
      smpteArc: 'SMPTE 30°',
      desk: 'デスク天板',
      monitor: 'モニター',
      sightline: '視線角',
      vesa: 'VESA穴中心',
    },
    roomPresets: [
      { label: '6畳目安 · 1.7m (55型)', distM: 1.7, diag: 55 },
      { label: '8畳目安 · 2.1m (65型)', distM: 2.1, diag: 65 },
      { label: '10畳目安 · 2.5m (77型)', distM: 2.5, diag: 77 },
      { label: '12畳目安 · 3.0m (85型)', distM: 3.0, diag: 85 },
    ],
    deskPresets: [
      { label: '奥行 60cm', depthCm: 60 },
      { label: '奥行 70cm', depthCm: 70 },
      { label: '奥行 80cm', depthCm: 80 },
      { label: '奥行 90cm', depthCm: 90 },
    ],
  },
  de: {
    unitMetric: 'm / cm',
    unitImperial: 'ft / in',
    envDark: 'Heimkino abgedunkelt (OLED)',
    envBright: 'Helles Wohnzimmer (>300 Lux)',
    sizeLabel: 'Bildschirmdiagonale (Zoll)',
    distLabel: 'Sitzabstand (Auge zu Bildschirm)',
    eyeHeightLabel: 'Sitzende Augenhöhe ab Boden',
    deskDepthLabel: 'Schreibtisch-Tiefe',
    resolutionLabel: 'Monitor-Auflösung',
    vesaArmLabel: 'VESA-Monitorarm nutzen (+10 cm Abstand)',
    mantelToggleLabel: 'Über Kamin oder hohem Sideboard montieren?',
    mantelHeightLabel: 'Oberkante Sideboard / Kamin (+12 cm Luft)',
    roomPresetLabel: 'Typische Raumgrößen:',
    fovLabel: 'Horizontales Sichtfeld',
    frameSizeLabel: 'Panel-Abmessungen (16:9)',
    acuityLabel: '4K-Auflösung & PPD',
    mountCenterLabel: 'Bildmitte (Augenhöhe)',
    bottomClearanceLabel: 'Unterkante ab Boden',
    topEdgeLabel: 'Oberkante ab Boden',
    vesaBoltLabel: 'VESA-Bohrhöhe',
    tiltAngleLabel: 'Blickwinkel-Neigung',
    ppiLabel: 'Pixeldichte (PPI / PPD)',
    eyeDistanceLabel: 'Augenabstand netto',
    thxRefLabel: 'THX-Kino (40°)',
    smpteRefLabel: 'SMPTE-Standard (30°)',
    acuityCutoffLabel: '4K-Auflösungsgrenze (32°)',
    ctaPrimaryTvDark: 'OLED-Referenzmodelle prüfen →',
    ctaPrimaryTvBright: 'Helle & matte TVs prüfen →',
    ctaMount: 'Geprüfte VESA-Wandhalterung ansehen →',
    ctaSoundbar: 'Flache Dolby-Atmos-Soundbar ansehen →',
    ctaMonitor: '4K-OLED-Displays vergleichen →',
    disclosureShort: 'Hinweis: Partner-Links finanzieren unser Labor ohne Mehrkosten für Sie.',
    verdicts: {
      tvTooClose: {
        badge: 'Zu nah (>44° Sichtfeld)',
        desc: 'Bei über 44° Sichtfeld müssen Sie Augen und Kopf bei Untertiteln ständig bewegen. Vergrößern Sie den Abstand oder wählen Sie eine Nummer kleiner.',
      },
      tvThx: {
        badge: 'THX-Kino-Empfehlung (36°–44°)',
        desc: 'Echtes Heimkino-Sichtfeld mit voller 4K-Detailauflösung — ideal für HDR-Filme und anspruchsvolles Gaming.',
      },
      tvSweet: {
        badge: '4K-Optimum (32°–36°)',
        desc: 'Ausgewogenes Sichtfeld für Filme, Sport und Alltag. Sie bleiben klar innerhalb der 4K-Auflösungsgrenze ohne Ermüdung.',
      },
      tvSmpte: {
        badge: 'SMPTE-Standard (29,5°–32°)',
        desc: 'Angenehm für Nachrichten und normales Fernsehen, aber nahe an der 4K-Grenze. Für echtes Kino empfiehlt sich eine Nummer größer.',
      },
      tvTooSmall: {
        badge: 'Bildschirm zu klein (<29,5°)',
        desc: 'Unter dem SMPTE-30°-Richtwert verlieren Sie den sichtbaren 4K-Vorteil gegenüber Full HD. Wählen Sie mindestens eine Größe größer.',
      },
      wallPass: {
        badge: 'Ergonomisch optimal (≤10°)',
        desc: 'Neutraler Blickwinkel ohne Nackenbelastung — die Bildmitte liegt exakt im ergonomischen Korridor Ihrer Augenhöhe.',
      },
      wallWarn: {
        badge: 'Leicht erhöht (10°–15°)',
        desc: 'Spürbarer Aufwärtsblick. Mit zurückgelehntem Sofa und einer 7°–10° neigbaren Halterung noch tolerierbar, tiefer wäre besser.',
      },
      wallDanger: {
        badge: 'Nackenwarnung (>15° Neigung)',
        desc: 'Der Aufwärtswinkel überschreitet die 15°-Ergonomiegrenze. Montieren Sie den Fernseher tiefer oder nutzen Sie eine absenkbare Halterung.',
      },
      monPass: {
        badge: 'Ergonomisch optimal',
        desc: 'Komfortables Ein-Blick-Sichtfeld mit sauberer Textschärfe für mehrstündiges Arbeiten, Coding und Bildbearbeitung.',
      },
      monTight: {
        badge: 'Knapp · Monitorarm empfohlen',
        desc: 'Das Sichtfeld ist weit. Ein Klemm-Monitorarm gewinnt rund 10 cm Abstand gegenüber dem Standard-Standfuß zurück.',
      },
      monDanger: {
        badge: 'Zu nah · Tischtiefe zu gering',
        desc: 'Für diese Diagonale ist der Tisch zu schmal: Ständiges Kopfdrehen und sichtbare Subpixel ermüden die Augen. Größerer Tisch oder kleinerer Monitor empfohlen.',
      },
    },
    svg: {
      elevationTitle: '1:1 Wand- & Proportionsansicht',
      planTitle: 'Draufsicht · Sichtkegel',
      eyeLine: 'Augenhöhe',
      floor: 'Boden (0 cm)',
      wall: 'Wand',
      console: 'Lowboard',
      thxArc: 'THX 40°',
      smpteArc: 'SMPTE 30°',
      desk: 'Tischplatte',
      monitor: 'Monitor',
      sightline: 'Blickwinkel',
      vesa: 'VESA-Mitte',
    },
    roomPresets: [
      { label: 'Kompakt · 1,8 m (55")', distM: 1.8, diag: 55 },
      { label: 'Wohnzimmer · 2,4 m (65")', distM: 2.4, diag: 65 },
      { label: 'Großraum · 2,8 m (77")', distM: 2.8, diag: 77 },
      { label: 'Heimkino · 3,4 m (85")', distM: 3.4, diag: 85 },
    ],
    deskPresets: [
      { label: '60 cm Tisch', depthCm: 60 },
      { label: '70 cm Tisch', depthCm: 70 },
      { label: '80 cm Tisch', depthCm: 80 },
      { label: '90 cm Studio', depthCm: 90 },
    ],
  },
};

export interface MonitorSpecLocalized {
  id: string;
  diagonal: number;
  aspect: '16:9' | '21:9' | '32:9';
  arW: number;
  arH: number;
  widthCm: number;
  heightCm: number;
  pxW: number;
  pxH: number;
  ppi: number;
  minEyeCm: number;
  minDeskCm: number;
  label: { ja: string; de: string };
  bestUse: { ja: string; de: string };
  skipIf: { ja: string; de: string };
}

export const MONITOR_SPECS: MonitorSpecLocalized[] = [
  {
    id: '24',
    diagonal: 24,
    aspect: '16:9',
    arW: 16,
    arH: 9,
    widthCm: 53.1,
    heightCm: 29.9,
    pxW: 1920,
    pxH: 1080,
    ppi: 92,
    minEyeCm: 50,
    minDeskCm: 55,
    label: { ja: '24インチ (16:9)', de: '24 Zoll (16:9)' },
    bestUse: { ja: '奥行55〜60cmの省スペース机・FPS競技用', de: 'Kompakte 55–60-cm-Tische & Office-Basis' },
    skipIf: { ja: '4K高精細文字や2画面並列作業を快適に行いたい場合は27インチ以上を推奨します。', de: 'Verzichten Sie für scharfe HiDPI-Textdarstellung oder Zwei-Fenster-Workflows.' },
  },
  {
    id: '27',
    diagonal: 27,
    aspect: '16:9',
    arW: 16,
    arH: 9,
    widthCm: 59.8,
    heightCm: 33.6,
    pxW: 3840,
    pxH: 2160,
    ppi: 163,
    minEyeCm: 55,
    minDeskCm: 60,
    label: { ja: '27インチ 4K (16:9)', de: '27 Zoll 4K (16:9)' },
    bestUse: { ja: '奥行60cm机での高精細コーディング・写真編集', de: 'Scharfes HiDPI-Coding & 60-cm-Schreibtische' },
    skipIf: { ja: 'サブモニターなしで3ウィンドウ同時表示したい場合は34インチUWが有利です。', de: 'Zu eng, wenn Sie dauerhaft drei Dokumente nebeneinander ohne Zweitmonitor öffnen.' },
  },
  {
    id: '32',
    diagonal: 32,
    aspect: '16:9',
    arW: 16,
    arH: 9,
    widthCm: 70.8,
    heightCm: 39.9,
    pxW: 3840,
    pxH: 2160,
    ppi: 138,
    minEyeCm: 65,
    minDeskCm: 70,
    label: { ja: '32インチ 4K有機EL', de: '32 Zoll 4K OLED' },
    bestUse: { ja: '開発・映像制作・HDRゲームの2026年万能基準', de: 'Allround-Referenz für Coding, Grafik & HDR' },
    skipIf: { ja: '奥行55cm以下の浅い机では縦の高さが圧迫感を生み、首の疲労を招きます。', de: 'Auf flachen 55-cm-Tischen führt die Panelhöhe von 40 cm rasch zu Nackenstress.' },
  },
  {
    id: '34',
    diagonal: 34,
    aspect: '21:9',
    arW: 21,
    arH: 9,
    widthCm: 79.7,
    heightCm: 33.4,
    pxW: 3440,
    pxH: 1440,
    ppi: 109,
    minEyeCm: 70,
    minDeskCm: 70,
    label: { ja: '34インチ ウルトラワイド', de: '34 Zoll Ultrawide' },
    bestUse: { ja: '2画面並列ワークと動画タイムライン編集（アーム併用）', de: 'Zwei-Fenster-Produktivität & Videoschnitt (mit Arm)' },
    skipIf: { ja: 'macOS環境で110 PPI未満の文字のにじみが気になる場合は27/32型4Kをお選びください。', de: 'Wenn Sie unter macOS empfindlich auf Text-Fringing unter 110 PPI reagieren.' },
  },
  {
    id: '42',
    diagonal: 42,
    aspect: '16:9',
    arW: 16,
    arH: 9,
    widthCm: 93.0,
    heightCm: 52.3,
    pxW: 3840,
    pxH: 2160,
    ppi: 105,
    minEyeCm: 85,
    minDeskCm: 80,
    label: { ja: '42インチ 4K有機EL', de: '42 Zoll 4K OLED' },
    bestUse: { ja: '奥行80cm以上の深い机での4分割作業・デスクトップ映画', de: 'Tiefe 80-cm-Tische, 4-Quadranten-Workflows & Gaming' },
    skipIf: { ja: '奥行60cmの標準机では目線距離が52cmまで縮まり視野角83°超となるため厳禁です。', de: 'Ungeeignet für 60-cm-Tische — dort steigt das Sichtfeld auf ermüdende 83°.' },
  },
  {
    id: '49',
    diagonal: 49,
    aspect: '32:9',
    arW: 32,
    arH: 9,
    widthCm: 119.8,
    heightCm: 33.7,
    pxW: 5120,
    pxH: 1440,
    ppi: 109,
    minEyeCm: 82,
    minDeskCm: 75,
    label: { ja: '49インチ スーパーUW', de: '49 Zoll Super-UW' },
    bestUse: { ja: 'シムレース・トレード画面・3カラム制作環境（曲面必須）', de: 'Sim-Racing, Trading & 3-Spalten-Timelines (Curved)' },
    skipIf: { ja: '机幅が140cm未満、またはZoom/Teamsで全画面共有を頻繁に行う職種には不向きです。', de: 'Unpraktisch bei schmalen Tischen unter 140 cm oder häufigem Vollbild-Screensharing.' },
  },
];

export function getSizeSpecBySlug(slug: string) {
  return TV_SIZES.find((s) => s.slug === slug) || TV_SIZES[1];
}
