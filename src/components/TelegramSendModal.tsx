import React, { useEffect, useState, useCallback } from 'react';
import { Capacitor } from '@capacitor/core';
import {
  X,
  Send,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Radio,
  FileCode2,
  MessageSquare,
  ShieldCheck,
  Terminal,
  KeyRound,
  Eye,
  EyeOff
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';

export type TelegramExportFormat = 'original' | 'ass' | 'srt' | 'vtt';

export interface TelegramPrefs {
  botToken: string;
  channelId: string;
  format: TelegramExportFormat;
  captionTemplate: string;
}

export interface TelegramServerStatus {
  botConfigured: boolean;
  botUsername: string | null;
  botName: string | null;
  defaultChannel: string;
  isOwnerServerBot?: boolean;
  warning?: string;
}

const PREFS_KEY = 'afx_telegram_prefs_v1';

export function getStoredTelegramPrefs(): TelegramPrefs {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) {
      return { botToken: '', channelId: '', format: 'original', captionTemplate: '' };
    }
    const parsed = JSON.parse(raw);
    const fmt = parsed?.format;
    return {
      botToken: typeof parsed?.botToken === 'string' ? parsed.botToken : '',
      channelId: typeof parsed?.channelId === 'string' ? parsed.channelId : '',
      format: fmt === 'ass' || fmt === 'srt' || fmt === 'vtt' || fmt === 'original' ? fmt : 'original',
      captionTemplate: typeof parsed?.captionTemplate === 'string' ? parsed.captionTemplate : ''
    };
  } catch {
    return { botToken: '', channelId: '', format: 'original', captionTemplate: '' };
  }
}

export function saveStoredTelegramPrefs(prefs: TelegramPrefs): void {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage errors
  }
}

export function buildTelegramCaption(params: {
  fileName: string;
  linesCount: number;
  format: string;
  extraCaption?: string;
}): string {
  const fmtUpper = params.format.toUpperCase();
  const originalCaption = `📄 ${params.fileName}\n🎞 ${params.linesCount} lines • ${fmtUpper}`;

  const extra = (params.extraCaption || '')
    .replace(/\{name\}/gi, params.fileName)
    .replace(/\{lines\}/gi, String(params.linesCount))
    .replace(/\{format\}/gi, fmtUpper)
    .trim();

  if (!extra) return originalCaption;
  return `${originalCaption}\n\n${extra}`.slice(0, 1024);
}

interface TelegramSendModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeProjectName?: string;
  subtitleLinesCount?: number;
  hasActiveProject?: boolean;
  getAuthToken?: () => Promise<string | null>;
  onSendCurrentProject: (overridePrefs?: TelegramPrefs) => Promise<boolean>;
  onPersistToCloud?: (prefs: TelegramPrefs) => Promise<void>;
  onPrefsSaved?: (prefs: TelegramPrefs) => void;
}

export function TelegramSendModal({
  isOpen,
  onClose,
  activeProjectName = 'Subtitle Project',
  subtitleLinesCount = 0,
  hasActiveProject = true,
  getAuthToken,
  onSendCurrentProject,
  onPersistToCloud,
  onPrefsSaved
}: TelegramSendModalProps) {
  const [status, setStatus] = useState<TelegramServerStatus | null>(null);
  const [loadingStatus, setLoadingStatus] = useState(false);

  const [botToken, setBotToken] = useState('');
  const [showToken, setShowToken] = useState(false);
  const [channelId, setChannelId] = useState('');
  const [format, setFormat] = useState<TelegramExportFormat>('original');
  const [captionTemplate, setCaptionTemplate] = useState('');

  const [testing, setTesting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [sending, setSending] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const fetchStatus = useCallback(async () => {
    setLoadingStatus(true);
    try {
      if (Capacitor.isNativePlatform()) {
        const saved = getStoredTelegramPrefs();
        if (saved.botToken.trim()) {
          const tgRes = await fetch(`https://api.telegram.org/bot${saved.botToken.trim()}/getMe`);
          const tgData = await tgRes.json();
          if (tgData?.ok && tgData?.result) {
            setStatus({
              botConfigured: true,
              botUsername: tgData.result.username || null,
              botName: tgData.result.first_name || 'Telegram Bot',
              defaultChannel: saved.channelId || '',
              isOwnerServerBot: false
            });
            return;
          }
        }
        setStatus({
          botConfigured: false,
          botUsername: null,
          botName: null,
          defaultChannel: saved.channelId || '',
          isOwnerServerBot: false
        });
        return;
      }

      const headers: Record<string, string> = {};
      if (getAuthToken) {
        const token = await getAuthToken();
        if (token) headers.Authorization = `Bearer ${token}`;
      }
      const res = await fetch('/api/telegram/status', { headers });
      const data: TelegramServerStatus = await res.json();
      setStatus(data);

      // Only pre-fill server default channel for verified owner using server bot
      if (data?.isOwnerServerBot && data?.defaultChannel) {
        setChannelId((prev) => {
          if (prev.trim().length > 0) return prev;
          const updatedPrefs: TelegramPrefs = {
            ...getStoredTelegramPrefs(),
            channelId: data.defaultChannel
          };
          saveStoredTelegramPrefs(updatedPrefs);
          return data.defaultChannel;
        });
      }
    } catch {
      setStatus({
        botConfigured: false,
        botUsername: null,
        botName: null,
        defaultChannel: '',
        isOwnerServerBot: false
      });
    } finally {
      setLoadingStatus(false);
    }
  }, [getAuthToken]);

  useEffect(() => {
    if (!isOpen) return;
    const saved = getStoredTelegramPrefs();
    setBotToken(saved.botToken);
    setChannelId(saved.channelId);
    setFormat(saved.format);
    setCaptionTemplate(saved.captionTemplate);
    setShowToken(false);
    setFeedback(null);
    fetchStatus();
  }, [isOpen, fetchStatus]);

  // Auto-save locally on every change so settings stay saved permanently
  const persistLocal = (next: TelegramPrefs) => {
    saveStoredTelegramPrefs(next);
  };

  const updateBotToken = (val: string) => {
    setBotToken(val);
    persistLocal({ botToken: val.trim(), channelId: channelId.trim(), format, captionTemplate });
  };

  const updateChannelId = (val: string) => {
    setChannelId(val);
    persistLocal({ botToken: botToken.trim(), channelId: val.trim(), format, captionTemplate });
  };

  const updateFormat = (nextFmt: TelegramExportFormat) => {
    setFormat(nextFmt);
    persistLocal({ botToken: botToken.trim(), channelId: channelId.trim(), format: nextFmt, captionTemplate });
  };

  const updateCaption = (val: string) => {
    setCaptionTemplate(val);
    persistLocal({ botToken: botToken.trim(), channelId: channelId.trim(), format, captionTemplate: val });
  };

  const buildCurrentPrefs = (): TelegramPrefs => ({
    botToken: botToken.trim().slice(0, 150),
    channelId: channelId.trim().slice(0, 120),
    format,
    captionTemplate: captionTemplate.slice(0, 300)
  });

  const persistEverywhere = async (prefs: TelegramPrefs) => {
    saveStoredTelegramPrefs(prefs);
    if (onPrefsSaved) onPrefsSaved(prefs);
    if (onPersistToCloud) {
      await onPersistToCloud(prefs);
    }
  };

  const handleSavePrefs = async () => {
    const prefs = buildCurrentPrefs();
    setSaving(true);
    try {
      await persistEverywhere(prefs);
      setFeedback({
        type: 'success',
        message: 'Bot Token, Channel aur Format permanently save ho gaye! Ab bar-bar daalna nahi padega.'
      });
    } finally {
      setSaving(false);
    }
  };

  const handleTestConnection = async () => {
    const prefs = buildCurrentPrefs();
    setTesting(true);
    setFeedback(null);
    try {
      await persistEverywhere(prefs);

      if (Capacitor.isNativePlatform()) {
        const token = prefs.botToken.trim();
        const chatId = prefs.channelId.trim();
        if (!token) {
          setFeedback({ type: 'error', message: 'APK mein apna Telegram Bot Token (BotFather se) daalein.' });
          return;
        }
        const meRes = await fetch(`https://api.telegram.org/bot${token}/getMe`);
        const meData = await meRes.json();
        if (!meData?.ok || !meData?.result) {
          setFeedback({ type: 'error', message: meData?.description || 'Invalid Telegram Bot Token.' });
          return;
        }
        const botUsername = meData.result.username || meData.result.first_name || 'Bot';
        if (chatId) {
          const chatRes = await fetch(`https://api.telegram.org/bot${token}/getChat?chat_id=${encodeURIComponent(chatId)}`);
          const chatData = await chatRes.json();
          if (!chatData?.ok || !chatData?.result) {
            setFeedback({
              type: 'error',
              message: chatData?.description || `Channel "${chatId}" nahi mila. Bot ko channel mein Admin banayein.`
            });
            return;
          }
          setFeedback({
            type: 'success',
            message: `Connected! Bot @${botUsername} -> "${chatData.result.title || chatId}" ready hai.`
          });
        } else {
          setFeedback({
            type: 'success',
            message: `Bot @${botUsername} active hai! Ab Channel ID (@channel ya -100...) daalein.`
          });
        }
        return;
      }

      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (getAuthToken) {
        const authToken = await getAuthToken();
        if (authToken) headers.Authorization = `Bearer ${authToken}`;
      }
      const res = await fetch('/api/telegram/test', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          botToken: prefs.botToken || undefined,
          chatId: prefs.channelId || (status?.isOwnerServerBot ? status?.defaultChannel : '') || ''
        })
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setFeedback({ type: 'error', message: data.error || 'Connection test fail hua.' });
      } else {
        setFeedback({
          type: 'success',
          message: data.chatTitle
            ? `Connected! Bot @${data.botUsername} -> "${data.chatTitle}" ready hai.`
            : data.message || `Bot @${data.botUsername} active hai!`
        });
      }
    } catch (err: any) {
      setFeedback({ type: 'error', message: err?.message || 'Network error' });
    } finally {
      setTesting(false);
    }
  };

  const handleSendNow = async () => {
    const prefs = buildCurrentPrefs();
    setSending(true);
    setFeedback(null);
    try {
      await persistEverywhere(prefs);
      const ok = await onSendCurrentProject(prefs);
      if (ok) {
        onClose();
      }
    } finally {
      setSending(false);
    }
  };

  const hasReadyBot = Boolean(botToken.trim()) || Boolean(status?.isOwnerServerBot && status?.botConfigured);
  const hasReadyChannel = Boolean(channelId.trim()) || Boolean(status?.isOwnerServerBot && status?.defaultChannel);

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[130] flex items-center justify-center p-3 sm:p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/85 backdrop-blur-md"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            className="bg-[#0b0e14] border border-sky-500/20 w-full max-w-lg rounded-2xl overflow-hidden shadow-2xl relative z-10 flex flex-col max-h-[92dvh]"
          >
            {/* Header */}
            <div className="px-4 py-3 border-b border-white/[0.06] flex items-center justify-between bg-[#0f1322] shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-sky-500/15 border border-sky-500/30 flex items-center justify-center text-sky-400">
                  <Send className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-white tracking-tight uppercase">
                    Telegram Channel Send
                  </h2>
                  <p className="text-[10.5px] text-zinc-400">
                    Apna Bot Token aur Channel set karein — hamesha saved rahega
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 text-zinc-400 hover:text-white rounded-lg hover:bg-white/[0.05] transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="p-4 overflow-y-auto custom-scrollbar flex flex-col gap-3 min-h-0">
              {/* Status Strip */}
              <div className="bg-[#101424] border border-white/[0.06] rounded-xl px-3 py-2.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className={cn(
                      'w-8 h-8 rounded-lg flex items-center justify-center border shrink-0',
                      hasReadyBot && hasReadyChannel
                        ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-400'
                        : 'bg-sky-500/10 border-sky-500/25 text-sky-400'
                    )}
                  >
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-xs font-bold text-white block truncate">
                      {loadingStatus
                        ? 'Checking status...'
                        : botToken.trim()
                        ? 'Custom Bot Token Saved'
                        : status?.isOwnerServerBot && status?.botConfigured
                        ? `@${status.botUsername || 'ServerBot'} (Owner Default Ready)`
                        : 'Apna Telegram Bot Connect Karein'}
                    </span>
                    <span className="text-[10.5px] text-zinc-400 block truncate">
                      {channelId.trim()
                        ? `Target Channel: ${channelId.trim()}`
                        : status?.isOwnerServerBot && status?.defaultChannel
                        ? `Server Default: ${status.defaultChannel}`
                        : 'Bot Token + Channel ID neeche fill karein'}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowGuide((prev) => !prev)}
                  className="px-2.5 py-1 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] text-[10.5px] font-bold text-sky-300 border border-white/[0.07] cursor-pointer shrink-0"
                >
                  {showGuide ? 'Hide Guide' : 'How to Setup?'}
                </button>
              </div>

              {/* Optional Setup Guide */}
              {showGuide && (
                <div className="bg-sky-500/10 border border-sky-500/25 rounded-xl p-3 flex flex-col gap-1.5 text-xs text-sky-100">
                  <div className="flex items-center gap-2 font-bold text-sky-300 text-[11px]">
                    <Terminal className="w-3.5 h-3.5 shrink-0" />
                    <span>30-Second Setup (Ek Baar Karna Hai):</span>
                  </div>
                  <ol className="list-decimal list-inside space-y-1 text-[10.5px] text-sky-100/90 leading-relaxed">
                    <li>
                      Telegram par <span className="font-mono font-bold text-white">@BotFather</span> open karke <code className="bg-black/40 px-1 rounded">/newbot</code> banayein aur Bot Token copy karein.
                    </li>
                    <li>
                      Apne Telegram Channel me us Bot ko <span className="font-bold text-white">Administrator</span> add karein (&quot;Post Messages&quot; ON).
                    </li>
                    <li>
                      Neeche apna Bot Token aur Channel <code className="font-mono text-white">@username</code> (ya <code className="font-mono text-white">-100...</code> ID) daal kar <span className="font-bold text-white">Save</span> dabayein — hamesha save rahega!
                    </li>
                  </ol>
                </div>
              )}

              {/* Bot Token Input (visible for all .app users) */}
              <div className="flex flex-col gap-1">
                <label className="text-[10.5px] font-bold text-sky-300 uppercase tracking-wider flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <KeyRound className="w-3.5 h-3.5" /> Telegram Bot Token
                  </span>
                  {status?.isOwnerServerBot && status?.botConfigured && !botToken.trim() && (
                    <span className="text-[9.5px] font-mono text-emerald-400">Optional (Server Bot Active)</span>
                  )}
                </label>
                <div className="relative">
                  <input
                    type={showToken ? 'text' : 'password'}
                    value={botToken}
                    onChange={(e) => updateBotToken(e.target.value)}
                    placeholder={
                      status?.isOwnerServerBot && status?.botConfigured
                        ? 'Owner default active (custom bot ke liye token daalein)'
                        : '123456789:ABCdefGHIjklMNOpqrsTUVwxyz'
                    }
                    autoComplete="off"
                    className="w-full bg-[#131729] border border-white/[0.08] focus:border-sky-500/50 rounded-xl pl-3 pr-10 py-2 text-xs font-mono text-white placeholder-zinc-500 outline-none transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowToken((prev) => !prev)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-zinc-400 hover:text-white cursor-pointer"
                    title={showToken ? 'Hide Bot Token' : 'Show Bot Token'}
                  >
                    {showToken ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
                <span className="text-[10px] text-zinc-500">
                  Aapke browser + aapke private account me hamesha safe saved rehta hai.
                </span>
              </div>

              {/* Channel ID / Username Input */}
              <div className="flex flex-col gap-1">
                <label className="text-[10.5px] font-bold text-sky-300 uppercase tracking-wider flex items-center gap-1.5">
                  <Radio className="w-3.5 h-3.5" /> Telegram Channel (@username ya Chat ID)
                </label>
                <input
                  type="text"
                  value={channelId}
                  onChange={(e) => updateChannelId(e.target.value)}
                  placeholder={
                    status?.isOwnerServerBot && status?.defaultChannel
                      ? status.defaultChannel
                      : '@my_anime_channel ya -1001234567890'
                  }
                  className="w-full bg-[#131729] border border-white/[0.08] focus:border-sky-500/50 rounded-xl px-3 py-2 text-xs font-mono text-white placeholder-zinc-500 outline-none transition-all"
                />
                <span className="text-[10px] text-zinc-500">
                  Public: <code className="text-zinc-300">@channelname</code> • Private: <code className="text-zinc-300">-100...</code> ID
                </span>
              </div>

              {/* Export File Format Selector */}
              <div className="flex flex-col gap-1">
                <label className="text-[10.5px] font-bold text-sky-300 uppercase tracking-wider flex items-center gap-1.5">
                  <FileCode2 className="w-3.5 h-3.5" /> File Format (1-Click Send)
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {(
                    [
                      { id: 'original', label: 'Original' },
                      { id: 'ass', label: '.ASS' },
                      { id: 'srt', label: '.SRT' },
                      { id: 'vtt', label: '.VTT' }
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updateFormat(opt.id)}
                      className={cn(
                        'py-1.5 px-2 rounded-lg text-xs font-bold border transition-all cursor-pointer',
                        format === opt.id
                          ? 'bg-sky-500/20 text-sky-300 border-sky-400/50'
                          : 'bg-[#131729] text-zinc-400 border-white/[0.06] hover:text-white'
                      )}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Extra Caption (Original Caption ke niche add hoga) */}
              <div className="flex flex-col gap-1">
                <label className="text-[10.5px] font-bold text-sky-300 uppercase tracking-wider flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <MessageSquare className="w-3.5 h-3.5" /> Extra Caption (Niche Add Hoga)
                  </span>
                  <span className="text-[9.5px] font-mono text-zinc-400">{captionTemplate.length}/300</span>
                </label>
                <textarea
                  rows={2}
                  maxLength={300}
                  value={captionTemplate}
                  onChange={(e) => updateCaption(e.target.value)}
                  placeholder="Optional: Jo bhi likhoge woh original caption ke niche add ho jayega (e.g. Join @YourChannel)"
                  className="w-full bg-[#131729] border border-white/[0.08] focus:border-sky-500/50 rounded-xl px-3 py-2 text-xs text-white placeholder-zinc-500 outline-none transition-all resize-none custom-scrollbar"
                />
                <div className="bg-[#0d101d] border border-white/[0.05] rounded-lg px-2.5 py-2 text-[10.5px] text-zinc-300 font-mono whitespace-pre-wrap break-words leading-relaxed">
                  <span className="text-[9px] uppercase tracking-wider text-sky-400/80 font-sans font-bold block mb-1">
                    Telegram Caption Preview:
                  </span>
                  {(() => {
                    const dotIdx = activeProjectName.lastIndexOf('.');
                    const origExt =
                      dotIdx !== -1 && ['ass', 'srt', 'vtt'].includes(activeProjectName.substring(dotIdx + 1).toLowerCase())
                        ? activeProjectName.substring(dotIdx + 1).toLowerCase()
                        : 'ass';
                    const targetExt = format === 'original' ? origExt : format;
                    const baseName = dotIdx !== -1 ? activeProjectName.substring(0, dotIdx) : activeProjectName;
                    const previewFileName = `${baseName || 'subtitle'}.${targetExt}`;
                    return buildTelegramCaption({
                      fileName: previewFileName,
                      linesCount: subtitleLinesCount,
                      format: targetExt,
                      extraCaption: captionTemplate
                    });
                  })()}
                </div>
                <span className="text-[10px] text-zinc-500">
                  Original caption hamesha upar send hoga. Tags: <code className="text-zinc-300">{'{name}'}</code>,{' '}
                  <code className="text-zinc-300">{'{lines}'}</code>,{' '}
                  <code className="text-zinc-300">{'{format}'}</code>
                </span>
              </div>

              {/* Feedback */}
              {feedback && (
                <div
                  className={cn(
                    'rounded-xl px-3 py-2 text-xs flex items-start gap-2 border',
                    feedback.type === 'success'
                      ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-300'
                      : 'bg-rose-500/10 border-rose-500/25 text-rose-300'
                  )}
                >
                  {feedback.type === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  )}
                  <span>{feedback.message}</span>
                </div>
              )}
            </div>

            {/* Footer Buttons - always visible */}
            <div className="px-4 py-3 border-t border-white/[0.06] bg-[#0f1322] flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleTestConnection}
                  disabled={testing}
                  className="px-2.5 py-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] text-zinc-200 border border-white/[0.08] text-xs font-bold transition-all cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
                >
                  <RefreshCw className={cn('w-3.5 h-3.5', testing && 'animate-spin')} />
                  <span>{testing ? 'Testing...' : 'Test Bot'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleSavePrefs}
                  disabled={saving}
                  className="px-3 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 text-xs font-bold transition-all cursor-pointer disabled:opacity-50"
                >
                  {saving ? 'Saving...' : 'Save'}
                </button>
              </div>

              <button
                type="button"
                onClick={handleSendNow}
                disabled={sending || !hasActiveProject || !hasReadyBot || !hasReadyChannel}
                className="px-3.5 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-zinc-950 font-extrabold text-xs uppercase tracking-wider transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1.5"
                title={hasActiveProject ? `Send ${activeProjectName}` : 'No subtitle project open'}
              >
                <Send className={cn('w-3.5 h-3.5', sending && 'animate-pulse')} />
                <span>{sending ? 'Sending...' : `Send (${subtitleLinesCount})`}</span>
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
