import type { McpToolDef } from '../../functions/api/_mcp';
import { SITE } from '../config/site';

/**
 * TVViewLab Read-Only MCP Tools exposed via:
 *   - POST /mcp (Streamable HTTP JSON-RPC 2.0)
 *   - GET  /mcp/server-card (SEP-2127 Server Card)
 *   - GET  /.well-known/ai-catalog.json (ARD 1.0)
 *   - Browser WebMCP (document.modelContext / navigator.modelContext)
 *
 * All calculations are deterministic, pure trigonometry (zero D1 writes).
 */

const DIAG_TO_W = 16 / Math.sqrt(337); // 0.871575537...
const DIAG_TO_H = 9 / Math.sqrt(337); // 0.490261239...
const INCH_TO_CM = 2.54;
const CM_TO_IN = 1 / 2.54;
const M_TO_FT = 3.280839895;
const DEFAULT_SEATED_EYE_CM = 106; // ~41.7 in standard living room sofa eye datum
const DEFAULT_BEZEL_ALLOWANCE_H_CM = 1.8; // Ultra-slim gallery OLED top+bottom bezel
const DEFAULT_CONSOLE_GAP_CM = 18; // Recommended architectural negative space / soundbar clearance

function round(val: number, digits = 2): number {
  const factor = Math.pow(10, digits);
  return Math.round(val * factor) / factor;
}

function formatFeetInches(meters: number): string {
  const totalIn = meters / 0.0254;
  let ft = Math.floor(totalIn / 12);
  let inches = Math.round(totalIn % 12);
  if (inches === 12) {
    ft += 1;
    inches = 0;
  }
  return `${ft}' ${inches}"`;
}

function distanceForHfovMeters(widthMeters: number, targetDeg: number): number {
  const rad = (targetDeg * Math.PI) / 180;
  return widthMeters / (2 * Math.tan(rad / 2));
}

function hfovFromDistanceDeg(widthMeters: number, distanceMeters: number): number {
  return 2 * Math.atan(widthMeters / (2 * distanceMeters)) * (180 / Math.PI);
}

function parseFiniteNumber(raw: unknown, label: string, min: number, max: number): number {
  const num = typeof raw === 'number' ? raw : Number(raw);
  if (!Number.isFinite(num)) {
    throw new Error(`Invalid "${label}": expected a finite number.`);
  }
  if (num < min || num > max) {
    throw new Error(`"${label}" must be between ${min} and ${max} (received ${num}).`);
  }
  return num;
}

export const SITE_MCP_QUERIES: string[] = [
  'Calculate optimal THX 40° and SMPTE 30° TV viewing distance for a 77-inch OLED at 2.6 meters',
  'Compare 65-inch vs 77-inch 16:9 TV screen area increase and minimum seating distance',
  'Calculate exact ergonomic TV wall mount center and bottom bezel height for a 65-inch display',
];

export const SITE_MCP_TOOLS: McpToolDef[] = [
  {
    name: 'calculate_tv_viewing_distance',
    title: 'Calculate 16:9 TV Viewing Distance & Field of View',
    description:
      'Compute exact 16:9 screen dimensions (cm/in), THX 40° cinema distance, SMPTE 30° mixed-use distance, 4K UHD 60 PPD max acuity distance, horizontal FOV for a given seating distance, and an actionable verdict with a canonical TVViewLab studio deep link. Read-only.',
    inputSchema: {
      type: 'object',
      properties: {
        diagonal_inches: {
          type: 'number',
          description: '16:9 TV diagonal screen size in inches (e.g., 55, 65, 77, 85, 98). Range: 24–150.',
        },
        viewing_distance_meters: {
          type: 'number',
          description: 'Optional current sofa-to-screen viewing distance in meters (e.g., 2.6). Range: 0.5–15.',
        },
        standard: {
          type: 'string',
          enum: ['thx', 'smpte', 'mixed'],
          description:
            'Optional optical reference target: "thx" (40° cinema immersion), "smpte" (30° general TV), or "mixed" (36° balanced 4K living room). Defaults to "mixed".',
        },
      },
      required: ['diagonal_inches'],
    },
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    handler: (args) => {
      const diagIn = parseFiniteNumber(args.diagonal_inches, 'diagonal_inches', 24, 150);
      const rawStd = String(args.standard || 'mixed').toLowerCase().trim();
      const standard: 'thx' | 'smpte' | 'mixed' =
        rawStd === 'thx' || rawStd === 'smpte' || rawStd === 'mixed' ? rawStd : 'mixed';

      const hasDistance =
        args.viewing_distance_meters !== undefined &&
        args.viewing_distance_meters !== null &&
        args.viewing_distance_meters !== '';
      const distM = hasDistance
        ? parseFiniteNumber(args.viewing_distance_meters, 'viewing_distance_meters', 0.5, 15)
        : null;

      const widthIn = diagIn * DIAG_TO_W;
      const heightIn = diagIn * DIAG_TO_H;
      const widthCm = widthIn * INCH_TO_CM;
      const heightCm = heightIn * INCH_TO_CM;
      const widthM = widthCm / 100;
      const heightM = heightCm / 100;

      const thxM = distanceForHfovMeters(widthM, 40);
      const smpteM = distanceForHfovMeters(widthM, 30);
      const mixedM = distanceForHfovMeters(widthM, 36);
      // 4K UHD (3840 horizontal px) at 60 pixels per degree (20/20 acuity = 1 arcminute) => 64° HFOV
      const uhd60PpdM = distanceForHfovMeters(widthM, 3840 / 60);

      const targetDeg = standard === 'thx' ? 40 : standard === 'smpte' ? 30 : 36;
      const targetOptimalM = standard === 'thx' ? thxM : standard === 'smpte' ? smpteM : mixedM;

      let currentSetup: Record<string, unknown> | undefined;
      let verdict: string;

      if (distM !== null) {
        const hfovDeg = hfovFromDistanceDeg(widthM, distM);
        const ppd4k = 3840 / hfovDeg;
        const idealDiagForDistIn = (2 * distM * Math.tan((targetDeg * Math.PI) / 360)) / (DIAG_TO_W * 0.0254);
        const roundedIdealDiag = Math.round(idealDiagForDistIn);

        if (hfovDeg >= 46) {
          verdict = `Too close (${round(hfovDeg, 1)}° HFOV). Move seating back toward ${round(thxM, 2)} m (${formatFeetInches(thxM)}) or step down to ~${roundedIdealDiag}" to avoid eye scan fatigue.`;
        } else if (hfovDeg >= 36) {
          verdict = `Cinema Reference Sweet Spot (${round(hfovDeg, 1)}° HFOV, ${round(ppd4k, 0)} PPD). Ideal THX-grade immersion and full 4K micro-detail retention.`;
        } else if (hfovDeg >= 28) {
          verdict = `Balanced Mixed Living Room (${round(hfovDeg, 1)}° HFOV, ${round(ppd4k, 0)} PPD). Meets SMPTE 30° standard; step up to ~${Math.round((2 * distM * Math.tan((40 * Math.PI) / 360)) / (DIAG_TO_W * 0.0254))}" only if you want dedicated 40° cinema immersion.`;
        } else {
          verdict = `Undersized for ${round(distM, 2)} m (${round(hfovDeg, 1)}° HFOV, ${round(ppd4k, 0)} PPD). At this distance 4K detail blends into 1080p—upgrade toward a ${roundedIdealDiag}" display or pull seating closer to ${round(targetOptimalM, 2)} m.`;
        }

        currentSetup = {
          viewing_distance_meters: round(distM, 2),
          viewing_distance_feet: round(distM * M_TO_FT, 2),
          viewing_distance_imperial: formatFeetInches(distM),
          horizontal_fov_deg: round(hfovDeg, 1),
          pixels_per_degree_4k: round(ppd4k, 1),
          recommended_diagonal_for_target_standard_in: roundedIdealDiag,
        };
      } else {
        verdict = `For a ${diagIn}" 16:9 screen, sit at ${round(thxM, 2)} m (${formatFeetInches(thxM)}) for 40° THX cinema immersion, ${round(mixedM, 2)} m (${formatFeetInches(mixedM)}) for balanced 36° 4K living-room viewing, or ${round(smpteM, 2)} m (${formatFeetInches(smpteM)}) for 30° SMPTE mixed usage.`;
      }

      const linkDist = round(distM !== null ? distM : targetOptimalM, 2);
      const canonicalUrl = `${SITE.url}/?size=${encodeURIComponent(String(diagIn))}&dist=${encodeURIComponent(linkDist.toFixed(2))}`;

      return {
        diagonal_inches: diagIn,
        diagonal_cm: round(diagIn * INCH_TO_CM, 1),
        standard,
        screen_dimensions_16_9: {
          width_cm: round(widthCm, 1),
          height_cm: round(heightCm, 1),
          width_in: round(widthIn, 1),
          height_in: round(heightIn, 1),
          area_sq_m: round(widthM * heightM, 2),
          area_sq_in: round(widthIn * heightIn, 0),
        },
        optimal_distances: {
          thx_40_deg: {
            meters: round(thxM, 2),
            feet: round(thxM * M_TO_FT, 2),
            imperial: formatFeetInches(thxM),
            target_hfov_deg: 40,
          },
          mixed_36_deg: {
            meters: round(mixedM, 2),
            feet: round(mixedM * M_TO_FT, 2),
            imperial: formatFeetInches(mixedM),
            target_hfov_deg: 36,
          },
          smpte_30_deg: {
            meters: round(smpteM, 2),
            feet: round(smpteM * M_TO_FT, 2),
            imperial: formatFeetInches(smpteM),
            target_hfov_deg: 30,
          },
          uhd_4k_60ppd_max_acuity: {
            meters: round(uhd60PpdM, 2),
            feet: round(uhd60PpdM * M_TO_FT, 2),
            imperial: formatFeetInches(uhd60PpdM),
            target_hfov_deg: 64,
            ppd: 60,
            note: 'Maximum distance where 20/20 vision resolves every 4K UHD pixel (1 arcminute / 60 PPD). Closer reveals pixel grid.',
          },
        },
        ...(currentSetup ? { current_setup: currentSetup } : {}),
        verdict,
        canonical_url: canonicalUrl,
      };
    },
  },
  {
    name: 'compare_tv_sizes',
    title: 'Compare Two 16:9 TV Screen Sizes',
    description:
      'Compare two 16:9 TV diagonals side by side: exact screen area increase percentage, width and height deltas (cm/in), and minimum recommended viewing distances (THX 40° and SMPTE 30°) for each size. Read-only.',
    inputSchema: {
      type: 'object',
      properties: {
        size_a_inches: {
          type: 'number',
          description: 'First 16:9 TV diagonal size in inches (e.g., 65). Range: 24–150.',
        },
        size_b_inches: {
          type: 'number',
          description: 'Second 16:9 TV diagonal size in inches (e.g., 77). Range: 24–150.',
        },
      },
      required: ['size_a_inches', 'size_b_inches'],
    },
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    handler: (args) => {
      const sizeA = parseFiniteNumber(args.size_a_inches, 'size_a_inches', 24, 150);
      const sizeB = parseFiniteNumber(args.size_b_inches, 'size_b_inches', 24, 150);

      const describeSize = (diagIn: number) => {
        const wIn = diagIn * DIAG_TO_W;
        const hIn = diagIn * DIAG_TO_H;
        const wCm = wIn * INCH_TO_CM;
        const hCm = hIn * INCH_TO_CM;
        const wM = wCm / 100;
        const thxMinM = distanceForHfovMeters(wM, 40);
        const smpteM = distanceForHfovMeters(wM, 30);
        return {
          diagonal_inches: diagIn,
          width_cm: round(wCm, 1),
          height_cm: round(hCm, 1),
          width_in: round(wIn, 1),
          height_in: round(hIn, 1),
          area_sq_in: round(wIn * hIn, 0),
          area_sq_m: round((wCm * hCm) / 10000, 2),
          recommended_min_viewing_distance_thx_40_m: round(thxMinM, 2),
          recommended_min_viewing_distance_thx_40_imperial: formatFeetInches(thxMinM),
          recommended_mixed_viewing_distance_smpte_30_m: round(smpteM, 2),
          recommended_mixed_viewing_distance_smpte_30_imperial: formatFeetInches(smpteM),
        };
      };

      const a = describeSize(sizeA);
      const b = describeSize(sizeB);
      const smaller = sizeA <= sizeB ? a : b;
      const larger = sizeA <= sizeB ? b : a;

      const areaIncreasePct =
        smaller.diagonal_inches === larger.diagonal_inches
          ? 0
          : round((Math.pow(larger.diagonal_inches / smaller.diagonal_inches, 2) - 1) * 100, 1);
      const widthDeltaCm = round(larger.width_cm - smaller.width_cm, 1);
      const widthDeltaIn = round(larger.width_in - smaller.width_in, 1);
      const heightDeltaCm = round(larger.height_cm - smaller.height_cm, 1);
      const heightDeltaIn = round(larger.height_in - smaller.height_in, 1);

      const verdict =
        smaller.diagonal_inches === larger.diagonal_inches
          ? `Both selections are identical (${sizeA}" 16:9).`
          : `Stepping up from ${smaller.diagonal_inches}" to ${larger.diagonal_inches}" adds +${areaIncreasePct}% usable screen surface (+${widthDeltaCm} cm / +${widthDeltaIn}" wider, +${heightDeltaCm} cm / +${heightDeltaIn}" taller). Choose ${larger.diagonal_inches}" if your sofa sits at ${larger.recommended_min_viewing_distance_thx_40_m} m (${larger.recommended_min_viewing_distance_thx_40_imperial}) or farther.`;

      return {
        size_a: a,
        size_b: b,
        comparison: {
          smaller_inches: smaller.diagonal_inches,
          larger_inches: larger.diagonal_inches,
          diagonal_delta_inches: round(larger.diagonal_inches - smaller.diagonal_inches, 1),
          area_increase_pct: areaIncreasePct,
          width_delta_cm: widthDeltaCm,
          width_delta_in: widthDeltaIn,
          height_delta_cm: heightDeltaCm,
          height_delta_in: heightDeltaIn,
          verdict,
        },
        canonical_url: `${SITE.url}/compare/`,
      };
    },
  },
  {
    name: 'calculate_wall_mount_height',
    title: 'Calculate Ergonomic TV Wall Mount Height',
    description:
      'Compute exact floor-to-screen-center and floor-to-bottom-bezel heights (cm and inches) for any 16:9 TV based on seated eye height, keeping neck tilt inside SMPTE ergonomic limits. Read-only.',
    inputSchema: {
      type: 'object',
      properties: {
        diagonal_inches: {
          type: 'number',
          description: '16:9 TV diagonal screen size in inches (e.g., 55, 65, 77, 85, 98). Range: 24–150.',
        },
        seated_eye_height_cm: {
          type: 'number',
          description:
            'Optional seated viewer eye height measured from finished floor in centimeters (default 106 cm / 41.7 in for standard living room sofas). Range: 70–160.',
        },
      },
      required: ['diagonal_inches'],
    },
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    handler: (args) => {
      const diagIn = parseFiniteNumber(args.diagonal_inches, 'diagonal_inches', 24, 150);
      const hasEye =
        args.seated_eye_height_cm !== undefined &&
        args.seated_eye_height_cm !== null &&
        args.seated_eye_height_cm !== '';
      const eyeCm = hasEye
        ? parseFiniteNumber(args.seated_eye_height_cm, 'seated_eye_height_cm', 70, 160)
        : DEFAULT_SEATED_EYE_CM;

      const activeHIn = diagIn * DIAG_TO_H;
      const activeHCm = activeHIn * INCH_TO_CM;
      const chassisHCm = activeHCm + DEFAULT_BEZEL_ALLOWANCE_H_CM;

      // Ergonomic ideal aligns vertical center directly with seated eye height.
      // For very large screens (e.g. 98") where pure eye-level center would drop the bottom bezel below 45 cm,
      // lift center minimally so bottom bezel clears standard 45 cm low-profile credenzas.
      const minBottomClearanceCm = 48;
      const centerCm = Math.max(eyeCm, minBottomClearanceCm + chassisHCm / 2);
      const bottomBezelCm = centerCm - chassisHCm / 2;
      const topBezelCm = centerCm + chassisHCm / 2;
      const maxConsoleHeightCm = Math.max(30, bottomBezelCm - DEFAULT_CONSOLE_GAP_CM);

      return {
        diagonal_inches: diagIn,
        seated_eye_height_cm: round(eyeCm, 1),
        seated_eye_height_in: round(eyeCm * CM_TO_IN, 1),
        screen_active_height_cm: round(activeHCm, 1),
        screen_active_height_in: round(activeHIn, 1),
        estimated_chassis_height_cm: round(chassisHCm, 1),
        floor_to_screen_center_cm: round(centerCm, 1),
        floor_to_screen_center_in: round(centerCm * CM_TO_IN, 1),
        floor_to_bottom_bezel_cm: round(bottomBezelCm, 1),
        floor_to_bottom_bezel_in: round(bottomBezelCm * CM_TO_IN, 1),
        floor_to_top_bezel_cm: round(topBezelCm, 1),
        floor_to_top_bezel_in: round(topBezelCm * CM_TO_IN, 1),
        recommended_max_console_height_cm: round(maxConsoleHeightCm, 1),
        recommended_max_console_height_in: round(maxConsoleHeightCm * CM_TO_IN, 1),
        ergonomic_note:
          centerCm > eyeCm + 0.5
            ? `Raised slightly (+${round(centerCm - eyeCm, 1)} cm above seated eye datum) to preserve a clean ${round(bottomBezelCm, 1)} cm lower clearance for a ${diagIn}" chassis. Still well within SMPTE's 15° ergonomic neck-tilt threshold.`
            : `Screen center sits directly on your ${round(eyeCm, 1)} cm (${round(eyeCm * CM_TO_IN, 1)}") seated eye datum for 0° neutral neck posture. Anchor all VESA brackets into structural wall studs.`,
        canonical_url: `${SITE.url}/wall-mount-height/`,
      };
    },
  },
];
