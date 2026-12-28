import React, { useState } from 'react';
import { Download, Smartphone, X, Share2, PlusSquare } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'header' | 'sidebar';
  onInstalledOrClosed?: () => void;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'header',
  onInstalledOrClosed,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleInstallClick = async () => {
    if (isInstallable) {
      await install();
      onInstalledOrClosed?.();
    } else if (isIOS) {
      setShowIOSGuide(true);
    }
  };

  if (!isInstallable && !isIOS) {
    return null;
  }

  return (
    <>
      {variant === 'sidebar' ? (
        <button
          type="button"
          onClick={handleInstallClick}
          className="flex items-center gap-3 px-2.5 py-2 rounded-[14px] text-[13.5px] font-semibold text-cyan-200 bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/30 transition-all duration-150 cursor-pointer text-left select-none w-full"
        >
          <div className="w-8 h-8 rounded-[10px] bg-cyan-500/15 text-cyan-300 border border-cyan-500/40 flex items-center justify-center shrink-0">
            <Smartphone className="w-4 h-4" strokeWidth={2} />
          </div>
          <span className="flex-1 whitespace-nowrap">
            {isIOS ? 'Install on iOS' : 'Install App'}
          </span>
        </button>
      ) : (
        <button
          type="button"
          onClick={handleInstallClick}
          className="flex items-center gap-1.5 px-3 h-9 sm:h-[38px] rounded-full bg-[#0a202b] hover:bg-[#0f2f3f] text-cyan-300 border border-cyan-500/35 hover:border-cyan-400/60 text-xs font-bold transition-all active:scale-95 cursor-pointer whitespace-nowrap shrink-0"
          title={isIOS ? 'Install AFXSUBS on iOS' : 'Install AFXSUBS App'}
        >
          <Download className="w-3.5 h-3.5 shrink-0" />
          <span className="hidden sm:inline">{isIOS ? 'iOS App' : 'Install App'}</span>
        </button>
      )}

      {showIOSGuide && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/75 backdrop-blur-md p-4">
          <div className="w-full max-w-sm rounded-2xl bg-[#0c1018] border border-white/10 p-5 shadow-2xl text-white">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2.5">
                <img
                  src="/pwa-192x192.png"
                  alt="AFXSUBS"
                  className="w-9 h-9 rounded-xl border border-white/10"
                />
                <div>
                  <h3 className="text-sm font-bold text-white leading-tight">Install AFXSUBS</h3>
                  <p className="text-[11px] text-zinc-400">iPhone / iPad Safari Guide</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 cursor-pointer"
                aria-label="Close install guide"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2.5 text-xs text-zinc-300 leading-relaxed mb-4">
              <div className="flex items-center gap-2.5 bg-white/[0.04] rounded-xl p-2.5 border border-white/[0.06]">
                <Share2 className="w-4 h-4 text-cyan-400 shrink-0" />
                <span>
                  1. Safari toolbar mein <strong className="text-white">Share</strong> button tap karein.
                </span>
              </div>
              <div className="flex items-center gap-2.5 bg-white/[0.04] rounded-xl p-2.5 border border-white/[0.06]">
                <PlusSquare className="w-4 h-4 text-violet-400 shrink-0" />
                <span>
                  2. Scroll karke <strong className="text-white">Add to Home Screen</strong> chunein.
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="w-full rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/35 py-2 text-xs font-bold text-cyan-200 transition cursor-pointer"
            >
              Samajh Gaya
            </button>
          </div>
        </div>
      )}
    </>
  );
};
