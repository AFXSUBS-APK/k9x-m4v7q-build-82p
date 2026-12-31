import React, { useState } from 'react';
import { ArrowLeft, Archive, Search, Languages, Plus, Download, Trash2, Edit2, Cloud, RefreshCw, Send, Video } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Project } from '../lib/subtitleUtils';

interface DashboardProps {
  projects: Project[];
  onBack: () => void;
  onOpenProject: (id: string) => void;
  onCreateProject: () => void;
  onDeleteProject: (id: string) => void;
  onDownloadProject: (id: string) => void;
  onSendToTelegram?: (id: string) => void;
  onOpenTelegramSettings?: () => void;
  sendingTelegramProjectId?: string | null;
  onOpenRawEditor: (id: string) => void;
  onRenameProject: (id: string, newName: string) => void;
  activeUsername?: string | null;
  onCloudSync?: () => void;
  isSyncing?: boolean;
  cloudSyncMessage?: string | null;
  linkedVideosMap?: Record<string, { videoName: string }>;
}

export function Dashboard({ 
  projects, 
  onBack, 
  onOpenProject, 
  onCreateProject, 
  onDeleteProject, 
  onDownloadProject, 
  onSendToTelegram,
  onOpenTelegramSettings,
  sendingTelegramProjectId = null,
  onOpenRawEditor, 
  onRenameProject,
  activeUsername,
  onCloudSync,
  isSyncing = false,
  cloudSyncMessage,
  linkedVideosMap = {}
}: DashboardProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [projectToDelete, setProjectToDelete] = useState<string | null>(null);
  const [projectToRename, setProjectToRename] = useState<Project | null>(null);
  const [newProjectName, setNewProjectName] = useState('');
  const [renameError, setRenameError] = useState<string | null>(null);

  const filteredProjects = projects.filter(p => p.name.toLowerCase().includes(searchTerm.toLowerCase()));

  // Count items
  const readyCount = projects.filter(p => p.readyCount === p.subtitleCount && p.subtitleCount > 0).length;

  const handleRenameSubmit = () => {
    if (!projectToRename) return;
    const trimmed = newProjectName.trim();
    if (!trimmed) {
      setRenameError('File name khali nahi ho sakta.');
      return;
    }
    onRenameProject(projectToRename.id, trimmed);
    setProjectToRename(null);
    setNewProjectName('');
    setRenameError(null);
  };

  return (
    <>
      <AnimatePresence>
        {projectToDelete && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
               initial={{ opacity: 0 }}
               animate={{ opacity: 1 }}
               exit={{ opacity: 0 }}
               onClick={() => setProjectToDelete(null)}
               className="absolute inset-0 bg-black/75 backdrop-blur-md"
            />
            <motion.div 
              initial={{ scale: 0.96, y: 12, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.96, y: 12, opacity: 0 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="afx-studio-card afx-studio-card-rose p-6 max-w-sm w-full z-10"
            >
              <h3 className="text-lg font-bold text-white mb-2 leading-tight">
                Delete Project
              </h3>
              <p className="text-[#98a2b3] text-[13px] leading-relaxed mb-6">
                Are you sure you want to delete this project? This action cannot be undone.
              </p>
              <div className="flex gap-2.5 justify-end">
                <button 
                  onClick={() => setProjectToDelete(null)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-[#98a2b3] hover:text-white hover:bg-white/[0.06] active:scale-95 transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button 
                  onClick={() => {
                    onDeleteProject(projectToDelete);
                    setProjectToDelete(null);
                  }}
                  className="px-5 py-2 rounded-xl text-xs font-semibold bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 active:scale-95 transition-all cursor-pointer"
                >
                  Delete
                </button>
              </div>
            </motion.div>
          </div>
        )}

        {projectToRename && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => { setProjectToRename(null); setRenameError(null); }}
              className="absolute inset-0 bg-black/75 backdrop-blur-md"
            />
            <motion.div 
              initial={{ scale: 0.96, y: 12, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.96, y: 12, opacity: 0 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="afx-studio-card afx-studio-card-violet p-6 max-w-sm w-full z-10"
            >
              <h3 className="text-lg font-bold text-white mb-1.5 leading-tight">
                Rename Project File
              </h3>
              <p className="text-[#98a2b3] text-xs leading-relaxed mb-4">
                Naya custom filename enter karein (extension ke sath):
              </p>
              
              <input
                type="text"
                value={newProjectName}
                onChange={(e) => {
                  setNewProjectName(e.target.value);
                  if (renameError) setRenameError(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleRenameSubmit();
                }}
                className="w-full h-11 afx-studio-input px-3.5 text-xs sm:text-sm"
                placeholder="E.g. zoro_fight_clean.ass"
                autoFocus
              />
              {renameError && (
                <p className="text-[11px] text-rose-400 mt-2 font-medium">{renameError}</p>
              )}

              <div className="flex gap-2.5 justify-end mt-5">
                <button 
                  onClick={() => { setProjectToRename(null); setRenameError(null); }}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-[#98a2b3] hover:text-white hover:bg-white/[0.06] active:scale-95 transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button 
                  onClick={handleRenameSubmit}
                  className="px-5 py-2 rounded-xl text-xs font-semibold bg-[#17112e] hover:bg-[#221944] text-violet-200 border border-[#4c328a]/80 active:scale-95 transition-all cursor-pointer"
                >
                  Rename
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <div className="relative flex-1 bg-[#05070b] h-full overflow-hidden text-[#e6ebf2] font-sans flex flex-col">
        <div className="afx-ambient-glow" aria-hidden="true" />
        {/* Header */}
        <header className="relative z-40 flex items-center justify-between gap-2 px-3 sm:px-4 py-2.5 sm:py-3 afx-studio-header sticky top-0">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button 
              onClick={onBack} 
              className="p-2 -ml-1 text-[#c5ccd6] hover:text-white rounded-xl hover:bg-white/[0.06] active:scale-95 transition-all cursor-pointer flex items-center justify-center outline-none shrink-0"
              aria-label="Back to home"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2.5 sm:gap-3 select-none min-w-0">
              <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-[11px] sm:rounded-[12px] bg-[#17112e] border border-[#4c328a]/80 shadow-[0_0_18px_rgba(139,92,246,0.18)] flex items-center justify-center shrink-0">
                <Archive className="w-4 h-4 text-[#a78bfa]" strokeWidth={2} />
              </div>
              <div className="flex flex-col min-w-0">
                <h1 className="text-[14px] sm:text-base font-bold tracking-tight text-white leading-tight truncate">Projects</h1>
                <span className="text-[10.5px] sm:text-[11px] text-[#8b95a7] font-medium tabular-nums truncate">
                  {projects.length} files · <span className="text-emerald-400">{readyCount} done</span>
                </span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2 select-none shrink-0">
            {onOpenTelegramSettings && (
              <button
                type="button"
                onClick={onOpenTelegramSettings}
                className="flex items-center justify-center gap-1.5 w-9 sm:w-auto sm:px-3 h-9 text-xs font-semibold text-sky-300 bg-[#0a1d2d] border border-sky-500/30 hover:border-sky-400/55 active:scale-95 transition-all rounded-full cursor-pointer whitespace-nowrap"
                title="Telegram Channel Settings"
                aria-label="Telegram Channel Settings"
              >
                <Send className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline">Telegram</span>
              </button>
            )}
            {onCloudSync && (
              <button 
                onClick={onCloudSync}
                disabled={isSyncing}
                className="flex items-center justify-center gap-1.5 w-9 sm:w-auto sm:px-3 h-9 text-xs font-semibold text-cyan-300 bg-[#0a202b] border border-cyan-500/30 hover:border-cyan-400/55 active:scale-95 transition-all rounded-full cursor-pointer whitespace-nowrap"
                title="Cloud storage sync"
                aria-label="Cloud storage sync"
              >
                <Cloud className={`w-3.5 h-3.5 shrink-0 ${isSyncing ? 'animate-spin' : ''}`} />
                <span className="hidden sm:inline">{isSyncing ? 'Syncing...' : 'Sync'}</span>
              </button>
            )}
            <button 
              onClick={onCreateProject} 
              className="relative overflow-hidden group flex items-center gap-1.5 px-3 sm:px-4 h-9 text-xs font-semibold text-white bg-[#11151e] hover:bg-[#171d29] border border-white/[0.17] hover:border-indigo-400/55 rounded-full active:scale-95 transition-all cursor-pointer whitespace-nowrap"
            >
              <span className="pointer-events-none absolute inset-0 w-1/2 bg-gradient-to-r from-transparent via-white/[0.12] to-transparent home-btn-auto-sheen" />
              <Plus className="w-3.5 h-3.5 relative text-[#a5b4fc] shrink-0" />
              <span className="relative home-text-shimmer-white sm:hidden">Import</span>
              <span className="relative home-text-shimmer-white hidden sm:inline">Import File</span>
            </button>
          </div>
        </header>

        {/* Search */}
        <div className="relative z-10 px-3 sm:px-4 pt-4 sm:pt-5 pb-2">
          <div className="relative max-w-3xl mx-auto w-full">
            <Search className="w-4 h-4 text-[#647084] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input 
              type="text" 
              placeholder="Search subtitle files..." 
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="w-full h-11 afx-studio-input pl-11 pr-4 text-xs sm:text-sm"
            />
          </div>

          {activeUsername && (
            <div className="max-w-3xl mx-auto w-full mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#8b95a7] px-1">
              <span>Account: <strong className="text-white font-mono">{activeUsername}</strong></span>
              <span className="flex items-center gap-1.5 text-cyan-300/90 font-medium">
                <Cloud className="w-3.5 h-3.5" />
                Cloud synced across devices
              </span>
            </div>
          )}

          {cloudSyncMessage && (
            <motion.div 
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              className="max-w-3xl mx-auto w-full mt-2.5 text-xs text-emerald-300 bg-[#0a221e] border border-[#1a5d4a]/80 rounded-xl px-3.5 py-2 text-center font-medium"
            >
              {cloudSyncMessage}
            </motion.div>
          )}
        </div>

        {/* List */}
        <div className="relative z-10 flex-1 px-3 sm:px-4 py-2.5 sm:py-3 flex flex-col gap-2.5 overflow-y-auto w-full max-w-3xl mx-auto custom-scrollbar pb-[max(4.5rem,env(safe-area-inset-bottom))]">
          {filteredProjects.map((project, idx) => {
            const isDone = project.readyCount === project.subtitleCount && project.subtitleCount > 0;
            const extMatch = project.name?.match(/\.(ass|srt|vtt)$/i);
            const extLabel = extMatch ? extMatch[1].toUpperCase() : 'ASS';
            const linkedVid = linkedVideosMap[project.id];
            return (
              <motion.div 
                key={project.id} 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22, delay: Math.min(idx * 0.03, 0.3), ease: [0.16, 1, 0.3, 1] }}
                className="bg-[#0c111b] hover:bg-[#101725] border border-white/[0.08] rounded-2xl p-3.5 flex flex-col gap-3 cursor-pointer group transition-colors shadow-lg shadow-black/25" 
                onClick={() => onOpenProject(project.id)}
              >
                <div className="flex items-start justify-between gap-2.5 min-w-0">
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div className="w-10 h-10 rounded-xl bg-cyan-500/12 border border-cyan-500/25 flex flex-col items-center justify-center shrink-0">
                      <span className="text-[10px] font-extrabold text-cyan-300 leading-none">{extLabel}</span>
                      <span className="text-[8.5px] font-mono text-zinc-500 mt-0.5 leading-none">{String(idx + 1).padStart(2, '0')}</span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="text-[13.5px] sm:text-sm font-bold text-white tracking-tight truncate group-hover:text-cyan-200 transition-colors">
                        {project.name}
                      </h3>
                      <div className="flex items-center gap-1.5 text-[10.5px] text-zinc-400 mt-0.5 flex-wrap">
                        <span className="font-semibold text-zinc-300 tabular-nums">{project.subtitleCount} lines</span>
                        <span className="text-zinc-600">•</span>
                        <span className="tabular-nums">
                          {new Date(project.createdAt || project.lastModified || Date.now()).toLocaleDateString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric'
                          })}
                        </span>
                      </div>
                      {linkedVid?.videoName && (
                        <div className="mt-1 flex items-center gap-1 text-[10px] text-emerald-400/90 truncate">
                          <Video className="w-3 h-3 shrink-0" />
                          <span className="truncate">{linkedVid.videoName}</span>
                        </div>
                      )}
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[9.5px] font-bold shrink-0 ${
                      isDone
                        ? 'bg-emerald-500/12 text-emerald-300 border border-emerald-500/25'
                        : 'bg-amber-500/12 text-amber-300 border border-amber-500/25'
                    }`}
                  >
                    {isDone ? 'Ready' : 'Draft'}
                  </span>
                </div>

                {/* Balanced App-Style Action Strip */}
                <div className={`grid ${onSendToTelegram ? 'grid-cols-5' : 'grid-cols-4'} gap-1.5 pt-2.5 border-t border-white/[0.06]`}>
                  <button 
                    type="button"
                    className="py-1.5 rounded-xl bg-white/[0.04] hover:bg-amber-500/15 text-amber-300 border border-white/[0.06] hover:border-amber-500/35 active:scale-95 transition-all cursor-pointer flex flex-col items-center justify-center gap-0.5" 
                    onClick={(e) => { 
                      e.stopPropagation(); 
                      setProjectToRename(project); 
                      setNewProjectName(project.name);
                      setRenameError(null);
                    }}
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                    <span className="text-[9px] font-semibold leading-none">Rename</span>
                  </button>
                  <button 
                    type="button"
                    className="py-1.5 rounded-xl bg-white/[0.04] hover:bg-blue-500/15 text-blue-300 border border-white/[0.06] hover:border-blue-500/35 active:scale-95 transition-all cursor-pointer flex flex-col items-center justify-center gap-0.5" 
                    onClick={(e) => { 
                      e.stopPropagation(); 
                      onOpenRawEditor(project.id);
                    }}
                  >
                    <Languages className="w-3.5 h-3.5" />
                    <span className="text-[9px] font-semibold leading-none">ASS Code</span>
                  </button>
                  {onSendToTelegram && (
                    <button
                      type="button"
                      disabled={sendingTelegramProjectId === project.id}
                      className="py-1.5 rounded-xl bg-white/[0.04] hover:bg-sky-500/15 text-sky-300 border border-white/[0.06] hover:border-sky-500/35 active:scale-95 transition-all cursor-pointer flex flex-col items-center justify-center gap-0.5 disabled:opacity-50"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSendToTelegram(project.id);
                      }}
                    >
                      {sendingTelegramProjectId === project.id ? (
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Send className="w-3.5 h-3.5" />
                      )}
                      <span className="text-[9px] font-semibold leading-none">Send</span>
                    </button>
                  )}
                  <button 
                    type="button"
                    className="py-1.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.1] text-zinc-200 border border-white/[0.06] active:scale-95 transition-all cursor-pointer flex flex-col items-center justify-center gap-0.5" 
                    onClick={(e) => { 
                      e.stopPropagation(); 
                      onDownloadProject(project.id); 
                    }}
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span className="text-[9px] font-semibold leading-none">Save</span>
                  </button>
                  <button 
                    type="button"
                    className="py-1.5 rounded-xl bg-white/[0.04] hover:bg-rose-500/15 text-rose-400 border border-white/[0.06] hover:border-rose-500/35 active:scale-95 transition-all cursor-pointer flex flex-col items-center justify-center gap-0.5" 
                    onClick={(e) => { 
                      e.stopPropagation(); 
                      setProjectToDelete(project.id); 
                    }}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span className="text-[9px] font-semibold leading-none">Delete</span>
                  </button>
                </div>
              </motion.div>
            );
          })}

          {projects.length === 0 && (
            <motion.div 
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.3 }}
              className="afx-studio-panel flex flex-col items-center justify-center py-20 px-6 text-center mt-4"
            >
              <div className="w-14 h-14 bg-[#17112e] border border-[#4c328a]/70 rounded-[16px] flex items-center justify-center mb-4">
                <Archive className="w-6 h-6 text-[#a78bfa]" />
              </div>
              <h4 className="text-white font-semibold text-base tracking-tight mb-1">No subtitle files yet</h4>
              <p className="text-xs sm:text-sm text-[#8b95a7] max-w-xs leading-relaxed">
                Import an ASS, SRT, or VTT file to start editing inside the studio.
              </p>
            </motion.div>
          )}
        </div>
      </div>
    </>
  );
}
