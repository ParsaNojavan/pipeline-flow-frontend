'use client';

import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { apiClient } from '@/lib/apiClient';
import { User, PaginatedResponse, Role } from '@/types/api';
import {
  UserPlus,
  Search,
  X,
  Shield,
  ShieldCheck,
  Cpu,
  Mail,
  Lock,
  User as UserIcon,
  Eye,
  EyeOff,
  Loader2,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  Check,
  Users
} from 'lucide-react';
import { useTranslation } from '@/context/LanguageContext';

export default function UsersManagementPage() {
  const { t } = useTranslation();

  const [data, setData] = useState<PaginatedResponse<User> | null>(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState<Role>(Role.ADMIN);
  const [submitting, setSubmitting] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);

  // وضعیت دراپ‌داون سفارشی نقش کاربری
  const [roleDropdownOpen, setRoleDropdownOpen] = useState(false);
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
    if (!isModalOpen) {
      setRoleDropdownOpen(false);
    }
  }, [isModalOpen]);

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

  const toggleRoleDropdown = () => {
    if (!roleDropdownOpen) {
      updateMenuPosition();
    }
    setRoleDropdownOpen((prev) => !prev);
  };

  useEffect(() => {
    if (!roleDropdownOpen) return;

    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      const clickedTrigger = triggerRef.current?.contains(target);
      const clickedMenu = menuRef.current?.contains(target);
      if (!clickedTrigger && !clickedMenu) {
        setRoleDropdownOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setRoleDropdownOpen(false);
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
  }, [roleDropdownOpen]);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get<PaginatedResponse<User>>('/users', {
        params: { page, limit: 10, search: search || undefined },
      });
      setData(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [page]);

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await apiClient.post('/users', { fullName, email, password, role });
      setIsModalOpen(false);
      setFullName('');
      setEmail('');
      setPassword('');
      setShowPassword(false);
      setRoleDropdownOpen(false);
      fetchUsers();
    } catch (err: any) {
      alert(err.response?.data?.message || t('usersManagement.createError'));
    } finally {
      setSubmitting(false);
    }
  };

  const toggleUserStatus = async (user: User) => {
    setTogglingId(user.id);
    try {
      await apiClient.patch(`/users/${user.id}`, { isActive: !user.isActive });
      await fetchUsers();
    } catch (err: any) {
      alert(err.response?.data?.message || t('usersManagement.statusError'));
    } finally {
      setTogglingId(null);
    }
  };

  const getInitials = (name: string) => {
    return name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0])
      .join('')
      .toUpperCase();
  };

  const roleOptions: {
    value: Role;
    label: string;
    badge: string;
    isSuper: boolean;
  }[] = [
    {
      value: Role.ADMIN,
      label: t('usersManagement.roleAdminOption'),
      badge: t('usersManagement.roleAdmin'),
      isSuper: false,
    },
    {
      value: Role.SUPER,
      label: t('usersManagement.roleSuperOption'),
      badge: t('usersManagement.roleSuper'),
      isSuper: true,
    },
  ];

  const selectedRoleOption =
    roleOptions.find((item) => item.value === role) || roleOptions[0];

  const roleDropdownMenuNode =
    mounted && roleDropdownOpen
      ? createPortal(
          <div
            ref={menuRef}
            style={{
              top: `${menuStyle.top}px`,
              left: `${menuStyle.left}px`,
              width: `${menuStyle.width}px`,
            }}
            className="fixed z-[10000] rounded-2xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl border border-slate-200/90 dark:border-slate-800/90 shadow-[0_20px_50px_rgb(0,0,0,0.2)] dark:shadow-[0_20px_50px_rgb(0,0,0,0.65)] p-1.5 space-y-1 animate-in fade-in slide-in-from-top-1 duration-150"
          >
            {roleOptions.map((item) => {
              const isSelected = item.value === role;
              return (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => {
                    setRole(item.value);
                    setRoleDropdownOpen(false);
                  }}
                  className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-start transition-all ${
                    isSelected
                      ? item.isSuper
                        ? 'bg-purple-50/90 dark:bg-purple-500/15 text-purple-700 dark:text-purple-300'
                        : 'bg-blue-50/90 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300'
                      : 'hover:bg-slate-100/80 dark:hover:bg-slate-800/70 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center border shrink-0 ${
                        item.isSuper
                          ? 'bg-purple-50 dark:bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-200/70 dark:border-purple-500/20'
                          : 'bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-200/70 dark:border-blue-500/20'
                      }`}
                    >
                      {item.isSuper ? (
                        <ShieldCheck className="w-4 h-4" />
                      ) : (
                        <Shield className="w-4 h-4" />
                      )}
                    </div>

                    <div className="min-w-0">
                      <div className="text-xs sm:text-sm font-bold truncate">
                        {item.label}
                      </div>
                      <div className="text-[11px] text-slate-400 dark:text-slate-500 truncate">
                        {item.badge}
                      </div>
                    </div>
                  </div>

                  {isSelected && (
                    <Check
                      className={`w-4 h-4 shrink-0 ${
                        item.isSuper
                          ? 'text-purple-600 dark:text-purple-400'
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

  const createUserModalNode =
    mounted && isModalOpen
      ? createPortal(
          <div className="fixed inset-0 z-[9990] w-screen h-screen bg-slate-950/50 dark:bg-slate-950/75 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200">
            <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl rounded-3xl max-w-md w-full p-6 sm:p-7 shadow-[0_20px_50px_rgb(0,0,0,0.15)] dark:shadow-[0_20px_50px_rgb(0,0,0,0.6)] border border-slate-200/80 dark:border-slate-800/80 transition-all">
              
              {/* هدر مودال */}
              <div className="flex justify-between items-center mb-6">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-500/10 border border-blue-200/60 dark:border-blue-500/20 flex items-center justify-center text-blue-600 dark:text-blue-400">
                    <UserPlus className="w-5 h-5" />
                  </div>
                  <h3 className="text-lg font-extrabold text-slate-900 dark:text-white tracking-tight">
                    {t('usersManagement.modalTitle')}
                  </h3>
                </div>

                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="w-8 h-8 rounded-xl bg-slate-100/80 hover:bg-slate-200/80 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-400 flex items-center justify-center transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* فرم ایجاد کاربر */}
              <form onSubmit={handleCreateUser} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    {t('usersManagement.formFullName')}
                  </label>
                  <div className="relative group">
                    <UserIcon className="w-4 h-4 text-slate-400 dark:text-slate-500 group-focus-within:text-blue-600 dark:group-focus-within:text-blue-400 transition-colors absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full ps-10 pe-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/60 text-slate-900 dark:text-slate-100 text-sm outline-none focus:bg-white dark:focus:bg-slate-950 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 transition-all"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    {t('usersManagement.formEmail')}
                  </label>
                  <div className="relative group">
                    <Mail className="w-4 h-4 text-slate-400 dark:text-slate-500 group-focus-within:text-blue-600 dark:group-focus-within:text-blue-400 transition-colors absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="email"
                      required
                      dir="ltr"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full ps-10 pe-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/60 text-slate-900 dark:text-slate-100 text-sm outline-none focus:bg-white dark:focus:bg-slate-950 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 transition-all"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    {t('usersManagement.formPassword')}
                  </label>
                  <div className="relative group">
                    <Lock className="w-4 h-4 text-slate-400 dark:text-slate-500 group-focus-within:text-blue-600 dark:group-focus-within:text-blue-400 transition-colors absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      dir="ltr"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full ps-10 pe-10 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/60 text-slate-900 dark:text-slate-100 text-sm outline-none focus:bg-white dark:focus:bg-slate-950 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 transition-all"
                    />
                    <button
                      type="button"
                      tabIndex={-1}
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute end-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-300 p-1 transition-colors"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    {t('usersManagement.formRole')}
                  </label>

                  <div className="relative group">
                    <button
                      ref={triggerRef}
                      type="button"
                      onClick={toggleRoleDropdown}
                      className={`w-full flex items-center justify-between gap-2.5 ps-10 pe-3.5 py-2.5 rounded-xl border text-sm font-medium transition-all outline-none ${
                        roleDropdownOpen
                          ? 'border-blue-500 ring-4 ring-blue-500/10 bg-white dark:bg-slate-950'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 hover:bg-slate-100/70 dark:bg-slate-950/60 dark:hover:bg-slate-950'
                      }`}
                    >
                      {selectedRoleOption.isSuper ? (
                        <ShieldCheck
                          className={`w-4 h-4 transition-colors absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none ${
                            roleDropdownOpen
                              ? 'text-purple-600 dark:text-purple-400'
                              : 'text-purple-500 dark:text-purple-400'
                          }`}
                        />
                      ) : (
                        <Shield
                          className={`w-4 h-4 transition-colors absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none ${
                            roleDropdownOpen
                              ? 'text-blue-600 dark:text-blue-400'
                              : 'text-slate-400 dark:text-slate-500 group-hover:text-blue-600 dark:group-hover:text-blue-400'
                          }`}
                        />
                      )}

                      <span className="truncate text-start font-bold text-slate-900 dark:text-white">
                        {selectedRoleOption.label}
                      </span>

                      <ChevronDown
                        className={`w-4 h-4 text-slate-400 dark:text-slate-500 shrink-0 transition-transform duration-200 ${
                          roleDropdownOpen ? 'rotate-180 text-blue-600 dark:text-blue-400' : ''
                        }`}
                      />
                    </button>
                  </div>
                </div>

                <div className="flex gap-3 pt-4">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="flex-1 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 hover:bg-slate-100 dark:bg-slate-800/60 dark:hover:bg-slate-800 font-bold text-sm text-slate-600 dark:text-slate-300 transition-all"
                  >
                    {t('usersManagement.cancelBtn')}
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-500 hover:to-blue-600 text-white font-bold text-sm shadow-lg shadow-blue-600/20 disabled:opacity-50 active:scale-[0.98] transition-all inline-flex items-center justify-center gap-2"
                  >
                    {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>{t('usersManagement.submitBtn')}</span>
                  </button>
                </div>
              </form>
            </div>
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
            {t('usersManagement.title')}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {t('usersManagement.subtitle')}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsModalOpen(true)}
          className="inline-flex items-center justify-center gap-2 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-500 hover:to-blue-600 text-white text-sm font-bold px-4 py-3 rounded-xl shadow-lg shadow-blue-600/20 hover:shadow-blue-600/30 active:scale-[0.98] transition-all shrink-0"
        >
          <UserPlus className="w-4 h-4 stroke-[2.3]" />
          <span>{t('usersManagement.newUserBtn')}</span>
        </button>
      </div>

      {/* کارت اصلی جدول و جستجو */}
      <div className="bg-white/85 dark:bg-slate-900/85 backdrop-blur-xl rounded-3xl border border-slate-200/80 dark:border-slate-800/80 shadow-[0_8px_30px_rgb(0,0,0,0.03)] dark:shadow-[0_8px_30px_rgb(0,0,0,0.25)] overflow-hidden transition-all">
        
        {/* نوار جستجو */}
        <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setPage(1);
              fetchUsers();
            }}
            className="relative w-full sm:max-w-sm group"
          >
            <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 group-focus-within:text-blue-600 dark:group-focus-within:text-blue-400 transition-colors absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder={t('usersManagement.searchPlaceholder')}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full ps-10 pe-4 py-2.5 rounded-xl bg-slate-50/70 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-600 text-sm outline-none focus:bg-white dark:focus:bg-slate-950 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 transition-all"
            />
          </form>

          {data?.meta && (
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-950/50 px-3 py-1.5 rounded-xl border border-slate-200/70 dark:border-slate-800/80 tabular-nums">
              {t('superDashboard.pageInfo')
                .replace('{page}', data.meta.page.toString())
                .replace('{totalPages}', data.meta.totalPages.toString())}
            </div>
          )}
        </div>

        {/* جدول کاربران */}
        <div className="overflow-x-auto no-scrollbar">
          <table className="w-full text-start text-sm">
            <thead className="bg-slate-50/80 dark:bg-slate-950/60 text-slate-500 dark:text-slate-400 border-b border-slate-200/70 dark:border-slate-800/80 text-xs uppercase tracking-wider transition-colors">
              <tr>
                <th className="py-3.5 px-5 font-bold">{t('usersManagement.colFullName')}</th>
                <th className="py-3.5 px-5 font-bold">{t('usersManagement.colEmail')}</th>
                <th className="py-3.5 px-5 font-bold">{t('usersManagement.colRole')}</th>
                <th className="py-3.5 px-5 font-bold">{t('usersManagement.colAssignedStation')}</th>
                <th className="py-3.5 px-5 font-bold">{t('usersManagement.colStatus')}</th>
                <th className="py-3.5 px-5 font-bold">{t('usersManagement.colActions')}</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {loading ? (
                Array.from({ length: 5 }).map((_, idx) => (
                  <tr key={idx} className="animate-pulse">
                    <td className="py-4 px-5">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-slate-200 dark:bg-slate-800" />
                        <div className="h-4 w-28 bg-slate-200 dark:bg-slate-800 rounded-lg" />
                      </div>
                    </td>
                    <td className="py-4 px-5">
                      <div className="h-4 w-40 bg-slate-100 dark:bg-slate-800/60 rounded-lg" />
                    </td>
                    <td className="py-4 px-5">
                      <div className="h-6 w-20 bg-slate-100 dark:bg-slate-800/60 rounded-lg" />
                    </td>
                    <td className="py-4 px-5">
                      <div className="h-4 w-24 bg-slate-100 dark:bg-slate-800/60 rounded-lg" />
                    </td>
                    <td className="py-4 px-5">
                      <div className="h-6 w-16 bg-slate-100 dark:bg-slate-800/60 rounded-full" />
                    </td>
                    <td className="py-4 px-5">
                      <div className="h-8 w-24 bg-slate-100 dark:bg-slate-800/60 rounded-xl" />
                    </td>
                  </tr>
                ))
              ) : data?.data.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-14 text-center">
                    <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800/80 text-slate-400 dark:text-slate-500 flex items-center justify-center mx-auto mb-3">
                      <Users className="w-6 h-6" />
                    </div>
                    <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">
                      {t('superDashboard.noDevicesFound')}
                    </p>
                  </td>
                </tr>
              ) : (
                data?.data.map((u) => {
                  const isSuper = u.role === Role.SUPER;
                  const isToggling = togglingId === u.id;

                  return (
                    <tr
                      key={u.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/35 transition-colors"
                    >
                      {/* نام کامل و آواتار */}
                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-9 h-9 rounded-xl flex items-center justify-center text-xs font-extrabold border shrink-0 ${
                              isSuper
                                ? 'bg-purple-50 dark:bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-200/70 dark:border-purple-500/20'
                                : 'bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-200/70 dark:border-blue-500/20'
                            }`}
                          >
                            {getInitials(u.fullName)}
                          </div>
                          <span className="font-bold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                            {u.fullName}
                          </span>
                        </div>
                      </td>

                      {/* ایمیل */}
                      <td
                        className="py-3.5 px-5 font-mono text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap"
                        dir="ltr"
                      >
                        {u.email}
                      </td>

                      {/* نقش کاربری */}
                      <td className="py-3.5 px-5 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold border ${
                            isSuper
                              ? 'bg-purple-50/90 dark:bg-purple-500/10 text-purple-700 dark:text-purple-400 border-purple-200/80 dark:border-purple-500/20'
                              : 'bg-blue-50/90 dark:bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-200/80 dark:border-blue-500/20'
                          }`}
                        >
                          {isSuper ? (
                            <ShieldCheck className="w-3.5 h-3.5" />
                          ) : (
                            <Shield className="w-3.5 h-3.5" />
                          )}
                          {isSuper ? t('usersManagement.roleSuper') : t('usersManagement.roleAdmin')}
                        </span>
                      </td>

                      {/* ایستگاه اختصاص‌یافته */}
                      <td className="py-3.5 px-5 whitespace-nowrap">
                        {u.device ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100/80 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 border border-slate-200/70 dark:border-slate-700/70 text-xs font-semibold">
                            <Cpu className="w-3.5 h-3.5 text-blue-500 dark:text-blue-400" />
                            {u.device.name}
                          </span>
                        ) : (
                          <span className="text-slate-400 dark:text-slate-500 text-xs font-medium">
                            {t('usersManagement.noStation')}
                          </span>
                        )}
                      </td>

                      {/* وضعیت حساب */}
                      <td className="py-3.5 px-5 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border ${
                            u.isActive
                              ? 'bg-emerald-50/90 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-200/80 dark:border-emerald-500/20'
                              : 'bg-rose-50/90 dark:bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-200/80 dark:border-rose-500/20'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              u.isActive ? 'bg-emerald-500' : 'bg-rose-500'
                            }`}
                          />
                          {u.isActive
                            ? t('usersManagement.statusActive')
                            : t('usersManagement.statusInactive')}
                        </span>
                      </td>

                      {/* عملیات */}
                      <td className="py-3.5 px-5 whitespace-nowrap">
                        <button
                          type="button"
                          disabled={isToggling}
                          onClick={() => toggleUserStatus(u)}
                          className={`inline-flex items-center justify-center gap-1.5 text-xs font-bold px-3.5 py-1.5 rounded-xl border disabled:opacity-50 active:scale-[0.98] transition-all ${
                            u.isActive
                              ? 'border-rose-200/80 dark:border-rose-500/25 bg-rose-50/50 hover:bg-rose-100/80 dark:bg-rose-500/10 dark:hover:bg-rose-500/20 text-rose-600 dark:text-rose-400'
                              : 'border-emerald-200/80 dark:border-emerald-500/25 bg-emerald-50/50 hover:bg-emerald-100/80 dark:bg-emerald-500/10 dark:hover:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400'
                          }`}
                        >
                          {isToggling && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                          <span>
                            {u.isActive
                              ? t('usersManagement.actionDeactivate')
                              : t('usersManagement.actionActivate')}
                          </span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* صفحه‌بندی جدول */}
        {data && data.meta.totalPages > 1 && (
          <div className="px-5 py-3.5 border-t border-slate-100 dark:border-slate-800/80 bg-slate-50/40 dark:bg-slate-950/30 flex items-center justify-between gap-3">
            <button
              type="button"
              disabled={!data.meta.hasPrevPage}
              onClick={() => setPage((p) => p - 1)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold disabled:opacity-40 disabled:pointer-events-none hover:bg-slate-50 dark:hover:bg-slate-800 transition-all"
            >
              <ChevronRight className="w-4 h-4 rtl:rotate-0 ltr:rotate-180" />
              <span>{t('superDashboard.prevPage')}</span>
            </button>

            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
              {t('superDashboard.pageInfo')
                .replace('{page}', data.meta.page.toString())
                .replace('{totalPages}', data.meta.totalPages.toString())}
            </span>

            <button
              type="button"
              disabled={!data.meta.hasNextPage}
              onClick={() => setPage((p) => p + 1)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold disabled:opacity-40 disabled:pointer-events-none hover:bg-slate-50 dark:hover:bg-slate-800 transition-all"
            >
              <span>{t('superDashboard.nextPage')}</span>
              <ChevronLeft className="w-4 h-4 rtl:rotate-0 ltr:rotate-180" />
            </button>
          </div>
        )}
      </div>

      {createUserModalNode}
      {roleDropdownMenuNode}
    </div>
  );
}