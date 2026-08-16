import { isIP } from 'node:net';

const blockedHostnames = new Set([
  'localhost',
  'localhost.localdomain',
  'metadata.google.internal',
  'metadata.google.internal.',
]);

export function assertPublicHttpUrl(input: string): URL {
  const url = new URL(input);
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new TypeError('Crawler URLs must use HTTP or HTTPS');
  }
  const hostname = url.hostname.toLowerCase();
  if (blockedHostnames.has(hostname) || hostname.endsWith('.localhost')) {
    throw new TypeError('Local and metadata hosts cannot be crawled');
  }
  if (isIP(hostname) && isForbiddenIp(hostname)) {
    throw new TypeError('Private, reserved, and local network addresses cannot be crawled');
  }
  return url;
}

export function isForbiddenIp(address: string): boolean {
  const normalized = address.replace(/^\[|\]$/g, '').toLowerCase();
  const version = isIP(normalized);
  if (version === 4) return isForbiddenIpv4(normalized);
  if (version === 6) return isForbiddenIpv6(normalized);
  return true;
}

function isForbiddenIpv4(address: string): boolean {
  const octets = address.split('.').map(Number);
  const a = octets[0] ?? -1;
  const b = octets[1] ?? -1;
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 0) ||
    (a === 192 && b === 168) ||
    (a === 198 && (b === 18 || b === 19)) ||
    a >= 224
  );
}

function isForbiddenIpv6(address: string): boolean {
  if (address === '::' || address === '::1') return true;
  if (address.startsWith('fc') || address.startsWith('fd') || /^fe[89ab]/.test(address)) return true;
  if (address.startsWith('ff')) return true;
  if (address.startsWith('2001:db8:')) return true;
  const mapped = address.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/)?.[1];
  return mapped ? isForbiddenIpv4(mapped) : false;
}
