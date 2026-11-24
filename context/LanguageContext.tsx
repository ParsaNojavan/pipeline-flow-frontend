'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import Cookies from 'js-cookie';
import fa from '@/locales/fa.json';
import en from '@/locales/en.json';

export type Locale = 'fa' | 'en';

const dictionaries: Record<Locale, any> = { fa, en };

interface LanguageContextType {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: string) => string;
  isRtl: boolean;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

const COOKIE_NAME = 'NEXT_LOCALE';

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>('fa'); // زبان پیش‌فرض: فارسی

  useEffect(() => {
    const saved = Cookies.get(COOKIE_NAME) as Locale | undefined;
    if (saved && (saved === 'fa' || saved === 'en')) {
      setLocaleState(saved);
      applyHtmlAttributes(saved);
    } else {
      applyHtmlAttributes('fa');
    }
  }, []);

  const applyHtmlAttributes = (lang: Locale) => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'fa' ? 'rtl' : 'ltr';
  };

  const setLocale = (newLocale: Locale) => {
    setLocaleState(newLocale);
    Cookies.set(COOKIE_NAME, newLocale, { expires: 365, path: '/' });
    applyHtmlAttributes(newLocale);
  };

  // تابعی برای واکشی کلیدهای تودرتو مثل: t('common.status')
  const t = (path: string): string => {
    const keys = path.split('.');
    let current: any = dictionaries[locale];

    for (const key of keys) {
      if (current && current[key] !== undefined) {
        current = current[key];
      } else {
        return path; // اگر پیدا نشد، خود کلید را برمی‌گرداند
      }
    }

    return typeof current === 'string' ? current : path;
  };

  return (
    <LanguageContext.Provider value={{ locale, setLocale, t, isRtl: locale === 'fa' }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useTranslation() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useTranslation must be used within a LanguageProvider');
  }
  return context;
}
