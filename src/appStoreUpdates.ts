export type AppStoreStatus = 'available' | 'latest' | 'unpublished';

function versionParts(version: string) {
  if (!/^\d+(?:\.\d+){0,2}$/.test(version)) throw new Error('Invalid version');
  const parts = version.split('.').map(Number);
  if (!parts.every(Number.isSafeInteger)) throw new Error('Invalid version');
  return parts;
}

export function isNewerVersion(store: string, installed: string): boolean {
  const a = versionParts(store);
  const b = versionParts(installed);
  for (let i = 0; i < 3; i++) {
    const difference = (a[i] ?? 0) - (b[i] ?? 0);
    if (difference !== 0) return difference > 0;
  }
  return false;
}

export async function checkAppStoreUpdate(
  installed: string, appId: string, bundleId: string, country: string | null,
  lookup: typeof fetch = fetch, timeoutMs = 10_000,
): Promise<AppStoreStatus> {
  versionParts(installed);
  const region = country && /^[a-z]{2}$/i.test(country) ? country.toLowerCase() : 'us';
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await lookup(
      `https://itunes.apple.com/lookup?id=${appId}&country=${region}&entity=software&t=${Date.now()}`,
      { signal: controller.signal, headers: { Accept: 'application/json' }, cache: 'no-store' },
    );
    if (!response.ok) throw new Error('App Store lookup failed');
    const data: unknown = await response.json();
    if (!data || typeof data !== 'object' || !('results' in data) ||
        !Array.isArray(data.results) || !('resultCount' in data) ||
        data.resultCount !== data.results.length) throw new Error('Invalid App Store response');
    if (data.results.length === 0) return 'unpublished';
    const listing = data.results.find((item: unknown) => item && typeof item === 'object' &&
      'trackId' in item && String(item.trackId) === appId);
    if (!listing || listing.bundleId !== bundleId || typeof listing.version !== 'string')
      throw new Error('Invalid App Store listing');
    return isNewerVersion(listing.version, installed) ? 'available' : 'latest';
  } finally {
    clearTimeout(timer);
  }
}
