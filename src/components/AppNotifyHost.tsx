import React, { useEffect, useState } from 'react';
import { CheckCircle2, AlertCircle, AlertTriangle, Info, X, Trash2 } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AppConfirmRequest,
  AppToastItem,
  subscribeAppConfirm,
  subscribeAppToast,
} from '../lib/appNotify';
import { cn } from '../lib/utils';

export const AppNotifyHost: React.FC = () => {
  const [toasts, setToasts] = useState<AppToastItem[]>([]);
  const [confirmQueue, setConfirmQueue] = useState<AppConfirmRequest[]>([]);

  useEffect(() => {
    const unsubToast = subscribeAppToast((item) => {
      setToasts((prev) => [...prev.slice(-2), item]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== item.id));
      }, 3600);
    });
    const unsubConfirm = subscribeAppConfirm((req) => {
      setConfirmQueue((prev) => [...prev, req]);
    });
    return () => {
      unsubToast();
      unsubConfirm();
    };
  }, []);

  const activeConfirm = confirmQueue[0] || null;

  const handleConfirmResult = (confirmed: boolean) => {
    if (!activeConfirm) return;
    activeConfirm.resolve(confirmed);
    setConfirmQueue((prev) => prev.slice(1));
  };

  useEffect(() => {
    if (!activeConfirm) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        handleConfirmResult(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeConfirm]);

  return (
    <>
      {/* Top Floating App Toasts */}
      <div className="fixed top-[max(0.85rem,env(safe-area-inset-top))] inset-x-0 z-[9999] flex flex-col items-center gap-2 px-3 pointer-events-none">
        <AnimatePresence>
          {toasts.map((t) => (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, y: -18, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12, scale: 0.96 }}
              transition={{ duration: 0.18 }}
              className={cn(
                'pointer-events-auto w-full max-w-md rounded-2xl border px-3.5 py-2.5 shadow-2xl backdrop-blur-xl flex items-start gap-2.5 text-xs font-medium',
                t.type === 'success' && 'bg-emerald-950/92 border-emerald-500/40 text-emerald-100',
                t.type === 'error' && 'bg-rose-950/92 border-rose-500/45 text-rose-100',
                t.type === 'warning' && 'bg-amber-950/92 border-amber-500/45 text-amber-100',
                t.type === 'info' && 'bg-[#101622]/95 border-cyan-500/35 text-zinc-100'
              )}
            >
              {t.type === 'success' && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />}
              {t.type === 'error' && <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />}
              {t.type === 'warning' && <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />}
              {t.type === 'info' && <Info className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />}
              <span className="flex-1 leading-relaxed break-words">{t.message}</span>
              <button
                type="button"
                onClick={() => setToasts((prev) => prev.filter((item) => item.id !== t.id))}
                className="p-0.5 rounded-lg text-white/50 hover:text-white hover:bg-white/10 transition-colors shrink-0 cursor-pointer"
                aria-label="Dismiss"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* In-App Confirmation Dialog (Centered, Native App Style) */}
      <AnimatePresence>
        {activeConfirm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[10000] bg-black/70 backdrop-blur-sm flex items-center justify-center p-5"
            onClick={() => handleConfirmResult(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.92, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 6 }}
              transition={{ type: 'spring', stiffness: 360, damping: 28 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[320px] rounded-[24px] bg-[#131822] border border-white/[0.1] shadow-[0_24px_64px_rgba(0,0,0,0.75)] overflow-hidden"
            >
              <div className="px-5 pt-5 pb-4 text-center flex flex-col items-center">
                <div
                  className={cn(
                    'w-11 h-11 rounded-2xl flex items-center justify-center mb-3',
                    activeConfirm.options.destructive !== false
                      ? 'bg-rose-500/15 text-rose-400 border border-rose-500/25'
                      : 'bg-cyan-500/15 text-cyan-400 border border-cyan-500/25'
                  )}
                >
                  {activeConfirm.options.destructive !== false ? (
                    <Trash2 className="w-5 h-5" />
                  ) : (
                    <AlertTriangle className="w-5 h-5" />
                  )}
                </div>
                <h3 className="text-[15px] font-bold text-white tracking-tight">
                  {activeConfirm.options.title || 'Confirm Action'}
                </h3>
                <p className="text-[12px] text-zinc-400 leading-relaxed mt-1.5 break-words max-w-full">
                  {activeConfirm.message}
                </p>
              </div>
              <div className="px-4 pb-4 pt-1 grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => handleConfirmResult(false)}
                  className="py-2.5 rounded-xl bg-white/[0.07] hover:bg-white/[0.12] active:scale-[0.98] text-[13px] font-semibold text-zinc-200 transition-all cursor-pointer"
                >
                  {activeConfirm.options.cancelText || 'Cancel'}
                </button>
                <button
                  type="button"
                  onClick={() => handleConfirmResult(true)}
                  className={cn(
                    'py-2.5 rounded-xl text-[13px] font-bold active:scale-[0.98] transition-all cursor-pointer',
                    activeConfirm.options.destructive !== false
                      ? 'bg-rose-500 hover:bg-rose-400 text-white shadow-lg shadow-rose-500/20'
                      : 'bg-cyan-500 hover:bg-cyan-400 text-slate-950 shadow-lg shadow-cyan-500/20'
                  )}
                >
                  {activeConfirm.options.confirmText || 'Confirm'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

