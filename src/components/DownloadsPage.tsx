import React from 'react';
import {
  Download,
  Play,
  Trash2,
  FolderOpen,
  CheckCircle2,
  Loader2,
  Clock,
  HardDrive,
  RefreshCw,
  ArrowDownToLine
} from 'lucide-react';
import { cn } from '../lib/utils';

export interface UrlDownloadItem {
  cacheId: string;
  url: string;
  fileName: string;
  percent: number;
  downloadedBytes: number;
  totalBytes: number;
  speedBps?: number;
  etaSeconds?: number | null;
  status: 'downloading' | 'completed' | 'error' | 'paused';
  localPath?: string;
  proxyUrl?: string;
  savedToDevice?: boolean;
  updatedAt: number;
  expiresAt: number;
}

interface DownloadsPageProps {
  items: UrlDownloadItem[];
  onOpenInEditor: (item: UrlDownloadItem) => void;
  onSaveToDevice: (item: UrlDownloadItem) => void;
  onResumeDownload: (item: UrlDownloadItem) => void;
  onDeleteDownload: (item: UrlDownloadItem) => void;
  savingCacheId: string | null;
}

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  let val = bytes;
  let idx = 0;
  while (val >= 1024 && idx < units.length - 1) {
    val /= 1024;
    idx++;
  }
  return `${val >= 100 || idx === 0 ? val.toFixed(0) : val.toFixed(1)} ${units[idx]}`;
}

function formatEta(seconds?: number | null): string {
  if (seconds === undefined || seconds === null || !Number.isFinite(seconds) || seconds < 0) {
    return 'Calculating...';
  }
  const s = Math.ceil(seconds);
  if (s < 60) return `${s}s left`;
  const m = Math.floor(s / 60);
  const remS = s % 60;
  if (m < 60) return `${m}m ${remS}s left`;
  const h = Math.floor(m / 60);
  const remM = m % 60;
  return `${h}h ${remM}m left`;
}

function formatExpiryRemaining(expiresAt: number): string {
  const diffMs = Math.max(0, expiresAt - Date.now());
  const totalMins = Math.floor(diffMs / 60000);
  const h = Math.floor(totalMins / 60);
  const m = totalMins % 60;
  if (h > 0) return `${h}h ${m}m cache left`;
  return `${m}m cache left`;
}

export function DownloadsPage({
  items,
  onOpenInEditor,
  onSaveToDevice,
  onResumeDownload,
  onDeleteDownload,
  savingCacheId,
}: DownloadsPageProps) {
  const activeItems = items.filter((i) => i.status === 'downloading' || i.status === 'paused' || i.status === 'error');
  const completedItems = items.filter((i) => i.status === 'completed');

  return (
    <div className="relative z-10 flex flex-col gap-3.5 sm:gap-5 w-full mx-auto pb-8">
      {/* Clean Fonts-Page Header with MKV Extractor Fuchsia-Cyan Colors */}
      <div className="flex items-center justify-between gap-2 px-0.5 pt-1">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-fuchsia-500/12 border border-fuchsia-500/25 flex items-center justify-center shrink-0">
            <ArrowDownToLine className="w-4 h-4 text-fuchsia-300" strokeWidth={2.1} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="text-base font-extrabold tracking-tight text-white truncate">
                Downloads
              </h2>
              <span className="text-[10.5px] font-mono font-bold text-fuchsia-300 bg-fuchsia-500/10 border border-fuchsia-500/20 px-2 py-0.5 rounded-full shrink-0">
                {items.length}
              </span>
            </div>
            <p className="text-[10.5px] text-zinc-400 truncate leading-tight">
              Active progress, speed, ETA &amp; 24-hour cached videos
            </p>
          </div>
        </div>
      </div>

      {/* Empty State */}
      {items.length === 0 && (
        <div className="bg-[#090d15] border border-dashed border-white/[0.14] rounded-2xl py-14 px-4 flex flex-col items-center justify-center text-center">
          <div className="w-12 h-12 rounded-2xl bg-fuchsia-500/10 border border-fuchsia-500/25 flex items-center justify-center mb-3 text-fuchsia-300">
            <Download className="w-5 h-5" />
          </div>
          <h4 className="text-sm font-bold text-white mb-1">No URL downloads yet</h4>
          <p className="text-xs text-zinc-400 max-w-xs leading-relaxed">
            Open Sidebar → <span className="text-cyan-300 font-semibold">Video from URL</span> to stream &amp; cache any video here.
          </p>
        </div>
      )}

      {/* Active / In-Progress Downloads */}
      {activeItems.length > 0 && (
        <div className="flex flex-col gap-2.5">
          <div className="flex items-center justify-between px-0.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-fuchsia-300">
              Downloading / Resumable ({activeItems.length})
            </span>
          </div>

          {activeItems.map((item) => {
            const pct = Math.min(100, Math.max(0, Math.round(item.percent || 0)));
            const speedText =
              item.speedBps && item.speedBps > 0 ? `${formatBytes(item.speedBps)}/s` : 'Connecting...';

            return (
              <div
                key={item.cacheId}
                className="bg-[#090d15] border border-white/[0.08] hover:border-fuchsia-400/35 rounded-2xl p-3.5 flex flex-col gap-3 transition-colors"
              >
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex items-start gap-2.5 min-w-0 flex-1">
                    <div className="w-9 h-9 rounded-xl bg-fuchsia-500/12 border border-fuchsia-500/25 flex items-center justify-center shrink-0 mt-0.5">
                      {item.status === 'downloading' ? (
                        <Loader2 className="w-4 h-4 text-fuchsia-300 animate-spin" />
                      ) : (
                        <Clock className="w-4 h-4 text-amber-300" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <h4 className="text-xs sm:text-sm font-bold text-white break-all whitespace-normal leading-snug">
                        {item.fileName}
                      </h4>
                      <div className="flex items-center gap-2 text-[10.5px] text-zinc-400 mt-1 flex-wrap">
                        <span className="font-mono text-zinc-300">
                          {formatBytes(item.downloadedBytes)}
                          {item.totalBytes > 0 ? ` / ${formatBytes(item.totalBytes)}` : ''}
                        </span>
                        <span>•</span>
                        <span className="text-cyan-300 font-semibold">
                          {item.status === 'downloading' ? speedText : item.status === 'error' ? 'Paused / Retry' : 'Paused'}
                        </span>
                        {item.status === 'downloading' && (
                          <>
                            <span>•</span>
                            <span className="text-emerald-300 font-semibold">
                              {formatEta(item.etaSeconds)}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <span className="text-xs font-mono font-extrabold text-fuchsia-300 bg-fuchsia-500/12 border border-fuchsia-500/25 px-2 py-0.5 rounded-lg shrink-0">
                    {pct}%
                  </span>
                </div>

                {/* Progress Bar */}
                <div className="w-full h-1.5 bg-white/[0.08] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-fuchsia-500 to-cyan-400 rounded-full transition-all duration-300"
                    style={{ width: `${pct}%` }}
                  />
                </div>

                {/* Actions Row */}
                <div className="flex items-center justify-between gap-2 pt-0.5">
                  <span className="text-[10px] text-zinc-500 flex items-center gap-1">
                    <HardDrive className="w-3 h-3" />
                    {formatExpiryRemaining(item.expiresAt)}
                  </span>

                  <div className="flex items-center gap-1.5">
                    {item.status !== 'downloading' && (
                      <button
                        type="button"
                        onClick={() => onResumeDownload(item)}
                        className="h-8 px-2.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/30 text-cyan-300 text-[11px] font-bold flex items-center gap-1 cursor-pointer active:scale-95 transition-all"
                      >
                        <RefreshCw className="w-3 h-3" />
                        <span>Resume</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onOpenInEditor(item)}
                      className="h-8 px-3 rounded-xl bg-[#141824] hover:bg-[#1a2030] border border-white/[0.1] text-white text-[11px] font-semibold flex items-center gap-1 cursor-pointer active:scale-95 transition-all"
                    >
                      <Play className="w-3 h-3 fill-white" />
                      <span>Watch</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteDownload(item)}
                      className="w-8 h-8 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 text-rose-400 flex items-center justify-center cursor-pointer active:scale-95 transition-all"
                      title="Delete cached video"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Completed Downloads */}
      {completedItems.length > 0 && (
        <div className="flex flex-col gap-2.5">
          <div className="flex items-center justify-between px-0.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
              Completed ({completedItems.length})
            </span>
          </div>

          {completedItems.map((item) => {
            const isSaving = savingCacheId === item.cacheId;
            return (
              <div
                key={item.cacheId}
                className="bg-[#090d15] border border-white/[0.08] hover:border-white/[0.14] rounded-2xl p-3.5 flex flex-col gap-3 transition-colors"
              >
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex items-start gap-2.5 min-w-0 flex-1">
                    <div className="w-9 h-9 rounded-xl bg-emerald-500/12 border border-emerald-500/25 flex items-center justify-center shrink-0 mt-0.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h4 className="text-xs sm:text-sm font-bold text-white break-all whitespace-normal leading-snug">
                        {item.fileName}
                      </h4>
                      <div className="flex items-center gap-2 text-[10.5px] text-zinc-400 mt-1 flex-wrap">
                        <span className="font-mono text-zinc-300">
                          {item.totalBytes > 0 ? formatBytes(item.totalBytes) : 'Ready'}
                        </span>
                        <span>•</span>
                        <span className="text-emerald-300 font-semibold">100% Ready</span>
                        <span>•</span>
                        <span className="text-zinc-500">{formatExpiryRemaining(item.expiresAt)}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-1.5">
                  <button
                    type="button"
                    onClick={() => onOpenInEditor(item)}
                    className="h-8 px-3 rounded-xl bg-[#141824] hover:bg-[#1a2030] border border-white/[0.1] text-white text-[11px] font-semibold flex items-center gap-1 cursor-pointer active:scale-95 transition-all"
                  >
                    <Play className="w-3 h-3 fill-white" />
                    <span>Open</span>
                  </button>
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={() => onSaveToDevice(item)}
                    className="h-8 px-3 rounded-xl bg-gradient-to-r from-fuchsia-600 to-cyan-600 hover:from-fuchsia-500 hover:to-cyan-500 disabled:opacity-60 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer active:scale-95 transition-all"
                  >
                    {isSaving ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <FolderOpen className="w-3.5 h-3.5" />
                    )}
                    <span>{isSaving ? 'Saving...' : 'Save to Folder'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteDownload(item)}
                    className="w-8 h-8 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 text-rose-400 flex items-center justify-center cursor-pointer active:scale-95 transition-all"
                    title="Delete cached video"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

