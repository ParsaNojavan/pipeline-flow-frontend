'use client';

import { useState, useEffect, useRef } from 'react';
import { apiClient } from '@/lib/apiClient';
import { ValveState, CommandStatus } from '@/types/api';
import {
  Power,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Gauge,
  Wifi,
  MessageSquare,
  Send,
  Terminal,
  X,
} from 'lucide-react';
import { useTranslation } from '@/context/LanguageContext';

interface Props {
  deviceId: string;
  initialState: ValveState;
  lastAck: { commandId: string; status: CommandStatus; valveState?: ValveState } | null;
  onStateChanged?: (newState: ValveState) => void;
}

type ControlMode = 'mqtt' | 'sms';
const SMS_PRESETS = ['OPEN', 'CLOSE', 'RESET'] as const;

export default function ValveController({
  deviceId,
  initialState,
  lastAck,
  onStateChanged,
}: Props) {
  const { t } = useTranslation();
  const [mode, setMode] = useState<ControlMode>('mqtt');
  const [currentState, setCurrentState] = useState<ValveState>(initialState);
  const [pendingCommandId, setPendingCommandId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const [smsText, setSmsText] = useState('');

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

  const handleModeChange = (newMode: ControlMode) => {
    if (loading || mode === newMode) return;
    setMode(newMode);
    setStatusMessage(null);
  };

  const handleToggleMqtt = async () => {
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

  const handleSendSms = async (textToSend?: string) => {
    const finalMessage = (textToSend ?? smsText).trim();
    if (!finalMessage) return;

    setLoading(true);
    showStatus(t('valve.sms.sending'), 'info', false);

    try {
      await apiClient.post(`/devices/${deviceId}/message`, {
        text: finalMessage,
      });
      setLoading(false);
      if (!textToSend) setSmsText('');
      showStatus(
        t('valve.sms.sendSuccess').replace('{{command}}', finalMessage),
        'success'
      );
    } catch (err: any) {
      setLoading(false);
      const msg = err.response?.data?.message || t('valve.sms.sendError');
      showStatus(Array.isArray(msg) ? msg.join(' | ') : msg, 'error');
    }
  };

  const isOpen = currentState === ValveState.OPEN;

  return (
    <div className="relative overflow-hidden bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl rounded-3xl p-6 sm:p-7 shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:shadow-[0_8px_30px_rgb(0,0,0,0.3)] border border-slate-200/80 dark:border-slate-800/80 flex flex-col justify-between h-full transition-all">
      <div
        className={`absolute -top-24 -end-24 w-56 h-56 rounded-full blur-3xl pointer-events-none transition-colors duration-700 ${mode === 'sms'
            ? 'bg-indigo-500/15 dark:bg-indigo-500/15'
            : isOpen
              ? 'bg-emerald-500/15 dark:bg-emerald-500/15'
              : 'bg-slate-400/10 dark:bg-slate-600/10'
          }`}
      />

      <div className="relative z-10">
        <div className="flex items-center justify-between gap-3 mb-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-500/15 dark:to-indigo-500/10 border border-blue-200/60 dark:border-blue-500/20 flex items-center justify-center text-blue-600 dark:text-blue-400 shrink-0 shadow-sm">
              <Gauge className="w-5 h-5" />
            </div>
            <h3 className="text-base sm:text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">
              {t('valve.title')}
            </h3>
          </div>

          <span
            className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold border transition-all duration-300 ${isOpen
                ? 'bg-emerald-50/90 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-200/80 dark:border-emerald-500/25'
                : 'bg-slate-100/90 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 border-slate-200/80 dark:border-slate-700/80'
              }`}
          >
            <span className="relative flex h-2 w-2">
              {isOpen && (
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              )}
              <span
                className={`relative inline-flex rounded-full h-2 w-2 transition-colors duration-300 ${isOpen ? 'bg-emerald-500' : 'bg-slate-400 dark:bg-slate-500'
                  }`}
              />
            </span>
            {isOpen ? t('valve.statusOpen') : t('valve.statusClosed')}
          </span>
        </div>

        <div
          role="tablist"
          aria-label={t('valve.modeSwitcherLabel')}
          className="relative p-1.5 rounded-2xl bg-slate-100/95 dark:bg-slate-950/80 border border-slate-200/75 dark:border-slate-800/90 grid grid-cols-2 mb-6 select-none"
        >
          <div
            aria-hidden="true"
            className={`absolute top-1.5 bottom-1.5 start-1.5 w-[calc(50%-0.375rem)] rounded-xl bg-white dark:bg-slate-800 shadow-[0_2px_10px_rgb(0,0,0,0.06)] dark:shadow-[0_2px_10px_rgb(0,0,0,0.35)] border border-slate-200/60 dark:border-slate-700/70 transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${mode === 'sms'
                ? 'translate-x-full rtl:-translate-x-full'
                : 'translate-x-0'
              }`}
          />

          <button
            type="button"
            role="tab"
            aria-selected={mode === 'mqtt'}
            disabled={loading}
            onClick={() => handleModeChange('mqtt')}
            className={`relative z-10 py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-colors duration-200 cursor-pointer disabled:cursor-not-allowed ${mode === 'mqtt'
                ? 'text-blue-600 dark:text-blue-400'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
          >
            <Wifi
              className={`w-3.5 h-3.5 transition-transform duration-300 ${mode === 'mqtt' ? 'scale-110' : 'scale-100'
                }`}
            />
            <span>{t('valve.modes.mqtt')}</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={mode === 'sms'}
            disabled={loading}
            onClick={() => handleModeChange('sms')}
            className={`relative z-10 py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-colors duration-200 cursor-pointer disabled:cursor-not-allowed ${mode === 'sms'
                ? 'text-indigo-600 dark:text-indigo-400'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
          >
            <MessageSquare
              className={`w-3.5 h-3.5 transition-transform duration-300 ${mode === 'sms' ? 'scale-110' : 'scale-100'
                }`}
            />
            <span>{t('valve.modes.sms')}</span>
          </button>
        </div>

        {mode === 'mqtt' ? (
          <div key="mqtt-panel" className="animate-in fade-in slide-in-from-bottom-2 duration-300">
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
              {t('valve.description')}
            </p>

            <div className="my-6 flex flex-col items-center justify-center py-7 px-4 rounded-2xl bg-gradient-to-b from-slate-50/80 to-slate-100/50 dark:from-slate-950/60 dark:to-slate-900/40 border border-slate-200/70 dark:border-slate-800/80 transition-colors">
              <div className="relative flex items-center justify-center">
                <div
                  className={`absolute -inset-2 rounded-3xl border transition-all duration-500 ${isOpen
                      ? 'border-emerald-400/30 dark:border-emerald-500/25 scale-100 opacity-100'
                      : 'border-transparent scale-90 opacity-0'
                    }`}
                />
                <div
                  className={`absolute inset-0 rounded-full blur-xl transition-all duration-500 ${isOpen
                      ? 'bg-emerald-500/25 dark:bg-emerald-500/20 scale-110'
                      : 'bg-slate-400/15 dark:bg-slate-700/20 scale-95'
                    }`}
                />
                <div
                  className={`relative w-16 h-16 rounded-2xl flex items-center justify-center border shadow-md transition-all duration-300 ${isOpen
                      ? 'bg-gradient-to-tr from-emerald-500 to-teal-500 text-white border-emerald-400/50 shadow-emerald-500/25'
                      : 'bg-white dark:bg-slate-900 text-slate-400 dark:text-slate-500 border-slate-200/90 dark:border-slate-800'
                    }`}
                >
                  <Power
                    className={`w-7 h-7 transition-transform duration-300 ${isOpen ? 'scale-105' : 'scale-95'
                      }`}
                  />
                </div>
              </div>

              <span
                className={`mt-4 text-xs font-extrabold tracking-wide uppercase transition-colors duration-300 ${isOpen
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-slate-500 dark:text-slate-400'
                  }`}
              >
                {isOpen ? t('valve.statusOpen') : t('valve.statusClosed')}
              </span>
            </div>
          </div>
        ) : (
          <div
            key="sms-panel"
            className="space-y-4 mb-6 animate-in fade-in slide-in-from-bottom-2 duration-300"
          >
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
              {t('valve.sms.description')}
            </p>

            <div>
              <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 mb-2">
                <Terminal className="w-3.5 h-3.5 text-indigo-500" />
                {t('valve.sms.presetsLabel')}
              </span>
              <div className="grid grid-cols-3 gap-2">
                {SMS_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    disabled={loading}
                    onClick={() => handleSendSms(preset)}
                    className="group py-2.5 px-3 rounded-xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/80 hover:bg-indigo-50/90 hover:border-indigo-300 dark:bg-slate-950/60 dark:hover:bg-indigo-500/15 dark:hover:border-indigo-500/40 text-xs font-mono font-bold text-slate-700 dark:text-slate-200 hover:text-indigo-600 dark:hover:text-indigo-300 transition-all duration-200 active:scale-[0.96] disabled:opacity-50 cursor-pointer"
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label
                  htmlFor={`sms-input-${deviceId}`}
                  className="text-xs font-semibold text-slate-600 dark:text-slate-300"
                >
                  {t('valve.sms.customLabel')}
                </label>
                {smsText.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSmsText('')}
                    className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-rose-500 transition-colors cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                    {t('valve.sms.clear')}
                  </button>
                )}
              </div>

              <div className="relative">
                <textarea
                  id={`sms-input-${deviceId}`}
                  rows={3}
                  maxLength={160}
                  value={smsText}
                  onChange={(e) => setSmsText(e.target.value)}
                  placeholder={t('valve.sms.placeholder')}
                  className="w-full p-3.5 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/70 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-600 text-sm outline-none focus:bg-white dark:focus:bg-slate-950 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 transition-all resize-none"
                />
                <span className="absolute bottom-2.5 end-3 text-[10px] font-mono text-slate-400 dark:text-slate-500 pointer-events-none">
                  {smsText.length}/160
                </span>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="relative z-10">
        {statusMessage && (
          <div
            className={`mb-4 flex items-center gap-2.5 text-xs font-medium p-3.5 rounded-2xl border animate-in fade-in slide-in-from-bottom-1 duration-200 transition-colors ${statusMessage.type === 'error'
                ? 'bg-rose-50/95 dark:bg-rose-500/10 border-rose-200/80 dark:border-rose-500/20 text-rose-700 dark:text-rose-300'
                : statusMessage.type === 'success'
                  ? 'bg-emerald-50/95 dark:bg-emerald-500/10 border-emerald-200/80 dark:border-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                  : 'bg-blue-50/90 dark:bg-blue-500/10 border-blue-200/80 dark:border-blue-500/20 text-blue-700 dark:text-blue-300'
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

        {mode === 'mqtt' ? (
          <button
            type="button"
            onClick={handleToggleMqtt}
            disabled={loading}
            className={`w-full py-3.5 px-4 rounded-xl text-sm font-bold text-white flex items-center justify-center gap-2.5 shadow-lg active:scale-[0.98] transition-all duration-200 focus:outline-none focus-visible:ring-4 disabled:opacity-60 disabled:pointer-events-none cursor-pointer ${isOpen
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
        ) : (
          <button
            type="button"
            onClick={() => handleSendSms()}
            disabled={loading || !smsText.trim()}
            className="w-full py-3.5 px-4 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 shadow-lg shadow-indigo-600/20 hover:shadow-indigo-600/30 flex items-center justify-center gap-2.5 active:scale-[0.98] transition-all duration-200 disabled:opacity-50 disabled:pointer-events-none cursor-pointer"
          >
            {loading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <Send className="w-4 h-4 rtl:-scale-x-100" />
            )}
            <span>{loading ? t('valve.sms.sendingBtn') : t('valve.sms.sendAction')}</span>
          </button>
        )}
      </div>
    </div>
  );
}