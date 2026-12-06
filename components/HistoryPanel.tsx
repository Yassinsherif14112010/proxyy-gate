'use client';

import { useState } from 'react';
import { motion } from 'motion/react';
import { Check, Copy, ExternalLink, Search, Trash2 } from 'lucide-react';
import type { Dictionary, Locale } from '@/lib/i18n';
import { buildShareableViewerUrl } from '@/lib/proxy-utils';
import type { HistoryEntry } from './types';

interface HistoryPanelProps {
  dict: Dictionary;
  locale: Locale;
  history: HistoryEntry[];
  browserOrigin: string;
  onOpenUrl: (url: string) => void;
  onDeleteItem: (id: string) => void;
  onClearAll: () => void;
  onStartBrowsing: () => void;
}

export default function HistoryPanel({
  dict,
  locale,
  history,
  browserOrigin,
  onOpenUrl,
  onDeleteItem,
  onClearAll,
  onStartBrowsing,
}: HistoryPanelProps) {
  const [query, setQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filtered = history.filter((item) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      item.url.toLowerCase().includes(q) ||
      item.host.toLowerCase().includes(q) ||
      item.title.toLowerCase().includes(q)
    );
  });

  const formatTime = (iso: string) => {
    try {
      return new Intl.DateTimeFormat(locale === 'ar' ? 'ar-EG' : 'en-US', {
        hour: '2-digit',
        minute: '2-digit',
        month: 'short',
        day: 'numeric',
      }).format(new Date(iso));
    } catch {
      return iso;
    }
  };

  const handleCopyLink = async (item: HistoryEntry) => {
    const link = buildShareableViewerUrl(
      item.url,
      browserOrigin || 'http://localhost:3000'
    );
    try {
      await navigator.clipboard.writeText(link);
      setCopiedId(item.id);
      setTimeout(() => setCopiedId((c) => (c === item.id ? null : c)), 1600);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
      className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            {dict.historyTitle}
          </h1>
          <p className="text-sm text-slate-600">{dict.historySubtitle}</p>
        </div>

        {history.length > 0 && (
          <button
            type="button"
            onClick={onClearAll}
            className="h-10 px-4 rounded-lg border border-red-200 bg-white hover:bg-red-50 text-red-700 text-xs font-semibold inline-flex items-center gap-2 self-start sm:self-auto whitespace-nowrap transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>{dict.historyClearAll}</span>
          </button>
        )}
      </div>

      {history.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center space-y-4">
          <div className="space-y-1.5 max-w-md mx-auto">
            <h2 className="text-base font-semibold text-slate-900">
              {dict.historyEmptyTitle}
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              {dict.historyEmptyDesc}
            </p>
          </div>
          <button
            type="button"
            onClick={onStartBrowsing}
            className="h-10 px-5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold transition-colors"
          >
            {dict.historyEmptyAction}
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Live client-side filter */}
          <div className="relative max-w-md">
            <label htmlFor="history-search" className="sr-only">
              {dict.historySearchPlaceholder}
            </label>
            <Search
              aria-hidden="true"
              className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none"
            />
            <input
              id="history-search"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={dict.historySearchPlaceholder}
              className="w-full h-10 ps-10 pe-3.5 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/15"
            />
          </div>

          <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="text-start py-3 px-4">{dict.historyColSite}</th>
                  <th className="text-start py-3 px-4 hidden md:table-cell">
                    {dict.historyColUrl}
                  </th>
                  <th className="text-start py-3 px-4 whitespace-nowrap">
                    {dict.historyColTime}
                  </th>
                  <th className="text-end py-3 px-4 whitespace-nowrap">
                    {dict.historyColActions}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((item) => (
                  <tr
                    key={item.id}
                    className="hover:bg-slate-50/70 transition-colors"
                  >
                    <td className="py-3 px-4 font-medium text-slate-900 max-w-[200px] truncate">
                      {item.title || item.host}
                    </td>
                    <td className="py-3 px-4 hidden md:table-cell max-w-[300px] truncate font-mono text-xs text-slate-600">
                      <span dir="ltr">{item.url}</span>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-500 font-mono tabular-nums whitespace-nowrap">
                      {formatTime(item.visitedAt)}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => onOpenUrl(item.url)}
                          className="h-9 px-3 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>{dict.historyOpenBtn}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCopyLink(item)}
                          aria-label={`${dict.copyShareLink}: ${item.host}`}
                          className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600 transition-colors"
                        >
                          {copiedId === item.id ? (
                            <Check className="w-3.5 h-3.5 text-teal-700" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteItem(item.id)}
                          aria-label={`${dict.historyDeleteAria}: ${item.host}`}
                          className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-slate-200 hover:bg-red-50 hover:text-red-700 text-slate-500 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </motion.div>
  );
}
