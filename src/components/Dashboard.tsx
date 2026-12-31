import React, { useState } from 'react';
import { ArrowLeft, Archive, Search, Languages, Upload, Plus, FileText, Download, Trash2, CheckCircle2, Clock, Edit2, Cloud, RefreshCw, UserCheck, Send, Video } from 'lucide-react';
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
  linkedVideosMap?: Record<string, { videoName: string; thumbnail?: string }>;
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
        <div className="relative z-10 flex-1 px-3 sm:px-4 py-3 sm:py-4 flex flex-col gap-3 overflow-y-auto w-full max-w-3xl mx-auto custom-scrollbar pb-[max(3.5rem,env(safe-area-inset-bottom))]">
          {filteredProjects.map((project, idx) => {
            const isDone = project.readyCount === project.subtitleCount && project.subtitleCount > 0;
            return (
              <motion.div 
                key={project.id} 
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25, delay: Math.min(idx * 0.035, 0.35), ease: [0.16, 1, 0.3, 1] }}
                className="afx-studio-card afx-studio-card-violet p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#0e121b] cursor-pointer group" 
                onClick={() => onOpenProject(project.id)}
              >
                <div className="flex items-center gap-3.5 overflow-hidden min-w-0">
                  {linkedVideosMap[project.id]?.thumbnail ? (
                    <div className="w-14 h-11 rounded-[12px] overflow-hidden border border-white/[0.12] shrink-0 bg-black relative select-none">
                      <img
                        src={linkedVideosMap[project.id].thumbnail}
                        alt=""
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute bottom-1 left-1 px-1 py-0.5 rounded bg-black/70 text-[8.5px] font-mono font-bold text-white leading-none">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                    </div>
                  ) : (
                    <div className="w-11 h-11 rounded-[13px] bg-[#070a10] border border-white/[0.08] flex items-center justify-center text-xs font-bold text-[#98a2b3] shrink-0 font-mono tabular-nums select-none group-hover:border-violet-400/40 group-hover:text-white transition-colors">
                      {String(idx + 1).padStart(2, '0')}
                    </div>
                  )}
                  <div className="flex flex-col overflow-hidden min-w-0">
                    <h3 className="text-sm sm:text-[15px] font-semibold text-white tracking-tight break-all pr-2 group-hover:text-violet-200 transition-colors select-none">
                      {project.name}
                    </h3>
                    <div className="flex items-center gap-2 text-xs text-[#8b95a7] mt-1 select-none flex-wrap">
                      <span className="font-medium tabular-nums">{project.subtitleCount} lines</span>
                      <span className="text-zinc-600">·</span>
                      <span className="font-mono tabular-nums text-[11px] text-[#7e8a9f]">
                        {new Date(project.createdAt || project.lastModified || Date.now()).toLocaleString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                          hour12: true
                        })}
                      </span>
                      <span className="text-zinc-600">·</span>
                      <span className={isDone ? 'text-emerald-400 font-medium text-[11px]' : 'text-amber-300 font-medium text-[11px]'}>
                        {isDone ? 'Ready' : 'In progress'}
                      </span>
                    </div>
                    {linkedVideosMap[project.id]?.videoName && (
                      <div className="flex items-center gap-1 text-[10.5px] text-emerald-400/90 mt-1 truncate select-none">
                        <Video className="w-3 h-3 shrink-0" />
                        <span className="truncate">{linkedVideosMap[project.id].videoName}</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 self-end sm:self-center flex-wrap justify-end">
                  <button 
                    className="w-9 h-9 sm:w-auto sm:h-auto sm:p-2 bg-[#070a10] text-amber-300 border border-white/[0.07] hover:border-amber-500/40 hover:bg-[#241b0a] rounded-xl active:scale-95 transition-all cursor-pointer flex items-center justify-center" 
                    onClick={(e) => { 
                      e.stopPropagation(); 
                      setProjectToRename(project); 
                      setNewProjectName(project.name);
                      setRenameError(null);
                    }}
                    title="Rename file"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button 
                    className="w-9 h-9 sm:w-auto sm:h-auto sm:p-2 bg-[#070a10] text-blue-300 border border-white/[0.07] hover:border-blue-500/40 hover:bg-[#0e1b33] rounded-xl active:scale-95 transition-all cursor-pointer flex items-center justify-center" 
                    onClick={(e) => { 
                      e.stopPropagation(); 
                      onOpenRawEditor(project.id);
                    }}
                    title="Raw ASS Editor"
                  >
                    <Languages className="w-4 h-4" />
                  </button>
                  {onSendToTelegram && (
                    <button
                      type="button"
                      disabled={sendingTelegramProjectId === project.id}
                      className="w-9 h-9 sm:w-auto sm:h-auto sm:p-2 bg-[#070a10] text-sky-300 border border-white/[0.07] hover:border-sky-500/40 hover:bg-[#0a1d2d] rounded-xl active:scale-95 transition-all cursor-pointer flex items-center justify-center disabled:opacity-50"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSendToTelegram(project.id);
                      }}
                      title="Send to Telegram"
                    >
                      {sendingTelegramProjectId === project.id ? (
                        <RefreshCw className="w-4 h-4 animate-spin" />
                      ) : (
                        <Send className="w-4 h-4" />
                      )}
                    </button>
                  )}
                  <button 
                    className="w-9 h-9 sm:w-auto sm:h-auto sm:p-2 bg-[#070a10] text-[#c7d0dd] border border-white/[0.07] hover:border-white/[0.2] hover:bg-white/[0.08] rounded-xl active:scale-95 transition-all cursor-pointer flex items-center justify-center" 
                    onClick={(e) => { 
                      e.stopPropagation(); 
                      onDownloadProject(project.id); 
                    }}
                    title="Download file"
                  >
                    <Download className="w-4 h-4" />
                  </button>
                  <button 
                    className="w-9 h-9 sm:w-auto sm:h-auto sm:p-2 bg-[#070a10] text-rose-400 border border-white/[0.07] hover:border-rose-500/40 hover:bg-rose-500/10 rounded-xl active:scale-95 transition-all cursor-pointer flex items-center justify-center" 
                    onClick={(e) => { 
                      e.stopPropagation(); 
                      setProjectToDelete(project.id); 
                    }}
                    title="Delete project"
                  >
                    <Trash2 className="w-4 h-4" />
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
