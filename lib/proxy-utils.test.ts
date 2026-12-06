import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SEARCH_ENGINES,
  normalizeUserInput,
  isPrivateOrReservedIPv4,
  isPrivateOrReservedIPv6,
  isBlockedHostname,
  decodeHtmlAttributeEntities,
  rewriteResourceUrl,
  rewriteCssUrls,
  rewriteHtmlForms,
  rewriteHtmlDocument,
  buildProxyApiUrl,
  buildShareableViewerUrl,
  buildSearchUrl,
} from './proxy-utils';

test('normalizeUserInput parses bare domains and full URLs', () => {
  const bare = normalizeUserInput('example.com');
  assert.equal(bare.ok, true);
  if (bare.ok) {
    assert.equal(bare.url, 'https://example.com/');
    assert.equal(bare.isSearch, false);
  }

  const full = normalizeUserInput('http://ar.wikipedia.org/wiki/Proxy');
  assert.equal(full.ok, true);
  if (full.ok) {
    assert.equal(full.url, 'http://ar.wikipedia.org/wiki/Proxy');
    assert.equal(full.isSearch, false);
  }
});

test('all 10 configured search engines build valid encoded search URLs', () => {
  assert.equal(SEARCH_ENGINES.length, 10);
  for (const engine of SEARCH_ENGINES) {
    const url = buildSearchUrl('الذكاء الاصطناعي', engine.id);
    assert.doesNotThrow(() => new URL(url), `Invalid URL for ${engine.id}`);
    assert.ok(url.startsWith('https://'), `Expected https for ${engine.id}`);
  }

  const googleRes = normalizeUserInput('news today', 'google');
  assert.equal(googleRes.ok, true);
  if (googleRes.ok) {
    assert.equal(googleRes.isSearch, true);
    assert.equal(googleRes.url, 'https://www.google.com/search?q=news%20today');
  }

  const bingRes = normalizeUserInput('طقس القاهرة', 'bing');
  assert.equal(bingRes.ok, true);
  if (bingRes.ok) {
    assert.equal(bingRes.isSearch, true);
    assert.match(bingRes.url, /^https:\/\/www\.bing\.com\/search\?q=/);
  }
});

test('normalizeUserInput rejects empty, dangerous schemes, and local/private hosts', () => {
  assert.deepEqual(normalizeUserInput('   '), { ok: false, code: 'EMPTY' });
  assert.deepEqual(normalizeUserInput('javascript:alert(1)'), {
    ok: false,
    code: 'INVALID_SCHEME',
  });
  assert.deepEqual(normalizeUserInput('file:///etc/passwd'), {
    ok: false,
    code: 'INVALID_SCHEME',
  });
  assert.deepEqual(normalizeUserInput('http://127.0.0.1:3000'), {
    ok: false,
    code: 'BLOCKED_HOST',
  });
  assert.deepEqual(normalizeUserInput('http://localhost/admin'), {
    ok: false,
    code: 'BLOCKED_HOST',
  });
  assert.deepEqual(normalizeUserInput('http://169.254.169.254/latest/meta-data/'), {
    ok: false,
    code: 'BLOCKED_HOST',
  });
  assert.deepEqual(normalizeUserInput('http://192.168.1.1'), {
    ok: false,
    code: 'BLOCKED_HOST',
  });
});

test('SSRF IPv4 and IPv6 validators block private/metadata ranges and allow public IPs', () => {
  const blockedV4 = [
    '0.0.0.0',
    '10.0.0.1',
    '100.64.0.1',
    '127.0.0.1',
    '169.254.169.254',
    '172.16.0.5',
    '172.31.255.255',
    '192.168.0.1',
    '224.0.0.1',
  ];
  for (const ip of blockedV4) {
    assert.equal(isPrivateOrReservedIPv4(ip), true, `Expected ${ip} to be blocked`);
  }

  const allowedV4 = ['1.1.1.1', '8.8.8.8', '93.184.216.34', '172.32.0.1', '192.169.1.1'];
  for (const ip of allowedV4) {
    assert.equal(isPrivateOrReservedIPv4(ip), false, `Expected ${ip} to be allowed`);
  }

  const blockedV6 = [
    '::1',
    '::',
    'fe80::1',
    'fc00::1',
    'fd12:3456::1',
    'ff02::1',
    '::ffff:127.0.0.1',
    '::ffff:169.254.169.254',
    '::ffff:7f00:1',
  ];
  for (const ip of blockedV6) {
    assert.equal(isPrivateOrReservedIPv6(ip), true, `Expected ${ip} to be blocked`);
  }

  assert.equal(isPrivateOrReservedIPv6('2606:2800:220:1:248:1893:25c8:1946'), false);
  assert.equal(isBlockedHostname('metadata.google.internal'), true);
  assert.equal(isBlockedHostname('sub.localhost'), true);
  assert.equal(isBlockedHostname('2130706433'), true);
  assert.equal(isBlockedHostname('example.com'), false);
});

test('decodeHtmlAttributeEntities and rewriteResourceUrl preserve query params with &amp;', () => {
  assert.equal(
    decodeHtmlAttributeEntities('/w/load.php?lang=en&amp;modules=skins'),
    '/w/load.php?lang=en&modules=skins'
  );
  const rewritten = rewriteResourceUrl(
    '/w/load.php?lang=en&amp;modules=skins',
    'https://en.wikipedia.org/wiki/Main_Page'
  );
  assert.equal(
    rewritten,
    '/api/proxy?url=https%3A%2F%2Fen.wikipedia.org%2Fw%2Fload.php%3Flang%3Den%26modules%3Dskins'
  );
  assert.doesNotMatch(rewritten, /amp%3B/i);
});

test('rewriteHtmlForms preserves GET form target via hidden __masar_target input', () => {
  const html = `<form action="/search" method="GET"><input name="q" /></form><form action="/login" method="post"></form>`;
  const rewritten = rewriteHtmlForms(html, 'https://example.com/home', { stripScripts: true });
  assert.match(rewritten, /<form action="\/api\/proxy" method="GET">/);
  assert.match(
    rewritten,
    /<input type="hidden" name="__masar_target" value="https:\/\/example\.com\/search" \/>/
  );
  assert.match(rewritten, /<input type="hidden" name="stripScripts" value="1" \/>/);
  assert.match(
    rewritten,
    /<form action="\/api\/proxy\?url=https%3A%2F%2Fexample\.com%2Flogin&amp;stripScripts=1" method="post">/
  );
});

test('rewriteCssUrls rewrites url() and @import statements', () => {
  const css = `@import "base.css"; body { background: url('/bg.png'); }`;
  const rewritten = rewriteCssUrls(css, 'https://example.com/assets/main.css');
  assert.match(
    rewritten,
    /@import "\/api\/proxy\?url=https%3A%2F%2Fexample\.com%2Fassets%2Fbase\.css"/
  );
  assert.match(
    rewritten,
    /url\("\/api\/proxy\?url=https%3A%2F%2Fexample\.com%2Fbg\.png"\)/
  );
});

test('rewriteHtmlDocument rewrites links, stylesheets with &amp;, forms, and scripts', () => {
  const html = `<html><head><base href="https://evil.test/"><link rel="stylesheet" href="/w/load.php?a=1&amp;b=2"></head><body><form action="/find"><input name="q"></form><a href="/next" target="_top">Next</a><img src="pic.jpg"><script>console.log(1)</script></body></html>`;

  const standard = rewriteHtmlDocument(html, 'https://example.com/page/', {
    stripScripts: false,
  });
  assert.doesNotMatch(standard, /<base\b/i);
  assert.match(
    standard,
    /href="\/api\/proxy\?url=https%3A%2F%2Fexample\.com%2Fw%2Fload\.php%3Fa%3D1%26b%3D2"/
  );
  assert.match(standard, /action="\/api\/proxy"/);
  assert.match(standard, /name="__masar_target" value="https:\/\/example\.com\/find"/);
  assert.match(standard, /href="\/api\/proxy\?url=https%3A%2F%2Fexample\.com%2Fnext"/);
  assert.match(standard, /target="_self"/);
  assert.match(standard, /data-masar-bridge="1"/);

  const safe = rewriteHtmlDocument(html, 'https://example.com/page/', {
    stripScripts: true,
    blockImages: true,
  });
  assert.doesNotMatch(safe, /<script/i);
  assert.doesNotMatch(safe, /<img/i);
  assert.match(safe, /stripScripts=1/);
});

test('proxy URL builders produce clean encoded endpoints', () => {
  assert.equal(
    buildProxyApiUrl('https://example.com', { stripScripts: true, userAgent: 'mobile' }),
    '/api/proxy?url=https%3A%2F%2Fexample.com&stripScripts=1&ua=mobile'
  );
  assert.equal(
    buildProxyApiUrl('https://example.com', { renderMode: 'direct', searchEngine: 'bing' }),
    '/api/proxy?url=https%3A%2F%2Fexample.com&mode=direct&stripScripts=1&engine=bing'
  );
  assert.equal(
    buildShareableViewerUrl('https://example.com', 'https://masar.run.app/'),
    'https://masar.run.app/?url=https%3A%2F%2Fexample.com'
  );
});

test('Direct Mode enforces script stripping, propagates mode=direct, and injects safe collapsible dock', () => {
  const html = `<html><body><form action="/search"><input name="q"></form><a href="/article">Read</a><a href="javascript:alert(1)">Bad</a><iframe srcdoc="<script>alert(2)</script>"></iframe><script>alert("xss")</script><div onclick="evil()">Hi</div></body></html>`;
  const direct = rewriteHtmlDocument(
    html,
    'https://example.com/path?a="><script>bad()</script>',
    { renderMode: 'direct', stripScripts: false, searchEngine: 'google' }
  );

  // Scripts, inline event handlers, javascript: URLs, and srcdoc must be stripped in Direct Mode
  assert.doesNotMatch(direct, /<script/i);
  assert.doesNotMatch(direct, /onclick=/i);
  assert.doesNotMatch(direct, /javascript:/i);
  assert.doesNotMatch(direct, /srcdoc=/i);
  assert.doesNotMatch(direct, /data-masar-bridge="1"/);

  // Links and GET forms keep mode=direct and search engine
  assert.match(direct, /mode=direct/);
  assert.match(direct, /<input type="hidden" name="mode" value="direct" \/>/);
  assert.match(direct, /<input type="hidden" name="engine" value="google" \/>/);

  // Zero-JS floating dock is injected with safely escaped URL attribute and home/framed links
  assert.match(direct, /id="masar-direct-dock"/);
  assert.match(direct, /name="__masar_input"/);
  assert.match(direct, /href="\/"/);
  assert.match(direct, /mode=framed/);
  assert.doesNotMatch(direct, /value="[^"]*<script/i);
});

