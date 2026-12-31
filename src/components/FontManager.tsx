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
  Languages,
  Info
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
  const [showHardsubTip, setShowHardsubTip] = useState(false);
  const [showLiveShowcase, setShowLiveShowcase] = useState(false);
  const [expandedFonts, setExpandedFonts] = useState<Record<string, boolean>>({});
  const [fontStyleOverrides, setFontStyleOverrides] = useState<
    Record<string, { bold?: boolean; italic?: boolean; underline?: boolean; strikeout?: boolean }>
  >({});
  const selectedFont = selectedFontState || globalFontOverride || customFonts[0] || 'Inter';

  const toggleFontPreview = (font: string) => {
    setSelectedFontState(font);
    setExpandedFonts(prev => ({ ...prev, [font]: !prev[font] }));
  };

  const toggleFontStyle = (font: string, key: 'bold' | 'italic' | 'underline' | 'strikeout') => {
    setFontStyleOverrides(prev => ({
      ...prev,
      [font]: { ...prev[font], [key]: !prev[font]?.[key] }
    }));
  };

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
          <div className="w-9 h-9 rounded-xl bg-cyan-500/12 border border-cyan-500/25 flex items-center justify-center shrink-0">
            <Languages className="w-4 h-4 text-cyan-300" strokeWidth={2.1} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="text-base font-extrabold tracking-tight text-white truncate">
                Fonts
              </h2>
              <span className="text-[10.5px] font-mono font-bold text-cyan-300 bg-cyan-500/10 border border-cyan-500/20 px-2 py-0.5 rounded-full shrink-0">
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

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowHardsubTip(prev => !prev)}
            className={cn(
              "w-9 h-9 rounded-full border flex items-center justify-center transition-colors cursor-pointer",
              showHardsubTip
                ? "bg-cyan-500/15 border-cyan-400/45 text-cyan-300"
                : "bg-[#121622] border-white/[0.1] text-zinc-300 hover:text-cyan-300 hover:border-cyan-500/35"
            )}
            title="Font Usage & Export Note"
          >
            <Info className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="h-9 px-3.5 rounded-full bg-[#141824] hover:bg-[#1a2030] border border-white/[0.12] hover:border-cyan-400/40 text-white text-xs font-semibold flex items-center gap-1.5 active:scale-95 transition-all cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-cyan-300 stroke-[2.3]" />
            <span>Add Font</span>
          </button>
        </div>
      </div>

      {/* Collapsible Hardsub Compatibility Tip */}
      {showHardsubTip && (
        <div className="relative overflow-hidden bg-[#10141d] border border-white/[0.08] rounded-2xl p-4 pl-5 text-left select-none flex items-start gap-3.5">
          <div className="absolute left-0 top-2.5 bottom-2.5 w-[3.5px] rounded-r-full bg-cyan-400" />
          <div className="w-9 h-9 rounded-full bg-[#171d29] border border-white/[0.08] flex items-center justify-center shrink-0 mt-0.5">
            <Info className="w-[18px] h-[18px] text-cyan-300" />
          </div>
          <div className="min-w-0 flex-1">
            <h4 className="text-sm font-bold text-cyan-300 mb-2">
              Font Usage & Export Guide
            </h4>
            <ul className="space-y-2 text-[12.5px] text-zinc-200 leading-relaxed">
              <li>
                <strong className="text-white">1. Live Subtitle Preview:</strong> Any{' '}
                <span className="inline-block bg-cyan-500/12 text-cyan-200 border border-cyan-500/20 px-1.5 py-0.5 rounded-md font-semibold text-[11px]">
                  .TTF / .OTF / .WOFF
                </span>{' '}
                font you add loads immediately in the editor and video player. Tap any font name below to test{' '}
                <strong className="text-cyan-300">B</strong>, <strong className="text-cyan-300">I</strong>,{' '}
                <strong className="text-cyan-300">U</strong>, and <strong className="text-cyan-300">S</strong> styles live.
              </li>
              <li>
                <strong className="text-white">2. Internal Family Name:</strong> Subtitle renderers read a font&apos;s{' '}
                <span className="inline-block bg-cyan-500/12 text-cyan-200 border border-cyan-500/20 px-1.5 py-0.5 rounded-md font-semibold text-[11px]">
                  Internal Family Name
                </span>
                , not its filename. Make sure your <code className="text-cyan-300 font-mono text-[11.5px]">.ASS</code> style or{' '}
                <code className="text-cyan-300 font-mono text-[11.5px]">\fn</code> tag matches that exact name.
              </li>
              <li>
                <strong className="text-white">3. Hardsub Export:</strong> Keep the same{' '}
                <span className="inline-block bg-cyan-500/12 text-cyan-200 border border-cyan-500/20 px-1.5 py-0.5 rounded-md font-semibold text-[11px]">
                  .TTF / .OTF
                </span>{' '}
                file available when burning subtitles into video, otherwise the exporter falls back to{' '}
                <strong className="text-white">Liberation Sans</strong>.
              </li>
              <li>
                <strong className="text-white">4. Built-in & Saved Fonts:</strong> Studio fonts are always ready, and custom imported fonts stay saved locally in your app across projects.
              </li>
            </ul>
          </div>
        </div>
      )}

      {/* Unified Layout: Live Showcase (toggleable) + My Fonts */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
        {/* Live Showcase & Controls Column (visible when Preview button is clicked) */}
        {showLiveShowcase && (
        <div className="md:col-span-5 flex flex-col gap-3">
          
          {/* Clean Apple/Google Fonts Style Specimen Card */}
          <div className="bg-[#0b0f17] border border-white/[0.08] rounded-2xl p-4 flex flex-col gap-3.5 select-none">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-bold text-white tracking-tight truncate">{selectedFont}</h3>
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
        )}

        {/* Available Font List Column */}
        <div className={cn("flex flex-col gap-3", showLiveShowcase ? "md:col-span-7" : "md:col-span-12")}>
          {/* Clean Search Bar */}
          <div className="relative w-full">
            <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input 
              type="text"
              placeholder="Search fonts..."
              value={fontSearchQuery}
              onChange={(e) => setFontSearchQuery(e.target.value)}
              className="w-full h-10 bg-[#0b0f17] border border-white/[0.08] focus:border-cyan-500/45 rounded-xl pl-10 pr-4 text-xs sm:text-sm text-white placeholder:text-zinc-500 outline-none"
            />
          </div>

          {/* Compact App Font Cards */}
          <div className="flex flex-col gap-2 md:max-h-[620px] md:overflow-y-auto custom-scrollbar pb-4">
            {filteredFonts.map((font) => {
              const isActiveOverride = font === globalFontOverride;
              const isExpanded = !!expandedFonts[font];
              const isBold = !!fontStyleOverrides[font]?.bold;
              const isItalic = !!fontStyleOverrides[font]?.italic;
              const isUnderline = !!fontStyleOverrides[font]?.underline;
              const isStrikeout = !!fontStyleOverrides[font]?.strikeout;
              const textDecoration =
                [isUnderline ? 'underline' : '', isStrikeout ? 'line-through' : '']
                  .filter(Boolean)
                  .join(' ') || 'none';
              return (
                <div 
                  key={font} 
                  onClick={() => toggleFontPreview(font)}
                  className={cn(
                    "rounded-2xl border shrink-0 px-3.5 py-3 flex flex-col gap-3 cursor-pointer w-full transition-colors",
                    isActiveOverride 
                      ? "border-cyan-400/55 bg-[#0d1624]" 
                      : isExpanded
                        ? "border-white/15 bg-[#0d121d]"
                        : "border-white/[0.06] bg-[#090d15] hover:border-white/[0.14]"
                  )}
                >
                  <div className="flex items-center justify-between gap-2 w-full">
                    <div className="flex items-center gap-2 min-w-0">
                      <h4 className="font-semibold text-white text-sm tracking-tight truncate">
                        {font}
                      </h4>
                      {isActiveOverride && (
                        <span className="px-1.5 py-0.5 rounded-md bg-cyan-500/15 text-[9.5px] font-bold text-cyan-300 shrink-0">
                          Active
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {isExpanded && (
                        <>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleFontStyle(font, 'bold');
                            }}
                            className={cn(
                              "w-8 h-8 rounded-xl border text-xs font-extrabold flex items-center justify-center transition-all cursor-pointer active:scale-95",
                              isBold
                                ? "bg-cyan-500/20 text-cyan-300 border-cyan-400/45"
                                : "bg-[#161b26] text-white border-white/[0.08] hover:border-white/20"
                            )}
                            title="Bold"
                          >
                            B
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleFontStyle(font, 'italic');
                            }}
                            className={cn(
                              "w-8 h-8 rounded-xl border text-xs italic font-serif flex items-center justify-center transition-all cursor-pointer active:scale-95",
                              isItalic
                                ? "bg-cyan-500/20 text-cyan-300 border-cyan-400/45"
                                : "bg-[#161b26] text-white border-white/[0.08] hover:border-white/20"
                            )}
                            title="Italic"
                          >
                            I
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleFontStyle(font, 'underline');
                            }}
                            className={cn(
                              "w-8 h-8 rounded-xl border text-xs font-bold underline flex items-center justify-center transition-all cursor-pointer active:scale-95",
                              isUnderline
                                ? "bg-cyan-500/20 text-cyan-300 border-cyan-400/45"
                                : "bg-[#161b26] text-white border-white/[0.08] hover:border-white/20"
                            )}
                            title="Underline"
                          >
                            U
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleFontStyle(font, 'strikeout');
                            }}
                            className={cn(
                              "w-8 h-8 rounded-xl border text-xs font-bold line-through flex items-center justify-center transition-all cursor-pointer active:scale-95",
                              isStrikeout
                                ? "bg-cyan-500/20 text-cyan-300 border-cyan-400/45"
                                : "bg-[#161b26] text-white border-white/[0.08] hover:border-white/20"
                            )}
                            title="Strikeout"
                          >
                            S
                          </button>
                        </>
                      )}

                      {!DEFAULT_SYSTEM_FONTS.includes(font) && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteFont(font);
                          }}
                          className="w-8 h-8 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 rounded-xl active:scale-95 transition-all cursor-pointer flex items-center justify-center shrink-0"
                          title="Delete Font"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="pt-0.5 pb-1 overflow-hidden">
                      <span
                        style={{
                          fontFamily: `'${font}', sans-serif`,
                          fontSize: `${Math.min(Math.max(fontPreviewSize, 20), 26)}px`,
                          fontWeight: isBold ? 'bold' : 'normal',
                          fontStyle: isItalic ? 'italic' : 'normal',
                          textDecoration
                        }}
                        className="text-white break-words leading-snug block"
                      >
                        {fontPreviewText}
                      </span>
                    </div>
                  )}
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
