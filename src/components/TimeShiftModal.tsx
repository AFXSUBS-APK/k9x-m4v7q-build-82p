import React, { useState } from 'react';
import { motion } from 'framer-motion';

interface TimeShiftModalProps {
  onApply: (shiftMs: number, target: 'all' | 'selected' | 'after') => void;
  onCancel: () => void;
  hasSelected: boolean;
}

export function TimeShiftModal({ onApply, onCancel, hasSelected }: TimeShiftModalProps) {
  const [direction, setDirection] = useState<'forward' | 'backward'>('forward');
  const [amountType, setAmountType] = useState<'frames' | 'time'>('time');
  const [frames, setFrames] = useState(0);
  const [fps, setFps] = useState(23.976);
  const [time, setTime] = useState({ h: 0, m: 0, s: 0, ms: 0 });
  const [target, setTarget] = useState<'all' | 'selected' | 'after'>('all');

  const calculateShiftMs = () => {
    let ms = 0;
    if (amountType === 'time') {
      ms = (time.h * 3600000) + (time.m * 60000) + (time.s * 1000) + time.ms;
    } else {
      ms = Math.round((frames / fps) * 1000);
    }
    return direction === 'forward' ? ms : -ms;
  };

  const handleApply = () => {
    onApply(calculateShiftMs(), target);
  };

  const inputClass = "afx-studio-input px-2 py-1.5 text-white font-mono tabular-nums text-xs outline-none text-center";
  const btnClass = "flex-1 px-4 py-2.5 text-xs font-semibold rounded-xl transition-all cursor-pointer";

  return (
    <div className="fixed inset-0 z-[200] bg-black/75 backdrop-blur-md flex items-center justify-center p-3 sm:p-4">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="bg-[#0b0e14] border border-white/[0.08] rounded-[22px] shadow-[0_24px_80px_rgba(0,0,0,0.72)] relative w-full max-w-[400px] overflow-hidden font-sans max-h-[92dvh] flex flex-col"
      >
        <div className="flex justify-between items-center px-5 py-3.5 bg-[#090c12] border-b border-white/[0.08] shrink-0">
          <h2 className="text-sm font-semibold text-white">Shift Times</h2>
          <button
            onClick={onCancel}
            className="text-slate-400 hover:text-white hover:bg-white/[0.08] w-8 h-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer"
            aria-label="Close Shift Times"
          >
            &times;
          </button>
        </div>

        <div className="p-4 sm:p-5 flex flex-col gap-3.5 overflow-y-auto custom-scrollbar">
          
          <fieldset className="border border-white/[0.08] p-3 rounded-2xl m-0 bg-[#070a10]">
            <legend className="text-[11px] px-1.5 text-slate-400 font-medium">Shift by</legend>
            <div className="flex flex-col gap-3">
              <div className="flex flex-col gap-2">
                <label className="flex items-center gap-2 text-xs text-slate-200 font-medium cursor-pointer">
                  <input type="radio" checked={amountType === 'time'} onChange={() => setAmountType('time')} className="accent-cyan-500" />
                  Time
                </label>
                <div className="grid grid-cols-4 gap-2 pl-5">
                  <label className="flex flex-col gap-1 text-[10px] text-slate-400">
                    <input type="number" min="0" value={time.h} onChange={e => setTime({...time, h: parseInt(e.target.value) || 0})} className={inputClass} disabled={amountType !== 'time'} />
                    <span className="text-center">hr</span>
                  </label>
                  <label className="flex flex-col gap-1 text-[10px] text-slate-400">
                    <input type="number" min="0" max="59" value={time.m} onChange={e => setTime({...time, m: parseInt(e.target.value) || 0})} className={inputClass} disabled={amountType !== 'time'} />
                    <span className="text-center">min</span>
                  </label>
                  <label className="flex flex-col gap-1 text-[10px] text-slate-400">
                    <input type="number" min="0" max="59" value={time.s} onChange={e => setTime({...time, s: parseInt(e.target.value) || 0})} className={inputClass} disabled={amountType !== 'time'} />
                    <span className="text-center">sec</span>
                  </label>
                  <label className="flex flex-col gap-1 text-[10px] text-slate-400">
                    <input type="number" min="0" max="999" value={time.ms} onChange={e => setTime({...time, ms: parseInt(e.target.value) || 0})} className={inputClass} disabled={amountType !== 'time'} />
                    <span className="text-center">ms</span>
                  </label>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <label className="flex items-center gap-2 text-xs text-slate-200 font-medium cursor-pointer">
                  <input type="radio" checked={amountType === 'frames'} onChange={() => setAmountType('frames')} className="accent-cyan-500" />
                  Frames
                </label>
                <input type="number" min="0" value={frames} onChange={e => setFrames(parseInt(e.target.value) || 0)} className={`${inputClass} w-20 disabled:opacity-40`} disabled={amountType !== 'frames'} />
                <label className="flex items-center gap-1.5 text-xs text-slate-400">
                  FPS
                  <input type="number" step="0.001" min="1" value={fps} onChange={e => setFps(parseFloat(e.target.value) || 23.976)} className={`${inputClass} w-20 disabled:opacity-40`} disabled={amountType !== 'frames'} />
                </label>
              </div>
            </div>
          </fieldset>

          <fieldset className="border border-white/[0.08] p-3 rounded-2xl m-0 bg-[#070a10]">
             <legend className="text-[11px] px-1.5 text-slate-400 font-medium">Direction</legend>
             <div className="flex flex-wrap gap-5 pt-0.5">
                <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                  <input type="radio" checked={direction === 'forward'} onChange={() => setDirection('forward')} className="accent-cyan-500" /> Forward
                </label>
                <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                  <input type="radio" checked={direction === 'backward'} onChange={() => setDirection('backward')} className="accent-cyan-500" /> Backward
                </label>
             </div>
          </fieldset>

          <fieldset className="border border-white/[0.08] p-3 rounded-2xl m-0 bg-[#070a10]">
             <legend className="text-[11px] px-1.5 text-slate-400 font-medium">Apply to</legend>
             <div className="flex flex-col gap-2 pt-0.5">
                <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                  <input type="radio" checked={target === 'all'} onChange={() => setTarget('all')} className="accent-cyan-500" /> All rows
                </label>
                <label className={`flex items-center gap-2 text-xs ${hasSelected ? 'text-slate-200 cursor-pointer' : 'text-slate-500 cursor-not-allowed'}`}>
                  <input type="radio" checked={target === 'selected'} onChange={() => setTarget('selected')} disabled={!hasSelected} className="accent-cyan-500" /> Selected row
                </label>
                <label className={`flex items-center gap-2 text-xs ${hasSelected ? 'text-slate-200 cursor-pointer' : 'text-slate-500 cursor-not-allowed'}`}>
                  <input type="radio" checked={target === 'after'} onChange={() => setTarget('after')} disabled={!hasSelected} className="accent-cyan-500" /> Selected row and onward
                </label>
             </div>
          </fieldset>

        </div>

        <div className="flex items-center gap-2.5 px-4 sm:px-5 py-3.5 bg-[#090c12] border-t border-white/[0.08] shrink-0">
          <button onClick={onCancel} className={`${btnClass} bg-white/[0.04] hover:bg-white/[0.08] text-slate-300 border border-white/[0.08]`}>Cancel</button>
          <button onClick={handleApply} className={`${btnClass} bg-cyan-500 hover:bg-cyan-400 text-slate-950 shadow-lg shadow-cyan-500/15`}>Apply</button>
        </div>
      </motion.div>
    </div>
  );
}
