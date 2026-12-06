import dns from 'node:dns/promises';
import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface OutboundIpResult {
  ip: string | null;
  provider: string | null;
  latencyMs: number | null;
  error?: string;
}

const IP_PROVIDERS: Array<{ name: string; url: string; parse: (txt: string) => string | null }> = [
  {
    name: 'ipify',
    url: 'https://api.ipify.org?format=json',
    parse: (txt) => {
      try {
        const parsed = JSON.parse(txt) as { ip?: unknown };
        return typeof parsed.ip === 'string' ? parsed.ip.trim() : null;
      } catch {
        return null;
      }
    },
  },
  {
    name: 'icanhazip',
    url: 'https://icanhazip.com',
    parse: (txt) => {
      const cleaned = txt.trim();
      return cleaned.length > 0 && cleaned.length < 64 ? cleaned : null;
    },
  },
];

async function fetchPublicOutboundIp(): Promise<OutboundIpResult> {
  for (const provider of IP_PROVIDERS) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const start = Date.now();
    try {
      const res = await fetch(provider.url, {
        signal: controller.signal,
        cache: 'no-store',
        headers: { Accept: 'application/json, text/plain' },
      });
      if (!res.ok) continue;
      const text = await res.text();
      const ip = provider.parse(text);
      if (ip) {
        return {
          ip,
          provider: provider.name,
          latencyMs: Date.now() - start,
        };
      }
    } catch {
      // Try next provider
    } finally {
      clearTimeout(timer);
    }
  }

  return {
    ip: null,
    provider: null,
    latencyMs: null,
    error: 'Outbound IP lookup timed out or is restricted in this network environment.',
  };
}

function resolveGatewayOrigin(req: NextRequest): {
  gatewayUrl: string;
  hostname: string;
  protocol: string;
} {
  const candidates = [
    process.env.RENDER_EXTERNAL_URL?.trim(),
    process.env.APP_URL?.trim(),
  ];

  for (const envUrl of candidates) {
    if (envUrl && /^https?:\/\//i.test(envUrl) && envUrl !== 'MY_APP_URL') {
      try {
        const parsed = new URL(envUrl);
        return {
          gatewayUrl: parsed.origin,
          hostname: parsed.hostname,
          protocol: parsed.protocol.replace(':', '').toUpperCase(),
        };
      } catch {
        // Try next candidate
      }
    }
  }

  const forwardedProto = req.headers.get('x-forwarded-proto')?.split(',')[0]?.trim();
  const forwardedHost = req.headers.get('x-forwarded-host')?.split(',')[0]?.trim();
  const hostHeader = forwardedHost || req.headers.get('host') || 'localhost:3000';
  const safeHost = hostHeader.replace(/[^a-zA-Z0-9.:-]/g, '') || 'localhost:3000';
  const safeProto =
    forwardedProto === 'https' ||
    safeHost.endsWith('.run.app') ||
    safeHost.endsWith('.onrender.com')
      ? 'https'
      : 'http';
  const hostname = safeHost.split(':')[0] || 'localhost';

  return {
    gatewayUrl: `${safeProto}://${safeHost}`,
    hostname,
    protocol: safeProto.toUpperCase(),
  };
}

function inferRegion(hostname: string): string {
  if (process.env.RENDER_REGION) return `render-${process.env.RENDER_REGION}`;
  const runAppMatch = hostname.match(/\.([a-z]+-[a-z]+\d+)\.run\.app$/i);
  if (runAppMatch) return runAppMatch[1];
  if (process.env.CLOUD_RUN_REGION) return process.env.CLOUD_RUN_REGION;
  if (hostname === 'localhost' || hostname === '127.0.0.1') return 'local-dev';
  return 'cloud-gateway';
}

export async function GET(req: NextRequest) {
  const gateway = resolveGatewayOrigin(req);

  const [outbound, dnsRecords] = await Promise.all([
    fetchPublicOutboundIp(),
    gateway.hostname !== 'localhost' && !/^\d+\.\d+\.\d+\.\d+$/.test(gateway.hostname)
      ? dns.lookup(gateway.hostname, { all: true }).catch(() => [])
      : Promise.resolve([]),
  ]);

  const gatewayDnsIps = Array.from(new Set(dnsRecords.map((r) => r.address))).sort((a, b) => {
    const aV4 = !a.includes(':');
    const bV4 = !b.includes(':');
    if (aV4 === bV4) return 0;
    return aV4 ? -1 : 1;
  });

  return NextResponse.json(
    {
      gatewayUrl: gateway.gatewayUrl,
      hostname: gateway.hostname,
      protocol: gateway.protocol,
      region: inferRegion(gateway.hostname),
      outboundIp: outbound.ip,
      outboundProvider: outbound.provider,
      latencyMs: outbound.latencyMs,
      outboundError: outbound.error ?? null,
      gatewayDnsIps,
      checkedAt: new Date().toISOString(),
    },
    {
      headers: {
        'Cache-Control': 'no-store',
      },
    }
  );
}
