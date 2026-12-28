import React, { useState } from 'react';
import { 
  Bold, 
  Italic, 
  Underline, 
  Type, 
  Sparkles, 
  Palette, 
  Grid3X3, 
  Sliders, 
  Hash, 
  Eye, 
  Eraser, 
  ArrowRightLeft,
  X
} from 'lucide-react';
import { ASSStyle, injectOverrideTag } from '../lib/subtitleUtils';

interface AegisubQuickFormattingBarProps {
  text: string;
  onChangeText: (newVal: string) => void;
  customFonts: string[];
  assStylesList: ASSStyle[];
  currentStyleName: string;
}

export function AegisubQuickFormattingBar({
  text,
  onChangeText,
  customFonts,
  assStylesList,
  currentStyleName
}: AegisubQuickFormattingBarProps) {
  const [showColorMenu, setShowColorMenu] = useState(false);
  const [showAlignMenu, setShowAlignMenu] = useState(false);
  const [showEffectsMenu, setShowEffectsMenu] = useState(false);
  
  // Quick styling tag inserter using robust injectOverrideTag utility
  const applyTag = (tagContent: string) => {
    onChangeText(injectOverrideTag(text, tagContent));
  };

  // Convert hex color (#RRGGBB) to BGR ASS color (&HBBGGRR&)
  const hexToAssColor = (hex: string): string => {
    if (!hex || hex.length !== 7) return 'FFFFFF';
    const r = hex.substring(1, 3);
    const g = hex.substring(3, 5);
    const b = hex.substring(5, 7);
    return `${b}${g}${r}`;
  };

  const insertColorTag = (typeCode: string, hexColor: string) => {
    const assBGR = hexToAssColor(hexColor);
    applyTag(`\\${typeCode}c&H${assBGR}&`);
  };

  // Pre-configured style colors for easy copy/extraction
  const currentAssStyle = assStylesList.find(s => s.name === currentStyleName) || assStylesList[0];

  return (
    <div className="w-full bg-[#0b0e14] border border-white/[0.08] rounded-xl p-2 select-none flex flex-col gap-1.5 shadow-lg">
      
      {/* Visual Format Button Bar */}
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <div className="flex flex-wrap items-center gap-1.5">
          
          {/* Color Pallet drop control */}
          <button 
            type="button"
            onClick={() => {
              setShowColorMenu(!showColorMenu);
              setShowAlignMenu(false);
              setShowEffectsMenu(false);
            }} 
            className={`h-7 px-2.5 bg-white/[0.04] hover:bg-white/[0.08] text-slate-300 text-[10px] font-semibold rounded-lg flex items-center gap-1.5 border transition-colors cursor-pointer select-none whitespace-nowrap shrink-0 ${showColorMenu ? 'border-cyan-500/50 text-cyan-300 bg-cyan-500/10' : 'border-white/[0.08]'}`}
          >
            <Palette className="w-3.5 h-3.5" />
            <span>Colors</span>
          </button>

          {/* Alignment matrix picker */}
          <button 
            type="button"
            onClick={() => {
              setShowAlignMenu(!showAlignMenu);
              setShowColorMenu(false);
              setShowEffectsMenu(false);
            }} 
            className={`h-7 px-2.5 bg-white/[0.04] hover:bg-white/[0.08] text-slate-300 text-[10px] font-semibold rounded-lg flex items-center gap-1.5 border transition-colors cursor-pointer select-none whitespace-nowrap shrink-0 ${showAlignMenu ? 'border-cyan-500/50 text-cyan-300 bg-cyan-500/10' : 'border-white/[0.08]'}`}
          >
            <Grid3X3 className="w-3.5 h-3.5" />
            <span>Align</span>
          </button>

          {/* Tag Effects Drop */}
          <button 
            type="button"
            onClick={() => {
              setShowEffectsMenu(!showEffectsMenu);
              setShowColorMenu(false);
              setShowAlignMenu(false);
            }} 
            className={`h-7 px-2.5 bg-white/[0.04] hover:bg-white/[0.08] text-slate-300 text-[10px] font-semibold rounded-lg flex items-center gap-1.5 border transition-colors cursor-pointer select-none whitespace-nowrap shrink-0 ${showEffectsMenu ? 'border-cyan-500/50 text-cyan-300 bg-cyan-500/10' : 'border-white/[0.08]'}`}
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>Transitions</span>
          </button>
        </div>
      </div>

      {/* COLOR PICKERS SUB PANEL */}
      {showColorMenu && (
        <div className="bg-[#070a10] border border-white/[0.08] p-2.5 rounded-xl flex flex-col gap-2">
          <div className="flex items-center justify-between text-[10px] font-semibold text-cyan-300 tracking-wide">
            <span>Color Channels</span>
            <button type="button" onClick={() => setShowColorMenu(false)} className="text-slate-500 hover:text-white cursor-pointer"><X className="w-3.5 h-3.5" /></button>
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
            {[
              { type: 'Primary color', tag: '1', defaultCol: currentAssStyle?.primaryColor || '#FFFFFF' },
              { type: 'Secondary color', tag: '2', defaultCol: currentAssStyle?.secondaryColor || '#000000' },
              { type: 'Outline color', tag: '3', defaultCol: currentAssStyle?.outlineColor || '#000000' },
              { type: 'Shadow color', tag: '4', defaultCol: currentAssStyle?.backColor || '#000000' }
            ].map(item => (
              <div key={item.type} className="flex flex-col gap-1 b bg-white/[0.02] p-1.5 border border-white/5 rounded">
                <span className="text-[8px] text-zinc-500 font-bold uppercase">{item.type}</span>
                <div className="flex items-center gap-1.5">
                  <input 
                    type="color" 
                    value={item.defaultCol}
                    onChange={e => insertColorTag(item.tag, e.target.value)}
                    className="w-6 h-5 bg-transparent border-0 rounded cursor-pointer shrink-0"
                    title={`Tag override click: \\${item.tag}c`}
                  />
                  <span className="text-[9px] font-mono text-cyan-300 font-bold">{item.defaultCol.toUpperCase()}</span>
                </div>
              </div>
            ))}
          </div>

          {/* Quick Tag values presets */}
          <div className="flex flex-wrap items-center gap-1 bg-white/[0.01] p-1 border border-white/5 rounded">
            <span className="text-[8px] font-extrabold text-[#748293] uppercase mr-1.5">Quick Gradients:</span>
            {[
              { col: '#ef4444', label: 'Red' },
              { col: '#eab308', label: 'Yellow' },
              { col: '#22c55e', label: 'Green' },
              { col: '#06b6d4', label: 'Cyan' },
              { col: '#3b82f6', label: 'Blue' },
              { col: '#a855f7', label: 'Indigo' },
              { col: '#ffffff', label: 'White' },
              { col: '#000000', label: 'Black' }
            ].map(rgb => (
              <button 
                type="button"
                key={rgb.label}
                onClick={() => insertColorTag('1', rgb.col)}
                className="w-4 h-4 rounded-full border border-white/10 active:scale-95 transition-all text-center flex items-center justify-center shrink-0 cursor-pointer"
                style={{ backgroundColor: rgb.col }}
                title={`Fast setting primary to ${rgb.label}`}
              />
            ))}
          </div>
        </div>
      )}

      {/* ALIGNMENT NUMPAD 3x3 MATRIX */}
      {showAlignMenu && (
        <div className="w-full bg-[#070a10] border border-white/[0.08] p-2.5 rounded-xl flex flex-col gap-1.5">
          <div className="flex justify-between items-center text-[10px] font-semibold text-cyan-300 tracking-wide">
            <span>Alignment Pad</span>
            <button type="button" onClick={() => setShowAlignMenu(false)} className="text-slate-500 hover:text-white cursor-pointer"><X className="w-3.5 h-3.5" /></button>
          </div>
          
          <div className="flex justify-center items-center py-2">
            <div className="grid grid-cols-3 gap-1 w-24 h-24 border border-white/[0.08] p-1 bg-[#05070b] rounded-xl">
              {[7, 8, 9, 4, 5, 6, 1, 2, 3].map(anVal => (
                <button 
                  type="button"
                  key={anVal}
                  onClick={() => applyTag(`\\an${anVal}`)}
                  className="h-6 w-6 bg-white/[0.04] hover:bg-cyan-500 hover:text-slate-950 text-slate-300 font-mono font-bold text-xs rounded-md transition-all active:scale-90 flex items-center justify-center border border-white/[0.06] cursor-pointer"
                  title={`Dialogue aligned positioning block code \\an${anVal}`}
                >
                  {anVal}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAG EFFECTS & SLIDERS SLATE */}
      {showEffectsMenu && (
        <div className="bg-[#070a10] border border-white/[0.08] p-2.5 rounded-xl flex flex-col gap-2.5">
          <div className="flex items-center justify-between text-[10px] font-semibold text-cyan-300 tracking-wide">
            <span>Transition Presets</span>
            <button type="button" onClick={() => setShowEffectsMenu(false)} className="text-slate-500 hover:text-white cursor-pointer"><X className="w-3.5 h-3.5" /></button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {[
              { label: 'Fade In/Out (300ms)', tag: '\\fad(300,300)', icon: '⏳', hint: 'Linear fade IN & OUT (300ms)' },
              { label: 'Fast Fade (150ms)', tag: '\\fad(150,150)', icon: '⚡', hint: 'Quick fade IN & OUT (150ms)' },
              { label: 'Fade In Only', tag: '\\fad(300,0)', icon: '🌅', hint: 'Fade IN only (300ms)' },
              { label: 'Fade Out Only', tag: '\\fad(0,300)', icon: '🌆', hint: 'Fade OUT only (300ms)' },
              { label: 'Shift Motion Move', tag: '\\move(100,100,640,360,0,1000)', icon: '🚀', hint: 'Interpolate position trajectory' },
              { label: 'Size Zoom Scale', tag: '\\t(0,300,\\fscx120\\fscy120)', icon: '🔍', hint: 'Animate text size zoom' },
            ].map(eff => (
              <button
                type="button"
                key={eff.tag}
                onClick={() => applyTag(eff.tag)}
                className="flex flex-col text-left p-1.5 rounded-lg border border-white/5 bg-white/[0.01] hover:bg-white/5 group hover:border-cyan-500/30 transition-all select-none cursor-pointer"
              >
                <div className="flex items-center gap-1">
                  <span className="text-xs">{eff.icon}</span>
                  <span className="text-[10px] font-bold text-zinc-300 group-hover:text-cyan-400 transition-colors uppercase truncate">{eff.label}</span>
                </div>
                <span className="text-[8.5px] font-mono text-zinc-500 font-medium truncate mt-0.5">{eff.tag}</span>
              </button>
            ))}
          </div>
        </div>
      )}

    </div>
  );
}
