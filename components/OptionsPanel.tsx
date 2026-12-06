'use client';

import { motion } from 'motion/react';
import { RotateCcw } from 'lucide-react';
import type { Dictionary, Locale } from '@/lib/i18n';
import {
  DEFAULT_PROXY_OPTIONS,
  ProxyOptions,
  SEARCH_ENGINES,
  UserAgentProfile,
} from '@/lib/proxy-utils';

interface OptionsPanelProps {
  dict: Dictionary;
  locale: Locale;
  options: ProxyOptions;
  onUpdateOptions: (patch: Partial<ProxyOptions>) => void;
  onResetOptions: () => void;
}

export default function OptionsPanel({
  dict,
  locale,
  options,
  onUpdateOptions,
  onResetOptions,
}: OptionsPanelProps) {
  const uaOptions: Array<{ id: UserAgentProfile; label: string }> = [
    { id: 'chrome', label: dict.uaChrome },
    { id: 'firefox', label: dict.uaFirefox },
    { id: 'mobile', label: dict.uaMobile },
    { id: 'minimal', label: dict.uaMinimal },
  ];

  const isDefault =
    options.stripScripts === DEFAULT_PROXY_OPTIONS.stripScripts &&
    options.userAgent === DEFAULT_PROXY_OPTIONS.userAgent &&
    options.searchEngine === DEFAULT_PROXY_OPTIONS.searchEngine &&
    options.blockImages === DEFAULT_PROXY_OPTIONS.blockImages &&
    options.renderMode === DEFAULT_PROXY_OPTIONS.renderMode;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
      className="max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-8"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            {dict.optionsTitle}
          </h1>
          <p className="text-sm text-slate-600">{dict.optionsSubtitle}</p>
        </div>

        <button
          type="button"
          onClick={onResetOptions}
          disabled={isDefault}
          className="h-10 px-4 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-40 text-xs font-semibold text-slate-700 inline-flex items-center gap-2 self-start sm:self-auto whitespace-nowrap transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>{dict.optionsResetBtn}</span>
        </button>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-200">
        {/* Display Mode (Direct vs Framed) */}
        <section className="p-6 space-y-4">
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-slate-900">
              {dict.optionsRenderModeTitle}
            </h2>
            <p className="text-sm text-slate-600">{dict.optionsRenderModeDesc}</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              aria-pressed={options.renderMode === 'direct'}
              onClick={() => onUpdateOptions({ renderMode: 'direct' })}
              className={`p-4 rounded-lg border text-start transition-colors space-y-1 ${
                options.renderMode === 'direct'
                  ? 'border-teal-700 bg-teal-50 text-teal-900'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <div className="text-sm font-semibold">{dict.renderModeDirect}</div>
              <p className="text-xs text-slate-600 leading-relaxed">
                {dict.renderModeDirectDesc}
              </p>
            </button>
            <button
              type="button"
              aria-pressed={options.renderMode === 'framed'}
              onClick={() => onUpdateOptions({ renderMode: 'framed' })}
              className={`p-4 rounded-lg border text-start transition-colors space-y-1 ${
                options.renderMode === 'framed'
                  ? 'border-teal-700 bg-teal-50 text-teal-900'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <div className="text-sm font-semibold">{dict.renderModeFramed}</div>
              <p className="text-xs text-slate-600 leading-relaxed">
                {dict.renderModeFramedDesc}
              </p>
            </button>
          </div>
        </section>

        {/* Search Engine */}
        <section className="p-6 space-y-4">
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-slate-900">
              {dict.optionsSearchTitle}
            </h2>
            <p className="text-sm text-slate-600">{dict.optionsSearchDesc}</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {SEARCH_ENGINES.map((engine) => {
              const active = options.searchEngine === engine.id;
              return (
                <button
                  key={engine.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onUpdateOptions({ searchEngine: engine.id })}
                  className={`min-h-11 px-4 py-2 rounded-lg border text-sm font-medium text-start transition-colors ${
                    active
                      ? 'border-teal-700 bg-teal-50 text-teal-900'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <div className="truncate">
                    {locale === 'ar' ? engine.nameAr : engine.nameEn}
                  </div>
                  <div className="text-[11px] font-mono text-slate-500 truncate" dir="ltr">
                    {engine.host}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* User-Agent Profile */}
        <section className="p-6 space-y-4">
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-slate-900">
              {dict.optionsUaTitle}
            </h2>
            <p className="text-sm text-slate-600">{dict.optionsUaDesc}</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {uaOptions.map((item) => {
              const active = options.userAgent === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onUpdateOptions({ userAgent: item.id })}
                  className={`h-11 px-4 rounded-lg border text-sm font-medium text-start transition-colors ${
                    active
                      ? 'border-teal-700 bg-teal-50 text-teal-900'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </section>

        {/* Privacy toggles */}
        <section className="p-6 space-y-4">
          <h2 className="text-base font-semibold text-slate-900">
            {dict.optionsPrivacyTitle}
          </h2>
          <div className="space-y-4">
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={options.stripScripts}
                onChange={(e) => onUpdateOptions({ stripScripts: e.target.checked })}
                className="mt-1 w-4 h-4 rounded border-slate-300 accent-teal-700"
              />
              <div>
                <div className="text-sm font-medium text-slate-900">
                  {dict.safeModeLabel}
                </div>
                <div className="text-xs text-slate-500 mt-0.5">
                  {dict.safeModeHint}
                </div>
              </div>
            </label>

            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={options.blockImages}
                onChange={(e) => onUpdateOptions({ blockImages: e.target.checked })}
                className="mt-1 w-4 h-4 rounded border-slate-300 accent-teal-700"
              />
              <div>
                <div className="text-sm font-medium text-slate-900">
                  {dict.blockImagesLabel}
                </div>
              </div>
            </label>
          </div>
        </section>
      </div>

      <p className="text-xs text-slate-500">{dict.optionsSavedNotice}</p>
    </motion.div>
  );
}
