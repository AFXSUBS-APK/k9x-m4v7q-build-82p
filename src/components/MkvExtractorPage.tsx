import React, { useEffect, useRef, useState } from 'react';
import { get as idbGet, set as idbSet, del as idbDel } from 'idb-keyval';
import {
  FileVideo,
  Upload,
  Subtitles,
  Type,
  Download,
  Check,
  Sparkles,
  Loader2,
  ArrowRight,
  AlertCircle,
  Film,
  Trash2
} from 'lucide-react';
import {
  scanMkvFile,
  extractMkvSubtitles,
  MkvScanResult,
  MkvAttachmentFont,
  ExtractedSubtitleTrack
} from '../lib/mkvExtractor';

interface MkvExtractorPageProps {
  currentVideoFile?: File | null;
  onImportSubtitleContent: (fileName: string, content: string) => Promise<void> | void;
  onInstallFontFile: (file: File) => Promise<void>;
  onNotify?: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

function formatDurationMs(ms: number | null): string {
  if (!ms || ms <= 0) return '--:--';
  const totalSec = Math.floor(ms / 1000);
  const s = totalSec % 60;
  const totalMin = Math.floor(totalSec / 60);
  const m = totalMin % 60;
  const h = Math.floor(totalMin / 60);
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `${m}:${String(s).padStart(2, '0')}`;
}

const MKV_CACHE_KEY = 'afx_mkv_extractor_session_v1';
const MKV_CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutes (> 10 min)

interface MkvCachedSession {
  selectedFile: File | null;
  scanResult: MkvScanResult | null;
  extractedSubs: Record<number, ExtractedSubtitleTrack>;
  installedFontIds: Record<string, boolean>;
  expiresAt: number;
}

let inMemoryMkvSession: MkvCachedSession | null = null;

export function MkvExtractorPage({
  currentVideoFile,
  onImportSubtitleContent,
  onInstallFontFile,
  onNotify
}: MkvExtractorPageProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const validMem = inMemoryMkvSession && inMemoryMkvSession.expiresAt > Date.now() ? inMemoryMkvSession : null;
  const [selectedFile, setSelectedFile] = useState<File | null>(() => validMem?.selectedFile || null);
  const [isScanning, setIsScanning] = useState(false);
  const [scanResult, setScanResult] = useState<MkvScanResult | null>(() => validMem?.scanResult || null);
  const [scanError, setScanError] = useState<string | null>(null);

  const [isExtractingSubs, setIsExtractingSubs] = useState(false);
  const [extractProgress, setExtractProgress] = useState(0);
  const [extractedSubs, setExtractedSubs] = useState<Record<number, ExtractedSubtitleTrack>>(() => validMem?.extractedSubs || {});

  const [installedFontIds, setInstalledFontIds] = useState<Record<string, boolean>>(() => validMem?.installedFontIds || {});
  const [isInstallingAllFonts, setIsInstallingAllFonts] = useState(false);

  // Restore from IndexedDB if in-memory cache is empty (e.g. after app reload within 15m)
  useEffect(() => {
    if (scanResult) return;
    let cancelled = false;
    idbGet<Omit<MkvCachedSession, 'selectedFile'>>(MKV_CACHE_KEY)
      .then((saved) => {
        if (cancelled || !saved || !saved.expiresAt || saved.expiresAt <= Date.now()) {
          if (saved && saved.expiresAt <= Date.now()) idbDel(MKV_CACHE_KEY).catch(() => {});
          return;
        }
        if (saved.scanResult) {
          setScanResult(saved.scanResult);
          setExtractedSubs(saved.extractedSubs || {});
          setInstalledFontIds(saved.installedFontIds || {});
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  // Persist session in memory + IndexedDB for 15 minutes
  useEffect(() => {
    if (!scanResult) return;
    const expiresAt = Date.now() + MKV_CACHE_TTL_MS;
    inMemoryMkvSession = {
      selectedFile,
      scanResult,
      extractedSubs,
      installedFontIds,
      expiresAt
    };
    idbSet(MKV_CACHE_KEY, {
      scanResult,
      extractedSubs,
      installedFontIds,
      expiresAt
    }).catch(() => {});
  }, [selectedFile, scanResult, extractedSubs, installedFontIds]);

  const handleClearSession = () => {
    inMemoryMkvSession = null;
    idbDel(MKV_CACHE_KEY).catch(() => {});
    setSelectedFile(null);
    setScanResult(null);
    setScanError(null);
    setExtractedSubs({});
    setInstalledFontIds({});
    setExtractProgress(0);
    onNotify?.('MKV Extractor list clear ho gayi.', 'info');
  };

  const handleAnalyzeFile = async (file: File) => {
    setSelectedFile(file);
    setScanError(null);
    setScanResult(null);
    setExtractedSubs({});
    setInstalledFontIds({});
    setExtractProgress(0);
    setIsScanning(true);
    try {
      const res = await scanMkvFile(file);
      setScanResult(res);
      if (res.subtitleTracks.length === 0 && res.attachments.length === 0) {
        onNotify?.('Is MKV mein koi embedded subtitle ya font nahi mila.', 'info');
      } else {
        onNotify?.(
          `Found ${res.subtitleTracks.length} subtitle track(s) & ${res.attachments.filter((a) => a.isFont).length} font(s)!`,
          'success'
        );
      }
    } catch (err: any) {
      const msg = err?.message || 'MKV file scan karne mein error aaya.';
      setScanError(msg);
      onNotify?.(msg, 'error');
    } finally {
      setIsScanning(false);
    }
  };

  const handleExtractAllSubtitles = async () => {
    if (!scanResult) return;
    if (!selectedFile) {
      onNotify?.('Subtitles extract karne ke liye please .MKV file dubara select karein (fonts aur scan results saved hain).', 'info');
      return;
    }
    const extractable = scanResult.subtitleTracks.filter((t) => t.isTextExtractable);
    if (extractable.length === 0) {
      onNotify?.('Koi text-based subtitle track (ASS/SSA/SRT/VTT) nahi mila.', 'error');
      return;
    }
    setIsExtractingSubs(true);
    setExtractProgress(0);
    try {
      const list = await extractMkvSubtitles(
        selectedFile,
        extractable,
        scanResult.timecodeScaleNs,
        (pct) => setExtractProgress(pct)
      );
      const map: Record<number, ExtractedSubtitleTrack> = {};
      for (const item of list) map[item.trackNumber] = item;
      setExtractedSubs(map);
      onNotify?.(`${list.length} subtitle track(s) extract ho gaye!`, 'success');
    } catch (err: any) {
      onNotify?.(err?.message || 'Subtitle extract karne mein error aaya.', 'error');
    } finally {
      setIsExtractingSubs(false);
    }
  };

  const downloadBlob = (data: Uint8Array | string, fileName: string, mime = 'application/octet-stream') => {
    const blob = typeof data === 'string' ? new Blob([data], { type: 'text/plain;charset=utf-8' }) : new Blob([data], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  };

  const handleInstallSingleFont = async (att: MkvAttachmentFont) => {
    try {
      const file = new File([att.data], att.fileName, { type: att.mimeType || 'font/ttf' });
      await onInstallFontFile(file);
      setInstalledFontIds((prev) => ({ ...prev, [att.id]: true }));
    } catch (err: any) {
      onNotify?.(`Font "${att.fileName}" install nahi ho paya.`, 'error');
    }
  };

  const handleInstallAllFonts = async () => {
    if (!scanResult) return;
    const fontAtts = scanResult.attachments.filter((a) => a.isFont);
    if (fontAtts.length === 0) return;
    setIsInstallingAllFonts(true);
    let count = 0;
    for (const att of fontAtts) {
      try {
        const file = new File([att.data], att.fileName, { type: att.mimeType || 'font/ttf' });
        await onInstallFontFile(file);
        setInstalledFontIds((prev) => ({ ...prev, [att.id]: true }));
        count++;
      } catch {}
    }
    setIsInstallingAllFonts(false);
    onNotify?.(`${count}/${fontAtts.length} embedded fonts Font Manager mein install ho gaye!`, 'success');
  };

  const fontAttachments = scanResult?.attachments.filter((a) => a.isFont) || [];
  const otherAttachments = scanResult?.attachments.filter((a) => !a.isFont) || [];
  const hasExtractableSubs = (scanResult?.subtitleTracks.some((t) => t.isTextExtractable)) ?? false;
  const isCurrentVideoMkv = !!currentVideoFile && /\.(mkv|webm|mka)$/i.test(currentVideoFile.name);

  return (
    <div className="relative z-10 flex flex-col gap-3.5 sm:gap-5 w-full mx-auto pb-10">
      <input
        ref={fileInputRef}
        type="file"
        accept=".mkv,.webm,.mka,video/x-matroska,video/webm"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleAnalyzeFile(f);
          e.target.value = '';
        }}
      />

      {/* Sleek Dark-Glass App Header */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 px-0.5 pt-1">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-fuchsia-500/12 border border-fuchsia-500/25 flex items-center justify-center shrink-0">
            <FileVideo className="w-4 h-4 text-fuchsia-300" strokeWidth={2.1} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="text-base font-extrabold tracking-tight text-white truncate">
                MKV Extractor
              </h2>
              <span className="text-[10px] font-bold uppercase tracking-wider text-fuchsia-300 bg-fuchsia-500/10 border border-fuchsia-500/20 px-2 py-0.5 rounded-full shrink-0">
                Subtitles + Fonts
              </span>
            </div>
            <p className="text-[11px] text-zinc-400 truncate leading-tight">
              .mkv file se embedded .ASS / .SRT aur .TTF / .OTF fonts 1-tap mein nikalein
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {isCurrentVideoMkv && currentVideoFile && (
            <button
              type="button"
              onClick={() => handleAnalyzeFile(currentVideoFile)}
              disabled={isScanning}
              className="px-3 py-2 rounded-xl bg-[#0e1b33] hover:bg-[#132547] border border-cyan-500/30 text-cyan-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer active:scale-95 transition-all"
            >
              <Film className="w-3.5 h-3.5" />
              <span>Use Editor MKV</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isScanning}
            className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-fuchsia-600 to-cyan-600 hover:from-fuchsia-500 hover:to-cyan-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-lg shadow-fuchsia-950/30 cursor-pointer active:scale-95 transition-all"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>{selectedFile ? 'Pick Another MKV' : 'Select .MKV File'}</span>
          </button>
        </div>
      </div>

      {/* Empty State */}
      {!selectedFile && !isScanning && (
        <div
          onClick={() => fileInputRef.current?.click()}
          className="bg-[#090d15] border border-dashed border-white/[0.14] hover:border-fuchsia-400/50 rounded-2xl py-14 px-4 flex flex-col items-center justify-center text-center cursor-pointer transition-colors"
        >
          <div className="w-12 h-12 rounded-2xl bg-fuchsia-500/10 border border-fuchsia-500/25 flex items-center justify-center mb-3 text-fuchsia-300">
            <FileVideo className="w-6 h-6" />
          </div>
          <p className="text-sm font-bold text-white mb-1">Apni .MKV Anime File Choose Karein</p>
          <p className="text-xs text-zinc-400 max-w-sm leading-relaxed">
            App bina internet ke phone par hi MKV ke andar chhupe{' '}
            <span className="text-cyan-300 font-semibold">.ASS / .SRT subtitles</span> aur{' '}
            <span className="text-pink-300 font-semibold">.TTF / .OTF fonts</span> scan aur extract karega.
          </p>
        </div>
      )}

      {/* Scanning State */}
      {isScanning && (
        <div className="bg-[#090d15] border border-white/[0.08] rounded-2xl p-6 flex items-center gap-3">
          <Loader2 className="w-5 h-5 text-cyan-400 animate-spin shrink-0" />
          <div>
            <div className="text-sm font-bold text-white">MKV Header Scan ho raha hai...</div>
            <div className="text-xs text-zinc-400">{selectedFile?.name}</div>
          </div>
        </div>
      )}

      {/* Error State */}
      {scanError && (
        <div className="bg-red-950/30 border border-red-500/30 rounded-2xl p-4 flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
          <div className="text-xs text-red-200">{scanError}</div>
        </div>
      )}

      {/* Scan Summary */}
      {scanResult && (
        <>
          <div className="bg-[#090d15] border border-white/[0.08] rounded-2xl p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="text-xs sm:text-sm font-bold text-white truncate">{scanResult.fileName}</div>
              <div className="flex flex-wrap items-center gap-2 mt-1 text-[11px] text-zinc-400 font-mono">
                <span>{formatBytes(scanResult.fileSize)}</span>
                <span>•</span>
                <span>Duration: {formatDurationMs(scanResult.durationMs)}</span>
                <span>•</span>
                <span className="text-cyan-300">{scanResult.subtitleTracks.length} Subtitles</span>
                <span>•</span>
                <span className="text-pink-300">{fontAttachments.length} Fonts</span>
              </div>
            </div>
            <button
              type="button"
              onClick={handleClearSession}
              className="px-2.5 py-1.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/25 text-rose-300 text-[11px] font-bold flex items-center gap-1 cursor-pointer active:scale-95 shrink-0"
              title="Clear extracted MKV data"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear</span>
            </button>
          </div>

          {/* Embedded Fonts Section */}
          <div className="bg-[#090d15] border border-white/[0.08] rounded-2xl p-3.5 sm:p-4 flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-pink-500/12 border border-pink-500/25 flex items-center justify-center text-pink-300">
                  <Type className="w-3.5 h-3.5" />
                </div>
                <div>
                  <h3 className="text-xs sm:text-sm font-bold text-white">
                    Embedded Fonts ({fontAttachments.length})
                  </h3>
                  <p className="text-[10.5px] text-zinc-400">
                    1-tap mein Font Manager &amp; JASSUB preview mein install karein
                  </p>
                </div>
              </div>

              {fontAttachments.length > 0 && (
                <button
                  type="button"
                  onClick={handleInstallAllFonts}
                  disabled={isInstallingAllFonts}
                  className="px-3 py-1.5 rounded-xl bg-pink-500/15 hover:bg-pink-500/25 border border-pink-500/35 text-pink-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer active:scale-95 transition-all"
                >
                  {isInstallingAllFonts ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5" />
                  )}
                  <span>Install All Fonts</span>
                </button>
              )}
            </div>

            {fontAttachments.length === 0 ? (
              <div className="text-xs text-zinc-500 py-3 px-1">
                Is MKV file mein koi embedded font attachment nahi mila.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {fontAttachments.map((att) => {
                  const isInstalled = !!installedFontIds[att.id];
                  return (
                    <div
                      key={att.id}
                      className="flex items-center justify-between gap-2 bg-white/[0.03] border border-white/[0.06] rounded-xl px-3 py-2"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-white truncate">{att.fileName}</div>
                        <div className="text-[10px] font-mono text-zinc-400 uppercase">
                          {att.extension || 'FONT'} • {formatBytes(att.size)}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleInstallSingleFont(att)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer active:scale-95 transition-all border ${
                            isInstalled
                              ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                              : 'bg-pink-500/15 hover:bg-pink-500/25 border-pink-500/30 text-pink-200'
                          }`}
                        >
                          {isInstalled ? <Check className="w-3 h-3" /> : <Type className="w-3 h-3" />}
                          <span>{isInstalled ? 'Installed' : 'Install'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => downloadBlob(att.data, att.fileName, att.mimeType)}
                          title="Save font file"
                          className="p-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] text-zinc-300 cursor-pointer active:scale-95"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {otherAttachments.length > 0 && (
              <div className="text-[10.5px] text-zinc-500 pt-1">
                + {otherAttachments.length} other attachment(s):{' '}
                {otherAttachments.map((o) => o.fileName).join(', ')}
              </div>
            )}
          </div>

          {/* Embedded Subtitles Section */}
          <div className="bg-[#090d15] border border-white/[0.08] rounded-2xl p-3.5 sm:p-4 flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-cyan-500/12 border border-cyan-500/25 flex items-center justify-center text-cyan-300">
                  <Subtitles className="w-3.5 h-3.5" />
                </div>
                <div>
                  <h3 className="text-xs sm:text-sm font-bold text-white">
                    Embedded Subtitles ({scanResult.subtitleTracks.length})
                  </h3>
                  <p className="text-[10.5px] text-zinc-400">
                    Extract karke seedha Visual Editor mein kholein ya .ASS/.SRT save karein
                  </p>
                </div>
              </div>

              {hasExtractableSubs && (
                <button
                  type="button"
                  onClick={handleExtractAllSubtitles}
                  disabled={isExtractingSubs}
                  className="px-3.5 py-1.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-[#070a10] text-xs font-extrabold flex items-center gap-1.5 cursor-pointer active:scale-95 transition-all"
                >
                  {isExtractingSubs ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Extracting {extractProgress}%</span>
                    </>
                  ) : (
                    <>
                      <Subtitles className="w-3.5 h-3.5" />
                      <span>{Object.keys(extractedSubs).length > 0 ? 'Re-Extract Subtitles' : 'Extract Subtitles'}</span>
                    </>
                  )}
                </button>
              )}
            </div>

            {isExtractingSubs && (
              <div className="w-full h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-cyan-400 to-fuchsia-400 transition-all duration-150"
                  style={{ width: `${Math.max(4, extractProgress)}%` }}
                />
              </div>
            )}

            {scanResult.subtitleTracks.length === 0 ? (
              <div className="text-xs text-zinc-500 py-3 px-1">
                Is MKV file mein koi embedded subtitle track nahi mila.
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                {scanResult.subtitleTracks.map((track) => {
                  const ext = extractedSubs[track.trackNumber];
                  return (
                    <div
                      key={track.trackNumber}
                      className="flex flex-wrap items-center justify-between gap-2.5 bg-white/[0.03] border border-white/[0.06] rounded-xl px-3 py-2.5"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-white/[0.08] text-zinc-300">
                            Track #{track.trackNumber}
                          </span>
                          <span className="text-[10px] font-mono font-bold uppercase px-1.5 py-0.5 rounded bg-cyan-500/15 border border-cyan-500/30 text-cyan-300">
                            {track.format.toUpperCase()}
                          </span>
                          <span className="text-[10px] font-mono font-bold uppercase px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-emerald-300">
                            {track.language}
                          </span>
                          {ext && (
                            <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-fuchsia-500/15 border border-fuchsia-500/30 text-fuchsia-300">
                              {ext.lineCount} lines
                            </span>
                          )}
                        </div>
                        <div className="text-xs font-semibold text-white mt-1 truncate">
                          {track.name || `Subtitle Track ${track.trackNumber} (${track.codecId})`}
                        </div>
                        {!track.isTextExtractable && (
                          <div className="text-[10.5px] text-amber-300/90 mt-0.5">
                            Bitmap track ({track.codecId}) — image-based PGS/VobSub text mein extract nahi hota.
                          </div>
                        )}
                      </div>

                      {ext && (
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => downloadBlob(ext.content, ext.fileName, 'text/plain;charset=utf-8')}
                            className="px-2.5 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] text-zinc-200 text-[11px] font-bold flex items-center gap-1 cursor-pointer active:scale-95"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>Save .{ext.format.toUpperCase()}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onImportSubtitleContent(ext.fileName, ext.content)}
                            className="px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-[#070a10] text-[11px] font-extrabold flex items-center gap-1 cursor-pointer active:scale-95"
                          >
                            <span>Open in Editor</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

