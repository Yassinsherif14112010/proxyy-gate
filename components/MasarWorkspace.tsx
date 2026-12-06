'use client';

import { useCallback, useEffect, useState } from 'react';
import { DICTIONARIES, Locale } from '@/lib/i18n';
import {
  DEFAULT_PROXY_OPTIONS,
  ProxyOptions,
  buildProxyApiUrl,
  getDisplayHost,
  normalizeUserInput,
} from '@/lib/proxy-utils';
import Header from './Header';
import ProxyBrowser from './ProxyBrowser';
import HistoryPanel from './HistoryPanel';
import OptionsPanel from './OptionsPanel';
import type { ActiveView, HistoryEntry } from './types';

const STORAGE_HISTORY_KEY = 'masar_proxy_history_v1';
const STORAGE_OPTIONS_KEY = 'masar_proxy_options_v1';
const STORAGE_LOCALE_KEY = 'masar_proxy_locale_v1';

export default function MasarWorkspace() {
  const [locale, setLocale] = useState<Locale>('ar');
  const [activeView, setActiveView] = useState<ActiveView>('proxy');
  const [activeUrl, setActiveUrl] = useState<string | null>(null);
  const [options, setOptions] = useState<ProxyOptions>(DEFAULT_PROXY_OPTIONS);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [browserOrigin, setBrowserOrigin] = useState('');

  const dict = DICTIONARIES[locale];

  // Hydrate client preferences, history, origin, and ?url= deep-link on mount
  useEffect(() => {
    let active = true;

    void Promise.resolve().then(() => {
      if (!active) return;
      setBrowserOrigin(window.location.origin);

      try {
        const savedLocale = localStorage.getItem(STORAGE_LOCALE_KEY);
        if (savedLocale === 'en' || savedLocale === 'ar') {
          setLocale(savedLocale);
        }

        const savedOptions = localStorage.getItem(STORAGE_OPTIONS_KEY);
        if (savedOptions) {
          const parsed = JSON.parse(savedOptions) as Partial<ProxyOptions>;
          setOptions({ ...DEFAULT_PROXY_OPTIONS, ...parsed });
        }

        const savedHistory = localStorage.getItem(STORAGE_HISTORY_KEY);
        if (savedHistory) {
          const parsed = JSON.parse(savedHistory) as HistoryEntry[];
          if (Array.isArray(parsed)) {
            setHistory(parsed.slice(0, 50));
          }
        }
      } catch {
        // Ignore storage errors
      }

      const params = new URLSearchParams(window.location.search);
      const initialUrlParam = params.get('url');
      const forcedMode = params.get('mode');
      if (forcedMode === 'framed') {
        setOptions((prev) => ({ ...prev, renderMode: 'framed' }));
      }
      if (initialUrlParam) {
        const check = normalizeUserInput(initialUrlParam);
        if (check.ok) {
          setActiveUrl(check.url);
          setActiveView('proxy');
        }
      }
    });

    return () => {
      active = false;
    };
  }, []);

  // Keep <html lang dir> synchronized with active locale
  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr';
    try {
      localStorage.setItem(STORAGE_LOCALE_KEY, locale);
    } catch {
      // Ignore
    }
  }, [locale]);

  const recordHistoryEntry = useCallback((url: string) => {
    const entry: HistoryEntry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      url,
      host: getDisplayHost(url),
      title: getDisplayHost(url),
      visitedAt: new Date().toISOString(),
    };
    setHistory((prev) => {
      const deduped = prev.filter((item) => item.url !== url);
      const next = [entry, ...deduped].slice(0, 50);
      try {
        localStorage.setItem(STORAGE_HISTORY_KEY, JSON.stringify(next));
      } catch {
        // Ignore
      }
      return next;
    });
  }, []);

  const handleNavigate = useCallback(
    (url: string, recordHistory = true) => {
      if (recordHistory) {
        recordHistoryEntry(url);
      }
      if (options.renderMode === 'direct') {
        const directHref = buildProxyApiUrl(url, {
          ...options,
          renderMode: 'direct',
        });
        window.location.assign(directHref);
        return;
      }
      setActiveUrl(url);
      setActiveView('proxy');
      try {
        const nextUrl = new URL(window.location.href);
        nextUrl.searchParams.set('url', url);
        window.history.replaceState({}, '', nextUrl.toString());
      } catch {
        // Ignore history API issues
      }
    },
    [options, recordHistoryEntry]
  );

  const handleClearActive = useCallback(() => {
    setActiveUrl(null);
    setActiveView('proxy');
    try {
      const nextUrl = new URL(window.location.href);
      nextUrl.searchParams.delete('url');
      window.history.replaceState({}, '', nextUrl.toString());
    } catch {
      // Ignore
    }
  }, []);

  const handleTitleDiscovered = useCallback((url: string, title: string) => {
    const cleaned = title.trim();
    if (!cleaned) return;
    setHistory((prev) => {
      let changed = false;
      const next = prev.map((item) => {
        if (item.url === url && item.title !== cleaned) {
          changed = true;
          return { ...item, title: cleaned };
        }
        return item;
      });
      if (changed) {
        try {
          localStorage.setItem(STORAGE_HISTORY_KEY, JSON.stringify(next));
        } catch {
          // Ignore
        }
      }
      return changed ? next : prev;
    });
  }, []);

  const handleUpdateOptions = useCallback((patch: Partial<ProxyOptions>) => {
    setOptions((prev) => {
      const next = { ...prev, ...patch };
      try {
        localStorage.setItem(STORAGE_OPTIONS_KEY, JSON.stringify(next));
      } catch {
        // Ignore
      }
      return next;
    });
  }, []);

  const handleResetOptions = useCallback(() => {
    setOptions(DEFAULT_PROXY_OPTIONS);
    try {
      localStorage.setItem(
        STORAGE_OPTIONS_KEY,
        JSON.stringify(DEFAULT_PROXY_OPTIONS)
      );
    } catch {
      // Ignore
    }
  }, []);

  const handleDeleteHistoryItem = useCallback((id: string) => {
    setHistory((prev) => {
      const next = prev.filter((item) => item.id !== id);
      try {
        localStorage.setItem(STORAGE_HISTORY_KEY, JSON.stringify(next));
      } catch {
        // Ignore
      }
      return next;
    });
  }, []);

  const handleClearHistory = useCallback(() => {
    setHistory([]);
    try {
      localStorage.removeItem(STORAGE_HISTORY_KEY);
    } catch {
      // Ignore
    }
  }, []);

  const isFullscreenProxy = activeView === 'proxy' && Boolean(activeUrl);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Header
        dict={dict}
        activeView={activeView}
        onSelectView={(view) => setActiveView(view)}
        onToggleLocale={() => setLocale((l) => (l === 'ar' ? 'en' : 'ar'))}
        onGoHome={handleClearActive}
      />

      <main className="flex-1">
        {activeView === 'proxy' && (
          <ProxyBrowser
            dict={dict}
            locale={locale}
            options={options}
            onUpdateOptions={handleUpdateOptions}
            activeUrl={activeUrl}
            onNavigate={handleNavigate}
            onClearActive={handleClearActive}
            onTitleDiscovered={handleTitleDiscovered}
            browserOrigin={browserOrigin}
          />
        )}

        {activeView === 'history' && (
          <HistoryPanel
            dict={dict}
            locale={locale}
            history={history}
            browserOrigin={browserOrigin}
            onOpenUrl={(url) => handleNavigate(url, true)}
            onDeleteItem={handleDeleteHistoryItem}
            onClearAll={handleClearHistory}
            onStartBrowsing={handleClearActive}
          />
        )}

        {activeView === 'options' && (
          <OptionsPanel
            dict={dict}
            locale={locale}
            options={options}
            onUpdateOptions={handleUpdateOptions}
            onResetOptions={handleResetOptions}
          />
        )}
      </main>

      {!isFullscreenProxy && (
        <footer className="border-t border-slate-200 bg-white py-5 px-4 sm:px-6 mt-auto">
          <div className="max-w-6xl mx-auto flex items-center justify-center text-xs text-slate-500">
            <span>{dict.footerCopy}</span>
          </div>
        </footer>
      )}
    </div>
  );
}
