import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Capacitor } from '@capacitor/core';
import {
  X,
  Film,
  Upload,
  Download,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  Type,
  AudioLines,
  Image as ImageIcon,
  Square,
  Trash2,
  RefreshCw,
  Scissors,
  Clock
} from 'lucide-react';
import { Subtitle, formatTime } from '../lib/subtitleUtils';

export interface FFmpegProbeInfo {
  duration: number;
  width: number;
  height: number;
  fps: number;
  formatName: string;
  sizeBytes: number;
  videoCodec: string | null;
  audioCodec: string | null;
  audioChannels: number;
  audioSampleRate: number;
  hasVideo: boolean;
  hasAudio: boolean;
}

interface FFmpegCapabilities {
  ffmpegAvailable: boolean;
  ffprobeAvailable: boolean;
  libassEnabled: boolean;
  subtitlesFilterEnabled: boolean;
  libx264Enabled: boolean;
  libvpxVp9Enabled: boolean;
  ffmpegVersion: string;
  bundledFonts: string[];
  maxUploadMB: number;
  activeRenders: number;
  maxConcurrentRenders: number;
}

interface RenderJobView {
  status: 'idle' | 'running' | 'done' | 'error' | 'cancelled';
  progress: number;
  currentTimeSec: number;
  totalDurationSec: number;
  speed: string;
  fps: number;
  outputFileName: string | null;
  outputSizeBytes: number;
  error: string | null;
  startedAt: number | null;
  completedAt: number | null;
  commandSummary: string;
  downloadUrl: string | null;
}

interface FFmpegStudioModalProps {
  isOpen: boolean;
  onClose: () => void;
  loadedVideoFile: File | null;
  loadedVideoUrl?: string | null;
  loadedVideoName: string;
  currentTime: number;
  activeSubtitle: Subtitle | null;
  generateAssContent: () => string;
  onWaveformExtracted: (peaks: number[], duration: number, sourceLabel: string) => void;
  onShowToast?: (type: 'success' | 'error', message: string) => void;
  initialTab?: 'export' | 'preview' | 'media';
}

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

export function FFmpegStudioModal({
  isOpen,
  onClose,
  loadedVideoFile,
  loadedVideoUrl = null,
  loadedVideoName,
  currentTime,
  activeSubtitle,
  generateAssContent,
  onWaveformExtracted,
  onShowToast,
  initialTab = 'export',
}: FFmpegStudioModalProps) {
  const [activeTab, setActiveTab] = useState<'export' | 'preview' | 'media'>(initialTab);
  const [caps, setCaps] = useState<FFmpegCapabilities | null>(null);
  const [capsLoading, setCapsLoading] = useState(false);

  const [sessionId, setSessionId] = useState<string | null>(null);
  const [sessionFileName, setSessionFileName] = useState<string>('');
  const [probe, setProbe] = useState<FFmpegProbeInfo | null>(null);
  const [uploadedFonts, setUploadedFonts] = useState<string[]>([]);

  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Export options
  const [outputFormat, setOutputFormat] = useState<'mp4' | 'mkv' | 'webm'>('mp4');
  const [preset, setPreset] = useState<'ultrafast' | 'superfast' | 'veryfast' | 'faster' | 'fast' | 'medium'>('veryfast');
  const [crf, setCrf] = useState(20);
  const [resolution, setResolution] = useState<'source' | '1920x1080' | '1280x720' | '854x480' | '720x1280'>('source');
  const [audioMode, setAudioMode] = useState<'aac' | 'copy' | 'opus' | 'mute'>('aac');
  const [startTimeInput, setStartTimeInput] = useState('');
  const [endTimeInput, setEndTimeInput] = useState('');
  const [job, setJob] = useState<RenderJobView | null>(null);

  // Frame preview
  const [previewTimestamp, setPreviewTimestamp] = useState<number>(0);
  const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null);
  const [isRenderingPreview, setIsRenderingPreview] = useState(false);

  // Waveform extraction
  const [isExtractingWave, setIsExtractingWave] = useState(false);
  const [isUploadingFont, setIsUploadingFont] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const fontInputRef = useRef<HTMLInputElement | null>(null);
  const pollTimerRef = useRef<number | null>(null);
  const lastPreviewUrlRef = useRef<string | null>(null);
  const lastAutoUploadFileRef = useRef<File | null>(null);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      setPreviewTimestamp(Number((currentTime || 0).toFixed(2)));
    }
  }, [isOpen, initialTab]);

  // Fetch server FFmpeg capabilities on open
  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    setCapsLoading(true);
    fetch('/api/ffmpeg/capabilities')
      .then((r) => r.json())
      .then((data) => {
        if (!cancelled) setCaps(data);
      })
      .catch(() => {
        if (!cancelled) setErrorMsg('FFmpeg backend check fail hua.');
      })
      .finally(() => {
        if (!cancelled) setCapsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen]);

  // Clean up object URLs on unmount
  useEffect(() => {
    return () => {
      if (lastPreviewUrlRef.current) {
        URL.revokeObjectURL(lastPreviewUrlRef.current);
      }
      if (pollTimerRef.current !== null) {
        window.clearInterval(pollTimerRef.current);
      }
    };
  }, []);

  // Poll running render job
  useEffect(() => {
    if (pollTimerRef.current !== null) {
      window.clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
    if (!sessionId || job?.status !== 'running') return;

    pollTimerRef.current = window.setInterval(async () => {
      try {
        const res = await fetch(`/api/ffmpeg/session/${sessionId}/status`);
        if (!res.ok) return;
        const data = await res.json();
        if (data?.job) {
          setJob(data.job);
          if (data.job.status === 'done') {
            onShowToast?.('success', `Hardsub video ready: ${data.job.outputFileName}`);
          } else if (data.job.status === 'error') {
            setErrorMsg(data.job.error || 'FFmpeg render failed');
          }
        }
      } catch {
        // ignore temporary polling errors
      }
    }, 1000);

    return () => {
      if (pollTimerRef.current !== null) {
        window.clearInterval(pollTimerRef.current);
        pollTimerRef.current = null;
      }
    };
  }, [sessionId, job?.status, onShowToast]);

  const uploadMediaFile = useCallback((file: File) => {
    setErrorMsg(null);
    setIsUploading(true);
    setUploadProgress(0);
    setJob(null);

    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/ffmpeg/session/upload', true);
    xhr.setRequestHeader('x-file-name', encodeURIComponent(file.name));
    xhr.setRequestHeader('Content-Type', 'application/octet-stream');

    xhr.upload.onprogress = (ev) => {
      if (ev.lengthComputable && ev.total > 0) {
        setUploadProgress(Math.round((ev.loaded / ev.total) * 100));
      }
    };

    xhr.onload = () => {
      setIsUploading(false);
      try {
        const data = JSON.parse(xhr.responseText || '{}');
        if (xhr.status >= 200 && xhr.status < 300 && data.sessionId) {
          setSessionId(data.sessionId);
          setSessionFileName(data.fileName || file.name);
          setProbe(data.probe || null);
          setUploadedFonts([]);
          setUploadProgress(100);
          lastAutoUploadFileRef.current = file;
          if (data.probe?.duration && !endTimeInput) {
            setPreviewTimestamp((prev) => Math.min(prev, data.probe.duration));
          }
          onShowToast?.('success', `Video ready for FFmpeg: ${data.fileName || file.name}`);
        } else {
          setErrorMsg(data.error || 'Upload fail hua.');
        }
      } catch {
        setErrorMsg('Server response parse nahi hua.');
      }
    };

    xhr.onerror = () => {
      setIsUploading(false);
      setErrorMsg('Network error during video upload.');
    };

    xhr.send(file);
  }, [endTimeInput, onShowToast]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      uploadMediaFile(file);
    }
    e.target.value = '';
  };

  const handleFontUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !sessionId) return;

    setIsUploadingFont(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/ffmpeg/session/${sessionId}/font`, {
        method: 'POST',
        headers: {
          'x-file-name': encodeURIComponent(file.name),
          'Content-Type': 'application/octet-stream',
        },
        body: file,
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Font upload fail hua.');
      } else {
        setUploadedFonts(data.uploadedFonts || []);
        onShowToast?.('success', `libass font added: ${data.fileName}`);
      }
    } catch {
      setErrorMsg('Font upload network error.');
    } finally {
      setIsUploadingFont(false);
    }
  };

  const handleStartRender = async () => {
    if (!sessionId) {
      setErrorMsg('Pehle video upload ya sync karein.');
      return;
    }
    setErrorMsg(null);
    const assContent = generateAssContent();
    try {
      const res = await fetch(`/api/ffmpeg/session/${sessionId}/render`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          assContent,
          outputFormat,
          preset,
          crf,
          resolution,
          audioMode: outputFormat === 'webm' && audioMode === 'copy' ? 'opus' : audioMode,
          startTime: startTimeInput.trim() === '' ? undefined : Number(startTimeInput),
          endTime: endTimeInput.trim() === '' ? undefined : Number(endTimeInput),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Render start nahi ho paya.');
        return;
      }
      setJob(data.job);
    } catch {
      setErrorMsg('Render request failed.');
    }
  };

  const handleCancelRender = async () => {
    if (!sessionId) return;
    try {
      const res = await fetch(`/api/ffmpeg/session/${sessionId}/cancel`, { method: 'POST' });
      const data = await res.json();
      if (data?.job) setJob(data.job);
    } catch {
      // ignore
    }
  };

  const handleRenderPreviewFrame = async (targetTs?: number, format: 'jpeg' | 'png' = 'jpeg') => {
    if (!sessionId) {
      setErrorMsg('Pehle video upload ya sync karein.');
      return;
    }
    const ts = targetTs !== undefined ? targetTs : previewTimestamp;
    setPreviewTimestamp(ts);
    setIsRenderingPreview(true);
    setErrorMsg(null);

    try {
      const res = await fetch(`/api/ffmpeg/session/${sessionId}/preview-frame`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          assContent: generateAssContent(),
          timestamp: ts,
          format,
        }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        setErrorMsg(errData.error || 'Frame preview render fail hua.');
        return;
      }

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      if (format === 'png') {
        const a = document.createElement('a');
        a.href = url;
        a.download = `libass_frame_${ts.toFixed(2).replace('.', '-')}s.png`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.setTimeout(() => URL.revokeObjectURL(url), 4000);
        onShowToast?.('success', 'Lossless libass PNG frame download ho gaya!');
        return;
      }
      if (lastPreviewUrlRef.current) URL.revokeObjectURL(lastPreviewUrlRef.current);
      lastPreviewUrlRef.current = url;
      setPreviewImageUrl(url);
    } catch {
      setErrorMsg('Frame preview network error.');
    } finally {
      setIsRenderingPreview(false);
    }
  };

  const handleExtractWaveform = async () => {
    if (!sessionId) {
      setErrorMsg('Pehle media file sync/upload karein.');
      return;
    }
    setIsExtractingWave(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/ffmpeg/session/${sessionId}/waveform`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ peaksPerSec: 10 }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Waveform extract fail hua.');
        return;
      }
      if (Array.isArray(data.peaks) && data.peaks.length > 0) {
        onWaveformExtracted(data.peaks, data.duration || 0, 'FFmpeg PCM');
        onShowToast?.('success', `FFmpeg real waveform loaded (${data.peaks.length} peaks)!`);
      }
    } catch {
      setErrorMsg('Waveform extraction network error.');
    } finally {
      setIsExtractingWave(false);
    }
  };

  const handleResetSession = async () => {
    if (sessionId) {
      fetch(`/api/ffmpeg/session/${sessionId}`, { method: 'DELETE' }).catch(() => {});
    }
    setSessionId(null);
    setSessionFileName('');
    setProbe(null);
    setUploadedFonts([]);
    setJob(null);
    setErrorMsg(null);
    if (lastPreviewUrlRef.current) {
      URL.revokeObjectURL(lastPreviewUrlRef.current);
      lastPreviewUrlRef.current = null;
    }
    setPreviewImageUrl(null);
    lastAutoUploadFileRef.current = null;
  };

  const syncLoadedVideoFromEditor = async () => {
    if (loadedVideoFile) {
      await uploadMediaFile(loadedVideoFile);
      return;
    }
    if (!loadedVideoUrl) return;
    try {
      setIsUploading(true);
      setUploadProgress(5);
      setStatusMessage('Reading video from device storage...');
      const res = await fetch(loadedVideoUrl);
      if (!res.ok) throw new Error('Could not read device video file.');
      const blob = await res.blob();
      const file = new File([blob], loadedVideoName || 'video.mp4', {
        type: blob.type || 'video/mp4',
      });
      await uploadMediaFile(file);
    } catch (err: any) {
      setIsUploading(false);
      onShowToast?.('error', err?.message || 'Device video read karne mein error aaya.');
    }
  };

  if (!isOpen) return null;

  const canUseLoadedVideo =
    (Boolean(loadedVideoFile) && (!sessionId || lastAutoUploadFileRef.current !== loadedVideoFile)) ||
    (!loadedVideoFile && Boolean(loadedVideoUrl) && !sessionId);

  return (
    <div
      className="fixed inset-0 z-[130] bg-black/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[92dvh] bg-[#0b0e14] border border-white/10 rounded-2xl shadow-2xl overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 sm:px-5 py-3.5 bg-[#090c12] border-b border-white/[0.08] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500/25 to-cyan-500/20 border border-emerald-400/30 flex items-center justify-center text-emerald-300 shrink-0">
              <Film className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-white truncate">
                FFmpeg &amp; libass Studio
              </h2>
              <p className="text-[11px] text-zinc-400 truncate">
                {capsLoading
                  ? 'Checking server engine...'
                  : caps?.ffmpegAvailable
                  ? `libass ${caps.libassEnabled ? 'ready' : 'unavailable'} • ${caps.bundledFonts.length} studio fonts`
                  : 'FFmpeg check pending'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Media Session Strip */}
        <div className="px-4 sm:px-5 py-3 bg-white/[0.02] border-b border-white/[0.06] flex flex-wrap items-center justify-between gap-2.5 shrink-0">
          <input
            ref={fileInputRef}
            type="file"
            accept="video/*,audio/*,.mkv,.avi,.flv,.ts,.mov,.m4v,.wmv,.mp4,.webm"
            className="hidden"
            onChange={handleFileChange}
          />

          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            {sessionId ? (
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span className="text-xs font-semibold text-white truncate">{sessionFileName}</span>
                </div>
                {probe && (
                  <p className="text-[10.5px] font-mono text-zinc-400 truncate mt-0.5">
                    {probe.hasVideo ? `${probe.width}×${probe.height} @ ${probe.fps}fps` : 'Audio only'}
                    {' • '}
                    {formatTime(probe.duration)}
                    {' • '}
                    {formatBytes(probe.sizeBytes)}
                    {probe.audioCodec ? ` • ${probe.audioCodec.toUpperCase()}` : ''}
                  </p>
                )}
              </div>
            ) : (
              <div className="min-w-0">
                <p className="text-xs font-medium text-zinc-200">
                  {loadedVideoName ? `Editor video loaded: ${loadedVideoName}` : 'Koi video select karein'}
                </p>
                <p className="text-[10.5px] text-zinc-500">
                  MP4, MKV, WebM, MOV, AVI supported (max {caps?.maxUploadMB || 450} MB)
                </p>
              </div>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {canUseLoadedVideo && (loadedVideoFile || loadedVideoUrl) && (
              <button
                type="button"
                disabled={isUploading}
                onClick={syncLoadedVideoFromEditor}
                className="px-3 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/35 text-emerald-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isUploading ? 'animate-spin' : ''}`} />
                <span>Sync Editor Video</span>
              </button>
            )}
            <button
              type="button"
              disabled={isUploading}
              onClick={() => fileInputRef.current?.click()}
              className="px-3 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{sessionId ? 'Change File' : 'Upload Media'}</span>
            </button>
            {sessionId && (
              <button
                type="button"
                onClick={handleResetSession}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-400 hover:bg-rose-500/10 border border-transparent hover:border-rose-500/20 cursor-pointer"
                title="Clear server session"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Upload progress */}
        {isUploading && (
          <div className="px-5 py-2 bg-cyan-500/10 border-b border-cyan-500/20 shrink-0">
            <div className="flex items-center justify-between text-[11px] text-cyan-200 mb-1">
              <span className="flex items-center gap-1.5">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Video server par upload ho rahi hai...
              </span>
              <span className="font-mono font-bold">{uploadProgress}%</span>
            </div>
            <div className="h-1.5 rounded-full bg-black/40 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-cyan-400 to-emerald-400 transition-all duration-150"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
          </div>
        )}

        {/* Tabs */}
        <div className="px-4 sm:px-5 pt-3 border-b border-white/[0.06] flex items-center gap-1.5 shrink-0 overflow-x-auto">
          {[
            { id: 'export', label: 'Hardsub Export', icon: Film },
            { id: 'preview', label: 'libass Frame Check', icon: ImageIcon },
            { id: 'media', label: 'Fonts & Waveform', icon: Type },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as any)}
                className={`px-3 py-2 rounded-t-xl text-xs font-semibold flex items-center gap-1.5 border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'border-cyan-400 text-cyan-200 bg-cyan-500/10'
                    : 'border-transparent text-zinc-400 hover:text-white hover:bg-white/[0.04]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {errorMsg && (
            <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 px-3.5 py-2.5 text-xs text-rose-200 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <span className="flex-1 break-words">{errorMsg}</span>
              <button
                type="button"
                onClick={() => setErrorMsg(null)}
                className="text-rose-300/70 hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {activeTab === 'export' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="space-y-1">
                  <span className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">Container Format</span>
                  <select
                    value={outputFormat}
                    onChange={(e) => setOutputFormat(e.target.value as any)}
                    className="w-full bg-[#070a10] border border-white/10 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-cyan-400/50"
                  >
                    <option value="mp4">MP4 (H.264 — Best compatibility)</option>
                    <option value="mkv">MKV (H.264 — Anime archive)</option>
                    <option value="webm">WebM (VP9 — Compact web video)</option>
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">Encoding Speed</span>
                  <select
                    value={preset}
                    onChange={(e) => setPreset(e.target.value as any)}
                    disabled={outputFormat === 'webm'}
                    className="w-full bg-[#070a10] border border-white/10 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-cyan-400/50 disabled:opacity-40"
                  >
                    <option value="ultrafast">Ultrafast (Fastest preview)</option>
                    <option value="superfast">Superfast</option>
                    <option value="veryfast">Veryfast (Recommended)</option>
                    <option value="faster">Faster</option>
                    <option value="fast">Fast</option>
                    <option value="medium">Medium (Best compression)</option>
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">Resolution</span>
                  <select
                    value={resolution}
                    onChange={(e) => setResolution(e.target.value as any)}
                    className="w-full bg-[#070a10] border border-white/10 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-cyan-400/50"
                  >
                    <option value="source">Original Resolution</option>
                    <option value="1920x1080">1080p (1920×1080)</option>
                    <option value="1280x720">720p (1280×720)</option>
                    <option value="854x480">480p (854×480)</option>
                    <option value="720x1280">Vertical Shorts (720×1280)</option>
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">Audio Track</span>
                  <select
                    value={audioMode}
                    onChange={(e) => setAudioMode(e.target.value as any)}
                    className="w-full bg-[#070a10] border border-white/10 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-cyan-400/50"
                  >
                    <option value="aac">AAC Stereo (192 kbps)</option>
                    <option value="copy" disabled={outputFormat === 'webm'}>Stream Copy (No re-encode)</option>
                    <option value="opus">Opus (128 kbps)</option>
                    <option value="mute">Remove Audio</option>
                  </select>
                </label>
              </div>

              {/* Quality CRF */}
              <div className="rounded-xl bg-white/[0.02] border border-white/[0.07] p-3.5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-zinc-300 uppercase tracking-wider">Video Quality (CRF)</span>
                  <span className="text-xs font-mono font-bold text-cyan-300">
                    CRF {crf} {crf <= 18 ? '(High)' : crf <= 23 ? '(Balanced)' : '(Compact)'}
                  </span>
                </div>
                <input
                  type="range"
                  min={15}
                  max={32}
                  value={crf}
                  onChange={(e) => setCrf(Number(e.target.value))}
                  className="w-full accent-cyan-400 cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-zinc-500">
                  <span>Crisper (Bigger file)</span>
                  <span>Smaller file</span>
                </div>
              </div>

              {/* Optional Clip Trim */}
              <div className="rounded-xl bg-white/[0.02] border border-white/[0.07] p-3.5 space-y-2.5">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-zinc-300 uppercase tracking-wider">
                  <Scissors className="w-3.5 h-3.5 text-amber-400" />
                  <span>Optional Clip Trim (Quick Test Render)</span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="number"
                    min={0}
                    step={0.1}
                    placeholder="Start sec (e.g. 0)"
                    value={startTimeInput}
                    onChange={(e) => setStartTimeInput(e.target.value)}
                    className="bg-[#070a10] border border-white/10 rounded-lg px-3 py-1.5 text-xs text-white font-mono outline-none focus:border-amber-400/50"
                  />
                  <input
                    type="number"
                    min={0}
                    step={0.1}
                    placeholder={probe ? `End sec (max ${probe.duration.toFixed(1)})` : 'End sec (optional)'}
                    value={endTimeInput}
                    onChange={(e) => setEndTimeInput(e.target.value)}
                    className="bg-[#070a10] border border-white/10 rounded-lg px-3 py-1.5 text-xs text-white font-mono outline-none focus:border-amber-400/50"
                  />
                </div>
              </div>

              {/* Job status box */}
              {job && job.status !== 'idle' && (
                <div className="rounded-xl bg-[#0e1424] border border-white/10 p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {job.status === 'running' && <Loader2 className="w-4 h-4 text-cyan-400 animate-spin" />}
                      {job.status === 'done' && <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
                      {(job.status === 'error' || job.status === 'cancelled') && (
                        <AlertTriangle className="w-4 h-4 text-amber-400" />
                      )}
                      <span className="text-xs font-bold text-white uppercase tracking-wider">
                        {job.status === 'running'
                          ? `Burning libass Subtitles • ${job.progress}%`
                          : job.status === 'done'
                          ? 'Render Complete!'
                          : job.status === 'cancelled'
                          ? 'Cancelled'
                          : 'Render Failed'}
                      </span>
                    </div>
                    <div className="text-[11px] font-mono text-zinc-400">
                      {job.speed ? `${job.speed} • ` : ''}
                      {job.fps ? `${job.fps} fps` : ''}
                    </div>
                  </div>

                  <div className="h-2 rounded-full bg-black/50 overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 ${
                        job.status === 'done'
                          ? 'bg-emerald-400'
                          : job.status === 'error'
                          ? 'bg-rose-500'
                          : 'bg-gradient-to-r from-cyan-400 via-sky-400 to-emerald-400'
                      }`}
                      style={{ width: `${job.progress}%` }}
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px] text-zinc-400">
                    <span className="font-mono">
                      {formatTime(job.currentTimeSec)} / {formatTime(job.totalDurationSec)}
                    </span>
                    {job.outputSizeBytes > 0 && (
                      <span className="font-mono text-emerald-300">Output: {formatBytes(job.outputSizeBytes)}</span>
                    )}
                  </div>

                  {job.status === 'done' && job.downloadUrl && (
                    <a
                      href={job.downloadUrl}
                      download={job.outputFileName || 'hardsub.mp4'}
                      className="w-full py-2.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold text-xs flex items-center justify-center gap-2 transition-colors"
                    >
                      <Download className="w-4 h-4" />
                      <span>Download {job.outputFileName}</span>
                    </a>
                  )}
                </div>
              )}

              {/* Actions */}
              <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                {job?.status === 'running' ? (
                  <button
                    type="button"
                    onClick={handleCancelRender}
                    className="px-4 py-2.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-rose-200 text-xs font-bold flex items-center gap-2 cursor-pointer"
                  >
                    <Square className="w-3.5 h-3.5 fill-current" />
                    <span>Cancel Render</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={!sessionId || isUploading || !caps?.libassEnabled}
                    onClick={handleStartRender}
                    className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-emerald-500 hover:from-cyan-400 hover:to-emerald-400 text-zinc-950 text-xs font-extrabold uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>Burn Subtitles ({outputFormat.toUpperCase()})</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {activeTab === 'preview' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-2 bg-[#070a10] border border-white/10 rounded-xl px-3 py-1.5">
                  <Clock className="w-3.5 h-3.5 text-cyan-400" />
                  <input
                    type="number"
                    min={0}
                    step={0.1}
                    value={previewTimestamp}
                    onChange={(e) => setPreviewTimestamp(Number(e.target.value) || 0)}
                    className="w-20 bg-transparent text-xs font-mono text-white outline-none"
                  />
                  <span className="text-[10px] text-zinc-500">sec</span>
                </div>

                <button
                  type="button"
                  onClick={() => handleRenderPreviewFrame(Number((currentTime || 0).toFixed(2)))}
                  disabled={!sessionId || isRenderingPreview}
                  className="px-3 py-1.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-zinc-200 text-xs font-semibold cursor-pointer disabled:opacity-40"
                >
                  Current Frame ({formatTime(currentTime)})
                </button>

                {activeSubtitle && (
                  <button
                    type="button"
                    onClick={() =>
                      handleRenderPreviewFrame(
                        Number(((activeSubtitle.start + activeSubtitle.end) / 2).toFixed(2))
                      )
                    }
                    disabled={!sessionId || isRenderingPreview}
                    className="px-3 py-1.5 rounded-xl bg-purple-500/15 hover:bg-purple-500/25 border border-purple-400/30 text-purple-200 text-xs font-semibold cursor-pointer disabled:opacity-40"
                  >
                    Active Line Midpoint
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => handleRenderPreviewFrame(undefined, 'jpeg')}
                  disabled={!sessionId || isRenderingPreview}
                  className="ml-auto px-4 py-1.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-zinc-950 text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
                >
                  {isRenderingPreview ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ImageIcon className="w-3.5 h-3.5" />}
                  <span>Render Frame</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleRenderPreviewFrame(undefined, 'png')}
                  disabled={!sessionId || isRenderingPreview}
                  className="px-3.5 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/35 text-emerald-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
                  title="Download lossless PNG frame rendered by libass"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Save PNG</span>
                </button>
              </div>

              <div className="rounded-xl border border-white/10 bg-black min-h-[240px] flex items-center justify-center overflow-hidden">
                {previewImageUrl ? (
                  <img
                    src={previewImageUrl}
                    alt="libass preview frame"
                    className="w-full max-h-[420px] object-contain"
                  />
                ) : (
                  <div className="p-8 text-center space-y-1.5">
                    <ImageIcon className="w-8 h-8 text-zinc-600 mx-auto" />
                    <p className="text-xs text-zinc-400">
                      Exact Aegisub / <span className="font-mono text-cyan-300">libass</span> output check karne ke liye upar button dabayein.
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'media' && (
            <div className="space-y-4">
              {/* Real FFmpeg Waveform Extraction */}
              <div className="rounded-xl bg-white/[0.02] border border-white/[0.08] p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 text-xs font-bold text-white">
                    <AudioLines className="w-4 h-4 text-emerald-400" />
                    <span>Real FFmpeg Audio Waveform</span>
                  </div>
                  <p className="text-[11px] text-zinc-400">
                    MKV, AC3, DTS aur HEVC anime videos ke liye accurate PCM peaks seedhe FFmpeg se decode karke waveform board mein bhejein.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={!sessionId || isExtractingWave}
                  onClick={handleExtractWaveform}
                  className="px-4 py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/35 text-emerald-200 text-xs font-bold flex items-center gap-2 cursor-pointer disabled:opacity-40 shrink-0"
                >
                  {isExtractingWave ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <AudioLines className="w-3.5 h-3.5" />}
                  <span>{isExtractingWave ? 'Decoding...' : 'Extract Waveform'}</span>
                </button>
              </div>

              {/* Bundled + Session Custom Fonts */}
              <div className="rounded-xl bg-white/[0.02] border border-white/[0.08] p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h4 className="text-xs font-bold text-white">Fonts in libass Renderer</h4>
                    <p className="text-[11px] text-zinc-400">
                      Apne custom .ttf / .otf fonts upload karein taaki burned video mein exact styling aaye.
                    </p>
                  </div>
                  <input
                    ref={fontInputRef}
                    type="file"
                    accept={Capacitor.isNativePlatform() ? "*/*" : ".ttf,.otf,.woff,.woff2"}
                    className="hidden"
                    onChange={handleFontUpload}
                  />
                  <button
                    type="button"
                    disabled={!sessionId || isUploadingFont}
                    onClick={() => fontInputRef.current?.click()}
                    className="px-3 py-1.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-xs font-semibold text-white flex items-center gap-1.5 cursor-pointer disabled:opacity-40 shrink-0"
                  >
                    {isUploadingFont ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                    <span>Add Font</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {(caps?.bundledFonts || []).map((font) => (
                    <div
                      key={font}
                      className="px-3 py-2 rounded-lg bg-[#0f1422] border border-white/[0.06] flex items-center justify-between text-xs"
                    >
                      <span className="font-mono text-zinc-200 truncate">{font}</span>
                      <span className="text-[10px] text-emerald-400 font-semibold ml-2">Studio</span>
                    </div>
                  ))}
                  {uploadedFonts.map((font) => (
                    <div
                      key={font}
                      className="px-3 py-2 rounded-lg bg-cyan-500/10 border border-cyan-500/25 flex items-center justify-between text-xs"
                    >
                      <span className="font-mono text-cyan-100 truncate">{font}</span>
                      <span className="text-[10px] text-cyan-300 font-semibold ml-2">Added</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
