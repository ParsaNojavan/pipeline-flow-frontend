'use client';

import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
import { apiClient } from '@/lib/apiClient';
import { Device, PaginatedResponse, ValveState } from '@/types/api';
import {
  Search,
  Plus,
  ExternalLink,
  Filter,
  Cpu,
  UserCheck,
  UserX,
  Gauge,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  Check,
  Wifi,
  WifiOff,
  Inbox
} from 'lucide-react';
import CreateDeviceModal from '@/components/CreateDeviceModal';
import { useTranslation } from '@/context/LanguageContext';

export default function SuperAdminDashboard() {
  const router = useRouter();
  const { t } = useTranslation();

  const [data, setData] = useState<PaginatedResponse<Device> | null>(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [isOnlineFilter, setIsOnlineFilter] = useState<string>('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [mounted, setMounted] = useState(false);

  // وضعیت دراپ‌داون سفارشی فیلتر وضعیت اتصال
  const [filterDropdownOpen, setFilterDropdownOpen] = useState(false);
  const [menuStyle, setMenuStyle] = useState<{ top: number; left: number; width: number }>({
    top: 0,
    left: 0,
    width: 210,
  });

  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const updateMenuPosition = () => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const isRtl =
      typeof document !== 'undefined' && document.documentElement.dir === 'rtl';
    const menuWidth = Math.max(rect.width, 200);
    const viewportWidth = window.innerWidth;

    let left = isRtl ? rect.right - menuWidth : rect.left;
    if (left < 12) left = 12;
    if (left + menuWidth > viewportWidth - 12) {
      left = Math.max(12, viewportWidth - menuWidth - 12);
    }

    setMenuStyle({
      top: rect.bottom + 8,
      left,
      width: menuWidth,
    });
  };

  const toggleFilterDropdown = () => {
    if (!filterDropdownOpen) {
      updateMenuPosition();
    }
    setFilterDropdownOpen((prev) => !prev);
  };

  useEffect(() => {
    if (!filterDropdownOpen) return;

    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      const clickedTrigger = triggerRef.current?.contains(target);
      const clickedMenu = menuRef.current?.contains(target);
      if (!clickedTrigger && !clickedMenu) {
        setFilterDropdownOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFilterDropdownOpen(false);
    };

    const handleScrollOrResize = () => {
      updateMenuPosition();
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('scroll', handleScrollOrResize, true);
    window.addEventListener('resize', handleScrollOrResize);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('scroll', handleScrollOrResize, true);
      window.removeEventListener('resize', handleScrollOrResize);
    };
  }, [filterDropdownOpen]);

  const fetchDevices = async () => {
    setLoading(true);
    try {
      const params: any = { page, limit: 9 };
      if (search) params.search = search;
      if (isOnlineFilter !== '') params.isOnline = isOnlineFilter === 'true';

      const res = await apiClient.get<PaginatedResponse<Device>>('/devices', { params });
      setData(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDevices();
  }, [page, isOnlineFilter]);

  const filterOptions: {
    value: string;
    label: string;
    kind: 'all' | 'online' | 'offline';
  }[] = [
    {
      value: '',
      label: t('superDashboard.filterAll'),
      kind: 'all',
    },
    {
      value: 'true',
      label: t('superDashboard.filterOnline'),
      kind: 'online',
    },
    {
      value: 'false',
      label: t('superDashboard.filterOffline'),
      kind: 'offline',
    },
  ];

  const selectedFilterOption =
    filterOptions.find((opt) => opt.value === isOnlineFilter) || filterOptions[0];

  const filterDropdownMenuNode =
    mounted && filterDropdownOpen
      ? createPortal(
          <div
            ref={menuRef}
            style={{
              top: `${menuStyle.top}px`,
              left: `${menuStyle.left}px`,
              width: `${menuStyle.width}px`,
            }}
            className="fixed z-[9999] rounded-2xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl border border-slate-200/90 dark:border-slate-800/90 shadow-[0_20px_50px_rgb(0,0,0,0.2)] dark:shadow-[0_20px_50px_rgb(0,0,0,0.65)] p-1.5 space-y-1 animate-in fade-in slide-in-from-top-1 duration-150"
          >
            {filterOptions.map((opt) => {
              const isSelected = opt.value === isOnlineFilter;
              return (
                <button
                  key={opt.value || 'all'}
                  type="button"
                  onClick={() => {
                    setIsOnlineFilter(opt.value);
                    setPage(1);
                    setFilterDropdownOpen(false);
                  }}
                  className={`w-full flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold text-start transition-all ${
                    isSelected
                      ? opt.kind === 'online'
                        ? 'bg-emerald-50/90 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        : opt.kind === 'offline'
                        ? 'bg-rose-50/90 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300'
                        : 'bg-blue-50/90 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300'
                      : 'hover:bg-slate-100/80 dark:hover:bg-slate-800/70 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {opt.kind === 'online' ? (
                      <Wifi className="w-4 h-4 text-emerald-500 dark:text-emerald-400 shrink-0" />
                    ) : opt.kind === 'offline' ? (
                      <WifiOff className="w-4 h-4 text-rose-500 dark:text-rose-400 shrink-0" />
                    ) : (
                      <Filter className="w-4 h-4 text-blue-500 dark:text-blue-400 shrink-0" />
                    )}
                    <span className="truncate">{opt.label}</span>
                  </div>

                  {isSelected && (
                    <Check
                      className={`w-4 h-4 shrink-0 ${
                        opt.kind === 'online'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : opt.kind === 'offline'
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-blue-600 dark:text-blue-400'
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </div>,
          document.body
        )
      : null;

  return (
    <div className="space-y-6">
      {/* هدر صفحه */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            {t('superDashboard.title')}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {t('superDashboard.subtitle')}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsModalOpen(true)}
          className="inline-flex items-center justify-center gap-2 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-500 hover:to-blue-600 text-white text-sm font-bold px-4 py-3 rounded-xl shadow-lg shadow-blue-600/20 hover:shadow-blue-600/30 active:scale-[0.98] transition-all shrink-0"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          <span>{t('superDashboard.newDeviceBtn')}</span>
        </button>
      </div>

      {/* نوار فیلتر و جستجو */}
      <div className="bg-white/85 dark:bg-slate-900/85 backdrop-blur-xl p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 shadow-[0_4px_20px_rgb(0,0,0,0.02)] dark:shadow-[0_4px_20px_rgb(0,0,0,0.2)] flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3.5 transition-all">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            fetchDevices();
          }}
          className="relative flex-1 group"
        >
          <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 group-focus-within:text-blue-600 dark:group-focus-within:text-blue-400 transition-colors absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder={t('superDashboard.searchPlaceholder')}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full ps-10 pe-4 py-2.5 rounded-xl bg-slate-50/70 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-600 text-sm outline-none focus:bg-white dark:focus:bg-slate-950 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 transition-all"
          />
        </form>

        {/* دراپ‌داون سفارشی فیلتر آنلاین / آفلاین */}
        <div className="relative flex items-center shrink-0 w-full md:w-auto min-w-[180px]">
          <button
            ref={triggerRef}
            type="button"
            onClick={toggleFilterDropdown}
            className={`w-full flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-xl border text-sm font-semibold transition-all outline-none ${
              filterDropdownOpen
                ? 'border-blue-500 ring-4 ring-blue-500/10 bg-white dark:bg-slate-950'
                : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 hover:bg-slate-100/70 dark:bg-slate-950/60 dark:hover:bg-slate-950'
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              {selectedFilterOption.kind === 'online' ? (
                <Wifi className="w-4 h-4 text-emerald-500 dark:text-emerald-400 shrink-0" />
              ) : selectedFilterOption.kind === 'offline' ? (
                <WifiOff className="w-4 h-4 text-rose-500 dark:text-rose-400 shrink-0" />
              ) : (
                <Filter className="w-4 h-4 text-slate-400 dark:text-slate-500 shrink-0" />
              )}
              <span
                className={`truncate ${
                  selectedFilterOption.kind === 'online'
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : selectedFilterOption.kind === 'offline'
                    ? 'text-rose-700 dark:text-rose-400'
                    : 'text-slate-700 dark:text-slate-200'
                }`}
              >
                {selectedFilterOption.label}
              </span>
            </div>

            <ChevronDown
              className={`w-4 h-4 text-slate-400 dark:text-slate-500 shrink-0 transition-transform duration-200 ${
                filterDropdownOpen ? 'rotate-180 text-blue-600 dark:text-blue-400' : ''
              }`}
            />
          </button>
        </div>
      </div>

      {filterDropdownMenuNode}

      {/* لیست دستگاه‌ها */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-pulse">
          {Array.from({ length: 6 }).map((_, index) => (
            <div
              key={index}
              className="bg-white/80 dark:bg-slate-900/80 p-6 rounded-3xl border border-slate-200/80 dark:border-slate-800/80 space-y-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-slate-200 dark:bg-slate-800" />
                  <div className="space-y-2">
                    <div className="h-4 w-32 bg-slate-200 dark:bg-slate-800 rounded-lg" />
                    <div className="h-3 w-24 bg-slate-100 dark:bg-slate-800/60 rounded-md" />
                  </div>
                </div>
                <div className="h-6 w-16 bg-slate-200 dark:bg-slate-800 rounded-full" />
              </div>
              <div className="space-y-3 py-3 border-y border-slate-100 dark:border-slate-800/80">
                <div className="h-4 w-full bg-slate-100 dark:bg-slate-800/60 rounded-lg" />
                <div className="h-4 w-full bg-slate-100 dark:bg-slate-800/60 rounded-lg" />
              </div>
              <div className="h-10 w-full bg-slate-100 dark:bg-slate-800/70 rounded-xl" />
            </div>
          ))}
        </div>
      ) : data?.data.length === 0 ? (
        <div className="bg-white/85 dark:bg-slate-900/85 backdrop-blur-xl p-14 text-center rounded-3xl border border-slate-200/80 dark:border-slate-800/80 shadow-[0_8px_30px_rgb(0,0,0,0.03)] dark:shadow-[0_8px_30px_rgb(0,0,0,0.25)] transition-all">
          <div className="w-14 h-14 rounded-2xl bg-slate-100 dark:bg-slate-800/80 text-slate-400 dark:text-slate-500 flex items-center justify-center mx-auto mb-4">
            <Inbox className="w-7 h-7" />
          </div>
          <p className="text-sm sm:text-base font-semibold text-slate-600 dark:text-slate-300">
            {t('superDashboard.noDevicesFound')}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {data?.data.map((device) => {
            const isOpen = device.currentValveState === ValveState.OPEN;

            return (
              <div
                key={device.id}
                className="group relative overflow-hidden bg-white/85 dark:bg-slate-900/85 backdrop-blur-xl p-6 rounded-3xl border border-slate-200/80 dark:border-slate-800/80 hover:border-blue-300/80 dark:hover:border-blue-500/30 shadow-[0_8px_30px_rgb(0,0,0,0.03)] dark:shadow-[0_8px_30px_rgb(0,0,0,0.25)] hover:shadow-[0_12px_36px_rgb(0,0,0,0.06)] dark:hover:shadow-[0_12px_36px_rgb(0,0,0,0.38)] transition-all flex flex-col justify-between"
              >
                <div>
                  {/* هدر کارت دستگاه */}
                  <div className="flex justify-between items-start gap-3 mb-4">
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-500/10 border border-blue-200/60 dark:border-blue-500/20 flex items-center justify-center text-blue-600 dark:text-blue-400 shrink-0 mt-0.5">
                        <Cpu className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-extrabold text-slate-900 dark:text-white text-base sm:text-lg tracking-tight truncate">
                          {device.name}
                        </h3>
                        <code
                          className="inline-block font-mono text-xs text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800/70 px-2 py-0.5 rounded-md mt-1"
                          dir="ltr"
                        >
                          {device.macAddress}
                        </code>
                      </div>
                    </div>

                    {/* نشانگر وضعیت آنلاین / آفلاین */}
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border shrink-0 transition-colors ${
                        device.isOnline
                          ? 'bg-emerald-50/90 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-200/80 dark:border-emerald-500/20'
                          : 'bg-rose-50/90 dark:bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-200/80 dark:border-rose-500/20'
                      }`}
                    >
                      <span className="relative flex h-2 w-2">
                        {device.isOnline && (
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                        )}
                        <span
                          className={`relative inline-flex rounded-full h-2 w-2 ${
                            device.isOnline ? 'bg-emerald-500' : 'bg-rose-500'
                          }`}
                        />
                      </span>
                      {device.isOnline ? t('superDashboard.online') : t('superDashboard.offline')}
                    </span>
                  </div>

                  {/* جزئیات وضعیت شیر و مالک ایستگاه */}
                  <div className="space-y-3 py-4 border-y border-slate-100 dark:border-slate-800/80 text-xs sm:text-sm transition-colors">
                    <div className="flex justify-between items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 text-slate-500 dark:text-slate-400 font-medium">
                        <Gauge className="w-4 h-4 text-slate-400 dark:text-slate-500" />
                        <span>{t('superDashboard.valveStatus')}:</span>
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-lg text-xs font-bold ${
                          isOpen
                            ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-200/70 dark:border-emerald-500/20'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/70 dark:border-slate-700/70'
                        }`}
                      >
                        {isOpen
                          ? t('superDashboard.valveOpen')
                          : t('superDashboard.valveClosed')}
                      </span>
                    </div>

                    <div className="flex justify-between items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 text-slate-500 dark:text-slate-400 font-medium">
                        {device.owner ? (
                          <UserCheck className="w-4 h-4 text-slate-400 dark:text-slate-500" />
                        ) : (
                          <UserX className="w-4 h-4 text-amber-500 dark:text-amber-400" />
                        )}
                        <span>{t('superDashboard.stationOwner')}:</span>
                      </span>
                      <span className="font-semibold text-slate-800 dark:text-slate-200 truncate max-w-[170px]">
                        {device.owner ? (
                          device.owner.fullName
                        ) : (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-200/70 dark:border-amber-500/20 text-xs font-bold">
                            {t('superDashboard.unassigned')}
                          </span>
                        )}
                      </span>
                    </div>
                  </div>
                </div>

                {/* دکمه ورود به جزئیات دستگاه */}
                <button
                  type="button"
                  onClick={() => router.push(`/super-admin/devices/${device.id}`)}
                  className="mt-5 w-full flex items-center justify-center gap-2 bg-slate-50 hover:bg-blue-600 dark:bg-slate-800/80 dark:hover:bg-blue-600 text-blue-600 dark:text-blue-400 hover:text-white dark:hover:text-white border border-slate-200/80 hover:border-blue-600 dark:border-slate-700/80 dark:hover:border-blue-600 font-bold py-2.5 px-4 rounded-xl text-xs sm:text-sm transition-all active:scale-[0.99]"
                >
                  <ExternalLink className="w-4 h-4 rtl:rotate-0 ltr:scale-x-[-1]" />
                  <span>{t('superDashboard.viewDetailsBtn')}</span>
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* صفحه‌بندی (Pagination) */}
      {data && data.meta.totalPages > 1 && (
        <div className="flex flex-wrap justify-center items-center gap-3 pt-4">
          <button
            type="button"
            disabled={!data.meta.hasPrevPage}
            onClick={() => setPage((p) => p - 1)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/85 dark:bg-slate-900/85 border border-slate-200/80 dark:border-slate-800/80 text-slate-700 dark:text-slate-300 text-xs sm:text-sm font-semibold disabled:opacity-40 disabled:pointer-events-none hover:bg-slate-50 dark:hover:bg-slate-800 transition-all"
          >
            <ChevronRight className="w-4 h-4 rtl:rotate-0 ltr:rotate-180" />
            <span>{t('superDashboard.prevPage')}</span>
          </button>

          <span className="px-3.5 py-2 rounded-xl bg-white/60 dark:bg-slate-900/60 border border-slate-200/60 dark:border-slate-800/60 text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-300 tabular-nums">
            {t('superDashboard.pageInfo')
              .replace('{page}', data.meta.page.toString())
              .replace('{totalPages}', data.meta.totalPages.toString())}
          </span>

          <button
            type="button"
            disabled={!data.meta.hasNextPage}
            onClick={() => setPage((p) => p + 1)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/85 dark:bg-slate-900/85 border border-slate-200/80 dark:border-slate-800/80 text-slate-700 dark:text-slate-300 text-xs sm:text-sm font-semibold disabled:opacity-40 disabled:pointer-events-none hover:bg-slate-50 dark:hover:bg-slate-800 transition-all"
          >
            <span>{t('superDashboard.nextPage')}</span>
            <ChevronLeft className="w-4 h-4 rtl:rotate-0 ltr:rotate-180" />
          </button>
        </div>
      )}

      {isModalOpen && (
        <CreateDeviceModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          onSuccess={() => {
            setIsModalOpen(false);
            fetchDevices();
          }}
        />
      )}
    </div>
  );
}