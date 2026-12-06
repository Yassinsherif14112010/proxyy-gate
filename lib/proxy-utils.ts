export type UserAgentProfile = 'chrome' | 'firefox' | 'mobile' | 'minimal';

export type SearchEngineId =
  | 'duckduckgo'
  | 'google'
  | 'bing'
  | 'ddg-lite'
  | 'brave'
  | 'yahoo'
  | 'yandex'
  | 'ecosia'
  | 'wikipedia-ar'
  | 'youtube';

export interface SearchEngineDefinition {
  id: SearchEngineId;
  nameAr: string;
  nameEn: string;
  host: string;
  buildUrl: (encodedQuery: string) => string;
}

export const SEARCH_ENGINES: SearchEngineDefinition[] = [
  {
    id: 'duckduckgo',
    nameAr: 'DuckDuckGo',
    nameEn: 'DuckDuckGo',
    host: 'html.duckduckgo.com',
    buildUrl: (q) => `https://html.duckduckgo.com/html/?q=${q}`,
  },
  {
    id: 'google',
    nameAr: 'جوجل Google',
    nameEn: 'Google',
    host: 'google.com',
    buildUrl: (q) => `https://www.google.com/search?q=${q}`,
  },
  {
    id: 'bing',
    nameAr: 'بينج Bing',
    nameEn: 'Bing',
    host: 'bing.com',
    buildUrl: (q) => `https://www.bing.com/search?q=${q}`,
  },
  {
    id: 'ddg-lite',
    nameAr: 'DuckDuckGo خفيف',
    nameEn: 'DuckDuckGo Lite',
    host: 'lite.duckduckgo.com',
    buildUrl: (q) => `https://lite.duckduckgo.com/lite/?q=${q}`,
  },
  {
    id: 'brave',
    nameAr: 'Brave Search',
    nameEn: 'Brave Search',
    host: 'search.brave.com',
    buildUrl: (q) => `https://search.brave.com/search?q=${q}`,
  },
  {
    id: 'yahoo',
    nameAr: 'ياهو Yahoo',
    nameEn: 'Yahoo',
    host: 'search.yahoo.com',
    buildUrl: (q) => `https://search.yahoo.com/search?p=${q}`,
  },
  {
    id: 'yandex',
    nameAr: 'ياندكس Yandex',
    nameEn: 'Yandex',
    host: 'yandex.com',
    buildUrl: (q) => `https://yandex.com/search/?text=${q}`,
  },
  {
    id: 'ecosia',
    nameAr: 'Ecosia',
    nameEn: 'Ecosia',
    host: 'ecosia.org',
    buildUrl: (q) => `https://www.ecosia.org/search?q=${q}`,
  },
  {
    id: 'wikipedia-ar',
    nameAr: 'ويكيبيديا العربية',
    nameEn: 'Arabic Wikipedia',
    host: 'ar.wikipedia.org',
    buildUrl: (q) => `https://ar.wikipedia.org/w/index.php?search=${q}`,
  },
  {
    id: 'youtube',
    nameAr: 'يوتيوب YouTube',
    nameEn: 'YouTube',
    host: 'youtube.com',
    buildUrl: (q) => `https://www.youtube.com/results?search_query=${q}`,
  },
];

export type ProxyRenderMode = 'direct' | 'framed';

export interface ProxyOptions {
  stripScripts: boolean;
  userAgent: UserAgentProfile;
  searchEngine: SearchEngineId;
  blockImages: boolean;
  renderMode: ProxyRenderMode;
}

export type ProxyRewriteOptions = Partial<
  Pick<
    ProxyOptions,
    'stripScripts' | 'userAgent' | 'blockImages' | 'renderMode' | 'searchEngine'
  >
>;

export const DEFAULT_PROXY_OPTIONS: ProxyOptions = {
  stripScripts: false,
  userAgent: 'chrome',
  searchEngine: 'duckduckgo',
  blockImages: false,
  renderMode: 'direct',
};

export const USER_AGENT_STRINGS: Record<UserAgentProfile, string> = {
  chrome:
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  firefox:
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:132.0) Gecko/20100101 Firefox/132.0',
  mobile:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
  minimal: 'MasarWebProxy/1.0 (+https://masar.proxy)',
};

export interface NormalizeResult {
  ok: true;
  url: string;
  isSearch: boolean;
}

export interface NormalizeError {
  ok: false;
  code: 'EMPTY' | 'INVALID_SCHEME' | 'INVALID_URL' | 'BLOCKED_HOST';
}

const BLOCKED_HOSTNAMES = new Set([
  'localhost',
  'localhost.localdomain',
  'ip6-localhost',
  'ip6-loopback',
  'metadata.google.internal',
  'metadata',
  'instance-data',
  '0.0.0.0',
]);

/**
 * Checks whether an IPv4 string belongs to loopback, private, link-local,
 * carrier-grade NAT, multicast, or reserved ranges.
 */
export function isPrivateOrReservedIPv4(ip: string): boolean {
  const parts = ip.split('.');
  if (parts.length !== 4) return true;
  const nums = parts.map((p) => {
    if (!/^\d+$/.test(p)) return -1;
    const n = Number(p);
    return n >= 0 && n <= 255 ? n : -1;
  });
  if (nums.some((n) => n < 0)) return true;

  const [a, b] = nums;
  if (a === 0) return true; // 0.0.0.0/8
  if (a === 10) return true; // 10.0.0.0/8
  if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 CGNAT
  if (a === 127) return true; // 127.0.0.0/8 loopback
  if (a === 169 && b === 254) return true; // 169.254.0.0/16 link-local & cloud metadata
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
  if (a === 192 && b === 0 && nums[2] === 0) return true; // 192.0.0.0/24
  if (a === 192 && b === 0 && nums[2] === 2) return true; // TEST-NET-1
  if (a === 192 && b === 168) return true; // 192.168.0.0/16
  if (a === 198 && (b === 18 || b === 19)) return true; // 198.18.0.0/15
  if (a === 198 && b === 51 && nums[2] === 100) return true; // TEST-NET-2
  if (a === 203 && b === 0 && nums[2] === 113) return true; // TEST-NET-3
  if (a >= 224) return true; // multicast & reserved 224.0.0.0/4+
  return false;
}

/**
 * Checks whether an IPv6 string (with or without brackets) is loopback,
 * unique-local, link-local, multicast, unspecified, or IPv4-mapped private.
 */
export function isPrivateOrReservedIPv6(rawIp: string): boolean {
  const ip = rawIp.trim().toLowerCase().replace(/^\[|\]$/g, '').split('%')[0];
  if (!ip) return true;
  if (
    ip === '::' ||
    ip === '::1' ||
    ip === '0:0:0:0:0:0:0:1' ||
    ip === '0:0:0:0:0:0:0:0'
  ) {
    return true;
  }

  // IPv4-mapped IPv6 like ::ffff:127.0.0.1 or ::ffff:7f00:1
  if (ip.startsWith('::ffff:')) {
    const tail = ip.slice('::ffff:'.length);
    if (tail.includes('.')) {
      return isPrivateOrReservedIPv4(tail);
    }
    const hexParts = tail.split(':');
    if (hexParts.length === 2) {
      const hi = parseInt(hexParts[0], 16);
      const lo = parseInt(hexParts[1], 16);
      if (!Number.isNaN(hi) && !Number.isNaN(lo)) {
        const ipv4 = `${(hi >> 8) & 255}.${hi & 255}.${(lo >> 8) & 255}.${lo & 255}`;
        return isPrivateOrReservedIPv4(ipv4);
      }
    }
    return true;
  }

  const firstSegment = ip.split(':')[0];
  if (!firstSegment) {
    if (ip.includes('.')) {
      const maybeV4 = ip.slice(ip.lastIndexOf(':') + 1);
      return isPrivateOrReservedIPv4(maybeV4);
    }
    return true;
  }
  const firstVal = parseInt(firstSegment, 16);
  if (Number.isNaN(firstVal)) return true;

  if ((firstVal & 0xfe00) === 0xfc00) return true; // fc00::/7 ULA
  if ((firstVal & 0xffc0) === 0xfe80) return true; // fe80::/10 Link-local
  if ((firstVal & 0xffc0) === 0xfec0) return true; // fec0::/10 Site-local
  if ((firstVal & 0xff00) === 0xff00) return true; // ff00::/8 Multicast
  if ((firstVal & 0xff00) === 0x0000) return true; // 0000::/8 Reserved
  if (ip.startsWith('2001:db8:') || ip.startsWith('2001:0db8:')) return true;

  return false;
}

/**
 * Checks whether an IP address (v4 or v6) is unsafe to fetch from the server.
 */
export function isBlockedIpAddress(ip: string): boolean {
  const clean = ip.trim().replace(/^\[|\]$/g, '');
  if (clean.includes(':')) {
    return isPrivateOrReservedIPv6(clean);
  }
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(clean)) {
    return isPrivateOrReservedIPv4(clean);
  }
  return true;
}

/**
 * Static hostname check before DNS resolution.
 */
export function isBlockedHostname(hostname: string): boolean {
  const lower = hostname.trim().toLowerCase().replace(/\.$/, '');
  if (!lower) return true;
  if (BLOCKED_HOSTNAMES.has(lower)) return true;
  if (
    lower.endsWith('.localhost') ||
    lower.endsWith('.local') ||
    lower.endsWith('.internal') ||
    lower.endsWith('.lan') ||
    lower.endsWith('.home.arpa')
  ) {
    return true;
  }
  if (/^(0x[0-9a-f]+|\d+)$/i.test(lower)) {
    return true;
  }
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(lower) || lower.includes(':')) {
    return isBlockedIpAddress(lower);
  }
  return false;
}

/**
 * Builds a search URL for the selected search engine.
 */
export function buildSearchUrl(
  query: string,
  searchEngine: SearchEngineId = 'duckduckgo'
): string {
  const engine =
    SEARCH_ENGINES.find((item) => item.id === searchEngine) ?? SEARCH_ENGINES[0];
  return engine.buildUrl(encodeURIComponent(query.trim()));
}

/**
 * Normalizes a user-typed URL or search phrase into a validated http/https URL.
 */
export function normalizeUserInput(
  rawInput: string,
  searchEngine: SearchEngineId = 'duckduckgo'
): NormalizeResult | NormalizeError {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { ok: false, code: 'EMPTY' };
  }

  // Explicitly block dangerous schemes
  const schemeMatch = trimmed.match(/^([a-zA-Z][a-zA-Z0-9+.-]*):/);
  if (schemeMatch) {
    const scheme = schemeMatch[1].toLowerCase();
    if (scheme !== 'http' && scheme !== 'https') {
      return { ok: false, code: 'INVALID_SCHEME' };
    }
  }

  const hasSpaces = /\s/.test(trimmed);
  const looksLikeUrl =
    /^https?:\/\//i.test(trimmed) ||
    (!hasSpaces &&
      (/^localhost(:\d+)?(\/|$)/i.test(trimmed) ||
        /^\[?[0-9a-f:.]+\]?(:\d+)?(\/|$)/i.test(trimmed) ||
        /^[a-zA-Z0-9-]+(\.[a-zA-Z0-9-]+)+(:\d+)?(\/.*)?$/.test(trimmed)));

  if (!looksLikeUrl) {
    return {
      ok: true,
      url: buildSearchUrl(trimmed, searchEngine),
      isSearch: true,
    };
  }

  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    return { ok: false, code: 'INVALID_URL' };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { ok: false, code: 'INVALID_SCHEME' };
  }

  if (isBlockedHostname(parsed.hostname)) {
    return { ok: false, code: 'BLOCKED_HOST' };
  }

  return { ok: true, url: parsed.toString(), isSearch: false };
}

/**
 * Builds the internal /api/proxy URL with optional flags.
 */
export function buildProxyApiUrl(
  targetUrl: string,
  options?: ProxyRewriteOptions,
  origin = ''
): string {
  const params = new URLSearchParams();
  params.set('url', targetUrl);
  const isDirect = options?.renderMode === 'direct';
  if (isDirect) {
    params.set('mode', 'direct');
  }
  if (options?.stripScripts || isDirect) {
    params.set('stripScripts', '1');
  }
  if (options?.userAgent && options.userAgent !== 'chrome') {
    params.set('ua', options.userAgent);
  }
  if (options?.blockImages) {
    params.set('blockImages', '1');
  }
  if (isDirect && options?.searchEngine && options.searchEngine !== 'duckduckgo') {
    params.set('engine', options.searchEngine);
  }
  return `${origin}/api/proxy?${params.toString()}`;
}

/**
 * Builds a shareable direct entry URL into the Masar Proxy UI for a target site.
 */
export function buildShareableViewerUrl(targetUrl: string, origin: string): string {
  const cleanOrigin = origin.replace(/\/$/, '');
  const params = new URLSearchParams();
  params.set('url', targetUrl);
  return `${cleanOrigin}/?${params.toString()}`;
}

/**
 * Decodes common HTML entities in attribute values (especially &amp; in stylesheet/link URLs)
 * before URL resolution so query strings are never corrupted.
 */
export function decodeHtmlAttributeEntities(raw: string): string {
  return raw
    .replace(/&amp;/gi, '&')
    .replace(/&#38;/g, '&')
    .replace(/&#x26;/gi, '&');
}

function escapeHtmlAttrValue(val: string): string {
  return val
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/**
 * Resolves a relative/protocol-relative resource reference against the target page URL
 * and wraps it in /api/proxy?url=... while leaving anchors, mailto, tel, data, javascript untouched.
 */
export function rewriteResourceUrl(
  rawRef: string,
  baseUrl: string,
  options?: ProxyRewriteOptions
): string {
  const decoded = decodeHtmlAttributeEntities(rawRef).trim();
  if (!decoded) return rawRef;
  if (/^(javascript:|vbscript:)/i.test(decoded)) {
    return '#';
  }
  if (
    decoded.startsWith('#') ||
    /^(data:|blob:|mailto:|tel:|about:)/i.test(decoded) ||
    decoded.startsWith('/api/proxy?') ||
    decoded === '/api/proxy'
  ) {
    return rawRef;
  }

  try {
    const resolved = new URL(decoded, baseUrl);
    if (resolved.protocol !== 'http:' && resolved.protocol !== 'https:') {
      return rawRef;
    }
    if (isBlockedHostname(resolved.hostname)) {
      return '#blocked-internal-url';
    }
    return buildProxyApiUrl(resolved.toString(), options);
  } catch {
    return rawRef;
  }
}

/**
 * Rewrites url(...) and @import rules inside CSS stylesheets.
 */
export function rewriteCssUrls(
  css: string,
  baseUrl: string,
  options?: ProxyRewriteOptions
): string {
  let out = css.replace(
    /url\(\s*(?:'([^']+)'|"([^"]+)"|([^)'"\s]+))\s*\)/gi,
    (_match, q1, q2, bare) => {
      const target = q1 ?? q2 ?? bare ?? '';
      const rewritten = rewriteResourceUrl(target, baseUrl, options);
      return `url("${rewritten}")`;
    }
  );

  out = out.replace(
    /@import\s+(?:'([^']+)'|"([^"]+)")/gi,
    (_match, q1, q2) => {
      const target = q1 ?? q2 ?? '';
      const rewritten = rewriteResourceUrl(target, baseUrl, options);
      return `@import "${rewritten}"`;
    }
  );

  return out;
}

/**
 * Rewrites srcset attribute values (comma-separated "url descriptor" items).
 */
export function rewriteSrcset(
  srcset: string,
  baseUrl: string,
  options?: ProxyRewriteOptions
): string {
  return srcset
    .split(',')
    .map((entry) => {
      const parts = entry.trim().split(/\s+/);
      if (!parts[0]) return entry;
      parts[0] = rewriteResourceUrl(parts[0], baseUrl, options);
      return parts.join(' ');
    })
    .join(', ');
}

/**
 * Rewrites <form> elements so GET submissions never lose the destination URL
 * when the browser replaces the form action's query string with form inputs.
 */
export function rewriteHtmlForms(
  html: string,
  finalUrl: string,
  options?: ProxyRewriteOptions
): string {
  return html.replace(/<form\b([^>]*)>/gi, (fullTag, rawAttrs: string) => {
    const methodMatch = rawAttrs.match(/\bmethod\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
    const method = (methodMatch?.[1] ?? methodMatch?.[2] ?? methodMatch?.[3] ?? 'get')
      .trim()
      .toLowerCase();

    const actionMatch = rawAttrs.match(/\baction\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
    const rawAction = decodeHtmlAttributeEntities(
      actionMatch?.[1] ?? actionMatch?.[2] ?? actionMatch?.[3] ?? ''
    ).trim();

    let resolvedAction: string;
    try {
      const parsed = new URL(rawAction || finalUrl, finalUrl);
      if (
        (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') ||
        isBlockedHostname(parsed.hostname)
      ) {
        return fullTag;
      }
      resolvedAction = parsed.toString();
    } catch {
      resolvedAction = finalUrl;
    }

    if (method === 'post') {
      const proxyAction = escapeHtmlAttrValue(buildProxyApiUrl(resolvedAction, options));
      if (actionMatch) {
        const updatedAttrs = rawAttrs.replace(
          /\baction\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/i,
          `action="${proxyAction}"`
        );
        return `<form${updatedAttrs}>`;
      }
      return `<form${rawAttrs} action="${proxyAction}">`;
    }

    // For GET forms: action="/api/proxy" + hidden inputs preserve target & options
    const updatedAttrs = actionMatch
      ? rawAttrs.replace(
          /\baction\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/i,
          'action="/api/proxy"'
        )
      : `${rawAttrs} action="/api/proxy"`;

    const isDirect = options?.renderMode === 'direct';
    const hiddenFields: string[] = [
      `<input type="hidden" name="__masar_target" value="${escapeHtmlAttrValue(resolvedAction)}" />`,
    ];
    if (isDirect) {
      hiddenFields.push(`<input type="hidden" name="mode" value="direct" />`);
    }
    if (options?.stripScripts || isDirect) {
      hiddenFields.push(`<input type="hidden" name="stripScripts" value="1" />`);
    }
    if (options?.userAgent && options.userAgent !== 'chrome') {
      hiddenFields.push(
        `<input type="hidden" name="ua" value="${escapeHtmlAttrValue(options.userAgent)}" />`
      );
    }
    if (options?.blockImages) {
      hiddenFields.push(`<input type="hidden" name="blockImages" value="1" />`);
    }
    if (isDirect && options?.searchEngine && options.searchEngine !== 'duckduckgo') {
      hiddenFields.push(
        `<input type="hidden" name="engine" value="${escapeHtmlAttrValue(options.searchEngine)}" />`
      );
    }

    return `<form${updatedAttrs}>${hiddenFields.join('')}`;
  });
}

/**
 * Builds a zero-JS, collapsible floating navigation dock for Direct Mode
 * so users can search, change URLs, switch to Framed Mode, or return home
 * even with scripts stripped for same-origin security.
 */
function buildDirectModeDockHtml(finalUrl: string, options?: ProxyRewriteOptions): string {
  const safeUrlAttr = escapeHtmlAttrValue(finalUrl);
  const safeHostText = escapeHtmlAttrValue(getDisplayHost(finalUrl));
  const framedViewerParams = new URLSearchParams();
  framedViewerParams.set('url', finalUrl);
  framedViewerParams.set('mode', 'framed');
  const safeFramedHref = escapeHtmlAttrValue(`/?${framedViewerParams.toString()}`);

  const extraInputs: string[] = [
    `<input type="hidden" name="mode" value="direct" />`,
    `<input type="hidden" name="stripScripts" value="1" />`,
  ];
  if (options?.userAgent && options.userAgent !== 'chrome') {
    extraInputs.push(
      `<input type="hidden" name="ua" value="${escapeHtmlAttrValue(options.userAgent)}" />`
    );
  }
  if (options?.blockImages) {
    extraInputs.push(`<input type="hidden" name="blockImages" value="1" />`);
  }
  if (options?.searchEngine && options.searchEngine !== 'duckduckgo') {
    extraInputs.push(
      `<input type="hidden" name="engine" value="${escapeHtmlAttrValue(options.searchEngine)}" />`
    );
  }

  return `<style data-masar-direct-style="1">
#masar-direct-dock{position:fixed!important;top:10px!important;right:10px!important;z-index:2147483647!important;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif!important;direction:rtl!important;max-width:calc(100vw - 20px)!important;margin:0!important;padding:0!important;box-sizing:border-box!important;}
#masar-direct-dock *{box-sizing:border-box!important;font-family:inherit!important;}
#masar-direct-dock>summary{list-style:none!important;cursor:pointer!important;display:inline-flex!important;align-items:center!important;gap:6px!important;height:36px!important;padding:0 12px!important;border-radius:10px!important;background:rgba(15,23,42,0.88)!important;color:#f8fafc!important;border:1px solid rgba(255,255,255,0.16)!important;font-size:12px!important;font-weight:600!important;line-height:1!important;box-shadow:0 4px 14px rgba(15,23,42,0.22)!important;user-select:none!important;white-space:nowrap!important;}
#masar-direct-dock>summary::-webkit-details-marker{display:none!important;}
#masar-direct-dock[open]>summary{border-bottom-left-radius:0!important;border-bottom-right-radius:0!important;background:#0f172a!important;}
#masar-direct-panel{display:flex!important;flex-wrap:wrap!important;align-items:center!important;gap:8px!important;padding:10px!important;background:#0f172a!important;color:#f8fafc!important;border:1px solid rgba(255,255,255,0.14)!important;border-radius:12px 0 12px 12px!important;box-shadow:0 10px 28px rgba(15,23,42,0.34)!important;width:min(560px,calc(100vw - 20px))!important;}
#masar-direct-panel form{display:flex!important;flex:1 1 240px!important;gap:6px!important;margin:0!important;padding:0!important;}
#masar-direct-panel input[type="text"]{flex:1 1 auto!important;min-width:120px!important;height:36px!important;padding:0 10px!important;border-radius:8px!important;border:1px solid #334155!important;background:#1e293b!important;color:#f8fafc!important;font-size:13px!important;direction:ltr!important;outline:none!important;}
#masar-direct-panel button,#masar-direct-panel a{display:inline-flex!important;align-items:center!important;justify-content:center!important;height:36px!important;padding:0 12px!important;border-radius:8px!important;font-size:12px!important;font-weight:600!important;text-decoration:none!important;white-space:nowrap!important;cursor:pointer!important;border:none!important;}
#masar-direct-panel button[type="submit"]{background:#0f766e!important;color:#ffffff!important;}
#masar-direct-panel a.masar-btn-secondary{background:#1e293b!important;color:#e2e8f0!important;border:1px solid #334155!important;}
#masar-direct-host{width:100%!important;font-size:11px!important;color:#94a3b8!important;direction:ltr!important;text-align:right!important;overflow:hidden!important;text-overflow:ellipsis!important;white-space:nowrap!important;}
</style>
<details id="masar-direct-dock" data-masar-direct-dock="1">
  <summary aria-label="بوابة مسار">بوابة مسار</summary>
  <div id="masar-direct-panel">
    <form action="/api/proxy" method="get">
      ${extraInputs.join('')}
      <input type="text" name="__masar_input" value="${safeUrlAttr}" placeholder="رابط موقع أو كلمة بحث..." aria-label="رابط الموقع أو كلمة البحث" />
      <button type="submit">انتقال</button>
    </form>
    <a class="masar-btn-secondary" href="/">الرئيسية</a>
    <a class="masar-btn-secondary" href="${safeFramedHref}">وضع الإطار</a>
    <div id="masar-direct-host">${safeHostText}</div>
  </div>
</details>`;
}

/**
 * Rewrites a fetched HTML document so navigation, forms, stylesheets, images,
 * and subresources route through /api/proxy and report navigation back to the parent shell.
 */
export function rewriteHtmlDocument(
  html: string,
  finalUrl: string,
  options?: ProxyRewriteOptions
): string {
  let out = html;
  const isDirect = options?.renderMode === 'direct';
  const effectiveStripScripts = Boolean(options?.stripScripts) || isDirect;
  const effectiveOptions: ProxyRewriteOptions = {
    ...options,
    stripScripts: effectiveStripScripts,
  };

  // Remove <base> tags so relative URLs don't bypass proxy rewriting
  out = out.replace(/<base\b[^>]*>/gi, '');

  // Remove CSP and X-Frame-Options meta tags that could block proxied rendering
  out = out.replace(
    /<meta\b[^>]*http-equiv\s*=\s*["']?(?:content-security-policy|x-frame-options)["']?[^>]*>/gi,
    ''
  );

  // Rewrite meta refresh redirects
  out = out.replace(
    /(<meta\b[^>]*http-equiv\s*=\s*["']?refresh["']?[^>]*content\s*=\s*["']\s*\d+\s*;\s*url=)([^"'>]+)(["'][^>]*>)/gi,
    (_m, pre, urlPart, post) =>
      `${pre}${rewriteResourceUrl(urlPart, finalUrl, effectiveOptions)}${post}`
  );

  // Strip scripts, inline event handlers, and srcdoc in Safe No-JS or Direct same-origin mode
  if (effectiveStripScripts) {
    out = out.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
    out = out.replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');
    out = out.replace(/\ssrcdoc\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');
  }

  // Optionally block images to save bandwidth
  if (options?.blockImages) {
    out = out.replace(/<img\b[^>]*>/gi, '');
  }

  // Rewrite <form> elements BEFORE generic attribute rewriting so GET forms keep target URL
  out = rewriteHtmlForms(out, finalUrl, effectiveOptions);

  // Rewrite inline <style> blocks
  out = out.replace(
    /(<style\b[^>]*>)([\s\S]*?)(<\/style>)/gi,
    (_m, open, body, close) =>
      `${open}${rewriteCssUrls(body, finalUrl, effectiveOptions)}${close}`
  );

  // Rewrite inline style="..." url(...)
  out = out.replace(
    /(\sstyle\s*=\s*)(?:"([^"]*)"|'([^']*)')/gi,
    (_m, attr, dq, sq) => {
      const val = dq ?? sq ?? '';
      if (!val.includes('url(')) return _m;
      const rewritten = rewriteCssUrls(val, finalUrl, effectiveOptions).replace(/"/g, "'");
      return `${attr}"${rewritten}"`;
    }
  );

  // Rewrite srcset attributes
  out = out.replace(
    /(\ssrcset\s*=\s*)(?:"([^"]*)"|'([^']*)')/gi,
    (_m, attr, dq, sq) => {
      const val = dq ?? sq ?? '';
      return `${attr}"${escapeHtmlAttrValue(rewriteSrcset(val, finalUrl, effectiveOptions))}"`;
    }
  );

  // Rewrite href, src, poster attributes on HTML elements (action is already handled by rewriteHtmlForms)
  out = out.replace(
    /(\s(?:href|src|poster)\s*=\s*)(?:"([^"]*)"|'([^']*)')/gi,
    (_m, attr, dq, sq) => {
      const val = dq ?? sq ?? '';
      const rewritten = rewriteResourceUrl(val, finalUrl, effectiveOptions);
      return `${attr}"${escapeHtmlAttrValue(rewritten)}"`;
    }
  );

  // Strip integrity & crossorigin attributes on rewritten tags so proxies don't fail SRI checks
  out = out.replace(/\s(?:integrity|crossorigin)\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');

  // Rewrite target="_top" or target="_parent" to target="_self" so navigation stays inside the proxy viewport
  out = out.replace(
    /(\starget\s*=\s*)(?:"(?:_top|_parent)"|'(?:_top|_parent)')/gi,
    '$1"_self"'
  );

  // Inject zero-JS floating dock in Direct Mode, or lightweight postMessage bridge in Framed Mode
  if (isDirect) {
    const dockHtml = buildDirectModeDockHtml(finalUrl, effectiveOptions);
    if (/<body\b[^>]*>/i.test(out)) {
      out = out.replace(/<body\b[^>]*>/i, (bodyOpen) => `${bodyOpen}${dockHtml}`);
    } else {
      out = `${dockHtml}${out}`;
    }
  } else if (!effectiveStripScripts) {
    const safeUrlJson = JSON.stringify(finalUrl).replace(/</g, '\\u003c');
    const bridgeScript = `<script data-masar-bridge="1">(function(){try{window.parent&&window.parent!==window&&window.parent.postMessage({type:"MASAR_PROXY_LOADED",url:${safeUrlJson},title:document.title||""},"*");}catch(e){}})();</script>`;
    if (/<\/head>/i.test(out)) {
      out = out.replace(/<\/head>/i, `${bridgeScript}</head>`);
    } else if (/<\/body>/i.test(out)) {
      out = out.replace(/<\/body>/i, `${bridgeScript}</body>`);
    } else {
      out += bridgeScript;
    }
  }

  return out;
}

/**
 * Extracts a short display hostname from a URL for compact UI rendering.
 */
export function getDisplayHost(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}
