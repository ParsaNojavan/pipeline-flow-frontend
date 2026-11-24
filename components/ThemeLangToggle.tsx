'use client';

import React, { useEffect, useState } from 'react';
import { useTheme } from 'next-themes';
import { useTranslation } from '@/context/LanguageContext';
import { Sun, Moon, Globe } from 'lucide-react';

export function ThemeLangToggle() {
  const { setTheme, resolvedTheme } = useTheme();
  const { locale, setLocale, t } = useTranslation();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    // جلوگیری از Layout Shift و Hydration Mismatch
    return <div className="h-9 w-[132px] rounded-xl opacity-0" aria-hidden="true" />;
  }

  const isDark = resolvedTheme === 'dark';

  return (
    <div className="flex items-center gap-2">
      {/* دکمه تغییر زبان */}
      <button
        type="button"
        onClick={() => setLocale(locale === 'fa' ? 'en' : 'fa')}
        aria-label={t('common.language')}
        title={t('common.language')}
        className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200/80 bg-white/85 px-3 text-xs font-bold text-slate-700 shadow-2xs backdrop-blur-md transition-all hover:bg-slate-100/90 hover:text-slate-900 active:scale-[0.98] focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-500/10 dark:border-slate-800/80 dark:bg-slate-900/85 dark:text-slate-200 dark:hover:bg-slate-800 dark:hover:text-white"
      >
        <Globe className="h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
        <span>{locale === 'fa' ? 'English' : 'فارسی'}</span>
      </button>

      {/* دکمه تغییر تم دارک / لایت */}
      <button
        type="button"
        onClick={() => setTheme(isDark ? 'light' : 'dark')}
        aria-label={t('common.theme')}
        title={t('common.theme')}
        className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200/80 bg-white/85 text-slate-700 shadow-2xs backdrop-blur-md transition-all hover:bg-slate-100/90 active:scale-[0.98] focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-500/10 dark:border-slate-800/80 dark:bg-slate-900/85 dark:text-slate-200 dark:hover:bg-slate-800"
      >
        {isDark ? (
          <Sun className="h-4 w-4 text-amber-400 transition-transform duration-300 hover:rotate-45" />
        ) : (
          <Moon className="h-4 w-4 text-slate-600 transition-transform duration-300 hover:-rotate-12" />
        )}
      </button>
    </div>
  );
}