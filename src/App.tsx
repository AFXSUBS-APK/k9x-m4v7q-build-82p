/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect, useCallback, useMemo, memo } from 'react';

function useStableCallback<T extends (...args: any[]) => any>(callback: T) {
  const ref = useRef(callback);
  useEffect(() => {
    ref.current = callback;
  });
  return useCallback((...args: Parameters<T>) => {
    return ref.current(...args);
  }, []) as T;
}

import { 
  Upload, 
  Globe,
  Link2,
  Move,
  Download, 
  Play, 
  Pause, 
  SkipBack, 
  SkipForward, 
  Undo2, 
  Redo2, 
  Search, 
  RotateCcw, 
  RotateCw,
  Edit3, 
  Trash2, 
  X, 
  Check,
  Video,
  FileVideo,
  Type,
  Bold,
  Italic,
  ChevronUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minimize2,
  Lock,
  Settings,
  History as HistoryIcon,
  Monitor,
  Menu,
  Home,
  Folder,
  Edit2,
  ArrowUpRight,
  LogOut,
  Activity,
  Plus,
  Clock,
  Columns,
  AlertTriangle,
  Keyboard,
  Gauge,
  Languages,
  LayoutGrid,
  BookOpen,
  HelpCircle,
  Shield,
  SlidersHorizontal,
  Sparkles,
  Zap,
  CreditCard,
  User as UserIcon,
  Crown,
  Copy,
  RefreshCw,
  Users,
  ZoomIn,
  ZoomOut,
  Crop,
  Send,
  Scissors,
  GitMerge,
  Wand2,
  Paintbrush,
  ClipboardPaste,
  Film,
  Code2,
  Crosshair,
  PictureInPicture2,
  ArrowLeft,
  Unlock,
  MoreVertical,
  Volume2,
  VolumeX,
  Repeat,
  Repeat1,
  Shuffle,
  Sun,
  Music
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Capacitor, CapacitorHttp, registerPlugin } from '@capacitor/core';

const NativeFullscreen = registerPlugin<{
  enter: () => Promise<void>;
  exit: () => Promise<void>;
  enterPip: (options?: { width?: number; height?: number }) => Promise<void>;
  getDeviceControls: () => Promise<{ brightness?: number; volume?: number; maxVolume?: number }>;
  setScreenBrightness: (options: { value: number }) => Promise<void>;
  setMediaVolume: (options: { value: number }) => Promise<void>;
  saveFile: (options: { fileName: string; content: string }) => Promise<{ saved?: boolean; cancelled?: boolean; uri?: string }>;
  scanVideos: () => Promise<{ permissionDenied?: boolean; videos?: any[] }>;
  getPendingSharedVideo: () => Promise<{ hasVideo?: boolean; name?: string; path?: string; contentUri?: string; isRemoteUrl?: boolean }>;
  startUrlVideoCache: (options: { url: string; fileName: string; cacheId: string }) => Promise<{ cacheId?: string; status?: string; percent?: number; downloadedBytes?: number; totalBytes?: number; path?: string; proxyUrl?: string }>;
  saveCachedVideoToDownloads: (options: { path: string; fileName: string }) => Promise<{ saved?: boolean; cancelled?: boolean; uri?: string; path?: string }>;
  deleteCachedUrlVideo: (options: { path: string }) => Promise<void>;
  exoLoad: (options: { url: string; x: number; y: number; w: number; h: number; autoplay?: boolean; startTime?: number }) => Promise<void>;
  exoPlay: () => Promise<void>;
  exoPause: () => Promise<void>;
  exoSeek: (options: { time: number }) => Promise<void>;
  exoSetSpeed: (options: { speed: number }) => Promise<void>;
  exoSetMuted: (options: { muted: boolean }) => Promise<void>;
  exoSetBounds: (options: { x: number; y: number; w: number; h: number }) => Promise<void>;
  exoSetFit: (options: { fit: string }) => Promise<void>;
  exoStop: () => Promise<void>;
  exoGetAudioTracks: () => Promise<{ tracks?: Array<{ groupIndex: number; trackIndex: number; language: string; shortCode: string; label: string; codec: string; channels: number; selected: boolean }> }>;
  exoSelectAudioTrack: (options: { groupIndex: number; trackIndex: number }) => Promise<void>;
  getAppVersionInfo: () => Promise<{ versionCode: number; versionName: string }>;
  addListener: (eventName: 'urlVideoProgress', listenerFunc: (data: { cacheId?: string; status?: string; percent?: number; downloadedBytes?: number; totalBytes?: number; path?: string; error?: string }) => void) => Promise<{ remove: () => void }>;
}>('NativeFullscreen');
import { VideoAspectRatioModal, AspectRatioOption, VideoFitOption } from './components/VideoAspectRatioModal';
import { auth, db, googleProvider, OperationType, handleFirestoreError, withTimeout, isOwnerEmail, normalizeEmail, normalizePlan, isWriteQuotaExceeded, onQuotaStatusChange, resetWriteQuotaStatus, safeFirestoreWrite, isQuotaError, FIRESTORE_UPGRADE_URL } from './lib/firebase';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { doc, getDoc, getDocFromServer, onSnapshot, setDoc, collection, getDocs, deleteDoc } from 'firebase/firestore';
import { cn } from './lib/utils';
import { get, set as idbSet, del, keys } from 'idb-keyval';
import { 
  Subtitle, 
  parseASS, 
  stringifyASS, 
  stringifySRT, 
  stringifyVTT, 
  formatTime,
  parseTime,
  parseASSTags,
  ASSStyle,
  stringifyASSStyles,
  parseASSStyles,
  injectAfxDefaults,
  injectOverrideTag,
  parseAnySubtitleFile,
  stripASSTags,
  splitLeadingASSTags,
  findMatchingReferenceSubtitle,
  computeSmartSplit,
  CopiedSubtitleVisualStyle,
  extractVisualStyleFromSubtitle,
  applyVisualStyleToSubtitle,
  Project
} from './lib/subtitleUtils';
import * as opentype from 'opentype.js';
import { StyleEditorModal } from './components/StyleEditorModal';
import { BillingModal } from './components/BillingModal';
import { ProfileModal } from './components/ProfileModal';
import { AdminConsole } from './components/AdminConsole';
import { SCPModal } from './components/SCPModal';
import { Dashboard } from './components/Dashboard';
import { TimeShiftModal } from './components/TimeShiftModal';
import { BatchEditorModal } from './components/BatchEditorModal';
import { TReplaceModal } from './components/TReplaceModal';
import { FontManager } from './components/FontManager';
import { OnlineSubtitlesPage } from './components/OnlineSubtitlesPage';
import { DownloadsPage, UrlDownloadItem } from './components/DownloadsPage';
import { MkvExtractorPage } from './components/MkvExtractorPage';
import { ANIME_ANIMATION_PRESETS, AnimeAnimationPreset, hexToAssBgr } from './lib/animeAnimations';
import { WordDictionaryManager } from './components/WordDictionaryManager';
import { GrammarRulesModal } from './components/GrammarRulesModal';
import { AnimeToneSelectorModal } from './components/AnimeToneSelectorModal';
import { FullscreenActiveSubtitleHUD } from './components/FullscreenActiveSubtitleHUD';
import { convertTextToneWithAI, AnimeTone } from './lib/toneUtils';
import { AegisubWaveformTimingBoard } from './components/AegisubWaveformTimingBoard';
import { AegisubQuickFormattingBar } from './components/AegisubQuickFormattingBar';
import { AegisubSpreadsheetGrid } from './components/AegisubSpreadsheetGrid';
import { TimelineTrackView } from './components/TimelineTrackView';
import { DualLanguageCompareView, ReferenceMatchMode, ReferenceTrack, detectReferenceLabel } from './components/DualLanguageCompareView';
import { SplitSubtitleModal, MergeSubtitlesModal } from './components/SplitMergeModal';
import { AssFxLibraryModal, FxApplyScope } from './components/AssFxLibraryModal';
import { AssFxPreset, AssFxApplyOptions, stripAnimationFxTags } from './lib/assFxPresets';
import { TextSizeModal } from './components/TextSizeModal';
import { convertTextGenderWithAI } from './lib/genderUtils';
import { 
  UserAccount, 
  getStoredUser, 
  setStoredUser, 
  saveProjectToCloud, 
  fetchUserProjectsFromCloud, 
  deleteProjectFromCloud,
  saveCustomUserTelegramPrefs,
  fetchCustomUserProfile
} from './lib/userAccountAuth';
import { UserAuthModal } from './components/UserAuthModal';
import { TelegramSendModal, TelegramPrefs, getStoredTelegramPrefs, saveStoredTelegramPrefs, buildTelegramCaption } from './components/TelegramSendModal';
import { FFmpegStudioModal } from './components/FFmpegStudioModal';
import { AutomationStudioModal } from './components/AutomationStudioModal';
import { AssCodeEditorModal } from './components/AssCodeEditorModal';
import { MainScreenGeometryStage, MainScreenGeometryBar, DirectGeometryState, buildDirectGeometryTag } from './components/MainScreenGeometryOverlay';
import { AegisubSuiteModal, SuiteTab } from './components/AegisubSuiteModal';
import { AppNotifyHost } from './components/AppNotifyHost';
import { VideoLibraryModal, DeviceVideoItem } from './components/VideoLibraryModal';
import { appToast, appConfirm } from './lib/appNotify';
import { AegisubHotkeyMap, eventToAegisubKey, loadCustomHotkeys } from './lib/aegisubConfig';
import { getAegisubIcon } from './lib/aegisubIcons';
import { importEBU3264, importEncore, importMicroDVD, importPlainText, importSSA, importTTXT, importTranStation } from './lib/aegisubFormats';
import { JassubWasmOverlay, JassubStatus } from './components/JassubWasmOverlay';
import { HeroPulseLogo } from './components/HeroPulseLogo';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';

export function TimeInput({ value, onChange, className }: { value: number, onChange: (v: number) => void, className?: string }) {
  const [str, setStr] = useState(formatTime(value));
  const [isFocused, setIsFocused] = useState(false);

  useEffect(() => {
    if (!isFocused) {
      setStr(formatTime(value));
    }
  }, [value, isFocused]);

  const handleBlur = () => {
    setIsFocused(false);
    const parsed = parseTime(str);
    if (!isNaN(parsed) && str.includes(':')) {
      onChange(parsed);
      setStr(formatTime(parsed));
    } else {
      setStr(formatTime(value));
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.currentTarget.blur();
    }
  };

  return (
    <input 
      className={cn(
        "bg-[#070a10] border border-white/[0.08] rounded-lg px-1.5 py-0.5 w-[76px] sm:w-[86px] text-center font-mono tabular-nums text-[10px] text-cyan-300 outline-none focus:border-cyan-500/50 transition-all",
        className
      )}
      value={str}
      onChange={e => setStr(e.target.value)}
      onFocus={() => setIsFocused(true)}
      onBlur={handleBlur}
      onKeyDown={handleKeyDown}
      onClick={e => e.stopPropagation()}
    />
  );
}

function updatePosInText(text: string, x: number, y: number): string {
  const roundedX = Math.round(x);
  const roundedY = Math.round(y);
  const posTag = `\\pos(${roundedX},${roundedY})`;

  const posRegex = /\\pos\s*\([^)]*\)/g;
  if (posRegex.test(text)) {
    return text.replace(posRegex, posTag);
  }

  // If no \pos tag exists, but the text starts with {
  if (text.startsWith('{')) {
    return '{' + posTag + text.slice(1);
  }

  // Otherwise, prepend
  return `{${posTag}}${text}`;
}

const SubtitleRow = memo(({
  sub,
  idx,
  isActive,
  isPlaying,
  isEditing,
  dualPaneMode,
  onSeek,
  onPlay,
  onTogglePlay,
  onEdit,
  onSelect,
  onSplit,
  onMergeNext,
  canMergeNext,
  onOpenFx,
  onCopyStyle,
  isStyleJustCopied,
  hasCopiedStyle,
  onApplyCopiedStyle,
  onDuplicate,
  onDelete,
  onUpdateStart,
  onUpdateEnd,
  onUpdateText,
  onUpdateGender,
  isConvertingGender,
  onPushToHistory,
}: {
  sub: Subtitle;
  idx: number;
  isActive: boolean;
  isPlaying?: boolean;
  isEditing: boolean;
  dualPaneMode: boolean;
  isConvertingGender?: boolean;
  onSeek: (start: number) => void;
  onPlay: (start: number) => void;
  onTogglePlay?: () => void;
  onEdit: (idx: number) => void;
  onSelect: (idx: number) => void;
  onSplit: (idx: number) => void;
  onMergeNext: (idx: number) => void;
  canMergeNext: boolean;
  onOpenFx: (idx: number) => void;
  onCopyStyle?: (idx: number) => void;
  isStyleJustCopied?: boolean;
  hasCopiedStyle?: boolean;
  onApplyCopiedStyle?: (idx: number) => void;
  onDuplicate: (idx: number) => void;
  onDelete: (idx: number) => void;
  onUpdateStart: (idx: number, val: number) => void;
  onUpdateEnd: (idx: number, val: number) => void;
  onUpdateText: (idx: number, val: string) => void;
  onUpdateGender?: (idx: number, gender: 'male' | 'female' | 'other') => void;
  onPushToHistory: () => void;
}) => {
  const textWithoutTags = sub.text.replace(/\{.*?\}/g, '').trim();
  const duration = sub.end - sub.start;
  const isTimeMismatched = duration <= 0 || duration > 15;
  const isLongText = textWithoutTags.length > 80;

  return (
    <motion.div 
      initial={false}
      data-sub-idx={idx}
      className={cn(
        "group relative bg-[#0b0e14] rounded-[18px] p-3 sm:p-3.5 border transition-all duration-200 cursor-pointer flex flex-col gap-2 shadow-[0_6px_22px_rgba(0,0,0,0.28)]",
        isActive ? "border-cyan-400/50 bg-[#0d1522] shadow-[0_8px_28px_rgba(34,211,238,0.1)]" : "border-white/[0.07] hover:border-white/[0.14] hover:bg-[#0e121b]",
        isEditing && "ring-1 ring-indigo-400/70 border-indigo-400/60 bg-[#0f1322]"
      )}
      onClick={() => {
        onSelect(idx);
      }}
    >
      <div className="flex flex-col gap-1.5 w-full mb-0.5">
        {/* Row 1: Index + Timestamps + Style/Actor (left) | Play, Edit, Delete (right) */}
        <div className="flex items-center justify-between gap-2 w-full">
          <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap min-w-0">
            <span className="w-6 h-6 rounded-lg bg-[#070a10] border border-white/[0.06] flex items-center justify-center text-[10px] sm:text-[11px] font-mono tabular-nums font-bold text-[#8b95a7] shrink-0">
              {idx + 1}
            </span>
            <div className="flex items-center gap-1 sm:gap-1.5 font-mono text-cyan-400/90 shrink-0">
              <TimeInput 
                value={sub.start} 
                onChange={val => onUpdateStart(idx, val)} 
              />
              <TimeInput 
                value={sub.end} 
                onChange={val => onUpdateEnd(idx, val)} 
              />
            </div>
            <span className="text-[9.5px] leading-none font-medium text-[#98a2b3] bg-white/[0.04] border border-white/[0.06] px-1.5 py-0.5 rounded-md truncate max-w-[110px]">
              {sub.style}
            </span>
            {sub.actor?.trim() && (
              <span
                className="text-[9.5px] leading-none font-semibold text-cyan-300 truncate max-w-[90px]"
                title={`Character: ${sub.actor}`}
              >
                · {sub.actor}
              </span>
            )}
            {(isTimeMismatched || isLongText) && (
              <div className="flex items-center gap-1 shrink-0">
                {isTimeMismatched && <AlertTriangle className="w-3.5 h-3.5 text-red-500/80 shrink-0" title={`Invalid or unusual duration (${duration.toFixed(1)}s)`} />}
                {isLongText && <AlertTriangle className="w-3.5 h-3.5 text-green-500/80 shrink-0" title="Text is quite long, consider splitting." />}
              </div>
            )}
          </div>

          <div className="flex items-center gap-0.5 sm:gap-1 shrink-0">
            <button 
              type="button"
              onClick={(e) => { 
                e.stopPropagation(); 
                if (isActive && isPlaying && onTogglePlay) {
                  onTogglePlay();
                } else {
                  onPlay(sub.start);
                }
              }}
              className="p-1.5 hover:bg-white/10 rounded-lg transition-colors text-cyan-400 cursor-pointer"
              title={isActive && isPlaying ? "Pause" : "Play from here"}
            >
              {isActive && isPlaying ? (
                <Pause className="w-3.5 h-3.5 fill-current" />
              ) : (
                <Play className="w-3.5 h-3.5 fill-current" />
              )}
            </button>
            <button 
              type="button"
              onClick={(e) => { e.stopPropagation(); onEdit(idx); }}
              className="p-1.5 hover:bg-white/10 rounded-lg transition-colors text-gray-400 hover:text-white cursor-pointer"
              title="Edit Style/Tags"
            >
              <Edit3 className="w-3.5 h-3.5" />
            </button>
            <button 
              type="button"
              onClick={(e) => { e.stopPropagation(); onDelete(idx); }}
              className="p-1.5 hover:bg-red-500/10 rounded-lg transition-colors text-red-400/70 hover:text-red-400 cursor-pointer"
              title="Delete Line"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Row 3: Gender Controls (left) | Split, Merge, FX, Copy/Paste Style, Duplicate (right) */}
        <div className="flex items-center justify-between gap-2 w-full flex-wrap">
          {onUpdateGender ? (
            <div className="flex items-center gap-0.5 bg-[#070a10] p-1 rounded-xl border border-white/[0.07] shrink-0" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                disabled={isConvertingGender}
                onClick={() => onUpdateGender(idx, 'male')}
                className={cn(
                  "px-2 py-0.5 rounded text-[10px] font-bold tracking-wide transition-all cursor-pointer",
                  sub.gender === 'male'
                    ? "bg-cyan-500 text-white shadow-sm shadow-cyan-500/30"
                    : "text-zinc-400 hover:text-white hover:bg-white/5"
                )}
                title="Convert to Male grammar (AI)"
              >
                Male
              </button>
              <button
                type="button"
                disabled={isConvertingGender}
                onClick={() => onUpdateGender(idx, 'female')}
                className={cn(
                  "px-2 py-0.5 rounded text-[10px] font-bold tracking-wide transition-all cursor-pointer",
                  sub.gender === 'female'
                    ? "bg-purple-600 text-white shadow-sm shadow-purple-500/30"
                    : "text-zinc-400 hover:text-white hover:bg-white/5"
                )}
                title="Convert to Female grammar (AI)"
              >
                Female
              </button>
              <button
                type="button"
                disabled={isConvertingGender}
                onClick={() => onUpdateGender(idx, 'other')}
                className={cn(
                  "px-2 py-0.5 rounded text-[10px] font-bold tracking-wide transition-all cursor-pointer",
                  (!sub.gender || sub.gender === 'other')
                    ? "bg-zinc-600 text-zinc-100"
                    : "text-zinc-400 hover:text-white hover:bg-white/5"
                )}
                title="Reset to Original Text"
              >
                Other
              </button>
              {isConvertingGender && (
                <span className="text-[9px] text-cyan-400 font-bold animate-pulse px-1">AI...</span>
              )}
            </div>
          ) : (
            <div />
          )}

          <div className="flex items-center gap-0.5 sm:gap-1 shrink-0 ml-auto opacity-85 group-hover:opacity-100 transition-opacity">
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); onSplit(idx); }}
              className="p-1.5 sm:px-2 sm:py-1.5 hover:bg-cyan-500/15 rounded-lg transition-colors text-gray-400 hover:text-cyan-300 flex items-center gap-1 cursor-pointer"
              title="Split Line into 2"
              aria-label="Split Line"
            >
              <Scissors className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span className="hidden md:inline text-[10px] font-bold tracking-wide">Split</span>
            </button>
            <button
              type="button"
              disabled={!canMergeNext}
              onClick={(e) => { e.stopPropagation(); onMergeNext(idx); }}
              className="p-1.5 sm:px-2 sm:py-1.5 hover:bg-emerald-500/15 rounded-lg transition-colors text-gray-400 hover:text-emerald-300 disabled:opacity-25 disabled:cursor-not-allowed flex items-center gap-1 cursor-pointer"
              title={canMergeNext ? 'Merge with Next Line' : 'No next line to merge'}
              aria-label="Merge with Next"
            >
              <GitMerge className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span className="hidden md:inline text-[10px] font-bold tracking-wide">Merge</span>
            </button>
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); onOpenFx(idx); }}
              className="p-1.5 sm:px-2 sm:py-1.5 hover:bg-fuchsia-500/15 rounded-lg transition-colors text-gray-400 hover:text-fuchsia-300 flex items-center gap-1 cursor-pointer"
              title="ASS Animation & Karaoke FX"
              aria-label="ASS Animation & Karaoke FX"
            >
              <Wand2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span className="hidden md:inline text-[10px] font-bold tracking-wide">FX</span>
            </button>
            {onCopyStyle && (
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); onCopyStyle(idx); }}
                className={cn(
                  "p-1.5 sm:px-2 sm:py-1.5 rounded-lg transition-colors flex items-center gap-1 cursor-pointer",
                  isStyleJustCopied
                    ? "bg-emerald-500/20 text-emerald-300"
                    : "hover:bg-cyan-500/15 text-gray-400 hover:text-cyan-300"
                )}
                title="Copy visual styling (font, color, shadow) from this line"
                aria-label="Copy Style"
              >
                {isStyleJustCopied ? (
                  <Check className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                ) : (
                  <Paintbrush className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                )}
                <span className="hidden md:inline text-[10px] font-bold tracking-wide">
                  {isStyleJustCopied ? 'Copied' : 'Copy Style'}
                </span>
              </button>
            )}
            {hasCopiedStyle && onApplyCopiedStyle && (
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); onApplyCopiedStyle(idx); }}
                className="p-1.5 sm:px-2 sm:py-1.5 bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/30 rounded-lg transition-colors text-amber-300 flex items-center gap-1 cursor-pointer"
                title="Apply copied visual style to this line"
                aria-label="Apply copied style"
              >
                <ClipboardPaste className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                <span className="hidden md:inline text-[10px] font-bold tracking-wide">Paste Style</span>
              </button>
            )}
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); onDuplicate(idx); }}
              className="p-1.5 sm:px-2 sm:py-1.5 hover:bg-cyan-500/15 rounded-lg transition-colors text-gray-400 hover:text-cyan-300 flex items-center gap-1 cursor-pointer"
              title="Duplicate Line (+1s)"
              aria-label="Duplicate"
            >
              <Copy className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span className="hidden sm:inline text-[10px] font-bold tracking-wide">Duplicate</span>
            </button>
          </div>
        </div>
      </div>
      
      {dualPaneMode ? (
        <div className="flex flex-col sm:flex-row gap-2 mt-0.5">
          <div className="flex-1 bg-white/5 rounded-lg p-2 sm:p-2.5 text-xs sm:text-sm font-medium leading-relaxed opacity-70">
            {sub.text.replace(/\{.*?\}/g, '') || <span className="opacity-20 italic">Empty line</span>}
          </div>
          <textarea
            value={sub.text}
            onClick={(e) => e.stopPropagation()}
            onChange={(e) => onUpdateText(idx, e.target.value)}
            onBlur={() => onPushToHistory()}
            placeholder="Type translation here..."
            className="flex-1 min-h-[50px] afx-studio-input p-2 sm:p-2.5 text-xs sm:text-sm resize-y font-medium text-white custom-scrollbar"
          />
        </div>
      ) : (
        <p className="text-xs sm:text-sm font-medium leading-relaxed opacity-90 whitespace-pre-wrap break-words">
          {sub.text.replace(/\{.*?\}/g, '') || <span className="opacity-20 italic">Empty line</span>}
        </p>
      )}
      
      {sub.text.includes('{') && !dualPaneMode && (
        <div className="flex flex-wrap gap-1">
          {sub.text.match(/\{.*?\}/g)?.map((tag, i) => (
            <span key={i} className="text-[8px] sm:text-[9px] font-mono bg-cyan-500/5 text-cyan-400/60 px-1 py-0.5 rounded border border-white/5 break-all">{tag}</span>
          ))}
        </div>
      )}
    </motion.div>
  );
});

import { GlobalPresetsManager } from './components/GlobalPresetsManager';
import { ProjectRawEditorModal } from './components/ProjectRawEditorModal';

const sidebarContainerVariants = {
  hidden: { opacity: 0, x: '-100%' },
  visible: {
    opacity: 1,
    x: 0,
    transition: {
      type: 'spring',
      damping: 26,
      stiffness: 240,
      staggerChildren: 0.04,
      delayChildren: 0.05
    }
  },
  exit: {
    opacity: 0,
    x: '-100%',
    transition: {
      type: 'tween',
      ease: 'easeInOut',
      duration: 0.22
    }
  }
};

const sidebarItemVariants = {
  hidden: { opacity: 0, x: -16 },
  visible: { 
    opacity: 1, 
    x: 0,
    transition: { type: 'spring', stiffness: 350, damping: 25 }
  }
};

export default function App() {
  const defaultAfx = injectAfxDefaults('', [], []);

  // --- Firebase Auth States & Profile Sync ---
  const [firebaseUser, setFirebaseUser] = useState<any>(null);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const signInInFlightRef = useRef(false);
  const [userProfile, setUserProfile] = useState<{ 
    uid: string, 
    email: string, 
    plan: string, 
    planUpdatedAt?: string,
    displayName?: string,
    photoURL?: string,
    customUserId?: string,
    lastLoginAt?: string,
    loginCount?: number
  } | null>(null);
  const [isBillingOpen, setIsBillingOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isAdminConsoleOpen, setIsAdminConsoleOpen] = useState(false);
  const [firestoreQuotaExceeded, setFirestoreQuotaExceeded] = useState(() => isWriteQuotaExceeded());
  const [quotaBannerDismissed, setQuotaBannerDismissed] = useState(false);

  useEffect(() => {
    return onQuotaStatusChange((exceeded) => {
      setFirestoreQuotaExceeded(exceeded);
    });
  }, []);

  const cloudSyncDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastCloudSyncSigRef = useRef<string>('');
  const buildCloudSyncSig = useCallback(
    (
      projectId: string,
      subs: Subtitle[],
      styles: string,
      header: string,
      px: number,
      py: number
    ) =>
      `${projectId}:${subs.length}:${styles.length}:${header.length}:${px}x${py}:${subs
        .map((s) => `${s.start}-${s.end}-${s.text}`)
        .join('|')}`,
    []
  );

  // --- Username & Password Custom Account (Bina Gmail ke) ---
  const [customUser, setCustomUser] = useState<UserAccount | null>(() => getStoredUser());
  const [isUserAuthOpen, setIsUserAuthOpen] = useState(false);
  const [isCloudSyncing, setIsCloudSyncing] = useState(false);
  const [cloudSyncMessage, setCloudSyncMessage] = useState<string | null>(null);

  const syncCloudProjects = useCallback(async (username: string) => {
    setIsCloudSyncing(true);
    try {
      const { projects: cloudProjects, projectDetails } = await fetchUserProjectsFromCloud(username);
      if (cloudProjects.length > 0) {
        for (const [projId, details] of Object.entries(projectDetails)) {
          await idbSet(`afx_project_${projId}`, details);
        }
        setProjects(prev => {
          const mergedMap = new Map<string, Project>();
          cloudProjects.forEach(p => mergedMap.set(p.id, p));
          prev.forEach(p => {
            if (!mergedMap.has(p.id)) {
              mergedMap.set(p.id, p);
              get(`afx_project_${p.id}`).then(pData => {
                if (pData) saveProjectToCloud(username, p, pData);
              });
            }
          });
          const merged = Array.from(mergedMap.values());
          merged.sort((a, b) => (b.lastModified || 0) - (a.lastModified || 0));
          idbSet('afx_projects', merged);
          return merged;
        });
        setCloudSyncMessage(`Cloud se ${cloudProjects.length} projects sync ho gaye!`);
      } else {
        const localProjects = ((await get('afx_projects')) as Project[]) || [];
        if (localProjects.length > 0) {
          for (const lp of localProjects) {
            const lpData = await get(`afx_project_${lp.id}`);
            if (lpData) {
              await saveProjectToCloud(username, lp, lpData);
            }
          }
          setCloudSyncMessage(`Aapke ${localProjects.length} projects cloud par sync ho gaye!`);
        } else {
          setCloudSyncMessage('Cloud sync ready hai!');
        }
      }
    } catch (err) {
      console.error('Error syncing cloud projects:', err);
    } finally {
      setIsCloudSyncing(false);
      setTimeout(() => setCloudSyncMessage(null), 4000);
    }
  }, []);

  const hydrateCustomUserTelegramPrefs = useCallback((u: UserAccount | null | undefined) => {
    const tp = u?.telegramPrefs;
    if (!tp) return;
    const localPrefs = getStoredTelegramPrefs();
    const fmt = tp.format;
    saveStoredTelegramPrefs({
      botToken: typeof tp.botToken === 'string' && tp.botToken.trim() ? tp.botToken.trim() : localPrefs.botToken,
      channelId: typeof tp.channelId === 'string' && tp.channelId.trim() ? tp.channelId.trim() : localPrefs.channelId,
      format: fmt === 'ass' || fmt === 'srt' || fmt === 'vtt' || fmt === 'original' ? fmt : localPrefs.format,
      captionTemplate: typeof tp.captionTemplate === 'string' && tp.captionTemplate ? tp.captionTemplate : localPrefs.captionTemplate
    });
  }, []);

  useEffect(() => {
    if (!customUser?.username) return;
    const uname = customUser.username;
    syncCloudProjects(uname);
    hydrateCustomUserTelegramPrefs(customUser);

    // Fetch latest custom user profile (contact/plan/telegramPrefs) from Firestore
    fetchCustomUserProfile(uname).then((fresh) => {
      if (!fresh) return;
      setCustomUser(fresh);
      if (fresh.telegramPrefs) {
        hydrateCustomUserTelegramPrefs(fresh);
      } else {
        const localPrefs = getStoredTelegramPrefs();
        if (localPrefs.botToken || localPrefs.channelId || localPrefs.captionTemplate) {
          void saveCustomUserTelegramPrefs(uname, localPrefs);
        }
      }
    });
  }, [customUser?.username, syncCloudProjects, hydrateCustomUserTelegramPrefs]);

  const handleCustomLogout = () => {
    setStoredUser(null);
    setCustomUser(null);
    if (firebaseUser) {
      handleSignOut();
    }
  };

  const loadUserProjectsFromFirestore = useCallback(async (uid: string) => {
    setIsCloudSyncing(true);
    try {
      const projectsCol = collection(db, 'users', uid, 'projects');
      const querySnap = await withTimeout(getDocs(projectsCol), 5000);
      
      const cloudMap = new Map<string, any>();
      for (const docSnap of querySnap.docs) {
        cloudMap.set(docSnap.id, docSnap.data());
      }

      // Get local projects from IDB
      const localProjects = ((await get('afx_projects')) as Project[]) || [];
      const mergedProjectsMap = new Map<string, Project>();

      // 1. Process cloud projects
      for (const [id, data] of cloudMap.entries()) {
        const projMeta: Project = {
          id,
          name: data.name || 'Subtitle File',
          lastModified: data.lastModified || Date.now(),
          subtitleCount: data.subtitles?.length || data.subtitleCount || 0,
          readyCount: data.subtitles?.length || data.readyCount || 0
        };
        mergedProjectsMap.set(id, projMeta);

        // Cache full project data locally in IDB
        await idbSet(`afx_project_${id}`, {
          id,
          assHeader: data.assHeader || '',
          assStyles: data.assStyles || '',
          assStylesList: data.assStylesList || [],
          playResX: data.playResX || 1280,
          playResY: data.playResY || 720,
          layoutResX: data.layoutResX || 1280,
          layoutResY: data.layoutResY || 720,
          wrapStyle: data.wrapStyle || 0,
          subtitles: data.subtitles || []
        });
      }

      // 2. Upload any local projects not yet in cloud (sequentially with quota guard)
      if (!isWriteQuotaExceeded()) {
        for (const lp of localProjects) {
          if (isWriteQuotaExceeded()) break;
          if (!mergedProjectsMap.has(lp.id)) {
            mergedProjectsMap.set(lp.id, lp);
            const pData = await get(`afx_project_${lp.id}`);
            if (pData && !isWriteQuotaExceeded()) {
              const ok = await safeFirestoreWrite(
                () =>
                  setDoc(doc(db, 'users', uid, 'projects', lp.id), {
                    ...lp,
                    ...pData
                  }),
                OperationType.WRITE,
                `users/${uid}/projects/${lp.id}`,
                4500
              );
              if (!ok && isWriteQuotaExceeded()) break;
            }
          }
        }
      }

      const allMerged = Array.from(mergedProjectsMap.values());
      allMerged.sort((a, b) => b.lastModified - a.lastModified);
      setProjects(allMerged);
      await idbSet('afx_projects', allMerged);
      setCloudSyncMessage(`Cloud Storage Connected! ${allMerged.length} projects synced across devices.`);
    } catch (err) {
      console.warn("Firestore cloud project sync notice:", err);
    } finally {
      setIsCloudSyncing(false);
      setTimeout(() => setCloudSyncMessage(null), 4000);
    }
  }, []);

  useEffect(() => {
    const bootTimer = setTimeout(() => {
      setLoadingAuth(false);
    }, 600);

    let unsubUserDoc: (() => void) | null = null;
    let unsubEmailPlan: (() => void) | null = null;
    let cleanupVisibility: (() => void) | null = null;

    const cleanupDocListeners = () => {
      if (unsubUserDoc) {
        unsubUserDoc();
        unsubUserDoc = null;
      }
      if (unsubEmailPlan) {
        unsubEmailPlan();
        unsubEmailPlan = null;
      }
      if (cleanupVisibility) {
        cleanupVisibility();
        cleanupVisibility = null;
      }
    };

    const unsubscribeAuth = onAuthStateChanged(auth, async (user) => {
      clearTimeout(bootTimer);
      cleanupDocListeners();
      setFirebaseUser(user);
      setLoadingAuth(false);

      if (!user) {
        setUserProfile(null);
        setIsAdminConsoleOpen(false);
        return;
      }

      const userDocRef = doc(db, 'users', user.uid);
      const emailLower = normalizeEmail(user.email);
      const isOwnerUser = isOwnerEmail(user.email);
      if (!isOwnerUser) {
        setIsAdminConsoleOpen(false);
        if (typeof localStorage !== 'undefined') {
          localStorage.removeItem('afx_is_owner');
        }
      } else {
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem('afx_is_owner', 'true');
        }
        // Immediately grant ULTRA owner profile so UI/limits never flash FREE while Firestore loads or is offline
        setUserProfile((prev) => ({
          uid: user.uid,
          email: user.email || prev?.email || '',
          displayName: prev?.displayName || user.displayName || user.email?.split('@')[0] || 'AFX Owner',
          photoURL: user.photoURL || prev?.photoURL || '',
          customUserId: prev?.customUserId || '',
          plan: 'ULTRA',
          planUpdatedAt: prev?.planUpdatedAt || new Date().toISOString(),
          lastLoginAt: new Date().toISOString(),
          loginCount: prev?.loginCount
        }));
      }
      const emailPlanRef = emailLower ? doc(db, 'email_plans', emailLower) : null;
      const nowIso = new Date().toISOString();

      const syncPlanFromServer = async () => {
        try {
          const [sSnap, eSnap] = await Promise.all([
            withTimeout(getDocFromServer(userDocRef), 4000).catch(() => null),
            emailPlanRef ? withTimeout(getDocFromServer(emailPlanRef), 4000).catch(() => null) : Promise.resolve(null)
          ]);

          const sData = sSnap?.exists() ? sSnap.data() : null;
          const eData = eSnap?.exists() ? eSnap.data() : null;

          let nextPlan = isOwnerUser ? 'ULTRA' : normalizePlan(sData?.plan);
          let nextPlanUpdatedAt = sData?.planUpdatedAt || '';

          if (!isOwnerUser && eData?.plan) {
            const grantPlan = normalizePlan(eData.plan);
            const grantUpdatedAt = eData.updatedAt || '';
            if (!sData || grantUpdatedAt >= nextPlanUpdatedAt) {
              nextPlan = grantPlan;
              nextPlanUpdatedAt = grantUpdatedAt || nowIso;
            }
          }

          if (sData || eData) {
            setUserProfile((prev) => ({
              ...(prev || { uid: user.uid, email: user.email || '' }),
              uid: user.uid,
              email: sData?.email || user.email || prev?.email || '',
              displayName: sData?.displayName || prev?.displayName || user.displayName || 'AFX Subscriber',
              photoURL: sData?.photoURL || user.photoURL || prev?.photoURL || '',
              customUserId: sData?.customUserId || prev?.customUserId || '',
              plan: nextPlan,
              planUpdatedAt: nextPlanUpdatedAt || prev?.planUpdatedAt
            }));
          }
        } catch {
          // Non-blocking background sync
        }
      };

      try {
        const userSnapPromise = withTimeout(getDocFromServer(userDocRef), 4000).catch(() => getDoc(userDocRef));
        const emailPlanSnapPromise = emailPlanRef
          ? withTimeout(getDocFromServer(emailPlanRef), 4000).catch(() => getDoc(emailPlanRef).catch(() => null))
          : Promise.resolve(null);

        const [snap, emailPlanSnap] = await Promise.all([userSnapPromise, emailPlanSnapPromise]);

        const existingData = snap?.exists() ? snap.data() : null;
        const emailGrantData = emailPlanSnap && emailPlanSnap.exists() ? emailPlanSnap.data() : null;

        let resolvedPlan = isOwnerUser ? 'ULTRA' : normalizePlan(existingData?.plan);
        let resolvedPlanUpdatedAt = existingData?.planUpdatedAt || nowIso;
        let shouldSyncEmailGrant = false;

        if (!isOwnerUser && emailGrantData?.plan) {
          const grantPlan = normalizePlan(emailGrantData.plan);
          const grantUpdatedAt = emailGrantData.updatedAt || '';
          const userPlanUpdatedAt = existingData?.planUpdatedAt || '';
          if (!existingData || grantUpdatedAt >= userPlanUpdatedAt || resolvedPlan === 'FREE') {
            resolvedPlan = grantPlan;
            resolvedPlanUpdatedAt = grantUpdatedAt || nowIso;
            shouldSyncEmailGrant = !existingData || existingData.plan !== grantPlan;
          }
        }

        const sessionFlagKey = `afx_login_counted_${user.uid}`;
        const alreadyCounted = typeof sessionStorage !== 'undefined' && sessionStorage.getItem(sessionFlagKey) === '1';
        const prevCount = typeof existingData?.loginCount === 'number' ? existingData.loginCount : 0;
        const nextLoginCount = alreadyCounted ? Math.max(prevCount, 1) : prevCount + 1;
        if (!alreadyCounted && typeof sessionStorage !== 'undefined') {
          sessionStorage.setItem(sessionFlagKey, '1');
        }

        const profilePayload = {
          uid: user.uid,
          email: user.email || existingData?.email || '',
          emailLower,
          displayName: existingData?.displayName || user.displayName || user.email?.split('@')[0] || 'AFX Subscriber',
          photoURL: user.photoURL || existingData?.photoURL || '',
          customUserId: existingData?.customUserId || '',
          plan: resolvedPlan,
          planUpdatedAt: resolvedPlanUpdatedAt,
          createdAt: existingData?.createdAt || existingData?.planUpdatedAt || nowIso,
          lastLoginAt: nowIso,
          loginCount: nextLoginCount
        };

        if (
          existingData?.telegramChannelId ||
          existingData?.telegramFormat ||
          existingData?.telegramCaption
        ) {
          const localPrefs = getStoredTelegramPrefs();
          const fmt = existingData.telegramFormat;
          saveStoredTelegramPrefs({
            botToken: localPrefs.botToken,
            channelId: typeof existingData.telegramChannelId === 'string' && existingData.telegramChannelId.trim()
              ? existingData.telegramChannelId.trim()
              : localPrefs.channelId,
            format: fmt === 'ass' || fmt === 'srt' || fmt === 'vtt' || fmt === 'original' ? fmt : localPrefs.format,
            captionTemplate: typeof existingData.telegramCaption === 'string'
              ? existingData.telegramCaption
              : localPrefs.captionTemplate
          });
        }

        // Hydrate user-private Telegram config (/users/{uid}/private/telegram) in background
        withTimeout(getDocFromServer(doc(db, 'users', user.uid, 'private', 'telegram')), 3500)
          .catch(() => getDoc(doc(db, 'users', user.uid, 'private', 'telegram')).catch(() => null))
          .then((tgSnap) => {
            if (tgSnap && tgSnap.exists()) {
              const td = tgSnap.data() || {};
              const localPrefs = getStoredTelegramPrefs();
              const fmt = td.format;
              saveStoredTelegramPrefs({
                botToken: typeof td.botToken === 'string' && td.botToken.trim() ? td.botToken.trim() : localPrefs.botToken,
                channelId: typeof td.channelId === 'string' && td.channelId.trim() ? td.channelId.trim() : localPrefs.channelId,
                format: fmt === 'ass' || fmt === 'srt' || fmt === 'vtt' || fmt === 'original' ? fmt : localPrefs.format,
                captionTemplate: typeof td.captionTemplate === 'string' ? td.captionTemplate : localPrefs.captionTemplate
              });
            }
          })
          .catch(() => {});

        setUserProfile(profilePayload);

        // Only write to users/{uid} once per session or when creating doc / syncing an admin email grant / upgrading owner doc to ULTRA
        const ownerNeedsPlanUpgrade = isOwnerUser && normalizePlan(existingData?.plan) !== 'ULTRA';
        const needsProfileWrite =
          !existingData ||
          shouldSyncEmailGrant ||
          ownerNeedsPlanUpgrade ||
          !alreadyCounted ||
          normalizeEmail(existingData.emailLower) !== emailLower;

        if (needsProfileWrite && !isWriteQuotaExceeded()) {
          const writePayload: Record<string, any> = {
            uid: profilePayload.uid,
            email: profilePayload.email,
            emailLower: profilePayload.emailLower,
            displayName: profilePayload.displayName,
            photoURL: profilePayload.photoURL,
            lastLoginAt: profilePayload.lastLoginAt,
            loginCount: profilePayload.loginCount
          };
          if (!existingData) {
            writePayload.plan = resolvedPlan;
            writePayload.planUpdatedAt = resolvedPlanUpdatedAt;
            writePayload.createdAt = profilePayload.createdAt;
          } else if (shouldSyncEmailGrant || ownerNeedsPlanUpgrade) {
            writePayload.plan = resolvedPlan;
            writePayload.planUpdatedAt = resolvedPlanUpdatedAt;
          }

          // Non-blocking guarded write so a stalled WriteStream never blocks onSnapshot or project loading
          void safeFirestoreWrite(
            () => setDoc(userDocRef, writePayload, { merge: true }),
            OperationType.WRITE,
            `users/${user.uid}`,
            4000
          );
        }

        let lastKnownUserPlan = resolvedPlan;
        let lastKnownPlanUpdatedAt = resolvedPlanUpdatedAt;

        // Real-time listener on users/{uid}
        unsubUserDoc = onSnapshot(
          userDocRef,
          (liveSnap) => {
            if (!liveSnap.exists()) return;
            const d = liveSnap.data();
            const livePlan = isOwnerUser ? 'ULTRA' : normalizePlan(d.plan);
            lastKnownUserPlan = livePlan;
            if (d.planUpdatedAt) lastKnownPlanUpdatedAt = d.planUpdatedAt;
            if (d.telegramChannelId || d.telegramFormat || d.telegramCaption) {
              const localPrefs = getStoredTelegramPrefs();
              const fmt = d.telegramFormat;
              saveStoredTelegramPrefs({
                botToken: localPrefs.botToken,
                channelId: typeof d.telegramChannelId === 'string' && d.telegramChannelId.trim()
                  ? d.telegramChannelId.trim()
                  : localPrefs.channelId,
                format: fmt === 'ass' || fmt === 'srt' || fmt === 'vtt' || fmt === 'original' ? fmt : localPrefs.format,
                captionTemplate: typeof d.telegramCaption === 'string'
                  ? d.telegramCaption
                  : localPrefs.captionTemplate
              });
            }
            setUserProfile((prev) => ({
              ...(prev || { uid: user.uid, email: user.email || '' }),
              uid: user.uid,
              email: d.email || user.email || '',
              displayName: d.displayName || prev?.displayName || user.displayName || 'AFX Subscriber',
              photoURL: d.photoURL || user.photoURL || '',
              customUserId: d.customUserId || '',
              plan: livePlan,
              planUpdatedAt: d.planUpdatedAt || prev?.planUpdatedAt,
              lastLoginAt: d.lastLoginAt || prev?.lastLoginAt,
              loginCount: typeof d.loginCount === 'number' ? d.loginCount : prev?.loginCount
            }));
          },
          (err) => {
            handleFirestoreError(err, OperationType.GET, `users/${user.uid}`);
          }
        );

        // Real-time listener on email_plans/{emailLower}
        if (emailPlanRef && !isOwnerUser) {
          unsubEmailPlan = onSnapshot(
            emailPlanRef,
            async (grantSnap) => {
              if (!grantSnap.exists()) return;
              const gd = grantSnap.data();
              const nextPlan = normalizePlan(gd.plan);
              const nextUpdatedAt = gd.updatedAt || '';
              if (nextPlan === lastKnownUserPlan && (!nextUpdatedAt || nextUpdatedAt <= lastKnownPlanUpdatedAt)) {
                return;
              }
              lastKnownUserPlan = nextPlan;
              if (nextUpdatedAt) lastKnownPlanUpdatedAt = nextUpdatedAt;

              setUserProfile((prev) => ({
                ...(prev || { uid: user.uid, email: user.email || '' }),
                plan: nextPlan,
                planUpdatedAt: nextUpdatedAt || prev?.planUpdatedAt
              }));

              if (!isWriteQuotaExceeded()) {
                await safeFirestoreWrite(
                  () =>
                    setDoc(
                      userDocRef,
                      {
                        uid: user.uid,
                        email: user.email || '',
                        emailLower,
                        plan: nextPlan,
                        planUpdatedAt: nextUpdatedAt || new Date().toISOString()
                      },
                      { merge: true }
                    ),
                  OperationType.WRITE,
                  `users/${user.uid}`,
                  4000
                );
              }
            },
            () => {
              // Ignore if email_plans doc does not exist yet
            }
          );
        }

        // Re-sync from server when tab regains focus/visibility (handles mobile backgrounded tabs)
        const handleVisibility = () => {
          if (document.visibilityState === 'visible') {
            syncPlanFromServer();
          }
        };
        const handleFocus = () => {
          syncPlanFromServer();
        };
        document.addEventListener('visibilitychange', handleVisibility);
        window.addEventListener('focus', handleFocus);
        cleanupVisibility = () => {
          document.removeEventListener('visibilitychange', handleVisibility);
          window.removeEventListener('focus', handleFocus);
        };

        loadUserProjectsFromFirestore(user.uid);
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, `users/${user.uid}`);
      }
    });

    return () => {
      clearTimeout(bootTimer);
      cleanupDocListeners();
      unsubscribeAuth();
    };
  }, [loadUserProjectsFromFirestore]);

  const handleGoogleSignIn = async () => {
    if (Capacitor.isNativePlatform()) {
      setAuthError(null);
      setIsUserAuthOpen(true);
      return;
    }
    if (signInInFlightRef.current) return;
    signInInFlightRef.current = true;
    setIsSigningIn(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
      setAuthError(null);
    } catch (e: any) {
      const code = e?.code || '';
      const msg = e?.message || String(e);
      if (
        code === 'auth/cancelled-popup-request' ||
        msg.includes('cancelled-popup-request')
      ) {
        // A newer popup request superseded this one or a previous popup was already pending.
        console.warn("Google Sign-In popup request was cancelled.");
      } else if (
        code === 'auth/popup-closed-by-user' ||
        code === 'auth/user-cancelled' ||
        msg.includes('popup-closed-by-user') ||
        msg.includes('user-cancelled')
      ) {
        console.warn("Google Sign-In popup closed by user.");
        setAuthError("Google Sign-In window close kar di gayi. Top-right corner me 'Open in a new tab' (↗) button par click karke Google Sign-In try karein!");
      } else if (
        code === 'auth/popup-blocked' ||
        msg.includes('popup-blocked')
      ) {
        console.warn("Google Sign-In popup was blocked by browser.");
        setAuthError("Browser ne Sign-In popup block kar diya. Popups allow karein ya app ko new tab me open karke login karein.");
      } else {
        console.error("Sign in failed:", e);
        setAuthError(`Sign-In Error: ${msg}. Kripya browser popup allow karein aur Google Sign-In try karein.`);
      }
    } finally {
      signInInFlightRef.current = false;
      setIsSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
    } catch (e) {
      console.error("Sign out failed:", e);
    }
  };

  const handleUpgradePlan = async (newPlan: string) => {
    if (!firebaseUser) return;

    if (!isOwnerEmail(firebaseUser.email)) {
      appToast("Aap is plan ko self-upgrade nahi kar sakte! Plan change karne ke liye Owner se sampark karein.", "warning");
      return;
    }

    if (isWriteQuotaExceeded()) {
      appToast("Aaj ka Firestore daily free-tier write quota full ho gaya hai. Kal reset hone par try karein.", "error");
      return;
    }

    const userDocRef = doc(db, 'users', firebaseUser.uid);
    try {
      const nowIso = new Date().toISOString();
      const updated = {
        uid: firebaseUser.uid,
        email: firebaseUser.email || '',
        emailLower: normalizeEmail(firebaseUser.email),
        plan: normalizePlan(newPlan),
        planUpdatedAt: nowIso,
        displayName: firebaseUser.displayName || userProfile?.displayName || firebaseUser.email?.split('@')[0] || 'AFX Subscriber',
        photoURL: firebaseUser.photoURL || userProfile?.photoURL || ''
      };
      await withTimeout(setDoc(userDocRef, updated, { merge: true }), 4500);
      setUserProfile((prev) => ({ ...(prev || {}), ...updated }));
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${firebaseUser.uid}`);
      appToast(isQuotaError(err) ? "Aaj ka Firestore daily write quota full ho gaya hai." : "Plan update karne mein error aaya!", "error");
    }
  };

  const isLocalDevPreview =
    import.meta.env.DEV &&
    typeof window !== 'undefined' &&
    (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

  const effectivePlan = isLocalDevPreview
    ? 'ULTRA'
    : (isOwnerEmail(firebaseUser?.email) || isOwnerEmail(customUser?.contact))
      ? 'ULTRA'
      : (userProfile?.plan || customUser?.plan || 'FREE').toUpperCase();

  const checkDailyProjectLimit = (): boolean => {
    if (effectivePlan === 'ULTRA') return true;
    const activePlan = effectivePlan;
    let limit = 1;
    if (activePlan === 'SILVER') limit = 3;
    else if (activePlan === 'GOLD') limit = 12;
    else if (activePlan === 'PLATINUM') limit = 50;
    else if (activePlan === 'ULTRA') return true;

    const todayStr = new Date().toISOString().substring(0, 10);
    const key = `afx_projects_created_${todayStr}`;
    const count = Number(localStorage.getItem(key) || '0');

    if (count >= limit) {
      appToast(`Daily Limit Reached! Aapke active plan (${activePlan}) ke mutabik aap aaj maximum ${limit} project hi add kar sakte hain. Subscriptions upgrade karne ke liye 'Manage Plans' par click karein.`, "warning");
      setIsBillingOpen(true);
      return false;
    }

    localStorage.setItem(key, String(count + 1));
    return true;
  };

  const [ultraFeatures, setUltraFeatures] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('afx_ultra_features_custom');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const handleAddUltraFeature = (newFeature: string) => {
    if (ultraFeatures.length >= 3) {
      appToast("Aap maximum 3 custom features hi add kar sakte hain list mein!", "warning");
      return;
    }
    const updated = [...ultraFeatures, newFeature];
    setUltraFeatures(updated);
    localStorage.setItem('afx_ultra_features_custom', JSON.stringify(updated));
  };

  const handleRemoveUltraFeature = (index: number) => {
    const updated = ultraFeatures.filter((_, i) => i !== index);
    setUltraFeatures(updated);
    localStorage.setItem('afx_ultra_features_custom', JSON.stringify(updated));
  };

  // --- State ---
  const [subtitles, setSubtitles] = useState<Subtitle[]>(defaultAfx.subtitles);
  const [history, setHistory] = useState<Subtitle[][]>([defaultAfx.subtitles]);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isFullscreenLocked, setIsFullscreenLocked] = useState(false);
  const [isFullscreenMenuOpen, setIsFullscreenMenuOpen] = useState(false);
  const [fullscreenMenuView, setFullscreenMenuView] = useState<'main' | 'speed' | 'speed-advanced' | 'audio'>('main');
  const [audioTracksList, setAudioTracksList] = useState<Array<{ id: string; label: string; language: string; enabled: boolean }>>([]);
  const [externalAudioUrl, setExternalAudioUrl] = useState<string | null>(null);
  const [externalAudioName, setExternalAudioName] = useState<string>('');
  const [useExternalAudio, setUseExternalAudio] = useState(false);
  const externalAudioRef = useRef<HTMLAudioElement | null>(null);
  const externalAudioInputRef = useRef<HTMLInputElement | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [isInPip, setIsInPip] = useState(false);
  const [isPopupPlay, setIsPopupPlay] = useState(false);
  const [editorToolTab, setEditorToolTab] = useState<'edit' | 'timing' | 'style' | 'pro' | 'export'>('edit');
  const [isTimelineMode, setIsTimelineMode] = useState(false);
  const [directGeoState, setDirectGeoState] = useState<DirectGeometryState>({
    tool: 'pos',
    pos: { x: 640, y: 612 },
    moveStart: { x: 320, y: 560 },
    moveEnd: { x: 960, y: 560 },
    clipA: { x: 256, y: 144 },
    clipB: { x: 1024, y: 576 },
    inverseClip: false,
    org: { x: 640, y: 360 },
    rotZ: 0,
    rotX: 0,
    rotY: 0,
    scaleX: 100,
    scaleY: 100,
    vectorPoints: [],
    vectorClosed: true,
    vectorBezier: false,
  });

  const openDirectGeometry = () => {
    if (isGeometryModalOpen) {
      setIsGeometryModalOpen(false);
      return;
    }
    let targetIdx = editingIndex;
    if (targetIdx === null && subtitles.length > 0) {
      const activeSubIdx = subtitles.findIndex(s => smoothTime >= s.start && smoothTime <= s.end);
      targetIdx = activeSubIdx !== -1 ? activeSubIdx : 0;
      setEditingIndex(targetIdx);
      if (subtitles[targetIdx]) stableSeek(subtitles[targetIdx].start);
    }
    const resX = playResX > 0 ? playResX : 1280;
    const resY = playResY > 0 ? playResY : 720;
    const txt = (targetIdx !== null && subtitles[targetIdx]?.text) || '';
    const posM = txt.match(/\\pos\(\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*\)/);
    const moveM = txt.match(/\\move\(\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)/);
    const clipM = txt.match(/\\(i?clip)\(\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*\)/);
    const orgM = txt.match(/\\org\(\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*\)/);
    const frzM = txt.match(/\\frz?(-?\d+(?:\.\d+)?)/);
    const frxM = txt.match(/\\frx(-?\d+(?:\.\d+)?)/);
    const fryM = txt.match(/\\fry(-?\d+(?:\.\d+)?)/);
    const fscxM = txt.match(/\\fscx(\d+(?:\.\d+)?)/);
    const fscyM = txt.match(/\\fscy(\d+(?:\.\d+)?)/);
    setDirectGeoState({
      tool: 'pos',
      pos: posM ? { x: Math.round(Number(posM[1])), y: Math.round(Number(posM[2])) } : { x: Math.round(resX / 2), y: Math.round(resY * 0.85) },
      moveStart: moveM ? { x: Math.round(Number(moveM[1])), y: Math.round(Number(moveM[2])) } : { x: Math.round(resX * 0.25), y: Math.round(resY * 0.78) },
      moveEnd: moveM ? { x: Math.round(Number(moveM[3])), y: Math.round(Number(moveM[4])) } : { x: Math.round(resX * 0.75), y: Math.round(resY * 0.78) },
      clipA: clipM ? { x: Math.round(Number(clipM[2])), y: Math.round(Number(clipM[3])) } : { x: Math.round(resX * 0.2), y: Math.round(resY * 0.2) },
      clipB: clipM ? { x: Math.round(Number(clipM[4])), y: Math.round(Number(clipM[5])) } : { x: Math.round(resX * 0.8), y: Math.round(resY * 0.8) },
      inverseClip: clipM ? clipM[1] === 'iclip' : false,
      org: orgM ? { x: Math.round(Number(orgM[1])), y: Math.round(Number(orgM[2])) } : { x: Math.round(resX / 2), y: Math.round(resY / 2) },
      rotZ: frzM ? Math.round(Number(frzM[1])) : 0,
      rotX: frxM ? Math.round(Number(frxM[1])) : 0,
      rotY: fryM ? Math.round(Number(fryM[1])) : 0,
      scaleX: fscxM ? Math.round(Number(fscxM[1])) : 100,
      scaleY: fscyM ? Math.round(Number(fscyM[1])) : 100,
      vectorPoints: [],
      vectorClosed: true,
      vectorBezier: false,
    });
    setIsGeometryModalOpen(true);
  };

  const geoThrottleRef = useRef<number>(0);

  const handleDirectGeometryPreview = (next: DirectGeometryState) => {
    setDirectGeoState(next);
    const now = performance.now();
    if (now - geoThrottleRef.current >= 55) {
      geoThrottleRef.current = now;
      commitDirectGeometry(next);
    }
  };

  const commitDirectGeometry = (next: DirectGeometryState) => {
    const toolChangedOnly = next.tool !== directGeoState.tool;
    setDirectGeoState(next);
    if (toolChangedOnly) return;

    const targetIdx = editingIndex !== null ? editingIndex : (subtitles.length > 0 ? 0 : null);
    if (targetIdx === null) return;
    const resX = playResX > 0 ? playResX : 1280;
    const resY = playResY > 0 ? playResY : 720;
    const tag = buildDirectGeometryTag(next, resX, resY);
    const updated = subtitles.map((sub, i) => {
      if (i !== targetIdx) return sub;
      if (next.tool === 'vector') {
        return { ...sub, text: tag };
      }
      let cleaned = sub.text;
      if (tag.includes('\\pos(') || tag.includes('\\move(')) {
        cleaned = cleaned.replace(/\\(?:pos|move)\([^)]*\)/g, '');
      }
      if (tag.includes('\\clip(') || tag.includes('\\iclip(')) {
        cleaned = cleaned.replace(/\\i?clip\([^)]*\)/g, '');
      }
      if (tag.includes('\\org(') || tag.includes('\\frz')) {
        cleaned = cleaned.replace(/\\org\([^)]*\)/g, '').replace(/\\frz?-?\d+(?:\.\d+)?/g, '');
      }
      if (tag.includes('\\frx') || tag.includes('\\fry')) {
        cleaned = cleaned.replace(/\\fr[xy]-?\d+(?:\.\d+)?/g, '');
      }
      if (tag.includes('\\fscx') || tag.includes('\\fscy')) {
        cleaned = cleaned.replace(/\\fsc[xy]\d+(?:\.\d+)?/g, '');
      }
      cleaned = cleaned.replace(/\{\s*\}/g, '');
      return { ...sub, text: `${tag}${cleaned}` };
    });
    setSubtitles(updated);
  };
  const [showDialogueSearchBar, setShowDialogueSearchBar] = useState(false);
  const [repeatMode, setRepeatMode] = useState<'order' | 'loop_one' | 'shuffle' | 'loop_all' | 'off'>('order');
  const [videoBrightness, setVideoBrightness] = useState<number>(50);
  const [videoVolume, setVideoVolume] = useState<number>(100);
  const [maxMediaVolume, setMaxMediaVolume] = useState<number>(() => (Capacitor.isNativePlatform() ? 15 : 100));
  const [popupWidth, setPopupWidth] = useState<number>(() => {
    if (typeof window === 'undefined') return 280;
    return Math.min(280, Math.max(200, window.innerWidth - 24));
  });
  const [popupPos, setPopupPos] = useState<{ x: number; y: number }>(() => {
    if (typeof window === 'undefined') return { x: 12, y: 56 };
    const w = Math.min(280, Math.max(200, window.innerWidth - 24));
    return { x: Math.max(8, window.innerWidth - w - 12), y: 56 };
  });
  const popupDragRef = useRef<{ startX: number; startY: number; origX: number; origY: number; moved: boolean } | null>(null);
  const popupResizeRef = useRef<{ startX: number; origW: number } | null>(null);
  const [rememberSpeed, setRememberSpeed] = useState<boolean>(() => localStorage.getItem('afx_remember_speed') === 'true');
  const [longPressSpeedEnabled, setLongPressSpeedEnabled] = useState<boolean>(() => localStorage.getItem('afx_lp_speed_enabled') !== 'false');
  const [longPressSpeedValue, setLongPressSpeedValue] = useState<number>(() => {
    const v = Number(localStorage.getItem('afx_lp_speed_value') || '2');
    return v >= 1.25 && v <= 8 ? v : 2;
  });
  const [longPressVibration, setLongPressVibration] = useState<boolean>(() => localStorage.getItem('afx_lp_vibration') !== 'false');
  const [isLongPressSpeedActive, setIsLongPressSpeedActive] = useState(false);
  const longPressTimerRef = useRef<number | null>(null);
  const suppressNextTapRef = useRef(false);
  const preLongPressSpeedRef = useRef(1);
  const lastVideoTapRef = useRef<number>(0);
  const tapStartPosRef = useRef<{ x: number; y: number } | null>(null);
  const [doubleTapFeedback, setDoubleTapFeedback] = useState<'play' | 'pause' | null>(null);
  const doubleTapFeedbackTimerRef = useRef<number | null>(null);
  const singleTapTimerRef = useRef<number | null>(null);
  const [historyIndex, setHistoryIndex] = useState(0);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoFileName, setVideoFileName] = useState<string>('');
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [smoothTime, setSmoothTime] = useState(0);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(() => {
    if (localStorage.getItem('afx_remember_speed') === 'true') {
      const saved = Number(localStorage.getItem('afx_saved_playback_speed') || '1');
      if (saved >= 0.25 && saved <= 8) return saved;
    }
    return 1;
  });
  const [posStep, setPosStep] = useState(10);
  const [showVideoControls, setShowVideoControls] = useState(true);
  const [showHudOverlay, setShowHudOverlay] = useState(true);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [convertingGenderIdx, setConvertingGenderIdx] = useState<number | null>(null);
  const [showTextEditor, setShowTextEditor] = useState(false);
  const [editingStyleIndex, setEditingStyleIndex] = useState<number | null>(null);
  const [isBatchEditorOpen, setIsBatchEditorOpen] = useState(false);
  const [isGrammarRulesModalOpen, setIsGrammarRulesModalOpen] = useState(false);
  const [isAnimeToneModalOpen, setIsAnimeToneModalOpen] = useState(false);
  const [previewBgUrl, setPreviewBgUrl] = useState<string>("/cover.jpg");
  const [assHeader, setAssHeader] = useState('');
  const [assStyles, setAssStyles] = useState(defaultAfx.styles);
  const [assStylesList, setAssStylesList] = useState<ASSStyle[]>(defaultAfx.stylesList);
  const [playResX, setPlayResX] = useState(1280);
  const [playResY, setPlayResY] = useState(720);
  const [layoutResX, setLayoutResX] = useState(1280);
  const [layoutResY, setLayoutResY] = useState(720);
  const [wrapStyle, setWrapStyle] = useState(0);
  const [subScale, setSubScaleState] = useState(() => {
    const saved = localStorage.getItem('afx_player_sub_scale');
    return saved ? parseFloat(saved) : 1.0;
  });
  const setSubScale = (val: number) => {
    setSubScaleState(val);
    localStorage.setItem('afx_player_sub_scale', String(val));
  };
  const [videoZoom, setVideoZoomState] = useState(() => {
    const saved = localStorage.getItem('afx_player_video_zoom');
    const parsed = saved ? parseInt(saved, 10) : 100;
    return !isNaN(parsed) && parsed >= 40 && parsed <= 100 ? parsed : 100;
  });
  const setVideoZoom = (val: number) => {
    const num = typeof val === 'number' ? val : parseInt(val, 10);
    const clamped = Math.max(40, Math.min(100, isNaN(num) ? 100 : num));
    setVideoZoomState(clamped);
    localStorage.setItem('afx_player_video_zoom', String(clamped));
  };
  const [videoRotation, setVideoRotation] = useState<number>(0);
  const autoRotatedFullscreenRef = useRef<boolean>(false);
  const manualRotationOverrideRef = useRef<boolean>(false);
  const autoRotateTimerRef = useRef<number | null>(null);
  const [viewportSize, setViewportSize] = useState<{ width: number; height: number }>(() => ({
    width: typeof window !== 'undefined' ? window.innerWidth : 1280,
    height: typeof window !== 'undefined' ? window.innerHeight : 720,
  }));
  const [videoAspectRatio, setVideoAspectRatio] = useState<AspectRatioOption>('original');
  const [videoFitMode, setVideoFitMode] = useState<'fill' | 'contain'>(() => {
    const saved = localStorage.getItem('afx_player_video_fit_mode');
    return (saved === 'contain' || saved === 'fill') ? saved : 'contain';
  });
  const [videoFitOption, setVideoFitOption] = useState<VideoFitOption>(() => {
    const saved = localStorage.getItem('afx_player_video_fit_mode');
    return saved === 'fill' ? 'fill' : 'fit';
  });
  const [isVideoAspectModalOpen, setIsVideoAspectModalOpen] = useState(false);
  const [hudMode, setHudMode] = useState<'off' | 'on' | 'editor_off' | 'editor_on'>('editor_on');

  const handleSelectAspectRatio = (aspect: AspectRatioOption) => {
    setVideoAspectRatio(aspect);
    if (aspect === '16:9') {
      setPlayResX(1280); setPlayResY(720); setLayoutResX(1280); setLayoutResY(720);
    } else if (aspect === '4:3') {
      setPlayResX(960); setPlayResY(720); setLayoutResX(960); setLayoutResY(720);
    } else if (aspect === '18:9') {
      setPlayResX(1440); setPlayResY(720); setLayoutResX(1440); setLayoutResY(720);
    } else if (aspect === '9:16') {
      setPlayResX(720); setPlayResY(1280); setLayoutResX(720); setLayoutResY(1280);
    } else if (aspect === '1:1') {
      setPlayResX(720); setPlayResY(720); setLayoutResX(720); setLayoutResY(720);
    } else if (aspect === '21:9') {
      setPlayResX(1680); setPlayResY(720); setLayoutResX(1680); setLayoutResY(720);
    }
  };

  const applyVideoFitOption = (mode: VideoFitOption) => {
    setVideoFitOption(mode);
    const nextFitMode: 'fill' | 'contain' = (mode === 'fill' || mode === 'stretch') ? 'fill' : 'contain';
    setVideoFitMode(nextFitMode);
    localStorage.setItem('afx_player_video_fit_mode', nextFitMode);
  };

  const toggleVideoFitMode = () => {
    const nextMode: VideoFitOption = videoFitOption === 'fill' ? 'fit' : 'fill';
    applyVideoFitOption(nextMode);
  };

  const isMobilePortraitViewport = useCallback(() => {
    if (typeof window === 'undefined') return false;
    const isPortrait = window.innerHeight > window.innerWidth;
    const isCoarsePointer = typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
    const isMobileWidth = window.innerWidth < 1024;
    return isPortrait && (isCoarsePointer || isMobileWidth);
  }, []);

  const toggleOrientationOrRotate = async () => {
    manualRotationOverrideRef.current = true;
    autoRotatedFullscreenRef.current = false;
    if (autoRotateTimerRef.current !== null) {
      window.clearTimeout(autoRotateTimerRef.current);
      autoRotateTimerRef.current = null;
    }
    setVideoRotation(prev => (prev + 90) % 360);
    try {
      if (screen.orientation && (screen.orientation as any).lock) {
        const currentType = screen.orientation.type;
        if (currentType.startsWith('landscape')) {
          await (screen.orientation as any).lock('portrait');
        } else {
          await (screen.orientation as any).lock('landscape');
        }
      }
    } catch (e) {
      // Ignore if orientation lock fails on browser
    }
  };
  const [customFonts, setCustomFonts] = useState<string[]>(['Afxhells', 'Afxhellsmax', 'HelveticaRounded LT Std BdCn', 'vtks mint', 'Gakuran-Demo', 'Inter', 'Poppins', 'Varela Round', 'JetBrains Mono']);
  const [containerHeight, setContainerHeight] = useState(0);
  const [containerWidth, setContainerWidth] = useState(0);
  const [editHistory, setEditHistory] = useState<string[]>([]); // For the 20 history items
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [globalFontOverride, setGlobalFontOverride] = useState<string | null>(null);
  const [isFontDropdownOpen, setIsFontDropdownOpen] = useState(false);
  const [isExportDropdownOpen, setIsExportDropdownOpen] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isTelegramModalOpen, setIsTelegramModalOpen] = useState(false);
  const [isFFmpegModalOpen, setIsFFmpegModalOpen] = useState(false);
  const [ffmpegInitialTab, setFfmpegInitialTab] = useState<'export' | 'preview' | 'media'>('export');
  const [isAutomationModalOpen, setIsAutomationModalOpen] = useState(false);
  const [isAssCodeModalOpen, setIsAssCodeModalOpen] = useState(false);
  const [isGeometryModalOpen, setIsGeometryModalOpen] = useState(false);
  const [isAegisubSuiteOpen, setIsAegisubSuiteOpen] = useState(false);
  const [aegisubSuiteInitialTab, setAegisubSuiteInitialTab] = useState<SuiteTab>('formats');
  const [aegisubHotkeys, setAegisubHotkeys] = useState<AegisubHotkeyMap>(() => loadCustomHotkeys());
  const handleJassubStatusChange = useCallback((status: JassubStatus, errMsg?: string) => {
    if (status === 'error' && errMsg) {
      setTelegramToast({ type: 'error', message: `JASSUB WebAssembly error: ${errMsg}` });
      window.setTimeout(() => setTelegramToast(null), 5000);
    }
  }, []);
  const [ffmpegWavePeaks, setFfmpegWavePeaks] = useState<number[] | null>(null);
  const [ffmpegWaveLabel, setFfmpegWaveLabel] = useState<string>('FFMPEG PCM');
  const [isSendingTelegram, setIsSendingTelegram] = useState(false);
  const [sendingTelegramProjectId, setSendingTelegramProjectId] = useState<string | null>(null);
  const [telegramToast, setTelegramToast] = useState<{
    type: 'success' | 'error';
    message: string;
    canOpenSettings?: boolean;
  } | null>(null);
  const [currentView, setCurrentView] = useState<'home' | 'editor' | 'fonts' | 'dashboard' | 'style-texts' | 'help-guide' | 'premium-plan' | 'online-subs' | 'downloads' | 'mkv-extractor'>('home');
  const [helpSearch, setHelpSearch] = useState('');
  const [helpCategory, setHelpCategory] = useState<'all' | 'projects' | 'editor' | 'styling' | 'utilities'>('all');
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const projectsRef = useRef(projects);
  useEffect(() => {
    projectsRef.current = projects;
  }, [projects]);
  const [dualPaneMode, setDualPaneMode] = useState(false);
  const [referenceTracks, setReferenceTracks] = useState<ReferenceTrack[]>([]);
  const [activeReferenceTrackId, setActiveReferenceTrackId] = useState<string | null>(null);
  const [referenceMatchMode, setReferenceMatchMode] = useState<ReferenceMatchMode>('time');
  const [showVideoRefOverlay, setShowVideoRefOverlay] = useState(true);
  const [isDualCompareOptionsOpen, setIsDualCompareOptionsOpen] = useState(false);
  const [compareNotice, setCompareNotice] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [splitModalIndex, setSplitModalIndex] = useState<number | null>(null);
  const [mergeModalStartIndex, setMergeModalStartIndex] = useState<number | null>(null);
  const [duplicateModalIndex, setDuplicateModalIndex] = useState<number | null>(null);
  const [isAssFxModalOpen, setIsAssFxModalOpen] = useState(false);
  const [fxLivePreview, setFxLivePreview] = useState<{ sub: Subtitle; time: number } | null>(null);
  const [copiedSubtitleStyle, setCopiedSubtitleStyle] = useState<CopiedSubtitleVisualStyle | null>(null);
  const [styleCopyFeedbackId, setStyleCopyFeedbackId] = useState<string | null>(null);
  const [styleApplyFeedbackId, setStyleApplyFeedbackId] = useState<string | null>(null);
  const [isAegisubGridMode, setIsAegisubGridMode] = useState(false); // Default to false so Cards is always selected by default
  const [showAegisubWaveform, setShowAegisubWaveform] = useState(false);
  const [isTextSizeModalOpen, setIsTextSizeModalOpen] = useState(false);
  const [isVideoLibraryOpen, setIsVideoLibraryOpen] = useState(false);
  const [isVideoUrlModalOpen, setIsVideoUrlModalOpen] = useState(false);
  const [isAnimationModalOpen, setIsAnimationModalOpen] = useState(false);
  const [customAnimColor, setCustomAnimColor] = useState<string>('');
  const [selectedAnimPresetId, setSelectedAnimPresetId] = useState<string>(ANIME_ANIMATION_PRESETS[0]?.id || '');
  const [isPlayingCurrentLine, setIsPlayingCurrentLine] = useState(false);
  const playLineEndRef = useRef<number | null>(null);
  const [isNativeExoActive, setIsNativeExoActive] = useState(false);
  const [appVersionInfo, setAppVersionInfo] = useState<{ versionCode: number; versionName: string }>({ versionCode: 0, versionName: '' });
  const [remoteAppLockConfig, setRemoteAppLockConfig] = useState<{ minVersionCode: number; forceDisableAll: boolean; lockMessage: string; updateUrl: string }>(() => {
    try {
      const raw = localStorage.getItem('afx_app_lock_cache_v1');
      if (raw) return JSON.parse(raw);
    } catch {}
    return {
      minVersionCode: 0,
      forceDisableAll: false,
      lockMessage: 'Yeh purana APK band kar diya gaya hai. Naya APK lene ke liye Owner se contact karein.',
      updateUrl: ''
    };
  });

  useEffect(() => {
    if (Capacitor.isNativePlatform()) {
      NativeFullscreen.getAppVersionInfo()
        .then((info) => {
          if (info && typeof info.versionCode === 'number') {
            setAppVersionInfo({ versionCode: info.versionCode, versionName: info.versionName || '' });
          }
        })
        .catch(() => {});
    }

    const unsub = onSnapshot(
      doc(db, 'app_config', 'version'),
      (snap) => {
        if (!snap.exists()) return;
        const d = snap.data() as any;
        const nextCfg = {
          minVersionCode: typeof d.minVersionCode === 'number' ? d.minVersionCode : 0,
          forceDisableAll: !!d.forceDisableAll,
          lockMessage: typeof d.lockMessage === 'string' && d.lockMessage
            ? d.lockMessage
            : 'Yeh purana APK band kar diya gaya hai. Naya APK lene ke liye Owner se contact karein.',
          updateUrl: typeof d.updateUrl === 'string' ? d.updateUrl : ''
        };
        setRemoteAppLockConfig(nextCfg);
        try { localStorage.setItem('afx_app_lock_cache_v1', JSON.stringify(nextCfg)); } catch {}
      },
      () => {}
    );
    return () => unsub();
  }, []);
  const [exoAudioTracks, setExoAudioTracks] = useState<Array<{ groupIndex: number; trackIndex: number; language: string; shortCode: string; label: string; codec: string; channels: number; selected: boolean }>>([]);
  const [isAudioTrackMenuOpen, setIsAudioTrackMenuOpen] = useState(false);

  const activateNativeExoForUrl = useCallback((targetUrl: string, startSec = 0) => {
    if (!Capacitor.isNativePlatform() || !targetUrl) return;
    const rect = containerRef.current?.getBoundingClientRect();
    const x = rect ? rect.left : 0;
    const y = rect ? rect.top : 0;
    const w = rect && rect.width > 10 ? rect.width : (window.innerWidth || 360);
    const h = rect && rect.height > 10 ? rect.height : Math.round(w * (9 / 16));
    setIsNativeExoActive(true);
    NativeFullscreen.exoLoad({
      url: targetUrl,
      x,
      y,
      w,
      h,
      autoplay: true,
      startTime: startSec
    }).catch(() => {});
  }, []);

  // Sync Native ExoPlayer bounds, transparency, and live state with JASSUB
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    if (!isNativeExoActive || currentView !== 'editor') {
      document.documentElement.style.backgroundColor = '';
      document.body.style.backgroundColor = '';
      if (!isNativeExoActive) {
        NativeFullscreen.exoStop().catch(() => {});
        setExoAudioTracks([]);
        setIsAudioTrackMenuOpen(false);
      }
      return;
    }

    document.documentElement.style.backgroundColor = 'transparent';
    document.body.style.backgroundColor = 'transparent';

    const syncBounds = () => {
      const rect = containerRef.current?.getBoundingClientRect();
      if (!rect || rect.width < 10 || rect.height < 10) return;
      NativeFullscreen.exoSetBounds({
        x: rect.left,
        y: rect.top,
        w: rect.width,
        h: rect.height
      }).catch(() => {});
    };

    syncBounds();
    const ro = typeof ResizeObserver !== 'undefined' && containerRef.current
      ? new ResizeObserver(syncBounds)
      : null;
    if (ro && containerRef.current) ro.observe(containerRef.current);
    window.addEventListener('resize', syncBounds);
    window.addEventListener('scroll', syncBounds, true);

    const onExoState = (ev: Event) => {
      const detail = (ev as CustomEvent)?.detail;
      const d = typeof detail === 'string' ? (() => { try { return JSON.parse(detail); } catch { return null; } })() : detail;
      if (!d) return;
      if (typeof d.currentTime === 'number') {
        setSmoothTime(d.currentTime);
        setCurrentTime(d.currentTime);
      }
      if (typeof d.duration === 'number' && d.duration > 0) {
        setDuration(d.duration);
      }
      if (typeof d.isPlaying === 'boolean') {
        setIsPlaying(d.isPlaying);
      }
      if (typeof d.videoWidth === 'number' && d.videoWidth > 0 && typeof d.videoHeight === 'number' && d.videoHeight > 0) {
        setLayoutResX(d.videoWidth);
        setLayoutResY(d.videoHeight);
      }
    };

    const onExoAudioTracks = (ev: Event) => {
      const detail = (ev as CustomEvent)?.detail;
      const d = typeof detail === 'string' ? (() => { try { return JSON.parse(detail); } catch { return null; } })() : detail;
      if (d && Array.isArray(d.tracks)) {
        setExoAudioTracks(d.tracks);
      }
    };

    NativeFullscreen.exoGetAudioTracks().then((res) => {
      if (res && Array.isArray(res.tracks)) setExoAudioTracks(res.tracks);
    }).catch(() => {});

    window.addEventListener('nativeExoState', onExoState);
    window.addEventListener('nativeExoAudioTracks', onExoAudioTracks);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', syncBounds);
      window.removeEventListener('scroll', syncBounds, true);
      window.removeEventListener('nativeExoState', onExoState);
      window.removeEventListener('nativeExoAudioTracks', onExoAudioTracks);
      document.documentElement.style.backgroundColor = '';
      document.body.style.backgroundColor = '';
    };
  }, [isNativeExoActive, currentView, isFullscreen, isPopupPlay, popupPos.x, popupPos.y, popupWidth]);

  useEffect(() => {
    if (!isNativeExoActive || !Capacitor.isNativePlatform()) return;
    const fit = videoFitOption === 'fill' ? 'cover' : videoFitOption === 'stretch' ? 'stretch' : 'contain';
    NativeFullscreen.exoSetFit({ fit }).catch(() => {});
  }, [isNativeExoActive, videoFitOption]);

  useEffect(() => {
    if (!isNativeExoActive || !Capacitor.isNativePlatform()) return;
    NativeFullscreen.exoSetMuted({ muted: isMuted }).catch(() => {});
  }, [isNativeExoActive, isMuted]);

  const stopPlayCurrentLine = useCallback(() => {
    playLineEndRef.current = null;
    setIsPlayingCurrentLine(false);
    if (isNativeExoActive && Capacitor.isNativePlatform()) {
      NativeFullscreen.exoPause().catch(() => {});
    } else if (videoRef.current && !videoRef.current.paused) {
      videoRef.current.pause();
    }
    setIsPlaying(false);
  }, [isNativeExoActive]);

  const startPlayCurrentLine = useCallback((sub: Subtitle) => {
    if (!sub) return;
    const startSec = Math.max(0, sub.start);
    const endSec = Math.max(startSec + 0.25, sub.end);
    playLineEndRef.current = endSec;
    setIsPlayingCurrentLine(true);
    if (isNativeExoActive && Capacitor.isNativePlatform()) {
      NativeFullscreen.exoSeek({ time: startSec }).catch(() => {});
      NativeFullscreen.exoPlay().catch(() => {});
    } else if (videoRef.current) {
      videoRef.current.currentTime = startSec;
      videoRef.current.play().catch(() => {});
    }
    setCurrentTime(startSec);
    setSmoothTime(startSec);
    setIsPlaying(true);
  }, [isNativeExoActive]);

  useEffect(() => {
    if (!isPlayingCurrentLine || playLineEndRef.current === null) return;
    if (smoothTime >= playLineEndRef.current) {
      stopPlayCurrentLine();
    }
  }, [isPlayingCurrentLine, smoothTime, stopPlayCurrentLine]);

  // Drive live JASSUB main-screen preview when Animation bottom sheet is open
  useEffect(() => {
    if (!isAnimationModalOpen) {
      if (isPlayingCurrentLine) stopPlayCurrentLine();
      return;
    }
    const preset = ANIME_ANIMATION_PRESETS.find((p) => p.id === selectedAnimPresetId) || ANIME_ANIMATION_PRESETS[0];
    if (!preset) return;

    const targetIdx =
      editingIndex !== null && subtitles[editingIndex]
        ? editingIndex
        : (() => {
            const activeIdx = subtitles.findIndex((s) => smoothTime >= s.start && smoothTime <= s.end);
            return activeIdx !== -1 ? activeIdx : 0;
          })();
    const targetSub = subtitles[targetIdx];
    const baseSub: Subtitle = targetSub
      ? { ...targetSub }
      : {
          id: 'anim-preview',
          index: 1,
          start: 0,
          end: 3,
          text: 'Sample Anime Text',
          style: assStylesList[0]?.name || 'Default',
          layer: 0,
          marginL: 0,
          marginR: 0,
          marginV: 0,
          effect: ''
        };

    const customAss = customAnimColor ? hexToAssBgr(customAnimColor) : undefined;
    const animatedText = preset.applyToText(baseSub.text, customAss);

    if (isPlayingCurrentLine) {
      setFxLivePreview({
        sub: { ...baseSub, text: animatedText },
        time: smoothTime
      });
      return;
    }

    const previewSub: Subtitle = {
      ...baseSub,
      start: 0,
      end: 3.5,
      text: animatedText
    };

    let rafId = 0;
    const loopStart = performance.now();
    const loopDurationMs = 2600;
    const tick = (now: number) => {
      const elapsedSec = ((now - loopStart) % loopDurationMs) / 1000;
      setFxLivePreview({ sub: previewSub, time: elapsedSec });
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      setFxLivePreview(null);
    };
  }, [isAnimationModalOpen, isPlayingCurrentLine, smoothTime, selectedAnimPresetId, customAnimColor, editingIndex, subtitles, stopPlayCurrentLine]);
  const [videoUrlInput, setVideoUrlInput] = useState('');
  const [isResolvingVideoUrl, setIsResolvingVideoUrl] = useState(false);
  const [bufferedPercent, setBufferedPercent] = useState(0);
  const [urlCacheMeta, setUrlCacheMeta] = useState<{
    cacheId: string;
    url: string;
    fileName: string;
    percent: number;
    status: 'downloading' | 'completed' | 'error';
    localPath?: string;
    expiresAt: number;
  } | null>(() => {
    try {
      const raw = localStorage.getItem('afx_url_video_cache_v1');
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || !parsed.expiresAt || Date.now() > parsed.expiresAt) {
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  });
  const [isSavingUrlVideo, setIsSavingUrlVideo] = useState(false);
  const [savingDownloadCacheId, setSavingDownloadCacheId] = useState<string | null>(null);
  const [urlDownloadsList, setUrlDownloadsList] = useState<UrlDownloadItem[]>(() => {
    try {
      const raw = localStorage.getItem('afx_url_downloads_list_v1');
      if (!raw) return [];
      const arr = JSON.parse(raw);
      if (!Array.isArray(arr)) return [];
      const now = Date.now();
      return arr.filter((x) => x && x.expiresAt && x.expiresAt > now);
    } catch {
      return [];
    }
  });
  const urlDownloadSpeedRef = useRef<Record<string, { bytes: number; ts: number; speedBps: number }>>({});

  const upsertUrlDownloadItem = useCallback((item: UrlDownloadItem) => {
    setUrlDownloadsList((prev) => {
      const idx = prev.findIndex((x) => x.cacheId === item.cacheId);
      const next = idx >= 0
        ? prev.map((x, i) => (i === idx ? item : x))
        : [item, ...prev];
      const trimmed = next.slice(0, 20);
      try { localStorage.setItem('afx_url_downloads_list_v1', JSON.stringify(trimmed)); } catch {}
      return trimmed;
    });
  }, []);

  const persistUrlCacheMeta = useCallback((next: typeof urlCacheMeta) => {
    setUrlCacheMeta(next);
    try {
      if (next) {
        localStorage.setItem('afx_url_video_cache_v1', JSON.stringify(next));
      } else {
        localStorage.removeItem('afx_url_video_cache_v1');
      }
    } catch {}
  }, []);

  // 24-hour URL video cache restore / cleanup & native progress listener
  useEffect(() => {
    const raw = localStorage.getItem('afx_url_video_cache_v1');
    if (raw) {
      try {
        const saved = JSON.parse(raw);
        if (saved?.expiresAt && Date.now() > saved.expiresAt) {
          if (Capacitor.isNativePlatform() && saved.localPath) {
            NativeFullscreen.deleteCachedUrlVideo({ path: saved.localPath }).catch(() => {});
          }
          localStorage.removeItem('afx_url_video_cache_v1');
        } else if (saved?.url && !videoUrl) {
          setVideoFileName(saved.fileName || 'cached_video.mp4');
          setBufferedPercent(saved.percent || 0);
          if (saved.status === 'completed' && saved.localPath && Capacitor.isNativePlatform()) {
            setVideoUrl(Capacitor.convertFileSrc(saved.localPath));
          } else if (Capacitor.isNativePlatform()) {
            setVideoUrl(saved.url);
            NativeFullscreen.startUrlVideoCache({
              url: saved.url,
              fileName: saved.fileName || 'cached_video.mp4',
              cacheId: saved.cacheId
            }).then((res) => {
              if (res?.proxyUrl) {
                setVideoUrl(res.proxyUrl);
              }
              if (res?.path) {
                setUrlCacheMeta((prev) => {
                  const next = prev ? {
                    ...prev,
                    localPath: res.path,
                    percent: typeof res.percent === 'number' ? res.percent : prev.percent,
                    status: (res.status === 'completed' ? 'completed' : prev.status) as 'downloading' | 'completed' | 'error'
                  } : prev;
                  if (next) {
                    try { localStorage.setItem('afx_url_video_cache_v1', JSON.stringify(next)); } catch {}
                  }
                  return next;
                });
              }
            }).catch(() => {});
          } else {
            setVideoUrl(saved.url);
          }
        }
      } catch {}
    }

    if (!Capacitor.isNativePlatform()) return;
    let handle: { remove: () => void } | null = null;
    NativeFullscreen.addListener('urlVideoProgress', (prog) => {
      if (!prog?.cacheId) return;
      const cid = prog.cacheId;
      const now = Date.now();
      const bytes = typeof prog.downloadedBytes === 'number' ? prog.downloadedBytes : 0;
      const total = typeof prog.totalBytes === 'number' ? prog.totalBytes : 0;
      const pct = typeof prog.percent === 'number' ? prog.percent : 0;

      // Compute smoothed speed & ETA
      const prevSample = urlDownloadSpeedRef.current[cid];
      let speedBps = prevSample?.speedBps || 0;
      if (prevSample && now > prevSample.ts && bytes >= prevSample.bytes) {
        const dtSec = (now - prevSample.ts) / 1000;
        if (dtSec >= 0.25) {
          const instantSpeed = (bytes - prevSample.bytes) / dtSec;
          speedBps = speedBps > 0 ? speedBps * 0.6 + instantSpeed * 0.4 : instantSpeed;
          urlDownloadSpeedRef.current[cid] = { bytes, ts: now, speedBps };
        }
      } else {
        urlDownloadSpeedRef.current[cid] = { bytes, ts: now, speedBps: 0 };
      }
      const etaSeconds =
        speedBps > 0 && total > bytes ? (total - bytes) / speedBps : null;

      setUrlCacheMeta((prev) => {
        if (!prev || prev.cacheId !== cid) return prev;
        const status = (prog.status === 'completed' || prog.status === 'error' || prog.status === 'downloading')
          ? prog.status
          : prev.status;
        const next = {
          ...prev,
          percent: status === 'completed' ? 100 : pct,
          status,
          localPath: prog.path || prev.localPath,
          expiresAt: now + 24 * 60 * 60 * 1000
        };
        try { localStorage.setItem('afx_url_video_cache_v1', JSON.stringify(next)); } catch {}
        return next;
      });

      setUrlDownloadsList((prev) => {
        const idx = prev.findIndex((x) => x.cacheId === cid);
        if (idx === -1) return prev;
        const cur = prev[idx];
        const status = (prog.status === 'completed' || prog.status === 'error' || prog.status === 'downloading')
          ? prog.status
          : cur.status;
        const updated: UrlDownloadItem = {
          ...cur,
          percent: status === 'completed' ? 100 : (pct || cur.percent),
          downloadedBytes: bytes || cur.downloadedBytes,
          totalBytes: total || cur.totalBytes,
          speedBps: status === 'completed' ? 0 : speedBps,
          etaSeconds: status === 'completed' ? 0 : etaSeconds,
          status,
          localPath: prog.path || cur.localPath,
          proxyUrl: (prog as any).proxyUrl || cur.proxyUrl,
          updatedAt: now,
          expiresAt: now + 24 * 60 * 60 * 1000
        };
        const next = prev.map((x, i) => (i === idx ? updated : x));
        try { localStorage.setItem('afx_url_downloads_list_v1', JSON.stringify(next)); } catch {}
        return next;
      });

      if (typeof prog.percent === 'number') {
        setBufferedPercent(prog.status === 'completed' ? 100 : prog.percent);
      }
      if (prog.status === 'completed' && prog.path) {
        appToast('Video 100% downloaded & ready to Save!', 'success');
      }
    }).then((h) => { handle = h; }).catch(() => {});

    return () => {
      handle?.remove();
    };
  }, []);

  const handleSaveUrlVideo = async () => {
    const activeUrl = urlCacheMeta?.url || videoUrl;
    const activeName = urlCacheMeta?.fileName || videoFileName || 'video.mp4';
    if (!activeUrl) return;

    setIsSavingUrlVideo(true);
    try {
      if (Capacitor.isNativePlatform() && urlCacheMeta?.localPath && urlCacheMeta.status === 'completed') {
        const res = await NativeFullscreen.saveCachedVideoToDownloads({
          path: urlCacheMeta.localPath,
          fileName: activeName
        });
        if (res?.cancelled) return;
        appToast(`Saved "${activeName}" to selected folder!`, 'success');
      } else {
        const a = document.createElement('a');
        a.href = activeUrl;
        a.download = activeName;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        appToast(`Downloading "${activeName}"...`, 'success');
      }
    } catch (err: any) {
      appToast(`Save failed: ${err?.message || 'Could not save video'}`, 'error');
    } finally {
      setIsSavingUrlVideo(false);
    }
  };

  const updateBufferedProgress = useCallback((video: HTMLVideoElement | null) => {
    if (!video) return;
    const dur = video.duration;
    if (!dur || !Number.isFinite(dur) || dur <= 0 || video.buffered.length === 0) {
      setBufferedPercent(0);
      return;
    }
    let maxEnd = 0;
    for (let i = 0; i < video.buffered.length; i++) {
      if (video.buffered.start(i) <= video.currentTime + 1 && video.buffered.end(i) > maxEnd) {
        maxEnd = video.buffered.end(i);
      }
    }
    if (maxEnd === 0) {
      maxEnd = video.buffered.end(video.buffered.length - 1);
    }
    setBufferedPercent(Math.min(100, Math.max(0, (maxEnd / dur) * 100)));
  }, []);

  const handleLoadVideoFromUrl = async (e?: React.FormEvent, overrideRawUrl?: string) => {
    e?.preventDefault();
    const raw = (overrideRawUrl ?? videoUrlInput).trim();
    if (!raw || !/^https?:\/\//i.test(raw)) {
      appToast('Please enter a valid http:// or https:// video URL.', 'error');
      return;
    }

    setIsResolvingVideoUrl(true);
    setIsNativeExoActive(false);
    let finalUrl = raw;
    try {
      // If user pasted a Telegram File-to-Link /watch/ HTML page, try extracting the direct stream URL
      if (/\/watch\//i.test(raw)) {
        try {
          let html = '';
          if (Capacitor.isNativePlatform()) {
            const res = await CapacitorHttp.get({ url: raw, responseType: 'text' });
            html = typeof res.data === 'string' ? res.data : '';
          } else {
            const res = await fetch(raw);
            if (res.ok) html = await res.text();
          }
          const srcMatch = html.match(/<(?:video|source)[^>]+src=["']([^"']+)["']/i)
            || html.match(/videoUrl\s*:\s*["']([^"']+)["']/i)
            || html.match(/href=["']([^"']*\/(?:dl|download)\/[^"']+)["']/i);
          if (srcMatch?.[1]) {
            finalUrl = new URL(srcMatch[1], raw).toString();
          } else {
            finalUrl = raw.replace(/\/watch\//i, '/');
          }
        } catch {
          finalUrl = raw.replace(/\/watch\//i, '/');
        }
      }

      const urlPath = (() => {
        try { return new URL(finalUrl).pathname; } catch { return finalUrl; }
      })();
      const derivedName = decodeURIComponent(urlPath.split('/').pop() || 'online_video.mp4') || 'online_video.mp4';
      const cacheId = `url_${Date.now()}`;
      const expiresAt = Date.now() + 24 * 60 * 60 * 1000;

      setVideoFile(null);
      setVideoFileName(derivedName);
      setFfmpegWavePeaks(null);
      setBufferedPercent(0);
      setIsVideoUrlModalOpen(false);
      setVideoUrlInput('');
      setCurrentView('editor');

      let initialPlayable = finalUrl;
      let initialPath: string | undefined;
      let initialProxyUrl: string | undefined;
      let initialPercent = 0;
      let initialDownloadedBytes = 0;
      let initialTotalBytes = 0;
      let initialStatus: 'downloading' | 'completed' = 'downloading';

      if (Capacitor.isNativePlatform()) {
        try {
          const res = await NativeFullscreen.startUrlVideoCache({
            url: finalUrl,
            fileName: derivedName,
            cacheId
          });
          if (res?.proxyUrl) {
            initialPlayable = res.proxyUrl;
            initialProxyUrl = res.proxyUrl;
          }
          if (res?.path) initialPath = res.path;
          if (typeof res?.percent === 'number') initialPercent = res.percent;
          if (typeof res?.downloadedBytes === 'number') initialDownloadedBytes = res.downloadedBytes;
          if (typeof res?.totalBytes === 'number') initialTotalBytes = res.totalBytes;
          if (res?.status === 'completed') initialStatus = 'completed';
        } catch {}
      }

      setVideoUrl(initialPlayable);
      setBufferedPercent(initialPercent);
      persistUrlCacheMeta({
        cacheId,
        url: finalUrl,
        fileName: derivedName,
        percent: initialPercent,
        status: initialStatus,
        localPath: initialPath,
        expiresAt
      });
      upsertUrlDownloadItem({
        cacheId,
        url: finalUrl,
        fileName: derivedName,
        percent: initialPercent,
        downloadedBytes: initialDownloadedBytes,
        totalBytes: initialTotalBytes,
        status: initialStatus,
        localPath: initialPath,
        proxyUrl: initialProxyUrl,
        updatedAt: Date.now(),
        expiresAt
      });

      appToast(`Video URL loaded: ${derivedName}`, 'success');
    } finally {
      setIsResolvingVideoUrl(false);
    }
  };

  const openVideoPicker = useCallback(() => {
    if (Capacitor.isNativePlatform()) {
      setIsVideoLibraryOpen(true);
    } else {
      videoInputRef.current?.click();
    }
  }, []);

  const [linkedVideosMap, setLinkedVideosMap] = useState<Record<string, { projectId: string; videoName: string; videoPath?: string; contentUri?: string; hasBlob?: boolean; thumbnail?: string; updatedAt: number }>>(() => {
    try {
      const raw = localStorage.getItem('afx_linked_project_videos_v1');
      const list = raw ? JSON.parse(raw) : [];
      const map: Record<string, any> = {};
      if (Array.isArray(list)) {
        for (const item of list) {
          if (item?.projectId) map[item.projectId] = item;
        }
      }
      return map;
    } catch {
      return {};
    }
  });
  const pendingVideoLinkRef = useRef<{ videoName: string; videoPath?: string; contentUri?: string; fileBlob?: File | null } | null>(null);

  const saveLinkedVideoForProject = useCallback(async (
    projId: string,
    info: { videoName: string; videoPath?: string; contentUri?: string; fileBlob?: File | null; thumbnail?: string }
  ) => {
    if (!projId || !info.videoName) return;
    try {
      const raw = localStorage.getItem('afx_linked_project_videos_v1');
      const list: Array<{ projectId: string; videoName: string; videoPath?: string; contentUri?: string; hasBlob?: boolean; thumbnail?: string; updatedAt: number }> =
        raw ? JSON.parse(raw) : [];
      const prevEntry = Array.isArray(list) ? list.find((x) => x.projectId === projId) : undefined;
      const filtered = Array.isArray(list) ? list.filter((x) => x.projectId !== projId) : [];

      const willStoreBlob = Boolean(info.fileBlob && info.fileBlob.size <= 350 * 1024 * 1024);
      const nextEntry = {
        projectId: projId,
        videoName: info.videoName,
        videoPath: info.videoPath ?? prevEntry?.videoPath ?? '',
        contentUri: info.contentUri ?? prevEntry?.contentUri ?? '',
        hasBlob: willStoreBlob || (prevEntry?.hasBlob ?? false),
        thumbnail: info.thumbnail ?? prevEntry?.thumbnail ?? '',
        updatedAt: Date.now()
      };

      const updated = [nextEntry, ...filtered];
      const kept = updated.slice(0, 12);
      const evicted = updated.slice(12);
      for (const old of evicted) {
        if (old?.projectId) {
          del(`afx_proj_video_blob_${old.projectId}`).catch(() => {});
        }
      }

      // Persist synchronously first so immediate onLoadedData/onCanPlay thumbnail capture always finds the entry
      localStorage.setItem('afx_linked_project_videos_v1', JSON.stringify(kept));
      const nextMap: Record<string, typeof nextEntry> = {};
      for (const item of kept) nextMap[item.projectId] = item;
      setLinkedVideosMap(nextMap);

      if (willStoreBlob && info.fileBlob) {
        try {
          await idbSet(`afx_proj_video_blob_${projId}`, info.fileBlob);
        } catch {
          // Ignore IDB quota errors
        }
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const captureAndSaveVideoThumb = useCallback((videoEl: HTMLVideoElement, projId: string | null) => {
    if (!projId || !videoEl || !videoEl.videoWidth || !videoEl.videoHeight) return;
    try {
      const w = 160;
      const h = 96;
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const vw = videoEl.videoWidth;
      const vh = videoEl.videoHeight;
      const scale = Math.max(w / vw, h / vh);
      const dw = vw * scale;
      const dh = vh * scale;
      ctx.drawImage(videoEl, (w - dw) / 2, (h - dh) / 2, dw, dh);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.72);
      if (!dataUrl || dataUrl.length < 100) return;

      const raw = localStorage.getItem('afx_linked_project_videos_v1');
      const list = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(list)) return;
      const idx = list.findIndex((x: any) => x?.projectId === projId);
      if (idx === -1) return;
      list[idx] = { ...list[idx], thumbnail: dataUrl };
      localStorage.setItem('afx_linked_project_videos_v1', JSON.stringify(list));
      setLinkedVideosMap((prev) => ({
        ...prev,
        [projId]: { ...(prev[projId] || list[idx]), thumbnail: dataUrl }
      }));
    } catch {
      // Ignore tainted canvas or storage errors
    }
  }, []);

  const handleSelectDeviceVideo = useCallback((video: DeviceVideoItem) => {
    const playableUrl = video.path ? Capacitor.convertFileSrc(video.path) : video.contentUri;
    setIsNativeExoActive(false);
    setVideoUrl(playableUrl);
    setVideoFile(null);
    setVideoFileName(video.name);
    setFfmpegWavePeaks(null);
    setIsVideoLibraryOpen(false);
    setCurrentView('editor');
    const info = {
      videoName: video.name,
      videoPath: video.path,
      contentUri: video.contentUri
    };
    if (activeProjectId) {
      void saveLinkedVideoForProject(activeProjectId, info);
    } else {
      pendingVideoLinkRef.current = info;
    }
    appToast(`Video loaded: ${video.name}`, 'success');
  }, [activeProjectId, saveLinkedVideoForProject]);

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    const handleSharedPayload = (payload: { name?: string; path?: string; contentUri?: string; isRemoteUrl?: boolean } | null | undefined) => {
      if (!payload || (!payload.path && !payload.contentUri)) return;
      if (payload.isRemoteUrl || (payload.contentUri && /^https?:\/\//i.test(payload.contentUri) && !payload.path)) {
        void handleLoadVideoFromUrl(undefined, payload.contentUri);
        return;
      }
      handleSelectDeviceVideo({
        id: `shared_${Date.now()}`,
        name: payload.name || 'shared_video.mp4',
        path: payload.path || '',
        contentUri: payload.contentUri || '',
        folderId: 'shared',
        folderName: 'Shared',
        size: 0,
        durationMs: 0,
        width: 0,
        height: 0,
        dateModified: Date.now()
      });
    };

    NativeFullscreen.getPendingSharedVideo()
      .then((res) => {
        if (res?.hasVideo) {
          handleSharedPayload(res);
        }
      })
      .catch(() => {});

    const onNativeSharedVideo = (ev: Event) => {
      const detail = (ev as CustomEvent)?.detail;
      const parsed = typeof detail === 'string' ? (() => { try { return JSON.parse(detail); } catch { return null; } })() : detail;
      if (parsed && (parsed.path || parsed.contentUri)) {
        NativeFullscreen.getPendingSharedVideo().catch(() => {});
        handleSharedPayload(parsed);
      }
    };

    window.addEventListener('nativeSharedVideo', onNativeSharedVideo);
    return () => {
      window.removeEventListener('nativeSharedVideo', onNativeSharedVideo);
    };
  }, [handleSelectDeviceVideo]);

  const [globalPresets, setGlobalPresets] = useState<{ styles: ASSStyle[], lines: Subtitle[] } | null>(null);

  useEffect(() => {
    import('./lib/globalPresets').then(({ getGlobalPresets }) => {
      getGlobalPresets().then(presets => {
        setGlobalPresets(presets);
        // If the user hasn't loaded a project and hasn't made edits to the scratchpad, inject the now loaded global defaults
        setSubtitles(prev => {
          // If the current subtitles are EXACTLY the default initialized ones, it is safe to overwrite them.
          if (prev === defaultAfx.subtitles || (prev.length === defaultAfx.subtitles.length && prev.every((sub, i) => sub.text === defaultAfx.subtitles[i].text))) {
            const defaultAfxWithPresets = injectAfxDefaults('', [], [], presets);
            
            setTimeout(() => {
              setAssStyles(defaultAfxWithPresets.styles);
              setAssStylesList(defaultAfxWithPresets.stylesList);
              setHistory([defaultAfxWithPresets.subtitles]);
              
              setPlayResX(presets.playResX || 1280);
              setPlayResY(presets.playResY || 720);
              setLayoutResX(presets.playResX || 1280);
              setLayoutResY(presets.playResY || 720);
            }, 0);
            
            return defaultAfxWithPresets.subtitles;
          }
          return prev;
        });
      });
    });
  }, []);

  // --- Keyboard Shortcuts ---
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const activeTag = document.activeElement?.tagName?.toLowerCase();
      if (activeTag === 'input' || activeTag === 'textarea' || activeTag === 'select') {
        if (e.altKey && e.key && e.key.toLowerCase() === 'c' && editingIndex !== null) {
          e.preventDefault();
          updateSubtitle(editingIndex, { end: smoothTime });
        }
        return;
      }

      if (e.key === 'Enter') {
        e.preventDefault();
        const nextSubIdx = subtitles.findIndex(s => s.start >= currentTime);
        if (nextSubIdx !== -1) {
          setEditingIndex(nextSubIdx);
        } else if (subtitles.length > 0) {
          setEditingIndex(subtitles.length - 1);
        }
      }

      if (e.ctrlKey && e.code === 'Space') {
         e.preventDefault();
         const currentSub = subtitles.find(s => smoothTime >= s.start && smoothTime <= s.end);
         if (currentSub) {
            seek(currentSub.start);
            setIsPlaying(true);
            if (videoRef.current) {
               videoRef.current.play().catch(e => console.warn(e));
            }
         }
         return;
      }

      // Official Aegisub customizable hotkey lookup (Default + Always contexts)
      if (!isAegisubSuiteOpen) {
        const keyCombo = eventToAegisubKey(e);
        if (keyCombo) {
          const contexts = [aegisubHotkeys.Default || {}, aegisubHotkeys.Always || {}];
          for (const ctxMap of contexts) {
            const match = Object.entries(ctxMap).find(([, keys]) => Array.isArray(keys) && keys.includes(keyCombo));
            if (match && executeAegisubCommand(match[0])) {
              e.preventDefault();
              return;
            }
          }
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentTime, smoothTime, subtitles, editingIndex, aegisubHotkeys, isAegisubSuiteOpen]);

  const executeAegisubCommand = (cmd: string): boolean => {
    switch (cmd) {
      case 'edit/undo':
        undo();
        return true;
      case 'edit/redo':
        redo();
        return true;
      case 'edit/find_replace':
      case 'subtitle/find':
        setIsBatchEditorOpen(true);
        return true;
      case 'subtitle/open':
        fileInputRef.current?.click();
        return true;
      case 'time/shift':
        setShowTimeShiftModal(true);
        return true;
      case 'tool/resampleres':
      case 'tool/export':
      case 'app/options':
        setAegisubSuiteInitialTab(cmd === 'tool/resampleres' ? 'resample' : cmd === 'tool/export' ? 'formats' : 'hotkeys');
        setIsAegisubSuiteOpen(true);
        return true;
      case 'subtitle/spellcheck':
        setAegisubSuiteInitialTab('spellcheck');
        setIsAegisubSuiteOpen(true);
        return true;
      case 'tool/style/manager':
        if (assStylesList.length > 0) setEditingStyleIndex(0);
        return assStylesList.length > 0;
      case 'tool/assdraw':
      case 'video/tool/vector_clip':
      case 'video/tool/clip':
      case 'video/tool/drag':
      case 'video/tool/rotate/z':
      case 'video/tool/rotate/xy':
      case 'video/tool/scale':
      case 'video/tool/cross':
        setIsGeometryModalOpen(true);
        return true;
      case 'am/meta':
        setIsAutomationModalOpen(true);
        return true;
      case 'subtitle/properties':
        setIsAssCodeModalOpen(true);
        return true;
      case 'time/snap/start_video':
        if (editingIndex !== null) {
          updateSubtitle(editingIndex, { start: smoothTime });
          return true;
        }
        return false;
      case 'time/snap/end_video':
        if (editingIndex !== null) {
          updateSubtitle(editingIndex, { end: smoothTime });
          return true;
        }
        return false;
      case 'video/jump/start':
        if (editingIndex !== null && subtitles[editingIndex]) {
          seek(subtitles[editingIndex].start);
          return true;
        }
        return false;
      case 'video/jump/end':
        if (editingIndex !== null && subtitles[editingIndex]) {
          seek(subtitles[editingIndex].end);
          return true;
        }
        return false;
      case 'video/play':
      case 'audio/play/selection':
        if (videoRef.current) {
          if (videoRef.current.paused) {
            videoRef.current.play().catch(() => {});
            setIsPlaying(true);
          } else {
            videoRef.current.pause();
            setIsPlaying(false);
          }
          return true;
        }
        return false;
      case 'video/play/line':
      case 'audio/play/line':
        if (editingIndex !== null && subtitles[editingIndex] && videoRef.current) {
          seek(subtitles[editingIndex].start);
          videoRef.current.play().catch(() => {});
          setIsPlaying(true);
          return true;
        }
        return false;
      case 'audio/stop':
        if (videoRef.current) {
          videoRef.current.pause();
          setIsPlaying(false);
          return true;
        }
        return false;
      case 'edit/line/delete':
        if (editingIndex !== null) {
          deleteSubtitle(editingIndex);
          return true;
        }
        return false;
      case 'edit/line/duplicate/shift':
        if (editingIndex !== null && subtitles[editingIndex]) {
          const orig = subtitles[editingIndex];
          const dur = Math.max(0.5, orig.end - orig.start);
          const dup: Subtitle = {
            ...orig,
            id: `dup_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            index: editingIndex + 2,
            start: orig.end,
            end: orig.end + dur,
          };
          const next = [...subtitles];
          next.splice(editingIndex + 1, 0, dup);
          const reindexed = next.map((s, i) => ({ ...s, index: i + 1 }));
          setSubtitles(reindexed);
          pushToHistory(reindexed);
          setEditingIndex(editingIndex + 1);
          return true;
        }
        return false;
      default:
        return false;
    }
  };

  const handleApplyAnimeTone = async (targetTone: AnimeTone, applyToAll: boolean) => {
    try {
      if (applyToAll) {
        const updatedSubs = await Promise.all(
          subtitles.map(async (sub) => {
            const converted = await convertTextToneWithAI(sub.text, targetTone);
            return { ...sub, text: converted };
          })
        );
        setSubtitles(updatedSubs);
        pushToHistory(updatedSubs);
      } else {
        const targetIdx = editingIndex !== null ? editingIndex : 0;
        if (targetIdx >= 0 && targetIdx < subtitles.length) {
          const sub = subtitles[targetIdx];
          const converted = await convertTextToneWithAI(sub.text, targetTone);
          const updatedSubs = [...subtitles];
          updatedSubs[targetIdx] = { ...sub, text: converted };
          setSubtitles(updatedSubs);
          pushToHistory(updatedSubs);
        }
      }
    } catch (err) {
      console.error("Tone conversion error:", err);
    }
  };

  useEffect(() => {
    get('afx_projects').then((data) => {
      if (data) {
        setProjects(data);
      }
    });
  }, []);

  // Helper to persist multi-track reference data to IndexedDB
  const persistReferenceTracks = useCallback((
    tracks: ReferenceTrack[],
    activeId: string | null,
    matchMode: ReferenceMatchMode
  ) => {
    if (!activeProjectId) return;
    if (tracks.length === 0) {
      void del(`afx_project_ref_${activeProjectId}`);
      return;
    }
    void idbSet(`afx_project_ref_${activeProjectId}`, {
      tracks,
      activeTrackId: activeId,
      matchMode,
    });
  }, [activeProjectId]);

  const activeReferenceTrack = useMemo(
    () =>
      referenceTracks.find((t) => t.id === activeReferenceTrackId) ||
      referenceTracks[0] ||
      null,
    [referenceTracks, activeReferenceTrackId]
  );

  // Load saved reference subtitle tracks for the active project from IndexedDB
  useEffect(() => {
    let cancelled = false;
    if (!activeProjectId) {
      setReferenceTracks([]);
      setActiveReferenceTrackId(null);
      return;
    }
    get(`afx_project_ref_${activeProjectId}`)
      .then((refData: any) => {
        if (cancelled) return;
        if (refData && Array.isArray(refData.tracks)) {
          const validTracks = refData.tracks.filter(
            (t: any) => t && Array.isArray(t.subtitles) && t.subtitles.length > 0
          ) as ReferenceTrack[];
          setReferenceTracks(validTracks);
          setActiveReferenceTrackId(
            validTracks.some((t) => t.id === refData.activeTrackId)
              ? refData.activeTrackId
              : validTracks[0]?.id || null
          );
          if (refData.matchMode === 'index' || refData.matchMode === 'time') {
            setReferenceMatchMode(refData.matchMode);
          }
        } else if (refData && Array.isArray(refData.subtitles) && refData.subtitles.length > 0) {
          // Seamless migration from legacy single-track storage
          const fileName = typeof refData.fileName === 'string' ? refData.fileName : 'Reference Track';
          const migrated: ReferenceTrack = {
            id: `ref_${Date.now()}`,
            label: detectReferenceLabel(fileName, 0),
            fileName,
            subtitles: refData.subtitles,
          };
          setReferenceTracks([migrated]);
          setActiveReferenceTrackId(migrated.id);
          if (refData.matchMode === 'index' || refData.matchMode === 'time') {
            setReferenceMatchMode(refData.matchMode);
          }
        } else {
          setReferenceTracks([]);
          setActiveReferenceTrackId(null);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setReferenceTracks([]);
          setActiveReferenceTrackId(null);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [activeProjectId]);

  const showCompareFeedback = useCallback((type: 'success' | 'error', message: string) => {
    setCompareNotice({ type, message });
    setTimeout(() => {
      setCompareNotice((prev) => (prev?.message === message ? null : prev));
    }, 4500);
  }, []);

  const handleUploadReferenceFile = useCallback((file: File) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const content = String(event.target?.result || '');
      const parsedRefSubs = parseAnySubtitleFile(content, file.name);
      if (!parsedRefSubs.length) {
        showCompareFeedback('error', 'Is file mein koi valid subtitle lines nahi mili (.ass, .srt ya .vtt upload karein).');
        return;
      }
      setReferenceTracks((prev) => {
        const label = detectReferenceLabel(file.name, prev.length);
        const newTrack: ReferenceTrack = {
          id: `ref_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          label,
          fileName: file.name,
          subtitles: parsedRefSubs,
        };
        const nextTracks = [...prev, newTrack];
        setActiveReferenceTrackId(newTrack.id);
        persistReferenceTracks(nextTracks, newTrack.id, referenceMatchMode);
        showCompareFeedback('success', `Extra track added: [${label}] ${file.name} (${parsedRefSubs.length} lines)`);
        return nextTracks;
      });
    };
    reader.readAsText(file);
  }, [persistReferenceTracks, referenceMatchMode, showCompareFeedback]);

  const handleSelectActiveReferenceTrack = useCallback((trackId: string) => {
    setActiveReferenceTrackId(trackId);
    persistReferenceTracks(referenceTracks, trackId, referenceMatchMode);
  }, [persistReferenceTracks, referenceTracks, referenceMatchMode]);

  const handleRenameReferenceTrack = useCallback((trackId: string, newLabel: string) => {
    const clean = newLabel.trim().toUpperCase();
    if (!clean) return;
    setReferenceTracks((prev) => {
      const nextTracks = prev.map((t) => (t.id === trackId ? { ...t, label: clean } : t));
      persistReferenceTracks(nextTracks, activeReferenceTrackId, referenceMatchMode);
      return nextTracks;
    });
  }, [persistReferenceTracks, activeReferenceTrackId, referenceMatchMode]);

  const handleRemoveReferenceTrack = useCallback((trackId: string) => {
    setReferenceTracks((prev) => {
      const nextTracks = prev.filter((t) => t.id !== trackId);
      const nextActiveId =
        activeReferenceTrackId === trackId
          ? nextTracks[0]?.id || null
          : activeReferenceTrackId;
      setActiveReferenceTrackId(nextActiveId);
      persistReferenceTracks(nextTracks, nextActiveId, referenceMatchMode);
      return nextTracks;
    });
    showCompareFeedback('success', 'Extra track hata diya gaya.');
  }, [persistReferenceTracks, activeReferenceTrackId, referenceMatchMode, showCompareFeedback]);

  const handleClearReferenceFile = useCallback(() => {
    setReferenceTracks([]);
    setActiveReferenceTrackId(null);
    persistReferenceTracks([], null, referenceMatchMode);
    showCompareFeedback('success', 'Sabhi extra tracks hata diye gaye.');
  }, [persistReferenceTracks, referenceMatchMode, showCompareFeedback]);

  const handleChangeReferenceMatchMode = useCallback((mode: ReferenceMatchMode) => {
    setReferenceMatchMode(mode);
    if (referenceTracks.length > 0) {
      persistReferenceTracks(referenceTracks, activeReferenceTrackId, mode);
    }
  }, [persistReferenceTracks, referenceTracks, activeReferenceTrackId]);

  const activeReferenceOverlayText = useMemo(() => {
    if (!showVideoRefOverlay) return '';
    if (!dualPaneMode && !activeReferenceTrack) return '';

    if (activeReferenceTrack && activeReferenceTrack.subtitles.length > 0) {
      const refSubs = activeReferenceTrack.subtitles;
      const selectedActiveSub =
        editingIndex !== null &&
        subtitles[editingIndex] &&
        smoothTime >= subtitles[editingIndex].start &&
        smoothTime <= subtitles[editingIndex].end
          ? { sub: subtitles[editingIndex], idx: editingIndex }
          : null;

      const fallbackActiveIdx = subtitles.findIndex(
        (s) => smoothTime >= s.start && smoothTime <= s.end
      );
      const target =
        selectedActiveSub ||
        (fallbackActiveIdx !== -1
          ? { sub: subtitles[fallbackActiveIdx], idx: fallbackActiveIdx }
          : null);

      if (target) {
        const matched = findMatchingReferenceSubtitle(
          target.sub,
          target.idx,
          refSubs,
          referenceMatchMode
        );
        const cleanMatched = stripASSTags(matched.text);
        if (cleanMatched) return cleanMatched;
      }

      const activeRefs = refSubs.filter(
        (r) =>
          smoothTime >= r.start &&
          smoothTime <= r.end &&
          r.text &&
          !/\\p[1-9]\b/.test(r.text) &&
          stripASSTags(r.text).length > 0
      );
      if (activeRefs.length === 0) return '';
      const bestRef =
        activeRefs.find((r) => {
          const st = (r.style || '').toLowerCase();
          return st.includes('default') || st.includes('dialog') || st.includes('main');
        }) || activeRefs[0];
      return stripASSTags(bestRef.text);
    }

    const activeSourceSub =
      (editingIndex !== null &&
      subtitles[editingIndex] &&
      smoothTime >= subtitles[editingIndex].start &&
      smoothTime <= subtitles[editingIndex].end &&
      subtitles[editingIndex].sourceText
        ? subtitles[editingIndex]
        : null) ||
      subtitles.find((s) => smoothTime >= s.start && smoothTime <= s.end && s.sourceText);

    if (!activeSourceSub?.sourceText) return '';
    const cleanSrc = stripASSTags(activeSourceSub.sourceText);
    const cleanCurr = stripASSTags(activeSourceSub.text || '');
    return cleanSrc && cleanSrc !== cleanCurr ? cleanSrc : '';
  }, [showVideoRefOverlay, dualPaneMode, activeReferenceTrack, referenceMatchMode, subtitles, editingIndex, smoothTime]);

  useEffect(() => {
    if (!activeProjectId) return;
    
    let currentProjName = 'Subtitle Project';

    setProjects(current => {
      let updated = false;
      const newProjs = current.map(p => {
        if (p.id === activeProjectId) {
          currentProjName = p.name || 'Subtitle Project';
          if (p.subtitleCount === subtitles.length && p.readyCount === subtitles.length) {
            return p;
          }
          updated = true;
          return {
            ...p,
            lastModified: Date.now(),
            subtitleCount: subtitles.length,
            readyCount: subtitles.length
          };
        }
        return p;
      });
      if (updated) {
        idbSet('afx_projects', newProjs);
        return newProjs;
      }
      return current;
    });

    const projectData = {
      id: activeProjectId,
      assHeader,
      assStyles,
      assStylesList,
      playResX,
      playResY,
      layoutResX,
      layoutResY,
      wrapStyle,
      subtitles
    };
    idbSet(`afx_project_${activeProjectId}`, projectData);

    const targetProjectMeta = projectsRef.current.find(p => p.id === activeProjectId);
    const projName = targetProjectMeta?.name || currentProjName;

    // Debounced Cloud auto-sync (10s) to avoid burning daily Firestore write quota on every keystroke/drag
    if (cloudSyncDebounceRef.current) {
      clearTimeout(cloudSyncDebounceRef.current);
      cloudSyncDebounceRef.current = null;
    }

    if ((customUser || firebaseUser) && !isWriteQuotaExceeded()) {
      const contentSig = buildCloudSyncSig(activeProjectId, subtitles, assStyles, assHeader, playResX, playResY);
      if (lastCloudSyncSigRef.current === contentSig) {
        return;
      }

      cloudSyncDebounceRef.current = setTimeout(() => {
        if (isWriteQuotaExceeded()) return;
        lastCloudSyncSigRef.current = contentSig;

        if (customUser) {
          saveProjectToCloud(customUser.username, {
            id: activeProjectId,
            name: projName,
            lastModified: Date.now(),
            subtitleCount: subtitles.length,
            readyCount: subtitles.length
          }, projectData);
        } else if (firebaseUser) {
          const cloudDocRef = doc(db, 'users', firebaseUser.uid, 'projects', activeProjectId);
          void safeFirestoreWrite(
            () =>
              setDoc(
                cloudDocRef,
                {
                  id: activeProjectId,
                  name: projName,
                  lastModified: Date.now(),
                  subtitleCount: subtitles.length,
                  readyCount: subtitles.length,
                  ...projectData
                },
                { merge: true }
              ),
            OperationType.WRITE,
            `users/${firebaseUser.uid}/projects/${activeProjectId}`,
            4500
          );
        }
      }, 10000);
    }

    return () => {
      if (cloudSyncDebounceRef.current) {
        clearTimeout(cloudSyncDebounceRef.current);
        cloudSyncDebounceRef.current = null;
      }
    };
  }, [activeProjectId, subtitles, assHeader, assStyles, assStylesList, playResX, playResY, layoutResX, layoutResY, wrapStyle, firebaseUser, customUser, buildCloudSyncSig]);


  // --- Font Manager States ---
  const [fontPreviewText, setFontPreviewText] = useState('The quick brown fox jumps over the lazy dog');
  const [fontPreviewBold, setFontPreviewBold] = useState(false);
  const [fontPreviewItalic, setFontPreviewItalic] = useState(false);
  const [fontPreviewSize, setFontPreviewSize] = useState(24);
  const [fontSearchQuery, setFontSearchQuery] = useState('');
  const [dialogueSearchQuery, setDialogueSearchQuery] = useState('');

  const [showTimeShiftModal, setShowTimeShiftModal] = useState(false);
  const [showScpModal, setShowScpModal] = useState(false);
  const [showTReplaceModal, setShowTReplaceModal] = useState(false);

  // Raw Editor State
  const [projectToEditRaw, setProjectToEditRaw] = useState<string | null>(null);
  const [rawProjectEditorContent, setRawProjectEditorContent] = useState('');

  // --- Refs ---
  const videoRef = useRef<HTMLVideoElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const fontInputRef = useRef<HTMLInputElement>(null);
  const fontDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (fontDropdownRef.current && !fontDropdownRef.current.contains(event.target as Node)) {
        setIsFontDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const [scrollAnchorIdx, setScrollAnchorIdx] = useState<number | null>(null);
  const pendingProjectResumeIdxRef = useRef<number | null>(null);
  const cardScrollSaveTimerRef = useRef<number | null>(null);

  const getSavedProjectLine = useCallback((projId: string): number | null => {
    try {
      const raw = localStorage.getItem('afx_last_line_by_project_v1');
      if (!raw) return null;
      const map = JSON.parse(raw);
      const val = map?.[projId];
      return typeof val === 'number' && Number.isFinite(val) && val >= 0 ? val : null;
    } catch {
      return null;
    }
  }, []);

  const saveProjectLine = useCallback((projId: string, idx: number) => {
    if (!projId || idx < 0 || !Number.isFinite(idx)) return;
    try {
      const raw = localStorage.getItem('afx_last_line_by_project_v1');
      const map = raw ? JSON.parse(raw) : {};
      map[projId] = idx;
      localStorage.setItem('afx_last_line_by_project_v1', JSON.stringify(map));
    } catch {
      // Ignore storage errors
    }
  }, []);
  const [autoFollowActiveLine, setAutoFollowActiveLine] = useState<boolean>(() => {
    try {
      return localStorage.getItem('afx_auto_follow_active_line') === '1';
    } catch {
      return false;
    }
  });
  const lastFollowedCardIdxRef = useRef<number>(-1);
  const [ignoredFollowLineIds, setIgnoredFollowLineIds] = useState<Record<string, boolean>>(() => {
    try {
      const raw = localStorage.getItem('afx_ignored_follow_lines_v1');
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });
  const [ignoredFollowStyles, setIgnoredFollowStyles] = useState<Record<string, boolean>>(() => {
    try {
      const raw = localStorage.getItem('afx_ignored_follow_styles_v1');
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });
  const [isFollowFilterModalOpen, setIsFollowFilterModalOpen] = useState(false);
  const [followFilterSearch, setFollowFilterSearch] = useState('');

  useEffect(() => {
    try { localStorage.setItem('afx_ignored_follow_lines_v1', JSON.stringify(ignoredFollowLineIds)); } catch {}
  }, [ignoredFollowLineIds]);

  useEffect(() => {
    try { localStorage.setItem('afx_ignored_follow_styles_v1', JSON.stringify(ignoredFollowStyles)); } catch {}
  }, [ignoredFollowStyles]);

  const isLineIgnoredForFollow = useCallback((sub: Subtitle) => {
    return !!(ignoredFollowLineIds[sub.id] || (sub.style && ignoredFollowStyles[sub.style]));
  }, [ignoredFollowLineIds, ignoredFollowStyles]);

  const activePlayingCardIdx = useMemo(
    () => subtitles.findIndex((s) => !isLineIgnoredForFollow(s) && smoothTime >= s.start && smoothTime <= s.end),
    [subtitles, smoothTime, isLineIgnoredForFollow]
  );
  const currentViewSubMode = isTimelineMode
    ? 'timeline'
    : dualPaneMode
      ? 'dual'
      : isAegisubGridMode
        ? 'grid'
        : 'cards';
  const prevViewSubModeRef = useRef(currentViewSubMode);

  const captureVisibleCardIndex = useCallback((): number | null => {
    const container = listRef.current;
    if (!container) return editingIndex;
    const cTop = container.offsetTop;
    const sTop = container.scrollTop;
    const cHeight = container.clientHeight;
    if (editingIndex !== null) {
      const selectedEl = container.querySelector(`[data-sub-idx="${editingIndex}"]`) as HTMLElement | null;
      if (selectedEl) {
        const relTop = selectedEl.offsetTop - cTop;
        if (relTop + selectedEl.offsetHeight > sTop && relTop < sTop + cHeight) {
          return editingIndex;
        }
      }
    }
    const rows = container.querySelectorAll<HTMLElement>('[data-sub-idx]');
    for (let i = 0; i < rows.length; i++) {
      const el = rows[i];
      if ((el.offsetTop - cTop) + el.offsetHeight > sTop + 16) {
        const idxAttr = el.getAttribute('data-sub-idx');
        if (idxAttr !== null) {
          const parsed = parseInt(idxAttr, 10);
          if (!Number.isNaN(parsed)) return parsed;
        }
        break;
      }
    }
    return editingIndex;
  }, [editingIndex]);

  useEffect(() => {
    if (!activeProjectId) return;
    const idxToSave = editingIndex ?? scrollAnchorIdx;
    if (idxToSave !== null && idxToSave >= 0) {
      saveProjectLine(activeProjectId, idxToSave);
    }
  }, [activeProjectId, editingIndex, scrollAnchorIdx, saveProjectLine]);

  useEffect(() => {
    if (currentView !== 'editor') return;
    const resumeIdx = pendingProjectResumeIdxRef.current;
    if (resumeIdx === null) return;
    pendingProjectResumeIdxRef.current = null;
    if (currentViewSubMode !== 'cards') return;
    requestAnimationFrame(() => {
      const container = listRef.current;
      if (!container) return;
      const rowEl = container.querySelector(`[data-sub-idx="${resumeIdx}"]`) as HTMLElement | null;
      if (rowEl) {
        container.scrollTop = Math.max(0, rowEl.offsetTop - container.offsetTop - 8);
      }
    });
  }, [currentView, currentViewSubMode, subtitles.length]);

  useEffect(() => {
    if (currentViewSubMode !== 'cards' || !autoFollowActiveLine || activePlayingCardIdx < 0) return;
    if (!isPlaying && lastFollowedCardIdxRef.current === activePlayingCardIdx) return;
    if (lastFollowedCardIdxRef.current === activePlayingCardIdx) return;
    lastFollowedCardIdxRef.current = activePlayingCardIdx;
    const container = listRef.current;
    if (!container) return;
    const rowEl = container.querySelector(`[data-sub-idx="${activePlayingCardIdx}"]`) as HTMLElement | null;
    if (rowEl) {
      const targetTop = Math.max(
        0,
        (rowEl.offsetTop - container.offsetTop) - (container.clientHeight / 2) + (rowEl.offsetHeight / 2)
      );
      container.scrollTo({ top: targetTop, behavior: 'smooth' });
    }
  }, [currentViewSubMode, autoFollowActiveLine, activePlayingCardIdx, isPlaying]);

  useEffect(() => {
    const prevMode = prevViewSubModeRef.current;
    prevViewSubModeRef.current = currentViewSubMode;
    if (prevMode !== 'cards' && currentViewSubMode === 'cards') {
      const targetIdx = scrollAnchorIdx ?? editingIndex;
      if (targetIdx === null || targetIdx === undefined) return;
      requestAnimationFrame(() => {
        const container = listRef.current;
        if (!container) return;
        const rowEl = container.querySelector(`[data-sub-idx="${targetIdx}"]`) as HTMLElement | null;
        if (rowEl) {
          container.scrollTop = Math.max(0, rowEl.offsetTop - container.offsetTop - 8);
        }
      });
    }
  }, [currentViewSubMode, scrollAnchorIdx, editingIndex]);

  useEffect(() => {
    if (!containerRef.current) return;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const h = entry.contentRect.height;
        const w = entry.contentRect.width;
        setContainerHeight(prevH => (Math.abs(prevH - h) > 2 ? h : prevH));
        setContainerWidth(prevW => (Math.abs(prevW - w) > 2 ? w : prevW));
      }
    });
    observer.observe(containerRef.current);
    
    const rect = containerRef.current.getBoundingClientRect();
    if (rect.height > 0) setContainerHeight(rect.height);
    if (rect.width > 0) setContainerWidth(rect.width);
    
    return () => observer.disconnect();
  }, [currentView]);

  // Load fonts from IDB on startup
  useEffect(() => {
    async function loadFonts() {
      try {
        const idbKeys = await keys();
        const fontKeys = idbKeys.filter(k => typeof k === 'string' && k.startsWith('font_'));
        
        const loadedFontNames: string[] = [];
        for (const key of fontKeys) {
           const fontData = await get(key);
           if (fontData && fontData.buffer && fontData.name) {
             const mimeType = fontData.extension ? `font/${fontData.extension}` : 'application/octet-stream';
             const blob = new Blob([fontData.buffer], { type: mimeType });
             const fontUrl = URL.createObjectURL(blob);
             try {
                const fw = fontData.weight || 400;
                const fs = fontData.style || 'normal';
                const fontFace = new FontFace(fontData.name, `url("${fontUrl}")`, {
                  weight: fw.toString(),
                  style: fs
                });
                const loadedFace = await fontFace.load();
                (document.fonts as any).add(loadedFace);

                // Bulletproof fallback: inject style block
                let styleEl = document.getElementById('custom-fonts-style');
                if (!styleEl) {
                  styleEl = document.createElement('style');
                  styleEl.id = 'custom-fonts-style';
                  document.head.appendChild(styleEl);
                }
                const ext = fontData.extension || 'ttf';
                styleEl.appendChild(document.createTextNode(`
                  @font-face {
                    font-family: '${fontData.name}';
                    font-weight: ${fw};
                    font-style: ${fs};
                    src: url("${fontUrl}") format('${ext === 'ttf' ? 'truetype' : ext === 'otf' ? 'opentype' : ext}');
                  }
                `));

                loadedFontNames.push(fontData.name);
             } catch (e) {
                console.error('Failed to load stored font:', fontData.name);
             }
           }
        }
        if (loadedFontNames.length > 0) {
           setCustomFonts(prev => [...new Set([...prev, ...loadedFontNames])]);
        }
      } catch(err) {
        console.error('Failed to init fonts from IDB', err);
      }
    }
    loadFonts();
  }, []);

  // --- History Management (Undo/Redo) ---
  const pushToHistory = useCallback((newSubs: Subtitle[]) => {
    const newHistory = history.slice(0, historyIndex + 1);
    newHistory.push([...newSubs]);
    if (newHistory.length > 50) newHistory.shift(); // Limit undo steps
    setHistory(newHistory);
    setHistoryIndex(newHistory.length - 1);
  }, [history, historyIndex]);

  const undo = () => {
    if (historyIndex > 0) {
      const prevIndex = historyIndex - 1;
      setSubtitles([...history[prevIndex]]);
      setHistoryIndex(prevIndex);
      setEditingIndex(null);
    }
  };

  const redo = () => {
    if (historyIndex < history.length - 1) {
      const nextIndex = historyIndex + 1;
      setSubtitles([...history[nextIndex]]);
      setHistoryIndex(nextIndex);
      setEditingIndex(null);
    }
  };

  // --- File Handlers ---
  const handleTReplaceApply = (content: string) => {
    let extractedSubs: { start: number, end: number, text: string }[] = [];
    const { subtitles: newSubs } = parseASS(content);
    extractedSubs = newSubs;

    if (extractedSubs.length === 0) {
      // Fallback: simple line-by-line parsing for raw Dialogue lines
      const lines = content.split(/\r?\n/);
      for (const line of lines) {
        if (line.trim().startsWith('Dialogue:')) {
          const values = line.substring(9).trim().split(',');
          if (values.length >= 10) {
            const startStr = values[1].trim();
            const endStr = values[2].trim();
            const text = values.slice(9).join(',').trim();
            extractedSubs.push({
              start: parseTime(startStr),
              end: parseTime(endStr),
              text
            });
          }
        }
      }
    }

    if (extractedSubs.length === 0) {
      appToast("No valid subtitles found in the pasted text.", "warning");
      return;
    }

    setSubtitles(currentSubs => {
      let replacedCount = 0;
      const nextSubs = currentSubs.map(sub => {
        const match = extractedSubs.find(ns => Math.abs(ns.start - sub.start) < 0.01 && Math.abs(ns.end - sub.end) < 0.01);
        if (match) {
          replacedCount++;
          return {
            ...sub,
            text: match.text
          };
        }
        return sub;
      });
      
      requestAnimationFrame(() => {
        pushToHistory(nextSubs);
        appToast(`Text replaced successfully! Updated ${replacedCount} subtitles based on matching timestamps.`, "success");
      })
      return nextSubs;
    });
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!checkDailyProjectLimit()) {
      e.target.value = '';
      return;
    }

    const lowerName = file.name.toLowerCase();
    const isBinaryStl = lowerName.endsWith('.stl');
    const reader = new FileReader();
    reader.onload = async (event) => {
      let parsed: ReturnType<typeof parseASS>;
      if (isBinaryStl) {
        try {
          const res = importEBU3264(event.target?.result as ArrayBuffer);
          parsed = { header: '', styles: defaultAfx.styles, stylesList: defaultAfx.stylesList, subtitles: res.subtitles, playResX: 1280, playResY: 720, layoutResX: 1280, layoutResY: 720, wrapStyle: 0 };
        } catch {
          setTelegramToast({ type: 'error', message: 'Invalid EBU-3264 (.stl) file.' });
          window.setTimeout(() => setTelegramToast(null), 3500);
          return;
        }
      } else {
        const content = event.target?.result as string;
        if (lowerName.endsWith('.ssa')) {
          const res = importSSA(content);
          const stylesList = res.styles.length ? res.styles : defaultAfx.stylesList;
          parsed = { header: '', styles: stringifyASSStyles(stylesList), stylesList, subtitles: res.subtitles, playResX: res.playResX || 1280, playResY: res.playResY || 720, layoutResX: res.playResX || 1280, layoutResY: res.playResY || 720, wrapStyle: 0 };
        } else if (lowerName.endsWith('.sub')) {
          const res = importMicroDVD(content);
          parsed = { header: '', styles: defaultAfx.styles, stylesList: defaultAfx.stylesList, subtitles: res.subtitles, playResX: 1280, playResY: 720, layoutResX: 1280, layoutResY: 720, wrapStyle: 0 };
        } else if (lowerName.endsWith('.ttxt') || content.includes('<TextStream')) {
          parsed = { header: '', styles: defaultAfx.styles, stylesList: defaultAfx.stylesList, subtitles: importTTXT(content), playResX: 1280, playResY: 720, layoutResX: 1280, layoutResY: 720, wrapStyle: 0 };
        } else if (content.includes('SUB[')) {
          parsed = { header: '', styles: defaultAfx.styles, stylesList: defaultAfx.stylesList, subtitles: importTranStation(content), playResX: 1280, playResY: 720, layoutResX: 1280, layoutResY: 720, wrapStyle: 0 };
        } else if (/^\s*\d+\s+\d{2}:\d{2}:\d{2}[:;]\d{2}\s+\d{2}:\d{2}:\d{2}[:;]\d{2}/m.test(content)) {
          parsed = { header: '', styles: defaultAfx.styles, stylesList: defaultAfx.stylesList, subtitles: importEncore(content), playResX: 1280, playResY: 720, layoutResX: 1280, layoutResY: 720, wrapStyle: 0 };
        } else if (lowerName.endsWith('.txt')) {
          parsed = { header: '', styles: defaultAfx.styles, stylesList: defaultAfx.stylesList, subtitles: importPlainText(content), playResX: 1280, playResY: 720, layoutResX: 1280, layoutResY: 720, wrapStyle: 0 };
        } else {
          parsed = parseASS(content);
        }
      }

      const actualPlayResX = (parsed.playResX && parsed.playResX > 0) ? parsed.playResX : (globalPresets?.playResX || 1280);
      const actualPlayResY = (parsed.playResY && parsed.playResY > 0) ? parsed.playResY : (globalPresets?.playResY || 720);

      import('./lib/globalPresets').then(({ getMatchingCPConfig }) => {
        const matchingCP = getMatchingCPConfig(actualPlayResX, actualPlayResY);
        let presetsToInject = globalPresets;
        if (matchingCP) {
           presetsToInject = { 
             styles: matchingCP.styles || [], 
             lines: matchingCP.lines || [],
             playResX: matchingCP.x,
             playResY: matchingCP.y
           };
        }

        const injected = injectAfxDefaults(parsed.styles, parsed.stylesList, parsed.subtitles, presetsToInject);
        
        const now = Date.now();
        const newProjectId = now.toString();
        const newProject: Project = {
          id: newProjectId,
          name: file.name,
          createdAt: now,
          lastModified: now,
          subtitleCount: injected.subtitles.length,
          readyCount: injected.subtitles.length
        };

        const projectData = {
          id: newProjectId,
          assHeader: parsed.header,
          assStyles: injected.styles,
          assStylesList: injected.stylesList,
          playResX: actualPlayResX,
          playResY: actualPlayResY,
          layoutResX: parsed.layoutResX || actualPlayResX,
          layoutResY: parsed.layoutResY || actualPlayResY,
          wrapStyle: parsed.wrapStyle || 0,
          subtitles: injected.subtitles
        };

        idbSet(`afx_project_${newProjectId}`, projectData).then(() => {
          setProjects(prev => {
            const next = [newProject, ...prev];
            idbSet('afx_projects', next);
            return next;
          });

          lastCloudSyncSigRef.current = buildCloudSyncSig(
            newProjectId,
            injected.subtitles,
            injected.styles,
            parsed.header,
            actualPlayResX,
            actualPlayResY
          );

          if (firebaseUser && !isWriteQuotaExceeded()) {
            void safeFirestoreWrite(
              () =>
                setDoc(doc(db, 'users', firebaseUser.uid, 'projects', newProjectId), {
                  ...newProject,
                  ...projectData
                }),
              OperationType.WRITE,
              `users/${firebaseUser.uid}/projects/${newProjectId}`,
              4500
            );
          }

          setActiveProjectId(newProjectId);
          setAssHeader(parsed.header);
          setAssStyles(injected.styles);
          setAssStylesList(injected.stylesList);
          setPlayResX(actualPlayResX);
          setPlayResY(actualPlayResY);
          setWrapStyle(parsed.wrapStyle || 0);
          setSubtitles(injected.subtitles);
          pushToHistory(injected.subtitles);
          
          // Add to history list
          setEditHistory(prev => [file.name, ...prev.slice(0, 19)]);
        });
      });
    };
    if (isBinaryStl) reader.readAsArrayBuffer(file);
    else reader.readAsText(file);
  };

  const importSubtitleTextAsProject = async (fileName: string, content: string) => {
    if (!checkDailyProjectLimit()) return;

    const trimmed = content.trim();
    const isAss =
      fileName.toLowerCase().endsWith('.ass') ||
      trimmed.includes('[Events]') ||
      /^Dialogue:/m.test(trimmed);

    const parsed = isAss
      ? parseASS(content)
      : {
          header: '',
          styles: defaultAfx.styles,
          stylesList: defaultAfx.stylesList,
          subtitles: parseAnySubtitleFile(content, fileName),
          playResX: 1280,
          playResY: 720,
          layoutResX: 1280,
          layoutResY: 720,
          wrapStyle: 0
        };

    const actualPlayResX = (parsed.playResX && parsed.playResX > 0) ? parsed.playResX : ((globalPresets as any)?.playResX || 1280);
    const actualPlayResY = (parsed.playResY && parsed.playResY > 0) ? parsed.playResY : ((globalPresets as any)?.playResY || 720);

    const { getMatchingCPConfig } = await import('./lib/globalPresets');
    const matchingCP = getMatchingCPConfig(actualPlayResX, actualPlayResY);
    let presetsToInject = globalPresets;
    if (matchingCP) {
      presetsToInject = {
        styles: matchingCP.styles || [],
        lines: matchingCP.lines || [],
        playResX: matchingCP.x,
        playResY: matchingCP.y
      };
    }

    const injected = injectAfxDefaults(parsed.styles, parsed.stylesList, parsed.subtitles, presetsToInject);
    const now = Date.now();
    const newProjectId = now.toString();
    const newProject: Project = {
      id: newProjectId,
      name: fileName,
      createdAt: now,
      lastModified: now,
      subtitleCount: injected.subtitles.length,
      readyCount: injected.subtitles.length
    };

    const projectData = {
      id: newProjectId,
      assHeader: parsed.header,
      assStyles: injected.styles,
      assStylesList: injected.stylesList,
      playResX: actualPlayResX,
      playResY: actualPlayResY,
      layoutResX: parsed.layoutResX || actualPlayResX,
      layoutResY: parsed.layoutResY || actualPlayResY,
      wrapStyle: parsed.wrapStyle || 0,
      subtitles: injected.subtitles
    };

    await idbSet(`afx_project_${newProjectId}`, projectData);
    setProjects(prev => {
      const next = [newProject, ...prev];
      idbSet('afx_projects', next);
      return next;
    });

    lastCloudSyncSigRef.current = buildCloudSyncSig(
      newProjectId,
      injected.subtitles,
      injected.styles,
      parsed.header,
      actualPlayResX,
      actualPlayResY
    );

    if (firebaseUser && !isWriteQuotaExceeded()) {
      void safeFirestoreWrite(
        () =>
          setDoc(doc(db, 'users', firebaseUser.uid, 'projects', newProjectId), {
            ...newProject,
            ...projectData
          }),
        OperationType.WRITE,
        `users/${firebaseUser.uid}/projects/${newProjectId}`,
        4500
      );
    }

    setActiveProjectId(newProjectId);
    setAssHeader(parsed.header);
    setAssStyles(injected.styles);
    setAssStylesList(injected.stylesList);
    setPlayResX(actualPlayResX);
    setPlayResY(actualPlayResY);
    setWrapStyle(parsed.wrapStyle || 0);
    setSubtitles(injected.subtitles);
    pushToHistory(injected.subtitles);
    setEditHistory(prev => [fileName, ...prev.slice(0, 19)]);
    setCurrentView('editor');
  };

  const handleVideoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setVideoUrl(url);
    setVideoFile(file);
    setVideoFileName(file.name);
    setFfmpegWavePeaks(null);
    const info = {
      videoName: file.name,
      videoPath: (file as any).path || '',
      fileBlob: Capacitor.isNativePlatform() && (file as any).path ? null : file
    };
    if (activeProjectId) {
      void saveLinkedVideoForProject(activeProjectId, info);
    } else {
      pendingVideoLinkRef.current = info;
    }
  };

  const processFontFile = async (file: File) => {
    // Validate file type
    const validExtensions = ['ttf', 'otf', 'woff', 'woff2'];
    const lastDotIndex = file.name.lastIndexOf('.');
    const extension = lastDotIndex !== -1 ? file.name.substring(lastDotIndex + 1).toLowerCase() : '';
    if (!extension || !validExtensions.includes(extension)) {
      appToast(`Unsupported font format: .${extension}. Please upload a .ttf, .otf, .woff, or .woff2 file.`, "error");
      return;
    }

    const buffer = await file.arrayBuffer();
    
    let fontName = file.name.substring(0, lastDotIndex);
    let fontWeight = 400;
    let fontStyle = 'normal';

    try {
      const parsedFont = opentype.parse(buffer);
      if (parsedFont.names && parsedFont.names.fontFamily && parsedFont.names.fontFamily.en) {
        fontName = parsedFont.names.fontFamily.en;
      }
      if (parsedFont.tables && parsedFont.tables.os2 && parsedFont.tables.os2.usWeightClass) {
        fontWeight = parsedFont.tables.os2.usWeightClass;
      }
      if (parsedFont.names && parsedFont.names.fontSubfamily && parsedFont.names.fontSubfamily.en) {
         const subFamily = parsedFont.names.fontSubfamily.en.toLowerCase();
         if (subFamily.includes('italic') || subFamily.includes('oblique')) {
           fontStyle = 'italic';
         }
      }
    } catch (e) {
      console.warn("Could not parse font metadata, falling back to filename", e);
    }

    const fontUrl = URL.createObjectURL(file);
    
    try {
      // Create and load the font face
      const fontFace = new FontFace(fontName, `url("${fontUrl}")`, {
        weight: fontWeight.toString(),
        style: fontStyle,
      });
      const loadedFace = await fontFace.load();
      (document.fonts as any).add(loadedFace);

      // Bulletproof fallback: inject style block
      let styleEl = document.getElementById('custom-fonts-style');
      if (!styleEl) {
        styleEl = document.createElement('style');
        styleEl.id = 'custom-fonts-style';
        document.head.appendChild(styleEl);
      }
      styleEl.appendChild(document.createTextNode(`
        @font-face {
          font-family: '${fontName}';
          font-weight: ${fontWeight};
          font-style: ${fontStyle};
          src: url("${fontUrl}") format('${extension === 'ttf' ? 'truetype' : extension === 'otf' ? 'opentype' : extension}');
        }
      `));
      
      // Update state
      setCustomFonts(prev => [...new Set([...prev, fontName])]);

      // Save to IDB (store metadata so we can set it back on load)
      await idbSet(`font_${file.name}`, { buffer, extension, name: fontName, weight: fontWeight, style: fontStyle });
      
      appToast(`Font "${fontName}" (${fontWeight}${fontStyle !== 'normal' ? ' ' + fontStyle : ''}) loaded successfully!`, "success");
    } catch (err) {
      console.error("Font loading failed:", err);
      appToast(`Failed to load font "${fontName}". It might be corrupted or in an incompatible format.`, "error");
      // Clean up URL if loading fails
      URL.revokeObjectURL(fontUrl);
    }
  };

  const handleFontUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await processFontFile(file);
  };

  const openProjectById = async (id: string) => {
    try {
      let data = await get(`afx_project_${id}`);
      if (!data && customUser) {
        const { projectDetails } = await fetchUserProjectsFromCloud(customUser.username);
        if (projectDetails[id]) {
          data = projectDetails[id];
          await idbSet(`afx_project_${id}`, data);
        }
      }
      if (!data && firebaseUser) {
        const cloudSnap = await getDoc(doc(db, 'users', firebaseUser.uid, 'projects', id));
        if (cloudSnap.exists()) {
          data = cloudSnap.data();
          await idbSet(`afx_project_${id}`, data);
        }
      }

      if (data) {
        const openedPlayResX = data.playResX || 1280;
        const openedPlayResY = data.playResY || 720;
        const openedHeader = data.assHeader || '';
        const openedStyles = data.assStyles || '';
        const openedSubs = data.subtitles || [];
        lastCloudSyncSigRef.current = buildCloudSyncSig(
          id,
          openedSubs,
          openedStyles,
          openedHeader,
          openedPlayResX,
          openedPlayResY
        );
        setActiveProjectId(id);
        setAssHeader(openedHeader);
        setAssStyles(openedStyles);
        setAssStylesList(data.assStylesList || []);
        setPlayResX(openedPlayResX);
        setPlayResY(openedPlayResY);
        setLayoutResX(data.layoutResX || openedPlayResX);
        setLayoutResY(data.layoutResY || openedPlayResY);
        setWrapStyle(data.wrapStyle || 0);
        setSubtitles(openedSubs);
        setHistory([openedSubs]);
        setHistoryIndex(0);
        const savedLine = getSavedProjectLine(id);
        const clampedLine =
          savedLine !== null && openedSubs.length > 0
            ? Math.min(savedLine, openedSubs.length - 1)
            : null;
        if (clampedLine !== null) {
          setScrollAnchorIdx(clampedLine);
          setEditingIndex(clampedLine);
          pendingProjectResumeIdxRef.current = clampedLine;
        } else {
          setScrollAnchorIdx(null);
          setEditingIndex(null);
          pendingProjectResumeIdxRef.current = null;
        }

        // Restore linked video for this project (read fresh from localStorage so it is never stale)
        let freshLinkedVid = linkedVideosMap[id];
        try {
          const raw = localStorage.getItem('afx_linked_project_videos_v1');
          const list = raw ? JSON.parse(raw) : [];
          if (Array.isArray(list)) {
            const found = list.find((x: any) => x?.projectId === id);
            if (found) freshLinkedVid = found;
          }
        } catch {}

        if (freshLinkedVid) {
          if (freshLinkedVid.videoPath) {
            setVideoUrl(Capacitor.convertFileSrc(freshLinkedVid.videoPath));
            setVideoFile(null);
            setVideoFileName(freshLinkedVid.videoName);
            setFfmpegWavePeaks(null);
          } else if (freshLinkedVid.contentUri) {
            setVideoUrl(freshLinkedVid.contentUri);
            setVideoFile(null);
            setVideoFileName(freshLinkedVid.videoName);
            setFfmpegWavePeaks(null);
          } else if (freshLinkedVid.hasBlob) {
            const cachedBlob = await get(`afx_proj_video_blob_${id}`).catch(() => null);
            if (cachedBlob) {
              setVideoUrl(URL.createObjectURL(cachedBlob));
              setVideoFile(cachedBlob);
              setVideoFileName(freshLinkedVid.videoName);
              setFfmpegWavePeaks(null);
            }
          } else if (Capacitor.isNativePlatform() && freshLinkedVid.videoName) {
            // Fallback for large files picked via system picker: resolve path by filename from MediaStore
            const scanRes = await NativeFullscreen.scanVideos().catch(() => null);
            const match = scanRes?.videos?.find((v: any) => v?.name === freshLinkedVid.videoName);
            if (match?.path || match?.contentUri) {
              const playable = match.path ? Capacitor.convertFileSrc(match.path) : match.contentUri;
              setVideoUrl(playable);
              setVideoFile(null);
              setVideoFileName(freshLinkedVid.videoName);
              setFfmpegWavePeaks(null);
              void saveLinkedVideoForProject(id, {
                videoName: freshLinkedVid.videoName,
                videoPath: match.path,
                contentUri: match.contentUri
              });
            }
          }
        } else if (pendingVideoLinkRef.current) {
          void saveLinkedVideoForProject(id, pendingVideoLinkRef.current);
          pendingVideoLinkRef.current = null;
        }

        setCurrentView('editor');
      } else {
        appToast('Project data not found.', 'error');
      }
    } catch (err) {
      console.error("Error opening project:", err);
      appToast("Failed to load project from database.", "error");
    }
  };

  const saveTextFileToDevice = async (fullFileName: string, content: string) => {
    if (Capacitor.isNativePlatform()) {
      const res = await NativeFullscreen.saveFile({ fileName: fullFileName, content });
      if (res?.saved) {
        showTelegramToast('success', `Saved to device: ${fullFileName}`);
      }
      return;
    }
    const blob = new Blob([content], { type: 'application/octet-stream' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fullFileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const downloadFile = (format: 'ass' | 'srt' | 'vtt' | 'original') => {
    const activeProject = projects.find(p => p.id === activeProjectId);
    let origExt = 'ass'; // Default fallback
    if (activeProject && activeProject.name) {
      const lastDot = activeProject.name.lastIndexOf('.');
      if (lastDot !== -1) {
        const ext = activeProject.name.substring(lastDot + 1).toLowerCase();
        if (['ass', 'srt', 'vtt'].includes(ext)) {
          origExt = ext;
        }
      }
    }

    const targetFormat = format === 'original' ? origExt : format;
    let content = '';
    if (targetFormat === 'ass') {
      content = stringifyASS(assHeader, assStyles, subtitles, playResX, playResY, layoutResX, layoutResY, wrapStyle);
    } else if (targetFormat === 'vtt') {
      content = stringifyVTT(subtitles);
    } else {
      content = stringifySRT(subtitles);
    }

    // Increment exports tracking
    const currentExp = Number(localStorage.getItem('afx_total_exports') || '0');
    localStorage.setItem('afx_total_exports', String(currentExp + 1));
    
    let fileName = activeProject ? activeProject.name : 'subtitle';
    if (fileName.lastIndexOf('.') !== -1) {
      fileName = fileName.substring(0, fileName.lastIndexOf('.'));
    }
    
    void saveTextFileToDevice(`${fileName}.${targetFormat}`, content);
  };

  const showTelegramToast = useCallback(
    (type: 'success' | 'error', message: string, canOpenSettings = false) => {
      setTelegramToast({ type, message, canOpenSettings });
      setTimeout(() => {
        setTelegramToast((prev) => (prev?.message === message ? null : prev));
      }, 5000);
    },
    []
  );

  const dispatchFileToTelegram = useCallback(
    async (opts: {
      rawName: string;
      header: string;
      styles: string;
      subs: Subtitle[];
      px: number;
      py: number;
      lx: number;
      ly: number;
      ws: number;
      overridePrefs?: TelegramPrefs;
    }): Promise<boolean> => {
      const prefs = opts.overridePrefs || getStoredTelegramPrefs();
      let origExt = 'ass';
      const dotIdx = opts.rawName.lastIndexOf('.');
      if (dotIdx !== -1) {
        const ext = opts.rawName.substring(dotIdx + 1).toLowerCase();
        if (['ass', 'srt', 'vtt'].includes(ext)) origExt = ext;
      }

      const targetFormat = prefs.format === 'original' ? origExt : prefs.format;
      let content = '';
      if (targetFormat === 'ass') {
        content = stringifyASS(
          opts.header,
          opts.styles,
          opts.subs,
          opts.px,
          opts.py,
          opts.lx,
          opts.ly,
          opts.ws
        );
      } else if (targetFormat === 'vtt') {
        content = stringifyVTT(opts.subs);
      } else {
        content = stringifySRT(opts.subs);
      }

      const baseName = dotIdx !== -1 ? opts.rawName.substring(0, dotIdx) : opts.rawName;
      const finalFileName = `${baseName || 'subtitle'}.${targetFormat}`;

      const caption = buildTelegramCaption({
        fileName: finalFileName,
        linesCount: opts.subs.length,
        format: targetFormat,
        extraCaption: prefs.captionTemplate
      });

      try {
        if (Capacitor.isNativePlatform()) {
          const botToken = (prefs.botToken || '').trim();
          const chatId = (prefs.channelId || '').trim();
          if (!botToken || !chatId) {
            setIsTelegramModalOpen(true);
            showTelegramToast('error', 'APK mein Telegram Bot Token aur Channel ID dono daalein.', true);
            return false;
          }
          const formData = new FormData();
          formData.append('chat_id', chatId);
          formData.append('document', new Blob([content], { type: 'text/plain;charset=utf-8' }), finalFileName);
          if (caption) formData.append('caption', caption);

          const tgRes = await fetch(`https://api.telegram.org/bot${botToken}/sendDocument`, {
            method: 'POST',
            body: formData
          });
          const tgData = await tgRes.json();
          if (!tgRes.ok || !tgData?.ok) {
            showTelegramToast('error', tgData?.description || 'Telegram send fail hua. Bot Admin & Channel ID check karein.', true);
            return false;
          }

          const currentExp = Number(localStorage.getItem('afx_total_exports') || '0');
          localStorage.setItem('afx_total_exports', String(currentExp + 1));

          const chatTitle = tgData?.result?.chat?.title || tgData?.result?.chat?.username || chatId;
          showTelegramToast('success', `${finalFileName} -> ${chatTitle} par send ho gaya!`);
          return true;
        }

        const headers: Record<string, string> = { 'Content-Type': 'application/json' };
        if (auth.currentUser) {
          try {
            const idToken = await auth.currentUser.getIdToken();
            if (idToken) headers.Authorization = `Bearer ${idToken}`;
          } catch {
            // Proceed with user-supplied botToken if available
          }
        }
        const res = await fetch('/api/telegram/send', {
          method: 'POST',
          headers,
          body: JSON.stringify({
            fileName: finalFileName,
            content,
            botToken: prefs.botToken || undefined,
            chatId: prefs.channelId || undefined,
            caption: caption || undefined
          })
        });
        const data = await res.json();
        if (!res.ok || !data.ok) {
          if (data?.missingToken || data?.missingChannel) {
            setIsTelegramModalOpen(true);
            showTelegramToast('error', data.error || 'Telegram channel settings complete karein.', true);
          } else {
            showTelegramToast('error', data?.error || 'Telegram send fail hua.', true);
          }
          return false;
        }

        const currentExp = Number(localStorage.getItem('afx_total_exports') || '0');
        localStorage.setItem('afx_total_exports', String(currentExp + 1));

        showTelegramToast(
          'success',
          `${data.fileName || finalFileName} -> ${data.chatTitle || 'Telegram Channel'} par send ho gaya!`
        );
        return true;
      } catch (err: any) {
        showTelegramToast('error', err?.message || 'Telegram server se connect nahi ho paya.', true);
        return false;
      }
    },
    [showTelegramToast]
  );

  const sendCurrentProjectToTelegram = useCallback(
    async (overridePrefs?: TelegramPrefs): Promise<boolean> => {
      if (subtitles.length === 0) {
        showTelegramToast('error', 'Pehle koi subtitle file open ya add karein.');
        return false;
      }
      const activeProject = projects.find((p) => p.id === activeProjectId);
      setIsSendingTelegram(true);
      try {
        return await dispatchFileToTelegram({
          rawName: activeProject?.name || 'subtitle.ass',
          header: assHeader,
          styles: assStyles,
          subs: subtitles,
          px: playResX,
          py: playResY,
          lx: layoutResX,
          ly: layoutResY,
          ws: wrapStyle,
          overridePrefs
        });
      } finally {
        setIsSendingTelegram(false);
      }
    },
    [
      subtitles,
      projects,
      activeProjectId,
      assHeader,
      assStyles,
      playResX,
      playResY,
      layoutResX,
      layoutResY,
      wrapStyle,
      dispatchFileToTelegram,
      showTelegramToast
    ]
  );

  const sendDashboardProjectToTelegram = useCallback(
    async (id: string) => {
      setSendingTelegramProjectId(id);
      try {
        let data = await get(`afx_project_${id}`);
        if (!data && customUser) {
          const { projectDetails } = await fetchUserProjectsFromCloud(customUser.username);
          if (projectDetails[id]) {
            data = projectDetails[id];
            await idbSet(`afx_project_${id}`, data);
          }
        }
        if (!data && firebaseUser) {
          const cloudSnap = await getDoc(doc(db, 'users', firebaseUser.uid, 'projects', id));
          if (cloudSnap.exists()) {
            data = cloudSnap.data();
          }
        }
        if (!data) {
          showTelegramToast('error', 'Project data nahi mila.');
          return;
        }
        const project = projects.find((p) => p.id === id);
        await dispatchFileToTelegram({
          rawName: project?.name || 'subtitle.ass',
          header: data.assHeader || '',
          styles: data.assStyles || '',
          subs: data.subtitles || [],
          px: data.playResX || 1280,
          py: data.playResY || 720,
          lx: data.layoutResX || data.playResX || 1280,
          ly: data.layoutResY || data.playResY || 720,
          ws: data.wrapStyle || 0
        });
      } catch (err: any) {
        showTelegramToast('error', err?.message || 'Telegram send error.', true);
      } finally {
        setSendingTelegramProjectId(null);
      }
    },
    [customUser, firebaseUser, projects, dispatchFileToTelegram, showTelegramToast]
  );

  // --- Playback Controls ---
  const isPlayingRef = useRef(isPlaying);
  useEffect(() => { isPlayingRef.current = isPlaying; }, [isPlaying]);

  const playbackSpeedRef = useRef(playbackSpeed);
  useEffect(() => { playbackSpeedRef.current = playbackSpeed; }, [playbackSpeed]);

  const togglePlay = () => {
    if (isNativeExoActive && Capacitor.isNativePlatform()) {
      if (isPlaying) NativeFullscreen.exoPause().catch(() => {});
      else NativeFullscreen.exoPlay().catch(() => {});
      setIsPlaying(!isPlaying);
      return;
    }
    if (videoRef.current) {
      if (isPlaying) videoRef.current.pause();
      else videoRef.current.play().catch(e => console.warn('Play interrupted:', e.name));
    }
    setIsPlaying(!isPlaying);
  };

  useEffect(() => {
    const handleFullscreenChange = () => {
      const isFS = !!(
        document.fullscreenElement ||
        (document as any).webkitFullscreenElement ||
        (document as any).mozFullScreenElement ||
        (document as any).msFullscreenElement
      );
      setIsFullscreen(isFS);
      if (!isFS) {
        if (Capacitor.isNativePlatform()) {
          NativeFullscreen.exit().catch(() => {});
        }
        if (autoRotateTimerRef.current !== null) {
          window.clearTimeout(autoRotateTimerRef.current);
          autoRotateTimerRef.current = null;
        }
        autoRotatedFullscreenRef.current = false;
        manualRotationOverrideRef.current = false;
        setVideoRotation(0);
      }
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
    document.addEventListener('mozfullscreenchange', handleFullscreenChange);
    document.addEventListener('MSFullscreenChange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
      document.removeEventListener('mozfullscreenchange', handleFullscreenChange);
      document.removeEventListener('MSFullscreenChange', handleFullscreenChange);
    };
  }, []);

  useEffect(() => {
    const syncViewportAndRotation = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      setViewportSize({ width: w, height: h });

      if (!isFullscreen || manualRotationOverrideRef.current) return;

      if (w >= h) {
        // Native landscape active: avoid double-rotating
        if (autoRotatedFullscreenRef.current) {
          autoRotatedFullscreenRef.current = false;
          setVideoRotation(0);
        }
      } else if (!Capacitor.isNativePlatform() && isMobilePortraitViewport()) {
        // Still portrait in mobile fullscreen: enforce 90° rotation
        autoRotatedFullscreenRef.current = true;
        setVideoRotation(90);
      }
    };

    syncViewportAndRotation();
    window.addEventListener('resize', syncViewportAndRotation);
    window.addEventListener('orientationchange', syncViewportAndRotation);
    const handleNativePipChange = (ev: any) => {
      const active = !!ev?.detail?.isInPip;
      setIsInPip(active);
      setViewportSize({ width: window.innerWidth, height: window.innerHeight });
    };
    const handleNativePipAction = (ev: any) => {
      const action = ev?.detail?.action;
      const vid = videoRef.current;
      if (!vid) return;
      if (action === 'togglePlay') {
        if (vid.paused) vid.play().catch(() => {});
        else vid.pause();
      } else if (action === 'rewind10') {
        vid.currentTime = Math.max(0, vid.currentTime - 10);
      } else if (action === 'forward10') {
        vid.currentTime = Math.min(vid.duration || vid.currentTime + 10, vid.currentTime + 10);
      }
    };
    window.addEventListener('nativePipChange', handleNativePipChange);
    window.addEventListener('nativePipAction', handleNativePipAction);
    return () => {
      window.removeEventListener('resize', syncViewportAndRotation);
      window.removeEventListener('orientationchange', syncViewportAndRotation);
      window.removeEventListener('nativePipChange', handleNativePipChange);
      window.removeEventListener('nativePipAction', handleNativePipAction);
    };
  }, [isFullscreen, isMobilePortraitViewport]);

  // Recover Android WebView <video> MediaCodec surface after switching apps & returning
  const bgVideoStateRef = useRef<{ time: number; wasPlaying: boolean; leftAt: number } | null>(null);
  useEffect(() => {
    let resumeTimer: number | null = null;

    const snapshotAndPauseForBg = () => {
      if (isInPip) return;
      const vid = videoRef.current;
      if (!vid || !videoUrl) return;
      if (!bgVideoStateRef.current) {
        bgVideoStateRef.current = {
          time: Number.isFinite(vid.currentTime) ? vid.currentTime : 0,
          wasPlaying: !vid.paused && !vid.ended,
          leftAt: Date.now()
        };
      }
      if (!vid.paused) {
        try { vid.pause(); } catch {}
      }
    };

    const recoverVideoOnReturn = () => {
      if (isInPip) return;
      if (resumeTimer) window.clearTimeout(resumeTimer);
      resumeTimer = window.setTimeout(() => {
        const vid = videoRef.current;
        const snap = bgVideoStateRef.current;
        bgVideoStateRef.current = null;
        if (!vid || !videoUrl) return;

        const targetTime = snap ? snap.time : (Number.isFinite(vid.currentTime) ? vid.currentTime : 0);
        const shouldPlay = snap ? snap.wasPlaying : false;
        const awayMs = snap ? Date.now() - snap.leftAt : 0;

        const needsSurfaceReset =
          vid.readyState < 2 ||
          !!vid.error ||
          (Capacitor.isNativePlatform() && awayMs > 1000);

        if (needsSurfaceReset) {
          const onMeta = () => {
            vid.removeEventListener('loadedmetadata', onMeta);
            try {
              if (targetTime > 0 && Number.isFinite(targetTime)) {
                vid.currentTime = targetTime;
              }
            } catch {}
            if (shouldPlay) {
              vid.play().catch(() => {});
            }
          };
          vid.addEventListener('loadedmetadata', onMeta);
          try {
            vid.load();
          } catch {}
        } else {
          try {
            if (targetTime > 0 && Math.abs(vid.currentTime - targetTime) > 0.15) {
              vid.currentTime = targetTime;
            }
          } catch {}
          if (shouldPlay) {
            vid.play().catch(() => {});
          }
        }
      }, 150);
    };

    const onVisChange = () => {
      if (document.hidden) snapshotAndPauseForBg();
      else recoverVideoOnReturn();
    };

    document.addEventListener('visibilitychange', onVisChange);
    window.addEventListener('nativeAppPause', snapshotAndPauseForBg);
    window.addEventListener('nativeAppResume', recoverVideoOnReturn);
    return () => {
      if (resumeTimer) window.clearTimeout(resumeTimer);
      document.removeEventListener('visibilitychange', onVisChange);
      window.removeEventListener('nativeAppPause', snapshotAndPauseForBg);
      window.removeEventListener('nativeAppResume', recoverVideoOnReturn);
    };
  }, [videoUrl, isInPip]);

  const enterPopupPlay = async () => {
    if (isFullscreen) {
      await toggleFullscreen();
    }
    const minSide = Math.min(window.innerWidth, window.innerHeight);
    const defaultW = Math.min(280, Math.max(200, minSide - 24));
    setPopupWidth(defaultW);
    setPopupPos({
      x: Math.max(8, (Capacitor.isNativePlatform() ? Math.min(window.innerWidth, window.innerHeight) : window.innerWidth) - defaultW - 12),
      y: 56
    });
    setIsPopupPlay(true);
    setShowVideoControls(true);
  };

  const exitPopupPlay = () => {
    setIsPopupPlay(false);
  };

  const togglePipPlay = async () => {
    try {
      if (Capacitor.isNativePlatform()) {
        const w = videoRef.current?.videoWidth || layoutResX || 16;
        const h = videoRef.current?.videoHeight || layoutResY || 9;
        await NativeFullscreen.enterPip({ width: w, height: h });
      } else if (videoRef.current && typeof (videoRef.current as any).requestPictureInPicture === 'function') {
        if (document.pictureInPictureElement) {
          await document.exitPictureInPicture();
        } else {
          await (videoRef.current as any).requestPictureInPicture();
        }
      }
    } catch (err) {
      console.warn('Pop-up Play (PiP) note:', err);
    }
  };

  const toggleFullscreen = async () => {
    const isCurrentlyFS = isFullscreen || !!(
      document.fullscreenElement ||
      (document as any).webkitFullscreenElement ||
      (document as any).mozFullScreenElement ||
      (document as any).msFullscreenElement
    );

    if (isCurrentlyFS) {
      // Exit Fullscreen
      if (autoRotateTimerRef.current !== null) {
        window.clearTimeout(autoRotateTimerRef.current);
        autoRotateTimerRef.current = null;
      }
      autoRotatedFullscreenRef.current = false;
      manualRotationOverrideRef.current = false;
      setIsFullscreen(false);
      setIsFullscreenLocked(false);
      setIsFullscreenMenuOpen(false);
      setVideoRotation(0);
      if (Capacitor.isNativePlatform()) {
        NativeFullscreen.exit().catch(() => {});
        return;
      }
      try {
        if (document.exitFullscreen) {
          await document.exitFullscreen();
        } else if ((document as any).webkitExitFullscreen) {
          await (document as any).webkitExitFullscreen();
        } else if ((document as any).mozCancelFullScreen) {
          await (document as any).mozCancelFullScreen();
        } else if ((document as any).msExitFullscreen) {
          await (document as any).msExitFullscreen();
        }
      } catch (err) {
        console.warn("Native exit fullscreen note:", err);
      }
      try {
        if (screen.orientation && (screen.orientation as any).unlock) {
          (screen.orientation as any).unlock();
        }
      } catch (err) {
        // Ignore unlock error
      }
    } else {
      // Enter Fullscreen
      manualRotationOverrideRef.current = false;
      autoRotatedFullscreenRef.current = false;
      const wasMobilePortrait = isMobilePortraitViewport();
      setIsFullscreen(true);
      setViewportSize({ width: window.innerWidth, height: window.innerHeight });

      if (Capacitor.isNativePlatform()) {
        NativeFullscreen.enter().catch(() => {});
        return;
      }

      if (containerRef.current) {
        try {
          if (containerRef.current.requestFullscreen) {
            await containerRef.current.requestFullscreen();
          } else if ((containerRef.current as any).webkitRequestFullscreen) {
            await (containerRef.current as any).webkitRequestFullscreen();
          } else if ((containerRef.current as any).mozRequestFullScreen) {
            await (containerRef.current as any).mozRequestFullScreen();
          } else if ((containerRef.current as any).msRequestFullscreen) {
            await (containerRef.current as any).msRequestFullscreen();
          }
        } catch (err) {
          console.warn("Native request fullscreen note (using UI fallback):", err);
        }
      }

      let nativeLockSucceeded = false;
      try {
        if (Capacitor.isNativePlatform()) {
          await NativeFullscreen.enter();
          nativeLockSucceeded = true;
        } else if (screen.orientation && (screen.orientation as any).lock) {
          await (screen.orientation as any).lock('landscape');
          nativeLockSucceeded = true;
        }
      } catch (e) {
        // Orientation lock blocked (e.g. iOS Safari or iframe) — fallback to 90° CSS rotation below
      }

      if (autoRotateTimerRef.current !== null) {
        window.clearTimeout(autoRotateTimerRef.current);
        autoRotateTimerRef.current = null;
      }

      if (!Capacitor.isNativePlatform() && (wasMobilePortrait || isMobilePortraitViewport())) {
        if (!nativeLockSucceeded) {
          if (isMobilePortraitViewport() && !manualRotationOverrideRef.current) {
            autoRotatedFullscreenRef.current = true;
            setVideoRotation(90);
          }
        } else {
          // Give the OS a moment to flip dimensions; if still portrait, rotate 90° as fallback
          autoRotateTimerRef.current = window.setTimeout(() => {
            autoRotateTimerRef.current = null;
            if (isMobilePortraitViewport() && !manualRotationOverrideRef.current) {
              autoRotatedFullscreenRef.current = true;
              setVideoRotation(90);
            }
          }, 180);
        }
      }
    }
  };

  useEffect(() => {
    let timeout: NodeJS.Timeout;
    if (showVideoControls && isPlaying && !isFullscreenMenuOpen) {
      timeout = setTimeout(() => setShowVideoControls(false), 3000);
    }
    return () => clearTimeout(timeout);
  }, [showVideoControls, isPlaying, isFullscreenMenuOpen]);

  useEffect(() => {
    let rafId: number;
    let lastTime = performance.now();
    let lastRenderedTime = -1;

    const updateSmoothTime = (now: number) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;

      if (videoRef.current) {
        if (!videoRef.current.paused) {
          const cur = videoRef.current.currentTime;
          if (Math.abs(cur - lastRenderedTime) >= 0.025) {
            lastRenderedTime = cur;
            setSmoothTime(cur);
          }
        }
      } else {
        if (isPlayingRef.current) {
          setCurrentTime(prev => {
            const next = prev + dt * playbackSpeedRef.current;
            if (Math.abs(next - lastRenderedTime) >= 0.025) {
              lastRenderedTime = next;
              setSmoothTime(next);
            }
            return next;
          });
        }
      }
      rafId = requestAnimationFrame(updateSmoothTime);
    };
    rafId = requestAnimationFrame(updateSmoothTime);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const handleTimeUpdate = () => {
    if (videoRef.current) {
      setCurrentTime(videoRef.current.currentTime);
      setSmoothTime(videoRef.current.currentTime);
    }
  };

  const seek = (time: number) => {
    if (isNativeExoActive && Capacitor.isNativePlatform()) {
      NativeFullscreen.exoSeek({ time }).catch(() => {});
      setCurrentTime(time);
      setSmoothTime(time);
      return;
    }
    if (videoRef.current) {
      videoRef.current.currentTime = time;
      setCurrentTime(time);
      setSmoothTime(time);
    } else {
      setCurrentTime(time);
      setSmoothTime(time);
    }
  };

  const applyPlaybackSpeed = (nextSpeed: number) => {
    const clamped = Math.min(8, Math.max(0.25, Number(nextSpeed.toFixed(2))));
    setPlaybackSpeed(clamped);
    playbackSpeedRef.current = clamped;
    if (isNativeExoActive && Capacitor.isNativePlatform()) {
      NativeFullscreen.exoSetSpeed({ speed: clamped }).catch(() => {});
    }
    if (videoRef.current) {
      videoRef.current.playbackRate = clamped;
    }
    if (rememberSpeed) {
      localStorage.setItem('afx_saved_playback_speed', String(clamped));
    }
  };

  const changeSpeed = () => {
    const speeds = [0.5, 1, 1.25, 1.5, 2, 5];
    const currentIndex = speeds.indexOf(playbackSpeed);
    const nextSpeed = speeds[(currentIndex + 1) % speeds.length];
    applyPlaybackSpeed(nextSpeed);
  };

  const handleVideoPointerDown = (e: React.PointerEvent) => {
    if (!isFullscreen || isFullscreenLocked || isFullscreenMenuOpen || !longPressSpeedEnabled) return;
    const target = e.target as HTMLElement | null;
    if (target && target.closest('button, input, select, textarea, a')) return;

    try { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); } catch {}
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
    }
    longPressTimerRef.current = window.setTimeout(() => {
      longPressTimerRef.current = null;
      preLongPressSpeedRef.current = playbackSpeedRef.current;
      playbackSpeedRef.current = longPressSpeedValue;
      if (videoRef.current) {
        videoRef.current.playbackRate = longPressSpeedValue;
      }
      setIsLongPressSpeedActive(true);
      suppressNextTapRef.current = true;
      if (longPressVibration && typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        try { navigator.vibrate(25); } catch {}
      }
    }, 260);
  };

  const stopLongPressSpeed = () => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    if (isLongPressSpeedActive) {
      const restore = preLongPressSpeedRef.current || playbackSpeed;
      playbackSpeedRef.current = restore;
      if (videoRef.current) {
        videoRef.current.playbackRate = restore;
      }
      setIsLongPressSpeedActive(false);
    }
  };

  // --- Subtitle Actions ---
  const updateSubtitle = (index: number, updates: Partial<Subtitle>, commitToHistory: boolean = true) => {
    const newSubs = [...subtitles];
    newSubs[index] = { ...newSubs[index], ...updates };
    setSubtitles(newSubs);
    if (commitToHistory) {
      pushToHistory(newSubs);
    }
  };

  const deleteSubtitle = (index: number) => {
    const newSubs = subtitles.filter((_, i) => i !== index);
    setSubtitles(newSubs);
    pushToHistory(newSubs);
    if (editingIndex === index) {
      setEditingIndex(null);
    } else if (editingIndex !== null && editingIndex > index) {
      setEditingIndex(editingIndex - 1);
    }
  };

  const duplicateSubtitle = (index: number, position: 'above' | 'below' = 'below') => {
    const target = subtitles[index];
    if (!target) return;

    const clonedSub: Subtitle = {
      ...target,
      id: typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `dup_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
      start: Number((target.start + 1).toFixed(3)),
      end: Number((target.end + 1).toFixed(3)),
    };

    const insertAt = position === 'above' ? index : index + 1;
    const newSubs = [...subtitles];
    newSubs.splice(insertAt, 0, clonedSub);
    const reindexedSubs = newSubs.map((sub, i) => ({ ...sub, index: i + 1 }));

    setSubtitles(reindexedSubs);
    pushToHistory(reindexedSubs);

    if (editingIndex !== null && (position === 'above' ? editingIndex >= index : editingIndex > index)) {
      setEditingIndex(editingIndex + 1);
    }
    setDuplicateModalIndex(null);
  };

  const confirmSplitSubtitle = (
    index: number,
    part1Text: string,
    part2Text: string,
    splitTime: number
  ) => {
    const target = subtitles[index];
    if (!target) return;

    const smartSource =
      target.sourceText !== undefined
        ? computeSmartSplit(target.sourceText)
        : null;

    const firstSub: Subtitle = {
      ...target,
      start: target.start,
      end: splitTime,
      text: part1Text,
      ...(smartSource
        ? { sourceText: `${smartSource.prefixTags}${smartSource.part1Body}`.trim() }
        : {}),
    };

    const secondSub: Subtitle = {
      ...target,
      id:
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `split_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
      start: splitTime,
      end: target.end,
      text: part2Text,
      ...(smartSource
        ? {
            sourceText: `${smartSource.prefixTags}${smartSource.part2Body || smartSource.part1Body}`.trim(),
          }
        : {}),
    };

    const nextSubs = [...subtitles];
    nextSubs.splice(index, 1, firstSub, secondSub);
    const reindexed = nextSubs.map((sub, i) => ({ ...sub, index: i + 1 }));

    setSubtitles(reindexed);
    pushToHistory(reindexed);

    if (editingIndex !== null && editingIndex > index) {
      setEditingIndex(editingIndex + 1);
    }
  };

  const confirmMergeSubtitles = (
    startIndex: number,
    count: number,
    mergedSubtitle: Subtitle
  ) => {
    if (startIndex < 0 || count < 2 || startIndex + count > subtitles.length) return;

    const nextSubs = [...subtitles];
    nextSubs.splice(startIndex, count, mergedSubtitle);
    const reindexed = nextSubs.map((sub, i) => ({ ...sub, index: i + 1 }));

    setSubtitles(reindexed);
    pushToHistory(reindexed);

    if (editingIndex !== null) {
      if (editingIndex >= startIndex && editingIndex < startIndex + count) {
        setEditingIndex(startIndex);
      } else if (editingIndex >= startIndex + count) {
        setEditingIndex(editingIndex - (count - 1));
      }
    }
  };

  const handleApplyAssFx = (
    preset: AssFxPreset,
    scope: FxApplyScope,
    options: AssFxApplyOptions
  ) => {
    if (subtitles.length === 0) return;
    const effectiveIdx =
      editingIndex !== null && subtitles[editingIndex] ? editingIndex : 0;
    const targetStyle = subtitles[effectiveIdx]?.style;

    const nextSubs = subtitles.map((sub, idx) => {
      const shouldApply =
        scope === 'all' ||
        (scope === 'selected' && idx === effectiveIdx) ||
        (scope === 'same-style' && sub.style === targetStyle);

      if (!shouldApply) return sub;
      return {
        ...sub,
        text: preset.apply(sub, options),
      };
    });

    setSubtitles(nextSubs);
    pushToHistory(nextSubs);
  };

  const handleStripAssFx = (scope: FxApplyScope) => {
    if (subtitles.length === 0) return;
    const effectiveIdx =
      editingIndex !== null && subtitles[editingIndex] ? editingIndex : 0;
    const targetStyle = subtitles[effectiveIdx]?.style;

    const nextSubs = subtitles.map((sub, idx) => {
      const shouldStrip =
        scope === 'all' ||
        (scope === 'selected' && idx === effectiveIdx) ||
        (scope === 'same-style' && sub.style === targetStyle);

      if (!shouldStrip) return sub;
      return {
        ...sub,
        text: stripAnimationFxTags(sub.text),
      };
    });

    setSubtitles(nextSubs);
    pushToHistory(nextSubs);
  };

  const handleCopySubtitleStyle = (sourceSub: Subtitle) => {
    const idx = subtitles.findIndex((s) => s.id === sourceSub.id);
    if (idx === -1) return;
    const extracted = extractVisualStyleFromSubtitle(sourceSub, idx, assStylesList);
    setCopiedSubtitleStyle(extracted);
    setEditingIndex(idx);
    setStyleCopyFeedbackId(sourceSub.id);
    window.setTimeout(() => {
      setStyleCopyFeedbackId((prev) => (prev === sourceSub.id ? null : prev));
    }, 1500);
  };

  const handleApplyCopiedStyleToIndex = (targetIdx: number) => {
    if (!copiedSubtitleStyle || targetIdx < 0 || targetIdx >= subtitles.length) return;
    const targetSub = subtitles[targetIdx];
    const updatedSub = applyVisualStyleToSubtitle(targetSub, copiedSubtitleStyle);
    const nextSubs = subtitles.map((sub, i) => (i === targetIdx ? updatedSub : sub));
    setSubtitles(nextSubs);
    pushToHistory(nextSubs);
    setEditingIndex(targetIdx);
    setStyleApplyFeedbackId(targetSub.id);
    window.setTimeout(() => {
      setStyleApplyFeedbackId((prev) => (prev === targetSub.id ? null : prev));
    }, 1500);
  };

  const handleApplyCopiedStyleToSubtitle = (targetSub: Subtitle) => {
    const idx = subtitles.findIndex((s) => s.id === targetSub.id);
    if (idx !== -1) {
      handleApplyCopiedStyleToIndex(idx);
    }
  };

  const handleClearCopiedStyle = () => {
    setCopiedSubtitleStyle(null);
    setStyleCopyFeedbackId(null);
    setStyleApplyFeedbackId(null);
  };

  /* findAndReplace has been replaced by BatchEditorModal */

  const handleTimeShift = (shiftMs: number, target: 'all' | 'selected' | 'after') => {
    let newSubs: Subtitle[] = [];
    if (target === 'selected' && editingIndex !== null) {
      newSubs = subtitles.map((sub, i) => {
        if (i === editingIndex) {
          return { ...sub, start: Math.max(0, sub.start + shiftMs / 1000), end: Math.max(0, sub.end + shiftMs / 1000) };
        }
        return sub;
      });
    } else if (target === 'after' && editingIndex !== null) {
      newSubs = subtitles.map((sub, i) => {
        if (i >= editingIndex) {
          return { ...sub, start: Math.max(0, sub.start + shiftMs / 1000), end: Math.max(0, sub.end + shiftMs / 1000) };
        }
        return sub;
      });
    } else {
      newSubs = subtitles.map(sub => ({
        ...sub,
        start: Math.max(0, sub.start + shiftMs / 1000),
        end: Math.max(0, sub.end + shiftMs / 1000)
      }));
    }
    setSubtitles(newSubs);
    pushToHistory(newSubs);
    setShowTimeShiftModal(false);
  };

  const handleSyncSubtitlesToVideo = () => {
    if (!videoUrl) {
      appToast('Please load a video first to sync subtitles.', 'error');
      return;
    }
    if (subtitles.length === 0) {
      appToast('No subtitle lines to sync.', 'error');
      return;
    }
    const videoTime = videoRef.current ? videoRef.current.currentTime : currentTime;
    const refIdx = editingIndex !== null && subtitles[editingIndex] ? editingIndex : 0;
    const refSub = subtitles[refIdx];
    const deltaSec = videoTime - refSub.start;

    const newSubs = subtitles.map((sub) => {
      const duration = Math.max(0.1, sub.end - sub.start);
      const nextStart = Math.max(0, sub.start + deltaSec);
      const nextEnd = Math.max(nextStart + duration, sub.end + deltaSec);
      return { ...sub, start: nextStart, end: nextEnd };
    });

    setSubtitles(newSubs);
    pushToHistory(newSubs);
    const sign = deltaSec >= 0 ? '+' : '';
    appToast(`Synced all ${newSubs.length} lines (${sign}${deltaSec.toFixed(2)}s) to Line #${refIdx + 1} at ${formatTime(videoTime)}`, 'success');
  };

  const addSubtitle = () => {
    const newSub: Subtitle = {
      id: crypto.randomUUID(),
      index: subtitles.length + 1,
      start: currentTime,
      end: currentTime + 2,
      text: "New Subtitle",
      style: assStylesList[0]?.name || "Default",
      layer: 0,
      marginL: 0,
      marginR: 0,
      marginV: 0,
      effect: ''
    };
    const newSubs = [...subtitles, newSub].sort((a, b) => a.start - b.start);
    setSubtitles(newSubs);
    pushToHistory(newSubs);
  };

  const stableSeek = useStableCallback((start: number) => {
    seek(start);
  });
  const stablePlay = useStableCallback((start: number) => {
    seek(start);
    setIsPlaying(true);
    if (videoRef.current) {
        videoRef.current.play().catch(e => console.warn(e));
    }
  });
  const stableEdit = useStableCallback((idx: number) => {
      setEditingIndex(idx);
      setShowTextEditor(true);
  });
  const stableSelect = useStableCallback((idx: number) => {
      setEditingIndex(idx);
      setShowTextEditor(false);
  });
  const stableDelete = useStableCallback(async (idx: number) => {
      const targetSub = subtitles[idx];
      const preview = (targetSub?.text || '').replace(/\{[^}]*\}/g, '').replace(/\\N/g, ' ').trim();
      const shortPreview = preview.length > 60 ? `${preview.slice(0, 60)}...` : preview;
      const ok = await appConfirm(
        shortPreview
          ? `"${shortPreview}" will be removed.`
          : `Are you sure you want to delete line #${idx + 1}?`,
        {
          title: `Delete Line #${idx + 1}?`,
          confirmText: 'Delete',
          cancelText: 'Cancel',
          destructive: true
        }
      );
      if (ok) {
        deleteSubtitle(idx);
      }
  });
  const stableDuplicate = useStableCallback((idx: number) => {
      setDuplicateModalIndex(idx);
  });
  const stableOpenSplit = useStableCallback((idx: number) => {
      setSplitModalIndex(idx);
  });
  const stableOpenMerge = useStableCallback((idx: number) => {
      if (idx < subtitles.length - 1) {
        setMergeModalStartIndex(idx);
      }
  });
  const stableOpenFx = useStableCallback((idx: number) => {
      setEditingIndex(idx);
      setIsAssFxModalOpen(true);
  });
  const stableCopyStyle = useStableCallback((idx: number) => {
      const sub = subtitles[idx];
      if (sub) handleCopySubtitleStyle(sub);
  });
  const stableApplyCopiedStyle = useStableCallback((idx: number) => {
      handleApplyCopiedStyleToIndex(idx);
  });
  const stableUpdateStart = useStableCallback((idx: number, val: number) => {
      updateSubtitle(idx, { start: val });
  });
  const stableUpdateEnd = useStableCallback((idx: number, val: number) => {
      updateSubtitle(idx, { end: val });
  });
  const stableUpdateText = useStableCallback((idx: number, val: string) => {
      updateSubtitle(idx, { text: val }, false);
  });

  const stableUpdateGender = useStableCallback(async (idx: number, gender: 'male' | 'female' | 'other') => {
      const sub = subtitles[idx];
      if (!sub) return;

      const originalText = sub.originalText !== undefined ? sub.originalText : sub.text;

      if (gender === 'other') {
        setSubtitles(prev => {
          const next = [...prev];
          if (!next[idx]) return prev;
          next[idx] = {
            ...next[idx],
            gender: 'other',
            text: originalText,
            originalText
          };
          return next;
        });
        pushToHistory(subtitles);
        return;
      }

      setConvertingGenderIdx(idx);
      try {
        const newText = await convertTextGenderWithAI(sub.text, gender, originalText);
        setSubtitles(prev => {
          const next = [...prev];
          if (!next[idx]) return prev;
          next[idx] = {
            ...next[idx],
            gender,
            text: newText,
            originalText
          };
          return next;
        });
        pushToHistory(subtitles);
      } catch (err) {
        console.error("Gender conversion failed:", err);
      } finally {
        setConvertingGenderIdx(null);
      }
  });

  const stablePushHistory = useStableCallback(() => {
      pushToHistory(subtitles);
  });

  // UI Components
  const effectiveAssStyles = useMemo(() => {
    const needsOverride = Boolean(globalFontOverride) || Math.abs(subScale - 1) > 0.001;
    if (!needsOverride) return assStyles;
    return stringifyASSStyles(
      assStylesList.map((st) => ({
        ...st,
        fontName: globalFontOverride || st.fontName,
        fontSize: Math.max(1, Number((st.fontSize * subScale).toFixed(2))),
      }))
    );
  }, [assStyles, assStylesList, globalFontOverride, subScale]);
  const jassubAssContent = useMemo(() => {
    return stringifyASS(
      assHeader,
      effectiveAssStyles,
      subtitles,
      playResX,
      playResY,
      layoutResX,
      layoutResY,
      wrapStyle
    );
  }, [assHeader, effectiveAssStyles, subtitles, playResX, playResY, layoutResX, layoutResY, wrapStyle]);
  const actualDuration = videoUrl ? duration : Math.max(subtitles.length > 0 ? subtitles[subtitles.length - 1].end + 5 : 60, duration || 60);

  return (
    <div className="relative min-h-screen text-[#e6ebf2] font-sans selection:bg-indigo-500/30 bg-[#05070b] overflow-x-clip">
      {currentView !== 'home' && currentView !== 'editor' && (
        <div className="afx-ambient-glow" aria-hidden="true" />
      )}
      {/* Sidebar Overlay */}
      <AnimatePresence>
        {isSidebarOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsSidebarOpen(false)}
              className="fixed inset-0 bg-black/65 backdrop-blur-sm z-[60]"
            />
            <motion.div
              initial="hidden"
              animate="visible"
              exit="exit"
              variants={sidebarContainerVariants}
              className="fixed inset-y-0 left-0 w-[280px] bg-[#090c12]/95 backdrop-blur-2xl border-r border-white/[0.08] z-[70] flex flex-col shadow-[0_20px_60px_rgba(0,0,0,0.8)]"
            >
              <div className="px-4 py-3.5 border-b border-white/[0.08] flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => { setCurrentView('home'); setIsSidebarOpen(false); }}
                  className="flex items-center gap-2 select-none py-1 cursor-pointer whitespace-nowrap shrink-0 group px-1"
                >
                  <svg
                    viewBox="0 0 64 64"
                    className="w-5 h-5 shrink-0"
                    fill="none"
                    aria-hidden="true"
                  >
                    <rect x="12" y="16" width="22" height="7" rx="3.5" fill="#ffffff" />
                    <rect x="22" y="28" width="28" height="7" rx="3.5" fill="#22d3ee" />
                    <rect x="12" y="40" width="26" height="7" rx="3.5" fill="#ffffff" />
                    <line x1="32" y1="12" x2="32" y2="52" stroke="#ffffff" strokeWidth="2.8" strokeLinecap="round" />
                  </svg>
                  <span className="text-[16px] font-bold tracking-tight text-white">
                    AFXSUBS
                  </span>
                </button>
                <button 
                  onClick={() => setIsSidebarOpen(false)} 
                  className="p-2 text-[#98a2b3] hover:text-white rounded-xl hover:bg-white/[0.06] active:scale-95 transition-all duration-150 cursor-pointer flex items-center justify-center outline-none"
                  aria-label="Close Sidebar"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              
              <div className="flex-1 overflow-y-auto py-5 px-3.5 flex flex-col gap-6 scrollbar-none">
                {/* Navigation Section */}
                <div className="flex flex-col gap-2">
                  <div className="text-[10px] font-semibold text-[#6f7a8e] uppercase tracking-[0.18em] px-3 mb-0.5">Navigation</div>
                  <nav className="flex flex-col gap-1">
                    {[
                      { view: 'home', label: 'Home', icon: Home, color: 'text-violet-300 bg-[#17112e] border-[#4c328a]/70' },
                      { view: 'premium-plan', label: 'Premium Plan', icon: Crown, color: 'text-amber-300 bg-[#241b0a] border-amber-500/40' },
                      { view: 'dashboard', label: 'Projects', icon: Folder, color: 'text-amber-300 bg-[#221a0d] border-amber-500/35' },
                      { view: 'online-subs', label: 'Online Subtitles', icon: Globe, color: 'text-cyan-300 bg-[#0a202b] border-cyan-500/40' },
                      { view: 'mkv-extractor', label: 'MKV Extractor', icon: FileVideo, color: 'text-fuchsia-300 bg-[#24102b] border-fuchsia-500/40' },
                      { view: 'downloads', label: 'Downloads', icon: Download, color: 'text-emerald-300 bg-[#0a221e] border-[#1a5d4a]/80' },
                      { view: 'editor', label: 'Visual Editor', icon: Edit2, color: 'text-blue-300 bg-[#0e1b33] border-[#24467d]/80' },
                      { view: 'style-texts', label: 'Style & Texts', icon: Type, color: 'text-emerald-300 bg-[#0a221e] border-[#1a5d4a]/80' },
                      { view: 'words', label: 'Words Rules', icon: BookOpen, color: 'text-cyan-300 bg-[#0a202b] border-cyan-500/40' },
                      { view: 'fonts', label: 'Font Manager', icon: Languages, color: 'text-pink-300 bg-[#241020] border-pink-500/40' },
                      { view: 'help-guide', label: 'Help & Guide', icon: HelpCircle, color: 'text-indigo-300 bg-[#121633] border-indigo-500/40' }
                    ].map((item) => {
                      const Icon = item.icon;
                      const isActive = currentView === item.view;
                      return (
                        <motion.button
                          key={item.view}
                          variants={sidebarItemVariants}
                          whileTap={{ scale: 0.985 }}
                          onClick={() => { setCurrentView(item.view as any); setIsSidebarOpen(false); }}
                          className={cn(
                            "flex items-center gap-3 px-2.5 py-2 rounded-[14px] text-[13.5px] font-medium transition-all duration-150 cursor-pointer text-left select-none relative group border",
                            isActive 
                              ? "bg-[#11151f] text-white border-white/[0.12] font-semibold shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]" 
                              : "text-[#98a2b3] hover:text-white hover:bg-white/[0.04] border-transparent"
                          )}
                        >
                          <div className={cn(
                            "w-8 h-8 rounded-[10px] flex items-center justify-center transition-colors shrink-0 border",
                            isActive ? item.color : "bg-white/[0.03] border-white/[0.05] text-[#8b95a7] group-hover:text-white group-hover:bg-white/[0.07]"
                          )}>
                            <Icon className="w-4 h-4" strokeWidth={2} />
                          </div>
                          <span className="flex-1 whitespace-nowrap">{item.label}</span>
                        </motion.button>
                      );
                    })}
                  </nav>
                  <div className="mt-1">
                    <PWAInstallButton
                      variant="sidebar"
                      onInstalledOrClosed={() => setIsSidebarOpen(false)}
                    />
                  </div>
                </div>

                {/* Workspace / Media Actions */}
                <div className="flex flex-col gap-2">
                  <div className="text-[10px] font-semibold text-[#6f7a8e] uppercase tracking-[0.18em] px-3 mb-0.5">Workspace</div>
                  <nav className="flex flex-col gap-1">
                    <motion.button 
                      variants={sidebarItemVariants}
                      whileTap={{ scale: 0.985 }}
                      onClick={() => { openVideoPicker(); setCurrentView('editor'); setIsSidebarOpen(false); }} 
                      className="flex items-center gap-3 px-2.5 py-2 rounded-[14px] text-[13.5px] font-medium text-[#98a2b3] hover:text-white hover:bg-white/[0.04] transition-all duration-150 cursor-pointer text-left select-none group border border-transparent"
                    >
                      <div className="w-8 h-8 rounded-[10px] bg-[#0a221e] text-emerald-400 border border-[#1a5d4a]/70 flex items-center justify-center shrink-0">
                        <Video className="w-4 h-4" strokeWidth={2} />
                      </div>
                      <span className="flex-1">Load Video</span>
                    </motion.button>

                    <motion.button 
                      variants={sidebarItemVariants}
                      whileTap={{ scale: 0.985 }}
                      onClick={() => { setIsVideoUrlModalOpen(true); setIsSidebarOpen(false); }} 
                      className="flex items-center gap-3 px-2.5 py-2 rounded-[14px] text-[13.5px] font-medium text-[#98a2b3] hover:text-white hover:bg-white/[0.04] transition-all duration-150 cursor-pointer text-left select-none group border border-transparent"
                    >
                      <div className="w-8 h-8 rounded-[10px] bg-[#0a202b] text-cyan-300 border border-cyan-500/40 flex items-center justify-center shrink-0">
                        <Link2 className="w-4 h-4" strokeWidth={2} />
                      </div>
                      <span className="flex-1">Video from URL</span>
                    </motion.button>

                    <motion.button 
                      variants={sidebarItemVariants}
                      whileTap={{ scale: 0.985 }}
                      onClick={() => { fileInputRef.current?.click(); setCurrentView('editor'); setIsSidebarOpen(false); }} 
                      className="flex items-center gap-3 px-2.5 py-2 rounded-[14px] text-[13.5px] font-medium text-[#98a2b3] hover:text-white hover:bg-white/[0.04] transition-all duration-150 cursor-pointer text-left select-none group border border-transparent"
                    >
                      <div className="w-8 h-8 rounded-[10px] bg-[#0e1b33] text-blue-400 border border-[#24467d]/70 flex items-center justify-center shrink-0">
                        <Upload className="w-4 h-4" strokeWidth={2} />
                      </div>
                      <span className="flex-1">Import Subs</span>
                    </motion.button>

                    <div className="flex flex-col gap-1">
                      <motion.button 
                        variants={sidebarItemVariants}
                        whileTap={{ scale: 0.985 }}
                        onClick={() => setIsExportDropdownOpen(!isExportDropdownOpen)} 
                        className={cn(
                          "flex items-center gap-3 px-2.5 py-2 rounded-[14px] text-[13.5px] font-medium transition-all duration-150 cursor-pointer text-left select-none group border",
                          isExportDropdownOpen ? "text-white bg-[#11151f] border-white/[0.1]" : "text-[#98a2b3] hover:text-white hover:bg-white/[0.04] border-transparent"
                        )}
                      >
                        <div className="w-8 h-8 rounded-[10px] bg-[#17112e] text-violet-300 border border-[#4c328a]/70 flex items-center justify-center shrink-0">
                          <Download className="w-4 h-4" strokeWidth={2} />
                        </div>
                        <span className="flex-1">Export Subtitles</span>
                        {isExportDropdownOpen ? (
                          <ChevronUp className="w-4 h-4 text-violet-300" />
                        ) : (
                          <ChevronDown className="w-4 h-4 text-[#6f7a8e] group-hover:text-white" />
                        )}
                      </motion.button>

                      <AnimatePresence>
                        {isExportDropdownOpen && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: "auto" }}
                            exit={{ opacity: 0, height: 0 }}
                            transition={{ duration: 0.15, ease: "easeOut" }}
                            className="overflow-hidden flex flex-col gap-1 pl-3 mt-1"
                          >
                            {[
                              { id: 'original', label: `Original Format (.${(() => {
                                const activeProject = projects.find(p => p.id === activeProjectId);
                                if (activeProject && activeProject.name) {
                                  const dot = activeProject.name.lastIndexOf('.');
                                  if (dot !== -1) {
                                    const ext = activeProject.name.substring(dot + 1).toLowerCase();
                                    if (['ass', 'srt', 'vtt'].includes(ext)) return ext;
                                  }
                                }
                                return 'ass';
                              })()})`, color: 'text-amber-300' },
                              { id: 'ass', label: '.ASS subtitle file', color: 'text-violet-300' },
                              { id: 'srt', label: '.SRT standard rip', color: 'text-pink-300' },
                              { id: 'vtt', label: '.VTT web text track', color: 'text-cyan-300' }
                            ].map((opt) => (
                              <button
                                key={opt.id}
                                onClick={() => {
                                  downloadFile(opt.id as any);
                                  setIsExportDropdownOpen(false);
                                  setIsSidebarOpen(false);
                                }}
                                className="flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium text-[#98a2b3] hover:text-white transition-all bg-[#070a10] border border-white/[0.06] hover:border-white/[0.14] cursor-pointer"
                              >
                                <span className="truncate">{opt.label}</span>
                                <span className={cn("text-[10px] font-mono font-semibold uppercase ml-1", opt.color)}>
                                  {opt.id}
                                </span>
                              </button>
                            ))}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>

                    {/* 1-Click Telegram Channel Send */}
                    <div className="flex items-center gap-1.5">
                      <motion.button
                        type="button"
                        variants={sidebarItemVariants}
                        whileTap={{ scale: 0.985 }}
                        disabled={isSendingTelegram}
                        onClick={() => {
                          void sendCurrentProjectToTelegram();
                          setIsSidebarOpen(false);
                        }}
                        className="flex-1 flex items-center gap-3 px-2.5 py-2 rounded-[14px] text-[13.5px] font-medium text-[#98a2b3] hover:text-white hover:bg-white/[0.04] border border-transparent hover:border-white/[0.08] transition-all duration-150 cursor-pointer text-left select-none disabled:opacity-50"
                      >
                        <div className="w-8 h-8 rounded-[10px] bg-[#0a1d2d] text-sky-400 flex items-center justify-center shrink-0 border border-sky-500/30">
                          {isSendingTelegram ? (
                            <RefreshCw className="w-4 h-4 animate-spin" />
                          ) : (
                            <Send className="w-4 h-4" strokeWidth={2} />
                          )}
                        </div>
                        <span className="flex-1">
                          {isSendingTelegram ? 'Sending...' : 'Telegram Send'}
                        </span>
                      </motion.button>
                      <button
                        type="button"
                        onClick={() => {
                          setIsTelegramModalOpen(true);
                          setIsSidebarOpen(false);
                        }}
                        className="p-2.5 rounded-[12px] bg-[#0b0e14] hover:bg-white/[0.06] text-[#8b95a7] hover:text-white border border-white/[0.08] transition-all cursor-pointer shrink-0"
                        title="Telegram Channel Settings"
                      >
                        <Settings className="w-4 h-4" />
                      </button>
                    </div>

                    {/* FFmpeg & libass Hardsub Studio */}
                    <motion.button
                      type="button"
                      variants={sidebarItemVariants}
                      whileTap={{ scale: 0.985 }}
                      onClick={() => {
                        setFfmpegInitialTab('export');
                        setIsFFmpegModalOpen(true);
                        setIsSidebarOpen(false);
                      }}
                      className="flex items-center gap-3 px-2.5 py-2 rounded-[14px] text-[13.5px] font-medium text-[#98a2b3] hover:text-white hover:bg-white/[0.04] border border-transparent transition-all duration-150 cursor-pointer text-left select-none"
                    >
                      <div className="w-8 h-8 rounded-[10px] bg-[#0a221e] text-emerald-400 flex items-center justify-center shrink-0 border border-[#1a5d4a]/70">
                        <Film className="w-4 h-4" strokeWidth={2} />
                      </div>
                      <span className="flex-1">FFmpeg Burn-In</span>
                    </motion.button>

                    {/* Aegisub Automation Macros */}
                    <motion.button
                      type="button"
                      variants={sidebarItemVariants}
                      whileTap={{ scale: 0.985 }}
                      onClick={() => {
                        setIsAutomationModalOpen(true);
                        setIsSidebarOpen(false);
                      }}
                      className="flex items-center gap-3 px-2.5 py-2 rounded-[14px] text-[13.5px] font-medium text-[#98a2b3] hover:text-white hover:bg-white/[0.04] border border-transparent transition-all duration-150 cursor-pointer text-left select-none"
                    >
                      <div className="w-8 h-8 rounded-[10px] bg-[#17112e] text-violet-300 flex items-center justify-center shrink-0 border border-[#4c328a]/70">
                        <Wand2 className="w-4 h-4" strokeWidth={2} />
                      </div>
                      <span className="flex-1">Automation</span>
                    </motion.button>

                    {/* STC-style ASS Code Studio */}
                    <motion.button
                      type="button"
                      variants={sidebarItemVariants}
                      whileTap={{ scale: 0.985 }}
                      onClick={() => {
                        setIsAssCodeModalOpen(true);
                        setIsSidebarOpen(false);
                      }}
                      className="flex items-center gap-3 px-2.5 py-2 rounded-[14px] text-[13.5px] font-medium text-[#98a2b3] hover:text-white hover:bg-white/[0.04] border border-transparent transition-all duration-150 cursor-pointer text-left select-none"
                    >
                      <div className="w-8 h-8 rounded-[10px] bg-[#0a202b] text-cyan-300 flex items-center justify-center shrink-0 border border-cyan-500/35">
                        <Code2 className="w-4 h-4" strokeWidth={2} />
                      </div>
                      <span className="flex-1">ASS Code Studio</span>
                    </motion.button>

                    {/* Aegisub Studio Suite */}
                    <motion.button
                      type="button"
                      variants={sidebarItemVariants}
                      whileTap={{ scale: 0.985 }}
                      onClick={() => {
                        setIsAegisubSuiteOpen(true);
                        setIsSidebarOpen(false);
                      }}
                      className="flex items-center gap-3 px-2.5 py-2 rounded-[14px] text-[13.5px] font-medium text-[#98a2b3] hover:text-white hover:bg-white/[0.04] border border-transparent transition-all duration-150 cursor-pointer text-left select-none"
                    >
                      <div className="w-8 h-8 rounded-[10px] bg-white/[0.05] flex items-center justify-center shrink-0 border border-white/[0.08]">
                        <img src={getAegisubIcon('resample_toolbutton', 24)} alt="" className="w-4 h-4" draggable={false} />
                      </div>
                      <span className="flex-1">Aegisub Suite</span>
                    </motion.button>

                    {/* 2D Geometry & Vector Draw */}
                    <motion.button
                      type="button"
                      variants={sidebarItemVariants}
                      whileTap={{ scale: 0.985 }}
                      onClick={() => {
                        setIsGeometryModalOpen(true);
                        setIsSidebarOpen(false);
                      }}
                      className="flex items-center gap-3 px-2.5 py-2 rounded-[14px] text-[13.5px] font-medium text-[#98a2b3] hover:text-white hover:bg-white/[0.04] border border-transparent transition-all duration-150 cursor-pointer text-left select-none"
                    >
                      <div className="w-8 h-8 rounded-[10px] bg-[#241b0a] text-amber-300 flex items-center justify-center shrink-0 border border-amber-500/30">
                        <Crosshair className="w-4 h-4" strokeWidth={2} />
                      </div>
                      <span className="flex-1">Geometry &amp; Clip</span>
                    </motion.button>

                  </nav>
                </div>

                {/* User & Subscription Section */}
                <div className="mt-auto pt-4 border-t border-white/[0.06] flex flex-col gap-2.5 px-1 shrink-0">
                  {firebaseUser ? (
                    <div 
                      onClick={() => { setIsProfileOpen(true); setIsSidebarOpen(false); }}
                      className="flex items-center gap-3 bg-[#070a10] hover:bg-[#0e131d] cursor-pointer border border-white/[0.07] hover:border-violet-500/30 p-2.5 rounded-2xl relative overflow-hidden group transition-all"
                    >
                      <div className="absolute inset-0 bg-gradient-to-r from-purple-500/10 to-cyan-500/10 opacity-0 group-hover:opacity-100 transition-opacity" />
                      
                      {firebaseUser.photoURL ? (
                        <img 
                          src={firebaseUser.photoURL} 
                          referrerPolicy="no-referrer"
                          alt="Profile" 
                          className="w-9 h-9 rounded-xl object-cover border border-white/10"
                        />
                      ) : (
                        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center text-white font-bold text-sm border border-white/10 shrink-0">
                          {firebaseUser.email?.[0].toUpperCase() || 'G'}
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-bold text-white truncate">{firebaseUser.displayName || firebaseUser.email?.split('@')[0]}</p>
                        <p className="text-[10px] text-[#818cf8] truncate">{firebaseUser.email}</p>
                      </div>
                    </div>
                  ) : customUser ? (
                    <div
                      onClick={() => {
                        setIsProfileOpen(true);
                        setIsSidebarOpen(false);
                      }}
                      className="flex items-center gap-3 p-2.5 bg-[#0b0e14] border border-white/[0.08] rounded-2xl cursor-pointer hover:border-cyan-500/30 transition-all"
                    >
                      <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center text-white font-bold text-sm border border-white/10 shrink-0">
                        {(customUser.displayName || customUser.username)[0].toUpperCase()}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-bold text-white truncate">{customUser.displayName || customUser.username}</p>
                        <p className="text-[10px] text-cyan-400 truncate">@{customUser.username}</p>
                      </div>
                    </div>
                  ) : Capacitor.isNativePlatform() ? (
                    <button
                      type="button"
                      onClick={() => {
                        setIsUserAuthOpen(true);
                        setIsSidebarOpen(false);
                      }}
                      className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-bold text-xs py-2.5 px-3 rounded-2xl transition-all shadow-lg shadow-cyan-500/20 border border-cyan-400/30 cursor-pointer active:scale-95"
                    >
                      <span>Account Login / Signup</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={isSigningIn}
                      onClick={() => {
                        handleGoogleSignIn();
                        setIsSidebarOpen(false);
                      }}
                      className={cn(
                        "w-full flex items-center justify-center gap-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-xs py-2.5 px-3 rounded-2xl transition-all shadow-lg shadow-blue-500/20 border border-blue-400/30 cursor-pointer active:scale-95",
                        isSigningIn && "opacity-70 cursor-not-allowed pointer-events-none"
                      )}
                    >
                      <svg className="w-4 h-4 shrink-0 bg-white rounded-full p-0.5" viewBox="0 0 24 24">
                        <path fill="#EA4335" d="M12 5c1.6 0 3 .6 4.1 1.6l3.1-3.1C17.3 1.7 14.8 1 12 1 7.5 1 3.7 3.6 1.9 7.3l3.7 2.9C6.5 7.2 9 5 12 5z"/>
                        <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.6h6.5c-.3 1.5-1.1 2.8-2.4 3.7l3.7 2.9c2.2-2 3.7-5 3.7-8.9z"/>
                        <path fill="#FBBC05" d="M5.6 14.8c-.2-.7-.4-1.5-.4-2.3s.2-1.6.4-2.3L1.9 7.3C.7 9.7 0 12.3 0 15s.7 5.3 1.9 7.7l3.7-2.9z"/>
                        <path fill="#34A853" d="M12 23c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3 0-5.5-2.2-6.4-5.2L1.9 16C3.7 19.7 7.5 23 12 23z"/>
                      </svg>
                      <span>{isSigningIn ? 'Signing in...' : 'Sign in with Google'}</span>
                    </button>
                  )}

                  {/* Rating / Plan Selection */}
                  <div className="bg-[#0b0e14] border border-white/[0.08] rounded-2xl p-3 flex flex-col gap-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-medium text-[#8b95a7]">Active Plan</span>
                      <span className="text-[11px] font-semibold font-mono text-violet-300 uppercase">
                        {effectivePlan}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setIsBillingOpen(true);
                        setIsSidebarOpen(false);
                      }}
                      className="w-full flex items-center justify-center gap-1.5 bg-[#151a28] hover:bg-[#1c2336] text-white font-semibold text-xs py-2 rounded-xl transition-all cursor-pointer border border-white/[0.12] hover:border-indigo-400/45"
                    >
                      <CreditCard className="w-3.5 h-3.5 text-indigo-300" /> Manage Plans
                    </button>

                    {isOwnerEmail(firebaseUser?.email) && (
                      <button
                        type="button"
                        onClick={() => {
                          setIsAdminConsoleOpen(true);
                          setIsSidebarOpen(false);
                        }}
                        className="w-full flex items-center justify-center gap-1.5 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 font-semibold text-xs py-2 rounded-xl transition-all cursor-pointer border border-amber-500/25"
                      >
                        <Shield className="w-3.5 h-3.5" /> Admin Console
                      </button>
                    )}
                  </div>

                  {/* Sign Out Button */}
                  {(firebaseUser || customUser) && (
                    <button
                      type="button"
                      onClick={() => {
                        handleCustomLogout();
                        setIsSidebarOpen(false);
                      }}
                      className="flex items-center justify-center gap-2 px-3 py-1.5 text-[10px] font-semibold text-zinc-400 hover:text-red-400 hover:bg-red-500/5 border border-transparent hover:border-red-500/10 rounded-xl transition-all cursor-pointer uppercase tracking-widest mt-0.5"
                    >
                      <LogOut className="w-3 h-3" /> Sign Out
                    </button>
                  )}
                </div>

              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Header */}
      {(currentView === 'home' || currentView === 'fonts' || currentView === 'style-texts' || currentView === 'help-guide' || currentView === 'premium-plan' || currentView === 'online-subs' || currentView === 'downloads' || currentView === 'mkv-extractor') && (
      <motion.header
        initial={currentView === 'home' ? { y: -12, opacity: 0 } : false}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        className="sticky top-0 z-50 afx-studio-header px-3 sm:px-4 py-2.5 sm:py-3 flex items-center justify-between gap-2"
      >
        <div className="flex items-center gap-2 sm:gap-3.5 min-w-0">
          <button
            onClick={() => setIsSidebarOpen(true)}
            className="p-2 -ml-1.5 text-[#c5ccd6] hover:text-white rounded-xl hover:bg-white/[0.06] active:scale-95 transition-all duration-150 cursor-pointer outline-none flex items-center justify-center min-h-[40px] min-w-[40px]"
            aria-label="Open Sidebar"
          >
            <Menu className="w-5 h-5" strokeWidth={2.2} />
          </button>
          <button
            type="button"
            onClick={() => setCurrentView('home')}
            className="flex items-center gap-2 select-none py-1 cursor-pointer whitespace-nowrap shrink-0 group"
          >
            <svg
              viewBox="0 0 64 64"
              className="w-5 h-5 shrink-0 transition-opacity group-hover:opacity-85"
              fill="none"
              aria-hidden="true"
            >
              <rect x="12" y="16" width="22" height="7" rx="3.5" fill="#ffffff" />
              <rect x="22" y="28" width="28" height="7" rx="3.5" fill="#22d3ee" />
              <rect x="12" y="40" width="26" height="7" rx="3.5" fill="#ffffff" />
              <line x1="32" y1="12" x2="32" y2="52" stroke="#ffffff" strokeWidth="2.8" strokeLinecap="round" />
            </svg>
            <span className="text-[16px] sm:text-[17px] font-bold tracking-tight text-white">
              AFXSUBS
            </span>
          </button>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {!Capacitor.isNativePlatform() && <PWAInstallButton variant="header" />}
          {firebaseUser ? (
            <div className="flex items-center gap-2">
              {isOwnerEmail(firebaseUser.email) && (
                <button
                  type="button"
                  onClick={() => setIsAdminConsoleOpen(true)}
                  className="px-2.5 py-1 bg-purple-500/15 hover:bg-purple-500/25 text-purple-300 border border-purple-500/30 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0"
                  title="Owner Admin Console"
                >
                  <Shield className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Admin</span>
                </button>
              )}
              <div
                onClick={() => setIsProfileOpen(true)}
                className="flex items-center gap-2 bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 px-2.5 py-1 rounded-xl cursor-pointer transition-all"
              >
                {firebaseUser.photoURL ? (
                  <img src={firebaseUser.photoURL} referrerPolicy="no-referrer" alt="" className="w-5 h-5 rounded-full object-cover" />
                ) : (
                  <div className="w-5 h-5 rounded-full bg-purple-600 text-[10px] font-bold flex items-center justify-center text-white">
                    {firebaseUser.email?.[0].toUpperCase() || 'G'}
                  </div>
                )}
                <span className="text-xs font-semibold text-zinc-200 max-w-[120px] truncate hidden sm:inline">{firebaseUser.displayName || firebaseUser.email?.split('@')[0]}</span>
              </div>
              <button
                onClick={handleSignOut}
                className="px-2.5 py-1 bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1 whitespace-nowrap shrink-0"
                title="Sign Out"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Log out</span>
              </button>
            </div>
          ) : customUser ? (
            <div className="flex items-center gap-2">
              <div
                onClick={() => setIsProfileOpen(true)}
                className="flex items-center gap-2 bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 px-2.5 py-1 rounded-xl cursor-pointer transition-all"
              >
                <div className="w-5 h-5 rounded-full bg-cyan-600 text-[10px] font-bold flex items-center justify-center text-white">
                  {(customUser.displayName || customUser.username)[0].toUpperCase()}
                </div>
                <span className="text-xs font-semibold text-zinc-200 max-w-[120px] truncate hidden sm:inline">{customUser.displayName || customUser.username}</span>
              </div>
              <button
                onClick={handleCustomLogout}
                className="px-2.5 py-1 bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1 whitespace-nowrap shrink-0"
                title="Sign Out"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Log out</span>
              </button>
            </div>
          ) : Capacitor.isNativePlatform() ? (
            <motion.button
              type="button"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => setIsUserAuthOpen(true)}
              className="relative overflow-hidden group flex items-center gap-2 px-4 h-[42px] bg-[#11151e] hover:bg-[#171d29] text-white rounded-full text-[14px] font-bold transition-colors duration-150 cursor-pointer border border-cyan-400/30 hover:border-cyan-400/50 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] whitespace-nowrap shrink-0"
            >
              <span className="relative home-text-shimmer-white">Account Login</span>
            </motion.button>
          ) : (
            <motion.button
              type="button"
              disabled={isSigningIn}
              whileHover={isSigningIn ? undefined : { scale: 1.02 }}
              whileTap={isSigningIn ? undefined : { scale: 0.97 }}
              onClick={handleGoogleSignIn}
              className={cn(
                "relative overflow-hidden group flex items-center gap-2.5 pl-2.5 pr-4 h-[42px] bg-[#11151e] hover:bg-[#171d29] text-white rounded-full text-[14px] font-bold transition-colors duration-150 cursor-pointer border border-white/[0.17] hover:border-white/[0.28] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] whitespace-nowrap shrink-0",
                isSigningIn && "opacity-70 cursor-not-allowed pointer-events-none"
              )}
            >
              <span className="pointer-events-none absolute inset-0 w-1/2 bg-gradient-to-r from-transparent via-white/[0.14] to-transparent home-btn-auto-sheen" />
              <span className="pointer-events-none absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-700 bg-gradient-to-r from-transparent via-white/[0.08] to-transparent" />
              <span className="relative w-[26px] h-[26px] rounded-full bg-white flex items-center justify-center shrink-0 shadow-sm">
                <svg className="w-[17px] h-[17px]" viewBox="0 0 24 24" aria-hidden="true">
                  <path fill="#EA4335" d="M12 5c1.6 0 3 .6 4.1 1.6l3.1-3.1C17.3 1.7 14.8 1 12 1 7.5 1 3.7 3.6 1.9 7.3l3.7 2.9C6.5 7.2 9 5 12 5z"/>
                  <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.6h6.5c-.3 1.5-1.1 2.8-2.4 3.7l3.7 2.9c2.2-2 3.7-5 3.7-8.9z"/>
                  <path fill="#FBBC05" d="M5.6 14.8c-.2-.7-.4-1.5-.4-2.3s.2-1.6.4-2.3L1.9 7.3C.7 9.7 0 12.3 0 15s.7 5.3 1.9 7.7l3.7-2.9z"/>
                  <path fill="#34A853" d="M12 23c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3 0-5.5-2.2-6.4-5.2L1.9 16C3.7 19.7 7.5 23 12 23z"/>
                </svg>
              </span>
              <span className="relative home-text-shimmer-white">{isSigningIn ? 'Signing in...' : 'Google Login'}</span>
            </motion.button>
          )}
        </div>
      </motion.header>
      )}

      {authError && !firebaseUser && (
        <div className="bg-red-500/10 border-b border-red-500/25 px-4 py-2 text-xs text-red-200 flex items-center justify-between gap-2 z-40">
          <div className="flex items-center gap-2 min-w-0">
            <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
            <span className="break-words">{authError}</span>
          </div>
          <button
            type="button"
            onClick={() => setAuthError(null)}
            className="p-1 rounded-md hover:bg-white/10 text-red-300 shrink-0 cursor-pointer"
            aria-label="Dismiss sign-in message"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {firestoreQuotaExceeded && !quotaBannerDismissed && (
        <div className="bg-amber-500/10 border-b border-amber-500/25 px-4 py-2 text-xs text-amber-200 flex flex-wrap items-center justify-between gap-2 z-40">
          <div className="flex items-center gap-2 min-w-0">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
            <span className="truncate sm:whitespace-normal">
              Firestore daily free-tier write limit aaj ke liye full ho gayi hai. Aapke edits locally browser me safe save ho rahe hain — quota kal reset hoga.
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={async () => {
                await resetWriteQuotaStatus();
                if (firebaseUser) {
                  loadUserProjectsFromFirestore(firebaseUser.uid);
                }
              }}
              className="px-2.5 py-1 rounded-md bg-white/10 hover:bg-white/20 text-amber-100 font-semibold text-[11px] transition-colors cursor-pointer"
            >
              Retry Sync
            </button>
            {isOwnerEmail(firebaseUser?.email) && (
              <a
                href={FIRESTORE_UPGRADE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="px-2.5 py-1 rounded-md bg-amber-400 text-zinc-950 font-bold text-[11px] hover:bg-amber-300 transition-colors"
              >
                Firebase Console
              </a>
            )}
            <button
              type="button"
              onClick={() => setQuotaBannerDismissed(true)}
              className="p-1 text-amber-300 hover:text-white cursor-pointer"
              aria-label="Dismiss quota notice"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {currentView === 'dashboard' && (
        <>
        <Dashboard 
          projects={projects} 
          linkedVideosMap={linkedVideosMap}
          onBack={() => setCurrentView('home')} 
          activeUsername={customUser ? customUser.username : (firebaseUser ? firebaseUser.email?.split('@')[0] : null)}
          onCloudSync={() => {
            if (customUser) {
              syncCloudProjects(customUser.username);
            } else if (firebaseUser) {
              loadUserProjectsFromFirestore(firebaseUser.uid);
            }
          }}
          isSyncing={isCloudSyncing}
          cloudSyncMessage={cloudSyncMessage}
          onSendToTelegram={sendDashboardProjectToTelegram}
          onOpenTelegramSettings={() => setIsTelegramModalOpen(true)}
          sendingTelegramProjectId={sendingTelegramProjectId}
          onOpenProject={openProjectById}
          onOpenRawEditor={async (id) => {
             try {
               let data = await get(`afx_project_${id}`);
               if (!data && customUser) {
                 const { projectDetails } = await fetchUserProjectsFromCloud(customUser.username);
                 if (projectDetails[id]) {
                   data = projectDetails[id];
                   await idbSet(`afx_project_${id}`, data);
                 }
               }
               if (!data && firebaseUser) {
                 const cloudSnap = await getDoc(doc(db, 'users', firebaseUser.uid, 'projects', id));
                 if (cloudSnap.exists()) {
                   data = cloudSnap.data();
                 }
               }
               if (data) {
                 const rawData = stringifyASS(
                   data.assHeader || '[Script Info]\nScriptType: v4.00+\n',
                   stringifyASSStyles(data.assStylesList || []),
                   data.subtitles || [],
                   data.playResX || 1280,
                   data.playResY || 720,
                   data.layoutResX || data.playResX || 1280,
                   data.layoutResY || data.playResY || 720,
                   data.wrapStyle || 0
                 );
                 setProjectToEditRaw(id);
                 setRawProjectEditorContent(rawData);
               }
             } catch (err) {
               console.error("Error loading raw project:", err);
             }
          }}
          onCreateProject={() => {
             fileInputRef.current?.click();
          }}
          onDownloadProject={async (id) => {
             try {
               let data = await get(`afx_project_${id}`);
               if (!data && customUser) {
                 const { projectDetails } = await fetchUserProjectsFromCloud(customUser.username);
                 if (projectDetails[id]) {
                   data = projectDetails[id];
                   await idbSet(`afx_project_${id}`, data);
                 }
               }
               if (!data && firebaseUser) {
                 const cloudSnap = await getDoc(doc(db, 'users', firebaseUser.uid, 'projects', id));
                 if (cloudSnap.exists()) {
                   data = cloudSnap.data();
                 }
               }
               if (data) {
                 const project = projects.find(p => p.id === id);
                 let fileName = project ? project.name : 'subtitle';
                 if (fileName.lastIndexOf('.') !== -1) {
                   fileName = fileName.substring(0, fileName.lastIndexOf('.'));
                 }
                 const content = stringifyASS(
                   data.assHeader || '', 
                   data.assStyles || '', 
                   data.subtitles || [], 
                   data.playResX || 1280, 
                   data.playResY || 720, 
                   data.layoutResX || data.playResX || 1280, 
                   data.layoutResY || data.playResY || 720,
                   data.wrapStyle || 0
                 );
                 await saveTextFileToDevice(`${fileName}.ass`, content);
               } else {
                 appToast('Project data not found.', 'error');
               }
             } catch (err) {
               console.error("Error downloading project:", err);
               appToast("Failed to load project from database.", "error");
             }
          }}
          onDeleteProject={async (id) => {
             await del(`afx_project_${id}`);
             await del(`afx_project_ref_${id}`);
             if (customUser) {
               deleteProjectFromCloud(customUser.username, id);
             } else if (firebaseUser && !isWriteQuotaExceeded()) {
               void safeFirestoreWrite(
                 () => deleteDoc(doc(db, 'users', firebaseUser.uid, 'projects', id)),
                 OperationType.DELETE,
                 `users/${firebaseUser.uid}/projects/${id}`,
                 4000
               );
             }
             setProjects(current => {
                 const newP = current.filter(p => p.id !== id);
                 idbSet('afx_projects', newP);
                 return newP;
             });
             if (activeProjectId === id) setActiveProjectId(null);
          }}
           onRenameProject={(id, newName) => {
              setProjects(current => {
                  const next = current.map(p => p.id === id ? { ...p, name: newName, lastModified: Date.now() } : p);
                  idbSet('afx_projects', next);
                  if (customUser) {
                    const p = next.find(item => item.id === id);
                    if (p) {
                      get(`afx_project_${id}`).then(pData => {
                        if (pData) saveProjectToCloud(customUser.username, p, pData);
                      });
                    }
                  } else if (firebaseUser && !isWriteQuotaExceeded()) {
                    void safeFirestoreWrite(
                      () =>
                        setDoc(
                          doc(db, 'users', firebaseUser.uid, 'projects', id),
                          { name: newName, lastModified: Date.now() },
                          { merge: true }
                        ),
                      OperationType.UPDATE,
                      `users/${firebaseUser.uid}/projects/${id}`,
                      4000
                    );
                  }
                  return next;
              });
           }}
        />
        {projectToEditRaw && (
          <ProjectRawEditorModal
            initialContent={rawProjectEditorContent}
            onClose={() => setProjectToEditRaw(null)}
            onSave={async (parsed) => {
              try {
                const existingData = await get(`afx_project_${projectToEditRaw}`);
                if (existingData) {
                  const updatedData = {
                    ...existingData,
                    assHeader: parsed.header || existingData.assHeader,
                    assStyles: parsed.styles || existingData.assStyles,
                    playResX: parsed.playResX || existingData.playResX,
                    playResY: parsed.playResY || existingData.playResY,
                    layoutResX: parsed.layoutResX || existingData.layoutResX,
                    layoutResY: parsed.layoutResY || existingData.layoutResY,
                    wrapStyle: parsed.wrapStyle ?? existingData.wrapStyle,
                    assStylesList: parsed.stylesList || existingData.assStylesList,
                    subtitles: parsed.subtitles || existingData.subtitles,
                    subtitleCount: parsed.subtitles?.length || existingData.subtitleCount,
                    readyCount: parsed.subtitles?.length || existingData.readyCount,
                    lastModified: Date.now()
                  };
                  await idbSet(`afx_project_${projectToEditRaw}`, updatedData);
                  
                  // If we are currently viewing this project, update those states too
                  if (activeProjectId === projectToEditRaw) {
                    setAssHeader(updatedData.assHeader);
                    setAssStyles(updatedData.assStyles);
                    setAssStylesList(updatedData.assStylesList);
                    setPlayResX(updatedData.playResX);
                    setPlayResY(updatedData.playResY);
                    setLayoutResX(updatedData.layoutResX);
                    setLayoutResY(updatedData.layoutResY);
                    setWrapStyle(updatedData.wrapStyle || 0);
                    setSubtitles(updatedData.subtitles);
                    setHistory([updatedData.subtitles]);
                    setHistoryIndex(0);
                  }
                  
                  // Update top-level projects listing
                  setProjects(current => {
                    const idx = current.findIndex(p => p.id === projectToEditRaw);
                    if (idx !== -1) {
                       const next = [...current];
                       next[idx] = { ...next[idx], subtitleCount: updatedData.subtitleCount, readyCount: updatedData.readyCount, lastModified: updatedData.lastModified };
                       idbSet('afx_projects', next);
                       return next;
                    }
                    return current;
                  });
                  setProjectToEditRaw(null);
                  appToast('Project updated successfully.', 'success');
                }
              } catch (e) {
                console.error("Error saving raw project:", e);
                appToast("Failed to save changes.", "error");
              }
            }}
          />
        )}
        </>
      )}

      {(currentView === 'home' || currentView === 'fonts' || currentView === 'editor' || currentView === 'style-texts' || currentView === 'words' || currentView === 'help-guide' || currentView === 'premium-plan' || currentView === 'online-subs' || currentView === 'downloads' || currentView === 'mkv-extractor') && (
        <main className={cn(
          "mx-auto flex flex-col w-full",
          currentView === 'editor'
            ? "gap-0 p-0 w-full max-w-none"
            : currentView === 'words'
              ? "gap-3 sm:gap-6 p-0 sm:p-2 w-full max-w-none"
              : currentView === 'home'
                ? "gap-3 sm:gap-5 px-3.5 sm:px-6 pt-3 pb-24 max-w-6xl"
                : "gap-3 sm:gap-6 px-3 sm:px-4 py-3 sm:py-4 max-w-4xl pb-[max(5.5rem,env(safe-area-inset-bottom))]"
        )}>
        {currentView === 'words' && (
          <WordDictionaryManager 
            onBackToEditor={() => setCurrentView('editor')} 
            onOpenGrammarModal={() => setIsGrammarRulesModalOpen(true)}
          />
        )}

        {currentView === 'home' && (
          <div className="relative flex-1 overflow-x-clip pt-6 sm:pt-14 pb-12 px-0 sm:px-4 flex flex-col items-center">
            {/* Subtle breathing studio ambient glow behind hero */}
            <motion.div
              aria-hidden="true"
              animate={{
                opacity: [0.45, 0.72, 0.45],
                scale: [0.96, 1.06, 0.96],
              }}
              transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
              className="pointer-events-none absolute -top-10 left-1/2 -translate-x-1/2 w-[340px] sm:w-[620px] h-[240px] sm:h-[320px] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(99,102,241,0.16)_0%,rgba(56,189,248,0.08)_42%,transparent_72%)] blur-2xl"
            />

            {/* Option 1: CapCut Vibe Hero Card + Quick Actions */}
            <div className="relative z-10 w-full max-w-[440px] md:max-w-5xl mx-auto mb-4 space-y-2.5">
              {/* Vibrant CapCut-style Hero Card */}
              <button
                type="button"
                onClick={() => setCurrentView('editor')}
                className="w-full relative overflow-hidden bg-gradient-to-br from-cyan-500 via-blue-600 to-indigo-600 hover:brightness-110 rounded-[22px] px-5 py-5 text-center text-white transition-all active:scale-[0.99] cursor-pointer shadow-[0_14px_38px_rgba(6,182,212,0.28)]"
              >
                <div className="w-11 h-11 rounded-2xl bg-white/20 backdrop-blur-sm mx-auto mb-2.5 flex items-center justify-center shadow-inner">
                  <Plus className="w-6 h-6 text-white" strokeWidth={2.6} />
                </div>
                <div className="text-[17px] sm:text-lg font-extrabold tracking-tight">
                  {activeProjectId ? 'Continue Subtitle Project' : 'New Subtitle Project'}
                </div>
                <div className="text-[11px] text-white/85 mt-1 truncate max-w-xs mx-auto">
                  {activeProjectId
                    ? `${projects.find((p) => p.id === activeProjectId)?.name || 'Open Editor'} • Tap to resume`
                    : 'Tap to open Editor, Video Folders or Import .ASS'}
                </div>
              </button>

              {/* 2-Column Secondary Actions: Load Video & Import Subs */}
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => { openVideoPicker(); setCurrentView('editor'); }}
                  className="bg-[#0b0f17] hover:bg-[#101725] border border-white/[0.08] hover:border-emerald-500/40 rounded-2xl py-3 px-3 flex items-center justify-center gap-2 transition-all active:scale-[0.98] cursor-pointer"
                >
                  <Video className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span className="text-xs font-bold text-emerald-300 truncate">Load Video</span>
                </button>

                <button
                  type="button"
                  onClick={() => { fileInputRef.current?.click(); setCurrentView('editor'); }}
                  className="bg-[#0b0f17] hover:bg-[#101725] border border-white/[0.08] hover:border-purple-500/40 rounded-2xl py-3 px-3 flex items-center justify-center gap-2 transition-all active:scale-[0.98] cursor-pointer"
                >
                  <Upload className="w-4 h-4 text-purple-400 shrink-0" />
                  <span className="text-xs font-bold text-purple-300 truncate">Import Subs</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => setCurrentView('online-subs')}
                className="w-full bg-[#0b0f17] hover:bg-[#101725] border border-white/[0.08] hover:border-cyan-500/40 rounded-2xl py-2.5 px-3 flex items-center justify-center gap-2 transition-all active:scale-[0.99] cursor-pointer"
              >
                <Globe className="w-4 h-4 text-cyan-400 shrink-0" />
                <span className="text-xs font-bold text-cyan-300 truncate">Search Anime Subtitles Online</span>
              </button>
            </div>

            {/* Quick Studio Shortcuts (App-style 4-tile row) */}
            <div className="relative z-10 grid grid-cols-4 gap-2 w-full max-w-[440px] md:max-w-5xl mx-auto mb-4">
              <button
                type="button"
                onClick={() => setCurrentView('fonts')}
                className="bg-[#0b0f17] hover:bg-[#101725] border border-white/[0.08] rounded-2xl py-2.5 px-2 flex flex-col items-center gap-1.5 cursor-pointer active:scale-95 transition-all"
              >
                <div className="w-8 h-8 rounded-xl bg-cyan-500/12 text-cyan-300 flex items-center justify-center">
                  <Type className="w-4 h-4" />
                </div>
                <span className="text-[10.5px] font-semibold text-zinc-200">Fonts</span>
              </button>
              <button
                type="button"
                onClick={() => setCurrentView('style-texts')}
                className="bg-[#0b0f17] hover:bg-[#101725] border border-white/[0.08] rounded-2xl py-2.5 px-2 flex flex-col items-center gap-1.5 cursor-pointer active:scale-95 transition-all"
              >
                <div className="w-8 h-8 rounded-xl bg-purple-500/12 text-purple-300 flex items-center justify-center">
                  <Sparkles className="w-4 h-4" />
                </div>
                <span className="text-[10.5px] font-semibold text-zinc-200">Styles</span>
              </button>
              <button
                type="button"
                onClick={() => setCurrentView('words')}
                className="bg-[#0b0f17] hover:bg-[#101725] border border-white/[0.08] rounded-2xl py-2.5 px-2 flex flex-col items-center gap-1.5 cursor-pointer active:scale-95 transition-all"
              >
                <div className="w-8 h-8 rounded-xl bg-emerald-500/12 text-emerald-300 flex items-center justify-center">
                  <BookOpen className="w-4 h-4" />
                </div>
                <span className="text-[10.5px] font-semibold text-zinc-200">Words</span>
              </button>
              <button
                type="button"
                onClick={() => setIsTelegramModalOpen(true)}
                className="bg-[#0b0f17] hover:bg-[#101725] border border-white/[0.08] rounded-2xl py-2.5 px-2 flex flex-col items-center gap-1.5 cursor-pointer active:scale-95 transition-all"
              >
                <div className="w-8 h-8 rounded-xl bg-sky-500/12 text-sky-300 flex items-center justify-center">
                  <Send className="w-4 h-4" />
                </div>
                <span className="text-[10.5px] font-semibold text-zinc-200">Telegram</span>
              </button>
            </div>

            {/* Recent Projects Strip right on Home */}
            {projects.length > 0 && (
              <div className="relative z-10 w-full max-w-[440px] md:max-w-5xl mx-auto mb-5">
                <div className="flex items-center justify-between mb-2 px-1">
                  <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">Recent Projects</span>
                  <button
                    type="button"
                    onClick={() => setCurrentView('dashboard')}
                    className="text-xs font-semibold text-cyan-400 hover:text-cyan-300 cursor-pointer"
                  >
                    See all ({projects.length}) →
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                  {projects.slice(0, 4).map((proj) => (
                    <div
                      key={proj.id}
                      onClick={() => openProjectById(proj.id)}
                      className="bg-[#0b0f17] hover:bg-[#101725] border border-white/[0.08] rounded-2xl p-3 flex items-center justify-between gap-3 cursor-pointer active:scale-[0.99] transition-all"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {linkedVideosMap[proj.id]?.thumbnail ? (
                          <div className="w-14 h-10 rounded-xl overflow-hidden border border-white/10 shrink-0 bg-black relative">
                            <img
                              src={linkedVideosMap[proj.id].thumbnail}
                              alt=""
                              className="w-full h-full object-cover"
                            />
                          </div>
                        ) : (
                          <div className="w-10 h-9 rounded-xl bg-cyan-500/12 border border-cyan-500/25 text-cyan-300 text-[10px] font-extrabold flex items-center justify-center shrink-0">
                            ASS
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-zinc-100 truncate">{proj.name}</div>
                          <div className="text-[9.5px] leading-none text-zinc-500 mt-0.5">
                            {proj.subtitleCount ?? 0} lines · {proj.lastModified ? new Date(proj.lastModified).toLocaleDateString() : 'Saved'}
                          </div>
                        </div>
                      </div>
                      <ArrowUpRight className="w-4 h-4 text-zinc-500 shrink-0" />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
        
        {currentView === 'editor' && (
          <>
        {/* Editor Top App Bar */}
        {!isFullscreen && !isInPip && (
          <header className="sticky top-0 z-30 h-12 px-2.5 sm:px-4 bg-[#090d14]/95 backdrop-blur-md border-b border-white/[0.08] flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-1.5 min-w-0">
              <button
                type="button"
                onClick={() => setCurrentView('home')}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-zinc-300 hover:text-white hover:bg-white/[0.06] cursor-pointer shrink-0"
                title="Back to Home"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <span className="text-xs sm:text-sm font-bold text-white truncate">
                {projects.find(p => p.id === activeProjectId)?.name || videoFileName || 'AFXSUBS Studio'}
              </span>
              <span className="text-[10px] font-mono font-bold text-cyan-300 bg-cyan-500/12 border border-cyan-500/25 px-1.5 py-0.5 rounded-md shrink-0 tabular-nums">
                {subtitles.length}
              </span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={undo}
                disabled={historyIndex <= 0}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-zinc-300 hover:text-white hover:bg-white/[0.06] disabled:opacity-30 cursor-pointer"
                title="Undo"
              >
                <Undo2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={redo}
                disabled={historyIndex >= history.length - 1}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-zinc-300 hover:text-white hover:bg-white/[0.06] disabled:opacity-30 cursor-pointer"
                title="Redo"
              >
                <Redo2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setEditorToolTab('export')}
                className="h-8 px-3.5 rounded-full bg-gradient-to-r from-cyan-500 to-cyan-600 hover:from-cyan-400 hover:to-cyan-500 text-white text-xs font-bold shadow-[0_0_16px_rgba(6,182,212,0.3)] active:scale-95 transition-all cursor-pointer"
              >
                Export
              </button>
            </div>
          </header>
        )}

        {/* Video Section */}
        {(() => {
          const popupAspect = (layoutResX && layoutResY && layoutResY > 0) ? (layoutResX / layoutResY) : (16 / 9);
          const clampedPopupW = Math.min(popupWidth, Math.max(180, (viewportSize.width || window.innerWidth || 360) - 16));
          const popupHeight = Math.round(clampedPopupW / popupAspect);
          const maxPopupX = Math.max(8, (viewportSize.width || window.innerWidth || 360) - clampedPopupW - 8);
          const maxPopupY = Math.max(8, (viewportSize.height || window.innerHeight || 640) - popupHeight - 8);
          const clampedPopupX = Math.min(Math.max(8, popupPos.x), maxPopupX);
          const clampedPopupY = Math.min(Math.max(8, popupPos.y), maxPopupY);

          return (
        <section 
          ref={containerRef}
          style={isPopupPlay && !isFullscreen && !isInPip ? {
            left: `${clampedPopupX}px`,
            top: `${clampedPopupY}px`,
            width: `${clampedPopupW}px`,
            height: `${popupHeight}px`
          } : undefined}
          className={cn(
            "relative overflow-hidden shadow-2xl group mx-auto w-full flex items-center justify-center", 
            isNativeExoActive ? "bg-transparent" : "bg-black",
            !Capacitor.isNativePlatform() && !isPopupPlay && "transition-all duration-300",
            (isFullscreen || isInPip)
              ? cn("fixed inset-0 z-[200] h-[100dvh] w-[100dvw] max-w-none m-0 p-0 touch-none select-none", isNativeExoActive ? "bg-transparent" : "bg-black")
              : isPopupPlay
                ? "fixed z-[210] m-0 p-0 rounded-xl border border-white/15 shadow-[0_14px_40px_rgba(0,0,0,0.85)] touch-none"
                : "w-full max-w-full aspect-video"
          )}
          onPointerDown={(e) => {
            if (isPopupPlay && !isFullscreen && !isInPip) {
              if ((e.target as HTMLElement)?.closest('button, [data-popup-resize]')) return;
              popupDragRef.current = {
                startX: e.clientX,
                startY: e.clientY,
                origX: clampedPopupX,
                origY: clampedPopupY,
                moved: false
              };
              try { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); } catch {}
              return;
            }
            if (!isPopupPlay) {
              tapStartPosRef.current = { x: e.clientX, y: e.clientY };
            }
            handleVideoPointerDown(e);
          }}
          onPointerMove={(e) => {
            if (popupResizeRef.current) {
              const dx = e.clientX - popupResizeRef.current.startX;
              const maxW = Math.max(200, (viewportSize.width || window.innerWidth || 360) - 16);
              const nextW = Math.min(maxW, Math.max(180, popupResizeRef.current.origW + dx));
              setPopupWidth(nextW);
              return;
            }
            if (popupDragRef.current) {
              const dx = e.clientX - popupDragRef.current.startX;
              const dy = e.clientY - popupDragRef.current.startY;
              if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
                popupDragRef.current.moved = true;
              }
              setPopupPos({
                x: Math.min(Math.max(8, popupDragRef.current.origX + dx), maxPopupX),
                y: Math.min(Math.max(8, popupDragRef.current.origY + dy), maxPopupY)
              });
            }
          }}
          onPointerUp={(e) => {
            if (popupResizeRef.current) {
              popupResizeRef.current = null;
              suppressNextTapRef.current = true;
              try { (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId); } catch {}
              return;
            }
            if (popupDragRef.current) {
              const wasMoved = popupDragRef.current.moved;
              popupDragRef.current = null;
              try { (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId); } catch {}
              if (wasMoved) {
                suppressNextTapRef.current = true;
              }
              return;
            }
            try { (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId); } catch {}
            const wasLongPress = isLongPressSpeedActive;
            stopLongPressSpeed();

            if (isFullscreen && !isFullscreenLocked && !isFullscreenMenuOpen && !isPopupPlay && !wasLongPress) {
              const t = e.target as HTMLElement | null;
              if (t && t.closest('button, input, select, textarea, a')) return;

              const startPos = tapStartPosRef.current;
              tapStartPosRef.current = null;
              if (startPos) {
                const moveDist = Math.hypot(e.clientX - startPos.x, e.clientY - startPos.y);
                if (moveDist > 24) return;
              }

              suppressNextTapRef.current = true;
              const now = Date.now();
              if (now - lastVideoTapRef.current < 340) {
                lastVideoTapRef.current = 0;
                if (singleTapTimerRef.current !== null) {
                  window.clearTimeout(singleTapTimerRef.current);
                  singleTapTimerRef.current = null;
                }
                const willPlay = videoRef.current ? videoRef.current.paused : !isPlaying;
                togglePlay();
                setDoubleTapFeedback(willPlay ? 'play' : 'pause');
                if (doubleTapFeedbackTimerRef.current !== null) {
                  window.clearTimeout(doubleTapFeedbackTimerRef.current);
                }
                doubleTapFeedbackTimerRef.current = window.setTimeout(() => {
                  setDoubleTapFeedback(null);
                  doubleTapFeedbackTimerRef.current = null;
                }, 420);
                return;
              }

              lastVideoTapRef.current = now;
              if (singleTapTimerRef.current !== null) {
                window.clearTimeout(singleTapTimerRef.current);
              }
              singleTapTimerRef.current = window.setTimeout(() => {
                singleTapTimerRef.current = null;
                setShowVideoControls((prev) => !prev);
              }, 220);
            }
          }}
          onPointerCancel={(e) => {
            popupResizeRef.current = null;
            popupDragRef.current = null;
            try { (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId); } catch {}
            const wasLongPress = isLongPressSpeedActive;
            stopLongPressSpeed();

            if (isFullscreen && !isFullscreenLocked && !isFullscreenMenuOpen && !isPopupPlay && !wasLongPress) {
              const t = e.target as HTMLElement | null;
              if (t && t.closest('button, input, select, textarea, a')) return;

              const startPos = tapStartPosRef.current;
              tapStartPosRef.current = null;
              if (startPos) {
                const moveDist = Math.hypot(e.clientX - startPos.x, e.clientY - startPos.y);
                if (moveDist > 24) return;
              }

              suppressNextTapRef.current = true;
              const now = Date.now();
              if (now - lastVideoTapRef.current < 340) {
                lastVideoTapRef.current = 0;
                if (singleTapTimerRef.current !== null) {
                  window.clearTimeout(singleTapTimerRef.current);
                  singleTapTimerRef.current = null;
                }
                const willPlay = videoRef.current ? videoRef.current.paused : !isPlaying;
                togglePlay();
                setDoubleTapFeedback(willPlay ? 'play' : 'pause');
                if (doubleTapFeedbackTimerRef.current !== null) {
                  window.clearTimeout(doubleTapFeedbackTimerRef.current);
                }
                doubleTapFeedbackTimerRef.current = window.setTimeout(() => {
                  setDoubleTapFeedback(null);
                  doubleTapFeedbackTimerRef.current = null;
                }, 420);
                return;
              }

              lastVideoTapRef.current = now;
              if (singleTapTimerRef.current !== null) {
                window.clearTimeout(singleTapTimerRef.current);
              }
              singleTapTimerRef.current = window.setTimeout(() => {
                singleTapTimerRef.current = null;
                setShowVideoControls((prev) => !prev);
              }, 220);
            }
          }}
          onClick={(e) => {
            if (suppressNextTapRef.current) {
              suppressNextTapRef.current = false;
              return;
            }
            const t = e.target as HTMLElement | null;
            if (t && t.closest('button, input, select, textarea, a')) return;

            if (isFullscreen && !isFullscreenLocked && !isFullscreenMenuOpen && !isPopupPlay) {
              return;
            }

            setShowVideoControls(!showVideoControls);
          }}
        >
          {/* Floating Long-Press Speed Indicator */}
          {isFullscreen && isLongPressSpeedActive && (
            <div className="absolute top-4 left-1/2 -translate-x-1/2 z-[220] px-3 py-1 rounded-full bg-black/30 border border-white/10 backdrop-blur-sm text-white/90 text-[11px] font-medium flex items-center gap-1.5 pointer-events-none select-none">
              <Zap className="w-3 h-3 text-emerald-400/90 fill-current" />
              <span className="tabular-nums">{longPressSpeedValue}x</span>
              <span className="text-white/55 text-[10px] tracking-tighter">&gt;&gt;</span>
            </div>
          )}

          {/* Smooth XPlayer-style Center Double-Tap Play/Pause Pulse */}
          <AnimatePresence>
            {isFullscreen && doubleTapFeedback && (
              <motion.div
                key={doubleTapFeedback}
                initial={{ opacity: 0, scale: 0.72 }}
                animate={{ opacity: 0.92, scale: 1 }}
                exit={{ opacity: 0, scale: 1.18 }}
                transition={{ duration: 0.22, ease: 'easeOut' }}
                className="absolute inset-0 z-[215] flex items-center justify-center pointer-events-none select-none"
              >
                <div className="w-16 h-16 rounded-full bg-black/45 backdrop-blur-sm border border-white/15 flex items-center justify-center text-white shadow-xl">
                  {doubleTapFeedback === 'play' ? (
                    <Play className="w-7 h-7 fill-white translate-x-0.5" />
                  ) : (
                    <Pause className="w-7 h-7 fill-white" />
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          {/* Scalable Video Content & Controls Wrapper */}
          {(() => {
            const isRotated = videoRotation === 90 || videoRotation === 270;
            const cW = (isFullscreen || isInPip)
              ? (viewportSize.width || window.innerWidth || containerWidth || 1280)
              : isPopupPlay
                ? clampedPopupW
                : (containerWidth || 1280);
            const cH = (isFullscreen || isInPip)
              ? (viewportSize.height || window.innerHeight || containerHeight || 720)
              : isPopupPlay
                ? popupHeight
                : (containerHeight || 720);
            const aspect = (layoutResX && layoutResY && layoutResY > 0) ? (layoutResX / layoutResY) : (16 / 9);

            let wrapperW: number;
            let wrapperH: number;

            const isPortraitScreen = isFullscreen && cW < cH && videoRotation === 0;

            if ((videoFitOption === 'fill' || videoFitOption === 'stretch' || videoFitOption === 'original') && !isRotated) {
              wrapperW = cW;
              wrapperH = cH;
            } else if (isRotated) {
              if (videoFitOption === 'fill' || videoFitOption === 'stretch') {
                wrapperW = cH;
                wrapperH = cW;
              } else {
                const targetRatio = 1 / aspect;
                if (cW / cH > targetRatio) {
                  const visualH = cH;
                  const visualW = cH * targetRatio;
                  wrapperW = visualH;
                  wrapperH = visualW;
                } else {
                  const visualW = cW;
                  const visualH = cW / targetRatio;
                  wrapperW = visualH;
                  wrapperH = visualW;
                }
              }
            } else {
              if (cW / cH > aspect) {
                wrapperH = cH;
                wrapperW = cH * aspect;
              } else {
                wrapperW = cW;
                wrapperH = cW / aspect;
              }
            }

            const wrapperStyle: React.CSSProperties = {
              width: `${wrapperW}px`,
              height: `${wrapperH}px`,
              transform: `scale(${videoZoom / 100}) rotate(${videoRotation}deg)`
            };

            const finalFit = videoFitOption === 'fill' 
              ? "object-cover" 
              : videoFitOption === 'stretch' 
              ? "object-fill" 
              : videoFitOption === 'original' 
              ? "object-none" 
              : "object-contain";

            return (
              <>
              <div 
                className="subtitle-preview-canvas relative z-10 flex items-center justify-center transition-transform duration-300 origin-center overflow-hidden shrink-0"
                style={wrapperStyle}
              >
                {videoUrl ? (
                  <video 
                    ref={videoRef}
                    src={isNativeExoActive ? undefined : videoUrl}
                    playsInline
                    loop={repeatMode === 'loop_one' || repeatMode === 'loop_all'}
                    className={cn(
                      "w-full h-full transition-all",
                      finalFit,
                      isNativeExoActive && "opacity-0 pointer-events-none"
                    )}
                    onError={(e) => {
                      const errCode = e.currentTarget.error?.code;
                      if ((errCode === 3 || errCode === 4) && Capacitor.isNativePlatform() && videoUrl && !isNativeExoActive) {
                        activateNativeExoForUrl(videoUrl, smoothTime);
                        appToast('Switched to Native ExoPlayer (HEVC/MKV HW)', 'success');
                        return;
                      }
                      if (errCode === 4) {
                        appToast('Video codec/format (.mkv HEVC or 10-bit) is not supported by this browser player. Use .mp4 or Android APK.', 'error');
                      } else if (errCode) {
                        appToast(`Video failed to load (error code ${errCode}). Check the URL or network.`, 'error');
                      }
                    }}
                    onTimeUpdate={(e) => {
                      handleTimeUpdate();
                      updateBufferedProgress(e.currentTarget);
                    }}
                    onProgress={(e) => updateBufferedProgress(e.currentTarget)}
                    onLoadedMetadata={(e) => {
                      setDuration(e.currentTarget.duration);
                      updateBufferedProgress(e.currentTarget);
                      const video = e.currentTarget;
                      if (video.videoWidth && video.videoHeight) {
                        setLayoutResX(video.videoWidth);
                        setLayoutResY(video.videoHeight);
                      }
                    }}
                    onLoadedData={(e) => {
                      if (activeProjectId) {
                        captureAndSaveVideoThumb(e.currentTarget, activeProjectId);
                      }
                    }}
                    onCanPlay={(e) => {
                      if (activeProjectId && !linkedVideosMap[activeProjectId]?.thumbnail) {
                        captureAndSaveVideoThumb(e.currentTarget, activeProjectId);
                      }
                    }}
                    onPlay={() => {
                      setIsPlaying(true);
                      if (useExternalAudio && externalAudioRef.current && videoRef.current) {
                        externalAudioRef.current.currentTime = videoRef.current.currentTime;
                        externalAudioRef.current.playbackRate = videoRef.current.playbackRate;
                        externalAudioRef.current.play().catch(() => {});
                      }
                    }}
                    onPause={() => {
                      setIsPlaying(false);
                      if (externalAudioRef.current) externalAudioRef.current.pause();
                    }}
                    onSeeked={(e) => {
                      if (useExternalAudio && externalAudioRef.current && videoRef.current) {
                        externalAudioRef.current.currentTime = videoRef.current.currentTime;
                      }
                      if (activeProjectId && e.currentTarget.currentTime > 1) {
                        captureAndSaveVideoThumb(e.currentTarget, activeProjectId);
                      }
                    }}
                    onRateChange={() => {
                      if (useExternalAudio && externalAudioRef.current && videoRef.current) {
                        externalAudioRef.current.playbackRate = videoRef.current.playbackRate;
                      }
                    }}
                  />
                ) : (
                  <div className="absolute inset-0 overflow-hidden group">
                    <img 
                      src="/cover.jpg"
                      alt="Background" 
                      className={cn("w-full h-full transition-all opacity-55", finalFit)}
                    />
                    <div className="absolute inset-0 bg-black/45 pointer-events-none" />
                    <span className="absolute top-2.5 left-2.5 z-30 text-[9.5px] leading-none font-semibold border border-white/15 bg-black/45 backdrop-blur-sm px-2.5 py-1 rounded-full text-white/90 pointer-events-none">
                      Preview Mode
                    </span>
                    <button 
                      type="button"
                      onClick={(e) => { e.stopPropagation(); openVideoPicker(); }}
                      className="absolute top-2.5 right-2.5 z-40 px-3 py-1 bg-cyan-500/90 hover:bg-cyan-400 text-white rounded-full text-[11px] font-bold shadow-lg shadow-cyan-500/20 transition-all cursor-pointer flex items-center gap-1"
                    >
                      <Video className="w-3 h-3" />
                      <span>Load Video</span>
                    </button>
                  </div>
                )}
                {externalAudioUrl && (
                  <audio ref={externalAudioRef} src={externalAudioUrl} className="hidden" />
                )}

                {/* Subtitle Overlay */}
                <div className="absolute inset-0 z-20 pointer-events-none select-none overflow-hidden flex items-center justify-center">
                  <div
                    className="relative pointer-events-none w-full h-full"
                  >
                    <JassubWasmOverlay
                      assContent={
                        fxLivePreview
                          ? stringifyASS(
                              assHeader,
                              stringifyASSStyles(
                                assStylesList.map((st) => ({
                                  ...st,
                                  fontName: globalFontOverride || st.fontName,
                                  fontSize: Math.max(1, Number((st.fontSize * Math.min(2.4, Math.max(subScale * 1.8, 1.8))).toFixed(2))),
                                }))
                              ),
                              [fxLivePreview.sub],
                              playResX,
                              playResY,
                              layoutResX,
                              layoutResY,
                              wrapStyle
                            )
                          : jassubAssContent
                      }
                      currentTime={fxLivePreview ? fxLivePreview.time : smoothTime}
                      width={wrapperW}
                      height={wrapperH}
                      videoElement={fxLivePreview ? null : (videoUrl ? videoRef.current : null)}
                      onStatusChange={handleJassubStatusChange}
                    />

                    {activeReferenceOverlayText && (
                      <div className="absolute top-3 inset-x-0 flex justify-center px-3 pointer-events-none z-20">
                        <div className="max-w-[88%] bg-black/75 backdrop-blur-sm border border-white/15 rounded-lg px-3 py-1.5 shadow-lg text-center">
                          <div className="text-[9px] font-mono uppercase tracking-wider text-cyan-300/80 mb-0.5">
                            {activeReferenceTrack ? `${activeReferenceTrack.label} · ${activeReferenceTrack.fileName}` : 'Original'}
                          </div>
                          <p className="text-xs sm:text-sm leading-snug text-zinc-100 whitespace-pre-wrap break-words font-medium">
                            {activeReferenceOverlayText}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Direct On-Video Visual Geometry & Vector Stage */}
                {isGeometryModalOpen && !isFullscreen && !isInPip && (
                  <MainScreenGeometryStage
                    state={directGeoState}
                    previewText={stripASSTags((editingIndex !== null ? subtitles[editingIndex]?.text : subtitles[0]?.text) || '')}
                    resX={playResX > 0 ? playResX : 1280}
                    resY={playResY > 0 ? playResY : 720}
                    onChange={handleDirectGeometryPreview}
                    onCommit={commitDirectGeometry}
                  />
                )}
              </div>

                {/* Active Subtitle HUD Overlay (Spans full container) */}
                {isFullscreen && hudMode !== 'off' && showVideoControls && (
                  <div className="absolute inset-0 pointer-events-none z-20 overflow-hidden transition-opacity duration-300">
                    <FullscreenActiveSubtitleHUD
                      subtitles={subtitles}
                      currentTime={smoothTime}
                      convertingGenderIdx={convertingGenderIdx}
                      onUpdateGender={stableUpdateGender}
                      onUpdateText={stableUpdateText}
                      onSeek={stableSeek}
                      isFullscreen={isFullscreen}
                      showEditorControls={hudMode === 'editor_on' || hudMode === 'on'}
                    />
                  </div>
                )}

                {/* Video Controls Overlay (Rotates WITH Video) */}
                {isPopupPlay && !isFullscreen && !isInPip && (
                  <>
                    {/* Always-visible thin XPlayer green progress bar at bottom */}
                    <div className="absolute bottom-0 left-0 right-0 h-[3px] bg-white/15 z-40 pointer-events-none">
                      <div
                        className="h-full bg-emerald-400 transition-[width] duration-150"
                        style={{ width: `${duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0}%` }}
                      />
                    </div>
                    {/* Bottom-right resize corner handle */}
                    <div
                      data-popup-resize="true"
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        popupResizeRef.current = { startX: e.clientX, origW: clampedPopupW };
                        try { containerRef.current?.setPointerCapture(e.pointerId); } catch {}
                      }}
                      className="absolute bottom-1 right-1 w-5 h-5 z-50 cursor-nwse-resize flex items-end justify-end p-0.5 text-white/60 hover:text-white"
                      title="Resize Pop-up"
                    >
                      <svg viewBox="0 0 12 12" className="w-3 h-3 fill-none stroke-current" strokeWidth="1.6">
                        <path d="M11 5L5 11M11 9L9 11" strokeLinecap="round" />
                      </svg>
                    </div>
                  </>
                )}
                <div className={cn(
                  "absolute inset-0 transition-opacity flex flex-col justify-between pointer-events-none z-30",
                  isFullscreen ? "p-0 bg-transparent" : isPopupPlay ? "p-2 bg-black/35" : "p-4 bg-black/40",
                  (!isInPip && showVideoControls) ? "opacity-100" : "opacity-0 pointer-events-none [&_*]:!pointer-events-none"
                )}>
                  {isPopupPlay && !isFullscreen ? (
                    /* XPlayer Pop-up Play Controls */
                    <>
                      <div className="flex items-center justify-between pointer-events-auto">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            exitPopupPlay();
                          }}
                          className="w-7 h-7 rounded-full bg-black/50 hover:bg-black/75 text-white flex items-center justify-center transition-colors cursor-pointer"
                          title="Close Pop-up"
                        >
                          <X className="w-4 h-4" />
                        </button>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              togglePipPlay();
                            }}
                            className="w-7 h-7 rounded-full bg-black/50 hover:bg-black/75 text-white flex items-center justify-center transition-colors cursor-pointer"
                            title="Android System PiP"
                          >
                            <PictureInPicture2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              exitPopupPlay();
                              toggleFullscreen();
                            }}
                            className="w-7 h-7 rounded-full bg-black/50 hover:bg-black/75 text-white flex items-center justify-center transition-colors cursor-pointer"
                            title="Expand to Fullscreen"
                          >
                            <Maximize2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      <div className="flex items-center justify-center gap-5 pointer-events-auto my-auto">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (videoRef.current) videoRef.current.currentTime = Math.max(0, videoRef.current.currentTime - 10);
                          }}
                          className="relative w-8 h-8 rounded-full bg-black/45 hover:bg-black/70 text-white flex items-center justify-center transition-all active:scale-90 cursor-pointer"
                          title="Rewind 10s"
                        >
                          <RotateCcw className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (videoRef.current) {
                              if (videoRef.current.paused) videoRef.current.play().catch(() => {});
                              else videoRef.current.pause();
                            }
                          }}
                          className="w-10 h-10 rounded-full bg-black/55 hover:bg-black/80 border border-white/40 text-white flex items-center justify-center transition-all active:scale-90 cursor-pointer"
                          title={isPlaying ? "Pause" : "Play"}
                        >
                          {isPlaying ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current ml-0.5" />}
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (videoRef.current) videoRef.current.currentTime = Math.min(duration || videoRef.current.currentTime + 10, videoRef.current.currentTime + 10);
                          }}
                          className="relative w-8 h-8 rounded-full bg-black/45 hover:bg-black/70 text-white flex items-center justify-center transition-all active:scale-90 cursor-pointer"
                          title="Forward 10s"
                        >
                          <RotateCw className="w-4 h-4" />
                        </button>
                      </div>
                      <div className="h-2" />
                    </>
                  ) : isFullscreen ? (
                    isFullscreenLocked ? (
                      /* Locked MX Player Overlay: Only Unlock Button */
                      <div className="mt-auto p-4 sm:p-5 flex items-center justify-start pointer-events-auto">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setIsFullscreenLocked(false);
                          }}
                          className="p-2.5 bg-black/65 hover:bg-black/85 text-white border border-white/25 rounded-full backdrop-blur-md shadow-lg cursor-pointer active:scale-95 transition-all"
                          title="Unlock Controls"
                        >
                          <Unlock className="w-5 h-5" />
                        </button>
                      </div>
                    ) : (
                      /* MX Player Style Fullscreen Controls */
                      <>
                        {/* Top Bar: Back + Title + HUD/Rotate/PiP */}
                        <div className="flex items-center justify-between gap-3 w-full pointer-events-auto bg-gradient-to-b from-black/75 via-black/35 to-transparent px-4 sm:px-6 pt-3 pb-5">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleFullscreen();
                              }}
                              className="p-1.5 text-white/90 hover:text-white hover:bg-white/15 rounded-full transition-all cursor-pointer shrink-0"
                              title="Exit Fullscreen"
                            >
                              <ArrowLeft className="w-5 h-5" />
                            </button>
                            <span className="text-xs sm:text-sm font-semibold text-white truncate drop-shadow">
                              {projects.find((p) => p.id === activeProjectId)?.name || 'AFXSUBS Player'}
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onPointerDown={(e) => e.stopPropagation()}
                              onClick={(e) => {
                                e.stopPropagation();
                                setFullscreenMenuView('main');
                                setIsFullscreenMenuOpen((prev) => {
                                  const next = !prev;
                                  if (next && Capacitor.isNativePlatform()) {
                                    NativeFullscreen.getDeviceControls()
                                      .then((res) => {
                                        if (typeof res?.brightness === 'number') setVideoBrightness(res.brightness);
                                        if (typeof res?.maxVolume === 'number' && res.maxVolume > 0) setMaxMediaVolume(res.maxVolume);
                                        if (typeof res?.volume === 'number') {
                                          setVideoVolume(res.volume);
                                          setIsMuted(res.volume === 0);
                                        }
                                      })
                                      .catch(() => {});
                                  }
                                  return next;
                                });
                              }}
                              className="w-10 h-10 flex items-center justify-center hover:bg-white/15 active:scale-90 text-white/95 rounded-full transition-all cursor-pointer"
                              title="More Options"
                            >
                              <MoreVertical className="w-5 h-5" />
                            </button>
                          </div>
                        </div>

                        {/* MX/XPlayer Style Right-Side Soft-Fade Options Drawer */}
                        <AnimatePresence>
                          {isFullscreenMenuOpen && (
                            <motion.div
                              initial={{ opacity: 0 }}
                              animate={{ opacity: 1 }}
                              exit={{ opacity: 0 }}
                              transition={{ duration: 0.18, ease: 'easeOut' }}
                              onPointerDown={(e) => {
                                e.stopPropagation();
                                if (e.target === e.currentTarget) {
                                  setIsFullscreenMenuOpen(false);
                                  setFullscreenMenuView('main');
                                }
                              }}
                              onClick={(e) => {
                                e.stopPropagation();
                                if (e.target === e.currentTarget) {
                                  setIsFullscreenMenuOpen(false);
                                  setFullscreenMenuView('main');
                                }
                              }}
                              className="fixed inset-0 z-40 flex justify-end pointer-events-auto bg-black/25"
                            >
                              <motion.div
                                initial={{ x: 72, opacity: 0 }}
                                animate={{ x: 0, opacity: 1 }}
                                exit={{ x: 72, opacity: 0 }}
                                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                                onPointerDown={(e) => e.stopPropagation()}
                                onClick={(e) => e.stopPropagation()}
                                className="w-[330px] sm:w-[390px] h-full bg-gradient-to-l from-black/95 via-black/80 to-transparent pl-10 pr-5 py-5 overflow-y-auto touch-pan-y flex flex-col gap-5 text-white will-change-transform"
                              >
                              {fullscreenMenuView === 'main' && (
                                <>
                                  {/* Top Grid (2 rows x 4 columns, thin white circular outlines like XPlayer) */}
                                  <div className="grid grid-cols-4 gap-y-4 gap-x-2 pt-1">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const tracksRaw = (videoRef.current as any)?.audioTracks;
                                        if (tracksRaw && tracksRaw.length > 0) {
                                          const list: Array<{ id: string; label: string; language: string; enabled: boolean }> = [];
                                          for (let i = 0; i < tracksRaw.length; i++) {
                                            const t = tracksRaw[i];
                                            list.push({
                                              id: String(t.id ?? i),
                                              label: t.label || `Track ${i + 1}`,
                                              language: t.language || 'und',
                                              enabled: !!t.enabled
                                            });
                                          }
                                          setAudioTracksList(list);
                                        } else {
                                          setAudioTracksList(videoUrl ? [{ id: '0', label: 'Track #1 (Default)', language: 'default', enabled: !isMuted && !useExternalAudio }] : []);
                                        }
                                        setFullscreenMenuView('audio');
                                      }}
                                      className="flex flex-col items-center gap-1.5 group cursor-pointer"
                                    >
                                      <div className="w-11 h-11 rounded-full border border-white/45 group-hover:border-white flex items-center justify-center bg-transparent transition-all">
                                        <Music className="w-4 h-4 text-white" strokeWidth={1.6} />
                                      </div>
                                      <span className="text-[9.5px] leading-none text-white/90 text-center leading-tight">Audio Track</span>
                                    </button>

                                    <button
                                      type="button"
                                      onClick={() => {
                                        setIsFullscreenMenuOpen(false);
                                        enterPopupPlay();
                                      }}
                                      className="flex flex-col items-center gap-1.5 group cursor-pointer"
                                    >
                                      <div className="w-11 h-11 rounded-full border border-white/45 group-hover:border-white flex items-center justify-center bg-transparent transition-all">
                                        <PictureInPicture2 className="w-4 h-4 text-white" strokeWidth={1.6} />
                                      </div>
                                      <span className="text-[9.5px] leading-none text-white/90 text-center leading-tight">Pop-up Play</span>
                                    </button>

                                    <button
                                      type="button"
                                      onClick={() => {
                                        setHudMode((prev) => {
                                          if (prev === 'editor_on') return 'off';
                                          if (prev === 'off') return 'on';
                                          if (prev === 'on') return 'editor_off';
                                          return 'editor_on';
                                        });
                                      }}
                                      className="flex flex-col items-center gap-1.5 group cursor-pointer"
                                    >
                                      <div className={cn(
                                        "w-11 h-11 rounded-full border flex items-center justify-center transition-all",
                                        hudMode !== 'off'
                                          ? "border-cyan-400 bg-cyan-500/20 text-cyan-300"
                                          : "border-white/45 bg-transparent text-white"
                                      )}>
                                        <Type className="w-4 h-4" strokeWidth={1.6} />
                                      </div>
                                      <span className="text-[9.5px] leading-none text-white/90 text-center leading-tight">
                                        {hudMode === 'off' && 'HUD OFF'}
                                        {hudMode === 'on' && 'HUD ON'}
                                        {hudMode === 'editor_off' && 'EDITOR OFF'}
                                        {hudMode === 'editor_on' && 'HUD + EDIT'}
                                      </span>
                                    </button>

                                    <button
                                      type="button"
                                      onClick={() => {
                                        toggleOrientationOrRotate();
                                      }}
                                      className="flex flex-col items-center gap-1.5 group cursor-pointer"
                                    >
                                      <div className="w-11 h-11 rounded-full border border-white/45 group-hover:border-white flex items-center justify-center bg-transparent transition-all">
                                        <RefreshCw className="w-4 h-4 text-white" strokeWidth={1.6} />
                                      </div>
                                      <span className="text-[9.5px] leading-none text-white/90 text-center leading-tight">Rotate</span>
                                    </button>

                                    <button
                                      type="button"
                                      onClick={() => {
                                        const nextMuted = !isMuted;
                                        setIsMuted(nextMuted);
                                        if (videoRef.current) {
                                          videoRef.current.muted = nextMuted;
                                        }
                                      }}
                                      className="flex flex-col items-center gap-1.5 group cursor-pointer"
                                    >
                                      <div className={cn(
                                        "w-11 h-11 rounded-full border flex items-center justify-center transition-all",
                                        isMuted
                                          ? "border-rose-400 bg-rose-500/20 text-rose-300"
                                          : "border-white/45 bg-transparent text-white"
                                      )}>
                                        {isMuted ? <VolumeX className="w-4 h-4" strokeWidth={1.6} /> : <Volume2 className="w-4 h-4" strokeWidth={1.6} />}
                                      </div>
                                      <span className="text-[9.5px] leading-none text-white/90 text-center leading-tight">{isMuted ? 'Unmute' : 'Mute'}</span>
                                    </button>

                                    <button
                                      type="button"
                                      onClick={() => {
                                        setIsFullscreenMenuOpen(false);
                                        setIsFullscreenLocked(true);
                                      }}
                                      className="flex flex-col items-center gap-1.5 group cursor-pointer"
                                    >
                                      <div className="w-11 h-11 rounded-full border border-white/45 group-hover:border-white flex items-center justify-center bg-transparent transition-all">
                                        <Lock className="w-4 h-4 text-white" strokeWidth={1.6} />
                                      </div>
                                      <span className="text-[9.5px] leading-none text-white/90 text-center leading-tight">Lock</span>
                                    </button>

                                    <button
                                      type="button"
                                      onClick={() => toggleVideoFitMode()}
                                      className="flex flex-col items-center gap-1.5 group cursor-pointer"
                                    >
                                      <div className="w-11 h-11 rounded-full border border-white/45 group-hover:border-white flex items-center justify-center bg-transparent transition-all">
                                        <Crop className="w-4 h-4 text-white" strokeWidth={1.6} />
                                      </div>
                                      <span className="text-[9.5px] leading-none text-white/90 text-center leading-tight">Fit ({videoFitOption.toUpperCase()})</span>
                                    </button>

                                    <button
                                      type="button"
                                      onClick={() => {
                                        setIsFullscreenMenuOpen(false);
                                        toggleFullscreen();
                                      }}
                                      className="flex flex-col items-center gap-1.5 group cursor-pointer"
                                    >
                                      <div className="w-11 h-11 rounded-full border border-white/45 group-hover:border-white flex items-center justify-center bg-transparent transition-all">
                                        <Minimize2 className="w-4 h-4 text-white" strokeWidth={1.6} />
                                      </div>
                                      <span className="text-[9.5px] leading-none text-white/90 text-center leading-tight">Exit Full</span>
                                    </button>

                                    <button
                                      type="button"
                                      onClick={() => {
                                        setIsFullscreenMenuOpen(false);
                                        openVideoPicker();
                                      }}
                                      className="flex flex-col items-center gap-1.5 group cursor-pointer"
                                    >
                                      <div className="w-11 h-11 rounded-full border border-white/45 group-hover:border-white flex items-center justify-center bg-transparent transition-all">
                                        <Video className="w-4 h-4 text-white" strokeWidth={1.6} />
                                      </div>
                                      <span className="text-[9.5px] leading-none text-white/90 text-center leading-tight">Load Video</span>
                                    </button>
                                  </div>

                                  <div className="h-px bg-white/15" />

                                  {/* Play Option Section (matching XPlayer) */}
                                  <div className="space-y-3">
                                    <span className="text-xs font-normal text-white/75 block">Play option</span>
                                    <div className="grid grid-cols-4 gap-y-4 gap-x-2">
                                      <button
                                        type="button"
                                        onClick={() => setFullscreenMenuView('speed')}
                                        className="flex flex-col items-center gap-1.5 group cursor-pointer"
                                      >
                                        <div className="w-11 h-11 rounded-full border border-white/45 group-hover:border-white flex items-center justify-center bg-transparent transition-all">
                                          <Gauge className="w-4 h-4 text-white" strokeWidth={1.6} />
                                        </div>
                                        <span className="text-[9.5px] leading-none text-white/90 text-center leading-tight">Speed ({playbackSpeed}x)</span>
                                      </button>

                                      <button
                                        type="button"
                                        onClick={() => setSubScale((s) => Math.max(0.25, Number((s - 0.1).toFixed(2))))}
                                        className="flex flex-col items-center gap-1.5 group cursor-pointer"
                                      >
                                        <div className="w-11 h-11 rounded-full border border-white/45 group-hover:border-white flex items-center justify-center bg-transparent transition-all">
                                          <ZoomOut className="w-4 h-4 text-white" strokeWidth={1.6} />
                                        </div>
                                        <span className="text-[9.5px] leading-none text-white/90 text-center leading-tight">Sub -10%</span>
                                      </button>

                                      <button
                                        type="button"
                                        onClick={() => setSubScale((s) => Math.min(3.0, Number((s + 0.1).toFixed(2))))}
                                        className="flex flex-col items-center gap-1.5 group cursor-pointer"
                                      >
                                        <div className="w-11 h-11 rounded-full border border-white/45 group-hover:border-white flex items-center justify-center bg-transparent transition-all">
                                          <ZoomIn className="w-4 h-4 text-white" strokeWidth={1.6} />
                                        </div>
                                        <span className="text-[9.5px] leading-none text-white/90 text-center leading-tight">Sub +10%</span>
                                      </button>

                                      <button
                                        type="button"
                                        onClick={() => setSubScale(1.0)}
                                        className="flex flex-col items-center gap-1.5 group cursor-pointer"
                                      >
                                        <div className="w-11 h-11 rounded-full border border-white/45 group-hover:border-white flex items-center justify-center bg-transparent transition-all">
                                          <RotateCcw className="w-4 h-4 text-white" strokeWidth={1.6} />
                                        </div>
                                        <span className="text-[9.5px] leading-none text-white/90 text-center leading-tight">Sub {Math.round(subScale * 100)}%</span>
                                      </button>
                                    </div>
                                  </div>

                                  <div className="h-px bg-white/15" />

                                  {/* Repeat Mode Section (XPlayer style) */}
                                  <div className="space-y-2.5">
                                    <div className="flex items-center justify-between text-xs">
                                      <span className="text-white/80">Repeat Mode</span>
                                      <span className="text-white/90 font-medium">
                                        {repeatMode === 'order' && 'Order'}
                                        {repeatMode === 'loop_one' && 'Loop One'}
                                        {repeatMode === 'shuffle' && 'Shuffle'}
                                        {repeatMode === 'loop_all' && 'Loop All'}
                                        {repeatMode === 'off' && 'Off'}
                                      </span>
                                    </div>
                                    <div className="grid grid-cols-5 bg-white/10 rounded-full p-1 gap-1">
                                      {([
                                        { id: 'order', label: 'Order', icon: <Repeat className="w-4 h-4" /> },
                                        { id: 'loop_one', label: 'Loop One', icon: <Repeat1 className="w-4 h-4" /> },
                                        { id: 'shuffle', label: 'Shuffle', icon: <Shuffle className="w-4 h-4" /> },
                                        { id: 'loop_all', label: 'Loop All', icon: <RotateCw className="w-4 h-4" /> },
                                        { id: 'off', label: 'Off', icon: <X className="w-4 h-4" /> },
                                      ] as const).map((m) => (
                                        <button
                                          key={m.id}
                                          type="button"
                                          onClick={() => setRepeatMode(m.id)}
                                          className={cn(
                                            "h-8 rounded-full flex items-center justify-center transition-all cursor-pointer",
                                            repeatMode === m.id
                                              ? "bg-[#16a34a] text-white shadow-sm"
                                              : "text-white/75 hover:text-white"
                                          )}
                                          title={m.label}
                                        >
                                          {m.icon}
                                        </button>
                                      ))}
                                    </div>
                                  </div>

                                  <div className="h-px bg-white/15" />

                                  {/* Brightness Slider (Device Screen Brightness like XPlayer) */}
                                  <div className="space-y-1.5">
                                    <span className="text-xs text-white/80 block">Brightness</span>
                                    <div className="flex items-center gap-3">
                                      <Sun className="w-4 h-4 text-white/85 shrink-0" />
                                      <input
                                        type="range"
                                        min={1}
                                        max={100}
                                        value={videoBrightness}
                                        onChange={(e) => {
                                          const val = Number(e.target.value);
                                          setVideoBrightness(val);
                                          if (Capacitor.isNativePlatform()) {
                                            NativeFullscreen.setScreenBrightness({ value: val }).catch(() => {});
                                          }
                                        }}
                                        className="flex-1 h-1.5 accent-[#16a34a] bg-white/25 rounded-full cursor-pointer"
                                      />
                                      <span className="text-xs font-mono text-white/90 w-7 text-right tabular-nums">
                                        {videoBrightness}
                                      </span>
                                    </div>
                                  </div>

                                  {/* Volume Slider (Device Media Volume like XPlayer) */}
                                  <div className="space-y-1.5">
                                    <span className="text-xs text-white/80 block">Volume</span>
                                    <div className="flex items-center gap-3">
                                      {isMuted || videoVolume === 0 ? (
                                        <VolumeX className="w-4 h-4 text-white/85 shrink-0" />
                                      ) : (
                                        <Volume2 className="w-4 h-4 text-white/85 shrink-0" />
                                      )}
                                      <input
                                        type="range"
                                        min={0}
                                        max={maxMediaVolume}
                                        value={isMuted ? 0 : Math.min(maxMediaVolume, videoVolume)}
                                        onChange={(e) => {
                                          const val = Number(e.target.value);
                                          setVideoVolume(val);
                                          setIsMuted(val === 0);
                                          if (Capacitor.isNativePlatform()) {
                                            NativeFullscreen.setMediaVolume({ value: val }).catch(() => {});
                                            if (videoRef.current) videoRef.current.muted = val === 0;
                                          } else if (videoRef.current) {
                                            videoRef.current.volume = val / (maxMediaVolume || 100);
                                            videoRef.current.muted = val === 0;
                                          }
                                        }}
                                        className="flex-1 h-1.5 accent-[#16a34a] bg-white/25 rounded-full cursor-pointer"
                                      />
                                      <span className="text-xs font-mono text-white/90 w-7 text-right tabular-nums">
                                        {isMuted ? 0 : Math.min(maxMediaVolume, videoVolume)}
                                      </span>
                                    </div>
                                  </div>
                                </>
                              )}

                              {fullscreenMenuView === 'audio' && (
                                <div className="flex flex-col gap-4 pt-1">
                                  <button
                                    type="button"
                                    onClick={() => setFullscreenMenuView('main')}
                                    className="flex items-center gap-2.5 text-sm font-medium text-white hover:text-white/80 cursor-pointer w-fit"
                                  >
                                    <ArrowLeft className="w-4 h-4" />
                                    <span>Audio Track</span>
                                  </button>

                                  <div className="flex flex-col gap-1.5">
                                    {audioTracksList.map((trk, idx) => (
                                      <button
                                        key={trk.id}
                                        type="button"
                                        onClick={() => {
                                          setUseExternalAudio(false);
                                          setIsMuted(false);
                                          if (externalAudioRef.current) externalAudioRef.current.pause();
                                          if (videoRef.current) {
                                            videoRef.current.muted = false;
                                            const raw = (videoRef.current as any).audioTracks;
                                            if (raw && raw.length > 0) {
                                              for (let i = 0; i < raw.length; i++) {
                                                raw[i].enabled = i === idx;
                                              }
                                            }
                                          }
                                          setAudioTracksList((prev) =>
                                            prev.map((item, i) => ({ ...item, enabled: i === idx }))
                                          );
                                        }}
                                        className="w-full py-2.5 px-3 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] flex items-center justify-between text-left cursor-pointer transition-colors"
                                      >
                                        <div className="min-w-0">
                                          <div className="text-xs font-medium text-white truncate">{trk.label}</div>
                                          <div className="text-[10px] text-white/55 uppercase">{trk.language}</div>
                                        </div>
                                        <span className={cn(
                                          "w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0",
                                          trk.enabled && !isMuted && !useExternalAudio
                                            ? "border-[#16a34a] bg-[#16a34a]"
                                            : "border-white/40"
                                        )}>
                                          {trk.enabled && !isMuted && !useExternalAudio && <Check className="w-2.5 h-2.5 text-white" />}
                                        </span>
                                      </button>
                                    ))}

                                    {externalAudioUrl && (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setUseExternalAudio(true);
                                          setIsMuted(false);
                                          if (videoRef.current) {
                                            videoRef.current.muted = true;
                                            if (externalAudioRef.current) {
                                              externalAudioRef.current.currentTime = videoRef.current.currentTime;
                                              externalAudioRef.current.playbackRate = videoRef.current.playbackRate;
                                              if (!videoRef.current.paused) externalAudioRef.current.play().catch(() => {});
                                            }
                                          }
                                        }}
                                        className="w-full py-2.5 px-3 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] flex items-center justify-between text-left cursor-pointer transition-colors"
                                      >
                                        <div className="min-w-0">
                                          <div className="text-xs font-medium text-white truncate">{externalAudioName || 'External Audio'}</div>
                                          <div className="text-[10px] text-emerald-400">External Track</div>
                                        </div>
                                        <span className={cn(
                                          "w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0",
                                          useExternalAudio && !isMuted
                                            ? "border-[#16a34a] bg-[#16a34a]"
                                            : "border-white/40"
                                        )}>
                                          {useExternalAudio && !isMuted && <Check className="w-2.5 h-2.5 text-white" />}
                                        </span>
                                      </button>
                                    )}

                                    <button
                                      type="button"
                                      onClick={() => {
                                        setIsMuted(true);
                                        setUseExternalAudio(false);
                                        if (videoRef.current) videoRef.current.muted = true;
                                        if (externalAudioRef.current) externalAudioRef.current.pause();
                                      }}
                                      className="w-full py-2.5 px-3 rounded-xl bg-white/[0.04] hover:bg-white/[0.1] flex items-center justify-between text-left cursor-pointer transition-colors"
                                    >
                                      <span className="text-xs text-white/80">Disable Audio (Mute)</span>
                                      <span className={cn(
                                        "w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0",
                                        isMuted ? "border-[#16a34a] bg-[#16a34a]" : "border-white/40"
                                      )}>
                                        {isMuted && <Check className="w-2.5 h-2.5 text-white" />}
                                      </span>
                                    </button>
                                  </div>

                                  <div className="h-px bg-white/15" />

                                  <button
                                    type="button"
                                    onClick={() => externalAudioInputRef.current?.click()}
                                    className="w-full py-2.5 px-3 rounded-xl border border-white/25 hover:border-white/50 bg-white/[0.05] text-xs font-semibold text-white flex items-center justify-center gap-2 cursor-pointer transition-colors"
                                  >
                                    <Plus className="w-3.5 h-3.5" />
                                    <span>Add External Audio</span>
                                  </button>
                                  <input
                                    ref={externalAudioInputRef}
                                    type="file"
                                    accept="audio/*,.mp3,.m4a,.aac,.wav,.ogg,.flac"
                                    className="hidden"
                                    onChange={(e) => {
                                      const file = e.target.files?.[0];
                                      if (!file) return;
                                      const url = URL.createObjectURL(file);
                                      setExternalAudioUrl(url);
                                      setExternalAudioName(file.name);
                                      setUseExternalAudio(true);
                                      setIsMuted(false);
                                      if (videoRef.current) videoRef.current.muted = true;
                                      setTimeout(() => {
                                        if (externalAudioRef.current && videoRef.current) {
                                          externalAudioRef.current.currentTime = videoRef.current.currentTime;
                                          externalAudioRef.current.playbackRate = videoRef.current.playbackRate;
                                          if (!videoRef.current.paused) externalAudioRef.current.play().catch(() => {});
                                        }
                                      }, 80);
                                      e.target.value = '';
                                    }}
                                  />
                                </div>
                              )}

                              {fullscreenMenuView === 'speed' && (
                                <div className="flex flex-col gap-5 pt-1">
                                  <button
                                    type="button"
                                    onClick={() => setFullscreenMenuView('main')}
                                    className="flex items-center gap-2.5 text-sm font-medium text-white hover:text-white/80 cursor-pointer w-fit"
                                  >
                                    <ArrowLeft className="w-4 h-4" />
                                    <span>Speed</span>
                                  </button>

                                  <div className="text-center text-xl font-bold font-mono text-white tabular-nums">
                                    {playbackSpeed.toFixed(2)}x
                                  </div>

                                  <div className="space-y-1.5">
                                    <input
                                      type="range"
                                      min={0.25}
                                      max={8.0}
                                      step={0.05}
                                      value={playbackSpeed}
                                      onChange={(e) => applyPlaybackSpeed(parseFloat(e.target.value))}
                                      className="w-full h-1.5 accent-[#16a34a] bg-white/25 rounded-full cursor-pointer"
                                    />
                                    <div className="flex justify-between text-[10px] font-mono text-white/60">
                                      <span>0.25</span>
                                      <span>8.0</span>
                                    </div>
                                  </div>

                                  <div className="grid grid-cols-4 gap-2">
                                    {[0.25, 0.5, 1, 1.25, 1.5, 2, 4, 8].map((spd) => {
                                      const active = Math.abs(playbackSpeed - spd) < 0.01;
                                      return (
                                        <button
                                          key={spd}
                                          type="button"
                                          onClick={() => applyPlaybackSpeed(spd)}
                                          className={cn(
                                            "py-2 rounded-full text-xs font-semibold transition-all cursor-pointer",
                                            active
                                              ? "bg-[#16a34a] text-white shadow-[0_0_12px_rgba(22,163,74,0.45)]"
                                              : "bg-white/15 hover:bg-white/25 text-white/90"
                                          )}
                                        >
                                          {spd}x
                                        </button>
                                      );
                                    })}
                                  </div>

                                  <button
                                    type="button"
                                    onClick={() => setFullscreenMenuView('speed-advanced')}
                                    className="flex items-center justify-between py-2.5 text-xs sm:text-sm text-white/90 hover:text-white cursor-pointer border-t border-white/10 mt-1 pt-3"
                                  >
                                    <span>Advanced settings</span>
                                    <ChevronRight className="w-4 h-4 text-white/70" />
                                  </button>
                                </div>
                              )}

                              {fullscreenMenuView === 'speed-advanced' && (
                                <div className="flex flex-col gap-4 pt-1">
                                  <button
                                    type="button"
                                    onClick={() => setFullscreenMenuView('speed')}
                                    className="flex items-center gap-2.5 text-sm font-medium text-white hover:text-white/80 cursor-pointer w-fit"
                                  >
                                    <ArrowLeft className="w-4 h-4" />
                                    <span>Advanced settings</span>
                                  </button>

                                  {/* Remember speed */}
                                  <div className="flex items-center justify-between gap-3 py-1">
                                    <div>
                                      <span className="text-xs font-medium text-white block">Remember speed</span>
                                      <span className="text-[10px] text-white/55 block">Remember speed for all videos.</span>
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const next = !rememberSpeed;
                                        setRememberSpeed(next);
                                        localStorage.setItem('afx_remember_speed', String(next));
                                        if (next) {
                                          localStorage.setItem('afx_saved_playback_speed', String(playbackSpeed));
                                        }
                                      }}
                                      className={cn(
                                        "w-10 h-5 rounded-full transition-colors relative cursor-pointer shrink-0",
                                        rememberSpeed ? "bg-[#16a34a]" : "bg-white/25"
                                      )}
                                    >
                                      <span className={cn("absolute top-0.5 w-4 h-4 rounded-full bg-white transition-all", rememberSpeed ? "left-5.5" : "left-0.5")} />
                                    </button>
                                  </div>

                                  <div className="h-px bg-white/10" />

                                  {/* Long press to speed up */}
                                  <div className="flex items-center justify-between gap-3 py-1">
                                    <span className="text-xs font-medium text-white">Long press to speed up</span>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const next = !longPressSpeedEnabled;
                                        setLongPressSpeedEnabled(next);
                                        localStorage.setItem('afx_lp_speed_enabled', String(next));
                                      }}
                                      className={cn(
                                        "w-10 h-5 rounded-full transition-colors relative cursor-pointer shrink-0",
                                        longPressSpeedEnabled ? "bg-[#16a34a]" : "bg-white/25"
                                      )}
                                    >
                                      <span className={cn("absolute top-0.5 w-4 h-4 rounded-full bg-white transition-all", longPressSpeedEnabled ? "left-5.5" : "left-0.5")} />
                                    </button>
                                  </div>

                                  {/* Long-press speed selector */}
                                  <div className="flex flex-col gap-2 py-1">
                                    <div className="flex items-center justify-between">
                                      <span className="text-xs font-medium text-white">Long-press speed</span>
                                      <span className="text-xs font-mono text-emerald-400 font-bold">{longPressSpeedValue}x</span>
                                    </div>
                                    <div className="grid grid-cols-4 gap-1.5">
                                      {[1.5, 2, 3, 4].map((val) => (
                                        <button
                                          key={val}
                                          type="button"
                                          onClick={() => {
                                            setLongPressSpeedValue(val);
                                            localStorage.setItem('afx_lp_speed_value', String(val));
                                          }}
                                          className={cn(
                                            "py-1.5 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer",
                                            longPressSpeedValue === val
                                              ? "bg-[#16a34a] text-white"
                                              : "bg-white/15 hover:bg-white/25 text-white/80"
                                          )}
                                        >
                                          {val}x
                                        </button>
                                      ))}
                                    </div>
                                  </div>

                                  {/* Long press vibration */}
                                  <div className="flex items-center justify-between gap-3 py-1">
                                    <span className="text-xs font-medium text-white">Long press vibration</span>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const next = !longPressVibration;
                                        setLongPressVibration(next);
                                        localStorage.setItem('afx_lp_vibration', String(next));
                                      }}
                                      className={cn(
                                        "w-10 h-5 rounded-full transition-colors relative cursor-pointer shrink-0",
                                        longPressVibration ? "bg-[#16a34a]" : "bg-white/25"
                                      )}
                                    >
                                      <span className={cn("absolute top-0.5 w-4 h-4 rounded-full bg-white transition-all", longPressVibration ? "left-5.5" : "left-0.5")} />
                                    </button>
                                  </div>
                                </div>
                              )}
                              </motion.div>
                            </motion.div>
                          )}
                        </AnimatePresence>

                        {/* Bottom MX Player Bar: Seekbar + Lock / -10s / Play / +10s / Speed / Exit */}
                        <div className="flex flex-col gap-2.5 pointer-events-auto w-full bg-gradient-to-t from-black/85 via-black/45 to-transparent px-4 sm:px-6 pb-3 pt-6">
                          {/* Seekbar Row */}
                          <div className="flex items-center gap-3 w-full">
                            <span className="text-[11px] font-mono font-semibold text-white/90 tabular-nums shrink-0">
                              {formatTime(smoothTime)}
                            </span>
                            <div className="relative flex-1 h-1.5 group/slider">
                              <div
                                className="absolute inset-y-0 left-0 bg-white/40 rounded-full pointer-events-none transition-all duration-300"
                                style={{ width: `${bufferedPercent}%` }}
                              />
                              <input
                                type="range"
                                min={0}
                                max={actualDuration || 100}
                                value={smoothTime}
                                onClick={(e) => e.stopPropagation()}
                                onChange={(e) => seek(parseFloat(e.target.value))}
                                className="absolute inset-0 w-full h-full bg-white/20 rounded-full appearance-none cursor-pointer accent-cyan-400 z-10"
                              />
                              <div
                                className="absolute inset-y-0 left-0 bg-cyan-400 rounded-full pointer-events-none z-[5]"
                                style={{ width: `${(smoothTime / (actualDuration || 1)) * 100}%` }}
                              />
                            </div>
                            <span className="text-[11px] font-mono font-semibold text-white/80 tabular-nums shrink-0 flex items-center gap-1.5">
                              <span>{formatTime(actualDuration)}</span>
                              {((/^https?:\/\//i.test(videoUrl || '') || !!urlCacheMeta) && (urlCacheMeta?.percent ?? bufferedPercent) > 0) && (
                                <span className="text-[10px] text-cyan-300">
                                  ({Math.round(urlCacheMeta?.percent ?? bufferedPercent)}%)
                                </span>
                              )}
                              {((/^https?:\/\//i.test(videoUrl || '') || !!urlCacheMeta) && Math.round(urlCacheMeta?.percent ?? bufferedPercent) >= 100) && (
                                <button
                                  type="button"
                                  disabled={isSavingUrlVideo}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleSaveUrlVideo();
                                  }}
                                  className="px-2 py-0.5 rounded-md bg-cyan-500 hover:bg-cyan-400 text-[#070a10] text-[10px] font-bold flex items-center gap-1 cursor-pointer active:scale-95"
                                  title="Save Video to Device"
                                >
                                  <Download className="w-3 h-3" />
                                  <span>{isSavingUrlVideo ? 'Saving...' : 'Save'}</span>
                                </button>
                              )}
                            </span>
                          </div>

                          {/* Bottom Action Controls Row */}
                          <div className="flex items-center justify-between w-full">
                            {/* Left: Screen Lock */}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setIsFullscreenLocked(true);
                              }}
                              className="p-2 text-white/85 hover:text-white hover:bg-white/15 rounded-full transition-all cursor-pointer"
                              title="Lock Screen"
                            >
                              <Lock className="w-4 h-4 sm:w-5 sm:h-5" />
                            </button>

                            {/* Center: -10s / Play-Pause / +10s */}
                            <div className="flex items-center gap-5 sm:gap-8">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  seek(Math.max(0, smoothTime - 10));
                                }}
                                className="p-2 text-white/90 hover:text-white hover:bg-white/15 rounded-full transition-all active:scale-90 cursor-pointer"
                                title="Backward 10s"
                              >
                                <RotateCcw className="w-5 h-5 sm:w-6 sm:h-6" />
                              </button>

                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  togglePlay();
                                }}
                                className="w-11 h-11 sm:w-13 sm:h-13 rounded-full border-2 border-white/90 bg-black/35 hover:bg-white/15 text-white flex items-center justify-center active:scale-95 transition-all cursor-pointer shadow-lg"
                                title={isPlaying ? "Pause" : "Play"}
                              >
                                {isPlaying ? (
                                  <Pause className="w-5 h-5 sm:w-6 sm:h-6 fill-current" />
                                ) : (
                                  <Play className="w-5 h-5 sm:w-6 sm:h-6 fill-current ml-0.5" />
                                )}
                              </button>

                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  seek(Math.min(actualDuration, smoothTime + 10));
                                }}
                                className="p-2 text-white/90 hover:text-white hover:bg-white/15 rounded-full transition-all active:scale-90 cursor-pointer"
                                title="Forward 10s"
                              >
                                <RotateCw className="w-5 h-5 sm:w-6 sm:h-6" />
                              </button>
                            </div>

                            {/* Right: Speed + Exit Fullscreen */}
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setFullscreenMenuView('speed');
                                  setIsFullscreenMenuOpen(true);
                                }}
                                className="px-2.5 py-1 bg-white/10 hover:bg-white/20 border border-white/20 rounded-full text-[11px] font-bold text-white cursor-pointer transition-all"
                                title="Playback Speed"
                              >
                                {playbackSpeed}x
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  toggleFullscreen();
                                }}
                                className="p-2 text-white/85 hover:text-white hover:bg-white/15 rounded-full transition-all cursor-pointer"
                                title="Exit Fullscreen"
                              >
                                <Minimize2 className="w-4 h-4 sm:w-5 sm:h-5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      </>
                    )
                  ) : (
                    <>
                      {/* Normal Non-Fullscreen Controls */}
                      <div className="flex items-start justify-end w-full pointer-events-auto px-1 sm:px-2 min-h-[32px] gap-2" />

                      <div className="absolute inset-0 m-auto w-fit h-fit flex items-center justify-center gap-4 sm:gap-8 pointer-events-auto z-20">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            seek(Math.max(0, smoothTime - 10));
                          }}
                          className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-black/50 hover:bg-black/75 border border-white/20 flex items-center justify-center text-white hover:scale-105 active:scale-95 transition-all cursor-pointer"
                          title="Rewind 10s"
                        >
                          <RotateCcw className="w-4 h-4 sm:w-5 sm:h-5" />
                        </button>
                        <button 
                          type="button"
                          onClick={(e) => { e.stopPropagation(); togglePlay(); }} 
                          className="w-12 h-12 sm:w-16 sm:h-16 bg-white rounded-full flex items-center justify-center text-black hover:scale-105 active:scale-95 transition-all shadow-[0_0_15px_rgba(255,255,255,0.4)] cursor-pointer"
                        >
                          {isPlaying ? (
                            <Pause className="w-6 h-6 sm:w-8 sm:h-8 fill-current" />
                          ) : (
                            <Play className="w-6 h-6 sm:w-8 sm:h-8 fill-current ml-0.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            seek(Math.min(actualDuration, smoothTime + 10));
                          }}
                          className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-black/50 hover:bg-black/75 border border-white/20 flex items-center justify-center text-white hover:scale-105 active:scale-95 transition-all cursor-pointer"
                          title="Forward 10s"
                        >
                          <RotateCw className="w-4 h-4 sm:w-5 sm:h-5" />
                        </button>
                      </div>

                      {/* Bottom Bar */}
                      <div className="flex flex-col gap-2 pointer-events-auto w-full">
                        <div className="flex items-center justify-between px-1">
                          <span className="text-[9px] font-mono font-bold opacity-60 bg-black/40 px-1.5 py-0.5 rounded">{formatTime(smoothTime)}</span>
                          <div className="flex items-center gap-1.5">
                            <span className="text-[9px] font-mono font-bold opacity-60 bg-black/40 px-1.5 py-0.5 rounded">{formatTime(actualDuration)}</span>
                            {((/^https?:\/\//i.test(videoUrl || '') || !!urlCacheMeta) && (urlCacheMeta?.percent ?? bufferedPercent) > 0) && (
                              <span
                                className="text-[9px] font-mono font-bold text-cyan-300 bg-black/50 border border-cyan-500/25 px-1.5 py-0.5 rounded"
                                title="Buffered / Downloaded (saved 24h)"
                              >
                                {Math.round(urlCacheMeta?.percent ?? bufferedPercent)}%
                              </span>
                            )}
                            {((/^https?:\/\//i.test(videoUrl || '') || !!urlCacheMeta) && Math.round(urlCacheMeta?.percent ?? bufferedPercent) >= 100) && (
                              <button
                                type="button"
                                disabled={isSavingUrlVideo}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleSaveUrlVideo();
                                }}
                                className="px-2 py-0.5 rounded bg-cyan-500 hover:bg-cyan-400 text-[#070a10] text-[9.5px] font-bold flex items-center gap-1 cursor-pointer active:scale-95"
                                title="Save Video to Device"
                              >
                                <Download className="w-3 h-3" />
                                <span>{isSavingUrlVideo ? 'Saving...' : 'Save'}</span>
                              </button>
                            )}
                            {isNativeExoActive && exoAudioTracks.length > 0 && (
                              <div className="relative">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setIsAudioTrackMenuOpen((v) => !v);
                                  }}
                                  className="px-2 py-0.5 rounded bg-black/60 hover:bg-white/15 border border-cyan-500/35 text-cyan-300 text-[9.5px] font-bold flex items-center gap-1 cursor-pointer active:scale-95"
                                  title="Switch Audio Track (JP / Hindi / EN)"
                                >
                                  <Languages className="w-3 h-3" />
                                  <span>
                                    {(exoAudioTracks.find((t) => t.selected) || exoAudioTracks[0])?.shortCode || 'AUD'}
                                  </span>
                                </button>
                                {isAudioTrackMenuOpen && (
                                  <div
                                    onClick={(e) => e.stopPropagation()}
                                    className="absolute right-0 bottom-full mb-1.5 w-48 rounded-xl bg-[#0b101b]/95 backdrop-blur-xl border border-white/15 shadow-2xl p-1.5 z-[90] flex flex-col gap-1"
                                  >
                                    <div className="px-2 py-1 text-[9.5px] font-bold uppercase tracking-wider text-zinc-400 border-b border-white/10">
                                      Audio Track ({exoAudioTracks.length})
                                    </div>
                                    {exoAudioTracks.map((trk, idx) => (
                                      <button
                                        key={`${trk.groupIndex}-${trk.trackIndex}-${idx}`}
                                        type="button"
                                        onClick={() => {
                                          NativeFullscreen.exoSelectAudioTrack({
                                            groupIndex: trk.groupIndex,
                                            trackIndex: trk.trackIndex
                                          }).catch(() => {});
                                          setExoAudioTracks((prev) =>
                                            prev.map((x) => ({
                                              ...x,
                                              selected: x.groupIndex === trk.groupIndex && x.trackIndex === trk.trackIndex
                                            }))
                                          );
                                          setIsAudioTrackMenuOpen(false);
                                          appToast(`Audio: ${trk.label}`, 'success');
                                        }}
                                        className={cn(
                                          "w-full text-left px-2 py-1.5 rounded-lg text-[11px] flex items-center justify-between gap-2 cursor-pointer transition-colors",
                                          trk.selected
                                            ? "bg-cyan-500/20 border border-cyan-400/40 text-cyan-200 font-bold"
                                            : "text-zinc-200 hover:bg-white/[0.07] border border-transparent"
                                        )}
                                      >
                                        <span className="truncate">{trk.label}</span>
                                        <span className="text-[9px] font-mono text-zinc-400 shrink-0">
                                          {trk.codec || `${trk.channels}ch`}
                                        </span>
                                      </button>
                                    ))}
                                  </div>
                                )}
                              </div>
                            )}
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                enterPopupPlay();
                              }}
                              className="p-1.5 hover:bg-white/20 hover:text-cyan-400 text-white/80 rounded transition-all flex items-center justify-center cursor-pointer"
                              title="Pop-up Play"
                            >
                              <PictureInPicture2 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleFullscreen();
                              }}
                              className="p-1 hover:bg-white/20 hover:text-cyan-400 text-white/80 rounded transition-all flex items-center justify-center cursor-pointer"
                              title="Enter Fullscreen"
                            >
                              <Maximize2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                        <div className="relative h-1.5 group/slider">
                          <div
                            className="absolute inset-y-0 left-0 bg-white/40 rounded-full pointer-events-none transition-all duration-300"
                            style={{ width: `${bufferedPercent}%` }}
                          />
                          <input 
                            type="range"
                            min={0}
                            max={actualDuration || 100}
                            value={smoothTime}
                            onClick={(e) => e.stopPropagation()}
                            onChange={(e) => seek(parseFloat(e.target.value))}
                            className="absolute inset-0 w-full h-full bg-white/20 rounded-full appearance-none cursor-pointer accent-cyan-500 z-10"
                          />
                          <div 
                            className="absolute inset-y-0 left-0 bg-cyan-500 rounded-full pointer-events-none z-[5]" 
                            style={{ width: `${(smoothTime / (actualDuration || 1)) * 100}%` }}
                          />
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </>
            );
          })()}
        </section>
          );
        })()}

        {/* AEGISUB WAVEFORM TIMING BOARD */}
        {showAegisubWaveform && (
          <div className="w-full px-4 mt-2">
            <AegisubWaveformTimingBoard 
              currentTime={smoothTime}
              duration={actualDuration}
              activeSubtitle={editingIndex !== null ? subtitles[editingIndex] : null}
              onUpdateSubtitle={(updates) => updateSubtitle(editingIndex!, updates)}
              onSeek={(time) => seek(time)}
              isPlaying={isPlaying}
              onTogglePlay={() => togglePlay()}
              onNextLine={() => {
                if (editingIndex !== null && editingIndex < subtitles.length - 1) {
                  setEditingIndex(editingIndex + 1);
                }
              }}
              onPrevLine={() => {
                if (editingIndex !== null && editingIndex > 0) {
                  setEditingIndex(editingIndex - 1);
                }
              }}
              videoUrl={videoUrl}
              externalPeaks={ffmpegWavePeaks}
              externalPeaksLabel={ffmpegWaveLabel}
              onOpenFFmpegStudio={() => {
                setFfmpegInitialTab('media');
                setIsFFmpegModalOpen(true);
              }}
            />
          </div>
        )}

        {/* INLINE SUBTITLE SIZE CONTROLLER WINDOW */}
        <TextSizeModal
          isOpen={isTextSizeModalOpen}
          onClose={() => setIsTextSizeModalOpen(false)}
          subScale={subScale}
          onChangeSubScale={setSubScale}
          currentEditingText={editingIndex !== null ? subtitles[editingIndex].text || '' : ''}
          onInjectTag={(tagContent) => {
            if (editingIndex === null) return;
            const currentSub = subtitles[editingIndex];
            if (!currentSub) return;
            const text = currentSub.text || "";
            const newText = injectOverrideTag(text, tagContent);
            updateSubtitle(editingIndex, { text: newText }, false);
          }}
          activeStyleName={editingIndex !== null ? subtitles[editingIndex]?.style : undefined}
          activeStyleSize={(() => {
            if (editingIndex === null) return undefined;
            const styleName = subtitles[editingIndex]?.style;
            const style = assStylesList.find(s => s.name === styleName);
            return style ? style.fontSize : undefined;
          })()}
          onChangeStyleSize={(newSize) => {
            if (editingIndex === null) return;
            const styleName = subtitles[editingIndex]?.style;
            const styleIdx = assStylesList.findIndex(s => s.name === styleName);
            if (styleIdx !== -1) {
              const newList = [...assStylesList];
              newList[styleIdx] = { ...newList[styleIdx], fontSize: newSize };
              setAssStylesList(newList);
              setAssStyles(stringifyASSStyles(newList));
            }
          }}
        />

        {/* INLINE ASPECT & FIT CONTROLLER WINDOW */}
        <VideoAspectRatioModal
          isOpen={isVideoAspectModalOpen}
          onClose={() => setIsVideoAspectModalOpen(false)}
          aspectRatio={videoAspectRatio}
          fitMode={videoFitOption}
          videoZoom={videoZoom}
          onSelectAspectRatio={handleSelectAspectRatio}
          onSelectFitMode={applyVideoFitOption}
          onChangeZoom={(zoom) => setVideoZoom(zoom)}
        />

        {/* Bottom-Docked CapCut-Style Toolbar (All Tools Preserved) */}
        {!isFullscreen && !isInPip && (
        <section className="fixed bottom-0 inset-x-0 z-40 bg-[#0a0f18]/98 backdrop-blur-md border-t border-white/[0.09] flex flex-col w-full shadow-[0_-10px_30px_rgba(0,0,0,0.65)] pb-[env(safe-area-inset-bottom)]">
          {/* Row 1: Compact Slim Icon + Label Tools Tray */}
          <div className="flex items-center gap-1.5 px-2 sm:px-3 py-1.5 overflow-x-auto touch-pan-x scrollbar-none border-b border-white/[0.06]">
            {editorToolTab === 'edit' && (
              <>
                <button
                  type="button"
                  onClick={() => setIsSidebarOpen(true)}
                  className="min-w-[52px] h-[44px] px-2.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-zinc-200 flex flex-col items-center justify-center gap-1 shrink-0 active:scale-95 transition-all cursor-pointer"
                  title="Open Menu"
                >
                  <Menu className="w-4 h-4" />
                  <span className="text-[9.5px] leading-none font-semibold whitespace-nowrap">Menu</span>
                </button>

                <button
                  type="button"
                  onClick={addSubtitle}
                  className="min-w-[54px] h-[44px] px-2.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-300 flex flex-col items-center justify-center gap-1 shrink-0 active:scale-95 transition-all cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span className="text-[9.5px] leading-none font-bold whitespace-nowrap">Add Line</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowTReplaceModal(true)}
                  className="min-w-[54px] h-[44px] px-2.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-zinc-200 flex flex-col items-center justify-center gap-1 shrink-0 active:scale-95 transition-all cursor-pointer"
                >
                  <ClipboardPaste className="w-4 h-4 text-orange-400" />
                  <span className="text-[9.5px] leading-none font-semibold whitespace-nowrap">T Replace</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsBatchEditorOpen(true)}
                  className="min-w-[54px] h-[44px] px-2.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-zinc-200 flex flex-col items-center justify-center gap-1 shrink-0 active:scale-95 transition-all cursor-pointer"
                >
                  <Wand2 className="w-4 h-4 text-cyan-400" />
                  <span className="text-[9.5px] leading-none font-semibold whitespace-nowrap">Batch Edit</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (!dualPaneMode && !isTimelineMode && !isAegisubGridMode) {
                      const anchor = captureVisibleCardIndex();
                      if (anchor !== null) setScrollAnchorIdx(anchor);
                    }
                    setIsTimelineMode(false);
                    setIsAegisubGridMode(false);
                    setDualPaneMode(!dualPaneMode);
                  }}
                  className={cn(
                    "min-w-[54px] h-[44px] px-2.5 rounded-lg border flex flex-col items-center justify-center gap-1 shrink-0 active:scale-95 transition-all cursor-pointer",
                    dualPaneMode
                      ? "bg-cyan-500/20 border-cyan-400/50 text-cyan-300"
                      : "bg-white/[0.04] hover:bg-white/[0.08] border-white/[0.08] text-zinc-200"
                  )}
                >
                  <Columns className="w-4 h-4" />
                  <span className="text-[9.5px] leading-none font-semibold whitespace-nowrap">Dual</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (currentViewSubMode === 'cards') {
                      const anchor = captureVisibleCardIndex();
                      if (anchor !== null) setScrollAnchorIdx(anchor);
                    }
                    setDualPaneMode(false);
                    setIsAegisubGridMode(false);
                    setIsTimelineMode(prev => !prev);
                  }}
                  className={cn(
                    "min-w-[54px] h-[44px] px-2.5 rounded-lg border flex flex-col items-center justify-center gap-1 shrink-0 active:scale-95 transition-all cursor-pointer",
                    isTimelineMode
                      ? "bg-amber-500/20 border-amber-400/55 text-amber-300"
                      : "bg-white/[0.04] hover:bg-white/[0.08] border-white/[0.08] text-zinc-200"
                  )}
                >
                  <Film className="w-4 h-4 text-amber-400" />
                  <span className="text-[9.5px] leading-none font-semibold whitespace-nowrap">Timeline</span>
                </button>

                {dualPaneMode && (
                  <button
                    type="button"
                    onClick={() => setIsDualCompareOptionsOpen(true)}
                    className="min-w-[54px] h-[44px] px-2.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-zinc-200 flex flex-col items-center justify-center gap-1 shrink-0 active:scale-95 transition-all cursor-pointer"
                    title="Dual Compare Options & Add Files"
                  >
                    <SlidersHorizontal className="w-4 h-4 text-cyan-300" />
                    <span className="text-[9.5px] leading-none font-semibold whitespace-nowrap">
                      Dual Opts{referenceTracks.length > 0 ? ` (${referenceTracks.length})` : ''}
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setShowDialogueSearchBar(prev => !prev)}
                  className={cn(
                    "min-w-[54px] h-[44px] px-2.5 rounded-lg border flex flex-col items-center justify-center gap-1 shrink-0 active:scale-95 transition-all cursor-pointer",
                    showDialogueSearchBar || dialogueSearchQuery
                      ? "bg-cyan-500/20 border-cyan-400/50 text-cyan-300"
                      : "bg-white/[0.04] hover:bg-white/[0.08] border-white/[0.08] text-zinc-200"
                  )}
                >
                  <Search className="w-4 h-4" />
                  <span className="text-[9.5px] leading-none font-semibold whitespace-nowrap">Find</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setAutoFollowActiveLine((prev) => {
                      const next = !prev;
                      try {
                        localStorage.setItem('afx_auto_follow_active_line', next ? '1' : '0');
                      } catch {}
                      if (next) {
                        lastFollowedCardIdxRef.current = -1;
                        appToast('Auto-Follow ON: Video ke sath active line auto-scroll hogi.', 'info');
                      } else {
                        appToast('Auto-Follow OFF', 'info');
                      }
                      return next;
                    });
                  }}
                  className={cn(
                    "min-w-[54px] h-[44px] px-2.5 rounded-lg border flex flex-col items-center justify-center gap-1 shrink-0 active:scale-95 transition-all cursor-pointer",
                    autoFollowActiveLine
                      ? "bg-emerald-500/20 border-emerald-400/55 text-emerald-300"
                      : "bg-white/[0.04] hover:bg-white/[0.08] border-white/[0.08] text-zinc-200"
                  )}
                >
                  <Crosshair className="w-4 h-4" />
                  <span className="text-[9.5px] leading-none font-semibold whitespace-nowrap">Follow</span>
                </button>

                {(() => {
                  const skippedCount =
                    subtitles.filter((s) => ignoredFollowLineIds[s.id] || (s.style && ignoredFollowStyles[s.style])).length;
                  return (
                    <button
                      type="button"
                      onClick={() => setIsFollowFilterModalOpen(true)}
                      className={cn(
                        "min-w-[56px] h-[44px] px-2.5 rounded-lg border flex flex-col items-center justify-center gap-1 shrink-0 active:scale-95 transition-all cursor-pointer",
                        skippedCount > 0
                          ? "bg-amber-500/20 border-amber-400/55 text-amber-300"
                          : "bg-white/[0.04] hover:bg-white/[0.08] border-white/[0.08] text-zinc-200"
                      )}
                      title="Select lines that should NOT auto-flow/scroll"
                    >
                      <SlidersHorizontal className="w-4 h-4" />
                      <span className="text-[9.5px] leading-none font-semibold whitespace-nowrap">
                        {skippedCount > 0 ? `Skip (${skippedCount})` : 'Skip Flow'}
                      </span>
                    </button>
                  );
                })()}
              </>
            )}

            {editorToolTab === 'timing' && (
              <>
                <button
                  type="button"
                  onClick={() => seek(Math.max(0, currentTime - 10))}
                  className="min-w-[52px] h-[44px] px-2.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-zinc-200 flex flex-col items-center justify-center gap-1 shrink-0 active:scale-95 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span className="text-[9.5px] leading-none font-semibold whitespace-nowrap">-10s</span>
                </button>

                <button
                  type="button"
                  onClick={() => togglePlay()}
                  className="min-w-[52px] h-[44px] px-2.5 rounded-lg bg-blue-500/20 hover:bg-blue-500/30 border border-blue-400/45 text-blue-200 flex flex-col items-center justify-center gap-1 shrink-0 active:scale-95 cursor-pointer"
                >
                  {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  <span className="text-[9.5px] leading-none font-semibold whitespace-nowrap">{isPlaying ? 'Pause' : 'Play'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => seek(Math.min(actualDuration, currentTime + 10))}
                  className="min-w-[52px] h-[44px] px-2.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-zinc-200 flex flex-col items-center justify-center gap-1 shrink-0 active:scale-95 cursor-pointer"
                >
                  <RotateCw className="w-4 h-4" />
                  <span className="text-[9.5px] leading-none font-semibold whitespace-nowrap">+10s</span>
                </button>

                <button
                  type="button"
                  onClick={changeSpeed}
                  className="min-w-[52px] h-[44px] px-2.5 rounded-lg bg-cyan-500/12 hover:bg-cyan-500/20 border border-cyan-500/30 text-cyan-300 flex flex-col items-center justify-center gap-1 shrink-0 active:scale-95 cursor-pointer"
                >
                  <Gauge className="w-4 h-4" />
                  <span className="text-[9.5px] leading-none font-bold whitespace-nowrap">{playbackSpeed}x</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowTimeShiftModal(true)}
                  className="min-w-[58px] h-[44px] px-2.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-zinc-200 flex flex-col items-center justify-center gap-1 shrink-0 active:scale-95 cursor-pointer"
                >
                  <Clock className="w-4 h-4 text-indigo-400" />
                  <span className="text-[9.5px] leading-none font-semibold whitespace-nowrap">Shift Times</span>
                </button>

                <button
                  type="button"
                  onClick={handleSyncSubtitlesToVideo}
                  className="min-w-[58px] h-[44px] px-2.5 rounded-lg bg-emerald-500/12 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 flex flex-col items-center justify-center gap-1 shrink-0 active:scale-95 cursor-pointer"
                  title="Sync selected line (or Line 1) to current video time"
                >
                  <RefreshCw className="w-4 h-4" />
                  <span className="text-[9.5px] leading-none font-bold whitespace-nowrap">Sync Video</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowAegisubWaveform((prev) => !prev)}
                  className={cn(
                    "min-w-[58px] h-[44px] px-2.5 rounded-lg border flex flex-col items-center justify-center gap-1 shrink-0 active:scale-95 cursor-pointer",
                    showAegisubWaveform
                      ? "bg-cyan-500/20 border-cyan-400/50 text-cyan-300"
                      : "bg-white/[0.04] hover:bg-white/[0.08] border-white/[0.08] text-zinc-200"
                  )}
                >
                  <Activity className="w-4 h-4" />
                  <span className="text-[9.5px] leading-none font-semibold whitespace-nowrap">{showAegisubWaveform ? 'Wave ON' : 'Waveform'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsAutomationModalOpen(true)}
                  className="min-w-[58px] h-[44px] px-2.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-zinc-200 flex flex-col items-center justify-center gap-1 shrink-0 active:scale-95 cursor-pointer"
                >
                  <Wand2 className="w-4 h-4 text-purple-400" />
                  <span className="text-[9.5px] leading-none font-semibold whitespace-nowrap">Auto</span>
                </button>
              </>
            )}

            {editorToolTab === 'style' && (
              <>
                <button
                  type="button"
                  onClick={() => setIsTextSizeModalOpen(prev => !prev)}
                  className={cn(
                    "min-w-[54px] h-[44px] px-2.5 rounded-lg border flex flex-col items-center justify-center gap-1 shrink-0 active:scale-95 cursor-pointer",
                    isTextSizeModalOpen
                      ? "bg-cyan-500/20 border-cyan-400/50 text-cyan-300"
                      : "bg-white/[0.04] hover:bg-white/[0.08] border-white/[0.08] text-zinc-200"
                  )}
                >
                  <Type className="w-4 h-4 text-cyan-400" />
                  <span className="text-[9.5px] leading-none font-semibold whitespace-nowrap">Text Size</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (editingIndex === null && subtitles.length > 0) {
                      const activeSubIdx = subtitles.findIndex(s => smoothTime >= s.start && smoothTime <= s.end);
                      setEditingIndex(activeSubIdx !== -1 ? activeSubIdx : 0);
                    }
                    setIsAssFxModalOpen(true);
                  }}
                  className="min-w-[54px] h-[44px] px-2.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-zinc-200 flex flex-col items-center justify-center gap-1 shrink-0 active:scale-95 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4 text-fuchsia-400" />
                  <span className="text-[9.5px] leading-none font-semibold whitespace-nowrap">FX Library</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsAnimationModalOpen(true)}
                  className={cn(
                    "min-w-[58px] h-[44px] px-2.5 rounded-lg border flex flex-col items-center justify-center gap-1 shrink-0 active:scale-95 cursor-pointer",
                    isAnimationModalOpen
                      ? "bg-cyan-500/20 border-cyan-400/50 text-cyan-300"
                      : "bg-white/[0.04] hover:bg-white/[0.08] border-white/[0.08] text-zinc-200"
                  )}
                >
                  <Zap className="w-4 h-4 text-cyan-400" />
                  <span className="text-[9.5px] leading-none font-semibold whitespace-nowrap">Animation</span>
                </button>

                <button
                  type="button"
                  disabled={subtitles.length === 0}
                  onClick={() => {
                    let targetIdx = editingIndex;
                    if (targetIdx === null || !subtitles[targetIdx]) {
                      const activeSubIdx = subtitles.findIndex(s => smoothTime >= s.start && smoothTime <= s.end);
                      targetIdx = activeSubIdx !== -1 ? activeSubIdx : 0;
                    }
                    const targetSub = subtitles[targetIdx];
                    if (targetSub) handleCopySubtitleStyle(targetSub);
                  }}
                  className={cn(
                    "min-w-[54px] h-[44px] px-2.5 rounded-lg border flex flex-col items-center justify-center gap-1 shrink-0 active:scale-95 cursor-pointer disabled:opacity-40",
                    styleCopyFeedbackId !== null
                      ? "bg-emerald-500/20 border-emerald-400/50 text-emerald-300"
                      : "bg-white/[0.04] hover:bg-white/[0.08] border-white/[0.08] text-zinc-200"
                  )}
                >
                  {styleCopyFeedbackId !== null ? <Check className="w-4 h-4" /> : <Paintbrush className="w-4 h-4 text-cyan-400" />}
                  <span className="text-[9.5px] leading-none font-semibold whitespace-nowrap">{styleCopyFeedbackId !== null ? 'Copied' : 'Copy Style'}</span>
                </button>

                {copiedSubtitleStyle && (
                  <>
                    <button
                      type="button"
                      disabled={subtitles.length === 0}
                      onClick={() => {
                        let targetIdx = editingIndex;
                        if (targetIdx === null || !subtitles[targetIdx]) {
                          const activeSubIdx = subtitles.findIndex(s => smoothTime >= s.start && smoothTime <= s.end);
                          targetIdx = activeSubIdx !== -1 ? activeSubIdx : 0;
                        }
                        handleApplyCopiedStyleToIndex(targetIdx);
                      }}
                      className="min-w-[54px] h-[44px] px-2.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/40 text-amber-300 flex flex-col items-center justify-center gap-1 shrink-0 active:scale-95 cursor-pointer"
                    >
                      {styleApplyFeedbackId !== null ? <Check className="w-4 h-4" /> : <ClipboardPaste className="w-4 h-4" />}
                      <span className="text-[9.5px] leading-none font-semibold whitespace-nowrap">{styleApplyFeedbackId !== null ? 'Applied' : 'Apply'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleClearCopiedStyle}
                      className="min-w-[40px] h-[44px] px-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-zinc-400 hover:text-white flex flex-col items-center justify-center gap-1 shrink-0 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                      <span className="text-[10px] font-semibold">Clear</span>
                    </button>
                  </>
                )}

                <button
                  type="button"
                  onClick={() => setIsVideoAspectModalOpen(prev => !prev)}
                  className={cn(
                    "min-w-[54px] h-[44px] px-2.5 rounded-lg border flex flex-col items-center justify-center gap-1 shrink-0 active:scale-95 cursor-pointer",
                    isVideoAspectModalOpen ? "bg-purple-500/20 border-purple-400/50 text-purple-200" : "bg-white/[0.04] hover:bg-white/[0.08] border-white/[0.08] text-zinc-200"
                  )}
                >
                  <Crop className="w-4 h-4 text-purple-400" />
                  <span className="text-[9.5px] leading-none font-semibold whitespace-nowrap">Aspect</span>
                </button>

                <button
                  type="button"
                  onClick={toggleOrientationOrRotate}
                  className="min-w-[52px] h-[44px] px-2.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-zinc-200 flex flex-col items-center justify-center gap-1 shrink-0 active:scale-95 cursor-pointer"
                >
                  <RefreshCw className="w-4 h-4 text-purple-400" />
                  <span className="text-[9.5px] leading-none font-semibold whitespace-nowrap">Rotate {videoRotation > 0 ? `${videoRotation}°` : ''}</span>
                </button>
              </>
            )}

            {editorToolTab === 'pro' && (
              <>
                <button
                  type="button"
                  onClick={() => setIsVideoUrlModalOpen(true)}
                  className="h-8 px-3 rounded-full bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/40 text-cyan-200 text-[11px] font-semibold flex items-center gap-1.5 shrink-0 active:scale-95 transition-all cursor-pointer"
                >
                  <Link2 className="w-3.5 h-3.5 text-cyan-300" />
                  <span className="whitespace-nowrap">Video URL</span>
                </button>

                <button
                  type="button"
                  onClick={() => setCurrentView('downloads')}
                  className="h-8 px-3 rounded-full bg-[#121622] hover:bg-[#171d2c] border border-white/[0.1] hover:border-cyan-400/35 text-zinc-200 text-[11px] font-semibold flex items-center gap-1.5 shrink-0 active:scale-95 transition-all cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="whitespace-nowrap">Downloads</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsAssCodeModalOpen(true)}
                  className="min-w-[54px] h-[44px] px-2.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-zinc-200 flex flex-col items-center justify-center gap-1 shrink-0 active:scale-95 cursor-pointer"
                >
                  <Code2 className="w-4 h-4 text-cyan-400" />
                  <span className="text-[9.5px] leading-none font-semibold whitespace-nowrap">ASS Code</span>
                </button>

                <button
                  type="button"
                  onClick={() => { setAegisubSuiteInitialTab('formats'); setIsAegisubSuiteOpen(true); }}
                  className="min-w-[54px] h-[44px] px-2.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-zinc-200 flex flex-col items-center justify-center gap-1 shrink-0 active:scale-95 cursor-pointer"
                >
                  <img src={getAegisubIcon('options_button', 24)} alt="" className="w-4 h-4 shrink-0" draggable={false} />
                  <span className="text-[9.5px] leading-none font-semibold whitespace-nowrap">Suite</span>
                </button>

                <button
                  type="button"
                  onClick={() => { setAegisubSuiteInitialTab('spellcheck'); setIsAegisubSuiteOpen(true); }}
                  className="min-w-[54px] h-[44px] px-2.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-zinc-200 flex flex-col items-center justify-center gap-1 shrink-0 active:scale-95 cursor-pointer"
                >
                  <img src={getAegisubIcon('spellcheck_toolbutton', 24)} alt="" className="w-4 h-4 shrink-0" draggable={false} />
                  <span className="text-[9.5px] leading-none font-semibold whitespace-nowrap">Spell</span>
                </button>

                <button
                  type="button"
                  onClick={openDirectGeometry}
                  className={cn(
                    "min-w-[54px] h-[44px] px-2.5 rounded-lg border flex flex-col items-center justify-center gap-1 shrink-0 active:scale-95 cursor-pointer",
                    isGeometryModalOpen
                      ? "bg-amber-500/20 border-amber-400/55 text-amber-200"
                      : "bg-white/[0.04] hover:bg-white/[0.08] border-white/[0.08] text-zinc-200"
                  )}
                >
                  <Crosshair className="w-4 h-4 text-amber-400" />
                  <span className="text-[9.5px] leading-none font-semibold whitespace-nowrap">Geometry</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (currentViewSubMode === 'cards') {
                      const anchor = captureVisibleCardIndex();
                      if (anchor !== null) setScrollAnchorIdx(anchor);
                    }
                    const nextGrid = !(currentViewSubMode === 'grid');
                    setDualPaneMode(false);
                    setIsTimelineMode(false);
                    setIsAegisubGridMode(nextGrid);
                  }}
                  className={cn(
                    "min-w-[52px] h-[44px] px-2.5 rounded-lg border flex flex-col items-center justify-center gap-1 shrink-0 active:scale-95 cursor-pointer",
                    !dualPaneMode && isAegisubGridMode ? "bg-purple-500/20 border-purple-400/50 text-purple-200" : "bg-white/[0.04] hover:bg-white/[0.08] border-white/[0.08] text-zinc-200"
                  )}
                >
                  <LayoutGrid className="w-4 h-4" />
                  <span className="text-[9.5px] leading-none font-semibold whitespace-nowrap">Grid</span>
                </button>

                <div className="h-[44px] px-2.5 rounded-lg bg-[#070a10] border border-white/[0.08] flex items-center gap-2 shrink-0">
                  <div className="flex flex-col items-center">
                    <span className="text-[8.5px] text-zinc-500 font-bold font-mono">PRX</span>
                    <input type="number" value={playResX} onChange={e => setPlayResX(Number(e.target.value) || 1280)} className="w-10 bg-transparent text-[11px] font-mono font-bold text-cyan-300 outline-none text-center tabular-nums" />
                  </div>
                  <div className="w-px h-6 bg-white/10" />
                  <div className="flex flex-col items-center">
                    <span className="text-[8.5px] text-zinc-500 font-bold font-mono">PRY</span>
                    <input type="number" value={playResY} onChange={e => setPlayResY(Number(e.target.value) || 720)} className="w-10 bg-transparent text-[11px] font-mono font-bold text-cyan-300 outline-none text-center tabular-nums" />
                  </div>
                </div>
              </>
            )}

            {editorToolTab === 'export' && (
              <>
                <button
                  type="button"
                  onClick={() => downloadFile('ass')}
                  className="min-w-[60px] h-[44px] px-2.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-300 flex flex-col items-center justify-center gap-1 shrink-0 active:scale-95 cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span className="text-[9.5px] leading-none font-bold whitespace-nowrap">Save .ASS</span>
                </button>

                <button
                  type="button"
                  disabled={isSendingTelegram}
                  onClick={() => { void sendCurrentProjectToTelegram(); }}
                  className="min-w-[64px] h-[44px] px-2.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/35 text-sky-300 flex flex-col items-center justify-center gap-1 shrink-0 active:scale-95 cursor-pointer disabled:opacity-50"
                >
                  {isSendingTelegram ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                  <span className="text-[9.5px] leading-none font-bold whitespace-nowrap">{isSendingTelegram ? 'Sending...' : 'Telegram'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsTelegramModalOpen(true)}
                  className="min-w-[60px] h-[44px] px-2.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-zinc-200 flex flex-col items-center justify-center gap-1 shrink-0 active:scale-95 cursor-pointer"
                >
                  <Settings className="w-4 h-4 text-sky-400" />
                  <span className="text-[9.5px] leading-none font-semibold whitespace-nowrap">TG Setup</span>
                </button>

                <button
                  type="button"
                  onClick={() => { setFfmpegInitialTab('export'); setIsFFmpegModalOpen(true); }}
                  className="min-w-[60px] h-[44px] px-2.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-zinc-200 flex flex-col items-center justify-center gap-1 shrink-0 active:scale-95 cursor-pointer"
                >
                  <Film className="w-4 h-4 text-emerald-400" />
                  <span className="text-[9.5px] leading-none font-semibold whitespace-nowrap">FFmpeg</span>
                </button>
              </>
            )}
          </div>

          {/* Row 2: 5 Sleek Pill Category Tabs */}
          <div className="flex items-center gap-1.5 px-2.5 py-1.5 bg-[#090d14] overflow-x-auto no-scrollbar border-t border-white/[0.06]">
            {([
              { id: 'edit', label: 'Edit', icon: <Edit2 className="w-3 h-3" /> },
              { id: 'timing', label: 'Timing', icon: <Clock className="w-3 h-3" /> },
              { id: 'style', label: 'Style & FX', icon: <Sparkles className="w-3 h-3" /> },
              { id: 'pro', label: 'Tools', icon: <Settings className="w-3 h-3" /> },
              { id: 'export', label: 'Export', icon: <Upload className="w-3 h-3" /> },
            ] as const).map((tab) => {
              const isActive = editorToolTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setEditorToolTab(tab.id)}
                  className={cn(
                    "h-8 px-3.5 rounded-full text-[11px] font-semibold flex items-center justify-center gap-1.5 shrink-0 transition-all cursor-pointer active:scale-95",
                    isActive
                      ? "bg-cyan-400 text-[#070a10] font-bold shadow-[0_0_16px_rgba(34,211,238,0.45)]"
                      : "bg-[#121622] border border-white/[0.1] text-zinc-300 hover:text-white hover:border-white/20"
                  )}
                >
                  {tab.icon}
                  <span className="whitespace-nowrap">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </section>
        )}

        {/* Direct On-Screen Geometry Controls Bar */}
        {isGeometryModalOpen && (
          <MainScreenGeometryBar
            state={directGeoState}
            lineNumber={editingIndex !== null ? editingIndex + 1 : (subtitles.length > 0 ? 1 : null)}
            onChange={commitDirectGeometry}
            onClose={() => {
              pushToHistory(subtitles);
              setIsGeometryModalOpen(false);
            }}
          />
        )}

        {/* Subtitle List */}
        <section className="flex flex-col gap-0 w-full pb-24">
          {(showDialogueSearchBar || dialogueSearchQuery) && (
            <div className="px-2.5 py-2 bg-[#090d16] border-b border-white/[0.07] flex items-center gap-2">
              <Search className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
              <input
                type="text"
                placeholder="Search subtitle lines..."
                value={dialogueSearchQuery}
                onChange={(e) => setDialogueSearchQuery(e.target.value)}
                autoFocus={showDialogueSearchBar}
                className="flex-1 bg-transparent border-none outline-none text-xs text-white placeholder:text-zinc-500"
              />
              <button
                type="button"
                onClick={() => { setDialogueSearchQuery(''); setShowDialogueSearchBar(false); }}
                className="text-zinc-400 hover:text-white p-1 cursor-pointer"
                title="Close search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <div className="w-full px-1.5 sm:px-3 pt-1.5">

          {isTimelineMode ? (
            <TimelineTrackView
              subtitles={subtitles}
              smoothTime={smoothTime}
              duration={actualDuration}
              videoUrl={videoUrl}
              isPlaying={isPlaying}
              editingIndex={editingIndex}
              onTogglePlay={() => togglePlay()}
              onSeek={stableSeek}
              onSelect={stableSelect}
              onEdit={stableEdit}
              onAddSubtitle={addSubtitle}
              onUpdateText={stableUpdateText}
              onUpdateStart={stableUpdateStart}
              onUpdateEnd={stableUpdateEnd}
              onSplit={stableOpenSplit}
              onDelete={stableDelete}
              scrollAnchorIdx={scrollAnchorIdx}
              onVisibleIndexChange={setScrollAnchorIdx}
            />
          ) : dualPaneMode ? (
            <DualLanguageCompareView
              subtitles={subtitles}
              referenceTracks={referenceTracks}
              activeReferenceTrackId={activeReferenceTrackId}
              onSelectActiveTrack={handleSelectActiveReferenceTrack}
              matchMode={referenceMatchMode}
              onChangeMatchMode={handleChangeReferenceMatchMode}
              showVideoRefOverlay={showVideoRefOverlay}
              onToggleVideoRefOverlay={() => setShowVideoRefOverlay((v) => !v)}
              onUploadReferenceFile={handleUploadReferenceFile}
              onRemoveReferenceTrack={handleRemoveReferenceTrack}
              onRenameReferenceTrack={handleRenameReferenceTrack}
              onClearReferenceFile={handleClearReferenceFile}
              smoothTime={smoothTime}
              editingIndex={editingIndex}
              searchQuery={dialogueSearchQuery}
              onSeek={stableSeek}
              onPlay={stablePlay}
              onSelect={stableSelect}
              onEdit={stableEdit}
              onSplit={stableOpenSplit}
              onMergeNext={stableOpenMerge}
              onOpenFx={stableOpenFx}
              onCopyStyle={stableCopyStyle}
              styleCopyFeedbackId={styleCopyFeedbackId}
              hasCopiedStyle={copiedSubtitleStyle !== null}
              onApplyCopiedStyle={stableApplyCopiedStyle}
              onDuplicate={stableDuplicate}
              onDelete={stableDelete}
              onUpdateStart={stableUpdateStart}
              onUpdateEnd={stableUpdateEnd}
              onUpdateText={stableUpdateText}
              onUpdateGender={stableUpdateGender}
              convertingGenderIdx={convertingGenderIdx}
              onPushToHistory={stablePushHistory}
              notice={compareNotice}
              onDismissNotice={() => setCompareNotice(null)}
              isControlsOpen={isDualCompareOptionsOpen}
              onCloseControls={() => setIsDualCompareOptionsOpen(false)}
              scrollAnchorIdx={scrollAnchorIdx}
              onVisibleIndexChange={setScrollAnchorIdx}
              autoFollowActiveLine={autoFollowActiveLine}
              isPlaying={isPlaying}
            />
          ) : isAegisubGridMode ? (
            /* COMPACT EXCEL LAYOUT AEGISUB GRID */
            <AegisubSpreadsheetGrid 
              subtitles={subtitles}
              smoothTime={smoothTime}
              editingIndex={editingIndex}
              convertingIndex={convertingGenderIdx}
              onSeek={stableSeek}
              onSelect={stableEdit}
              onPlay={stablePlay}
              searchQuery={dialogueSearchQuery}
              onUpdateGender={stableUpdateGender}
              scrollAnchorIdx={scrollAnchorIdx}
              onVisibleIndexChange={setScrollAnchorIdx}
              autoFollowActiveLine={autoFollowActiveLine}
              isPlaying={isPlaying}
            />
          ) : (
            /* STANDARD COMFORTABLE SELECTION CARDS */
            <div
              ref={listRef}
              onScroll={() => {
                if (!activeProjectId) return;
                if (cardScrollSaveTimerRef.current !== null) {
                  window.clearTimeout(cardScrollSaveTimerRef.current);
                }
                cardScrollSaveTimerRef.current = window.setTimeout(() => {
                  const container = listRef.current;
                  if (!container) return;
                  const threshold = container.scrollTop + container.offsetTop + 16;
                  const rows = container.querySelectorAll<HTMLElement>('[data-sub-idx]');
                  for (let i = 0; i < rows.length; i++) {
                    const el = rows[i];
                    if (el.offsetTop + el.offsetHeight > threshold) {
                      const idxAttr = el.getAttribute('data-sub-idx');
                      if (idxAttr !== null) {
                        const parsed = parseInt(idxAttr, 10);
                        if (!Number.isNaN(parsed)) {
                          saveProjectLine(activeProjectId, parsed);
                        }
                      }
                      break;
                    }
                  }
                }, 250);
              }}
              className="flex flex-col gap-1.5 max-h-[600px] overflow-y-auto pr-2 custom-scrollbar"
            >
              {subtitles.length === 0 && (
                <div className="py-20 flex flex-col items-center justify-center text-gray-600 gap-4">
                  <div className="w-16 h-16 rounded-full border-2 border-dashed border-white/10 flex items-center justify-center">
                    <Type className="w-8 h-8 opacity-20" />
                  </div>
                  <p className="text-sm">Import a subtitle file to start editing</p>
                </div>
              )}
              {subtitles.map((sub, idx) => {
                if (dialogueSearchQuery) {
                  const query = dialogueSearchQuery.toLowerCase();
                  const text = sub.text.toLowerCase();
                  const pureText = text.replace(/\{.*?\}/g, '');
                  if (!pureText.includes(query) && !text.includes(query)) {
                    return null;
                  }
                }
                return (
                  <SubtitleRow 
                    key={sub.id}
                    sub={sub}
                    idx={idx}
                    isActive={smoothTime >= sub.start && smoothTime <= sub.end}
                    isPlaying={isPlaying}
                    isEditing={editingIndex === idx}
                    dualPaneMode={dualPaneMode}
                    onSeek={stableSeek}
                    onPlay={stablePlay}
                    onTogglePlay={togglePlay}
                    onEdit={stableEdit}
                    onSelect={stableSelect}
                    onSplit={stableOpenSplit}
                    onMergeNext={stableOpenMerge}
                    canMergeNext={idx < subtitles.length - 1}
                    onOpenFx={stableOpenFx}
                    onCopyStyle={stableCopyStyle}
                    isStyleJustCopied={styleCopyFeedbackId === sub.id}
                    hasCopiedStyle={copiedSubtitleStyle !== null}
                    onApplyCopiedStyle={stableApplyCopiedStyle}
                    onDuplicate={stableDuplicate}
                    onDelete={stableDelete}
                    onUpdateStart={stableUpdateStart}
                    onUpdateEnd={stableUpdateEnd}
                    onUpdateText={stableUpdateText}
                    onUpdateGender={stableUpdateGender}
                    isConvertingGender={convertingGenderIdx === idx}
                    onPushToHistory={stablePushHistory}
                  />
                );
              })}
            </div>
          )}
          </div>
        </section>

        </>
        )}

        {currentView === 'style-texts' && (
          <section className="relative z-10 mt-2 pb-12 px-1 sm:px-2 select-none">
            <div className="max-w-5xl mx-auto flex flex-col gap-5 w-full">
              <div className="afx-studio-card afx-studio-card-emerald p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-[14px] bg-[#0a221e] border border-[#1a5d4a]/80 shadow-[0_0_22px_rgba(16,185,129,0.18)] flex items-center justify-center shrink-0">
                    <Type className="w-5 h-5 text-[#10b981]" strokeWidth={2.1} />
                  </div>
                  <div>
                    <h2 className="text-xl sm:text-2xl font-bold tracking-[-0.015em]">
                      <span className="home-title-shimmer-emerald">Global Styling &amp; Presets</span>
                    </h2>
                    <p className="text-xs sm:text-sm text-[#8b95a7] mt-0.5">Neon glows, gradients, custom fonts, and bulk layout overrides.</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setCurrentView('home')}
                  className="px-4 py-2 rounded-full bg-[#11151e] hover:bg-[#171d29] border border-white/[0.12] text-xs font-semibold text-zinc-200 hover:text-white transition-all cursor-pointer whitespace-nowrap shrink-0 w-fit"
                >
                  ← Home
                </button>
              </div>
              <GlobalPresetsManager 
                globalPresets={globalPresets}
                setGlobalPresets={setGlobalPresets}
                customFonts={customFonts}
                isOwnerAccount={isOwnerEmail(firebaseUser?.email)}
              />
            </div>
          </section>
        )}

        {currentView === 'online-subs' && (
          <OnlineSubtitlesPage
            onImportSubtitleContent={importSubtitleTextAsProject}
            onBackHome={() => setCurrentView('home')}
          />
        )}

        {currentView === 'mkv-extractor' && (
          <MkvExtractorPage
            currentVideoFile={videoFile}
            onImportSubtitleContent={importSubtitleTextAsProject}
            onInstallFontFile={processFontFile}
            onNotify={appToast}
          />
        )}

        {currentView === 'downloads' && (
          <DownloadsPage
            items={urlDownloadsList}
            savingCacheId={savingDownloadCacheId}
            onOpenInEditor={async (item) => {
              let playable = item.url;
              if (Capacitor.isNativePlatform()) {
                if (item.status === 'completed' && item.localPath) {
                  playable = Capacitor.convertFileSrc(item.localPath);
                } else {
                  try {
                    const res = await NativeFullscreen.startUrlVideoCache({
                      url: item.url,
                      fileName: item.fileName,
                      cacheId: item.cacheId
                    });
                    if (res?.proxyUrl) playable = res.proxyUrl;
                  } catch {}
                }
              }
              setVideoUrl(playable);
              setVideoFile(null);
              setVideoFileName(item.fileName);
              setBufferedPercent(item.percent || 0);
              persistUrlCacheMeta({
                cacheId: item.cacheId,
                url: item.url,
                fileName: item.fileName,
                percent: item.percent,
                status: item.status === 'completed' ? 'completed' : 'downloading',
                localPath: item.localPath,
                expiresAt: item.expiresAt
              });
              setCurrentView('editor');
            }}
            onSaveToDevice={async (item) => {
              setSavingDownloadCacheId(item.cacheId);
              try {
                if (Capacitor.isNativePlatform() && item.localPath && item.status === 'completed') {
                  const res = await NativeFullscreen.saveCachedVideoToDownloads({
                    path: item.localPath,
                    fileName: item.fileName
                  });
                  if (!res?.cancelled) {
                    appToast(`Saved "${item.fileName}" to selected folder!`, 'success');
                  }
                } else {
                  const a = document.createElement('a');
                  a.href = item.url;
                  a.download = item.fileName;
                  a.target = '_blank';
                  a.rel = 'noopener noreferrer';
                  document.body.appendChild(a);
                  a.click();
                  document.body.removeChild(a);
                }
              } catch (err: any) {
                appToast(`Save failed: ${err?.message || 'Could not save video'}`, 'error');
              } finally {
                setSavingDownloadCacheId(null);
              }
            }}
            onResumeDownload={async (item) => {
              if (!Capacitor.isNativePlatform()) return;
              try {
                const res = await NativeFullscreen.startUrlVideoCache({
                  url: item.url,
                  fileName: item.fileName,
                  cacheId: item.cacheId
                });
                upsertUrlDownloadItem({
                  ...item,
                  status: res?.status === 'completed' ? 'completed' : 'downloading',
                  percent: typeof res?.percent === 'number' ? res.percent : item.percent,
                  localPath: res?.path || item.localPath,
                  proxyUrl: res?.proxyUrl || item.proxyUrl,
                  updatedAt: Date.now(),
                  expiresAt: Date.now() + 24 * 60 * 60 * 1000
                });
              } catch {}
            }}
            onDeleteDownload={(item) => {
              if (Capacitor.isNativePlatform() && item.localPath) {
                NativeFullscreen.deleteCachedUrlVideo({ path: item.localPath }).catch(() => {});
              }
              setUrlDownloadsList((prev) => {
                const next = prev.filter((x) => x.cacheId !== item.cacheId);
                try { localStorage.setItem('afx_url_downloads_list_v1', JSON.stringify(next)); } catch {}
                return next;
              });
              if (urlCacheMeta?.cacheId === item.cacheId) {
                persistUrlCacheMeta(null);
              }
              appToast(`Removed "${item.fileName}" from cache`, 'success');
            }}
          />
        )}

        {currentView === 'fonts' && (
          <FontManager 
            customFonts={customFonts}
            globalFontOverride={globalFontOverride}
            setGlobalFontOverride={setGlobalFontOverride}
            onUploadFontFile={processFontFile}
            onDeleteFont={async (font) => {
              setCustomFonts(prev => prev.filter(f => f !== font));
              try {
                await del(`font_${font}`);
              } catch (e) {
                console.error(e);
              }
            }}
          />
        )}

        {currentView === 'help-guide' && (
          <div className="relative z-10 flex flex-col gap-5 w-full mx-auto pb-14 px-1 sm:px-2 select-none">
            {/* Header Section */}
            <div className="afx-studio-card afx-studio-card-blue p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-[#0e1b33] text-[#60a5fa] border border-[#24467d]/80 rounded-[14px] flex items-center justify-center shadow-[0_0_22px_rgba(59,130,246,0.18)] shrink-0">
                  <HelpCircle className="w-5 h-5" strokeWidth={2.1} />
                </div>
                <div>
                  <h2 className="text-xl sm:text-2xl font-bold tracking-[-0.015em]">
                    <span className="home-title-shimmer-blue">Help &amp; Guide</span>
                  </h2>
                  <p className="text-xs sm:text-sm text-[#8b95a7] mt-0.5">AFX SUBS ke har feature aur options ko Hinglish me asani se samjhein.</p>
                </div>
              </div>
              <button 
                onClick={() => setCurrentView('home')} 
                className="flex items-center gap-2 bg-[#11151e] hover:bg-[#171d29] border border-white/[0.12] text-zinc-200 hover:text-white px-4 py-2 rounded-full transition-all font-semibold w-fit active:scale-95 cursor-pointer text-xs whitespace-nowrap shrink-0"
              >
                ← Back to Home
              </button>
            </div>

            {/* Search box and category filters */}
            <div className="afx-studio-panel p-4 sm:p-5 flex flex-col gap-4">
              <div className="relative">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#647084]" />
                <input 
                  type="text" 
                  value={helpSearch} 
                  onChange={(e) => setHelpSearch(e.target.value)} 
                  placeholder="Kya search karna hai? E.g., projects, custom font upload, shift time..." 
                  className="w-full afx-studio-input pl-10 pr-10 py-3 text-xs sm:text-sm"
                />
                {helpSearch && (
                  <button 
                    onClick={() => setHelpSearch('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8b95a7] hover:text-white p-1 rounded-full hover:bg-white/[0.06] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Quick filters */}
              <div className="flex flex-wrap gap-2 items-center">
                <span className="text-[11px] font-medium text-[#6f7a8e] mr-1">Filter:</span>
                {[
                  { id: 'all', label: 'Sabhi Options' },
                  { id: 'projects', label: 'Projects' },
                  { id: 'editor', label: 'Timeline & Preview' },
                  { id: 'styling', label: 'Fonts & Styles' },
                  { id: 'utilities', label: 'Bulk & Sync Tools' }
                ].map((cat) => {
                  const isActive = helpCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      onClick={() => setHelpCategory(cat.id as any)}
                      className={cn(
                        "text-xs font-medium px-3.5 py-1.5 rounded-full border transition-all duration-150 cursor-pointer select-none whitespace-nowrap",
                        isActive 
                          ? "bg-[#161c2b] text-white border-indigo-400/50 shadow-[0_0_16px_rgba(99,102,241,0.18)]" 
                          : "bg-[#070a10] text-[#8b95a7] border-white/[0.07] hover:text-white hover:border-white/[0.14]"
                      )}
                    >
                      {cat.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Dynamic Guide Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[
                {
                  id: 'projects',
                  title: 'Projects Dashboard',
                  category: 'projects',
                  kaam: 'Aapke saare subtitle work sessions ko organized, automatic save, aur backup export karne ke kaam aata hai. Local database storage me values real-time save hoti hain.',
                  taur: [
                    'Sidebar menu se "Projects" select karein, jisse saare saved projects samne aa jayenge.',
                    'Naya project start karne ke liye "New Project" par click karein ya dropzone dynamic template chun sakte hain.',
                    'Active dynamic cards par ek touch se Project safe rename, JSON backup database exports, aur simple delete options trigger kar sakte hain.',
                    'Apne regular project par direct tap karke timeline visual editor space load karein.'
                  ],
                  tags: ['project panel', 'backup save', 'workspace templates']
                },
                {
                  id: 'video',
                  title: 'Video / Audio Player Preview',
                  category: 'editor',
                  kaam: 'Media track timeline synchronisation ke sath subtitles live display look change aur testing karne ke kaam aata hai.',
                  taur: [
                    'Editor window header box section me "Load external Video/Audio" control open karein ya files drop karein.',
                    'Visual playback step actions, frame back, aur live play-pause keys se subtitle flows properly adjust karein.',
                    'Exact elapsed timelines, coordinates, aur sequence ranges matching accuracy thik karne se design aur pro lagne lagti hai.'
                  ],
                  tags: ['visual playback', 'media sync', 'timeline player', 'mp4 audio']
                },
                {
                  id: 'drag-subtitle',
                  title: 'Drag Subtitle (Reposition Subtitle)',
                  category: 'editor',
                  kaam: 'Subtitle text positions ko player video view screen layout par direct interactive mouse drag/touch se easily shift aur accurate coordinates set karne ke kaam aata hai.',
                  taur: [
                    'Sabse pehle kisi subtitle block select karein jisse wo screen layout me play content focus karein.',
                    'Visual editor player controls sub header row button "Drag Subtitle" par tap karke toggle position controller toggle windows on karein.',
                    'Target alignment box preview region hover select karke hold directly manually drag change positions movement pointer trigger coordinate alignment adjustments save changes.',
                    'Done tap close coordinates positions automatic register sequence list details values immediately updated.'
                  ],
                  tags: ['drag subtitle', 'position coordinate', 'reposition tools', 'font layout adjust']
                },
                {
                  id: 'editor-lines',
                  title: 'Subtitle Editing Sheets (Table Rows)',
                  category: 'editor',
                  kaam: 'Multiple tracks me continuous dialog strings structure aur subtitle timings change karne ke kaam aata hai.',
                  taur: [
                    'Table grid workspace me key tracks details items stacked format me show hoti hain.',
                    'Kisi specific segment line value active edit interface access lene ke liye pure line double check/click karein.',
                    'Visual trash bins control single segments delete options operate karte hain, aur '+' option naye subtitle lines block add karta hai.'
                  ],
                  tags: ['rows text editor', 'subtitles manage', 'delete row', 'duration entry']
                },
                {
                  id: 'styling-overlay',
                  title: 'Line Styling Overlay Menu',
                  category: 'styling',
                  kaam: 'Individual rows dialog texts formatting settings set karne ke kaam aata hai visual premium styling properties modify karne ke liye.',
                  taur: [
                    'Edit icons buttons click karein custom row elements ke popup modal overlay load karne ke liye.',
                    'Colors picker panels configure key font fill shadow backgrounds sets dynamic outlines borders width slider controls adjust karein.',
                    'Continuous scales adjustments custom position placement pointers update indicators directly manage karein.',
                    'Confirm modifications saved check click to execute automatic updating configurations line sequence.'
                  ],
                  tags: ['color presets', 'glow opacity', 'shadow depth', 'border stroke']
                },
                {
                  id: 'global-presets',
                  title: 'Style & Texts / Global Presets Manager',
                  category: 'styling',
                  kaam: 'Curated creative gradients look neon lines structure, aesthetic designs instant bulk map operations apply karne ke kaam aata hai.',
                  taur: [
                    'Global menu indicators "Style & Texts" page load choose karein.',
                    'Pre-constructed premium glowing visual styles catalog displays review karein.',
                    'Selected layout parameters design choices check trigger single tap configuration override map rules execute karne ke liye.',
                    'Styles custom adjustments properties templates presets database directly operate karein.'
                  ],
                  tags: ['gradient layout', 'typography presets', 'aesthetic neon styling']
                },
                {
                  id: 'fonts-manager',
                  title: 'Font Manager File Dropzone',
                  category: 'styling',
                  kaam: 'Custom creative decorative files (.ttf, .otf formatting) safe registry save active load references apply karne ke liye.',
                  taur: [
                    'Navigational workspace panel se "Font Manager" page click karein.',
                    'Drop region screen area me personal files local paths file select choose drag and drop select drop operations confirm karein.',
                    'Custom fonts register list structures lists successfully upload state panels parameters check check.',
                    'Styling customization interfaces options dropdown selection select indicators fonts switch operate karein.'
                  ],
                  tags: ['ttf custom fonts', 'otf dropzone', 'dynamic font register']
                },
                {
                  id: 'time-shifter',
                  title: 'Time Shift timing alignment operator',
                  category: 'utilities',
                  kaam: 'Subtitles delayed frames synchronization timings gap (+ / - direction rules) easy batch shift adjust rules apply karne ke kaam aata hai.',
                  taur: [
                    'Visual editing tools top controls action section sub header utility button "Time Shift" select choose.',
                    'Timings details fill check karein (positive to push delay timing, negative minus parameters to draw early displays).',
                    'Aap sabhi tracks rows choose customize selective line items target details dropdown configure options execute kar sakte hain.',
                    'Tap "Apply Shift Time" to fast forward subtitle sync settings instantaneously.'
                  ],
                  tags: ['timing shift', 'sync tuner', 'delay adjuster', 'ranges precision']
                },
                {
                  id: 'treplace',
                  title: 'TReplace Massive Cleaner',
                  category: 'utilities',
                  kaam: 'Pure script contents lines list typos aur spelling formatting problems single replacement click execute checks mapping variables badalne ke kaam aata hai.',
                  taur: [
                    'Editor navigation control panel options "TReplace / Find" option choose tap execute.',
                    'Search matching word indicators key entries field inputs apply, replacement desired strings lines specify.',
                    'Submit confirm updates parameters execute custom matches auto-replacement scripts results refresh instantly.'
                  ],
                  tags: ['bulk search replace', 'letters cleaner', 'spell healer']
                },
                {
                  id: 'batch-editor',
                  title: 'Batch Action Processor Utility',
                  category: 'utilities',
                  kaam: 'Massive string rules changes automated case transformations bracket removals spacing clean bounds adjustments execute karne ke kaam aata hai.',
                  taur: [
                    'Visual panels toolbar indicators upper row "Batch Actions" check execute click.',
                    'Options dropdown checks: converting layout inputs into (UPPERCASE, lowercase, Title Cases), cleanup brackets symbols.',
                    'Select operation apply verification parameters complete automatic list updates results saves properly.'
                  ],
                  tags: ['caps converters', 'brackets stripper', 'bulk formatting checks']
                }
              ].filter(item => {
                const matchesQuery = helpSearch === '' || 
                  item.title.toLowerCase().includes(helpSearch.toLowerCase()) ||
                  item.kaam.toLowerCase().includes(helpSearch.toLowerCase()) ||
                  item.taur.some(step => step.toLowerCase().includes(helpSearch.toLowerCase())) ||
                  item.tags.some(tag => tag.toLowerCase().includes(helpSearch.toLowerCase()));
                
                const matchesCat = helpCategory === 'all' || item.category === helpCategory;
                return matchesQuery && matchesCat;
              }).map((item, idx) => {
                // Dynamic Icon selection
                let helpIcon = <HelpCircle className="w-5 h-5 text-indigo-400" />;
                if (item.category === 'projects') helpIcon = <Folder className="w-5 h-5 text-amber-400" />;
                if (item.category === 'editor') helpIcon = <Edit2 className="w-5 h-5 text-blue-400" />;
                if (item.category === 'styling') helpIcon = <Type className="w-5 h-5 text-emerald-400" />;
                if (item.category === 'utilities') helpIcon = <Activity className="w-5 h-5 text-pink-400" />;

                return (
                  <motion.div 
                    key={item.id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.28, delay: Math.min(idx * 0.035, 0.3), ease: [0.16, 1, 0.3, 1] }}
                    className={cn(
                      "afx-studio-card p-4 sm:p-6 group flex flex-col gap-3.5 sm:gap-4",
                      item.category === 'projects' && "afx-studio-card-amber",
                      item.category === 'editor' && "afx-studio-card-blue",
                      item.category === 'styling' && "afx-studio-card-emerald",
                      item.category === 'utilities' && "afx-studio-card-violet"
                    )}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div className={cn(
                          "w-10 h-10 rounded-[12px] border flex items-center justify-center shrink-0",
                          item.category === 'projects' && "bg-[#221a0d] border-amber-500/35",
                          item.category === 'editor' && "bg-[#0e1b33] border-[#24467d]/80",
                          item.category === 'styling' && "bg-[#0a221e] border-[#1a5d4a]/80",
                          item.category === 'utilities' && "bg-[#17112e] border-[#4c328a]/80"
                        )}>
                          {helpIcon}
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-[16px] font-bold text-white tracking-[-0.01em] truncate">{item.title}</h3>
                          <span className="text-[11px] font-medium text-[#7e8a9f] capitalize">{item.category}</span>
                        </div>
                      </div>
                    </div>

                    {/* Description */}
                    <div className="space-y-1">
                      <span className="text-[10px] font-semibold text-[#6f7a8e] uppercase tracking-[0.14em] block">Kis kaam aata hai</span>
                      <p className="text-[13px] text-[#c7d0dd] leading-[1.6]">{item.kaam}</p>
                    </div>

                    {/* Steps */}
                    <div className="space-y-2.5 pt-3.5 border-t border-white/[0.06] flex-1">
                      <span className="text-[10px] font-semibold text-[#6f7a8e] uppercase tracking-[0.14em] block">Kaise use karein</span>
                      <ul className="space-y-2.5">
                        {item.taur.map((step, sIdx) => (
                          <li key={sIdx} className="flex gap-2.5 items-start text-[12.5px] text-[#a7b1c2] leading-[1.55]">
                            <span className="font-mono tabular-nums text-[10px] font-semibold text-indigo-300 bg-[#12172b] w-5 h-5 rounded-md flex items-center justify-center shrink-0 border border-indigo-400/25 mt-0.5 select-none">
                              {sIdx + 1}
                            </span>
                            <span className="flex-1">{step}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Subtle plain-text keywords */}
                    <p className="text-[11px] text-[#647084] pt-1">
                      {item.tags.join(' · ')}
                    </p>
                  </motion.div>
                );
              })}
            </div>

            {/* If no matches are found in search filter */}
            {[
              { id: 'projects', title: 'Projects Dashboard', category: 'projects', kaam: '', taur: [], tags: [] }
            ].filter(item => {
              const matchesQuery = helpSearch === '' || item.title.toLowerCase().includes(helpSearch.toLowerCase());
              return matchesQuery;
            }).length === 0 && (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="afx-studio-panel flex flex-col items-center justify-center py-16 text-center"
              >
                <div className="w-12 h-12 rounded-2xl bg-white/[0.04] border border-white/[0.08] flex items-center justify-center mb-3">
                  <HelpCircle className="w-5 h-5 text-[#6f7a8e]" />
                </div>
                <h4 className="text-sm font-semibold text-white">Koi matching options nahi mile</h4>
                <p className="text-xs text-[#8b95a7] mt-1">Alag keyword try karein ya group filter change karein.</p>
              </motion.div>
            )}

            {/* SUBBING TUTORIALS */}
            <div className="afx-studio-card afx-studio-card-violet p-4 sm:p-6 mt-2">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/[0.07] pb-4 mb-5">
                <div className="flex items-center gap-3.5">
                  <div className="w-11 h-11 rounded-[13px] bg-[#17112e] border border-[#4c328a]/80 flex items-center justify-center text-[#a78bfa] shrink-0">
                    <Sparkles className="w-5 h-5" strokeWidth={2} />
                  </div>
                  <div>
                    <h3 className="text-[17px] font-bold tracking-[-0.015em]">
                      <span className="home-title-shimmer-violet">Premium Subbing Tutorials</span>
                    </h3>
                    <p className="text-xs text-[#8b95a7] mt-0.5">Platinum aur Ultra users ke liye exclusive guides</p>
                  </div>
                </div>
                <span className="text-[11px] font-semibold text-violet-300">
                  {['PLATINUM', 'ULTRA'].includes(effectivePlan) ? 'Unlocked' : 'Locked'}
                </span>
              </div>

              {!['PLATINUM', 'ULTRA'].includes(effectivePlan) ? (
                <div className="text-center py-6">
                  <p className="text-sm text-[#a7b1c2] leading-relaxed max-w-lg mx-auto">
                    Aapke active plan (<strong className="text-white">{effectivePlan}</strong>) par is section ka access nahi hai. Subbing Tutorials unlock karne ke liye <strong className="text-white">PLATINUM</strong> ya <strong className="text-white">ULTRA</strong> par upgrade karein.
                  </p>
                  <button 
                    onClick={() => setIsBillingOpen(true)}
                    className="mt-5 px-6 py-2.5 bg-[#151a28] hover:bg-[#1c2336] text-white font-semibold text-xs rounded-full transition-all cursor-pointer active:scale-95 border border-indigo-400/35 hover:border-indigo-400/60"
                  >
                    Upgrade Now &amp; Unlock
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="bg-[#070a10] border border-white/[0.06] p-4 rounded-2xl hover:border-violet-400/35 transition-colors">
                    <span className="text-[10px] font-semibold text-violet-300 uppercase tracking-[0.14em] block mb-1">Part 1 · Timing</span>
                    <h4 className="text-sm font-semibold text-white mb-1.5">Word-By-Word Timing Tricks</h4>
                    <p className="text-xs text-[#8b95a7] leading-relaxed">
                      Audio speed control aur waveform ki help se millisecond precision adjust karne ke pro tarike.
                    </p>
                  </div>

                  <div className="bg-[#070a10] border border-white/[0.06] p-4 rounded-2xl hover:border-pink-400/35 transition-colors">
                    <span className="text-[10px] font-semibold text-pink-300 uppercase tracking-[0.14em] block mb-1">Part 2 · Karaoke</span>
                    <h4 className="text-sm font-semibold text-white mb-1.5">Custom Karaoke &amp; K-Effects</h4>
                    <p className="text-xs text-[#8b95a7] leading-relaxed">
                      Inline <span className="font-mono text-zinc-300">\k</span> tags se smooth color-wave subtitle animations banayein.
                    </p>
                  </div>

                  <div className="bg-[#070a10] border border-white/[0.06] p-4 rounded-2xl hover:border-cyan-400/35 transition-colors">
                    <span className="text-[10px] font-semibold text-cyan-300 uppercase tracking-[0.14em] block mb-1">Part 3 · Export</span>
                    <h4 className="text-sm font-semibold text-white mb-1.5">Professional Hardcoding Secrets</h4>
                    <p className="text-xs text-[#8b95a7] leading-relaxed">
                      High-resolution HD aur 4K output compile karne ke liye clean FFmpeg workflows.
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* ULTRA USERS EXCLUSIVE FEATURE MANAGER */}
            <div className="afx-studio-card afx-studio-card-cyan p-4 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/[0.07] pb-4 mb-5">
                <div className="flex items-center gap-3.5">
                  <div className="w-11 h-11 rounded-[13px] bg-[#0a202b] border border-cyan-500/40 flex items-center justify-center text-cyan-300 shrink-0">
                    <Zap className="w-5 h-5" strokeWidth={2} />
                  </div>
                  <div>
                    <h3 className="text-[17px] font-bold tracking-[-0.015em] text-white">Ultra Custom Feature Requests</h3>
                    <p className="text-xs text-[#8b95a7] mt-0.5">Ultra members 3 naye custom features queue me add kar sakte hain.</p>
                  </div>
                </div>
                <span className="text-[11px] font-semibold text-cyan-300">
                  {effectivePlan === 'ULTRA' ? 'Unlocked' : 'Ultra Only'}
                </span>
              </div>

              {effectivePlan !== 'ULTRA' ? (
                <div className="text-center py-6">
                  <p className="text-sm text-[#a7b1c2] leading-relaxed max-w-lg mx-auto">
                    Keval <strong className="text-white">ULTRA</strong> users is portal se seedha developer queue me 3 custom features submit kar sakte hain.
                  </p>
                  <button 
                    onClick={() => setIsBillingOpen(true)}
                    className="mt-5 px-6 py-2.5 bg-[#111926] hover:bg-[#162235] text-cyan-200 font-semibold text-xs rounded-full transition-all cursor-pointer active:scale-95 border border-cyan-400/35 hover:border-cyan-400/60"
                  >
                    Upgrade to Ultra
                  </button>
                </div>
              ) : (
                <div className="flex flex-col gap-4">
                  <p className="text-xs text-[#b6c0cf] leading-relaxed bg-[#070a10] border border-white/[0.06] p-3.5 rounded-xl">
                    Aap direct development queue me <strong className="text-white">3 Custom Features</strong> add kar sakte hain. Niche describe karke submit karein:
                  </p>

                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <input 
                      type="text"
                      id="txt-new-ultra-feature"
                      placeholder="E.g., Custom font dynamic slider, auto sync helper..."
                      className="flex-1 afx-studio-input px-4 h-11 text-xs sm:text-sm"
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          const val = (e.currentTarget as HTMLInputElement).value.trim();
                          if (val) {
                            handleAddUltraFeature(val);
                            (e.currentTarget as HTMLInputElement).value = '';
                          }
                        }
                      }}
                    />
                    <button 
                      onClick={() => {
                        const el = document.getElementById('txt-new-ultra-feature') as HTMLInputElement;
                        const val = el?.value.trim();
                        if (val) {
                          handleAddUltraFeature(val);
                          el.value = '';
                        }
                      }}
                      className="h-11 px-5 bg-[#111926] hover:bg-[#172336] border border-cyan-400/40 text-cyan-200 font-semibold text-xs rounded-xl transition-all cursor-pointer whitespace-nowrap shrink-0"
                    >
                      Request Feature
                    </button>
                  </div>

                  {/* List of current features */}
                  <div className="mt-1 space-y-2">
                    <h4 className="text-[11px] font-semibold text-cyan-300 font-mono tabular-nums">Submitted Features ({ultraFeatures.length}/3)</h4>
                    {ultraFeatures.length === 0 ? (
                      <p className="text-xs text-[#6f7a8e]">Abhi koi feature request submit nahi hai.</p>
                    ) : (
                      <div className="grid grid-cols-1 gap-2">
                        {ultraFeatures.map((ft, idx) => (
                          <div key={idx} className="flex items-center justify-between bg-[#070a10] border border-white/[0.06] p-3 rounded-xl hover:border-white/[0.12] transition-all">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span className="w-6 h-6 rounded-lg bg-[#0a202b] border border-cyan-500/30 text-cyan-300 text-[11px] font-mono font-semibold flex items-center justify-center shrink-0">
                                {idx + 1}
                              </span>
                              <span className="text-xs text-white font-medium truncate">{ft}</span>
                            </div>
                            <button 
                              onClick={() => handleRemoveUltraFeature(idx)}
                              className="text-xs text-rose-300 hover:text-rose-200 bg-rose-500/10 hover:bg-rose-500/20 px-3 py-1 rounded-lg border border-rose-500/20 transition-all cursor-pointer shrink-0 whitespace-nowrap"
                            >
                              Discard
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* HELP ADMIN Telegram Redirect Button */}
            <div className="flex justify-center mt-4 pt-6 border-t border-white/[0.07]">
              <a 
                href="https://t.me/+x6mCXS58rB5jNzA1" 
                target="_blank" 
                referrerPolicy="no-referrer"
                id="btn-help-admin"
                className="relative overflow-hidden group flex items-center gap-2.5 bg-[#11151e] hover:bg-[#171d29] text-white font-semibold text-xs sm:text-sm px-8 py-3.5 rounded-full border border-white/[0.15] hover:border-indigo-400/50 shadow-[0_10px_30px_rgba(0,0,0,0.45)] active:scale-95 transition-all cursor-pointer"
              >
                <span className="pointer-events-none absolute inset-0 w-1/2 bg-gradient-to-r from-transparent via-white/[0.12] to-transparent home-btn-auto-sheen" />
                <span className="relative home-text-shimmer-white">Contact Help Admin</span>
              </a>
            </div>
          </div>
        )}

        {currentView === 'premium-plan' && (
          <div className="relative z-10 flex flex-col gap-5 w-full mx-auto pb-14 px-1 sm:px-2 select-none">
            {/* Header Section */}
            <div className="afx-studio-card afx-studio-card-amber p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-[#241b0a] text-amber-300 border border-amber-500/40 rounded-[14px] flex items-center justify-center shadow-[0_0_22px_rgba(245,158,11,0.18)] shrink-0">
                  <Crown className="w-5 h-5" strokeWidth={2.1} />
                </div>
                <div>
                  <h2 className="text-xl sm:text-2xl font-bold tracking-[-0.015em]">
                    <span className="home-text-shimmer-white">Premium Membership</span>
                  </h2>
                  <p className="text-xs sm:text-sm text-[#8b95a7] mt-0.5">AFX SUBS ko aur tezi aur zyada limits ke sath scale karein.</p>
                </div>
              </div>
              <button 
                onClick={() => setCurrentView('home')} 
                className="flex items-center gap-2 bg-[#11151e] hover:bg-[#171d29] border border-white/[0.12] text-zinc-200 hover:text-white px-4 py-2 rounded-full transition-all font-semibold w-fit active:scale-95 cursor-pointer text-xs whitespace-nowrap shrink-0"
              >
                ← Back to Home
              </button>
            </div>

            {/* Active User Subscription Status Card */}
            <div className="afx-studio-card afx-studio-card-violet p-4 sm:p-6">
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="flex items-center gap-4 w-full sm:w-auto text-left">
                  {firebaseUser?.photoURL ? (
                    <img 
                      src={firebaseUser.photoURL} 
                      referrerPolicy="no-referrer"
                      alt="User Avatar" 
                      className="w-14 h-14 rounded-2xl object-cover border border-white/[0.14]"
                    />
                  ) : (
                    <div className="w-14 h-14 rounded-2xl bg-[#17112e] border border-[#4c328a]/80 flex items-center justify-center text-white font-bold text-lg shrink-0">
                      {firebaseUser?.email?.[0].toUpperCase() || 'U'}
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-base font-bold text-white truncate">{firebaseUser?.displayName || 'AFX Subscriber'}</h3>
                      <span className={cn(
                        "text-[11px] font-medium",
                        isOwnerEmail(firebaseUser?.email) ? "text-rose-300" : "text-violet-300"
                      )}>
                        · {isOwnerEmail(firebaseUser?.email) ? 'Owner / Admin' : 'Subscriber'}
                      </span>
                    </div>
                    <p className="text-xs text-[#98a2b3]">{firebaseUser?.email || 'Logged in via Google'}</p>
                    <p className="text-[11px] text-[#6f7a8e] font-mono mt-1 select-all hover:text-white transition-colors cursor-pointer text-left">
                      UID: <span className="text-[#a78bfa]">{firebaseUser?.uid || 'Not Signed In'}</span>
                    </p>
                  </div>
                </div>

                <div className="bg-[#070a10] border border-white/[0.07] px-5 py-3.5 rounded-2xl flex flex-col items-center sm:items-end text-center sm:text-right shrink-0 min-w-[180px]">
                  <span className="text-[11px] font-medium text-[#6f7a8e]">Active Plan</span>
                  <span className="text-xl font-bold text-white tracking-tight uppercase font-mono mt-0.5">{effectivePlan}</span>
                  {userProfile?.planUpdatedAt && (
                    <span className="text-[11px] text-[#818cf8] mt-1 font-medium tabular-nums">
                      Synced {new Date(userProfile.planUpdatedAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Plans List bento grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              {[
                {
                  id: 'FREE',
                  name: 'Free Tracker',
                  price: '₹0',
                  period: 'lifetime',
                  color: 'from-zinc-500 to-slate-600',
                  accent: 'text-zinc-400 border-zinc-500/20 bg-zinc-500/5',
                  desc: 'Bina kisi charge ke basic subbing tools use karein.',
                  features: [
                    'Daily 1 Project Add limit',
                    'Standard Custom Preset Saving',
                    'Raw ASS/SRT Format Exporter',
                    'Standard Render Engine'
                  ]
                },
                {
                  id: 'SILVER',
                  name: 'Silver Active',
                  price: '₹19',
                  period: 'MONTH',
                  color: 'from-slate-400 to-slate-200',
                  accent: 'text-zinc-300 border-slate-400/20 bg-slate-400/5',
                  desc: 'Hobbyist creators ke liye best aur affordable subscription choice.',
                  features: [
                    'Daily 3 Projects Add limit',
                    'Unlimited Preset saving slots',
                    'No Intrusive Watermarks',
                    'Priority Subtitle Processing'
                  ]
                },
                {
                  id: 'GOLD',
                  name: 'Gold Creator',
                  price: '₹39',
                  period: 'MONTH',
                  color: 'from-amber-400 to-yellow-500',
                  accent: 'text-amber-400 border-amber-500/20 bg-amber-500/5',
                  desc: 'Super popular choice high speed styling creators ke liye.',
                  features: [
                    'Daily 12 Projects Add limit',
                    'Advanced Formatting Presets',
                    'Automatic cloud synced storage',
                    'High-speed video rendering support'
                  ],
                  popular: true
                },
                {
                  id: 'PLATINUM',
                  name: 'Platinum Pro',
                  price: '₹69',
                  period: 'MONTH',
                  color: 'from-cyan-400 to-blue-500',
                  accent: 'text-cyan-400 border-cyan-500/20 bg-cyan-500/5',
                  desc: 'Professional designers ke liye direct subbing guides ke sath specialized.',
                  features: [
                    'Daily 50 Projects Add limit',
                    '🎓 Subbing Tutorials unlocked!',
                    'Ultra 4K Resolution support',
                    'All standard features included',
                    'Custom workspace layouts'
                  ]
                },
                {
                  id: 'ULTRA',
                  name: 'Ultra Lifetime',
                  price: '₹299',
                  period: 'lifetime',
                  color: 'from-purple-500 via-pink-400 to-rose-500',
                  accent: 'text-purple-400 border-purple-500/20 bg-purple-500/5',
                  desc: 'Complete supreme pack! Zero limitations and direct developer connect.',
                  features: [
                    'Unlimited Daily Project Actions',
                    '⚡ New Updates Fast milega',
                    '🛠️ Direct Admin Support',
                    '🎓 Subbing Tutorials unlocked!',
                    '✨ Can requesting 3 Custom Features'
                  ]
                }
              ].map((p) => {
                const isActive = effectivePlan === p.id;
                return (
                  <div
                    key={p.id}
                    className={cn(
                      "afx-studio-card flex flex-col p-4 sm:p-5 gap-3.5 sm:gap-4",
                      p.id === 'GOLD' && "afx-studio-card-amber",
                      p.id === 'PLATINUM' && "afx-studio-card-cyan",
                      p.id === 'ULTRA' && "afx-studio-card-violet",
                      isActive 
                        ? "border-indigo-400/55 bg-[#0e121e] shadow-[0_12px_44px_rgba(99,102,241,0.16)]" 
                        : p.popular 
                          ? "border-amber-500/35 hover:border-amber-400/55" 
                          : "hover:border-white/[0.15]"
                    )}
                  >
                    <div className="flex-1 flex flex-col gap-4">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-[#c7d0dd] flex items-center gap-1.5">
                            {p.id === 'ULTRA' && <Crown className="w-3.5 h-3.5 text-violet-300" />}
                            {p.id === 'PLATINUM' && <Sparkles className="w-3.5 h-3.5 text-cyan-300" />}
                            {p.name}
                          </span>
                          {p.popular && (
                            <span className="text-[10px] font-semibold text-amber-300">Popular</span>
                          )}
                        </div>
                        <div className="flex items-baseline gap-1.5 mt-3">
                          <span className="text-2xl font-bold text-white tabular-nums">{p.price}</span>
                          <span className="text-[11px] text-[#6f7a8e] font-medium lowercase">/{p.period}</span>
                        </div>
                        <p className="text-xs text-[#8b95a7] leading-relaxed mt-2 min-h-[44px] text-left">
                          {p.desc}
                        </p>
                      </div>

                      <div className="h-px bg-white/[0.06]" />

                      {/* Features list */}
                      <ul className="flex-1 flex flex-col gap-2.5">
                        {p.features.map((f, i) => (
                          <li key={i} className="flex items-start gap-2 text-xs text-[#c7d0dd] leading-relaxed text-left">
                            <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                            <span>{f}</span>
                          </li>
                        ))}
                      </ul>

                      <div className="pt-2">
                        {isActive ? (
                          <div className="w-full py-2.5 text-center bg-[#151a28] text-indigo-200 border border-indigo-400/35 rounded-xl text-xs font-semibold select-none">
                            Current Plan
                          </div>
                        ) : (
                          <div className="w-full py-2.5 text-center bg-white/[0.03] text-[#8b95a7] border border-white/[0.06] rounded-xl text-xs font-medium select-none">
                            {p.id === 'FREE' ? 'Included' : 'Available'}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Guide to Upgrade Form & Admin action hub */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mt-1">
              {/* Instructions on how to unlock */}
              <div className="afx-studio-card afx-studio-card-violet p-4 sm:p-6 flex flex-col gap-4 sm:gap-5 text-left">
                <div className="flex items-center gap-3.5">
                  <div className="w-11 h-11 rounded-[13px] bg-[#17112e] border border-[#4c328a]/80 flex items-center justify-center text-[#a78bfa] shrink-0">
                    <Shield className="w-5 h-5" strokeWidth={2} />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-white tracking-tight">Kaise Upgrade Karein?</h3>
                    <p className="text-xs text-[#8b95a7] mt-0.5">Safe &amp; verified manual activation flow</p>
                  </div>
                </div>

                <p className="text-[13px] text-[#a7b1c2] leading-relaxed">
                  Security guidelines ke hisab se plan change admin verification ke baad activate hota hai:
                </p>

                <div className="space-y-4">
                  {[
                    {
                      no: 1,
                      shbd: 'UID Key Copy Karein',
                      kaam: 'Upar profile card se apna unique UID copy karein.'
                    },
                    {
                      no: 2,
                      shbd: 'Owner / Admin se Contact Karein',
                      kaam: 'Side form se Mail ya WhatsApp link bhej kar UID aur payment screenshot share karein.'
                    },
                    {
                      no: 3,
                      shbd: 'Instant Sync & Activation',
                      kaam: 'Approval ke turant baad aapka plan live update ho jayega.'
                    }
                  ].map((st) => (
                    <div key={st.no} className="flex gap-3 items-start text-xs leading-relaxed text-left">
                      <span className="text-[11px] font-mono font-semibold text-violet-300 bg-[#17112e] w-6 h-6 rounded-lg flex items-center justify-center shrink-0 border border-[#4c328a]/60 select-none">
                        {st.no}
                      </span>
                      <div className="flex-1">
                        <strong className="text-white block font-semibold text-[13px] mb-0.5">{st.shbd}</strong>
                        <span className="text-[#8b95a7]">{st.kaam}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Inquiry Form */}
              <div className="afx-studio-card afx-studio-card-amber p-4 sm:p-6 flex flex-col gap-4 sm:gap-5 text-left">
                <div className="flex items-center gap-3.5">
                  <div className="w-11 h-11 rounded-[13px] bg-[#241b0a] border border-amber-500/40 flex items-center justify-center text-amber-300 shrink-0">
                    <UserIcon className="w-5 h-5" strokeWidth={2} />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-white tracking-tight">Upgrade Inquiry</h3>
                    <p className="text-xs text-[#8b95a7] mt-0.5">Auto-generate Mail ya WhatsApp request</p>
                  </div>
                </div>

                <div className="flex flex-col gap-4 flex-1">
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-[#98a2b3] block">
                      Your Name
                    </label>
                    <input 
                      type="text"
                      id="txt-upgrade-username"
                      placeholder="E.g. Mohan Das"
                      className="w-full afx-studio-input px-4 py-2.5 text-xs sm:text-sm"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-[#98a2b3] block">
                      Select Plan
                    </label>
                    <select
                      id="sel-upgrade-planChoice" 
                      className="w-full afx-studio-input px-4 py-2.5 text-xs sm:text-sm cursor-pointer"
                    >
                      <option value="SILVER ACTIVE (₹19/month)">SILVER ACTIVE (₹19/month)</option>
                      <option value="GOLD CREATOR (₹39/month)">GOLD CREATOR (₹39/month)</option>
                      <option value="PLATINUM PRO (₹69/month)">PLATINUM PRO (₹69/month)</option>
                      <option value="ULTRA LIFETIME (₹299/lifetime)">ULTRA LIFETIME (₹299/lifetime)</option>
                    </select>
                  </div>

                  <div className="mt-auto pt-3 flex flex-col sm:flex-row gap-2.5">
                    <button
                      onClick={() => {
                        const nameEl = document.getElementById('txt-upgrade-username') as HTMLInputElement;
                        const planEl = document.getElementById('sel-upgrade-planChoice') as HTMLSelectElement;
                        const name = nameEl?.value.trim() || 'AFX Subscriber';
                        const plan = planEl?.value || 'SILVER ACTIVE';
                        const email = firebaseUser?.email || 'N/A';
                        const uid = firebaseUser?.uid || 'N/A';
                        
                        const subject = encodeURIComponent(`AFX SUBS Membership Upgrade Request: ${plan}`);
                        const body = encodeURIComponent(
                          `Hello Admin,\n\nMera naam ${name} hai aur main AFX SUBS app me "${plan}" plan purchase karne ka ichuk hoon.\n\nMere register credentials niche diye gaye hain:\n- Email id: ${email}\n- Unique UID Key: ${uid}\n\nKripya verification rules ke anusaar confirmation status respond karein.\n\nThank you!`
                        );
                        window.location.href = `mailto:radhamadhav9874@gmail.com?subject=${subject}&body=${body}`;
                      }}
                      className="flex-1 bg-[#241b0a] hover:bg-[#33260e] text-amber-200 font-semibold text-xs py-3 rounded-xl transition-all active:scale-95 text-center flex items-center justify-center gap-2 cursor-pointer border border-amber-500/35"
                    >
                      <CreditCard className="w-4 h-4" /> Send Mail
                    </button>

                    <button
                      onClick={() => {
                        const nameEl = document.getElementById('txt-upgrade-username') as HTMLInputElement;
                        const planEl = document.getElementById('sel-upgrade-planChoice') as HTMLSelectElement;
                        const name = nameEl?.value.trim() || 'AFX Subscriber';
                        const plan = planEl?.value || 'SILVER ACTIVE';
                        const email = firebaseUser?.email || 'N/A';
                        const uid = firebaseUser?.uid || 'N/A';
                        
                        const msg = encodeURIComponent(
                          `*AFX SUBS UPGRADE REQUEST*\n\n*Naam:* ${name}\n*Plan Chahiye:* ${plan}\n*Email ID:* ${email}\n*UID Key:* ${uid}\n\nKripya approval checks checks verify karein!`
                        );
                        window.open(`https://wa.me/919903332029?text=${msg}`, '_blank', 'noopener,noreferrer');
                      }}
                      className="flex-1 bg-[#0a221e] hover:bg-[#0f332c] text-emerald-200 font-semibold text-xs py-3 rounded-xl transition-all active:scale-95 text-center flex items-center justify-center gap-2 cursor-pointer border border-[#1a5d4a]/80"
                    >
                      <Zap className="w-4 h-4" /> WhatsApp
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* OWNER-ONLY ADMIN CONSOLE LAUNCHER */}
            {isOwnerEmail(firebaseUser?.email) && (
              <div className="afx-studio-card afx-studio-card-violet p-4 sm:p-6 mt-2 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4 text-left select-none">
                <div className="flex items-center gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-purple-500/15 border border-purple-500/30 flex items-center justify-center text-purple-300 shrink-0">
                    <Shield className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm sm:text-base font-bold text-white tracking-tight">
                      Owner Admin Console
                    </h3>
                    <p className="text-xs text-zinc-400 mt-0.5">
                      Login roster dekhein, kisi bhi Gmail user ka plan turant change karein aur live activity monitor karein.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsAdminConsoleOpen(true)}
                  className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer shrink-0 flex items-center gap-2"
                >
                  <Shield className="w-4 h-4" />
                  Open Admin Console
                </button>
              </div>
            )}

            {/* PREMIUM BUY HUB / DIRECT TELEGRAM LINK */}
            <motion.div 
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="afx-studio-card afx-studio-card-violet p-4 sm:p-6 mt-2 text-left select-none"
            >
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-white/[0.07] pb-4 mb-5">
                <div className="flex items-center gap-3.5">
                  <div className="w-11 h-11 rounded-[13px] bg-[#17112e] border border-[#4c328a]/80 flex items-center justify-center text-[#a78bfa] shrink-0">
                    <Crown className="w-5 h-5" strokeWidth={2} />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-white tracking-tight">Premium Plan Kaise Buy Karein?</h3>
                    <p className="text-xs text-[#8b95a7] mt-0.5">Verified Telegram direct desk se fast activation</p>
                  </div>
                </div>
                <span className="text-[11px] font-semibold text-violet-300">
                  Direct Desk
                </span>
              </div>

              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-5">
                <div className="text-[13px] text-[#c7d0dd] leading-relaxed max-w-xl">
                  <p>Premium plan activation bohot simple hai:</p>
                  <ul className="list-disc pl-5 mt-2 space-y-1.5 text-[#98a2b3] text-xs">
                    <li>Apna plan select karein (Silver, Gold, Platinum ya Ultra).</li>
                    <li>Upar profile card se apni unique <strong className="text-violet-300">UID Key</strong> copy karein.</li>
                    <li>Telegram button par tap karke apni details send karein.</li>
                    <li>Admin verification ke baad account turant upgrade ho jayega.</li>
                  </ul>
                </div>
                
                <button 
                  onClick={() => { 
                    const uid = firebaseUser?.uid || 'N/A';
                    const email = firebaseUser?.email || 'N/A';
                    const msg = encodeURIComponent(
                      `Hello Admin, main Premium buy karna chahta hoon.\n\nDetail:\n- Email ID: ${email}\n- UID Key: ${uid}`
                    );
                    window.open(`https://t.me/Nika_MYBoy?text=${msg}`, '_blank', 'noopener,noreferrer'); 
                  }}
                  className="w-full md:w-auto px-6 py-3.5 bg-gradient-to-r from-purple-600 via-pink-600 to-amber-600 hover:from-purple-500 hover:via-pink-500 hover:to-amber-500 text-white font-extrabold text-xs sm:text-sm uppercase tracking-widest rounded-xl transition-all shadow-md active:scale-95 cursor-pointer shrink-0 border border-white/10"
                >
                  PREMIUM BUY SEND SMS OWNER ⚡
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </main>
      )}

      {/* Editor Overlay */}
      <AnimatePresence>
        {editingIndex !== null && showTextEditor && !isGeometryModalOpen && subtitles[editingIndex] && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-x-0 bottom-0 z-[100] bg-black/80 backdrop-blur-sm pointer-events-auto flex items-end sm:items-center justify-center p-0 sm:p-4"
          >
            <motion.div 
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="w-full max-w-3xl bg-[#0b0e14]/95 backdrop-blur-xl rounded-t-2xl sm:rounded-[22px] border-t sm:border border-white/[0.08] shadow-[0_24px_80px_rgba(0,0,0,0.72)] overflow-hidden max-h-[78dvh] sm:max-h-[70vh] pb-[env(safe-area-inset-bottom)] flex flex-col pointer-events-auto"
            >
              <div className="px-3.5 py-2.5 border-b border-white/[0.08] flex items-center justify-between bg-[#090c12] sticky top-0 z-10 backdrop-blur-md">
                <div className="flex items-center gap-1 sm:gap-2">
                  <h3 className="font-semibold text-xs text-slate-300 mr-2 tabular-nums">Line {editingIndex + 1}</h3>
                  <div className="flex items-center gap-1">
                    <TimeInput 
                      value={subtitles[editingIndex].start} 
                      onChange={val => updateSubtitle(editingIndex, { start: val })} 
                    />
                    <span className="opacity-30 text-[10px]">-</span>
                    <TimeInput 
                      value={subtitles[editingIndex].end} 
                      onChange={val => updateSubtitle(editingIndex, { end: val })} 
                    />
                  </div>
                </div>
                <button onClick={() => { setEditingIndex(null); setShowTextEditor(false); }} className="p-1.5 hover:bg-white/[0.08] rounded-lg transition-colors cursor-pointer"><X className="w-4 h-4 text-slate-400 hover:text-white" /></button>
              </div>

              <div className="p-2.5 sm:p-3 flex flex-col gap-2 overflow-y-auto overflow-x-hidden min-w-0 w-full custom-scrollbar">
                                <div className="flex flex-wrap items-center gap-1.5 min-w-0 w-full">
                   <select 
                      value={subtitles[editingIndex].style}
                      onChange={(e) => updateSubtitle(editingIndex, { style: e.target.value })}
                      className="afx-studio-input rounded-lg px-2.5 py-1.5 text-xs appearance-none min-w-[100px]"
                    >
                      {assStylesList.map(s => <option key={s.name} value={s.name}>{s.name}</option>)}
                      {!assStylesList.some(s => s.name === 'Default') && <option value="Default">Default</option>}
                      {!assStylesList.some(s => s.name === 'Logo') && <option value="Logo">Logo</option>}
                      {!assStylesList.some(s => s.name === 'Title') && <option value="Title">Title</option>}
                    </select>
                    <button 
                      onClick={() => {
                         const styleIndex = assStylesList.findIndex(s => s.name === subtitles[editingIndex].style);
                         if (styleIndex !== -1) {
                            setEditingStyleIndex(styleIndex);
                         } else {
                            if (assStylesList.length > 0) setEditingStyleIndex(0);
                            else appToast("No styles defined in this file.", "info");
                         }
                      }}
                      className="px-3 py-1.5 bg-white/10 hover:bg-white/20 border border-white/10 rounded text-xs font-medium transition-colors"
                    >
                      Edit Style
                    </button>
                    <button
                      onClick={() => {
                        setShowScpModal(true);
                      }}
                      className="px-3 py-1.5 bg-orange-500/10 hover:bg-orange-500/20 border border-orange-500/20 text-orange-400 rounded text-xs font-bold transition-colors cursor-pointer"
                    >
                      SCP Presets
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsAssFxModalOpen(true)}
                      className="px-2.5 py-1.5 bg-fuchsia-500/10 hover:bg-fuchsia-500/20 border border-fuchsia-500/25 text-fuchsia-300 rounded text-xs font-semibold transition-colors flex items-center gap-1 cursor-pointer"
                      title="Open ASS Animation & Karaoke FX Library"
                    >
                      <Wand2 className="w-3.5 h-3.5" />
                      FX
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopySubtitleStyle(subtitles[editingIndex])}
                      className={cn(
                        "px-2.5 py-1.5 rounded text-xs font-semibold transition-colors flex items-center gap-1 cursor-pointer border",
                        styleCopyFeedbackId === subtitles[editingIndex].id
                          ? "bg-emerald-500/20 border-emerald-400/40 text-emerald-300"
                          : "bg-cyan-500/10 hover:bg-cyan-500/20 border-cyan-500/25 text-cyan-300"
                      )}
                      title="Copy visual styling (font, color, shadow) from this line"
                    >
                      {styleCopyFeedbackId === subtitles[editingIndex].id ? (
                        <Check className="w-3.5 h-3.5" />
                      ) : (
                        <Paintbrush className="w-3.5 h-3.5" />
                      )}
                      {styleCopyFeedbackId === subtitles[editingIndex].id ? 'Copied' : 'Copy Style'}
                    </button>
                    {copiedSubtitleStyle && (
                      <button
                        type="button"
                        onClick={() => handleApplyCopiedStyleToIndex(editingIndex)}
                        className="px-2.5 py-1.5 bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/30 text-amber-300 rounded text-xs font-semibold transition-colors flex items-center gap-1 cursor-pointer"
                        title={`Apply copied style (${copiedSubtitleStyle.fontName}) to this line`}
                      >
                        <ClipboardPaste className="w-3.5 h-3.5" />
                        Paste Style
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setSplitModalIndex(editingIndex)}
                      className="px-2.5 py-1.5 bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/25 text-cyan-300 rounded text-xs font-semibold transition-colors flex items-center gap-1 cursor-pointer"
                      title="Split this line into 2"
                    >
                      <Scissors className="w-3.5 h-3.5" />
                      Split
                    </button>
                    <button
                      type="button"
                      disabled={editingIndex >= subtitles.length - 1}
                      onClick={() => setMergeModalStartIndex(editingIndex)}
                      className="px-2.5 py-1.5 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/25 text-emerald-300 rounded text-xs font-semibold transition-colors flex items-center gap-1 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                      title="Merge with next line"
                    >
                      <GitMerge className="w-3.5 h-3.5" />
                      Merge Next
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsAnimationModalOpen(true)}
                      className="px-2.5 py-1.5 bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/35 text-cyan-300 rounded text-xs font-semibold transition-colors flex items-center gap-1 cursor-pointer"
                      title="Apply Anime Text Animation"
                    >
                      <Zap className="w-3.5 h-3.5" />
                      Animation
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const sub = subtitles[editingIndex];
                        if (sub && (smoothTime < sub.start || smoothTime > sub.end)) {
                          stableSeek(sub.start + Math.min(0.1, Math.max(0, (sub.end - sub.start) * 0.2)));
                        }
                        openDirectGeometry();
                      }}
                      className="px-2.5 py-1.5 bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/35 text-amber-300 rounded text-xs font-semibold transition-colors flex items-center gap-1 cursor-pointer"
                      title="Drag Position (\pos) & Rotate (\frz) directly on Video"
                    >
                      <Move className="w-3.5 h-3.5" />
                      Position / Rotate
                    </button>

                </div>

                {/* Text Area */}
                <div className="flex flex-col gap-0.5 mt-1">
                  {(() => {
                    const currentLineText = subtitles[editingIndex].text || "";
                    const tagsMatch = currentLineText.match(/^(\{.*?\})+/);
                    const currentTags = tagsMatch ? tagsMatch[0] : "";
                    const currentTextPart = tagsMatch ? currentLineText.slice(tagsMatch[0].length) : currentLineText;

                    return (
                      <>
                        {/* AEGISUB QUICK FORMATTING BAR */}
                        <div className="w-full mb-1">
                          <AegisubQuickFormattingBar 
                            text={currentLineText}
                            onChangeText={(newVal) => updateSubtitle(editingIndex, { text: newVal }, false)}
                            customFonts={customFonts}
                            assStylesList={assStylesList}
                            currentStyleName={subtitles[editingIndex].style}
                          />
                        </div>

                        {/* TAGS (CODE) INPUT */}
                        <div className="flex items-center justify-between mt-1">
                          <label className="text-[7px] sm:text-[10px] font-bold uppercase tracking-widest opacity-40 text-cyan-400">Override Tags (Code)</label>
                          {currentTags && (
                            <button 
                              onClick={() => {
                                updateSubtitle(editingIndex, { text: currentTextPart });
                              }}
                              className="text-[7px] sm:text-[10px] font-bold uppercase tracking-widest text-red-400 hover:text-red-300 transition-colors flex items-center gap-1"
                            >
                              <RotateCcw className="w-2 h-2 sm:w-2.5 sm:h-2.5" /> Clear Tags
                            </button>
                          )}
                        </div>
                        <textarea 
                          value={currentTags}
                          onChange={(e) => updateSubtitle(editingIndex, { text: e.target.value + currentTextPart }, false)}
                          className="w-full afx-studio-input rounded-xl p-2.5 text-[10px] sm:text-xs font-mono text-cyan-300/90 min-h-[30px] resize-none custom-scrollbar break-all whitespace-pre-wrap"
                          placeholder="{\pos(x,y)\c&HFFFFFF&...}"
                        />

                        {/* REFERENCE (ORIGINAL) STRIP INSIDE LINE EDITOR */}
                        {(() => {
                          const activeRefSubs = activeReferenceTrack?.subtitles || [];
                          const refMatch = findMatchingReferenceSubtitle(
                            subtitles[editingIndex],
                            editingIndex,
                            activeRefSubs,
                            referenceMatchMode
                          );
                          const refClean = stripASSTags(refMatch.text);
                          if (!refClean) return null;
                          return (
                            <div className="mt-1 mb-1 rounded-lg bg-white/[0.03] border border-white/10 px-2.5 py-2 flex flex-col gap-1">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[10px] font-semibold text-cyan-300/90">
                                  {refMatch.source === 'file' && activeReferenceTrack
                                    ? `${activeReferenceTrack.label} · ${activeReferenceTrack.fileName}`
                                    : 'Original Snapshot'}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const refBody = splitLeadingASSTags(refMatch.text).body;
                                    updateSubtitle(editingIndex, { text: currentTags + refBody });
                                  }}
                                  className="text-[10px] font-medium text-zinc-300 hover:text-white flex items-center gap-1 cursor-pointer"
                                >
                                  <Copy className="w-3 h-3" /> Copy to Dialogue
                                </button>
                              </div>
                              <p className="text-xs text-zinc-300 whitespace-pre-wrap break-words leading-relaxed select-text">
                                {refClean}
                              </p>
                            </div>
                          );
                        })()}

                        {/* TEXT INPUT */}
                        <div className="flex items-center justify-between mt-1">
                          <label className="text-[7px] sm:text-[10px] font-bold uppercase tracking-widest opacity-40">Dialogue Text</label>
                          <button 
                            onClick={() => {
                              const cleanText = currentTextPart.replace(/\{.*?\}/g, '');
                              updateSubtitle(editingIndex, { text: currentTags + cleanText });
                            }}
                            className="text-[7px] sm:text-[10px] font-bold uppercase tracking-widest text-red-400 hover:text-red-300 transition-colors flex items-center gap-1"
                          >
                            <RotateCcw className="w-2 h-2 sm:w-2.5 sm:h-2.5" /> Clear Inline
                          </button>
                        </div>
                        <textarea 
                          value={currentTextPart}
                          onChange={(e) => updateSubtitle(editingIndex, { text: currentTags + e.target.value }, false)}
                          onBlur={() => pushToHistory(subtitles)}
                          className="w-full h-[80px] afx-studio-input rounded-xl p-2.5 text-[10px] sm:text-xs resize-none font-medium leading-relaxed custom-scrollbar text-white"
                          placeholder="Dialogue text goes here..."
                        />
                      </>
                    );
                  })()}
                </div>

                <div className="flex mt-1">
                  <button 
                    onClick={() => { setEditingIndex(null); setShowTextEditor(false); }}
                    className="w-full py-1.5 sm:py-2 bg-cyan-500 hover:bg-cyan-400 text-white rounded font-bold flex items-center justify-center gap-1 shadow-lg shadow-cyan-500/20 transition-all active:scale-[0.98] text-[10px] sm:text-xs"
                  >
                    <Check className="w-3 h-3 sm:w-4 sm:h-4" />
                    SAVE LINE
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {editingStyleIndex !== null && (
          <StyleEditorModal 
            initialStyle={assStylesList[editingStyleIndex]}
            customFonts={customFonts}
            onApply={(newStyle, close) => {
              const newList = [...assStylesList];
              newList[editingStyleIndex] = newStyle;
              setAssStylesList(newList);
              setAssStyles(stringifyASSStyles(newList));
              if (close) setEditingStyleIndex(null);
            }}
            onCancel={() => setEditingStyleIndex(null)}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showTimeShiftModal && (
          <TimeShiftModal 
            hasSelected={editingIndex !== null}
            onApply={handleTimeShift}
            onCancel={() => setShowTimeShiftModal(false)}
          />
        )}
      </AnimatePresence>

      <TReplaceModal
        isOpen={showTReplaceModal}
        onClose={() => setShowTReplaceModal(false)}
        onApply={handleTReplaceApply}
      />

      <AnimatePresence>
      {isAnimationModalOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[120] bg-transparent flex items-end sm:items-center justify-center p-0 sm:p-4 pointer-events-none"
        >
          <div
            className="fixed inset-0 pointer-events-auto"
            onClick={() => setIsAnimationModalOpen(false)}
          />
          <motion.div
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 40, opacity: 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            onClick={(e) => e.stopPropagation()}
            className="relative z-10 pointer-events-auto w-full max-w-md bg-[#0a0e17]/95 backdrop-blur-md border-t sm:border border-white/[0.12] rounded-t-[26px] sm:rounded-2xl px-4 pt-2.5 pb-4 sm:p-5 flex flex-col gap-3 shadow-[0_-12px_45px_rgba(0,0,0,0.85)] max-h-[54dvh] sm:max-h-[75dvh]"
          >
            {/* Mobile Drag Handle */}
            <div className="w-10 h-1 rounded-full bg-white/15 mx-auto sm:hidden shrink-0" />

            {(() => {
              const targetIdx =
                editingIndex !== null && subtitles[editingIndex]
                  ? editingIndex
                  : (() => {
                      const activeIdx = subtitles.findIndex(s => smoothTime >= s.start && smoothTime <= s.end);
                      return activeIdx !== -1 ? activeIdx : 0;
                    })();
              const targetSub = subtitles[targetIdx];
              const selectedPreset =
                ANIME_ANIMATION_PRESETS.find((p) => p.id === selectedAnimPresetId) || ANIME_ANIMATION_PRESETS[0];

              const applySelectedPreset = () => {
                if (!targetSub || !selectedPreset) {
                  appToast('No subtitle line available to animate.', 'error');
                  return;
                }
                const customAss = customAnimColor ? hexToAssBgr(customAnimColor) : undefined;
                const nextText = selectedPreset.applyToText(targetSub.text, customAss);
                updateSubtitle(targetIdx, { text: nextText }, true);
                appToast(`Applied "${selectedPreset.name}" to Line #${targetIdx + 1}!`, 'success');
                setIsAnimationModalOpen(false);
              };

              const stripAnimFromLine = () => {
                if (!targetSub) return;
                const clean = targetSub.text.replace(/\{[^}]*\}/g, '');
                updateSubtitle(targetIdx, { text: clean }, true);
                appToast(`Cleared animation on Line #${targetIdx + 1}`, 'success');
              };

              return (
                <>
                  {/* Clean App Header */}
                  <div className="flex items-center justify-between gap-2 shrink-0">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-xl bg-cyan-500/12 border border-cyan-500/25 flex items-center justify-center shrink-0">
                        <Zap className="w-4 h-4 text-cyan-300" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <h3 className="text-sm font-extrabold text-white tracking-tight">Animations</h3>
                          {targetSub && (
                            <span className="text-[10px] font-mono font-bold text-cyan-300 bg-cyan-500/12 border border-cyan-500/20 px-2 py-0.5 rounded-full">
                              Line #{targetIdx + 1}
                            </span>
                          )}
                        </div>
                        <p className="text-[10.5px] text-zinc-400 truncate">
                          Tap preset to preview on main video · Apply when ready
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {targetSub && (
                        <button
                          type="button"
                          onClick={() => {
                            if (isPlayingCurrentLine) {
                              stopPlayCurrentLine();
                            } else {
                              startPlayCurrentLine(targetSub);
                            }
                          }}
                          className={cn(
                            "h-8 px-2.5 rounded-full border text-[10.5px] font-bold flex items-center gap-1 cursor-pointer active:scale-95 transition-all",
                            isPlayingCurrentLine
                              ? "bg-rose-500/20 border-rose-400/50 text-rose-200"
                              : "bg-emerald-500/15 hover:bg-emerald-500/25 border-emerald-400/40 text-emerald-300"
                          )}
                          title="Play Current Line (Aegisub style)"
                        >
                          {isPlayingCurrentLine ? (
                            <>
                              <Pause className="w-3 h-3 fill-current" />
                              <span>Stop</span>
                            </>
                          ) : (
                            <>
                              <Play className="w-3 h-3 fill-current" />
                              <span>Play Line</span>
                            </>
                          )}
                        </button>
                      )}
                      {targetSub && (
                        <button
                          type="button"
                          onClick={stripAnimFromLine}
                          className="h-8 px-2.5 rounded-full bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] text-[10.5px] font-semibold text-zinc-300 cursor-pointer active:scale-95 transition-all"
                        >
                          Reset
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setIsAnimationModalOpen(false)}
                        className="w-8 h-8 rounded-full bg-white/[0.05] hover:bg-white/[0.1] text-zinc-400 hover:text-white flex items-center justify-center cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Custom Color Picker Row */}
                  <div className="flex items-center justify-between gap-2 bg-[#090d15] border border-white/[0.08] rounded-2xl px-3 py-2 shrink-0">
                    <span className="text-[11px] font-bold text-zinc-300 shrink-0">Color</span>
                    <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                      <button
                        type="button"
                        onClick={() => setCustomAnimColor('')}
                        className={cn(
                          "px-2.5 h-6 rounded-full text-[10px] font-bold border shrink-0 cursor-pointer transition-all",
                          !customAnimColor
                            ? "bg-cyan-400 text-[#070a10] border-cyan-300"
                            : "bg-white/[0.05] text-zinc-300 border-white/[0.08]"
                        )}
                      >
                        Auto
                      </button>
                      {['#FFFFFF', '#22D3EE', '#F43F5E', '#A855F7', '#F59E0B', '#10B981', '#EF4444'].map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          onClick={() => setCustomAnimColor(hex)}
                          className={cn(
                            "w-6 h-6 rounded-full border-2 shrink-0 cursor-pointer transition-transform active:scale-90",
                            customAnimColor.toUpperCase() === hex
                              ? "border-white scale-110"
                              : "border-white/20"
                          )}
                          style={{ backgroundColor: hex }}
                          title={hex}
                        />
                      ))}
                      <label className="w-6 h-6 rounded-full border border-white/25 bg-gradient-to-tr from-rose-500 via-amber-400 to-cyan-400 cursor-pointer shrink-0 overflow-hidden relative" title="Pick Custom Color">
                        <input
                          type="color"
                          value={customAnimColor || '#FFFFFF'}
                          onChange={(e) => setCustomAnimColor(e.target.value.toUpperCase())}
                          className="opacity-0 absolute inset-0 w-full h-full cursor-pointer"
                        />
                      </label>
                    </div>
                  </div>

                  {/* Scrollable Preset Cards (Tap = Preview on Main Screen) */}
                  <div className="flex flex-col gap-2 overflow-y-auto custom-scrollbar pr-0.5 flex-1 min-h-0">
                    {ANIME_ANIMATION_PRESETS.map((preset) => {
                      const isSelected = selectedPreset?.id === preset.id;
                      return (
                        <div
                          key={preset.id}
                          onClick={() => setSelectedAnimPresetId(preset.id)}
                          className={cn(
                            "rounded-2xl p-3 flex items-center justify-between gap-3 transition-all cursor-pointer active:scale-[0.99] border",
                            isSelected
                              ? "bg-[#11192a] border-cyan-400/60 shadow-[0_0_16px_rgba(34,211,238,0.12)]"
                              : "bg-[#0e131f] hover:bg-[#12192a] border-white/[0.08]"
                          )}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div
                              className="w-9 h-9 rounded-xl border border-white/10 flex items-center justify-center shrink-0"
                              style={{ backgroundColor: `${preset.accentColor}26` }}
                            >
                              <Sparkles className="w-4 h-4 text-white" />
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="text-xs sm:text-sm font-bold text-white truncate">
                                  {preset.name}
                                </span>
                                {preset.animeTag && (
                                  <span className="text-[9.5px] font-semibold px-2 py-0.5 rounded-full bg-white/[0.06] text-zinc-300">
                                    {preset.animeTag}
                                  </span>
                                )}
                              </div>
                              <p className="text-[10.5px] text-zinc-400 truncate mt-0.5">
                                {preset.description}
                              </p>
                            </div>
                          </div>

                          <span
                            className={cn(
                              "px-2.5 py-1 rounded-full text-[10px] font-bold shrink-0",
                              isSelected
                                ? "bg-cyan-400/20 text-cyan-300 border border-cyan-400/40"
                                : "bg-white/[0.05] text-zinc-400"
                            )}
                          >
                            {isSelected ? 'Previewing' : 'Preview'}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  {/* Sticky Bottom Apply Bar */}
                  <div className="flex items-center gap-2 pt-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => setIsAnimationModalOpen(false)}
                      className="flex-1 h-10 rounded-full bg-white/[0.06] hover:bg-white/[0.1] text-zinc-200 text-xs font-semibold cursor-pointer active:scale-95 transition-all"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={!targetSub || !selectedPreset}
                      onClick={applySelectedPreset}
                      className="flex-[2] h-10 rounded-full bg-cyan-400 hover:bg-cyan-300 disabled:opacity-40 text-[#070a10] text-xs font-extrabold cursor-pointer active:scale-95 transition-all shadow-[0_0_18px_rgba(34,211,238,0.35)]"
                    >
                      Apply {selectedPreset ? `"${selectedPreset.name}"` : ''}
                    </button>
                  </div>
                </>
              );
            })()}
          </motion.div>
        </motion.div>
      )}
      </AnimatePresence>

      {isFollowFilterModalOpen && (
        <div
          className="fixed inset-0 z-[130] bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setIsFollowFilterModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-[#090d15]/95 backdrop-blur-xl border-t sm:border border-white/[0.1] rounded-t-2xl sm:rounded-2xl shadow-2xl flex flex-col max-h-[82dvh] overflow-hidden text-white"
          >
            {/* Header */}
            <div className="px-4 py-3 border-b border-white/[0.08] bg-[#0b101b] flex items-center justify-between gap-2 shrink-0">
              <div>
                <h3 className="text-sm font-extrabold text-white">Auto-Follow Skip List</h3>
                <p className="text-[11px] text-zinc-400">
                  Jo lines/styles select karenge woh Auto-Follow mein scroll nahi hongi
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsFollowFilterModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-white/[0.08] text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Skip by Style Pills */}
            {(() => {
              const uniqueStyles = Array.from(new Set(subtitles.map((s) => s.style).filter(Boolean)));
              if (uniqueStyles.length === 0) return null;
              return (
                <div className="px-4 py-2.5 border-b border-white/[0.06] flex flex-col gap-1.5 shrink-0">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                    Skip by Style (1-Tap)
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {uniqueStyles.map((stName) => {
                      const active = !!ignoredFollowStyles[stName];
                      return (
                        <button
                          key={stName}
                          type="button"
                          onClick={() =>
                            setIgnoredFollowStyles((prev) => {
                              const next = { ...prev };
                              if (next[stName]) delete next[stName];
                              else next[stName] = true;
                              return next;
                            })
                          }
                          className={cn(
                            "px-2.5 py-1 rounded-full text-[11px] font-semibold border cursor-pointer transition-all",
                            active
                              ? "bg-amber-500/20 border-amber-400/55 text-amber-200"
                              : "bg-white/[0.04] border-white/[0.08] text-zinc-300 hover:text-white"
                          )}
                        >
                          {active ? '✓ ' : ''}{stName}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })()}

            {/* Search */}
            <div className="px-4 py-2 border-b border-white/[0.06] shrink-0">
              <div className="flex items-center gap-2 rounded-xl bg-[#0e1420] border border-white/[0.08] px-2.5 py-1.5">
                <Search className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                <input
                  type="text"
                  value={followFilterSearch}
                  onChange={(e) => setFollowFilterSearch(e.target.value)}
                  placeholder="Line search karein..."
                  className="w-full bg-transparent text-xs text-white outline-none placeholder:text-zinc-500"
                />
              </div>
            </div>

            {/* Individual Lines List */}
            <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-1.5 custom-scrollbar">
              {subtitles.map((sub, idx) => {
                const clean = stripASSTags(sub.text || '');
                if (
                  followFilterSearch.trim() &&
                  !clean.toLowerCase().includes(followFilterSearch.toLowerCase()) &&
                  !String(idx + 1).includes(followFilterSearch.trim())
                ) {
                  return null;
                }
                const byStyle = !!(sub.style && ignoredFollowStyles[sub.style]);
                const byLine = !!ignoredFollowLineIds[sub.id];
                const isSkipped = byStyle || byLine;
                return (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => {
                      setIgnoredFollowLineIds((prev) => {
                        const next = { ...prev };
                        if (next[sub.id]) delete next[sub.id];
                        else next[sub.id] = true;
                        return next;
                      });
                    }}
                    className={cn(
                      "w-full text-left px-3 py-2 rounded-xl border flex items-center gap-2.5 cursor-pointer transition-all",
                      isSkipped
                        ? "bg-amber-500/12 border-amber-400/40"
                        : "bg-white/[0.025] border-white/[0.06] hover:bg-white/[0.05]"
                    )}
                  >
                    <div
                      className={cn(
                        "w-4 h-4 rounded border flex items-center justify-center shrink-0",
                        isSkipped ? "bg-amber-400 border-amber-400 text-[#070a10]" : "border-white/25"
                      )}
                    >
                      {isSkipped && <Check className="w-3 h-3 stroke-[3]" />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 text-[10px] font-mono text-zinc-400">
                        <span className="text-cyan-300 font-bold">#{idx + 1}</span>
                        <span>{formatTime(sub.start)}</span>
                        {sub.style && (
                          <span className="px-1.5 py-0.2 rounded bg-white/[0.06] text-zinc-300">
                            {sub.style}
                          </span>
                        )}
                        {byStyle && <span className="text-amber-300">(via Style)</span>}
                      </div>
                      <div className="text-xs text-white truncate mt-0.5">{clean || '(empty)'}</div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Footer */}
            <div className="px-4 py-2.5 border-t border-white/[0.08] bg-[#0b101b] flex items-center justify-between gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setIgnoredFollowLineIds({});
                  setIgnoredFollowStyles({});
                }}
                className="px-3 py-1.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] text-xs font-semibold text-zinc-300 cursor-pointer"
              >
                Clear All
              </button>
              <button
                type="button"
                onClick={() => setIsFollowFilterModalOpen(false)}
                className="px-5 py-1.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-[#070a10] text-xs font-extrabold cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {isVideoUrlModalOpen && (
        <div
          className="fixed inset-0 z-[120] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setIsVideoUrlModalOpen(false)}
        >
          <form
            onSubmit={handleLoadVideoFromUrl}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-[#0b0f17] border border-white/[0.1] rounded-2xl p-4 sm:p-5 flex flex-col gap-3.5 shadow-2xl"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center">
                  <Link2 className="w-4 h-4 text-cyan-300" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">Load Video from URL</h3>
                  <p className="text-[11px] text-zinc-400">Paste direct .mp4, .mkv, .m3u8, or /watch/ stream link</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsVideoUrlModalOpen(false)}
                className="w-8 h-8 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] text-zinc-400 hover:text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <input
              type="url"
              value={videoUrlInput}
              onChange={(e) => setVideoUrlInput(e.target.value)}
              placeholder="https://example.com/video.mkv"
              autoFocus
              className="w-full h-10 bg-[#070a10] border border-white/[0.1] focus:border-cyan-400/50 rounded-xl px-3 text-xs sm:text-sm text-white placeholder:text-zinc-500 outline-none"
            />

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsVideoUrlModalOpen(false)}
                className="h-9 px-3.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.09] text-zinc-300 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isResolvingVideoUrl}
                className="h-9 px-4 rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-60 text-[#070a10] text-xs font-bold cursor-pointer active:scale-95 transition-all"
              >
                {isResolvingVideoUrl ? 'Loading...' : 'Load Video'}
              </button>
            </div>
          </form>
        </div>
      )}

      <BillingModal
        isOpen={isBillingOpen}
        onClose={() => setIsBillingOpen(false)}
        currentPlan={effectivePlan}
        onUpgrade={handleUpgradePlan}
      />

      <ProfileModal
        isOpen={isProfileOpen}
        onClose={() => setIsProfileOpen(false)}
        userProfile={userProfile}
        firebaseUser={firebaseUser}
        customUser={customUser}
        projectsCount={projects.length}
        handleSignOut={handleCustomLogout}
        showToast={(msg) => appToast(msg)}
        onUpdateProfile={(updated) => setUserProfile(updated)}
        onOpenAdminConsole={() => setIsAdminConsoleOpen(true)}
      />

      <AdminConsole
        isOpen={isAdminConsoleOpen}
        onClose={() => setIsAdminConsoleOpen(false)}
        firebaseUser={firebaseUser}
        currentAppVersionCode={appVersionInfo.versionCode}
        onSyncCurrentUserPlan={(plan, updatedAt) => {
          setUserProfile((prev) => (prev ? { ...prev, plan, planUpdatedAt: updatedAt } : prev));
        }}
      />

      {/* Full-Screen Remote Old APK Lock Overlay */}
      {Capacitor.isNativePlatform() &&
        !isOwnerEmail(firebaseUser?.email) &&
        (remoteAppLockConfig.forceDisableAll ||
          (remoteAppLockConfig.minVersionCode > 0 &&
            appVersionInfo.versionCode > 0 &&
            appVersionInfo.versionCode < remoteAppLockConfig.minVersionCode)) && (
        <div className="fixed inset-0 z-[9999] bg-[#060910] flex items-center justify-center p-5 text-white select-none">
          <div className="w-full max-w-sm rounded-3xl bg-[#0c111d] border border-rose-500/35 shadow-[0_24px_80px_rgba(0,0,0,0.9)] p-6 flex flex-col items-center text-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-rose-500/15 border border-rose-500/35 flex items-center justify-center text-rose-400">
              <Lock className="w-7 h-7" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold tracking-tight text-white">App Update Required</h2>
              <p className="text-xs text-zinc-300 mt-1.5 leading-relaxed">
                {remoteAppLockConfig.lockMessage}
              </p>
            </div>
            <div className="w-full rounded-xl bg-white/[0.04] border border-white/[0.08] px-3 py-2 flex items-center justify-between text-[11px] font-mono">
              <span className="text-zinc-400">
                Your Build: <span className="text-rose-300 font-bold">#{appVersionInfo.versionCode || '?'}</span>
              </span>
              <span className="text-zinc-400">
                Required: <span className="text-emerald-300 font-bold">#{remoteAppLockConfig.minVersionCode || 'Latest'}</span>
              </span>
            </div>
            {remoteAppLockConfig.updateUrl && (
              <a
                href={remoteAppLockConfig.updateUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-[#070a10] text-xs font-extrabold flex items-center justify-center gap-1.5"
              >
                <Download className="w-4 h-4" />
                <span>Download New APK</span>
              </a>
            )}
          </div>
        </div>
      )}

      <SCPModal 
        isOpen={showScpModal}
        onClose={() => setShowScpModal(false)}
        currentStyle={
          editingIndex !== null && subtitles[editingIndex]?.style
            ? assStylesList.find(s => s.name === subtitles[editingIndex].style) || assStylesList[0] || null
            : null
        }
        globalPlayResX={playResX}
        globalPlayResY={playResY}
        customFonts={customFonts}
        isOwnerAccount={isOwnerEmail(firebaseUser?.email)}
        onApplyPreset={(updates, newPlayResX, newPlayResY, applyToAll) => {
          setPlayResX(newPlayResX);
          setPlayResY(newPlayResY);
          setLayoutResX(newPlayResX);
          setLayoutResY(newPlayResY);
          
          if (applyToAll) {
            const newList = assStylesList.map(style => ({ ...style, ...updates }));
            setAssStylesList(newList);
            setAssStyles(stringifyASSStyles(newList));
          } else {
            if (editingIndex === null || !subtitles[editingIndex]) return;
            const styleName = subtitles[editingIndex].style;
            let styleIndex = assStylesList.findIndex(s => s.name === styleName);
            if (styleIndex === -1 && assStylesList.length > 0) {
              styleIndex = 0;
            }
            if (styleIndex !== -1) {
              const newList = [...assStylesList];
              // Only update these physical properties, keep colors and fonts
              newList[styleIndex] = { ...newList[styleIndex], ...updates };
              setAssStylesList(newList);
              setAssStyles(stringifyASSStyles(newList));
            }
          }
        }}
      />

      {/* Hidden Inputs */}
      <input 
        type="file" 
        ref={fileInputRef} 
        accept={Capacitor.isNativePlatform() ? "*/*" : ".ass,.srt,.ssa,.sub,.ttxt,.stl,.txt"} 
        onChange={handleFileUpload} 
        className="hidden" 
      />
      <input 
        type="file" 
        ref={videoInputRef} 
        accept="video/*" 
        onChange={handleVideoUpload} 
        className="hidden" 
      />
      <input 
        type="file" 
        ref={fontInputRef} 
        accept={Capacitor.isNativePlatform() ? "*/*" : ".ttf,.otf,.woff,.woff2"} 
        onChange={handleFontUpload} 
        className="hidden" 
      />



      <BatchEditorModal 
        isOpen={isBatchEditorOpen}
        onClose={() => setIsBatchEditorOpen(false)}
        subtitles={subtitles}
        onApply={(newSubs) => {
          setSubtitles(newSubs);
          pushToHistory(newSubs);
          setEditingIndex(null);
        }}
      />

      <GrammarRulesModal
        isOpen={isGrammarRulesModalOpen}
        onClose={() => setIsGrammarRulesModalOpen(false)}
      />

      <AnimeToneSelectorModal
        isOpen={isAnimeToneModalOpen}
        onClose={() => setIsAnimeToneModalOpen(false)}
        selectedText={
          editingIndex !== null && subtitles[editingIndex]
            ? subtitles[editingIndex].text
            : subtitles.length > 0
            ? subtitles[0].text
            : ''
        }
        selectedLineIndex={editingIndex !== null ? editingIndex : undefined}
        totalLinesCount={subtitles.length}
        onApplyTone={handleApplyAnimeTone}
      />

      <TelegramSendModal
        isOpen={isTelegramModalOpen}
        onClose={() => setIsTelegramModalOpen(false)}
        activeProjectName={projects.find((p) => p.id === activeProjectId)?.name || 'subtitle.ass'}
        subtitleLinesCount={subtitles.length}
        hasActiveProject={subtitles.length > 0}
        getAuthToken={async () => {
          if (!auth.currentUser) return null;
          try {
            return await auth.currentUser.getIdToken();
          } catch {
            return null;
          }
        }}
        onSendCurrentProject={sendCurrentProjectToTelegram}
        onPersistToCloud={async (prefs) => {
          if (customUser?.username) {
            await saveCustomUserTelegramPrefs(customUser.username, prefs);
          }
          if (!firebaseUser || isWriteQuotaExceeded()) return;
          const privateRef = doc(db, 'users', firebaseUser.uid, 'private', 'telegram');
          await safeFirestoreWrite(
            () =>
              setDoc(
                privateRef,
                {
                  botToken: prefs.botToken.slice(0, 150),
                  channelId: prefs.channelId.slice(0, 120),
                  format: prefs.format,
                  captionTemplate: prefs.captionTemplate.slice(0, 300),
                  updatedAt: new Date().toISOString()
                },
                { merge: true }
              ),
            OperationType.WRITE,
            `users/${firebaseUser.uid}/private/telegram`,
            4000
          );
        }}
      />

      <SplitSubtitleModal
        isOpen={splitModalIndex !== null}
        subtitle={splitModalIndex !== null ? subtitles[splitModalIndex] || null : null}
        lineIndex={splitModalIndex}
        currentTime={smoothTime}
        onClose={() => setSplitModalIndex(null)}
        onConfirmSplit={confirmSplitSubtitle}
      />

      <MergeSubtitlesModal
        isOpen={mergeModalStartIndex !== null}
        subtitles={subtitles}
        startIndex={mergeModalStartIndex}
        onClose={() => setMergeModalStartIndex(null)}
        onConfirmMerge={confirmMergeSubtitles}
      />

      {duplicateModalIndex !== null && subtitles[duplicateModalIndex] && (
        <div
          className="fixed inset-0 z-[140] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setDuplicateModalIndex(null)}
        >
          <div
            className="w-full max-w-xs bg-[#0b0e14] border border-white/[0.08] rounded-[20px] shadow-[0_24px_80px_rgba(0,0,0,0.72)] overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3.5 bg-[#090c12] border-b border-white/[0.08] flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Copy className="w-4 h-4 text-cyan-400 shrink-0" />
                <h3 className="text-sm font-semibold text-white truncate">
                  Duplicate Line #{duplicateModalIndex + 1}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setDuplicateModalIndex(null)}
                className="p-1 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 flex flex-col gap-3">
              <p className="text-xs text-zinc-400 truncate bg-white/[0.03] border border-white/[0.06] rounded-lg px-2.5 py-2">
                {subtitles[duplicateModalIndex].text.replace(/\{.*?\}/g, '').replace(/\\N/g, ' ') || 'Empty line'}
              </p>

              <p className="text-xs text-zinc-300 text-center">
                Duplicate line kahan rakhni hai?
              </p>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => duplicateSubtitle(duplicateModalIndex, 'above')}
                  className="py-2.5 px-3 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/35 text-cyan-200 font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <ChevronUp className="w-4 h-4" />
                  <span>Upar (Above)</span>
                </button>
                <button
                  type="button"
                  onClick={() => duplicateSubtitle(duplicateModalIndex, 'below')}
                  className="py-2.5 px-3 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/35 text-emerald-200 font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <ChevronDown className="w-4 h-4" />
                  <span>Neeche (Below)</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <AssFxLibraryModal
        isOpen={isAssFxModalOpen}
        onClose={() => {
          setIsAssFxModalOpen(false);
          setFxLivePreview(null);
        }}
        subtitles={subtitles}
        selectedIndex={editingIndex}
        playResX={playResX}
        playResY={playResY}
        onApplyPreset={handleApplyAssFx}
        onStripFx={handleStripAssFx}
        onPreviewChange={(sub, time) => {
          if (!sub) {
            setFxLivePreview(null);
          } else {
            setFxLivePreview({ sub, time });
          }
        }}
      />

      <FFmpegStudioModal
        isOpen={isFFmpegModalOpen}
        onClose={() => setIsFFmpegModalOpen(false)}
        loadedVideoFile={videoFile}
        loadedVideoUrl={videoUrl}
        loadedVideoName={videoFileName}
        currentTime={smoothTime}
        activeSubtitle={editingIndex !== null ? subtitles[editingIndex] || null : null}
        initialTab={ffmpegInitialTab}
        generateAssContent={() =>
          stringifyASS(assHeader, assStyles, subtitles, playResX, playResY, layoutResX, layoutResY, wrapStyle)
        }
        onWaveformExtracted={(peaks, _dur, label) => {
          setFfmpegWavePeaks(peaks);
          setFfmpegWaveLabel(label);
          setShowAegisubWaveform(true);
        }}
        onShowToast={(type, message) => {
          setTelegramToast({ type, message });
          window.setTimeout(() => setTelegramToast(null), 4500);
        }}
      />

      <AutomationStudioModal
        isOpen={isAutomationModalOpen}
        onClose={() => setIsAutomationModalOpen(false)}
        subtitles={subtitles}
        activeIndex={editingIndex}
        onJumpToLine={(idx) => {
          setEditingIndex(idx);
          const target = subtitles[idx];
          if (target) seek(target.start);
        }}
        onApply={(nextSubs, summary) => {
          setSubtitles(nextSubs);
          pushToHistory(nextSubs);
          setTelegramToast({ type: 'success', message: `Automation applied: ${summary}` });
          window.setTimeout(() => setTelegramToast(null), 4000);
        }}
      />

      <AssCodeEditorModal
        isOpen={isAssCodeModalOpen}
        onClose={() => setIsAssCodeModalOpen(false)}
        projectName={projects.find((p) => p.id === activeProjectId)?.name || 'script.ass'}
        initialContent={stringifyASS(
          assHeader,
          assStyles,
          subtitles,
          playResX,
          playResY,
          layoutResX,
          layoutResY,
          wrapStyle
        )}
        onApply={(parsed) => {
          if (parsed.header !== undefined) setAssHeader(parsed.header);
          if (parsed.styles !== undefined) setAssStyles(parsed.styles);
          if (parsed.stylesList) setAssStylesList(parsed.stylesList);
          if (parsed.playResX) setPlayResX(parsed.playResX);
          if (parsed.playResY) setPlayResY(parsed.playResY);
          if (parsed.layoutResX) setLayoutResX(parsed.layoutResX);
          if (parsed.layoutResY) setLayoutResY(parsed.layoutResY);
          if (parsed.wrapStyle !== undefined) setWrapStyle(parsed.wrapStyle);
          if (parsed.subtitles) {
            setSubtitles(parsed.subtitles);
            pushToHistory(parsed.subtitles);
          }
          setTelegramToast({ type: 'success', message: 'ASS script changes project mein save ho gaye!' });
          window.setTimeout(() => setTelegramToast(null), 3500);
        }}
      />

      {/* Geometry Studio now renders directly on the main video screen */}

      <AegisubSuiteModal
        isOpen={isAegisubSuiteOpen}
        onClose={() => setIsAegisubSuiteOpen(false)}
        projectName={projects.find((p) => p.id === activeProjectId)?.name || 'subtitles.ass'}
        assHeader={assHeader}
        styles={assStylesList}
        subtitles={subtitles}
        playResX={playResX}
        playResY={playResY}
        hotkeys={aegisubHotkeys}
        onUpdateHotkeys={setAegisubHotkeys}
        onApplyResample={(next) => {
          setAssStylesList(next.styles);
          setAssStyles(stringifyASSStyles(next.styles));
          setSubtitles(next.subtitles);
          pushToHistory(next.subtitles);
          setPlayResX(next.playResX);
          setPlayResY(next.playResY);
          setLayoutResX(next.playResX);
          setLayoutResY(next.playResY);
          setTelegramToast({ type: 'success', message: `Resampled to ${next.playResX}×${next.playResY}` });
          window.setTimeout(() => setTelegramToast(null), 3500);
        }}
        onApplySubtitles={(nextSubs, summary) => {
          setSubtitles(nextSubs);
          pushToHistory(nextSubs);
          setTelegramToast({ type: 'success', message: summary });
          window.setTimeout(() => setTelegramToast(null), 3500);
        }}
        onImportProjectData={(data) => {
          if (data.styles && data.styles.length > 0) {
            setAssStylesList(data.styles);
            setAssStyles(stringifyASSStyles(data.styles));
          }
          if (data.playResX) setPlayResX(data.playResX);
          if (data.playResY) setPlayResY(data.playResY);
          setSubtitles(data.subtitles);
          pushToHistory(data.subtitles);
          setTelegramToast({ type: 'success', message: `Imported ${data.subtitles.length} lines (${data.label})` });
          window.setTimeout(() => setTelegramToast(null), 3500);
        }}
        onExecuteCommand={executeAegisubCommand}
        initialTab={aegisubSuiteInitialTab}
        onJumpToSubtitle={(idx) => {
          const target = subtitles[idx];
          if (!target) return;
          setEditingIndex(idx);
          seek(target.start);
          setIsAegisubSuiteOpen(false);
        }}
      />

      <AnimatePresence>
        {telegramToast && (
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.96 }}
            className={`fixed bottom-4 right-4 z-[150] max-w-sm rounded-xl border px-3.5 py-2.5 shadow-2xl backdrop-blur-md flex items-center gap-2.5 text-xs ${
              telegramToast.type === 'success'
                ? 'bg-emerald-950/90 border-emerald-500/40 text-emerald-200'
                : 'bg-rose-950/90 border-rose-500/40 text-rose-200'
            }`}
          >
            <Send className="w-4 h-4 shrink-0 text-sky-400" />
            <span className="flex-1 leading-snug">{telegramToast.message}</span>
            {telegramToast.canOpenSettings && (
              <button
                type="button"
                onClick={() => {
                  setIsTelegramModalOpen(true);
                  setTelegramToast(null);
                }}
                className="px-2 py-1 rounded-md bg-white/10 hover:bg-white/20 text-white font-bold text-[10px] uppercase shrink-0 cursor-pointer"
              >
                Setup
              </button>
            )}
            <button
              type="button"
              onClick={() => setTelegramToast(null)}
              className="p-0.5 text-white/60 hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>



      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(255, 255, 255, 0.05);
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(255, 255, 255, 0.1);
        }
        
        input[type='range']::-webkit-slider-thumb {
          appearance: none;
          width: 12px;
          height: 12px;
          background: #06b6d4;
          border-radius: 50%;
          cursor: pointer;
          box-shadow: 0 0 10px rgba(6, 182, 212, 0.5);
        }
      `}</style>
      <UserAuthModal
        isOpen={isUserAuthOpen}
        canClose={true}
        onClose={() => setIsUserAuthOpen(false)}
        onSuccess={(user) => {
          hydrateCustomUserTelegramPrefs(user);
          setCustomUser(user);
          setIsUserAuthOpen(false);
        }}
        onGoogleSignIn={Capacitor.isNativePlatform() ? undefined : handleGoogleSignIn}
      />
      {/* Native App Bottom Navigation Bar (hidden inside Editor & Fullscreen) */}
      {currentView !== 'editor' && !isFullscreen && !isInPip && (
        <nav className="fixed bottom-0 inset-x-0 z-40 bg-[#090d14]/95 backdrop-blur-md border-t border-white/[0.08] px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] grid grid-cols-5 gap-1">
          <button
            type="button"
            onClick={() => setCurrentView('home')}
            className={cn(
              "flex flex-col items-center justify-center gap-1 py-1.5 rounded-xl transition-colors cursor-pointer",
              currentView === 'home' ? "text-cyan-400" : "text-zinc-500 hover:text-zinc-300"
            )}
          >
            <Home className="w-5 h-5" />
            <span className="text-[10px] font-bold">Home</span>
          </button>

          <button
            type="button"
            onClick={() => setCurrentView('dashboard')}
            className={cn(
              "flex flex-col items-center justify-center gap-1 py-1.5 rounded-xl transition-colors cursor-pointer",
              currentView === 'dashboard' ? "text-cyan-400" : "text-zinc-500 hover:text-zinc-300"
            )}
          >
            <Folder className="w-5 h-5" />
            <span className="text-[10px] font-bold">Projects</span>
          </button>

          <button
            type="button"
            onClick={() => setCurrentView('editor')}
            className="flex flex-col items-center justify-center gap-1 py-1.5 rounded-xl text-zinc-500 hover:text-cyan-300 transition-colors cursor-pointer"
          >
            <Edit2 className="w-5 h-5" />
            <span className="text-[10px] font-bold">Editor</span>
          </button>

          <button
            type="button"
            onClick={() => setCurrentView('fonts')}
            className={cn(
              "flex flex-col items-center justify-center gap-1 py-1.5 rounded-xl transition-colors cursor-pointer",
              currentView === 'fonts' ? "text-cyan-400" : "text-zinc-500 hover:text-zinc-300"
            )}
          >
            <Type className="w-5 h-5" />
            <span className="text-[10px] font-bold">Fonts</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (firebaseUser || customUser) {
                setIsProfileOpen(true);
              } else {
                setIsUserAuthOpen(true);
              }
            }}
            className="flex flex-col items-center justify-center gap-1 py-1.5 rounded-xl text-zinc-500 hover:text-zinc-300 transition-colors cursor-pointer"
          >
            <UserIcon className="w-5 h-5" />
            <span className="text-[10px] font-bold">Profile</span>
          </button>
        </nav>
      )}

      <OfflineIndicator />
      <VideoLibraryModal
        isOpen={isVideoLibraryOpen}
        onClose={() => setIsVideoLibraryOpen(false)}
        onScanVideos={() => NativeFullscreen.scanVideos()}
        onSelectVideo={handleSelectDeviceVideo}
        onBrowseFile={() => {
          setIsVideoLibraryOpen(false);
          videoInputRef.current?.click();
        }}
      />
      <AppNotifyHost />
    </div>
  );
}

