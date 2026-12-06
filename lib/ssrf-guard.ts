import dns from 'node:dns/promises';
import { isBlockedHostname, isBlockedIpAddress } from './proxy-utils';

export interface SafeHostCheck {
  ok: true;
  resolvedIps: string[];
}

export interface UnsafeHostCheck {
  ok: false;
  reason: string;
}

/**
 * Validates both the hostname and every resolved DNS address (IPv4 & IPv6)
 * to block SSRF against loopback, private LANs, and cloud metadata services.
 */
export async function validateOutboundTarget(
  urlStr: string
): Promise<SafeHostCheck | UnsafeHostCheck> {
  let parsed: URL;
  try {
    parsed = new URL(urlStr);
  } catch {
    return { ok: false, reason: 'Invalid target URL' };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { ok: false, reason: 'Only HTTP and HTTPS protocols are permitted' };
  }

  if (isBlockedHostname(parsed.hostname)) {
    return { ok: false, reason: 'Access to local or private network addresses is blocked' };
  }

  // If hostname is already an IP literal, we already checked it via isBlockedHostname
  const bareHost = parsed.hostname.replace(/^\[|\]$/g, '');
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(bareHost) || bareHost.includes(':')) {
    if (isBlockedIpAddress(bareHost)) {
      return { ok: false, reason: 'Access to private or reserved IP ranges is blocked' };
    }
    return { ok: true, resolvedIps: [bareHost] };
  }

  try {
    const records = await dns.lookup(bareHost, { all: true });
    if (!records || records.length === 0) {
      return { ok: false, reason: 'Unable to resolve target domain' };
    }
    for (const rec of records) {
      if (isBlockedIpAddress(rec.address)) {
        return {
          ok: false,
          reason: 'Domain resolves to a private or restricted IP address',
        };
      }
    }
    return {
      ok: true,
      resolvedIps: records.map((r) => r.address),
    };
  } catch {
    return { ok: false, reason: 'DNS resolution failed for target domain' };
  }
}
