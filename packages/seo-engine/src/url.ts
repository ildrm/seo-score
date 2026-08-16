export interface NormalizeUrlOptions {
  baseUrl?: string;
  sortQueryParameters?: boolean;
  removeTrackingParameters?: boolean;
}

const trackingParameters = new Set(['gclid', 'fbclid', 'msclkid']);

export function normalizeUrl(input: string, options: NormalizeUrlOptions = {}): string {
  const value = input.trim();
  let parsed: URL;
  try {
    parsed = options.baseUrl ? new URL(value, options.baseUrl) : new URL(value);
  } catch {
    throw new TypeError(`Invalid URL: ${input}`);
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new TypeError('Only HTTP and HTTPS URLs are supported');
  }

  parsed.hash = '';
  parsed.hostname = parsed.hostname.toLowerCase();
  if ((parsed.protocol === 'http:' && parsed.port === '80') || (parsed.protocol === 'https:' && parsed.port === '443')) {
    parsed.port = '';
  }

  if (options.removeTrackingParameters) {
    for (const key of [...parsed.searchParams.keys()]) {
      if (key.toLowerCase().startsWith('utm_') || trackingParameters.has(key.toLowerCase())) {
        parsed.searchParams.delete(key);
      }
    }
  }
  if (options.sortQueryParameters) {
    parsed.searchParams.sort();
  }

  parsed.pathname = normalizePath(parsed.pathname);
  return parsed.toString();
}

export function normalizeOrigin(input: string): string {
  const parsed = new URL(normalizeUrl(input));
  return parsed.origin;
}

export function isSameSite(candidate: string, root: string, allowSubdomains = false): boolean {
  const candidateHost = new URL(candidate).hostname;
  const rootHost = new URL(root).hostname;
  return candidateHost === rootHost || (allowSubdomains && candidateHost.endsWith(`.${rootHost}`));
}

function normalizePath(pathname: string): string {
  const segments = pathname.split('/').reduce<string[]>((result, segment) => {
    if (segment === '..') result.pop();
    else if (segment !== '.') result.push(segment);
    return result;
  }, []);
  let result = segments.join('/').replace(/\/\/{2,}/g, '/');
  if (!result.startsWith('/')) result = `/${result}`;
  if (result.length > 1 && result.endsWith('/')) result = result.slice(0, -1);
  return result || '/';
}
