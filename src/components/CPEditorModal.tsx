import React, { useState, useEffect } from 'react';
import { ASSStyle, Subtitle } from '../lib/subtitleUtils';
import { SavedCPConfig } from '../lib/globalPresets';
import { X, Save, Plus, Trash2, LayoutGrid, Type, AlignLeft, RefreshCw, Layers, Copy } from 'lucide-react';
import { motion } from 'motion/react';
import { TimeInput } from '../App';
import { appToast } from '../lib/appNotify';

interface CPEditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  cpConfig: SavedCPConfig | null;
  customFonts: string[];
  onSave: (updated: SavedCPConfig) => void;
}

export function CPEditorModal({ isOpen, onClose, cpConfig, customFonts, onSave }: CPEditorModalProps) {
  const [activeTab, setActiveTab] = useState<'styles' | 'lines' | 'general'>('styles');
  const [name, setName] = useState('');
  const [playResX, setPlayResX] = useState(1280);
  const [playResY, setPlayResY] = useState(720);
  const [styles, setStyles] = useState<ASSStyle[]>([]);
  const [lines, setLines] = useState<Subtitle[]>([]);

  useEffect(() => {
    if (isOpen && cpConfig) {
      setName(cpConfig.name || '');
      setPlayResX(cpConfig.x || 1280);
      setPlayResY(cpConfig.y || 720);
      setStyles(cpConfig.styles ? JSON.parse(JSON.stringify(cpConfig.styles)) : []);
      setLines(cpConfig.lines ? JSON.parse(JSON.stringify(cpConfig.lines)) : []);
      setActiveTab('styles');
    }
  }, [isOpen, cpConfig]);

  if (!isOpen || !cpConfig) return null;

  const handleSave = () => {
    const updated: SavedCPConfig = {
      ...cpConfig,
      name: name.trim() || cpConfig.name,
      x: playResX,
      y: playResY,
      styles,
      lines
    };
    onSave(updated);
    onClose();
  };

  // Styles utility
  const handleAddStyle = () => {
    const newStyleName = "Style_" + Math.random().toString(36).substring(2, 6).toUpperCase();
    const newStyle: ASSStyle = {
      name: newStyleName,
      fontName: customFonts[0] || 'Arial',
      fontSize: 52,
      primaryColor: '#FFFFFF',
      primaryAlpha: 1,
      secondaryColor: '#C3F5F9',
      secondaryAlpha: 1,
      outlineColor: '#000000',
      outlineAlpha: 1,
      backColor: '#000000',
      backAlpha: 0.33,
      bold: false,
      italic: false,
      underline: false,
      strikeout: false,
      scaleX: 1,
      scaleY: 1,
      spacing: 0,
      angle: 0,
      borderStyle: 1,
      outline: 1.7,
      shadow: 2,
      alignment: 2,
      marginL: 20,
      marginR: 20,
      marginV: 50,
      encoding: 1
    };
    setStyles([...styles, newStyle]);
  };

  const handleUpdateStyle = (index: number, changes: Partial<ASSStyle>) => {
    const nextStyles = [...styles];
    nextStyles[index] = { ...nextStyles[index], ...changes };
    setStyles(nextStyles);
  };

  const handleDeleteStyle = (index: number) => {
    setStyles(styles.filter((_, i) => i !== index));
  };

  // Lines utility
  const handleAddLine = () => {
    const newLine: Subtitle = {
      id: Math.random().toString(36).substring(2, 9),
      index: lines.length + 1,
      start: 0,
      end: 10,
      text: `{\\an2\\pos(${playResX / 2},${playResY / 2})}New Dialogue Line Text`,
      style: styles[0]?.name || 'Default',
      layer: 0,
      marginL: 0,
      marginR: 0,
      marginV: 0,
      effect: ''
    };
    setLines([...lines, newLine]);
  };

  const handleUpdateLine = (index: number, changes: Partial<Subtitle>) => {
    const nextLines = [...lines];
    nextLines[index] = { ...nextLines[index], ...changes };
    setLines(nextLines);
  };

  const handleDeleteLine = (index: number) => {
    setLines(lines.filter((_, i) => i !== index));
  };

  return (
    <div className="fixed inset-0 z-[220] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div 
        className="bg-[#0b0e14] border border-white/10 w-full max-w-[950px] rounded-2xl shadow-2xl flex flex-col max-h-[90dvh] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 sm:p-5 border-b border-white/5 bg-white/5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/10 flex items-center justify-center border border-cyan-500/20">
              <LayoutGrid className="w-5 h-5 text-cyan-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-white leading-tight">Edit C-P Configuration</h2>
                <span className="text-[10px] bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 px-2 py-0.5 rounded font-mono">
                  {playResX}x{playResY}
                </span>
              </div>
              <p className="text-[10px] sm:text-xs text-gray-400">View and edit specific styles and subtitles of {cpConfig.name}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-xl transition-colors">
            <X className="w-5 h-5 text-gray-400" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex border-b border-white/5 bg-black/20 p-2 gap-1 shrink-0">
          <button
            onClick={() => setActiveTab('styles')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'styles'
                ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 shadow-md'
                : 'text-gray-400 hover:text-white hover:bg-white/5 border border-transparent'
            }`}
          >
            <Type className="w-4 h-4" />
            Styles Configuration ({styles.length})
          </button>
          <button
            onClick={() => setActiveTab('lines')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'lines'
                ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 shadow-md'
                : 'text-gray-400 hover:text-white hover:bg-white/5 border border-transparent'
            }`}
          >
            <AlignLeft className="w-4 h-4" />
            Dialogue Lines ({lines.length})
          </button>
          <button
            onClick={() => setActiveTab('general')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'general'
                ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 shadow-md'
                : 'text-gray-400 hover:text-white hover:bg-white/5 border border-transparent'
            }`}
          >
            <RefreshCw className="w-4 h-4" />
            Resolution &amp; Info
          </button>
        </div>

        {/* Content Area */}
        <div className="flex-1 p-5 overflow-y-auto custom-scrollbar min-h-0 bg-[#0c0f18]/90">
          
          {/* TAB: GENERAL */}
          {activeTab === 'general' && (
            <div className="space-y-4 max-w-md mx-auto py-4">
              <div className="bg-white/5 border border-white/10 rounded-xl p-5 space-y-4">
                <h3 className="text-sm font-bold text-gray-200">Configuration Info</h3>
                
                <div>
                  <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">C-P Preset Name</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-sm text-white outline-none focus:border-cyan-500/50"
                    placeholder="1280p Standard"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">PlayResX</label>
                    <input
                      type="number"
                      value={playResX}
                      onChange={(e) => setPlayResX(Number(e.target.value) || 1280)}
                      className="w-full bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-sm text-white outline-none focus:border-cyan-500/50"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">PlayResY</label>
                    <input
                      type="number"
                      value={playResY}
                      onChange={(e) => setPlayResY(Number(e.target.value) || 720)}
                      className="w-full bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-sm text-white outline-none focus:border-cyan-500/50"
                    />
                  </div>
                </div>
                <p className="text-[10px] text-gray-500 leading-normal">
                  * Changing resolution values here scales the target workspace during copy-pasting of this configuration.
                </p>
              </div>

              <div className="bg-white/5 border border-white/10 rounded-xl p-5 space-y-4">
                <h3 className="text-sm font-bold text-gray-200">Export for All Users (AI Code)</h3>
                <p className="text-[10px] text-gray-400">
                  Agar aapne is preset ko change kiya hai ya new add kiya hai aur aap chahte hain ki yeh app ke sabhi users ko hamesha default system preset ki tarah dikhe, toh neeche click karke code copy karein aur AI chat mein paste kar dein.
                </p>
                <button
                  onClick={() => {
                    const snippet = {
                      id: cpConfig.id.startsWith('sys-') ? cpConfig.id : `sys-${playResX}-${playResY}-${Math.random().toString(36).substring(2,6)}`,
                      name: name.trim() || cpConfig.name,
                      x: playResX,
                      y: playResY,
                      isSystem: true,
                      styles,
                      lines
                    };
                    navigator.clipboard.writeText(JSON.stringify(snippet, null, 2));
                    appToast(`"${name || cpConfig.name}" preset ka backup system code successfully clipboard par copy ho gaya hai! Is copied-code ko chat box mein paste kar dijiye taaki hum global system presets mein use save kar sakein.`, 'success');
                  }}
                  className="w-full py-2 bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-white font-bold rounded-lg text-xs transition-colors flex items-center justify-center gap-1.5 shadow-md shadow-cyan-500/10 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" /> Copy System Code for AI
                </button>
              </div>
            </div>
          )}

          {/* TAB: STYLES */}
          {activeTab === 'styles' && (
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">Edit Layout &amp; Font Styles</span>
                <button
                  onClick={handleAddStyle}
                  className="px-3 py-1.5 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-400 border border-cyan-500/20 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" /> Add New Style
                </button>
              </div>

              {styles.length === 0 ? (
                <div className="text-center p-12 border border-dashed border-white/10 rounded-xl bg-white/[0.02]">
                  <p className="text-sm text-gray-500">No custom styles found inside this preset.</p>
                  <button onClick={handleAddStyle} className="mt-3 px-4 py-2 bg-cyan-500/10 text-cyan-400 text-xs font-bold rounded-lg border border-cyan-500/20 hover:bg-cyan-500/25">Add Style</button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {styles.map((style, idx) => (
                    <div key={idx} className="bg-black/30 border border-white/5 rounded-xl p-4 flex flex-col gap-3 relative transition-colors hover:border-white/15">
                      <div className="flex justify-between items-center bg-white/[0.02] -mx-4 -mt-4 p-3 rounded-t-xl border-b border-white/5">
                        <input
                          type="text"
                          value={style.name}
                          onChange={(e) => handleUpdateStyle(idx, { name: e.target.value })}
                          className="font-bold text-sm text-cyan-400 bg-transparent outline-none border-b border-transparent focus:border-cyan-500/50 px-1 w-44"
                          placeholder="StyleName"
                        />
                        <button
                          onClick={() => handleDeleteStyle(idx)}
                          className="p-1 hover:bg-red-500/15 rounded text-gray-500 hover:text-red-400 transition-colors"
                          title="Delete Style"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                        <div className="col-span-2">
                          <label className="block text-[8px] font-bold text-gray-500 uppercase tracking-wider mb-0.5">Font Family</label>
                          <select
                            value={style.fontName}
                            onChange={(e) => handleUpdateStyle(idx, { fontName: e.target.value })}
                            className="w-full bg-black/40 border border-white/10 rounded px-2 py-1 text-xs text-white outline-none"
                          >
                            <optgroup label="System Fonts">
                              {['Arial', 'Times New Roman', 'Inter', 'Poppins', 'Montserrat'].map(f => (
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

                        <div>
                          <label className="block text-[8px] font-bold text-gray-500 uppercase tracking-wider mb-0.5">Size</label>
                          <input
                            type="number"
                            value={style.fontSize}
                            onChange={(e) => handleUpdateStyle(idx, { fontSize: Number(e.target.value) || 12 })}
                            className="w-full bg-black/40 border border-white/10 rounded px-2 py-1 text-xs text-white outline-none"
                          />
                        </div>

                        <div>
                          <label className="block text-[8px] font-bold text-gray-500 uppercase tracking-wider mb-0.5">Primary Color</label>
                          <div className="flex border border-white/10 rounded overflow-hidden">
                            <input
                              type="color"
                              value={style.primaryColor}
                              onChange={(e) => handleUpdateStyle(idx, { primaryColor: e.target.value })}
                              className="w-6 h-6 bg-transparent border-0 outline-none cursor-pointer"
                            />
                            <input
                              type="text"
                              value={style.primaryColor}
                              onChange={(e) => handleUpdateStyle(idx, { primaryColor: e.target.value })}
                              className="w-full bg-transparent border-0 px-1 text-[10px] outline-none font-mono"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-[8px] font-bold text-gray-500 uppercase tracking-wider mb-0.5">Outline Color</label>
                          <div className="flex border border-white/10 rounded overflow-hidden">
                            <input
                              type="color"
                              value={style.outlineColor}
                              onChange={(e) => handleUpdateStyle(idx, { outlineColor: e.target.value })}
                              className="w-6 h-6 bg-transparent border-0 outline-none cursor-pointer"
                            />
                            <input
                              type="text"
                              value={style.outlineColor}
                              onChange={(e) => handleUpdateStyle(idx, { outlineColor: e.target.value })}
                              className="w-full bg-transparent border-0 px-1 text-[10px] outline-none font-mono"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-[8px] font-bold text-gray-500 uppercase tracking-wider mb-0.5">Outline</label>
                          <input
                            type="number"
                            step="0.1"
                            value={style.outline}
                            onChange={(e) => handleUpdateStyle(idx, { outline: Number(e.target.value) || 0 })}
                            className="w-full bg-black/40 border border-white/10 rounded px-2 py-1 text-xs text-white outline-none"
                          />
                        </div>

                        <div>
                          <label className="block text-[8px] font-bold text-gray-500 uppercase tracking-wider mb-0.5">Shadow</label>
                          <input
                            type="number"
                            step="0.1"
                            value={style.shadow}
                            onChange={(e) => handleUpdateStyle(idx, { shadow: Number(e.target.value) || 0 })}
                            className="w-full bg-black/40 border border-white/10 rounded px-2 py-1 text-xs text-white outline-none"
                          />
                        </div>

                        <div>
                          <label className="block text-[8px] font-bold text-gray-500 uppercase tracking-wider mb-0.5">MarginV (Vert)</label>
                          <input
                            type="number"
                            value={style.marginV}
                            onChange={(e) => handleUpdateStyle(idx, { marginV: Number(e.target.value) || 0 })}
                            className="w-full bg-black/40 border border-white/10 rounded px-2 py-1 text-xs text-white outline-none"
                          />
                        </div>

                        <div>
                          <label className="block text-[8px] font-bold text-gray-500 uppercase tracking-wider mb-0.5">Alignment</label>
                          <select
                            value={style.alignment}
                            onChange={(e) => handleUpdateStyle(idx, { alignment: Number(e.target.value) || 2 })}
                            className="w-full bg-black/40 border border-white/10 rounded px-1.5 py-1 text-xs text-white outline-none"
                          >
                            <option value={1}>1 (Bottom-Left)</option>
                            <option value={2}>2 (Bottom-Center)</option>
                            <option value={3}>3 (Bottom-Right)</option>
                            <option value={5}>5 (Top-Left)</option>
                            <option value={6}>6 (Top-Center)</option>
                            <option value={7}>7 (Top-Right)</option>
                            <option value={9}>9 (Mid-Left)</option>
                            <option value={10}>10 (Mid-Center)</option>
                            <option value={11}>11 (Mid-Right)</option>
                          </select>
                        </div>
                      </div>

                      {/* Font styles toggles */}
                      <div className="flex gap-1.5 mt-1 border-t border-white/5 pt-2 justify-end">
                        <button
                          onClick={() => handleUpdateStyle(idx, { bold: !style.bold })}
                          className={`w-7 h-7 rounded text-[10px] font-black flex items-center justify-center border transition-all ${style.bold ? 'bg-cyan-500/20 border-cyan-500/40 text-cyan-400' : 'bg-black/20 border-white/10 text-gray-500 hover:text-white'}`}
                        >
                          B
                        </button>
                        <button
                          onClick={() => handleUpdateStyle(idx, { italic: !style.italic })}
                          className={`w-7 h-7 rounded text-[10px] italic font-serif flex items-center justify-center border transition-all ${style.italic ? 'bg-cyan-500/20 border-cyan-500/40 text-cyan-400' : 'bg-black/20 border-white/10 text-gray-500 hover:text-white'}`}
                        >
                          I
                        </button>
                        <button
                          onClick={() => handleUpdateStyle(idx, { underline: !style.underline })}
                          className={`w-7 h-7 rounded text-[10px] underline flex items-center justify-center border transition-all ${style.underline ? 'bg-cyan-500/20 border-cyan-500/40 text-cyan-400' : 'bg-black/20 border-white/10 text-gray-500 hover:text-white'}`}
                        >
                          U
                        </button>
                        <button
                          onClick={() => handleUpdateStyle(idx, { strikeout: !style.strikeout })}
                          className={`w-7 h-7 rounded text-[10px] line-through flex items-center justify-center border transition-all ${style.strikeout ? 'bg-cyan-500/20 border-cyan-500/40 text-cyan-400' : 'bg-black/20 border-white/10 text-gray-500 hover:text-white'}`}
                        >
                          S
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB: LINES */}
          {activeTab === 'lines' && (
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">Subtitle Lines and Dialogues</span>
                <button
                  onClick={handleAddLine}
                  className="px-3 py-1.5 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-400 border border-cyan-500/20 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" /> Add New Auto-Line
                </button>
              </div>

              {lines.length === 0 ? (
                <div className="text-center p-12 border border-dashed border-white/10 rounded-xl bg-white/[0.02]">
                  <p className="text-sm text-gray-500">No Dialogue lines found in this resolution preset.</p>
                  <button onClick={handleAddLine} className="mt-3 px-4 py-2 bg-cyan-500/10 text-cyan-400 text-xs font-bold rounded-lg border border-cyan-500/20 hover:bg-cyan-500/25">Add Line</button>
                </div>
              ) : (
                <div className="space-y-3">
                  {lines.map((line, idx) => (
                    <div key={line.id || idx} className="bg-black/30 border border-white/5 rounded-xl p-3 sm:p-4 flex flex-col gap-3 transition-colors hover:border-white/10">
                      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="font-bold text-cyan-400">Line #{idx + 1}</span>
                          <span className="h-4 w-px bg-white/10 hidden sm:block"></span>
                          <div className="flex items-center gap-1">
                            <span className="text-[10px] text-gray-500 font-semibold uppercase">Style:</span>
                            <select
                              value={line.style}
                              onChange={(e) => handleUpdateLine(idx, { style: e.target.value })}
                              className="bg-black/40 border border-white/15 rounded px-1.5 py-0.5 text-[11px] font-semibold text-gray-200 focus:border-cyan-500/50 outline-none"
                            >
                              {styles.map(st => (
                                <option key={st.name} value={st.name}>{st.name}</option>
                              ))}
                              {!styles.some(st => st.name === line.style) && (
                                <option value={line.style}>{line.style}</option>
                              )}
                              <option value="Default">Default</option>
                            </select>
                          </div>
                          
                          <span className="h-4 w-px bg-white/10 hidden sm:block"></span>
                          
                          <div className="flex items-center gap-1 font-mono text-[10px] text-gray-400">
                            <span>Times (s):</span>
                            <input
                              type="number"
                              step="0.1"
                              value={line.start}
                              onChange={(e) => handleUpdateLine(idx, { start: Number(e.target.value) || 0 })}
                              className="w-12 bg-black/40 border border-white/10 rounded px-1 py-0.5 text-center text-cyan-400"
                              title="Start Time (Secs)"
                            />
                            <span>-</span>
                            <input
                              type="number"
                              step="0.1"
                              value={line.end}
                              onChange={(e) => handleUpdateLine(idx, { end: Number(e.target.value) || 0 })}
                              className="w-12 bg-black/40 border border-white/10 rounded px-1 py-0.5 text-center text-cyan-400"
                              title="End Time (Secs)"
                            />
                          </div>
                        </div>

                        <div className="flex gap-1 justify-end shrink-0">
                          <button
                            onClick={() => handleDeleteLine(idx)}
                            className="p-1.5 hover:bg-red-500/20 rounded text-gray-500 hover:text-red-400 transition-colors"
                            title="Delete Line"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div>
                        <textarea
                          spellCheck={false}
                          value={line.text}
                          onChange={(e) => handleUpdateLine(idx, { text: e.target.value })}
                          className="w-full min-h-[50px] bg-black/40 border border-white/10 rounded-lg p-2.5 text-xs font-mono text-cyan-300 outline-none focus:border-cyan-500/40 resize-y leading-relaxed"
                          placeholder="Subtitle text, ASS tags (e.g. {\pos(100,200)}Dialogue)"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

        </div>

        {/* Footer actions */}
        <div className="p-4 border-t border-white/5 bg-black/40 flex items-center justify-between gap-3 shrink-0">
          <p className="text-[10px] sm:text-xs text-gray-500">* Auto-Lines are automatically copied/created when starting a new project in this size.</p>
          <div className="flex gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 bg-white/5 hover:bg-white/10 text-gray-300 text-xs font-bold rounded-lg transition-colors border border-white/10"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              className="px-5 py-2 bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-400 hover:to-blue-400 text-white text-xs font-bold rounded-lg transition-all shadow-md shadow-cyan-500/15"
            >
              Save Configuration
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
