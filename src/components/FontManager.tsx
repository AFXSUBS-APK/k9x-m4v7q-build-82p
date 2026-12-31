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

      {/* Clean Flat App Header */}
      <div className="flex items-center justify-between gap-2 px-0.5 pt-1">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center shrink-0">
            <Languages className="w-4 h-4 text-cyan-300" strokeWidth={2.1} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="text-base font-extrabold tracking-tight text-white truncate">
                Fonts
              </h2>
              <span className="text-[10px] font-mono font-bold text-cyan-300 bg-cyan-500/12 border border-cyan-500/25 px-2 py-0.5 rounded-full shrink-0">
                {customFonts.length}
              </span>
            </div>
            {globalFontOverride && (
              <p className="text-[10.5px] text-cyan-400 truncate leading-tight">
                Active: {globalFontOverride}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setShowHardsubTip(prev => !prev)}
            className={cn(
              "w-8 h-8 rounded-xl border flex items-center justify-center text-xs font-bold transition-colors cursor-pointer",
              showHardsubTip
                ? "bg-amber-500/20 border-amber-400/50 text-amber-300"
                : "bg-white/[0.05] border-white/[0.08] text-zinc-400 hover:text-amber-300"
            )}
            title="Hardsub Font Compatibility Note"
          >
            i
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="h-8 px-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold flex items-center gap-1 active:scale-95 transition-all cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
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
        <div className={cn("md:col-span-5 flex-col gap-3", mobileTab === 'showcase' ? "flex" : "hidden md:flex")}>
          
          {/* Clean Apple/Google Fonts Style Specimen Card */}
          <div className="bg-[#0b0f17] border border-white/[0.08] rounded-2xl p-4 flex flex-col gap-3.5 select-none">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-bold text-white tracking-tight truncate">{selectedFont}</h3>
              <button
                type="button"
                onClick={() => setGlobalFontOverride(globalFontOverride === selectedFont ? null : selectedFont)}
                className={cn(
                  "px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer border shrink-0",
                  globalFontOverride === selectedFont
                    ? "bg-cyan-500 text-slate-950 border-cyan-400 font-bold"
                    : "bg-white/[0.05] hover:bg-white/[0.1] text-zinc-200 border-white/[0.08]"
                )}
              >
                {globalFontOverride === selectedFont ? 'Active' : 'Use Font'}
              </button>
            </div>

            {/* Clean AaZz + Active Phrase */}
            <div className="py-3 border-y border-white/[0.06] flex flex-col items-center text-center gap-2 overflow-hidden">
              <span 
                style={{ 
                  fontFamily: `'${selectedFont}', sans-serif`, 
                  fontWeight: fontPreviewBold ? 'bold' : 'normal',
                  fontStyle: fontPreviewItalic ? 'italic' : 'normal'
                }}
                className="text-white text-5xl sm:text-6xl select-all leading-none tracking-tight"
              >
                AaZz
              </span>
              <span 
                style={{ 
                  fontFamily: `'${selectedFont}', sans-serif`, 
                  fontSize: `${Math.min(fontPreviewSize, 24)}px`, 
                  fontWeight: fontPreviewBold ? 'bold' : 'normal',
                  fontStyle: fontPreviewItalic ? 'italic' : 'normal'
                }}
                className="text-cyan-300 break-words leading-snug w-full"
              >
                {fontPreviewText || 'The quick brown fox jumps over the lazy dog'}
              </span>
            </div>

            {/* Minimalist Character Sets */}
            <div className="flex flex-col gap-2 text-xs">
              <div>
                <span className="text-[10px] font-medium text-zinc-500">Uppercase</span>
                <p 
                  style={{ fontFamily: `'${selectedFont}', sans-serif` }}
                  className="text-zinc-200 tracking-wide break-words leading-relaxed select-all"
                >
                  A B C D E F G H I J K L M N O P Q R S T U V W X Y Z
                </p>
              </div>
              <div className="border-t border-white/[0.05] pt-1.5">
                <span className="text-[10px] font-medium text-zinc-500">Lowercase</span>
                <p 
                  style={{ fontFamily: `'${selectedFont}', sans-serif` }}
                  className="text-zinc-200 tracking-wide break-words leading-relaxed select-all"
                >
                  a b c d e f g h i j k l m n o p q r s t u v w x y z
                </p>
              </div>
              <div className="border-t border-white/[0.05] pt-1.5">
                <span className="text-[10px] font-medium text-zinc-500">Numbers &amp; Symbols</span>
                <p 
                  style={{ fontFamily: `'${selectedFont}', sans-serif` }}
                  className="text-zinc-200 tracking-wide break-words leading-relaxed select-all"
                >
                  0 1 2 3 4 5 6 7 8 9 ? ! @ # $ % &amp; * ( )
                </p>
              </div>
            </div>
          </div>

          {/* Slim Preview Controls */}
          <div className="bg-[#0b0f17] border border-white/[0.08] rounded-2xl p-3.5 flex flex-col gap-3">
            <input 
              type="text" 
              value={fontPreviewText}
              onChange={(e) => setFontPreviewText(e.target.value)}
              placeholder="Type custom preview text..."
              className="w-full bg-[#070a10] border border-white/[0.08] focus:border-cyan-500/45 rounded-xl px-3 py-2 text-xs text-white placeholder:text-zinc-500 outline-none"
            />

            {/* Type Controllers */}
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-1 bg-[#070a10] border border-white/[0.07] rounded-xl p-0.5 shrink-0">
                <button 
                  onClick={() => setFontPreviewBold(!fontPreviewBold)}
                  className={cn(
                    "w-8 h-8 rounded-lg flex items-center justify-center transition-all cursor-pointer",
                    fontPreviewBold ? 'bg-cyan-500/20 text-cyan-300 font-bold' : 'text-zinc-400 hover:text-white'
                  )}
                  title="Force Bold"
                >
                  <Bold className="w-3.5 h-3.5" />
                </button>
                <button 
                  onClick={() => setFontPreviewItalic(!fontPreviewItalic)}
                  className={cn(
                    "w-8 h-8 rounded-lg flex items-center justify-center transition-all cursor-pointer",
                    fontPreviewItalic ? 'bg-cyan-500/20 text-cyan-300 font-bold' : 'text-zinc-400 hover:text-white'
                  )}
                  title="Force Italic"
                >
                  <Italic className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Slider font size */}
              <div className="flex-1 flex items-center gap-2.5">
                <input 
                  type="range"
                  min="14"
                  max="64"
                  value={fontPreviewSize}
                  onChange={(e) => setFontPreviewSize(Number(e.target.value))}
                  className="flex-1 accent-cyan-400 bg-white/5 h-1 rounded-lg appearance-none cursor-pointer"
                />
                <span className="text-[11px] text-cyan-300 font-mono font-bold w-9 text-right">{fontPreviewSize}px</span>
              </div>
            </div>
          </div>

          {/* Compact Uploader Widget */}
          <div 
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={cn(
              "border border-dashed rounded-2xl p-4 flex items-center gap-3 cursor-pointer select-none transition-all",
              isDragging 
                ? "border-cyan-400 bg-cyan-500/10" 
                : "border-white/[0.12] bg-[#0b0f17] hover:border-cyan-400/45"
            )}
          >
            <div className="w-10 h-10 rounded-xl bg-cyan-500/12 border border-cyan-500/25 flex items-center justify-center shrink-0">
              <Upload className="w-4 h-4 text-cyan-300" />
            </div>
            <div className="min-w-0">
              <h4 className="text-white font-semibold text-xs truncate">Import Font File</h4>
              <p className="text-[10.5px] text-zinc-400 truncate">.TTF, .OTF, .WOFF, .WOFF2</p>
            </div>
          </div>
        </div>

        {/* Available Font List Column */}
        <div className={cn("md:col-span-7 flex-col gap-3.5", mobileTab === 'fonts' ? "flex" : "hidden md:flex")}>
          {/* Clean Search Bar */}
          <div className="relative w-full">
            <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input 
              type="text"
              placeholder="Search fonts or tags..."
              value={fontSearchQuery}
              onChange={(e) => setFontSearchQuery(e.target.value)}
              className="w-full h-10 bg-[#0b0f17] border border-white/[0.08] focus:border-cyan-500/45 rounded-xl pl-10 pr-4 text-xs sm:text-sm text-white placeholder:text-zinc-500 outline-none"
            />
          </div>

          {/* Compact App Font Cards */}
          <div className="flex flex-col gap-2.5 md:max-h-[620px] md:overflow-y-auto custom-scrollbar pb-4">
            {filteredFonts.map((font) => {
              const isActiveOverride = font === globalFontOverride;
              const tags = fontTags[font] || [];
              const isSelected = font === selectedFont;
              return (
                <div 
                  key={font} 
                  onClick={() => setSelectedFontState(font)}
                  className={cn(
                    "rounded-2xl border shrink-0 p-3.5 flex flex-col gap-2.5 cursor-pointer w-full transition-colors",
                    isActiveOverride 
                      ? "border-cyan-400/55 bg-[#0d1624]" 
                      : isSelected 
                        ? "border-white/20 bg-[#101522]"
                        : "border-white/[0.08] bg-[#0b0f17] hover:border-white/[0.15]"
                  )}
                >
                  <div className="flex items-center justify-between gap-2 w-full">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        style={{ fontFamily: `'${font}', sans-serif` }}
                        className="w-9 h-9 rounded-xl bg-[#070a10] border border-white/[0.08] flex items-center justify-center text-white font-bold text-sm shrink-0"
                      >
                        Aa
                      </div>
                      <div className="flex flex-col min-w-0">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <h4 className="font-bold text-white text-xs sm:text-sm tracking-tight truncate">
                            {font}
                          </h4>
                          {isActiveOverride && (
                            <span className="px-1.5 py-0.5 rounded-md bg-cyan-500/15 text-[9.5px] font-bold text-cyan-300 shrink-0">
                              Active
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] text-zinc-500">TrueType / OpenType</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          setGlobalFontOverride(isActiveOverride ? null : font);
                        }}
                        className={cn(
                          "px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer border whitespace-nowrap",
                          isActiveOverride
                            ? "bg-cyan-500 text-slate-950 border-cyan-400 font-bold"
                            : "bg-white/[0.05] hover:bg-white/[0.1] text-zinc-200 border-white/[0.08]"
                        )}
                      >
                        {isActiveOverride ? "Active" : "Use"}
                      </button>

                      {!DEFAULT_SYSTEM_FONTS.includes(font) && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteFont(font);
                          }}
                          className="w-7 h-7 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 rounded-lg active:scale-95 transition-all cursor-pointer flex items-center justify-center shrink-0"
                          title="Delete Font"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Clean Typography Preview Strip */}
                  <div className="bg-[#070a10] rounded-xl px-3 py-2.5 border border-white/[0.06] flex items-center overflow-hidden">
                    <span
                      style={{
                        fontFamily: `'${font}', sans-serif`,
                        fontSize: `${Math.min(fontPreviewSize, 24)}px`,
                        fontWeight: fontPreviewBold ? 'bold' : 'normal',
                        fontStyle: fontPreviewItalic ? 'italic' : 'normal'
                      }}
                      className="text-zinc-100 break-words leading-snug"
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
