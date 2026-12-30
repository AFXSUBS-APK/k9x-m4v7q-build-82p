import React, { useState, useEffect } from 'react';
import { ASSStyle } from '../lib/subtitleUtils';
import { appToast } from '../lib/appNotify';
import { X, Save, Trash2, Check, LayoutTemplate, RefreshCw, Copy, Lock, Unlock } from 'lucide-react';

interface SCPPreset {
  id: string;
  name: string;
  playResX: number;
  playResY: number;
  fontName: string;
  fontSize: number;
  primaryColor: string;
  outlineColor: string;
  outline: number;
  shadow: number;
  marginV: number;
  backAlpha: number;
  bold: boolean;
  italic: boolean;
  underline: boolean;
  strikeout: boolean;
  isSystem?: boolean;
}

interface SCPModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentStyle: ASSStyle | null;
  globalPlayResX: number;
  globalPlayResY: number;
  customFonts: string[];
  onApplyPreset: (updates: Partial<ASSStyle>, playResX: number, playResY: number, applyToAll: boolean) => void;
  isOwnerAccount?: boolean;
}

const DEFAULT_PRESETS: SCPPreset[] = [
  {
    id: 'sys-preset-1',
    name: '1 - 640/360',
    playResX: 640, playResY: 360,
    fontName: 'HelveticaRounded LT Std BdCn', fontSize: 26,
    primaryColor: '#ffffff', outlineColor: '#000000',
    outline: 1.1, shadow: 1.3, marginV: 25, backAlpha: (255 - 170) / 255,
    bold: false, italic: false, underline: false, strikeout: false,
    isSystem: true
  },
  {
    id: 'sys-preset-2',
    name: '2 - 1280/720',
    playResX: 1280, playResY: 720,
    fontName: 'HelveticaRounded LT Std BdCn', fontSize: 52,
    primaryColor: '#ffffff', outlineColor: '#000000',
    outline: 1.7, shadow: 2, marginV: 50, backAlpha: (255 - 170) / 255,
    bold: false, italic: false, underline: false, strikeout: false,
    isSystem: true
  },
  {
    id: 'sys-preset-3',
    name: '3 - 1920/1080',
    playResX: 1920, playResY: 1080,
    fontName: 'HelveticaRounded LT Std BdCn', fontSize: 77,
    primaryColor: '#ffffff', outlineColor: '#000000',
    outline: 3, shadow: 3.5, marginV: 75, backAlpha: (255 - 170) / 255,
    bold: false, italic: false, underline: false, strikeout: false,
    isSystem: true
  }
];

export function SCPModal({ isOpen, onClose, currentStyle, globalPlayResX, globalPlayResY, customFonts, onApplyPreset, isOwnerAccount = false }: SCPModalProps) {
  const [presets, setPresets] = useState<SCPPreset[]>([]);
  const [newPresetName, setNewPresetName] = useState('');
  
  // Manual entry states
  const [mPlayResX, setMPlayResX] = useState(globalPlayResX);
  const [mPlayResY, setMPlayResY] = useState(globalPlayResY);
  const [mFontName, setMFontName] = useState(currentStyle?.fontName || 'Arial');
  const [mFontSize, setMFontSize] = useState(currentStyle?.fontSize || 36);
  const [mPrimaryColor, setMPrimaryColor] = useState(currentStyle?.primaryColor || '#ffffff');
  const [mOutlineColor, setMOutlineColor] = useState(currentStyle?.outlineColor || '#000000');
  const [mOutline, setMOutline] = useState(currentStyle?.outline || 2);
  const [mShadow, setMShadow] = useState(currentStyle?.shadow || 2);
  const [mMarginV, setMMarginV] = useState(currentStyle?.marginV || 0);
  const [mBackAlpha, setMBackAlpha] = useState(currentStyle?.backAlpha ?? 1);
  const [mBold, setMBold] = useState(currentStyle?.bold || false);
  const [mItalic, setMItalic] = useState(currentStyle?.italic || false);
  const [mUnderline, setMUnderline] = useState(currentStyle?.underline || false);
  const [mStrikeout, setMStrikeout] = useState(currentStyle?.strikeout || false);

  const [isOwner, setIsOwner] = useState(false);

  useEffect(() => {
    if (isOpen) {
      const isOwnerByDomain = window.location.hostname.includes('ais-dev') || window.location.hostname.includes('localhost');
      const isOwnerByStorage = localStorage.getItem('afx_is_owner') === 'true';
      setIsOwner(isOwnerAccount || isOwnerByDomain || isOwnerByStorage);
    }
  }, [isOpen, isOwnerAccount]);

  useEffect(() => {
    if (isOpen) {
      setMPlayResX(globalPlayResX);
      setMPlayResY(globalPlayResY);
      setMFontName(currentStyle?.fontName ?? 'Arial');
      setMFontSize(currentStyle?.fontSize ?? 36);
      setMPrimaryColor(currentStyle?.primaryColor ?? '#ffffff');
      setMOutlineColor(currentStyle?.outlineColor ?? '#000000');
      setMOutline(currentStyle?.outline ?? 2);
      setMShadow(currentStyle?.shadow ?? 2);
      setMMarginV(currentStyle?.marginV ?? 0);
      setMBackAlpha(currentStyle?.backAlpha ?? 1);
      setMBold(currentStyle?.bold ?? false);
      setMItalic(currentStyle?.italic ?? false);
      setMUnderline(currentStyle?.underline ?? false);
      setMStrikeout(currentStyle?.strikeout ?? false);
    }
  }, [isOpen, globalPlayResX, globalPlayResY, currentStyle]);

  useEffect(() => {
    const saved = localStorage.getItem('scp_presets');
    if (saved) {
      try {
        const parsed: SCPPreset[] = JSON.parse(saved);
        if (parsed && Array.isArray(parsed)) {
          // Reset system presets to the updated DEFAULT_PRESETS to apply bugfixes
          const userPresets = parsed.filter(p => !p.isSystem && !p.id.startsWith('sys-preset-'));
          setPresets([...DEFAULT_PRESETS, ...userPresets]);
        } else {
          setPresets(DEFAULT_PRESETS);
        }
      } catch (e) {
        setPresets(DEFAULT_PRESETS);
        console.error("Failed to parse SCP presets");
      }
    } else {
      setPresets(DEFAULT_PRESETS);
    }
  }, []);

  const savePresets = (newPresets: SCPPreset[]) => {
    setPresets(newPresets);
    localStorage.setItem('scp_presets', JSON.stringify(newPresets));
  };

  if (!isOpen) return null;

  const handleCreatePreset = () => {
    if (!newPresetName.trim()) return;

    const newPreset: SCPPreset = {
      id: crypto.randomUUID(),
      name: newPresetName.trim(),
      playResX: mPlayResX,
      playResY: mPlayResY,
      fontName: mFontName,
      fontSize: mFontSize,
      primaryColor: mPrimaryColor,
      outlineColor: mOutlineColor,
      outline: mOutline,
      shadow: mShadow,
      marginV: mMarginV,
      backAlpha: mBackAlpha,
      bold: mBold,
      italic: mItalic,
      underline: mUnderline,
      strikeout: mStrikeout,
    };

    savePresets([...presets, newPreset]);
    setNewPresetName('');
  };

  const handleDeletePreset = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    savePresets(presets.filter(p => p.id !== id));
  };

  const handleUpdatePreset = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updatedPresets = presets.map(p => {
      if (p.id === id) {
        return {
          ...p,
          playResX: mPlayResX,
          playResY: mPlayResY,
          fontName: mFontName,
          fontSize: mFontSize,
          primaryColor: mPrimaryColor,
          outlineColor: mOutlineColor,
          outline: mOutline,
          shadow: mShadow,
          marginV: mMarginV,
          backAlpha: mBackAlpha,
          bold: mBold,
          italic: mItalic,
          underline: mUnderline,
          strikeout: mStrikeout,
        };
      }
      return p;
    });
    savePresets(updatedPresets);
  };

  const applyPreset = (preset: SCPPreset, applyToAll: boolean) => {
    onApplyPreset({
      fontName: preset.fontName,
      fontSize: preset.fontSize,
      primaryColor: preset.primaryColor,
      outlineColor: preset.outlineColor,
      outline: preset.outline,
      shadow: preset.shadow,
      marginV: preset.marginV,
      backAlpha: preset.backAlpha ?? 1,
      bold: preset.bold ?? false,
      italic: preset.italic ?? false,
      underline: preset.underline ?? false,
      strikeout: preset.strikeout ?? false,
    }, preset.playResX, preset.playResY, applyToAll);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[200] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div 
        className="bg-[#0b0e14] border border-white/10 w-full max-w-[800px] rounded-2xl shadow-2xl flex flex-col max-h-[85dvh] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between p-4 sm:p-5 border-b border-white/5 bg-white/5">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-orange-500/20 flex items-center justify-center">
              <LayoutTemplate className="w-4 h-4 text-orange-400" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white leading-tight">SCP (Style Configuration Presets)</h2>
              <p className="text-[10px] sm:text-xs text-gray-400">Save and apply size & resolution presets</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-xl transition-colors">
            <X className="w-5 h-5 text-gray-400" />
          </button>
        </div>

        <div className="p-4 sm:p-5 flex flex-col gap-5 overflow-y-auto custom-scrollbar">
          {/* Create New Preset Section */}
          <div className="bg-white/5 border border-white/10 rounded-xl p-4">
            <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">Create New Preset</h3>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
               <div className="col-span-2">
                  <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Font Name</label>
                  <select 
                    value={mFontName} 
                    onChange={e => setMFontName(e.target.value)} 
                    className="w-full bg-black/40 border border-white/10 rounded px-2 py-1.5 text-xs outline-none focus:border-orange-500/50 appearance-none custom-scrollbar"
                  >
                    <optgroup label="System Fonts">
                      {['Arial', 'Times New Roman', 'Courier New', 'Roboto', 'Open Sans', 'Lato', 'Montserrat', 'Poppins', 'Inter'].map(f => (
                        <option key={f} value={f}>{f}</option>
                      ))}
                    </optgroup>
                    {customFonts.length > 0 && (
                      <optgroup label="Custom Fonts">
                        {customFonts.map(f => (
                          <option key={f} value={f}>{f}</option>
                        ))}
                      </optgroup>
                    )}
                  </select>
               </div>
               <div className="col-span-2">
                 <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Text Style</label>
                 <div className="flex gap-2">
                   <button onClick={() => setMBold(!mBold)} className={`flex-1 h-[30px] rounded flex items-center justify-center font-bold font-serif ${mBold ? 'bg-orange-500/20 text-orange-400 border border-orange-500/50' : 'bg-black/40 text-gray-400 border border-white/10'}`}>B</button>
                   <button onClick={() => setMItalic(!mItalic)} className={`flex-1 h-[30px] rounded flex items-center justify-center italic font-serif ${mItalic ? 'bg-orange-500/20 text-orange-400 border border-orange-500/50' : 'bg-black/40 text-gray-400 border border-white/10'}`}>I</button>
                   <button onClick={() => setMUnderline(!mUnderline)} className={`flex-1 h-[30px] rounded flex items-center justify-center underline font-serif ${mUnderline ? 'bg-orange-500/20 text-orange-400 border border-orange-500/50' : 'bg-black/40 text-gray-400 border border-white/10'}`}>U</button>
                   <button onClick={() => setMStrikeout(!mStrikeout)} className={`flex-1 h-[30px] rounded flex items-center justify-center line-through font-serif ${mStrikeout ? 'bg-orange-500/20 text-orange-400 border border-orange-500/50' : 'bg-black/40 text-gray-400 border border-white/10'}`}>S</button>
                 </div>
               </div>
               <div>
                  <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">PlayResX</label>
                  <input type="number" value={mPlayResX} onChange={e => setMPlayResX(Number(e.target.value))} className="w-full bg-black/40 border border-white/10 rounded px-2 py-1.5 text-xs outline-none focus:border-orange-500/50" />
               </div>
               <div>
                  <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">PlayResY</label>
                  <input type="number" value={mPlayResY} onChange={e => setMPlayResY(Number(e.target.value))} className="w-full bg-black/40 border border-white/10 rounded px-2 py-1.5 text-xs outline-none focus:border-orange-500/50" />
               </div>
               <div>
                  <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Font Size</label>
                  <input type="number" value={mFontSize} onChange={e => setMFontSize(Number(e.target.value))} className="w-full bg-black/40 border border-white/10 rounded px-2 py-1.5 text-xs outline-none focus:border-orange-500/50" />
               </div>
               <div>
                  <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Outline</label>
                  <input type="number" value={mOutline} onChange={e => setMOutline(Number(e.target.value))} className="w-full bg-black/40 border border-white/10 rounded px-2 py-1.5 text-xs outline-none focus:border-orange-500/50" />
               </div>
               <div>
                  <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Shadow</label>
                  <input type="number" value={mShadow} onChange={e => setMShadow(Number(e.target.value))} className="w-full bg-black/40 border border-white/10 rounded px-2 py-1.5 text-xs outline-none focus:border-orange-500/50" />
               </div>
               <div>
                  <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Shadow Alpha</label>
                  <input 
                    type="number" 
                    min="0" max="255" 
                    value={Math.round((1 - mBackAlpha) * 255)} 
                    onChange={e => setMBackAlpha(1 - (Math.max(0, Math.min(255, Number(e.target.value))) / 255))} 
                    className="w-full bg-black/40 border border-white/10 rounded px-2 py-1.5 text-xs outline-none focus:border-orange-500/50" 
                  />
               </div>
               <div>
                  <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">MarginV (Vert)</label>
                  <input type="number" value={mMarginV} onChange={e => setMMarginV(Number(e.target.value))} className="w-full bg-black/40 border border-white/10 rounded px-2 py-1.5 text-xs outline-none focus:border-orange-500/50" />
               </div>
               <div>
                  <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Primary Color</label>
                  <div className="flex h-[30px] rounded overflow-hidden border border-white/10 focus-within:border-orange-500/50">
                    <input type="color" value={mPrimaryColor} onChange={e => setMPrimaryColor(e.target.value)} className="h-full w-8 bg-black/40 cursor-pointer border-r border-white/10" />
                    <input type="text" value={mPrimaryColor} onChange={e => setMPrimaryColor(e.target.value)} className="w-full h-full bg-black/40 px-2 text-xs outline-none" />
                  </div>
               </div>
               <div>
                  <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Outline Color</label>
                  <div className="flex h-[30px] rounded overflow-hidden border border-white/10 focus-within:border-orange-500/50">
                    <input type="color" value={mOutlineColor} onChange={e => setMOutlineColor(e.target.value)} className="h-full w-8 bg-black/40 cursor-pointer border-r border-white/10" />
                    <input type="text" value={mOutlineColor} onChange={e => setMOutlineColor(e.target.value)} className="w-full h-full bg-black/40 px-2 text-xs outline-none" />
                  </div>
               </div>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                placeholder="e.g. 1080p Main Text..."
                value={newPresetName}
                onChange={(e) => setNewPresetName(e.target.value)}
                className="flex-1 bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-sm outline-none focus:border-orange-500/50"
              />
              <button 
                onClick={handleCreatePreset}
                disabled={!newPresetName.trim()}
                className="px-4 py-2 bg-orange-500/20 hover:bg-orange-500/30 text-orange-400 font-bold rounded-lg transition-colors disabled:opacity-50 flex items-center gap-2 shrink-0"
              >
                <Save className="w-4 h-4" /> Save
              </button>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest">Saved Presets</h3>
              {isOwner ? (
                <span className="flex items-center gap-1 text-[10px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded font-mono">
                  <Unlock className="w-2.5 h-2.5" /> Unlocked (Owner)
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    const pwd = prompt("System presets unlock karne ke liye Owner password enter karein:");
                    if (pwd === 'RADHA9874') {
                      localStorage.setItem('afx_is_owner', 'true');
                      setIsOwner(true);
                      appToast("Owner mode successfully unlock ho gaya!", 'success');
                    } else if (pwd !== null) {
                      appToast("Galat password! Dubara koshish karein.", 'error');
                    }
                  }}
                  className="flex items-center gap-1 text-[10px] bg-amber-500/10 text-amber-400 border border-amber-500/20 px-2 py-0.5 rounded font-mono hover:bg-amber-500/20 transition-colors cursor-pointer"
                  title="Click to unlock system presets"
                >
                  <Lock className="w-2.5 h-2.5" /> Locked (Unlock)
                </button>
              )}
            </div>
            {presets.length === 0 ? (
              <div className="p-8 text-center text-gray-500 text-sm border border-dashed border-white/10 rounded-xl">
                No presets saved yet.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3">
                {presets.map(preset => (
                  <div 
                    key={preset.id} 
                    className="group bg-black/40 border border-white/5 p-3 rounded-xl transition-all flex flex-col gap-2"
                  >
                    <div className="flex items-start justify-between">
                      <div className="overflow-hidden pr-2">
                        <div className="font-bold text-sm text-gray-200 group-hover:text-orange-400 transition-colors mb-1 truncate">{preset.name}</div>
                        <div className="text-[10px] text-gray-500 font-mono flex flex-wrap gap-x-2 gap-y-0.5 items-center mt-1">
                          <span>Font: {preset.fontName}</span>
                          <span className="flex items-center gap-1">
                            <span className="w-2 h-2 rounded-full border border-white/20" style={{ backgroundColor: preset.primaryColor || '#fff' }}></span>
                            Prim
                          </span>
                          <span className="flex items-center gap-1">
                            <span className="w-2 h-2 rounded-full border border-white/20" style={{ backgroundColor: preset.outlineColor || '#000' }}></span>
                            Out
                          </span>
                          <span>Res: {preset.playResX}x{preset.playResY}</span>
                          <span>Size: {preset.fontSize}</span>
                          <span>Out: {preset.outline}</span>
                          <span>Shad: {preset.shadow}</span>
                          <span>Vert: {preset.marginV}</span>
                          {preset.backAlpha !== undefined && <span>ShadA: {Math.round((1 - preset.backAlpha) * 255)}</span>}
                          <div className="flex gap-1 items-center ml-1 text-[11px] bg-white/5 px-1.5 rounded">
                            <span className={`font-serif font-bold ${preset.bold ? 'text-white' : 'opacity-30'}`}>B</span>
                            <span className={`font-serif italic ${preset.italic ? 'text-white' : 'opacity-30'}`}>I</span>
                            <span className={`font-serif underline ${preset.underline ? 'text-white' : 'opacity-30'}`}>U</span>
                            <span className={`font-serif line-through ${preset.strikeout ? 'text-white' : 'opacity-30'}`}>S</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex gap-1 items-start">
                        <button 
                          title="Copy Preset setup for global app (AI)"
                          onClick={(e) => {
                            e.stopPropagation();
                            navigator.clipboard.writeText(JSON.stringify(preset, null, 2));
                            appToast(`"${preset.name}" preset ka setup successfully clipboard par copy ho gaya hai! Is code ko AI chat box mein paste kar dijiye taaki hum is use hamesha ke liye default system preset bana sakein.`, 'success');
                          }}
                          className="p-1.5 text-emerald-400 hover:text-emerald-300 hover:bg-emerald-500/10 rounded-lg transition-colors shrink-0"
                        >
                          <Copy className="w-4 h-4" />
                        </button>
                        {(!preset.isSystem || isOwner) && (
                          <>
                            <button 
                              title="Overwrite this preset with current settings"
                              onClick={(e) => handleUpdatePreset(preset.id, e)}
                              className="p-1.5 text-gray-500 hover:text-orange-400 hover:bg-orange-500/10 rounded-lg transition-colors shrink-0"
                            >
                              <RefreshCw className="w-4 h-4" />
                            </button>
                            <button 
                              title="Delete preset"
                              onClick={(e) => handleDeletePreset(preset.id, e)}
                              className="p-1.5 text-gray-500 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors shrink-0"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                    <div className="flex gap-2 pt-2 border-t border-white/5">
                      <button 
                         onClick={() => applyPreset(preset, false)}
                         className="flex-1 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg text-xs font-bold text-gray-300 transition-colors"
                      >
                        Apply (Current Style)
                      </button>
                      <button 
                         onClick={() => applyPreset(preset, true)}
                         className="flex-1 py-1.5 bg-orange-500/10 hover:bg-orange-500/20 border border-orange-500/20 rounded-lg text-xs font-bold text-orange-400 transition-colors"
                      >
                        Apply to ALL Styles
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
