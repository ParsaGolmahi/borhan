export interface ParsedVideoLink {
  platform: 'aparat' | 'youtube';
  videoUrl: string;
  embedUrl: string;
  videoId: string;
}

const APARAT_HOSTS = new Set(['aparat.com', 'www.aparat.com', 'm.aparat.com']);
const YOUTUBE_HOSTS = new Set(['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtu.be']);

/**
 * Strictly validates and parses Aparat or YouTube URLs into safe embed URLs.
 * Rejects javascript:, data:, and any non-allowlisted domains.
 */
export function parseSafeVideoUrl(rawInput: string): ParsedVideoLink | null {
  const trimmed = String(rawInput || '').trim();
  if (!trimmed) return null;

  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    return null;
  }

  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    return null;
  }

  const host = url.hostname.toLowerCase();

  if (APARAT_HOSTS.has(host)) {
    // Supports https://www.aparat.com/v/AbC123 or .../videohash/AbC123/...
    const matchV = url.pathname.match(/^\/v\/([A-Za-z0-9_-]{3,32})\/?$/);
    const matchEmbed = url.pathname.match(/\/videohash\/([A-Za-z0-9_-]{3,32})(?:\/|$)/);
    const hash = matchV?.[1] || matchEmbed?.[1];
    if (!hash) return null;
    return {
      platform: 'aparat',
      videoId: hash,
      videoUrl: `https://www.aparat.com/v/${hash}`,
      embedUrl: `https://www.aparat.com/video/video/embed/videohash/${hash}/vt/frame`,
    };
  }

  if (YOUTUBE_HOSTS.has(host)) {
    let id: string | null = null;
    if (host === 'youtu.be') {
      const m = url.pathname.match(/^\/([A-Za-z0-9_-]{11})\/?$/);
      id = m?.[1] || null;
    } else if (url.pathname === '/watch') {
      const v = url.searchParams.get('v') || '';
      if (/^[A-Za-z0-9_-]{11}$/.test(v)) id = v;
    } else {
      const m = url.pathname.match(/^\/(?:embed|shorts|live)\/([A-Za-z0-9_-]{11})\/?$/);
      id = m?.[1] || null;
    }

    if (!id) return null;
    return {
      platform: 'youtube',
      videoId: id,
      videoUrl: `https://www.youtube.com/watch?v=${id}`,
      embedUrl: `https://www.youtube-nocookie.com/embed/${id}`,
    };
  }

  return null;
}
