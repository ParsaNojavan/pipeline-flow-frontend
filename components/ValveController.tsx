'use client';

import { useState, useEffect, useRef } from 'react';
import { apiClient } from '@/lib/apiClient';
import { ValveState, CommandStatus } from '@/types/api';
import { Power, Loader2, CheckCircle2, AlertCircle, Gauge } from 'lucide-react';
import { useTranslation } from '@/context/LanguageContext';

interface Props {
  deviceId: string;
  initialState: ValveState;
  lastAck: { commandId: string; status: CommandStatus; valveState?: ValveState } | null;
  onStateChanged?: (newState: ValveState) => void;
}

export default function ValveController({
  deviceId,
  initialState,
  lastAck,
  onStateChanged,
}: Props) {
  const { t } = useTranslation();
  const [currentState, setCurrentState] = useState<ValveState>(initialState);
  const [pendingCommandId, setPendingCommandId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    text: string;
    type: 'info' | 'success' | 'error';
  } | null>(null);

  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const showStatus = (text: string, type: 'info' | 'success' | 'error', autoClear = true) => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setStatusMessage({ text, type });
    if (autoClear) {
      timerRef.current = setTimeout(() => {
        setStatusMessage(null);
      }, 4000);
    }
  };

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  useEffect(() => {
    setCurrentState(initialState);
  }, [initialState]);

  useEffect(() => {
    if (lastAck && pendingCommandId && lastAck.commandId === pendingCommandId) {
      setLoading(false);
      setPendingCommandId(null);

      if (lastAck.status === CommandStatus.ACKNOWLEDGED) {
        const nextState =
          lastAck.valveState ||
          (currentState === ValveState.OPEN ? ValveState.CLOSE : ValveState.OPEN);
        setCurrentState(nextState);
        onStateChanged?.(nextState);
        showStatus(t('valve.ackSuccess'), 'success');
      } else {
        showStatus(t('valve.ackFailed'), 'error');
      }
    }
  }, [lastAck, pendingCommandId, currentState, onStateChanged, t]);

  const handleToggle = async () => {
    const nextCommand = currentState === ValveState.OPEN ? ValveState.CLOSE : ValveState.OPEN;
    setLoading(true);
    showStatus(t('valve.sendingCommand'), 'info', false);

    try {
      const res = await apiClient.post<{ message: string; logId: string }>(
        `/devices/${deviceId}/valve`,
        { command: nextCommand }
      );
      setPendingCommandId(res.data.logId);
    } catch (err: any) {
      setLoading(false);
      const msg = err.response?.data?.message || t('valve.connectionError');
      showStatus(Array.isArray(msg) ? msg.join(' | ') : msg, 'error');
    }
  };

  const isOpen = currentState === ValveState.OPEN;

  return (
    <div className="relative overflow-hidden bg-white/85 dark:bg-slate-900/85 backdrop-blur-xl rounded-3xl p-6 sm:p-7 shadow-[0_8px_30px_rgb(0,0,0,0.03)] dark:shadow-[0_8px_30px_rgb(0,0,0,0.25)] border border-slate-200/80 dark:border-slate-800/80 flex flex-col justify-between h-full transition-all">
      
      {/* هاله نوری ظریف بر اساس وضعیت باز یا بسته بودن شیر */}
      <div
        className={`absolute -top-24 -end-24 w-52 h-52 rounded-full blur-3xl pointer-events-none transition-colors duration-500 ${
          isOpen
            ? 'bg-emerald-500/15 dark:bg-emerald-500/15'
            : 'bg-slate-400/10 dark:bg-slate-600/10'
        }`}
      />

      {/* بخش بالایی: عنوان، بج وضعیت و توضیحات */}
      <div className="relative z-10">
        <div className="flex items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-500/10 border border-blue-200/60 dark:border-blue-500/20 flex items-center justify-center text-blue-600 dark:text-blue-400 shrink-0">
              <Gauge className="w-5 h-5" />
            </div>
            <h3 className="text-base sm:text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">
              {t('valve.title')}
            </h3>
          </div>

          <span
            className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold border transition-colors ${
              isOpen
                ? 'bg-emerald-50/90 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-200/80 dark:border-emerald-500/20'
                : 'bg-slate-100/90 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 border-slate-200/80 dark:border-slate-700/80'
            }`}
          >
            <span className="relative flex h-2 w-2">
              {isOpen && (
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              )}
              <span
                className={`relative inline-flex rounded-full h-2 w-2 ${
                  isOpen ? 'bg-emerald-500' : 'bg-slate-400 dark:bg-slate-500'
                }`}
              />
            </span>
            {isOpen ? t('valve.statusOpen') : t('valve.statusClosed')}
          </span>
        </div>

        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
          {t('valve.description')}
        </p>

        {/* نمایشگر بصری مرکزی وضعیت شیر */}
        <div className="my-7 flex flex-col items-center justify-center py-6 px-4 rounded-2xl bg-slate-50/70 dark:bg-slate-950/50 border border-slate-200/70 dark:border-slate-800/80 transition-colors">
          <div className="relative flex items-center justify-center">
            <div
              className={`absolute inset-0 rounded-full blur-xl transition-all duration-500 ${
                isOpen
                  ? 'bg-emerald-500/25 dark:bg-emerald-500/20 scale-110'
                  : 'bg-slate-400/15 dark:bg-slate-700/20 scale-95'
              }`}
            />
            <div
              className={`relative w-16 h-16 rounded-2xl flex items-center justify-center border shadow-sm transition-all duration-300 ${
                isOpen
                  ? 'bg-gradient-to-tr from-emerald-500 to-teal-500 text-white border-emerald-400/40 shadow-emerald-500/25'
                  : 'bg-white dark:bg-slate-900 text-slate-400 dark:text-slate-500 border-slate-200/80 dark:border-slate-800'
              }`}
            >
              <Power className={`w-7 h-7 transition-transform duration-300 ${isOpen ? 'scale-105' : 'scale-95'}`} />
            </div>
          </div>

          <span
            className={`mt-3.5 text-xs font-extrabold tracking-wide uppercase ${
              isOpen
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            {isOpen ? t('valve.statusOpen') : t('valve.statusClosed')}
          </span>
        </div>
      </div>

      {/* بخش پایینی: پیام وضعیت ACK و دکمه فرمان */}
      <div className="relative z-10">
        {statusMessage && (
          <div
            className={`mb-4 flex items-center gap-2.5 text-xs font-medium p-3.5 rounded-2xl border animate-in fade-in slide-in-from-bottom-1 duration-200 transition-colors ${
              statusMessage.type === 'error'
                ? 'bg-rose-50/90 dark:bg-rose-500/10 border-rose-200/80 dark:border-rose-500/20 text-rose-700 dark:text-rose-300'
                : statusMessage.type === 'success'
                ? 'bg-emerald-50/90 dark:bg-emerald-500/10 border-emerald-200/80 dark:border-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                : 'bg-blue-50/80 dark:bg-blue-500/10 border-blue-200/80 dark:border-blue-500/20 text-blue-700 dark:text-blue-300'
            }`}
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin text-blue-600 dark:text-blue-400 shrink-0" />
            ) : statusMessage.type === 'error' ? (
              <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            )}
            <span className="leading-relaxed">{statusMessage.text}</span>
          </div>
        )}

        <button
          type="button"
          onClick={handleToggle}
          disabled={loading}
          className={`w-full py-3.5 px-4 rounded-xl text-sm font-bold text-white flex items-center justify-center gap-2.5 shadow-lg active:scale-[0.98] transition-all duration-200 focus:outline-none focus-visible:ring-4 disabled:opacity-60 disabled:pointer-events-none ${
            isOpen
              ? 'bg-gradient-to-r from-rose-500 to-rose-600 hover:from-rose-600 hover:to-rose-700 shadow-rose-600/20 hover:shadow-rose-600/30 focus-visible:ring-rose-500/25'
              : 'bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 shadow-emerald-600/20 hover:shadow-emerald-600/30 focus-visible:ring-emerald-500/25'
          }`}
        >
          {loading ? (
            <Loader2 className="w-5 h-5 animate-spin" />
          ) : (
            <Power className="w-5 h-5" />
          )}
          <span>
            {loading
              ? t('valve.waitingAck')
              : isOpen
              ? t('valve.closeAction')
              : t('valve.openAction')}
          </span>
        </button>
      </div>
    </div>
  );
}