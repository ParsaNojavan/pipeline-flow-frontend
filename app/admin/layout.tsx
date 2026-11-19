'use client';

import { useRouter } from 'next/navigation';
import Cookies from 'js-cookie';
import { Droplet, LogOut } from 'lucide-react';
import { useTranslation } from '@/context/LanguageContext';
import { ThemeLangToggle } from '@/components/ThemeLangToggle';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { t } = useTranslation();

  const handleLogout = () => {
    Cookies.remove('token');
    router.push('/login');
  };

  return (
    <div className="relative min-h-screen bg-slate-50 dark:bg-[#0B0F19] flex flex-col transition-colors duration-300 overflow-x-clip">
      
      {/* پس‌زمینه شبکه‌ای ظریف و هاله نوری بالای صفحه */}
      <div className="fixed inset-0 bg-[linear-gradient(to_right,#8080800d_1px,transparent_1px),linear-gradient(to_bottom,#8080800d_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none" />
      <div className="fixed -top-40 left-1/2 -translate-x-1/2 w-[640px] h-[260px] bg-blue-500/10 dark:bg-blue-600/10 rounded-full blur-[110px] pointer-events-none" />

      {/* هدر مدرن و چسبنده */}
      <header className="sticky top-0 z-30 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border-b border-slate-200/80 dark:border-slate-800/80 transition-all">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-[72px] flex items-center justify-between gap-4">
          
          {/* برندینگ و عنوان پنل */}
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="relative w-11 h-11 shrink-0">
              <div className="absolute inset-0 bg-blue-500/20 dark:bg-blue-500/25 rounded-xl blur-sm" />
              <div className="relative w-full h-full bg-gradient-to-tr from-blue-600 to-cyan-500 text-white rounded-xl flex items-center justify-center shadow-md shadow-blue-600/20">
                <Droplet className="w-5 h-5 stroke-[2.2]" />
              </div>
            </div>

            <div className="min-w-0">
              <h1 className="font-extrabold text-slate-900 dark:text-white text-base sm:text-lg tracking-tight leading-snug truncate">
                {t('adminLayout.systemTitle')}
              </h1>
              <span className="block text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
                {t('adminLayout.stationPanel')}
              </span>
            </div>
          </div>

          {/* کنترل‌های هدر (تم، زبان و خروج) */}
          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            <ThemeLangToggle />

            <div className="h-5 w-px bg-slate-200 dark:bg-slate-800 hidden sm:block" />

            <button
              type="button"
              onClick={handleLogout}
              className="group inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-300 hover:text-rose-600 dark:hover:text-rose-400 bg-slate-100/70 hover:bg-rose-50/90 dark:bg-slate-800/60 dark:hover:bg-rose-500/10 border border-slate-200/70 hover:border-rose-200/80 dark:border-slate-700/70 dark:hover:border-rose-500/20 active:scale-[0.98] transition-all"
            >
              <LogOut className="w-4 h-4 rtl:rotate-0 ltr:rotate-180 transition-transform group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" />
              <span className="hidden sm:inline">{t('adminLayout.logout')}</span>
            </button>
          </div>

        </div>
      </header>

      {/* محتوای اصلی صفحات */}
      <main className="relative z-10 p-4 sm:p-6 max-w-7xl mx-auto w-full flex-1">
        {children}
      </main>
    </div>
  );
}