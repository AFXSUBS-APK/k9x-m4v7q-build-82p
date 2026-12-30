import React, { useEffect, useMemo, useState, useCallback } from 'react';
import { Capacitor } from '@capacitor/core';
import {
  Folder,
  Film,
  ArrowLeft,
  X,
  Search,
  RefreshCw,
  FolderOpen,
  Play,
  ShieldAlert,
  Clock,
  HardDrive,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { cn } from '../lib/utils';

export interface DeviceVideoItem {
  id: string;
  name: string;
  path: string;
  contentUri: string;
  folderId: string;
  folderName: string;
  size: number;
  durationMs: number;
  width: number;
  height: number;
  dateModified: number;
}

interface VideoLibraryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onScanVideos: () => Promise<{ permissionDenied?: boolean; videos?: DeviceVideoItem[] }>;
  onSelectVideo: (video: DeviceVideoItem) => void;
  onBrowseFile: () => void;
}

function formatDuration(ms: number): string {
  if (!ms || ms <= 0) return '00:00';
  const totalSec = Math.floor(ms / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 MB';
  const gb = bytes / (1024 * 1024 * 1024);
  if (gb >= 1) return `${gb.toFixed(1)} GB`;
  const mb = bytes / (1024 * 1024);
  return `${Math.max(1, Math.round(mb))} MB`;
}

function getResLabel(w: number, h: number): string {
  const minSide = Math.min(w || 0, h || 0);
  if (minSide >= 2160) return '4K';
  if (minSide >= 1080) return '1080p';
  if (minSide >= 720) return '720p';
  if (minSide >= 480) return '480p';
  return '';
}

export const VideoLibraryModal: React.FC<VideoLibraryModalProps> = ({
  isOpen,
  onClose,
  onScanVideos,
  onSelectVideo,
  onBrowseFile,
}) => {
  const [videos, setVideos] = useState<DeviceVideoItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [selectedFolderId, setSelectedFolderId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const loadVideos = useCallback(async () => {
    if (!Capacitor.isNativePlatform()) {
      return;
    }
    setLoading(true);
    setPermissionDenied(false);
    try {
      const res = await onScanVideos();
      if (res?.permissionDenied) {
        setPermissionDenied(true);
        setVideos([]);
      } else {
        setVideos(Array.isArray(res?.videos) ? res.videos : []);
      }
    } catch {
      setVideos([]);
    } finally {
      setLoading(false);
    }
  }, [onScanVideos]);

  useEffect(() => {
    if (isOpen) {
      loadVideos();
    } else {
      setSearchQuery('');
    }
  }, [isOpen, loadVideos]);

  const folders = useMemo(() => {
    const map = new Map<
      string,
      {
        folderId: string;
        folderName: string;
        count: number;
        totalSize: number;
        latestModified: number;
        items: DeviceVideoItem[];
      }
    >();

    for (const v of videos) {
      const fid = v.folderId || v.folderName || 'Internal Storage';
      const existing = map.get(fid);
      if (existing) {
        existing.count += 1;
        existing.totalSize += v.size || 0;
        existing.latestModified = Math.max(existing.latestModified, v.dateModified || 0);
        existing.items.push(v);
      } else {
        map.set(fid, {
          folderId: fid,
          folderName: v.folderName || 'Internal Storage',
          count: 1,
          totalSize: v.size || 0,
          latestModified: v.dateModified || 0,
          items: [v],
        });
      }
    }

    return Array.from(map.values()).sort((a, b) => b.latestModified - a.latestModified);
  }, [videos]);

  const activeFolder = useMemo(
    () => folders.find((f) => f.folderId === selectedFolderId) || null,
    [folders, selectedFolderId]
  );

  const filteredVideos = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const base = activeFolder ? activeFolder.items : videos;
    if (!q) return activeFolder ? activeFolder.items : [];
    return base.filter(
      (v) =>
        v.name.toLowerCase().includes(q) ||
        v.folderName.toLowerCase().includes(q)
    );
  }, [activeFolder, videos, searchQuery]);

  const filteredFolders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return folders;
    return folders.filter((f) => f.folderName.toLowerCase().includes(q));
  }, [folders, searchQuery]);

  if (!isOpen) return null;

  const showSearchResults = Boolean(searchQuery.trim()) && !activeFolder;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[220] bg-black/80 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, y: 24, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 20, scale: 0.98 }}
          transition={{ duration: 0.16 }}
          onClick={(e) => e.stopPropagation()}
          className="w-full sm:max-w-lg h-[88vh] sm:h-[82vh] bg-[#090d14] border border-white/10 rounded-t-3xl sm:rounded-2xl flex flex-col overflow-hidden shadow-2xl"
        >
          {/* Header */}
          <div className="px-4 py-3.5 bg-[#0c111b] border-b border-white/[0.08] flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              {activeFolder ? (
                <button
                  type="button"
                  onClick={() => setSelectedFolderId(null)}
                  className="w-8 h-8 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] flex items-center justify-center text-zinc-200 shrink-0 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
              ) : (
                <div className="w-8 h-8 rounded-xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-400 shrink-0">
                  <Folder className="w-4 h-4" />
                </div>
              )}
              <div className="min-w-0">
                <h2 className="text-sm font-bold text-white truncate">
                  {activeFolder ? activeFolder.folderName : 'Video Folders'}
                </h2>
                <p className="text-[10.5px] text-zinc-400 truncate">
                  {activeFolder
                    ? `${activeFolder.count} videos • ${formatBytes(activeFolder.totalSize)}`
                    : `${folders.length} folders • ${videos.length} videos`}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={onBrowseFile}
                className="h-8 px-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-[11px] font-semibold text-zinc-200 flex items-center gap-1.5 cursor-pointer"
                title="Open System File Picker"
              >
                <FolderOpen className="w-3.5 h-3.5 text-cyan-400" />
                <span>Browse</span>
              </button>
              {Capacitor.isNativePlatform() && (
                <button
                  type="button"
                  onClick={loadVideos}
                  disabled={loading}
                  className="w-8 h-8 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 flex items-center justify-center text-zinc-300 cursor-pointer disabled:opacity-40"
                  title="Refresh Folders"
                >
                  <RefreshCw className={cn('w-3.5 h-3.5', loading && 'animate-spin')} />
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="w-8 h-8 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] flex items-center justify-center text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Search Bar */}
          <div className="px-3.5 py-2.5 border-b border-white/[0.06] bg-[#0a0f18] shrink-0">
            <div className="relative flex items-center">
              <Search className="w-4 h-4 text-zinc-500 absolute left-3 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={activeFolder ? `Search in ${activeFolder.folderName}...` : 'Search video folders or files...'}
                className="w-full bg-[#06090f] border border-white/[0.08] focus:border-cyan-500/50 rounded-xl pl-9 pr-8 py-2 text-xs text-white placeholder:text-zinc-500 outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 text-zinc-500 hover:text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto p-3 space-y-2 custom-scrollbar">
            {!Capacitor.isNativePlatform() ? (
              <div className="py-16 px-4 text-center flex flex-col items-center gap-3">
                <FolderOpen className="w-10 h-10 text-cyan-400/80" />
                <p className="text-sm font-semibold text-white">Mobile Folder Scanner</p>
                <p className="text-xs text-zinc-400 max-w-xs">
                  Phone ke saare video folders automatically Android APK me dikhte hain. Web browser me aap Browse button se video chunein.
                </p>
                <button
                  type="button"
                  onClick={onBrowseFile}
                  className="mt-1 px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold cursor-pointer"
                >
                  Browse Video File
                </button>
              </div>
            ) : loading ? (
              <div className="py-20 flex flex-col items-center justify-center gap-3 text-zinc-400">
                <RefreshCw className="w-7 h-7 text-cyan-400 animate-spin" />
                <p className="text-xs font-medium">Phone ke video folders scan ho rahe hain...</p>
              </div>
            ) : permissionDenied ? (
              <div className="py-16 px-4 text-center flex flex-col items-center gap-3">
                <ShieldAlert className="w-10 h-10 text-amber-400" />
                <p className="text-sm font-semibold text-white">Video Permission Chahiye</p>
                <p className="text-xs text-zinc-400 max-w-xs">
                  MX Player ki tarah saare video folders dikhane ke liye Storage / Video permission allow karein, ya Browse se file chunein.
                </p>
                <div className="flex items-center gap-2 mt-1">
                  <button
                    type="button"
                    onClick={loadVideos}
                    className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold cursor-pointer"
                  >
                    Allow Permission
                  </button>
                  <button
                    type="button"
                    onClick={onBrowseFile}
                    className="px-4 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-xs font-semibold text-zinc-200 cursor-pointer"
                  >
                    Browse File
                  </button>
                </div>
              </div>
            ) : activeFolder || showSearchResults ? (
              /* Videos List */
              filteredVideos.length === 0 ? (
                <div className="py-16 text-center text-xs text-zinc-500">
                  Koi video nahi mila
                </div>
              ) : (
                filteredVideos.map((video) => {
                  const resLabel = getResLabel(video.width, video.height);
                  return (
                    <button
                      key={video.id}
                      type="button"
                      onClick={() => onSelectVideo(video)}
                      className="w-full text-left bg-[#0e141f] hover:bg-[#131b2b] border border-white/[0.07] hover:border-cyan-500/40 rounded-2xl p-3 flex items-center gap-3 transition-all active:scale-[0.99] cursor-pointer"
                    >
                      <div className="w-12 h-10 rounded-xl bg-gradient-to-br from-cyan-500/20 to-indigo-500/20 border border-white/10 flex flex-col items-center justify-center shrink-0 relative">
                        <Play className="w-4 h-4 text-cyan-300 fill-cyan-300/30" />
                        {resLabel && (
                          <span className="mt-0.5 text-[8px] font-bold text-cyan-300 leading-none">
                            {resLabel}
                          </span>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-white truncate">{video.name}</p>
                        <div className="mt-1 flex items-center gap-2.5 text-[10px] text-zinc-400 font-mono">
                          <span className="flex items-center gap-1 text-cyan-300/90">
                            <Clock className="w-3 h-3" />
                            {formatDuration(video.durationMs)}
                          </span>
                          <span className="flex items-center gap-1">
                            <HardDrive className="w-3 h-3" />
                            {formatBytes(video.size)}
                          </span>
                          {!activeFolder && (
                            <span className="truncate text-amber-300/80">{video.folderName}</span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })
              )
            ) : filteredFolders.length === 0 ? (
              <div className="py-16 text-center flex flex-col items-center gap-3 text-zinc-500">
                <Film className="w-9 h-9 opacity-30" />
                <p className="text-xs">Phone me koi video folder nahi mila</p>
                <button
                  type="button"
                  onClick={onBrowseFile}
                  className="px-4 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-xs font-semibold text-zinc-200 cursor-pointer"
                >
                  Browse File Manually
                </button>
              </div>
            ) : (
              /* Folders List */
              filteredFolders.map((folder) => (
                <button
                  key={folder.folderId}
                  type="button"
                  onClick={() => setSelectedFolderId(folder.folderId)}
                  className="w-full text-left bg-[#0e141f] hover:bg-[#131b2b] border border-white/[0.07] hover:border-amber-400/35 rounded-2xl p-3.5 flex items-center justify-between gap-3 transition-all active:scale-[0.99] cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-xl bg-amber-500/15 border border-amber-400/30 flex items-center justify-center shrink-0">
                      <Folder className="w-5 h-5 text-amber-400 fill-amber-400/20" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-bold text-white truncate">
                        {folder.folderName}
                      </p>
                      <p className="text-[11px] text-zinc-400 mt-0.5">
                        {folder.count} {folder.count === 1 ? 'video' : 'videos'} • {formatBytes(folder.totalSize)}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-bold text-zinc-500 px-2">›</span>
                </button>
              ))
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

