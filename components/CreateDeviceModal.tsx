'use client';

import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { apiClient } from '@/lib/apiClient';
import { User } from '@/types/api';
import {
  X,
  Loader2,
  Cpu,
  Radio,
  UserCheck,
  AlertCircle,
  ChevronDown,
  Check,
  Search,
  Phone
} from 'lucide-react';
import { useTranslation } from '@/context/LanguageContext';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export default function CreateDeviceModal({ isOpen, onClose, onSuccess }: Props) {
  const { t } = useTranslation();

  const [name, setName] = useState('');
  const [macAddress, setMacAddress] = useState('');
  const [simPhoneNumber, setSimPhoneNumber] = useState('');
  const [ownerId, setOwnerId] = useState('');
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);

  // وضعیت دراپ‌داون سفارشی مالک دستگاه
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [userSearch, setUserSearch] = useState('');
  const [menuStyle, setMenuStyle] = useState<{ top: number; left: number; width: number }>({
    top: 0,
    left: 0,
    width: 320,
  });

  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (isOpen) {
      setError(null);
      setDropdownOpen(false);
      setUserSearch('');
      apiClient
        .get('/users?limit=50&isActive=true&hasDevice=false')
        .then((res) => setUsers(res.data.data || []))
        .catch(console.error);
    }
  }, [isOpen]);

  const updateMenuPosition = () => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const isRtl =
      typeof document !== 'undefined' && document.documentElement.dir === 'rtl';
    const menuWidth = rect.width;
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

  if (!isOpen || !mounted) return null;

  const selectedUser = users.find((u) => u.id === ownerId);
  const filteredUsers = users.filter((u) => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      u.fullName.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q)
    );
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      await apiClient.post('/devices', {
        name,
        macAddress,
        simPhoneNumber: simPhoneNumber.trim() || undefined,
        ownerId: ownerId || undefined,
      });
      setName('');
      setMacAddress('');
      setOwnerId('');
      setUserSearch('');
      setDropdownOpen(false);
      onSuccess();
    } catch (err: any) {
      setError(err.response?.data?.message || t('createDeviceModal.defaultError'));
    } finally {
      setLoading(false);
    }
  };

  const dropdownMenuNode = dropdownOpen
    ? createPortal(
      <div
        ref={menuRef}
        style={{
          top: `${menuStyle.top}px`,
          left: `${menuStyle.left}px`,
          width: `${menuStyle.width}px`,
        }}
        className="fixed z-[10000] rounded-2xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl border border-slate-200/90 dark:border-slate-800/90 shadow-[0_20px_50px_rgb(0,0,0,0.2)] dark:shadow-[0_20px_50px_rgb(0,0,0,0.65)] overflow-hidden animate-in fade-in slide-in-from-top-1 duration-150"
      >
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

        <div className="max-h-52 overflow-y-auto p-1.5 space-y-1 no-scrollbar">
          <button
            type="button"
            onClick={() => {
              setOwnerId('');
              setDropdownOpen(false);
            }}
            className={`w-full flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl text-start transition-all ${ownerId === ''
                ? 'bg-blue-50/90 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300'
                : 'hover:bg-slate-100/80 dark:hover:bg-slate-800/70 text-slate-600 dark:text-slate-300'
              }`}
          >
            <span className="text-xs sm:text-sm font-semibold truncate">
              {t('createDeviceModal.unassignedOption')}
            </span>
            {ownerId === '' && (
              <Check className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
            )}
          </button>

          {filteredUsers.length === 0 ? (
            <div className="py-5 text-center text-xs text-slate-400 dark:text-slate-500 font-medium">
              {t('superDashboard.noDevicesFound')}
            </div>
          ) : (
            filteredUsers.map((u) => {
              const isSelected = u.id === ownerId;
              return (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => {
                    setOwnerId(u.id);
                    setDropdownOpen(false);
                  }}
                  className={`w-full flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl text-start transition-all ${isSelected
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

  return createPortal(
    <>
      <div className="fixed inset-0 z-[9990] w-screen h-screen bg-slate-950/50 dark:bg-slate-950/75 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200">
        <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl rounded-3xl max-w-md w-full p-6 sm:p-7 shadow-[0_20px_50px_rgb(0,0,0,0.15)] dark:shadow-[0_20px_50px_rgb(0,0,0,0.6)] border border-slate-200/80 dark:border-slate-800/80 transition-all">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-500/10 border border-blue-200/60 dark:border-blue-500/20 flex items-center justify-center text-blue-600 dark:text-blue-400">
                <Cpu className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-extrabold text-slate-900 dark:text-white tracking-tight">
                {t('createDeviceModal.title')}
              </h3>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-xl bg-slate-100/80 hover:bg-slate-200/80 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-400 flex items-center justify-center transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {error && (
            <div className="mb-5 p-3.5 rounded-2xl bg-rose-50/90 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs sm:text-sm font-medium flex items-center gap-2.5 animate-in fade-in slide-in-from-top-1 duration-200">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                {t('createDeviceModal.fieldName')}
              </label>
              <div className="relative group">
                <Cpu className="w-4 h-4 text-slate-400 dark:text-slate-500 group-focus-within:text-blue-600 dark:group-focus-within:text-blue-400 transition-colors absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  required
                  placeholder={t('createDeviceModal.placeholderName')}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full ps-10 pe-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/60 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-600 text-sm outline-none focus:bg-white dark:focus:bg-slate-950 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 transition-all"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                {t('createDeviceModal.fieldMac')}
              </label>
              <div className="relative group">
                <Radio className="w-4 h-4 text-slate-400 dark:text-slate-500 group-focus-within:text-blue-600 dark:group-focus-within:text-blue-400 transition-colors absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  required
                  dir="ltr"
                  placeholder="A0:B1:C2:D3:E4:F5"
                  value={macAddress}
                  onChange={(e) => setMacAddress(e.target.value.toUpperCase())}
                  className="w-full ps-10 pe-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/60 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-600 text-sm font-mono outline-none focus:bg-white dark:focus:bg-slate-950 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 transition-all"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                {t('createDeviceModal.fieldSimPhone')}
              </label>
              <div className="relative group">
                <Phone className="w-4 h-4 text-slate-400 dark:text-slate-500 group-focus-within:text-blue-600 dark:group-focus-within:text-blue-400 transition-colors absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="tel"
                  dir="ltr"
                  placeholder="09123456789"
                  value={simPhoneNumber}
                  onChange={(e) => setSimPhoneNumber(e.target.value)}
                  className="w-full ps-10 pe-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/60 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-600 text-sm font-mono outline-none focus:bg-white dark:focus:bg-slate-950 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 transition-all"
                />
              </div>
            </div>


            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                {t('createDeviceModal.fieldOwner')}
              </label>

              <div className="relative group">
                <button
                  ref={triggerRef}
                  type="button"
                  onClick={toggleDropdown}
                  className={`w-full flex items-center justify-between gap-2.5 ps-10 pe-3.5 py-2.5 rounded-xl border text-sm font-medium transition-all outline-none ${dropdownOpen
                      ? 'border-blue-500 ring-4 ring-blue-500/10 bg-white dark:bg-slate-950'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 hover:bg-slate-100/70 dark:bg-slate-950/60 dark:hover:bg-slate-950'
                    }`}
                >
                  <UserCheck
                    className={`w-4 h-4 transition-colors absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none ${dropdownOpen
                        ? 'text-blue-600 dark:text-blue-400'
                        : 'text-slate-400 dark:text-slate-500 group-hover:text-blue-600 dark:group-hover:text-blue-400'
                      }`}
                  />

                  <span
                    className={`truncate text-start ${selectedUser
                        ? 'text-slate-900 dark:text-white font-bold'
                        : 'text-slate-500 dark:text-slate-400'
                      }`}
                  >
                    {selectedUser
                      ? `${selectedUser.fullName} (${selectedUser.email})`
                      : t('createDeviceModal.unassignedOption')}
                  </span>

                  <ChevronDown
                    className={`w-4 h-4 text-slate-400 dark:text-slate-500 shrink-0 transition-transform duration-200 ${dropdownOpen ? 'rotate-180 text-blue-600 dark:text-blue-400' : ''
                      }`}
                  />
                </button>
              </div>
            </div>

            <div className="flex gap-3 pt-4">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 hover:bg-slate-100 dark:bg-slate-800/60 dark:hover:bg-slate-800 font-bold text-sm text-slate-600 dark:text-slate-300 transition-all"
              >
                {t('createDeviceModal.cancelBtn')}
              </button>
              <button
                type="submit"
                disabled={loading}
                className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-500 hover:to-blue-600 text-white font-bold text-sm shadow-lg shadow-blue-600/20 flex items-center justify-center gap-2 active:scale-[0.98] transition-all disabled:opacity-50"
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{t('createDeviceModal.submitBtn')}</span>
              </button>
            </div>
          </form>
        </div>
      </div>

      {dropdownMenuNode}
    </>,
    document.body
  );
}