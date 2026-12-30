import React, { useEffect, useState } from 'react';
import { CheckCircle2, AlertCircle, AlertTriangle, Info, X } from 'lucide-react';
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

      {/* In-App Confirmation Sheet / Modal */}
      <AnimatePresence>
        {activeConfirm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[10000] bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-3 sm:p-4"
            onClick={() => handleConfirmResult(false)}
          >
            <motion.div
              initial={{ opacity: 0, y: 24, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 18, scale: 0.97 }}
              transition={{ duration: 0.16 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-2xl bg-[#0e131d] border border-white/12 shadow-2xl overflow-hidden"
            >
              <div className="p-4 sm:p-5 space-y-2">
                <div className="flex items-center gap-2.5">
                  <div
                    className={cn(
                      'w-8 h-8 rounded-xl flex items-center justify-center shrink-0',
                      activeConfirm.options.destructive !== false
                        ? 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                        : 'bg-cyan-500/15 text-cyan-400 border border-cyan-500/30'
                    )}
                  >
                    <AlertTriangle className="w-4 h-4" />
                  </div>
                  <h3 className="text-sm font-bold text-white">
                    {activeConfirm.options.title || 'Confirm Action'}
                  </h3>
                </div>
                <p className="text-xs text-zinc-300 leading-relaxed pl-0.5">
                  {activeConfirm.message}
                </p>
              </div>
              <div className="px-4 pb-4 pt-1 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => handleConfirmResult(false)}
                  className="px-3.5 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.11] border border-white/10 text-xs font-semibold text-zinc-200 transition-colors cursor-pointer"
                >
                  {activeConfirm.options.cancelText || 'Cancel'}
                </button>
                <button
                  type="button"
                  onClick={() => handleConfirmResult(true)}
                  className={cn(
                    'px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer',
                    activeConfirm.options.destructive !== false
                      ? 'bg-rose-500 hover:bg-rose-400 text-white'
                      : 'bg-cyan-500 hover:bg-cyan-400 text-slate-950'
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

