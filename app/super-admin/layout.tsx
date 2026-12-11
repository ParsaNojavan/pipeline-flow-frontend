'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import Cookies from 'js-cookie';
import { Droplet, LayoutDashboard, Users, LogOut, ShieldCheck } from 'lucide-react';
import { useTranslation } from '@/context/LanguageContext';
import { ThemeLangToggle } from '@/components/ThemeLangToggle';

export default function SuperAdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { t } = useTranslation();

  const handleLogout = () => {
    Cookies.remove('token');
    router.push('/login');
  };

  const isStationsActive = pathname.includes('/dashboard') || pathname.includes('/devices');
  const isUsersActive = pathname.includes('/users');
  const activeTabIndex = isUsersActive ? 1 : 0;

  return (
    <div className="relative min-h-screen bg-slate-50 dark:bg-[#0B0F19] flex flex-col text-slate-800 dark:text-slate-100 transition-colors duration-300 overflow-x-clip no-scrollbar">
      
      {/* استایل اسلاید نرم و مخفی‌سازی اسکرول‌بار */}
      <style jsx global>{`
        html,
        body,
        * {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }

        html::-webkit-scrollbar,
        body::-webkit-scrollbar,
        *::-webkit-scrollbar {
          display: none;
          width: 0;
          height: 0;
        }

        @keyframes pageSlideEnter {
          0% {
            opacity: 0;
            transform: translateY(10px) scale(0.994);
          }
          100% {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }

        .animate-page-slide {
          animation: pageSlideEnter 0.34s cubic-bezier(0.22, 1, 0.36, 1) both;
        }
      `}</style>

      {/* پس‌زمینه شبکه‌ای ظریف و هاله نوری بالای صفحه */}
      <div className="fixed inset-0 bg-[linear-gradient(to_right,#8080800d_1px,transparent_1px),linear-gradient(to_bottom,#8080800d_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none" />
      <div className="fixed -top-40 left-1/2 -translate-x-1/2 w-[680px] h-[260px] bg-blue-500/10 dark:bg-blue-600/10 rounded-full blur-[110px] pointer-events-none" />

      {/* هدر مدرن و چسبنده */}
      <header className="sticky top-0 z-30 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border-b border-slate-200/80 dark:border-slate-800/80 transition-all">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 sm:py-0 sm:h-[74px] flex flex-wrap items-center justify-between gap-3 sm:gap-6">
          
          {/* برندینگ و ناوبری */}
          <div className="flex items-center gap-4 sm:gap-7 min-w-0">
            {/* لوگو و عنوان */}
            <Link
              href="/super-admin/dashboard"
              className="flex items-center gap-3.5 min-w-0 group"
            >
              <div className="relative w-11 h-11 shrink-0">
                <div className="absolute inset-0 bg-blue-500/20 dark:bg-blue-500/25 rounded-xl blur-sm group-hover:blur-md transition-all" />
                <div className="relative w-full h-full bg-gradient-to-tr from-blue-600 to-cyan-500 text-white rounded-xl flex items-center justify-center shadow-md shadow-blue-600/20">
                  <Droplet className="w-5 h-5 stroke-[2.2]" />
                </div>
              </div>

              <div className="min-w-0">
                <h1 className="font-extrabold text-slate-900 dark:text-white text-base sm:text-lg tracking-tight leading-snug truncate">
                  {t('superAdminLayout.title')}
                </h1>
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-600 dark:text-blue-400">
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{t('superAdminLayout.roleBadge')}</span>
                </span>
              </div>
            </Link>

            {/* منوی ناوبری کپسولی با نشانگر اسلایدی دقیق (دسکتاپ) */}
            <nav className="hidden md:flex items-center p-1.5 rounded-2xl bg-slate-100/80 dark:bg-slate-950/60 border border-slate-200/70 dark:border-slate-800/80 select-none">
              <div className="relative grid grid-cols-2 items-center w-full">
                {/* نشانگر اسلایدی RTL */}
                <div
                  aria-hidden="true"
                  style={{
                    width: '50%',
                    transform:
                      activeTabIndex === 1 ? 'translateX(-100%)' : 'translateX(0)',
                  }}
                  className="ltr:hidden absolute inset-y-0 right-0 rounded-xl bg-white dark:bg-slate-800/95 shadow-xs border border-slate-200/70 dark:border-slate-700/70 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] pointer-events-none"
                />
                {/* نشانگر اسلایدی LTR */}
                <div
                  aria-hidden="true"
                  style={{
                    width: '50%',
                    transform:
                      activeTabIndex === 1 ? 'translateX(100%)' : 'translateX(0)',
                  }}
                  className="rtl:hidden absolute inset-y-0 left-0 rounded-xl bg-white dark:bg-slate-800/95 shadow-xs border border-slate-200/70 dark:border-slate-700/70 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] pointer-events-none"
                />

                <Link
                  href="/super-admin/dashboard"
                  className={`relative z-10 flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-colors duration-200 whitespace-nowrap ${
                    isStationsActive
                      ? 'text-blue-600 dark:text-blue-400'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  <LayoutDashboard className="w-4 h-4 shrink-0" />
                  <span>{t('superAdminLayout.navStations')}</span>
                </Link>

                <Link
                  href="/super-admin/users"
                  className={`relative z-10 flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-colors duration-200 whitespace-nowrap ${
                    isUsersActive
                      ? 'text-blue-600 dark:text-blue-400'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  <Users className="w-4 h-4 shrink-0" />
                  <span>{t('superAdminLayout.navUsers')}</span>
                </Link>
              </div>
            </nav>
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
              <LogOut className="w-4 h-4 rtl:rotate-180 transition-transform group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" />
              <span className="hidden sm:inline">{t('superAdminLayout.logout')}</span>
            </button>
          </div>

          {/* منوی ناوبری موبایل و تبلت کوچک با نشانگر اسلایدی دقیق */}
          <nav className="flex md:hidden items-center w-full p-1 rounded-2xl bg-slate-100/80 dark:bg-slate-950/60 border border-slate-200/70 dark:border-slate-800/80 select-none">
            <div className="relative grid grid-cols-2 items-center w-full">
              <div
                aria-hidden="true"
                style={{
                  width: '50%',
                  transform:
                    activeTabIndex === 1 ? 'translateX(-100%)' : 'translateX(0)',
                }}
                className="ltr:hidden absolute inset-y-0 right-0 rounded-xl bg-white dark:bg-slate-800/95 shadow-xs border border-slate-200/70 dark:border-slate-700/70 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] pointer-events-none"
              />
              <div
                aria-hidden="true"
                style={{
                  width: '50%',
                  transform:
                    activeTabIndex === 1 ? 'translateX(100%)' : 'translateX(0)',
                }}
                className="rtl:hidden absolute inset-y-0 left-0 rounded-xl bg-white dark:bg-slate-800/95 shadow-xs border border-slate-200/70 dark:border-slate-700/70 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] pointer-events-none"
              />

              <Link
                href="/super-admin/dashboard"
                className={`relative z-10 flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-bold transition-colors duration-200 ${
                  isStationsActive
                    ? 'text-blue-600 dark:text-blue-400'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                <LayoutDashboard className="w-4 h-4 shrink-0" />
                <span>{t('superAdminLayout.navStations')}</span>
              </Link>

              <Link
                href="/super-admin/users"
                className={`relative z-10 flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-bold transition-colors duration-200 ${
                  isUsersActive
                    ? 'text-blue-600 dark:text-blue-400'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                <Users className="w-4 h-4 shrink-0" />
                <span>{t('superAdminLayout.navUsers')}</span>
              </Link>
            </div>
          </nav>

        </div>
      </header>

      {/* محتوای اصلی صفحات با ترنزیشن اسلاید نرم */}
      <main
        key={pathname}
        className="relative z-10 p-4 sm:p-6 max-w-7xl mx-auto w-full flex-1 animate-page-slide no-scrollbar"
      >
        {children}
      </main>
    </div>
  );
}