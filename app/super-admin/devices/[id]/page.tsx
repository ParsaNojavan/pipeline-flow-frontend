'use client';

import { useEffect, useState, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useParams, useRouter } from 'next/navigation';
import { apiClient } from '@/lib/apiClient';
import { Device, User } from '@/types/api';
import { useDeviceSocket } from '@/hooks/useDeviceSocket';
import ValveController from '@/components/ValveController';
import TelemetryView from '@/components/TelemetryView';
import {
  ArrowRight,
  UserPlus,
  UserMinus,
  UserCheck,
  ServerOff,
  Loader2,
  ChevronDown,
  Check,
  Search,
  User as UserIcon
} from 'lucide-react';
import { useTranslation } from '@/context/LanguageContext';

export default function SuperAdminDeviceDetails() {
  const { id } = useParams();
  const router = useRouter();
  const { t } = useTranslation();

  const [device, setDevice] = useState<Device | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [mounted, setMounted] = useState(false);

  // وضعیت دراپ‌داون سفارشی
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [userSearch, setUserSearch] = useState('');
  const [menuStyle, setMenuStyle] = useState<{ top: number; left: number; width: number }>({
    top: 0,
    left: 0,
    width: 300,
  });

  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const fetchDevice = async () => {
    try {
      const res = await apiClient.get<Device>(`/devices/${id}`);
      setDevice(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDevice();
    apiClient
      .get('/users?limit=50&isActive=true&hasDevice=false')
      .then((res) => setUsers(res.data.data || []))
      .catch(console.error);
  }, [id]);

  // محاسبه موقعیت دقیق منو نسبت به دکمه (با پشتیبانی از RTL و LTR)
  const updateMenuPosition = () => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const isRtl =
      typeof document !== 'undefined' && document.documentElement.dir === 'rtl';
    const menuWidth = Math.max(rect.width, 300);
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

  const toggleDropdown = () => {
    if (!dropdownOpen) {
      updateMenuPosition();
    }
    setDropdownOpen((prev) => !prev);
  };

  // بستن دراپ‌داون با کلیک بیرون، اسکرول یا دکمه Escape
  useEffect(() => {
    if (!dropdownOpen) return;

    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      const clickedTrigger = triggerRef.current?.contains(target);
      const clickedMenu = menuRef.current?.contains(target);
      if (!clickedTrigger && !clickedMenu) {
        setDropdownOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDropdownOpen(false);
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
  }, [dropdownOpen]);

  const { telemetry, isOnline, lastAck } = useDeviceSocket(device?.id);

  const handleAssignOwner = async () => {
    if (!selectedUserId) return;
    setActionLoading(true);
    try {
      await apiClient.patch(`/devices/${id}/assign`, { userId: selectedUserId });
      setSelectedUserId('');
      setUserSearch('');
      setDropdownOpen(false);
      await fetchDevice();
    } catch (err) {
      console.error(err);
    } finally {
      setActionLoading(false);
    }
  };

  const handleUnassignOwner = async () => {
    if (!confirm(t('deviceDetails.unassignConfirm'))) return;
    setActionLoading(true);
    try {
      await apiClient.delete(`/devices/${id}/owner`);
      await fetchDevice();
    } catch (err) {
      console.error(err);
    } finally {
      setActionLoading(false);
    }
  };

  const selectedUser = users.find((u) => u.id === selectedUserId);
  const filteredUsers = users.filter((u) => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      u.fullName.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q)
    );
  });

  // حالت لودینگ حرفه‌ای با Skeleton
  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="h-9 w-36 bg-slate-200/80 dark:bg-slate-800/80 rounded-xl" />
          <div className="h-10 w-64 bg-slate-200/80 dark:bg-slate-800/80 rounded-xl" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 h-96 bg-white/85 dark:bg-slate-900/85 rounded-3xl border border-slate-200/80 dark:border-slate-800/80 flex items-center justify-center">
            <Loader2 className="w-6 h-6 text-blue-500 animate-spin" />
          </div>
          <div className="lg:col-span-1 h-96 bg-white/85 dark:bg-slate-900/85 rounded-3xl border border-slate-200/80 dark:border-slate-800/80" />
        </div>
      </div>
    );
  }

  // حالت عدم یافتن دستگاه
  if (!device) {
    return (
      <div className="max-w-lg mx-auto mt-16 p-8 bg-white/85 dark:bg-slate-900/85 backdrop-blur-xl rounded-3xl border border-rose-200/80 dark:border-rose-500/20 shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:shadow-[0_8px_30px_rgb(0,0,0,0.3)] text-center transition-all">
        <div className="w-14 h-14 rounded-2xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200/60 dark:border-rose-500/20 flex items-center justify-center mx-auto mb-4">
          <ServerOff className="w-7 h-7 text-rose-500 dark:text-rose-400" />
        </div>
        <h3 className="text-lg font-extrabold text-slate-900 dark:text-slate-100">
          {t('deviceDetails.notFound')}
        </h3>
        <button
          type="button"
          onClick={() => router.push('/super-admin/dashboard')}
          className="mt-5 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold transition-colors"
        >
          <ArrowRight className="w-4 h-4 rtl:rotate-0 ltr:rotate-180" />
          <span>{t('deviceDetails.backToList')}</span>
        </button>
      </div>
    );
  }

  const currentValve = telemetry?.valveState || device.currentValveState;

  const dropdownMenuNode =
    mounted && dropdownOpen
      ? createPortal(
          <div
            ref={menuRef}
            style={{
              top: `${menuStyle.top}px`,
              left: `${menuStyle.left}px`,
              width: `${menuStyle.width}px`,
            }}
            className="fixed z-[9999] rounded-2xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl border border-slate-200/90 dark:border-slate-800/90 shadow-[0_20px_50px_rgb(0,0,0,0.2)] dark:shadow-[0_20px_50px_rgb(0,0,0,0.65)] overflow-hidden animate-in fade-in slide-in-from-top-1 duration-150"
          >
            {/* فیلد جستجو داخل منو */}
            <div className="p-2 border-b border-slate-100 dark:border-slate-800/80">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  autoFocus
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder={t('usersManagement.searchPlaceholder')}
                  className="w-full ps-8 pe-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-800 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-600 outline-none focus:border-blue-500 transition-colors"
                />
              </div>
            </div>

            {/* لیست گزینه‌ها */}
            <div className="max-h-56 overflow-y-auto p-1.5 space-y-1">
              {filteredUsers.length === 0 ? (
                <div className="py-6 text-center text-xs text-slate-400 dark:text-slate-500 font-medium">
                  {t('superDashboard.noDevicesFound')}
                </div>
              ) : (
                filteredUsers.map((u) => {
                  const isSelected = u.id === selectedUserId;
                  return (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => {
                        setSelectedUserId(u.id);
                        setDropdownOpen(false);
                      }}
                      className={`w-full flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl text-start transition-all ${
                        isSelected
                          ? 'bg-blue-50/90 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300'
                          : 'hover:bg-slate-100/80 dark:hover:bg-slate-800/70 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs sm:text-sm font-bold truncate">
                          {u.fullName}
                        </div>
                        <div
                          className="text-[11px] font-mono text-slate-400 dark:text-slate-500 truncate mt-0.5"
                          dir="ltr"
                        >
                          {u.email}
                        </div>
                      </div>

                      {isSelected && (
                        <Check className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <div className="space-y-6">
      {/* نوار بالایی: دکمه بازگشت و مدیریت انتساب اپراتور */}
      <div className="relative z-30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => router.push('/super-admin/dashboard')}
          className="group inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/80 dark:bg-slate-900/80 hover:bg-white dark:hover:bg-slate-900 text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white border border-slate-200/80 dark:border-slate-800/80 shadow-2xs transition-all w-fit"
        >
          <ArrowRight className="w-4 h-4 rtl:group-hover:translate-x-0.5 ltr:group-hover:-translate-x-0.5 ltr:rotate-180 transition-transform" />
          <span>{t('deviceDetails.backToList')}</span>
        </button>

        <div className="flex flex-wrap items-center gap-2.5">
          {device.owner ? (
            <div className="flex items-center gap-3 bg-white/85 dark:bg-slate-900/85 backdrop-blur-xl px-4 py-2 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 shadow-[0_4px_20px_rgb(0,0,0,0.02)] dark:shadow-[0_4px_20px_rgb(0,0,0,0.2)] text-xs sm:text-sm transition-all">
              <div className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200/60 dark:border-emerald-500/20 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0">
                <UserCheck className="w-4 h-4" />
              </div>

              <div className="flex items-center gap-1.5">
                <span className="text-slate-500 dark:text-slate-400 font-medium">
                  {t('deviceDetails.stationOwner')}:
                </span>
                <span className="font-extrabold text-slate-900 dark:text-white">
                  {device.owner.fullName}
                </span>
              </div>

              <div className="h-4 w-px bg-slate-200 dark:bg-slate-800" />

              <button
                type="button"
                disabled={actionLoading}
                onClick={handleUnassignOwner}
                className="p-1.5 rounded-xl text-rose-500 hover:text-rose-600 dark:text-rose-400 dark:hover:text-rose-300 bg-rose-50/70 hover:bg-rose-100/80 dark:bg-rose-500/10 dark:hover:bg-rose-500/20 border border-rose-200/60 dark:border-rose-500/20 disabled:opacity-40 transition-all"
                title={t('deviceDetails.unassignOwnerTooltip')}
              >
                {actionLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <UserMinus className="w-4 h-4" />
                )}
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2 bg-white/85 dark:bg-slate-900/85 backdrop-blur-xl p-1.5 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 shadow-[0_4px_20px_rgb(0,0,0,0.02)] dark:shadow-[0_4px_20px_rgb(0,0,0,0.2)] transition-all">
              
              {/* دراپ‌داون سفارشی انتخاب اپراتور */}
              <div className="relative min-w-[230px] sm:min-w-[260px]">
                <button
                  ref={triggerRef}
                  type="button"
                  onClick={toggleDropdown}
                  className={`w-full flex items-center justify-between gap-2.5 bg-slate-50/80 hover:bg-slate-100/80 dark:bg-slate-950/60 dark:hover:bg-slate-950 border text-xs sm:text-sm font-medium rounded-xl px-3.5 py-2 transition-all outline-none ${
                    dropdownOpen
                      ? 'border-blue-500 ring-4 ring-blue-500/10 bg-white dark:bg-slate-950'
                      : 'border-slate-200/80 dark:border-slate-800'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <UserIcon className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                    <span
                      className={`truncate ${
                        selectedUser
                          ? 'text-slate-900 dark:text-white font-bold'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {selectedUser
                        ? selectedUser.fullName
                        : t('deviceDetails.selectOwnerPlaceholder')}
                    </span>
                  </div>

                  <ChevronDown
                    className={`w-4 h-4 text-slate-400 dark:text-slate-500 shrink-0 transition-transform duration-200 ${
                      dropdownOpen ? 'rotate-180 text-blue-600 dark:text-blue-400' : ''
                    }`}
                  />
                </button>
              </div>

              <button
                type="button"
                onClick={handleAssignOwner}
                disabled={!selectedUserId || actionLoading}
                className="inline-flex items-center gap-1.5 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-500 hover:to-blue-600 text-white font-bold text-xs sm:text-sm px-4 py-2 rounded-xl shadow-md shadow-blue-600/20 disabled:opacity-40 disabled:pointer-events-none active:scale-[0.98] transition-all"
              >
                {actionLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <UserPlus className="w-4 h-4" />
                )}
                <span>{t('deviceDetails.assignBtn')}</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {dropdownMenuNode}

      {/* بخش ویجت‌های اصلی مانیتورینگ و کنترل */}
      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <div className="lg:col-span-2">
          <TelemetryView deviceId={device.id} realtimeData={telemetry} />
        </div>
        <div className="lg:col-span-1">
          <ValveController
            deviceId={device.id}
            initialState={currentValve}
            lastAck={lastAck}
            onStateChanged={(s) =>
              setDevice((prev) => (prev ? { ...prev, currentValveState: s } : null))
            }
          />
        </div>
      </div>
    </div>
  );
}