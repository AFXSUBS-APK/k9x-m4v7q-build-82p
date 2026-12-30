import React, { useState, useRef } from 'react';
import { Capacitor } from '@capacitor/core';
import { appToast } from '../lib/appNotify';
import { 
  Type, 
  Upload, 
  Search, 
  Trash2, 
  Bold, 
  Italic, 
  Sparkles, 
  CheckCircle2, 
  Plus, 
  FileText, 
  ChevronRight, 
  Languages 
} from 'lucide-react';
import { motion } from 'motion/react';
import { cn } from '../lib/utils';

interface FontManagerProps {
  customFonts: string[];
  globalFontOverride: string | null;
  setGlobalFontOverride: (font: string | null) => void;
  onUploadFontFile: (file: File) => Promise<void>;
  onDeleteFont: (font: string) => Promise<void>;
}

const DEFAULT_SYSTEM_FONTS = [
  'Afxhells',
  'Afxhellsmax',
  'HelveticaRounded LT Std BdCn',
  'vtks mint',
  'Gakuran-Demo',
  'Inter',
  'Poppins',
  'Varela Round',
  'JetBrains Mono'
];

export function FontManager({
  customFonts,
  globalFontOverride,
  setGlobalFontOverride,
  onUploadFontFile,
  onDeleteFont
}: FontManagerProps) {
  const [fontPreviewText, setFontPreviewText] = useState('The quick brown fox jumps over the lazy dog');
  const [fontPreviewBold, setFontPreviewBold] = useState(false);
  const [fontPreviewItalic, setFontPreviewItalic] = useState(false);
  const [fontPreviewSize, setFontPreviewSize] = useState(24);
  const [fontSearchQuery, setFontSearchQuery] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [fontTags, setFontTags] = useState<Record<string, string[]>>({
    'Arial': ['system', 'sans-serif'],
    'Impact': ['display', 'bold', 'lyrics'],
    'Comic Sans MS': ['funny', 'informal']
  });
  const [newTagInput, setNewTagInput] = useState('');
  const [activeTagFont, setActiveTagFont] = useState<string | null>(null);
  const [selectedFontState, setSelectedFontState] = useState<string | null>(null);
  const [mobileTab, setMobileTab] = useState<'fonts' | 'showcase'>('fonts');
  const [showHardsubTip, setShowHardsubTip] = useState(false);
  const selectedFont = selectedFontState || globalFontOverride || customFonts[0] || 'Inter';

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      const file = files[0];
      if (file.name.match(/\.(ttf|otf|woff2|woff)$/i)) {
        await onUploadFontFile(file);
      } else {
        appToast('Unsupported font format. Please drop a valid TTF, OTF, WOFF or WOFF2 file.', 'error');
      }
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      await onUploadFontFile(file);
      e.target.value = ''; // Reset input
    }
  };

  const handleAddTag = (font: string) => {
    if (!newTagInput.trim()) return;
    const cleanTag = newTagInput.trim().toLowerCase();
    setFontTags(prev => {
      const current = prev[font] || [];
      if (current.includes(cleanTag)) return prev;
      return {
        ...prev,
        [font]: [...current, cleanTag]
      };
    });
    setNewTagInput('');
    setActiveTagFont(null);
  };

  const handleRemoveTag = (font: string, tagToRemove: string) => {
    setFontTags(prev => {
      const current = prev[font] || [];
      return {
        ...prev,
        [font]: current.filter(t => t !== tagToRemove)
      };
    });
  };

  // Filter fonts
  const filteredFonts = customFonts.filter(font => {
    const query = fontSearchQuery.toLowerCase();
    const matchesName = font.toLowerCase().includes(query);
    const tags = fontTags[font] || [];
    const matchesTag = tags.some(t => t.toLowerCase().includes(query));
    return matchesName || matchesTag;
  });

  return (
    <div className="relative z-10 flex flex-col gap-3.5 sm:gap-5 w-full mx-auto pb-8">
      {/* Hidden File Input (Accessible from header + upload zone) */}
      <input 
        type="file" 
        ref={fileInputRef} 
        accept={Capacitor.isNativePlatform() ? "*/*" : ".ttf,.otf,.woff,.woff2"} 
        onChange={handleFileChange} 
        className="hidden" 
      />

      {/* Compact App Header */}
      <div className="bg-[#0b0f17] border border-white/[0.08] rounded-2xl p-3.5 sm:p-5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-[#241020] border border-pink-500/35 flex items-center justify-center shrink-0">
            <Languages className="w-5 h-5 text-pink-300" strokeWidth={2.1} />
          </div>
          <div className="flex flex-col min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="text-base sm:text-xl font-bold tracking-tight text-white truncate">
                Font Manager
              </h2>
              <span className="text-[10px] font-mono font-bold text-cyan-300 bg-cyan-500/12 border border-cyan-500/25 px-2 py-0.5 rounded-full shrink-0">
                {customFonts.length}
              </span>
            </div>
            <span className="text-[11px] sm:text-xs text-[#8b95a7] truncate">
              {globalFontOverride ? `Active: ${globalFontOverride}` : 'Tap any font to preview or override'}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowHardsubTip(prev => !prev)}
            className={cn(
              "w-9 h-9 rounded-xl border flex items-center justify-center text-xs font-bold transition-colors cursor-pointer",
              showHardsubTip
                ? "bg-amber-500/20 border-amber-400/50 text-amber-300"
                : "bg-white/[0.04] border-white/[0.08] text-zinc-400 hover:text-amber-300"
            )}
            title="Hardsub Font Compatibility Note"
          >
            i
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="h-9 px-3 sm:px-4 rounded-xl bg-gradient-to-r from-violet-500 to-fuchsia-600 hover:from-violet-400 hover:to-fuchsia-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-lg shadow-violet-500/20 active:scale-95 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Font</span>
          </button>
        </div>
      </div>

      {/* Collapsible Hardsub Compatibility Tip */}
      {showHardsubTip && (
        <div className="bg-amber-500/10 border border-amber-500/25 rounded-2xl p-3.5 text-left select-none">
          <h4 className="text-xs font-semibold text-amber-300 mb-1">
            Hardsub Font Compatibility Note
          </h4>
          <p className="text-[11.5px] text-[#c7d0dd] leading-relaxed">
            Browser me uploaded fonts web player preview ke liye use hote hain. Final hardsub export ke liye same <strong className="text-white">.ttf / .otf</strong> file apne system par install karein aur <strong className="text-white">Internal Family Name</strong> match rakhein.
          </p>
        </div>
      )}

      {/* Mobile Segmented Tab Bar */}
      <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#0b0f17] border border-white/[0.08] rounded-xl md:hidden">
        <button
          type="button"
          onClick={() => setMobileTab('fonts')}
          className={cn(
            "py-2 rounded-lg text-xs font-bold transition-all cursor-pointer",
            mobileTab === 'fonts'
              ? "bg-cyan-500/15 text-cyan-300 border border-cyan-500/35"
              : "text-zinc-400 hover:text-white border border-transparent"
          )}
        >
          My Fonts ({filteredFonts.length})
        </button>
        <button
          type="button"
          onClick={() => setMobileTab('showcase')}
          className={cn(
            "py-2 rounded-lg text-xs font-bold transition-all cursor-pointer",
            mobileTab === 'showcase'
              ? "bg-violet-500/15 text-violet-300 border border-violet-500/35"
              : "text-zinc-400 hover:text-white border border-transparent"
          )}
        >
          Live Showcase
        </button>
      </div>

      {/* Grid Layout: Playgrounds & Font List */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
        {/* Playgrounds Configuration Column */}
        <div className={cn("md:col-span-5 flex-col gap-4", mobileTab === 'showcase' ? "flex" : "hidden md:flex")}>
          
          {/* Active Font Showcase Card */}
          <div className="afx-studio-card afx-studio-card-violet p-4 sm:p-6 flex flex-col gap-3.5 sm:gap-4 select-none">
            <div className="flex items-center justify-between select-none">
              <span className="text-[11px] font-semibold text-violet-300 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" /> Live Showcase
              </span>
              <span className="text-[11px] text-[#7e8a9f] font-medium">Selected</span>
            </div>

            <div className="flex flex-col">
              <h3 className="text-base sm:text-lg font-bold text-white tracking-tight break-words font-sans">{selectedFont}</h3>
              <p className="text-[11px] text-[#6f7a8e] mt-0.5">Glyph shape profile</p>
            </div>

            {/* Giant Aa Display */}
            <div className="bg-[#070a10] rounded-2xl p-4 sm:p-5 border border-white/[0.06] flex flex-col gap-2 items-center justify-center text-center overflow-hidden min-h-[100px] sm:min-h-[112px]">
              <span 
                style={{ 
                  fontFamily: `'${selectedFont}', sans-serif`, 
                  fontWeight: fontPreviewBold ? 'bold' : 'normal',
                  fontStyle: fontPreviewItalic ? 'italic' : 'normal'
                }}
                className="text-white text-4xl sm:text-6xl break-all select-all leading-none tracking-tighter"
              >
                AaZz
              </span>
              <span className="text-[10px] text-[#647084] font-mono">
                Interactive Rendering
              </span>
            </div>

            {/* Live Character Sets Grid */}
            <div className="grid grid-cols-1 gap-2.5 bg-[#070a10] rounded-2xl p-3.5 border border-white/[0.06]">
              <div className="flex flex-col gap-0.5">
                <span className="text-[10px] font-medium text-violet-300/80">Uppercase</span>
                <p 
                  style={{ fontFamily: `'${selectedFont}', sans-serif` }}
                  className="text-white text-xs tracking-wide break-words leading-relaxed select-all mt-0.5"
                >
                  A B C D E F G H I J K L M N O P Q R S T U V W X Y Z
                </p>
              </div>
              <div className="border-t border-white/[0.05]" />
              <div className="flex flex-col gap-0.5">
                <span className="text-[10px] font-medium text-violet-300/80">Lowercase</span>
                <p 
                  style={{ fontFamily: `'${selectedFont}', sans-serif` }}
                  className="text-white text-xs tracking-wide break-words leading-relaxed select-all mt-0.5"
                >
                  a b c d e f g h i j k l m n o p q r s t u v w x y z
                </p>
              </div>
              <div className="border-t border-white/[0.05]" />
              <div className="flex flex-col gap-0.5">
                <span className="text-[10px] font-medium text-violet-300/80">Numbers &amp; Symbols</span>
                <p 
                  style={{ fontFamily: `'${selectedFont}', sans-serif` }}
                  className="text-white text-xs tracking-wide break-words leading-relaxed select-all mt-0.5"
                >
                  0 1 2 3 4 5 6 7 8 9 ? ! @ # $ % &amp; * ( )
                </p>
              </div>
            </div>

            {/* Custom Phrase visualizer */}
            <div className="flex flex-col gap-1.5">
              <span className="text-[11px] font-medium text-[#7e8a9f]">Active Phrase Preview</span>
              <div className="bg-[#070a10] rounded-2xl p-4 border border-white/[0.06] max-h-[140px] min-h-[70px] flex items-center justify-start overflow-y-auto overflow-x-hidden">
                <span 
                  style={{ 
                    fontFamily: `'${selectedFont}', sans-serif`, 
                    fontSize: `${fontPreviewSize}px`, 
                    fontWeight: fontPreviewBold ? 'bold' : 'normal',
                    fontStyle: fontPreviewItalic ? 'italic' : 'normal'
                  }}
                  className="text-cyan-300 break-words leading-snug w-full"
                >
                  {fontPreviewText || 'The quick brown fox jumps over the lazy dog'}
                </span>
              </div>
            </div>
          </div>

          {/* Real-time Settings Playground */}
          <div className="afx-studio-panel p-4 sm:p-6 flex flex-col gap-4">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2 select-none">
              <Sparkles className="w-4 h-4 text-violet-300" />
              <span>Preview Controls</span>
            </h3>

            {/* Editable Sentences */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-[#8b95a7]">Sample Phrase</label>
              <input 
                type="text" 
                value={fontPreviewText}
                onChange={(e) => setFontPreviewText(e.target.value)}
                placeholder="Set custom subtitle phrase..."
                className="w-full afx-studio-input px-3.5 py-2.5 text-xs sm:text-sm"
              />
            </div>

            {/* Type Controllers */}
            <div className="flex items-center justify-between gap-4 mt-1">
              <div className="flex items-center gap-1 bg-[#070a10] border border-white/[0.07] rounded-xl p-1 shrink-0">
                <button 
                  onClick={() => setFontPreviewBold(!fontPreviewBold)}
                  className={cn(
                    "w-9 h-9 rounded-lg flex items-center justify-center transition-all cursor-pointer",
                    fontPreviewBold ? 'bg-[#0a202b] text-cyan-300 border border-cyan-500/40 font-bold' : 'text-[#8b95a7] hover:text-white hover:bg-white/[0.04]'
                  )}
                  title="Force Bold"
                >
                  <Bold className="w-4 h-4" />
                </button>
                <button 
                  onClick={() => setFontPreviewItalic(!fontPreviewItalic)}
                  className={cn(
                    "w-9 h-9 rounded-lg flex items-center justify-center transition-all cursor-pointer",
                    fontPreviewItalic ? 'bg-cyan-500 text-white font-bold shadow-md shadow-cyan-500/20' : 'text-gray-400 hover:text-white hover:bg-white/[0.04]'
                  )}
                  title="Force Italic"
                >
                  <Italic className="w-4 h-4" />
                </button>
              </div>

              {/* Slider font size */}
              <div className="flex-1 flex flex-col gap-1.5">
                <div className="flex justify-between items-center text-[10px] uppercase font-bold text-gray-400 px-1">
                  <span>Size</span>
                  <span className="text-cyan-400 font-mono font-black">{fontPreviewSize}px</span>
                </div>
                <div className="flex items-center gap-2">
                  <input 
                    type="range"
                    min="14"
                    max="64"
                    value={fontPreviewSize}
                    onChange={(e) => setFontPreviewSize(Number(e.target.value))}
                    className="flex-1 accent-cyan-500 bg-white/5 h-1.5 rounded-lg appearance-none cursor-pointer"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Drag-and-Drop Uploader Widget */}
          <div 
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={cn(
              "border border-dashed rounded-[18px] sm:rounded-[22px] p-5 sm:p-6 flex flex-col items-center justify-center text-center cursor-pointer select-none transition-all duration-200 min-h-[144px] sm:min-h-[164px] relative group overflow-hidden",
              isDragging 
                ? "border-violet-400 bg-[#17112e]/60 shadow-[0_0_30px_rgba(139,92,246,0.2)]" 
                : "border-white/[0.12] bg-[#0b0e14] hover:border-violet-400/50 hover:bg-[#0e121b]"
            )}
          >
            <div className="w-12 h-12 rounded-[14px] bg-[#17112e] border border-[#4c328a]/70 flex items-center justify-center mb-3 transition-transform duration-200 group-hover:scale-105">
              <Upload className="w-5 h-5 text-[#a78bfa]" />
            </div>
            
            <h4 className="text-white font-semibold text-sm tracking-tight mb-1 select-none">
              Drag &amp; Drop Font Files
            </h4>
            <p className="text-xs text-[#8b95a7] max-w-xs leading-relaxed select-none px-4">
              Supports .TTF, .OTF, .WOFF, .WOFF2 — click to browse.
            </p>
          </div>
        </div>

        {/* Available Font List Column */}
        <div className={cn("md:col-span-7 flex-col gap-3.5", mobileTab === 'fonts' ? "flex" : "hidden md:flex")}>
          {/* List Search Header */}
          <div className="bg-[#0b0f17] border border-white/[0.08] rounded-2xl p-2.5 sm:p-3.5">
            <div className="relative w-full">
              <Search className="w-4 h-4 text-[#647084] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input 
                type="text"
                placeholder="Search fonts or tags..."
                value={fontSearchQuery}
                onChange={(e) => setFontSearchQuery(e.target.value)}
                className="w-full h-10 bg-[#070a10] border border-white/[0.07] focus:border-cyan-500/40 rounded-xl pl-10 pr-4 text-xs sm:text-sm text-white outline-none"
              />
            </div>
          </div>

          {/* Cards list */}
          <div className="flex flex-col gap-3 md:max-h-[620px] md:overflow-y-auto custom-scrollbar pb-4 px-0.5">
            {filteredFonts.map((font) => {
              const isActiveOverride = font === globalFontOverride;
              const tags = fontTags[font] || [];
              const isSelected = font === selectedFont;
              return (
                <div 
                  key={font} 
                  onClick={() => setSelectedFontState(font)}
                  className={cn(
                    "afx-studio-card shrink-0 p-4 sm:p-5 flex flex-col gap-3.5 cursor-pointer w-full group/font",
                    isActiveOverride 
                      ? "afx-studio-card-cyan border-cyan-400/50 bg-[#0d1522]" 
                      : isSelected 
                        ? "afx-studio-card-violet border-violet-400/50 bg-[#101220]"
                        : "hover:border-white/[0.15]"
                  )}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 w-full">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-[12px] bg-[#070a10] border border-white/[0.08] flex items-center justify-center text-[#c7d0dd] font-bold font-mono text-xs shrink-0">
                        Aa
                      </div>
                      <div className="flex flex-col min-w-0">
                        <div className="flex items-center gap-2 min-w-0">
                          <h4 className="font-semibold text-white text-sm sm:text-[15px] tracking-tight truncate">
                            {font}
                          </h4>
                          {isActiveOverride && (
                            <span className="text-[11px] font-semibold text-cyan-300 shrink-0">· Active</span>
                          )}
                        </div>
                        <span className="text-[11px] text-[#6f7a8e]">TrueType Outlines</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 md:self-center">
                      {/* Active Select Action */}
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          setGlobalFontOverride(isActiveOverride ? null : font);
                        }}
                        className={cn(
                          "px-3 py-1.5 rounded-xl text-[11px] font-semibold transition-all duration-200 cursor-pointer border select-none whitespace-nowrap shrink-0",
                          isActiveOverride
                            ? "bg-cyan-500/12 text-cyan-300 border-cyan-500/35 hover:bg-cyan-500/20"
                            : "bg-white/[0.04] hover:bg-white/[0.08] text-slate-300 border-white/[0.08] hover:border-white/[0.16]"
                        )}
                      >
                        {isActiveOverride ? "Disable" : "Override"}
                      </button>

                      {/* Delete Font Action */}
                      {!DEFAULT_SYSTEM_FONTS.includes(font) && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteFont(font);
                          }}
                          className="p-1.5 sm:p-2 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 rounded-xl active:scale-95 transition-all duration-200 cursor-pointer flex items-center justify-center shrink-0"
                          title="Delete Font from Workspace"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* High Quality Real Typography Render Box */}
                  <div className="bg-[#070a10] rounded-xl p-5 border border-white/[0.07] min-h-[90px] flex items-center justify-start overflow-hidden">
                    <span
                      style={{
                        fontFamily: `'${font}', sans-serif`,
                        fontSize: `${fontPreviewSize}px`,
                        fontWeight: fontPreviewBold ? 'bold' : 'normal',
                        fontStyle: fontPreviewItalic ? 'italic' : 'normal'
                      }}
                      className="text-white break-all leading-normal"
                    >
                      {fontPreviewText}
                    </span>
                  </div>

                  {/* Dedicated Tags System */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    {tags.map((tag) => (
                      <span
                        key={tag}
                        className="group/tag inline-flex items-center gap-1 text-[10px] font-medium text-violet-300 bg-violet-500/10 border border-violet-500/20 px-2 py-0.5 rounded-lg"
                      >
                        <span>{tag}</span>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleRemoveTag(font, tag);
                          }}
                          className="text-violet-300 opacity-50 group-hover/tag:opacity-100 hover:text-white ml-0.5 inline-flex items-center outline-none shrink-0 cursor-pointer"
                        >
                          ×
                        </button>
                      </span>
                    ))}

                    {/* Tag Editor Popup Trigger */}
                    {activeTagFont === font ? (
                      <div className="flex items-center gap-1 bg-[#070a10] rounded-lg px-1.5 py-1 border border-white/[0.12]" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="text"
                          placeholder="tag name..."
                          value={newTagInput}
                          onChange={(e) => setNewTagInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleAddTag(font);
                            if (e.key === 'Escape') setActiveTagFont(null);
                          }}
                          className="bg-transparent text-[10px] text-white border-none outline-none font-medium w-20 px-1"
                          autoFocus
                        />
                        <button
                          onClick={() => handleAddTag(font)}
                          className="text-[10px] font-semibold text-cyan-400 px-1.5 hover:text-cyan-300 cursor-pointer"
                        >
                          Add
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveTagFont(font);
                          setNewTagInput('');
                        }}
                        className="px-2 py-0.5 rounded-lg border border-white/[0.08] bg-white/[0.03] hover:bg-white/[0.08] text-[10px] font-medium text-slate-400 hover:text-slate-200 transition-colors outline-none cursor-pointer"
                      >
                        + Tag
                      </button>
                    )}
                  </div>
                </div>
              );
            })}

            {filteredFonts.length === 0 && (
              <div className="flex flex-col items-center justify-center py-16 text-slate-400 text-center bg-[#070a10]/60 border border-white/[0.06] rounded-2xl">
                <div className="w-12 h-12 bg-[#0e1b33] border border-blue-500/20 rounded-2xl flex items-center justify-center mb-3 text-blue-400">
                  <Type className="w-5 h-5" />
                </div>
                <h5 className="text-white font-semibold text-sm tracking-tight mb-1">No matching fonts found</h5>
                <p className="text-xs text-slate-500">Try checking spelling or uploading a new subtitle font file.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
