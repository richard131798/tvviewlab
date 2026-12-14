/**
 * Modern native Web Share API (with image file support) + compact URL-safe
 * `?c=` friend-challenge codec for viral loop apps.
 */

export interface SharePayload {
  title: string;
  text: string;
  url?: string;
  canvas?: HTMLCanvasElement | null;
  fileName?: string;
}

export type ShareOutcome = 'native-file' | 'native-text' | 'download-copy' | 'copy';

export async function shareCanvasOrText(payload: SharePayload): Promise<ShareOutcome> {
  const shareUrl = payload.url || (typeof window !== 'undefined' ? window.location.href : '');
  const fileName = payload.fileName || 'result-card.png';

  let file: File | null = null;
  if (payload.canvas && typeof payload.canvas.toBlob === 'function') {
    const blob = await new Promise<Blob | null>((resolve) => payload.canvas!.toBlob(resolve, 'image/png', 0.95));
    if (blob && typeof File !== 'undefined') {
      file = new File([blob], fileName, { type: 'image/png' });
    }
  }

  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      if (file && typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: payload.title,
          text: payload.text,
          url: shareUrl,
          files: [file],
        });
        return 'native-file';
      }
      await navigator.share({
        title: payload.title,
        text: payload.text,
        url: shareUrl,
      });
      return 'native-text';
    } catch (err: unknown) {
      if ((err as { name?: string })?.name === 'AbortError') return 'native-text';
    }
  }

  if (payload.canvas) {
    try {
      const a = document.createElement('a');
      a.download = fileName;
      a.href = payload.canvas.toDataURL('image/png');
      a.click();
    } catch {}
  }

  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(`${payload.text}\n${shareUrl}`.trim());
    }
  } catch {}

  return payload.canvas ? 'download-copy' : 'copy';
}

export function encodeChallenge(data: Record<string, unknown>): string {
  try {
    const bytes = new TextEncoder().encode(JSON.stringify(data));
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  } catch {
    return '';
  }
}

export function decodeChallenge<T = Record<string, unknown>>(raw: string | null | undefined): T | null {
  if (!raw || typeof raw !== 'string') return null;
  try {
    const clean = raw.trim().replace(/-/g, '+').replace(/_/g, '/');
    const padded = clean + '='.repeat((4 - (clean.length % 4)) % 4);
    const bin = atob(padded);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return JSON.parse(new TextDecoder().decode(bytes)) as T;
  } catch {
    return null;
  }
}

export function buildChallengeUrl(baseUrl: string, data: Record<string, unknown>): string {
  const code = encodeChallenge(data);
  if (!code) return baseUrl;
  try {
    const u = new URL(baseUrl);
    u.searchParams.set('c', code);
    return u.toString();
  } catch {
    return `${baseUrl}${baseUrl.includes('?') ? '&' : '?'}c=${encodeURIComponent(code)}`;
  }
}
