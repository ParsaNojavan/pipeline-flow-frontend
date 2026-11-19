'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { apiClient } from '@/lib/apiClient';
import TelemetryChart from '@/components/TelemetryView';
import ValveController from '@/components/ValveController';
import { io, Socket } from 'socket.io-client';
import { 
  ArrowRight, 
  Cpu, 
  Radio, 
  Hash, 
  ServerOff, 
  Loader2,
  Smartphone
} from 'lucide-react';
import { useTranslation } from '@/context/LanguageContext';

export default function SuperAdminDeviceDetails() {
  const { id } = useParams() as { id: string };
  const router = useRouter();
  const { t } = useTranslation();

  const [device, setDevice] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [socket, setSocket] = useState<Socket | null>(null);

  useEffect(() => {
    // ۱. واکشی اطلاعات دستگاه
    apiClient.get(`/devices/${id}`)
      .then((res) => setDevice(res.data))
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));

    // ۲. برقراری سوکت برای دریافت رویدادها
    const s = io(process.env.NEXT_PUBLIC_WS_URL || 'http://localhost:3000', {
      transports: ['websocket'],
    });
    setSocket(s);

    return () => {
      s.disconnect();
    };
  }, [id]);

  // حالت لودینگ حرفه‌ای با Skeleton
  if (loading) {
    return (
      <div className="p-6 max-w-7xl mx-auto space-y-6 animate-pulse">
        <div className="h-9 w-36 bg-slate-200/80 dark:bg-slate-800/80 rounded-xl" />

        <div className="bg-white/85 dark:bg-slate-900/85 p-6 sm:p-7 rounded-3xl border border-slate-200/80 dark:border-slate-800/80 space-y-4">
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 bg-slate-200 dark:bg-slate-800 rounded-2xl" />
            <div className="h-7 w-48 bg-slate-200 dark:bg-slate-800 rounded-xl" />
            <div className="h-6 w-20 bg-slate-200 dark:bg-slate-800 rounded-full" />
          </div>
          <div className="flex flex-wrap gap-3 pt-1">
            <div className="h-8 w-44 bg-slate-100 dark:bg-slate-800/60 rounded-xl" />
            <div className="h-8 w-40 bg-slate-100 dark:bg-slate-800/60 rounded-xl" />
            <div className="h-8 w-36 bg-slate-100 dark:bg-slate-800/60 rounded-xl" />
          </div>
        </div>

        <div className="h-44 bg-white/85 dark:bg-slate-900/85 rounded-3xl border border-slate-200/80 dark:border-slate-800/80 flex items-center justify-center">
          <Loader2 className="w-6 h-6 text-blue-500 animate-spin" />
        </div>

        <div className="h-80 bg-white/85 dark:bg-slate-900/85 rounded-3xl border border-slate-200/80 dark:border-slate-800/80" />
      </div>
    );
  }

  // حالت عدم یافتن دستگاه
  if (!device) {
    return (
      <div className="p-6 max-w-7xl mx-auto">
        <div className="max-w-lg mx-auto mt-14 p-8 bg-white/85 dark:bg-slate-900/85 backdrop-blur-xl rounded-3xl border border-rose-200/80 dark:border-rose-500/20 shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:shadow-[0_8px_30px_rgb(0,0,0,0.3)] text-center transition-all">
          <div className="w-14 h-14 rounded-2xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200/60 dark:border-rose-500/20 flex items-center justify-center mx-auto mb-4">
            <ServerOff className="w-7 h-7 text-rose-500 dark:text-rose-400" />
          </div>
          <h3 className="text-lg font-extrabold text-slate-900 dark:text-slate-100">
            {t('deviceDetails.notFound')}
          </h3>
          <button
            onClick={() => router.back()}
            className="mt-5 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold transition-colors"
          >
            <ArrowRight className="w-4 h-4 rtl:rotate-0 ltr:rotate-180" />
            <span>{t('deviceDetails.backToList')}</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* دکمه بازگشت */}
      <div>
        <button
          onClick={() => router.back()}
          className="group inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/80 dark:bg-slate-900/80 hover:bg-white dark:hover:bg-slate-900 text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white border border-slate-200/80 dark:border-slate-800/80 shadow-2xs transition-all"
        >
          <ArrowRight className="w-4 h-4 rtl:group-hover:translate-x-0.5 ltr:group-hover:-translate-x-0.5 ltr:rotate-180 transition-transform" />
          <span>{t('deviceDetails.backToList')}</span>
        </button>
      </div>

      {/* کارت خلاصه اطلاعات سخت‌افزاری */}
      <div className="relative overflow-hidden bg-white/85 dark:bg-slate-900/85 backdrop-blur-xl p-6 sm:p-7 rounded-3xl border border-slate-200/80 dark:border-slate-800/80 shadow-[0_8px_30px_rgb(0,0,0,0.03)] dark:shadow-[0_8px_30px_rgb(0,0,0,0.25)] transition-all">
        
        {/* هاله نوری ظریف بر اساس وضعیت اتصال */}
        <div className={`absolute -top-24 -start-24 w-56 h-56 rounded-full blur-3xl pointer-events-none transition-colors duration-500 ${
          device.isOnline ? 'bg-emerald-500/10' : 'bg-rose-500/10'
        }`} />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-3.5">
            {/* عنوان و بج وضعیت */}
            <div className="flex flex-wrap items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-blue-50 dark:bg-blue-500/10 border border-blue-200/60 dark:border-blue-500/20 flex items-center justify-center text-blue-600 dark:text-blue-400">
                <Cpu className="w-5 h-5" />
              </div>

              <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                {device.name}
              </h1>

              <span className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold border transition-colors ${
                device.isOnline
                  ? 'bg-emerald-50/90 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-200/80 dark:border-emerald-500/20'
                  : 'bg-rose-50/90 dark:bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-200/80 dark:border-rose-500/20'
              }`}>
                <span className="relative flex h-2 w-2">
                  {device.isOnline && (
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  )}
                  <span className={`relative inline-flex rounded-full h-2 w-2 ${
                    device.isOnline ? 'bg-emerald-500' : 'bg-rose-500'
                  }`} />
                </span>
                {device.isOnline ? t('deviceDetails.online') : t('deviceDetails.offline')}
              </span>
            </div>

            {/* مشخصات فنی سخت‌افزار */}
            <div className="flex flex-wrap items-center gap-2.5 text-xs ps-0 sm:ps-[56px]">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/70 dark:border-slate-800/80 text-slate-600 dark:text-slate-300" dir="ltr">
                <Radio className="w-3.5 h-3.5 text-blue-500 dark:text-blue-400 shrink-0" />
                <span className="font-semibold text-slate-400 dark:text-slate-500">MAC:</span>
                <code className="font-mono font-medium">{device.macAddress}</code>
              </div>

              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/70 dark:border-slate-800/80 text-slate-600 dark:text-slate-300" dir="ltr">
                <Smartphone className="w-3.5 h-3.5 text-emerald-500 dark:text-emerald-400 shrink-0" />
                <span className="font-semibold text-slate-400 dark:text-slate-500">SIM:</span>
                <code className="font-mono font-medium">{device.simPhoneNumber || t('deviceDetails.unknown')}</code>
              </div>

              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/70 dark:border-slate-800/80 text-slate-600 dark:text-slate-300" dir="ltr">
                <Hash className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 shrink-0" />
                <span className="font-semibold text-slate-400 dark:text-slate-500">ID:</span>
                <code className="font-mono font-medium">{device.id}</code>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* کنترل شیر برقی */}
      <ValveController
        deviceId={device.id}
        initialState={device.currentValveState}
        socket={socket}
      />

      {/* نمودار هیبریدی فلو */}
      <TelemetryChart deviceId={device.id} />
    </div>
  );
}