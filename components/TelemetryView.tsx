'use client';

import { useState, useEffect, useCallback } from 'react';
import { apiClient } from '@/lib/apiClient';
import { TelemetryPoint, TelemetrySummary } from '@/types/api';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { Droplet, Activity, Gauge, RefreshCw, AlertCircle, Radio, BarChart3 } from 'lucide-react';
import { useTranslation } from '@/context/LanguageContext';
import { useTheme } from 'next-themes';

export type TelemetryPreset = '1h' | '6h' | '24h' | '7d' | '30d' | 'custom';

interface Props {
  deviceId?: string;
  realtimeData?: { flowRate: number; timestamp: string } | null;
}

export default function TelemetryView({ deviceId, realtimeData }: Props) {
  const { t, locale, language } = useTranslation();
  const currentLang = locale || language || 'fa';
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';

  const [preset, setPreset] = useState<TelemetryPreset>('24h');
  const [chartData, setChartData] = useState<TelemetryPoint[]>([]);
  const [summary, setSummary] = useState<TelemetrySummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    if (!deviceId || deviceId === 'undefined') {
      return;
    }

    setLoading(true);
    setErrorMessage(null);

    try {
      const [historyResult, summaryResult] = await Promise.allSettled([
        apiClient.get<{ data: TelemetryPoint[] } | TelemetryPoint[]>(`/telemetry/${deviceId}`, {
          params: { preset },
        }),
        apiClient.get<TelemetrySummary>(`/telemetry/${deviceId}/summary`, {
          params: { preset },
        }),
      ]);

      if (historyResult.status === 'fulfilled') {
        const payload: any = historyResult.value.data;
        if (Array.isArray(payload)) {
          setChartData(payload);
        } else if (Array.isArray(payload?.data)) {
          setChartData(payload.data);
        } else {
          setChartData([]);
        }
      } else {
        const err = historyResult.reason;
        const msg = err?.response?.data?.message || err?.message || t('telemetry.chartFetchError');
        setErrorMessage(Array.isArray(msg) ? msg.join(' | ') : msg);
      }

      if (summaryResult.status === 'fulfilled') {
        setSummary(summaryResult.value.data);
      } else {
        const err = summaryResult.reason;
        console.error('Telemetry summary fetch error:', err?.response?.data || err?.message);
      }
    } catch (err: any) {
      console.error('Unexpected Telemetry error:', err);
    } finally {
      setLoading(false);
    }
  }, [deviceId, preset, t]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    if (realtimeData && realtimeData.flowRate !== undefined) {
      setChartData((prev) => [
        ...prev.slice(-49),
        {
          bucket: realtimeData.timestamp || new Date().toISOString(),
          avgFlowRate: realtimeData.flowRate,
          avgSignalStrength: 0,
        },
      ]);
    }
  }, [realtimeData]);

  if (!deviceId) {
    return (
      <div className="bg-white/85 dark:bg-slate-900/85 backdrop-blur-xl p-8 rounded-3xl border border-slate-200/80 dark:border-slate-800/80 shadow-[0_8px_30px_rgb(0,0,0,0.03)] dark:shadow-[0_8px_30px_rgb(0,0,0,0.25)] text-center text-slate-400 dark:text-slate-500 text-sm font-medium transition-all">
        {t('telemetry.deviceNotReady')}
      </div>
    );
  }

  const presetOptions: { label: string; value: TelemetryPreset }[] = [
    { label: t('telemetry.presets.1h'), value: '1h' },
    { label: t('telemetry.presets.6h'), value: '6h' },
    { label: t('telemetry.presets.24h'), value: '24h' },
    { label: t('telemetry.presets.7d'), value: '7d' },
    { label: t('telemetry.presets.30d'), value: '30d' },
  ];

  return (
    <div className="space-y-6">
      {errorMessage && (
        <div className="flex items-center gap-2.5 p-3.5 rounded-2xl bg-amber-50/90 dark:bg-amber-500/10 border border-amber-200/80 dark:border-amber-500/20 text-amber-800 dark:text-amber-300 text-xs sm:text-sm font-medium animate-in fade-in duration-200">
          <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
          <span>
            {t('telemetry.serverError')}: {errorMessage}
          </span>
        </div>
      )}

      {/* متریک‌های خلاصه آماری */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* حجم کل */}
        <div className="bg-white/85 dark:bg-slate-900/85 backdrop-blur-xl p-4 sm:p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 shadow-[0_6px_24px_rgb(0,0,0,0.025)] dark:shadow-[0_6px_24px_rgb(0,0,0,0.22)] transition-all">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 truncate">
              {t('telemetry.totalVolume')}
            </span>
            <div className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-500/10 border border-blue-200/60 dark:border-blue-500/20 flex items-center justify-center text-blue-600 dark:text-blue-400 shrink-0">
              <Droplet className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-1.5 mt-3" dir="ltr">
            <span className="text-xl font-extrabold text-slate-900 dark:text-white font-mono tabular-nums">
              {summary?.metrics?.estimatedTotalVolumeLiters !== undefined
                ? summary.metrics.estimatedTotalVolumeLiters.toLocaleString()
                : 0}
            </span>
            <span className="text-xs font-semibold text-slate-400 dark:text-slate-500">
              {t('telemetry.units.liter')}
            </span>
          </div>
        </div>

        {/* میانگین فلو */}
        <div className="bg-white/85 dark:bg-slate-900/85 backdrop-blur-xl p-4 sm:p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 shadow-[0_6px_24px_rgb(0,0,0,0.025)] dark:shadow-[0_6px_24px_rgb(0,0,0,0.22)] transition-all">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 truncate">
              {t('telemetry.avgFlow')}
            </span>
            <div className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200/60 dark:border-emerald-500/20 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0">
              <Gauge className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-1.5 mt-3" dir="ltr">
            <span className="text-xl font-extrabold text-slate-900 dark:text-white font-mono tabular-nums">
              {summary?.metrics?.avgFlowRate ?? 0}
            </span>
            <span className="text-xs font-semibold text-slate-400 dark:text-slate-500">L/min</span>
          </div>
        </div>

        {/* بیشینه فلو */}
        <div className="bg-white/85 dark:bg-slate-900/85 backdrop-blur-xl p-4 sm:p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 shadow-[0_6px_24px_rgb(0,0,0,0.025)] dark:shadow-[0_6px_24px_rgb(0,0,0,0.22)] transition-all">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 truncate">
              {t('telemetry.peakFlow')}
            </span>
            <div className="w-8 h-8 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200/60 dark:border-amber-500/20 flex items-center justify-center text-amber-600 dark:text-amber-400 shrink-0">
              <Activity className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-1.5 mt-3" dir="ltr">
            <span className="text-xl font-extrabold text-slate-900 dark:text-white font-mono tabular-nums">
              {summary?.metrics?.maxFlowRate ?? 0}
            </span>
            <span className="text-xs font-semibold text-slate-400 dark:text-slate-500">L/min</span>
          </div>
        </div>

        {/* میانگین سیگنال */}
        <div className="bg-white/85 dark:bg-slate-900/85 backdrop-blur-xl p-4 sm:p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 shadow-[0_6px_24px_rgb(0,0,0,0.025)] dark:shadow-[0_6px_24px_rgb(0,0,0,0.22)] transition-all">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 truncate">
              {t('telemetry.avgSignal')}
            </span>
            <div className="w-8 h-8 rounded-xl bg-purple-50 dark:bg-purple-500/10 border border-purple-200/60 dark:border-purple-500/20 flex items-center justify-center text-purple-600 dark:text-purple-400 shrink-0">
              <Radio className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-1.5 mt-3" dir="ltr">
            <span className="text-xl font-extrabold text-slate-900 dark:text-white font-mono tabular-nums">
              {summary?.metrics?.avgSignalStrength ?? 0}
            </span>
            <span className="text-xs font-semibold text-slate-400 dark:text-slate-500">dBm</span>
          </div>
        </div>
      </div>

      {/* باکس نمودار */}
      <div className="relative overflow-hidden bg-white/85 dark:bg-slate-900/85 backdrop-blur-xl p-6 sm:p-7 rounded-3xl border border-slate-200/80 dark:border-slate-800/80 shadow-[0_8px_30px_rgb(0,0,0,0.03)] dark:shadow-[0_8px_30px_rgb(0,0,0,0.25)] space-y-5 transition-all">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-500/10 border border-blue-200/60 dark:border-blue-500/20 flex items-center justify-center text-blue-600 dark:text-blue-400 shrink-0 mt-0.5">
              <BarChart3 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">
                {t('telemetry.chartTitle')}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {t('telemetry.chartSubtitle')}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex bg-slate-100/80 dark:bg-slate-950/60 border border-slate-200/70 dark:border-slate-800/80 p-1 rounded-xl text-xs font-bold">
              {presetOptions.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => setPreset(item.value)}
                  className={`px-3 py-1.5 rounded-lg transition-all ${
                    preset === item.value
                      ? 'bg-white dark:bg-slate-800 shadow-xs text-blue-600 dark:text-blue-400 border border-slate-200/60 dark:border-slate-700/60'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 border border-transparent'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={fetchData}
              disabled={loading}
              className="p-2.5 rounded-xl bg-slate-50/80 hover:bg-slate-100 dark:bg-slate-950/60 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-800 disabled:opacity-50 active:scale-[0.98] transition-all"
              title={t('telemetry.refreshTooltip')}
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-blue-600 dark:text-blue-400' : ''}`} />
            </button>
          </div>
        </div>

        <div className="h-72 w-full pt-3">
          {chartData.length === 0 && !loading ? (
            <div className="h-full flex items-center justify-center rounded-2xl bg-slate-50/50 dark:bg-slate-950/40 border border-dashed border-slate-200/80 dark:border-slate-800/80 text-slate-400 dark:text-slate-500 text-xs sm:text-sm font-medium">
              {t('telemetry.noData')}
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="flowColor" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={isDark ? 0.45 : 0.35} />
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke={isDark ? '#1e293b' : '#e2e8f0'}
                  strokeOpacity={0.7}
                />
                <XAxis
                  dataKey="bucket"
                  tickFormatter={(str) => {
                    if (!str) return '';
                    const d = new Date(str);
                    return isNaN(d.getTime())
                      ? ''
                      : `${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`;
                  }}
                  stroke={isDark ? '#64748b' : '#94a3b8'}
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  stroke={isDark ? '#64748b' : '#94a3b8'}
                  fontSize={12}
                  unit=" L/m"
                  orientation={currentLang === 'fa' ? 'right' : 'left'}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: isDark ? '#0f172a' : '#ffffff',
                    borderColor: isDark ? '#1e293b' : '#e2e8f0',
                    borderRadius: '14px',
                    boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.2)',
                    color: isDark ? '#f8fafc' : '#0f172a',
                    direction: currentLang === 'fa' ? 'rtl' : 'ltr',
                  }}
                  labelStyle={{
                    color: isDark ? '#94a3b8' : '#64748b',
                    fontSize: '11px',
                    marginBottom: '4px',
                  }}
                  formatter={(value: any) => [`${value} L/min`, t('telemetry.flowLabel')]}
                  labelFormatter={(label) => {
                    const d = new Date(label);
                    return isNaN(d.getTime())
                      ? label
                      : d.toLocaleString(currentLang === 'fa' ? 'fa-IR' : 'en-US');
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="avgFlowRate"
                  stroke="#3b82f6"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#flowColor)"
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </div>
  );
}