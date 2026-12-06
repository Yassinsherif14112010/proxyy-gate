'use client';

import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  ExternalLink,
  Globe,
  Home,
  Lock,
  Maximize2,
  Minimize2,
  RefreshCw,
  Search,
  Shield,
  ShieldAlert,
} from 'lucide-react';
import type { Dictionary, Locale } from '@/lib/i18n';
import {
  ProxyOptions,
  SEARCH_ENGINES,
  buildProxyApiUrl,
  buildShareableViewerUrl,
  getDisplayHost,
  normalizeUserInput,
} from '@/lib/proxy-utils';

interface QuickSite {
  nameAr: string;
  nameEn: string;
  host: string;
  url: string;
  categoryAr: string;
  categoryEn: string;
}

const QUICK_SITES: QuickSite[] = [
  {
    nameAr: 'DuckDuckGo بحث خاص',
    nameEn: 'DuckDuckGo',
    host: 'html.duckduckgo.com',
    url: 'https://html.duckduckgo.com/html/',
    categoryAr: 'بحث خاص',
    categoryEn: 'Private Search',
  },
  {
    nameAr: 'محرك بحث Google',
    nameEn: 'Google Search',
    host: 'google.com',
    url: 'https://www.google.com/',
    categoryAr: 'بحث',
    categoryEn: 'Search',
  },
  {
    nameAr: 'محرك بحث Bing',
    nameEn: 'Bing Search',
    host: 'bing.com',
    url: 'https://www.bing.com/',
    categoryAr: 'بحث',
    categoryEn: 'Search',
  },
  {
    nameAr: 'Wikipedia English',
    nameEn: 'English Wikipedia',
    host: 'en.wikipedia.org',
    url: 'https://en.wikipedia.org/wiki/Main_Page',
    categoryAr: 'معرفة',
    categoryEn: 'Reference',
  },
  {
    nameAr: 'أخبار التقنية HN',
    nameEn: 'Hacker News',
    host: 'news.ycombinator.com',
    url: 'https://news.ycombinator.com/',
    categoryAr: 'تقنية',
    categoryEn: 'Technology',
  },
  {
    nameAr: 'بي بي سي عربي',
    nameEn: 'BBC Arabic',
    host: 'bbc.com/arabic',
    url: 'https://www.bbc.com/arabic',
    categoryAr: 'أخبار',
    categoryEn: 'News',
  },
];

interface ProxyBrowserProps {
  dict: Dictionary;
  locale: Locale;
  options: ProxyOptions;
  onUpdateOptions: (patch: Partial<ProxyOptions>) => void;
  activeUrl: string | null;
  onNavigate: (url: string, recordHistory?: boolean) => void;
  onClearActive: () => void;
  onTitleDiscovered: (url: string, title: string) => void;
  browserOrigin: string;
}

export default function ProxyBrowser({
  dict,
  locale,
  options,
  onUpdateOptions,
  activeUrl,
  onNavigate,
  onClearActive,
  onTitleDiscovered,
  browserOrigin,
}: ProxyBrowserProps) {
  const [draftInput, setDraftInput] = useState<{ forUrl: string | null; value: string }>({
    forUrl: activeUrl,
    value: activeUrl ?? '',
  });
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loadedFrameKey, setLoadedFrameKey] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [isFullScreen, setIsFullScreen] = useState(false);
  const viewportContainerRef = useRef<HTMLElement | null>(null);

  const [sessionStack, setSessionStack] = useState<string[]>(() =>
    activeUrl ? [activeUrl] : []
  );
  const [stackIndex, setStackIndex] = useState(() => (activeUrl ? 0 : -1));
  const lastTrackedUrl = useRef<string | null>(activeUrl);

  const inputValue = draftInput.forUrl === activeUrl ? draftInput.value : (activeUrl ?? '');

  const setInputValue = (value: string) => {
    setDraftInput({ forUrl: activeUrl, value });
  };

  const iframeSrc = activeUrl
    ? `${buildProxyApiUrl(activeUrl, options)}${reloadNonce > 0 ? `&_r=${reloadNonce}` : ''}`
    : '';

  const currentFrameKey = activeUrl
    ? `${iframeSrc}-${options.stripScripts ? 'nojs' : 'js'}-${options.userAgent}-${options.blockImages ? 'noimg' : 'img'}`
    : '';

  const isLoadingFrame = Boolean(activeUrl) && loadedFrameKey !== currentFrameKey;

  const pushAndNavigate = (targetUrl: string, recordHistory = true) => {
    lastTrackedUrl.current = targetUrl;
    setSessionStack((prev) => {
      const sliced = stackIndex >= 0 ? prev.slice(0, stackIndex + 1) : [];
      if (sliced[sliced.length - 1] === targetUrl) return sliced;
      const next = [...sliced, targetUrl];
      setStackIndex(next.length - 1);
      return next;
    });
    setDraftInput({ forUrl: targetUrl, value: targetUrl });
    setErrorMsg(null);
    onNavigate(targetUrl, recordHistory);
  };

  // Listen for navigation events posted from inside the sandboxed proxied page
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      const data = event.data as { type?: string; url?: string; title?: string } | null;
      if (!data || data.type !== 'MASAR_PROXY_LOADED' || typeof data.url !== 'string') {
        return;
      }
      setLoadedFrameKey(currentFrameKey);
      setDraftInput({ forUrl: activeUrl, value: data.url });
      if (data.title) {
        onTitleDiscovered(data.url, data.title);
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [activeUrl, currentFrameKey, onTitleDiscovered]);

  // Sync Exit Full Screen with native browser fullscreenchange and Escape key
  useEffect(() => {
    const handleFullscreenChange = () => {
      if (!document.fullscreenElement) {
        setIsFullScreen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isFullScreen) {
        setIsFullScreen(false);
        if (document.fullscreenElement && document.exitFullscreen) {
          void document.exitFullscreen().catch(() => {});
        }
      }
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isFullScreen]);

  const enterFullScreen = () => {
    setIsFullScreen(true);
    const el = viewportContainerRef.current;
    if (el && typeof el.requestFullscreen === 'function') {
      void el.requestFullscreen().catch(() => {
        // Fallback: stay in full-viewport edge-to-edge immersive mode
      });
    }
  };

  const exitFullScreen = () => {
    setIsFullScreen(false);
    if (document.fullscreenElement && typeof document.exitFullscreen === 'function') {
      void document.exitFullscreen().catch(() => {});
    }
  };

  const mapValidationError = (
    code: 'EMPTY' | 'INVALID_SCHEME' | 'INVALID_URL' | 'BLOCKED_HOST'
  ) => {
    switch (code) {
      case 'EMPTY':
        return dict.errEmpty;
      case 'INVALID_SCHEME':
        return dict.errScheme;
      case 'BLOCKED_HOST':
        return dict.errBlocked;
      default:
        return dict.errInvalid;
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = normalizeUserInput(inputValue, options.searchEngine);
    if (!res.ok) {
      setErrorMsg(mapValidationError(res.code));
      return;
    }
    pushAndNavigate(res.url, true);
  };

  const handleCopy = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((curr) => (curr === key ? null : curr)), 1800);
    } catch {
      // Clipboard fallback ignored silently
    }
  };

  const canGoBack = stackIndex > 0;
  const canGoForward = stackIndex >= 0 && stackIndex < sessionStack.length - 1;

  const handleBack = () => {
    if (!canGoBack) return;
    const nextIdx = stackIndex - 1;
    const target = sessionStack[nextIdx];
    setStackIndex(nextIdx);
    lastTrackedUrl.current = target;
    setDraftInput({ forUrl: target, value: target });
    onNavigate(target, false);
  };

  const handleForward = () => {
    if (!canGoForward) return;
    const nextIdx = stackIndex + 1;
    const target = sessionStack[nextIdx];
    setStackIndex(nextIdx);
    lastTrackedUrl.current = target;
    setDraftInput({ forUrl: target, value: target });
    onNavigate(target, false);
  };

  const handleReload = () => {
    if (!activeUrl) return;
    setReloadNonce((n) => n + 1);
  };

  // Active Proxied Viewport Mode
  if (activeUrl) {
    const shareUrl = buildShareableViewerUrl(
      activeUrl,
      browserOrigin || 'http://localhost:3000'
    );
    const rawProxyHref = buildProxyApiUrl(activeUrl, {
      ...options,
      renderMode: 'direct',
    });
    const BackIcon = locale === 'ar' ? ArrowRight : ArrowLeft;
    const ForwardIcon = locale === 'ar' ? ArrowLeft : ArrowRight;

    return (
      <section
        ref={viewportContainerRef}
        data-fullscreen={isFullScreen ? 'true' : 'false'}
        className={
          isFullScreen
            ? 'fixed inset-0 z-50 flex flex-col w-screen h-screen bg-white'
            : 'flex flex-col h-[calc(100vh-4.25rem)] bg-white'
        }
      >
        {/* Compact Browser Control Bar (hidden completely in Full Screen mode) */}
        {!isFullScreen && (
          <div className="border-b border-slate-200 bg-slate-50 px-3 sm:px-4 py-2.5 flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={onClearActive}
              aria-label={dict.homeAria}
              className="h-10 w-10 inline-flex items-center justify-center rounded-lg text-slate-700 hover:bg-slate-200 transition-colors focus-visible:outline-2 focus-visible:outline-teal-700"
            >
              <Home className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleBack}
              disabled={!canGoBack}
              aria-label={dict.backAria}
              className="h-10 w-10 inline-flex items-center justify-center rounded-lg text-slate-700 hover:bg-slate-200 disabled:opacity-35 disabled:hover:bg-transparent transition-colors focus-visible:outline-2 focus-visible:outline-teal-700"
            >
              <BackIcon className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleForward}
              disabled={!canGoForward}
              aria-label={dict.forwardAria}
              className="h-10 w-10 inline-flex items-center justify-center rounded-lg text-slate-700 hover:bg-slate-200 disabled:opacity-35 disabled:hover:bg-transparent transition-colors focus-visible:outline-2 focus-visible:outline-teal-700"
            >
              <ForwardIcon className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleReload}
              aria-label={dict.reloadAria}
              className="h-10 w-10 inline-flex items-center justify-center rounded-lg text-slate-700 hover:bg-slate-200 transition-colors focus-visible:outline-2 focus-visible:outline-teal-700"
            >
              <RefreshCw
                className={`w-4 h-4 ${isLoadingFrame ? 'animate-spin text-teal-700' : ''}`}
              />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="flex-1 min-w-[240px] flex items-center gap-2">
            <div className="relative flex-1 min-w-0">
              <label htmlFor="active-proxy-url" className="sr-only">
                {dict.urlInputLabel}
              </label>
              <Lock
                aria-hidden="true"
                className="w-3.5 h-3.5 text-teal-700 absolute top-1/2 -translate-y-1/2 left-3 pointer-events-none"
              />
              <input
                id="active-proxy-url"
                type="text"
                dir="ltr"
                value={inputValue}
                onChange={(e) => {
                  setInputValue(e.target.value);
                  if (errorMsg) setErrorMsg(null);
                }}
                placeholder={dict.urlInputPlaceholder}
                className="w-full h-10 pl-9 pr-3 rounded-lg border border-slate-300 bg-white text-sm font-mono text-slate-900 focus:outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/15"
              />
            </div>
            <button
              type="submit"
              className="h-10 px-4 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              {dict.browseBtn}
            </button>
          </form>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onUpdateOptions({ stripScripts: !options.stripScripts })}
              aria-pressed={options.stripScripts}
              title={dict.safeModeLabel}
              className={`h-10 px-3 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                options.stripScripts
                  ? 'border-teal-700 bg-teal-50 text-teal-800'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Shield className="w-3.5 h-3.5" />
              <span>{dict.safeModeShort}</span>
            </button>

            <button
              type="button"
              onClick={() => handleCopy('share', shareUrl)}
              title={dict.copyShareLink}
              className="h-10 px-3 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              {copiedKey === 'share' ? (
                <Check className="w-3.5 h-3.5 text-teal-700" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span className="hidden lg:inline">
                {copiedKey === 'share' ? dict.copiedBtn : dict.copyShareLink}
              </span>
            </button>

            <button
              type="button"
              onClick={enterFullScreen}
              title={dict.fullScreenBtn}
              className="h-10 px-3 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              <span>{dict.fullScreenBtn}</span>
            </button>

            <a
              href={rawProxyHref}
              target="_blank"
              rel="noopener noreferrer"
              title={dict.openRawProxy}
              className="h-10 px-3 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">{dict.openRawProxy}</span>
            </a>
          </div>
        </div>
        )}

        {!isFullScreen && errorMsg && (
          <div
            role="alert"
            className="bg-red-50 border-b border-red-200 px-4 py-2.5 text-sm text-red-800 flex items-center gap-2"
          >
            <ShieldAlert className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Loading indicator stripe */}
        {!isFullScreen && isLoadingFrame && (
          <div className="bg-teal-50 border-b border-teal-200 px-4 py-2 text-xs text-teal-900 flex items-center justify-between">
            <span>{dict.loadingPage}</span>
            <span className="font-mono text-teal-700 truncate max-w-[260px]" dir="ltr">
              {getDisplayHost(activeUrl)}
            </span>
          </div>
        )}

        {/* Sandboxed Proxy Iframe */}
        <div className="relative flex-1 bg-white">
          {isFullScreen && (
            <button
              type="button"
              onClick={exitFullScreen}
              aria-label={dict.exitFullScreenAria}
              title={dict.exitFullScreenAria}
              className="fixed top-3 end-3 z-50 h-9 w-9 inline-flex items-center justify-center rounded-lg bg-slate-900/75 hover:bg-slate-900 text-white opacity-30 hover:opacity-100 focus-visible:opacity-100 transition-opacity shadow-sm"
            >
              <Minimize2 className="w-4 h-4" />
            </button>
          )}
          <iframe
            key={currentFrameKey}
            title={`Proxied page: ${getDisplayHost(activeUrl)}`}
            src={iframeSrc}
            sandbox={
              options.stripScripts
                ? 'allow-forms allow-popups'
                : 'allow-forms allow-scripts allow-popups'
            }
            referrerPolicy="no-referrer"
            onLoad={() => setLoadedFrameKey(currentFrameKey)}
            className="w-full h-full border-0 bg-white"
            data-testid="proxy-viewport-iframe"
          />
        </div>
      </section>
    );
  }

  // Start / Landing Workspace View (clean, zero server IP/link blocks)
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
      className="max-w-5xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-10"
    >
      {/* Hero + Primary Proxy & Multi-Engine Search Bar */}
      <section className="space-y-6">
        <div className="max-w-3xl space-y-3">
          <h1
            className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 leading-tight"
            style={{ textWrap: 'balance' }}
          >
            {dict.heroTitle}
          </h1>
          <p className="text-base text-slate-600 leading-relaxed max-w-2xl">
            {dict.heroSubtitle}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <label
            htmlFor="hero-proxy-url"
            className="block text-sm font-medium text-slate-700"
          >
            {dict.urlInputLabel}
          </label>
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search
                aria-hidden="true"
                className="w-5 h-5 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none"
              />
              <input
                id="hero-proxy-url"
                type="text"
                value={inputValue}
                onChange={(e) => {
                  setInputValue(e.target.value);
                  if (errorMsg) setErrorMsg(null);
                }}
                placeholder={dict.urlInputPlaceholder}
                className="w-full h-12 sm:h-13 ps-11 pe-4 rounded-xl border border-slate-300 bg-white text-sm sm:text-base text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/15"
              />
            </div>
            <button
              type="submit"
              className="h-12 sm:h-13 px-7 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
            >
              {dict.browseBtn}
            </button>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 flex items-center gap-2"
            >
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Direct Search Engine Picker (10 engines) */}
          <div className="space-y-2 pt-1">
            <div className="text-xs font-medium text-slate-500">
              {dict.searchEnginesLabel}
            </div>
            <div
              role="group"
              aria-label={dict.searchEnginesLabel}
              className="flex flex-wrap items-center gap-2"
            >
              {SEARCH_ENGINES.map((engine) => {
                const isSelected = options.searchEngine === engine.id;
                return (
                  <button
                    key={engine.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => onUpdateOptions({ searchEngine: engine.id })}
                    className={`h-9 px-3.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 ${
                      isSelected
                        ? 'border-teal-700 bg-teal-50 text-teal-900 font-semibold'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100 hover:border-slate-300'
                    }`}
                  >
                    {locale === 'ar' ? engine.nameAr : engine.nameEn}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Inline Display Mode, Privacy & Agent Controls */}
          <div className="pt-2 flex flex-wrap items-center gap-x-5 gap-y-2.5 text-sm text-slate-700 border-t border-slate-200/80">
            <div className="inline-flex items-center gap-2 min-h-10">
              <span className="text-slate-600 whitespace-nowrap shrink-0">
                {dict.renderModeLabel}:
              </span>
              <div
                role="group"
                aria-label={dict.renderModeLabel}
                className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200"
              >
                <button
                  type="button"
                  aria-pressed={options.renderMode === 'direct'}
                  onClick={() => onUpdateOptions({ renderMode: 'direct' })}
                  className={`h-8 px-3 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    options.renderMode === 'direct'
                      ? 'bg-white text-teal-900 shadow-xs font-semibold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {dict.renderModeDirect}
                </button>
                <button
                  type="button"
                  aria-pressed={options.renderMode === 'framed'}
                  onClick={() => onUpdateOptions({ renderMode: 'framed' })}
                  className={`h-8 px-3 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    options.renderMode === 'framed'
                      ? 'bg-white text-teal-900 shadow-xs font-semibold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {dict.renderModeFramed}
                </button>
              </div>
            </div>

            <label className="inline-flex items-center gap-2 cursor-pointer select-none min-h-10">
              <input
                type="checkbox"
                checked={options.renderMode === 'direct' ? true : options.stripScripts}
                disabled={options.renderMode === 'direct'}
                onChange={(e) => onUpdateOptions({ stripScripts: e.target.checked })}
                className="w-4 h-4 rounded border-slate-300 accent-teal-700 disabled:opacity-60"
              />
              <span>{dict.safeModeLabel}</span>
            </label>

            <label className="inline-flex items-center gap-2 cursor-pointer select-none min-h-10">
              <input
                type="checkbox"
                checked={options.blockImages}
                onChange={(e) => onUpdateOptions({ blockImages: e.target.checked })}
                className="w-4 h-4 rounded border-slate-300 accent-teal-700"
              />
              <span>{dict.blockImagesLabel}</span>
            </label>

            <div className="inline-flex items-center gap-2 min-h-10">
              <label htmlFor="quick-ua-select" className="text-slate-600">
                {dict.uaLabel}:
              </label>
              <select
                id="quick-ua-select"
                value={options.userAgent}
                onChange={(e) =>
                  onUpdateOptions({
                    userAgent: e.target.value as ProxyOptions['userAgent'],
                  })
                }
                className="h-9 rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-800 focus:outline-none focus:border-teal-700"
              >
                <option value="chrome">{dict.uaChrome}</option>
                <option value="firefox">{dict.uaFirefox}</option>
                <option value="mobile">{dict.uaMobile}</option>
                <option value="minimal">{dict.uaMinimal}</option>
              </select>
            </div>
          </div>
        </form>
      </section>

      {/* Quick Sites Grid */}
      <section className="space-y-4">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold text-slate-900">
            {dict.quickSitesTitle}
          </h2>
          <p className="text-sm text-slate-500">{dict.quickSitesSubtitle}</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {QUICK_SITES.map((site) => (
            <button
              key={site.url}
              type="button"
              onClick={() => pushAndNavigate(site.url, true)}
              className="group text-start rounded-xl border border-slate-200 bg-white hover:border-teal-700/60 hover:bg-slate-50/70 p-4 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-slate-900 group-hover:text-teal-800 transition-colors">
                  {locale === 'ar' ? site.nameAr : site.nameEn}
                </span>
                <Globe className="w-4 h-4 text-slate-400 group-hover:text-teal-700 shrink-0 transition-colors" />
              </div>
              <div className="mt-2 flex items-center gap-2 text-xs text-slate-500">
                <span className="font-mono truncate" dir="ltr">
                  {site.host}
                </span>
                <span aria-hidden="true">·</span>
                <span className="shrink-0">
                  {locale === 'ar' ? site.categoryAr : site.categoryEn}
                </span>
              </div>
            </button>
          ))}
        </div>
      </section>
    </motion.div>
  );
}
