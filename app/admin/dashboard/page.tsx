'use client';

import { useEffect, useState } from 'react';
import { apiClient } from '@/lib/apiClient';
import { Device } from '@/types/api';
import { useDeviceSocket } from '@/hooks/useDeviceSocket';
import ValveController from '@/components/ValveController';
import TelemetryView from '@/components/TelemetryView';
import { 
  Wifi, 
  Droplet, 
  AlertTriangle, 
  Cpu, 
  Loader2,
  Radio
} from 'lucide-react';
import { useTranslation } from '@/context/LanguageContext';

export default function AdminDashboardPage() {
  const { t } = useTranslation();
  const [device, setDevice] = useState<Device | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiClient.get<Device>('/devices/me')
      .then((res) => setDevice(res.data))
      .catch((err) => {
        setError(err.response?.data?.message || t('dashboard.defaultError'));
      })
      .finally(() => setLoading(false));
  }, [t]);

  const { telemetry, isOnline, lastAck } = useDeviceSocket(device?.id);

  // حالت لودینگ حرفه‌ای با Skeleton
  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="bg-white/80 dark:bg-slate-900/80 p-6 sm:p-7 rounded-3xl border border-slate-200/80 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-2.5">
            <div className="flex items-center gap-3">
              <div className="h-7 w-44 bg-slate-200 dark:bg-slate-800 rounded-xl" />
              <div className="h-6 w-20 bg-slate-200 dark:bg-slate-800 rounded-full" />
            </div>
            <div className="h-4 w-36 bg-slate-100 dark:bg-slate-800/60 rounded-lg" />
          </div>
          <div className="flex items-center gap-3">
            <div className="h-14 w-36 bg-slate-100 dark:bg-slate-800/60 rounded-2xl" />
            <div className="h-14 w-36 bg-slate-100 dark:bg-slate-800/60 rounded-2xl" />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 h-96 bg-white/80 dark:bg-slate-900/80 rounded-3xl border border-slate-200/80 dark:border-slate-800/80 flex items-center justify-center">
            <Loader2 className="w-6 h-6 text-blue-500 animate-spin" />
          </div>
          <div className="lg:col-span-1 h-96 bg-white/80 dark:bg-slate-900/80 rounded-3xl border border-slate-200/80 dark:border-slate-800/80" />
        </div>
      </div>
    );
  }

  // حالت خطا یا عدم وجود دستگاه
  if (error || !device) {
    return (
      <div className="max-w-lg mx-auto mt-16 p-8 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl rounded-3xl border border-amber-200/80 dark:border-amber-500/20 shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:shadow-[0_8px_30px_rgb(0,0,0,0.3)] text-center transition-all">
        <div className="w-14 h-14 rounded-2xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200/60 dark:border-amber-500/20 flex items-center justify-center mx-auto mb-4">
          <AlertTriangle className="w-7 h-7 text-amber-500 dark:text-amber-400" />
        </div>
        <h3 className="text-lg font-extrabold text-slate-900 dark:text-slate-100">
          {t('dashboard.noDeviceTitle')}
        </h3>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-2 leading-relaxed">
          {error}
        </p>
      </div>
    );
  }

  const deviceOnline = isOnline !== null ? isOnline : device.isOnline;
  const currentValve = telemetry?.valveState || device.currentValveState;

  return (
    <div className="space-y-6">
      {/* هدر اطلاعات ایستگاه و متریک‌های لحظه‌ای */}
      <div className="relative overflow-hidden bg-white/85 dark:bg-slate-900/85 backdrop-blur-xl p-6 sm:p-7 rounded-3xl border border-slate-200/80 dark:border-slate-800/80 shadow-[0_8px_30px_rgb(0,0,0,0.03)] dark:shadow-[0_8px_30px_rgb(0,0,0,0.25)] flex flex-col xl:flex-row xl:items-center justify-between gap-6 transition-all">
        
        {/* هاله نوری ظریف گوشه هدر */}
        <div className={`absolute -top-24 -start-24 w-56 h-56 rounded-full blur-3xl pointer-events-none transition-colors duration-500 ${
          deviceOnline ? 'bg-emerald-500/10 dark:bg-emerald-500/10' : 'bg-rose-500/10 dark:bg-rose-500/10'
        }`} />

        {/* مشخصات ایستگاه */}
        <div className="relative z-10 space-y-2">
          <div className="flex flex-wrap items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-500/10 border border-blue-200/60 dark:border-blue-500/20 flex items-center justify-center text-blue-600 dark:text-blue-400">
              <Cpu className="w-5 h-5" />
            </div>

            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              {device.name}
            </h1>

            {/* بج وضعیت آنلاین / آفلاین */}
            <span className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold border transition-colors ${
              deviceOnline 
                ? 'bg-emerald-50/90 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-200/80 dark:border-emerald-500/20' 
                : 'bg-rose-50/90 dark:bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-200/80 dark:border-rose-500/20'
            }`}>
              <span className="relative flex h-2 w-2">
                {deviceOnline && (
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                )}
                <span className={`relative inline-flex rounded-full h-2 w-2 ${
                  deviceOnline ? 'bg-emerald-500' : 'bg-rose-500'
                }`} />
              </span>
              {deviceOnline ? t('dashboard.online') : t('dashboard.offline')}
            </span>
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 ps-0 sm:ps-[52px]">
            <Radio className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 shrink-0" />
            <span>{t('dashboard.macAddress')}:</span>
            <code className="font-mono text-xs px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 border border-slate-200/60 dark:border-slate-700/60" dir="ltr">
              {device.macAddress}
            </code>
          </div>
        </div>

        {/* کارت‌های متریک لحظه‌ای (سیگنال و دبی جریان) */}
        <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {/* قدرت سیگنال */}
          <div className="flex items-center justify-between sm:justify-start gap-3.5 bg-slate-50/80 dark:bg-slate-950/60 px-4 py-3 rounded-2xl border border-slate-200/70 dark:border-slate-800/80 transition-colors">
            <div className="w-10 h-10 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-400 shadow-2xs shrink-0">
              <Wifi className="w-5 h-5" />
            </div>
            <div>
              <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                {t('dashboard.signalStrength')}
              </span>
              <span className="text-sm font-extrabold text-slate-900 dark:text-slate-100 tabular-nums" dir="ltr">
                {telemetry?.signalStrength ?? '---'} <span className="text-xs font-semibold text-slate-400">dBm</span>
              </span>
            </div>
          </div>

          {/* دبی جریان آب */}
          <div className="flex items-center justify-between sm:justify-start gap-3.5 bg-blue-50/50 dark:bg-blue-950/20 px-4 py-3 rounded-2xl border border-blue-200/60 dark:border-blue-500/15 transition-colors">
            <div className="w-10 h-10 rounded-xl bg-blue-500/10 dark:bg-blue-500/15 border border-blue-500/20 flex items-center justify-center text-blue-600 dark:text-blue-400 shrink-0">
              <Droplet className="w-5 h-5" />
            </div>
            <div>
              <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                {t('dashboard.flowRate')}
              </span>
              <span className="text-sm font-extrabold text-blue-600 dark:text-blue-400 tabular-nums" dir="ltr">
                {telemetry?.flowRate ?? 0} <span className="text-xs font-semibold text-blue-500/70 dark:text-blue-400/70">L/min</span>
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* بخش ویجت‌های تله‌متری و کنترل شیر */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <div className="lg:col-span-2">
          <TelemetryView deviceId={device.id} realtimeData={telemetry} />
        </div>
        <div className="lg:col-span-1">
          <ValveController
            deviceId={device.id}
            initialState={currentValve}
            lastAck={lastAck}
            onStateChanged={(s) => setDevice((prev) => prev ? { ...prev, currentValveState: s } : null)}
          />
        </div>
      </div>
    </div>
  );
}