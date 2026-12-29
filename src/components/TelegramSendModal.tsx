import React, { useEffect, useState, useCallback } from 'react';
import { Capacitor } from '@capacitor/core';
import {
  X,
  ArrowLeft,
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
  EyeOff,
  HelpCircle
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
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 16 }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          className="fixed inset-0 z-[130] bg-[#070a10] text-white flex flex-col"
        >
          {/* Sticky Full-Page Header */}
          <header className="px-4 py-3 border-b border-white/[0.07] bg-[#0a0f1a]/95 backdrop-blur-xl flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={onClose}
                className="w-9 h-9 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] flex items-center justify-center text-zinc-300 hover:text-white transition-all cursor-pointer active:scale-95 shrink-0"
                aria-label="Back"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-sky-500/25 to-blue-600/20 border border-sky-400/30 flex items-center justify-center text-sky-400 shadow-[0_0_16px_rgba(56,189,248,0.18)] shrink-0">
                  <Send className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-sm font-black text-white tracking-wider uppercase truncate">
                    TELEGRAM SEND
                  </h2>
                  <p className="text-[10.5px] text-zinc-400 truncate">
                    1-Click Subtitle Export &amp; Channel Sync
                  </p>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowGuide((prev) => !prev)}
              className={cn(
                'px-3 py-1.5 rounded-xl text-[11px] font-bold border transition-all cursor-pointer shrink-0 flex items-center gap-1.5',
                showGuide
                  ? 'bg-sky-500/20 text-sky-300 border-sky-400/40'
                  : 'bg-white/[0.04] hover:bg-white/[0.08] text-zinc-300 border-white/[0.08]'
              )}
            >
              <HelpCircle className="w-3.5 h-3.5 text-sky-400" />
              <span>{showGuide ? 'Hide Guide' : 'Setup Guide'}</span>
            </button>
          </header>

          {/* Scrollable Full-Page Content */}
          <div className="flex-1 overflow-y-auto custom-scrollbar">
            <div className="max-w-xl w-full mx-auto px-4 py-4 flex flex-col gap-3.5">
              {/* Optional Setup Guide */}
              {showGuide && (
                <div className="bg-gradient-to-br from-sky-500/[0.12] via-[#0c1526] to-[#0c111d] border border-sky-400/30 rounded-2xl p-4 flex flex-col gap-3 shadow-lg">
                  <div className="flex items-center gap-2 font-bold text-sky-300 text-xs uppercase tracking-wider">
                    <Terminal className="w-4 h-4 shrink-0 text-sky-400" />
                    <span>Quick Setup Guide (One-Time)</span>
                  </div>
                  <div className="flex flex-col gap-2.5 text-[11.5px] text-zinc-200 leading-relaxed">
                    <div className="flex items-start gap-2.5">
                      <span className="w-5 h-5 rounded-md bg-sky-500/20 border border-sky-400/30 text-sky-300 font-mono font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">1</span>
                      <span>
                        Open <span className="font-mono font-bold text-white">@BotFather</span> on Telegram, run <code className="bg-black/50 border border-white/10 px-1.5 py-0.5 rounded text-sky-300">/newbot</code>, and copy your <strong className="text-white">Bot Token</strong>.
                      </span>
                    </div>
                    <div className="flex items-start gap-2.5">
                      <span className="w-5 h-5 rounded-md bg-sky-500/20 border border-sky-400/30 text-sky-300 font-mono font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">2</span>
                      <span>
                        Add your bot as an <strong className="text-white">Administrator</strong> in your Telegram channel with <strong className="text-white">Post Messages</strong> enabled.
                      </span>
                    </div>
                    <div className="flex items-start gap-2.5">
                      <span className="w-5 h-5 rounded-md bg-sky-500/20 border border-sky-400/30 text-sky-300 font-mono font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">3</span>
                      <span>
                        Enter your Token and Channel <code className="font-mono text-sky-300">@username</code> or <code className="font-mono text-sky-300">-100...</code> ID below, then tap <strong className="text-white">Save</strong>.
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Section 1: Bot & Channel Credentials */}
              <div className="bg-[#0c111d] border border-white/[0.08] rounded-2xl p-4 flex flex-col gap-3.5 shadow-lg">
                {/* Bot Token Input */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10.5px] font-bold text-sky-300 uppercase tracking-wider flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <KeyRound className="w-3.5 h-3.5" /> Bot Token
                    </span>
                    {status?.isOwnerServerBot && status?.botConfigured && !botToken.trim() && (
                      <span className="text-[9.5px] font-mono text-emerald-400">Server Bot Active</span>
                    )}
                  </label>
                  <div className="relative">
                    <input
                      type={showToken ? 'text' : 'password'}
                      value={botToken}
                      onChange={(e) => updateBotToken(e.target.value)}
                      placeholder={
                        status?.isOwnerServerBot && status?.botConfigured
                          ? 'Owner default active (custom ke liye daalein)'
                          : '123456789:ABCdefGHIjklMNOpqrsTUVwxyz'
                      }
                      autoComplete="off"
                      className="w-full bg-[#070a10] border border-white/[0.09] focus:border-sky-400/60 rounded-xl pl-3.5 pr-10 py-2.5 text-xs font-mono text-white placeholder-zinc-600 outline-none transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowToken((prev) => !prev)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-zinc-400 hover:text-white cursor-pointer"
                      title={showToken ? 'Hide Bot Token' : 'Show Bot Token'}
                    >
                      {showToken ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {/* Channel ID / Username Input */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10.5px] font-bold text-sky-300 uppercase tracking-wider flex items-center gap-1.5">
                    <Radio className="w-3.5 h-3.5" /> Channel (@username or ID)
                  </label>
                  <input
                    type="text"
                    value={channelId}
                    onChange={(e) => updateChannelId(e.target.value)}
                    placeholder={
                      status?.isOwnerServerBot && status?.defaultChannel
                        ? status.defaultChannel
                        : '@my_anime_channel or -1001234567890'
                    }
                    className="w-full bg-[#070a10] border border-white/[0.09] focus:border-sky-400/60 rounded-xl px-3.5 py-2.5 text-xs font-mono text-white placeholder-zinc-600 outline-none transition-all"
                  />
                  <span className="text-[10px] text-zinc-500">
                    Public: <code className="text-zinc-300">@channel</code> • Private: <code className="text-zinc-300">-100...</code> ID
                  </span>
                </div>
              </div>

              {/* Section 2: Format & Caption */}
              <div className="bg-[#0c111d] border border-white/[0.08] rounded-2xl p-4 flex flex-col gap-3.5 shadow-lg">
                {/* Export File Format Selector */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10.5px] font-bold text-sky-300 uppercase tracking-wider flex items-center gap-1.5">
                    <FileCode2 className="w-3.5 h-3.5" /> File Format
                  </label>
                  <div className="grid grid-cols-4 gap-2 bg-[#070a10] p-1 rounded-xl border border-white/[0.06]">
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
                          'py-2 px-2 rounded-lg text-xs font-bold transition-all cursor-pointer',
                          format === opt.id
                            ? 'bg-gradient-to-r from-sky-500/25 to-blue-500/25 text-sky-300 border border-sky-400/40 shadow-[0_0_12px_rgba(56,189,248,0.15)]'
                            : 'text-zinc-400 hover:text-white border border-transparent'
                        )}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Extra Caption */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10.5px] font-bold text-sky-300 uppercase tracking-wider flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <MessageSquare className="w-3.5 h-3.5" /> Extra Caption
                    </span>
                    <span className="text-[10px] font-mono text-zinc-500">{captionTemplate.length}/300</span>
                  </label>
                  <textarea
                    rows={2}
                    maxLength={300}
                    value={captionTemplate}
                    onChange={(e) => updateCaption(e.target.value)}
                    placeholder="Optional: e.g. Join @YourChannel"
                    className="w-full bg-[#070a10] border border-white/[0.09] focus:border-sky-400/60 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-zinc-600 outline-none transition-all resize-none custom-scrollbar"
                  />

                  {/* Telegram Message Bubble Preview */}
                  <div className="bg-[#070a10] border-l-2 border-l-sky-400 border border-white/[0.06] rounded-xl px-3 py-2.5 text-[11px] text-zinc-200 font-mono whitespace-pre-wrap break-words leading-relaxed">
                    <span className="text-[9.5px] uppercase tracking-wider text-sky-400 font-sans font-bold block mb-1">
                      Message Preview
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
                    Tags: <code className="text-zinc-300">{'{name}'}</code>,{' '}
                    <code className="text-zinc-300">{'{lines}'}</code>,{' '}
                    <code className="text-zinc-300">{'{format}'}</code>
                  </span>
                </div>
              </div>

              {/* Feedback */}
              {feedback && (
                <div
                  className={cn(
                    'rounded-2xl px-3.5 py-2.5 text-xs flex items-start gap-2.5 border',
                    feedback.type === 'success'
                      ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                      : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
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
          </div>

          {/* Sticky Bottom Action Bar */}
          <footer className="px-4 py-3 border-t border-white/[0.07] bg-[#0a0f1a]/95 backdrop-blur-xl shrink-0">
            <div className="max-w-xl w-full mx-auto flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleTestConnection}
                  disabled={testing}
                  className="px-3 py-2.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] text-zinc-200 border border-white/[0.09] text-xs font-bold transition-all cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
                >
                  <RefreshCw className={cn('w-3.5 h-3.5', testing && 'animate-spin')} />
                  <span>{testing ? 'Testing...' : 'Test Bot'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleSavePrefs}
                  disabled={saving}
                  className="px-3.5 py-2.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 text-xs font-bold transition-all cursor-pointer disabled:opacity-50"
                >
                  {saving ? 'Saving...' : 'Save'}
                </button>
              </div>

              <button
                type="button"
                onClick={handleSendNow}
                disabled={sending || !hasActiveProject || !hasReadyBot || !hasReadyChannel}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-sky-400 to-blue-500 hover:from-sky-300 hover:to-blue-400 text-zinc-950 font-black text-xs uppercase tracking-wider shadow-[0_0_20px_rgba(56,189,248,0.3)] transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1.5"
                title={hasActiveProject ? `Send ${activeProjectName}` : 'No subtitle project open'}
              >
                <Send className={cn('w-3.5 h-3.5', sending && 'animate-pulse')} />
                <span>{sending ? 'Sending...' : `Send (${subtitleLinesCount})`}</span>
              </button>
            </div>
          </footer>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
