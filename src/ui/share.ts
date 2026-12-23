export type ShareOutcome = 'shared' | 'copied' | 'manual' | 'cancelled';

interface ShareData {
  title: string;
  text: string;
  url: string;
}

/**
 * Use the native share sheet when available, otherwise copy the link.
 * Returns 'manual' when neither works, so the UI can show the link to copy by hand.
 */
export async function shareLink(data: ShareData, nav: Navigator = navigator): Promise<ShareOutcome> {
  if (typeof nav.share === 'function') {
    try {
      await nav.share(data);
      return 'shared';
    } catch (err) {
      if ((err as Error)?.name === 'AbortError') return 'cancelled';
      // fall through to copying
    }
  }
  try {
    await nav.clipboard.writeText(data.url);
    return 'copied';
  } catch {
    return 'manual';
  }
}

/** The address of the site's home page, without any #/route. */
export function siteUrl(loc: Location = window.location): string {
  return `${loc.origin}${loc.pathname}`;
}
