import { NextRequest, NextResponse } from 'next/server';
import {
  ProxyRenderMode,
  SEARCH_ENGINES,
  SearchEngineId,
  USER_AGENT_STRINGS,
  UserAgentProfile,
  buildProxyApiUrl,
  buildSearchUrl,
  normalizeUserInput,
  rewriteCssUrls,
  rewriteHtmlDocument,
} from '@/lib/proxy-utils';
import { validateOutboundTarget } from '@/lib/ssrf-guard';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_REDIRECTS = 6;
const FETCH_TIMEOUT_MS = 18000;
const MAX_BODY_BYTES = 12 * 1024 * 1024; // 12 MB
const REDIRECT_STATUSES = new Set([301, 302, 303, 307, 308]);

const INTERNAL_PROXY_PARAMS = new Set([
  'url',
  '__masar_target',
  '__masar_input',
  'mode',
  'engine',
  'stripScripts',
  'ua',
  'blockImages',
  '_r',
]);

function resolveSearchEngineParam(raw: string | null): SearchEngineId {
  if (raw && SEARCH_ENGINES.some((e) => e.id === raw)) {
    return raw as SearchEngineId;
  }
  return 'duckduckgo';
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function toSafeAsciiHeader(value: string): string {
  try {
    return new URL(value).toString();
  } catch {
    return encodeURI(value).replace(/[^\x20-\x7E]/g, '');
  }
}

function renderProxyErrorHtml(
  title: string,
  detail: string,
  status: number,
  retryTargetUrl?: string,
  renderMode: ProxyRenderMode = 'framed'
): NextResponse {
  const retryHref = retryTargetUrl ? buildProxyApiUrl(retryTargetUrl, { renderMode }) : '';
  const ddgFallbackHref = retryTargetUrl
    ? buildProxyApiUrl(buildSearchUrl(retryTargetUrl, 'duckduckgo'), { renderMode })
    : '';

  const actionsHtml = `<div class="actions">
        ${retryTargetUrl ? `<a class="btn primary" href="${escapeHtml(retryHref)}">إعادة المحاولة</a>` : ''}
        ${retryTargetUrl ? `<a class="btn secondary" href="${escapeHtml(ddgFallbackHref)}">البحث عبر DuckDuckGo</a>` : ''}
        <a class="btn secondary" href="/">العودة لبوابة مسار</a>
      </div>`;

  const html = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(title)}</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; background: #f8fafc; color: #0f172a; margin: 0; padding: 40px 20px; display: flex; align-items: center; justify-content: center; min-height: 100vh; box-sizing: border-box; }
    .box { max-width: 520px; width: 100%; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 28px; }
    h1 { margin: 0 0 10px; font-size: 20px; color: #0f172a; }
    p { margin: 0; font-size: 14px; line-height: 1.75; color: #475569; }
    .actions { margin-top: 20px; display: flex; flex-wrap: wrap; gap: 10px; }
    .btn { display: inline-flex; align-items: center; justify-content: center; padding: 9px 16px; border-radius: 8px; font-size: 13px; font-weight: 600; text-decoration: none; }
    .primary { background: #0f766e; color: #ffffff; }
    .secondary { background: #f1f5f9; color: #0f172a; border: 1px solid #cbd5e1; }
    .code { margin-top: 16px; font-family: ui-monospace, monospace; font-size: 12px; color: #64748b; }
  </style>
</head>
<body>
  <div class="box">
    <h1>${escapeHtml(title)}</h1>
    <p>${escapeHtml(detail)}</p>
    ${actionsHtml}
    <div class="code">HTTP ${status}</div>
  </div>
</body>
</html>`;

  return new NextResponse(html, {
    status,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
      'Cache-Control': 'no-store',
    },
  });
}

/**
 * Resolves the outbound destination URL from:
 * 1) Explicit ?url=...
 * 2) Rewritten GET form hidden input ?__masar_target=... + user form fields
 * 3) Direct search fallback (?q= / ?search= / ?p= / ?text=) or Referer-based form submit
 */
function resolveTargetUrlFromRequest(req: NextRequest): string | null {
  const { searchParams } = new URL(req.url);
  const searchEngine = resolveSearchEngineParam(searchParams.get('engine'));

  const directInput = searchParams.get('__masar_input')?.trim();
  if (directInput) {
    const normalized = normalizeUserInput(directInput, searchEngine);
    return normalized.ok ? normalized.url : null;
  }

  const explicitUrl = searchParams.get('url')?.trim();
  if (explicitUrl) {
    return explicitUrl;
  }

  const formTarget = searchParams.get('__masar_target')?.trim();
  if (formTarget) {
    try {
      const target = new URL(formTarget);
      for (const [key, value] of searchParams.entries()) {
        if (!INTERNAL_PROXY_PARAMS.has(key)) {
          target.searchParams.set(key, value);
        }
      }
      return target.toString();
    } catch {
      return null;
    }
  }

  // Fallback for proxied scripts or forms that submit relative query strings directly to /api/proxy
  const referer = req.headers.get('referer');
  if (referer) {
    try {
      const refUrl = new URL(referer);
      const refTarget = refUrl.searchParams.get('url') || refUrl.searchParams.get('__masar_target');
      if (refTarget) {
        const target = new URL(refTarget);
        let added = false;
        for (const [key, value] of searchParams.entries()) {
          if (!INTERNAL_PROXY_PARAMS.has(key)) {
            target.searchParams.set(key, value);
            added = true;
          }
        }
        if (added) {
          return target.toString();
        }
      }
    } catch {
      // Fall through to search fallback
    }
  }

  // If any search query param arrived directly, route smoothly to DuckDuckGo HTML search
  const directQuery =
    searchParams.get('q') ||
    searchParams.get('search') ||
    searchParams.get('p') ||
    searchParams.get('text') ||
    searchParams.get('search_query');
  if (directQuery?.trim()) {
    return buildSearchUrl(directQuery.trim(), 'duckduckgo');
  }

  return null;
}

async function readBoundedBody(res: Response): Promise<ArrayBuffer> {
  const contentLength = res.headers.get('content-length');
  if (contentLength && Number(contentLength) > MAX_BODY_BYTES) {
    throw new Error('RESPONSE_TOO_LARGE');
  }

  const reader = res.body?.getReader();
  if (!reader) {
    return new ArrayBuffer(0);
  }

  const chunks: Uint8Array[] = [];
  let total = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      total += value.byteLength;
      if (total > MAX_BODY_BYTES) {
        await reader.cancel();
        throw new Error('RESPONSE_TOO_LARGE');
      }
      chunks.push(value);
    }
  }

  const merged = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return merged.buffer;
}

async function handleProxyRequest(req: NextRequest): Promise<NextResponse> {
  const { searchParams } = new URL(req.url);
  const renderMode: ProxyRenderMode =
    searchParams.get('mode') === 'direct' ? 'direct' : 'framed';
  const searchEngine = resolveSearchEngineParam(searchParams.get('engine'));
  const stripScripts = searchParams.get('stripScripts') === '1' || renderMode === 'direct';
  const blockImages = searchParams.get('blockImages') === '1';
  const uaParam = (searchParams.get('ua') || 'chrome') as UserAgentProfile;
  const userAgent = USER_AGENT_STRINGS[uaParam] ?? USER_AGENT_STRINGS.chrome;

  const rawUrl = resolveTargetUrlFromRequest(req);
  if (!rawUrl) {
    return renderProxyErrorHtml(
      'أدخل رابطاً أو عبارة للبحث',
      'لم يتم تحديد موقع مستهدف. استخدم شريط البحث بالأعلى للانتقال إلى أي موقع.',
      400,
      undefined,
      renderMode
    );
  }

  // Normalize non-ASCII characters (e.g. Arabic URLs) safely before validation and fetch
  let normalizedUrl: string;
  try {
    normalizedUrl = new URL(rawUrl).toString();
  } catch {
    return renderProxyErrorHtml(
      'رابط غير صالح',
      'تأكد من كتابة الرابط بشكل صحيح ثم حاول مرة أخرى.',
      400,
      undefined,
      renderMode
    );
  }

  const initialCheck = await validateOutboundTarget(normalizedUrl);
  if (!initialCheck.ok) {
    return renderProxyErrorHtml(
      'عنوان محظور أو غير صالح',
      initialCheck.reason,
      403,
      undefined,
      renderMode
    );
  }

  let currentUrl = normalizedUrl;
  let method = req.method === 'POST' ? 'POST' : 'GET';
  let bodyBuffer: ArrayBuffer | undefined;

  if (method === 'POST') {
    const rawBody = await req.arrayBuffer();
    if (rawBody.byteLength > 2 * 1024 * 1024) {
      return renderProxyErrorHtml(
        'حجم الطلب كبير جداً',
        'الحد الأقصى لإرسال النماذج هو 2 ميجابايت.',
        413
      );
    }
    bodyBuffer = rawBody;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  try {
    let upstream: Response | null = null;

    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
      const headers = new Headers();
      headers.set('User-Agent', userAgent);
      headers.set(
        'Accept',
        req.headers.get('accept') ||
          'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8'
      );
      headers.set('Accept-Language', 'ar,en-US;q=0.9,en;q=0.8');

      if (method === 'POST') {
        const contentType = req.headers.get('content-type');
        if (contentType) {
          headers.set('Content-Type', contentType);
        }
      }

      upstream = await fetch(currentUrl, {
        method,
        headers,
        body: method === 'POST' ? bodyBuffer : undefined,
        redirect: 'manual',
        signal: controller.signal,
      });

      if (REDIRECT_STATUSES.has(upstream.status)) {
        const location = upstream.headers.get('location');
        if (!location) break;

        let nextUrl: string;
        try {
          nextUrl = new URL(location, currentUrl).toString();
        } catch {
          return renderProxyErrorHtml(
            'إعادة توجيه غير صالحة',
            'تعذّر قراءة رابط إعادة التوجيه من الموقع المستهدف.',
            502,
            currentUrl
          );
        }

        const hopCheck = await validateOutboundTarget(nextUrl);
        if (!hopCheck.ok) {
          return renderProxyErrorHtml(
            'تم حظر إعادة التوجيه',
            hopCheck.reason,
            403
          );
        }

        currentUrl = nextUrl;
        if (
          upstream.status === 303 ||
          ((upstream.status === 301 || upstream.status === 302) && method === 'POST')
        ) {
          method = 'GET';
          bodyBuffer = undefined;
        }
        continue;
      }

      break;
    }

    if (!upstream) {
      return renderProxyErrorHtml(
        'فشل الاتصال',
        'لم يتم استلام استجابة من الموقع المستهدف.',
        502,
        currentUrl
      );
    }

    const contentType = upstream.headers.get('content-type') || 'application/octet-stream';
    const lowerType = contentType.toLowerCase();

    const rawBytes = await readBoundedBody(upstream);
    const rewriteOptions = {
      stripScripts,
      userAgent: uaParam,
      blockImages,
      renderMode,
      searchEngine,
    };

    const responseHeaders = new Headers();
    responseHeaders.set('X-Content-Type-Options', 'nosniff');
    responseHeaders.set('Referrer-Policy', 'no-referrer');
    responseHeaders.set('X-Masar-Final-Url', toSafeAsciiHeader(currentUrl));
    responseHeaders.set('Cache-Control', 'no-store');

    if (lowerType.includes('text/html') || lowerType.includes('application/xhtml+xml')) {
      const htmlText = new TextDecoder('utf-8', { fatal: false }).decode(rawBytes);

      // If upstream returned an empty 5xx/429/403 error without usable HTML, show friendly retry options
      if (upstream.status >= 400 && htmlText.trim().length < 200) {
        return renderProxyErrorHtml(
          'رفض الموقع المستهدف الطلب مؤقتاً',
          'بعض المواقع تحد من الطلبات المتكررة من الخوادم السحابية. يمكنك إعادة المحاولة أو التبديل لمحرك بحث آخر.',
          upstream.status,
          currentUrl,
          renderMode
        );
      }

      const rewritten = rewriteHtmlDocument(htmlText, currentUrl, rewriteOptions);
      responseHeaders.set('Content-Type', 'text/html; charset=utf-8');
      return new NextResponse(rewritten, {
        status: upstream.status,
        headers: responseHeaders,
      });
    }

    if (lowerType.includes('text/css')) {
      const cssText = new TextDecoder('utf-8', { fatal: false }).decode(rawBytes);
      const rewrittenCss = rewriteCssUrls(cssText, currentUrl, rewriteOptions);
      responseHeaders.set('Content-Type', 'text/css; charset=utf-8');
      return new NextResponse(rewrittenCss, {
        status: upstream.status,
        headers: responseHeaders,
      });
    }

    responseHeaders.set('Content-Type', contentType);
    return new NextResponse(rawBytes, {
      status: upstream.status,
      headers: responseHeaders,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    if (message === 'RESPONSE_TOO_LARGE') {
      return renderProxyErrorHtml(
        'الملف يتجاوز الحد المسموح',
        'الحد الأقصى لحجم الصفحة أو الملف عبر البروكسي هو 12 ميجابايت.',
        413,
        undefined,
        renderMode
      );
    }
    if (err instanceof Error && err.name === 'AbortError') {
      return renderProxyErrorHtml(
        'انتهت مهلة الاتصال',
        'استغرق الموقع المستهدف وقتاً طويلاً للاستجابة.',
        504,
        currentUrl,
        renderMode
      );
    }
    return renderProxyErrorHtml(
      'تعذّر الوصول للموقع المستهدف',
      'قد يكون الموقع غير متاح مؤقتاً أو يمنع الاتصال من عنوان الخادم الحالي.',
      502,
      currentUrl,
      renderMode
    );
  } finally {
    clearTimeout(timer);
  }
}

export async function GET(req: NextRequest) {
  return handleProxyRequest(req);
}

export async function POST(req: NextRequest) {
  return handleProxyRequest(req);
}
