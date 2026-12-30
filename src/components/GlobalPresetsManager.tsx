import React, { useState, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { ASSStyle, Subtitle, parseTime, stringifyASSStyles, parseASSStyles, parseASS, stringifyASS } from '../lib/subtitleUtils';
import { GlobalPresets, saveGlobalPresets, SYSTEM_CPS, SYSTEM_TEMPLATES, SavedCPConfig, SavedGlobalPreset } from '../lib/globalPresets';
import { TimeInput } from '../App';
import { JassubWasmOverlay } from './JassubWasmOverlay';
import { appToast, appConfirm } from '../lib/appNotify';
import { StyleEditorModal } from './StyleEditorModal';
import { CPEditorModal } from './CPEditorModal';
import { Play, Pause, Plus, Trash2, Edit2, Check, X, Save, Type, Maximize2, LayoutTemplate, Undo2, Redo2, FileText, ArrowLeft, Text, Sliders, Lock, Unlock, Copy } from 'lucide-react';
import { cn } from '../lib/utils'; 
import { AnimatePresence, motion } from 'framer-motion';

function useUndoRedo<T>(initialState: T) {
  const [history, setHistory] = useState<{ past: T[], present: T, future: T[] }>({
    past: [],
    present: initialState,
    future: []
  });

  const state = history.present;

  const setState = useCallback((newStateOrUpdater: React.SetStateAction<T>) => {
    setHistory(curr => {
      const next = typeof newStateOrUpdater === 'function' ? (newStateOrUpdater as any)(curr.present) : newStateOrUpdater;
      return {
        past: [...curr.past, curr.present],
        present: next,
        future: []
      };
    });
  }, []);

  const undo = useCallback(() => {
    setHistory(curr => {
      if (curr.past.length === 0) return curr;
      const previous = curr.past[curr.past.length - 1];
      const newPast = curr.past.slice(0, curr.past.length - 1);
      return {
        past: newPast,
        present: previous,
        future: [curr.present, ...curr.future]
      };
    });
  }, []);

  const redo = useCallback(() => {
    setHistory(curr => {
      if (curr.future.length === 0) return curr;
      const next = curr.future[0];
      const newFuture = curr.future.slice(1);
      return {
        past: [...curr.past, curr.present],
        present: next,
        future: newFuture
      };
    });
  }, []);

  return [state, setState, undo, redo, history.past.length > 0, history.future.length > 0] as const;
}

interface GlobalPresetsManagerProps {
  globalPresets: GlobalPresets | null;
  setGlobalPresets: React.Dispatch<React.SetStateAction<GlobalPresets | null>>;
  customFonts: string[];
  isOwnerAccount?: boolean;
}



export const GlobalPresetsManager: React.FC<GlobalPresetsManagerProps> = ({
  globalPresets,
  setGlobalPresets,
  customFonts,
  isOwnerAccount = false
}) => {
  type PresetsState = { lines: Subtitle[], styles: ASSStyle[] };
  const [presetsState, setPresetsState, undo, redo, canUndo, canRedo] = useUndoRedo<PresetsState>({
    lines: globalPresets?.lines || [],
    styles: globalPresets?.styles || []
  });

  const lines = presetsState.lines;
  const styles = presetsState.styles;

  const setLines = useCallback((newLinesOrUpdater: React.SetStateAction<Subtitle[]>) => {
    setPresetsState(curr => {
      const nextLines = typeof newLinesOrUpdater === 'function' ? (newLinesOrUpdater as any)(curr.lines) : newLinesOrUpdater;
      return { ...curr, lines: nextLines };
    });
  }, [setPresetsState]);

  const setStyles = useCallback((newStylesOrUpdater: React.SetStateAction<ASSStyle[]>) => {
    setPresetsState(curr => {
      const nextStyles = typeof newStylesOrUpdater === 'function' ? (newStylesOrUpdater as any)(curr.styles) : newStylesOrUpdater;
      return { ...curr, styles: nextStyles };
    });
  }, [setPresetsState]);

  const [editingLineIdx, setEditingLineIdx] = useState<number | null>(null);
  const [editingStyleIdx, setEditingStyleIdx] = useState<number | null>(null);
  const [showRawEditor, setShowRawEditor] = useState<boolean>(false);
  const [rawASSContent, setRawASSContent] = useState<string>('');
  const [wrapText, setWrapText] = useState<boolean>(true);

  useEffect(() => {
    if (!showRawEditor) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [showRawEditor]);

  const handleUndo = useCallback(() => {
    setEditingLineIdx(null);
    setEditingStyleIdx(null);
    undo();
  }, [undo]);

  const handleRedo = useCallback(() => {
    setEditingLineIdx(null);
    setEditingStyleIdx(null);
    redo();
  }, [redo]);

  const isSystemLine = useCallback((text: string) => {
    const txt = text.toLowerCase();
    const isShanksLine = txt.includes("hindi subbed by:") || (txt.includes("hindi subbed by") && txt.includes("shanks"));
    const isSeroxLine = txt.includes("subbed by :") && txt.includes("serox");
    const isUploadLine = txt.includes("anime episodes") && (txt.includes("team_afx") || txt.includes("freedom x") || txt.includes("upload hoga"));
    return isShanksLine || isSeroxLine || isUploadLine;
  }, []);

  const isSystemStyle = useCallback((name: string) => {
    const n = name.toLowerCase();
    return n.includes("afxlogo");
  }, []);

  const [playResX, setPlayResX] = useState<number>(globalPresets?.playResX || 1280);
  const [playResY, setPlayResY] = useState<number>(globalPresets?.playResY || 720);
  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);

  const handleOpenRawEditor = () => {
    const raw = stringifyASS(
      `[Script Info]\nScriptType: v4.00+\nPlayResX: ${playResX}\nPlayResY: ${playResY}\n\n`,
      stringifyASSStyles(styles),
      lines,
      playResX,
      playResY,
      playResX,
      playResY
    );
    setRawASSContent(raw);
    setShowRawEditor(true);
  };

  const handleApplyRawEditor = () => {
    try {
      const parsed = parseASS(rawASSContent);
      if (parsed.playResX) setPlayResX(parsed.playResX);
      if (parsed.playResY) setPlayResY(parsed.playResY);
      setStyles(parsed.stylesList || []);
      setLines(parsed.subtitles || []);
      
      if (activeCPId) {
        const updated = savedCPs.map(cp => {
          if (cp.id === activeCPId && !cp.isSystem) {
             return { ...cp, x: parsed.playResX || playResX, y: parsed.playResY || playResY, styles: parsed.stylesList || [], lines: parsed.subtitles || [] };
          }
          return cp;
        });
        saveCPsToStorage(updated);
      }
      
      setShowRawEditor(false);
      appToast('Raw ASS applied successfully!', 'success');
    } catch (error) {
      appToast('Error parsing ASS Format. Please check your syntax.', 'error');
    }
  };

  // C-P handling
  const [savedCPs, setSavedCPs] = useState<{id: string, name: string, x: number, y: number, styles?: ASSStyle[], lines?: Subtitle[], isSystem?: boolean}[]>([]);
  const [newCPName, setNewCPName] = useState('');
  const [activeCPId, setActiveCPId] = useState<string | null>(null);
  
  // CP Direct Editor modal states
  const [isCPEditorOpen, setIsCPEditorOpen] = useState(false);
  const [editingCPConfig, setEditingCPConfig] = useState<SavedCPConfig | null>(null);
  
  const containerRef = useRef<HTMLDivElement>(null);
  const [containerSize, setContainerSize] = useState({ width: 0, height: 0 });
  const lastSavedRef = useRef<string>('');

  useEffect(() => {
    if (globalPresets) {
      const presetsStr = JSON.stringify({ lines: globalPresets.lines, styles: globalPresets.styles, playResX: globalPresets.playResX, playResY: globalPresets.playResY });
      if (presetsStr === lastSavedRef.current) {
        return; // Skip syncing if update originated from our own auto-save
      }
      lastSavedRef.current = presetsStr;
      setPresetsState(curr => {
        const linesChanged = curr.lines !== globalPresets.lines;
        const stylesChanged = curr.styles !== globalPresets.styles;
        if (!linesChanged && !stylesChanged) return curr;
        return {
          ...curr,
          lines: globalPresets.lines,
          styles: globalPresets.styles
        };
      });
      if (globalPresets.playResX) {
        setPlayResX(prev => prev === globalPresets.playResX ? prev : globalPresets.playResX!);
      }
      if (globalPresets.playResY) {
        setPlayResY(prev => prev === globalPresets.playResY ? prev : globalPresets.playResY!);
      }
    }
  }, [globalPresets, setPresetsState]);

  useEffect(() => {
    const savedCP = localStorage.getItem('afx_global_cps_v2');
    let parsed: any[] = [];
    if (savedCP) {
      try {
        parsed = JSON.parse(savedCP);
      } catch (e) {}
    }
    
    // Preserve custom user edits to system CPs if they exist (force upgrade if they are using old Afx_ styles)
    const mergedSystemCPs = SYSTEM_CPS.map(sys => {
      const existing = parsed.find(p => p.id === sys.id);
      if (existing && existing.styles?.some((st: any) => st.name === 'AfxLogo')) {
        return existing;
      }
      return sys;
    });
    const userCPs = parsed.filter(p => !p.isSystem && !p.id.startsWith('sys-'));
    let mergedCPs = [...mergedSystemCPs, ...userCPs];

    const fixed = mergedCPs.map(p => ({ ...p, styles: p.styles || [] }));
    saveCPsToStorage(fixed);
  }, []);

  useEffect(() => {
    if (!containerRef.current) return;
    const observer = new ResizeObserver(entries => {
      for (let entry of entries) {
        setContainerSize({
          width: entry.contentRect.width,
          height: entry.contentRect.height
        });
      }
    });
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  // When clicking on a line, start playing from its start for 10s or its end
  const handleEditClick = (idx: number) => {
    setEditingLineIdx(idx);
    setCurrentTime(lines[idx].start);
    setIsPlaying(true);
  };

  useEffect(() => {
    if (!isPlaying) return;
    let lastTime = performance.now();
    let animFrame: number;
    const loop = (time: number) => {
      const dt = (time - lastTime) / 1000;
      lastTime = time;
      setCurrentTime(prev => {
        let nextTime = prev + dt;
        // Logic for 10 sec playback for currently edited line
        if (editingLineIdx !== null && lines[editingLineIdx]) {
          const line = lines[editingLineIdx];
          const playUntil = Math.min(line.end, line.start + 10);
          if (nextTime >= playUntil) {
            nextTime = line.start; // Loop back
          }
        } else {
          nextTime = nextTime % 30; // Loop every 30 seconds
        }
        return nextTime;
      });
      animFrame = requestAnimationFrame(loop);
    };
    animFrame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animFrame);
  }, [isPlaying, editingLineIdx, lines]);



  const saveCPsToStorage = (cps: SavedCPConfig[]) => {
    setSavedCPs(cps);
    localStorage.setItem('afx_global_cps_v2', JSON.stringify(cps));
  };
  const loadCP = (cp: {id: string, name: string, x: number, y: number, styles?: ASSStyle[], lines?: Subtitle[]}) => {
    setPlayResX(cp.x);
    setPlayResY(cp.y);
    if (cp.styles) {
      setStyles(cp.styles);
    }
    if (cp.lines) {
      setLines(cp.lines);
    } else {
      setLines([]);
    }
    setEditingLineIdx(null);
    setActiveCPId(cp.id);
  };

  const handleCreateCP = () => {
    if (!newCPName.trim()) return;
    const newCP = {
      id: crypto.randomUUID(),
      name: newCPName.trim(),
      x: playResX,
      y: playResY,
      styles: styles,
      lines: [] // New CP starts with no lines as requested
    };
    saveCPsToStorage([...savedCPs, newCP]);
    const cpName = newCPName.trim();
    setNewCPName('');
    setActiveCPId(newCP.id);
    setLines([]); // Clear screen lines as well
    setEditingLineIdx(null);
    showToast(`Preset "${cpName}" successfully create ho gaya!`, 'success');
  };

  const updateCP = (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const target = savedCPs.find(cp => cp.id === id);
    if (target) {
      const isSysCP = target.isSystem || target.id.startsWith('sys-');
      if (isSysCP && !isAdmin) {
        showToast('System CPs cannot be modified unless unlocked as Owner!', 'error');
        return;
      }
    }
    const updated = savedCPs.map(cp => {
      if (cp.id === id) {
        return { ...cp, x: playResX, y: playResY, styles, lines };
      }
      return cp;
    });
    saveCPsToStorage(updated);
    if (e) showToast('C-P configuration updated with current layout!', 'success');
  };

  const deleteCP = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const target = savedCPs.find(cp => cp.id === id);
    if (target) {
      const isSysCP = target.isSystem || target.id.startsWith('sys-');
      if (isSysCP && !isAdmin) {
        showToast('System CPs cannot be deleted unless unlocked as Owner!', 'error');
        return;
      }
    }
    saveCPsToStorage(savedCPs.filter(c => c.id !== id));
    if (activeCPId === id) setActiveCPId(null);
  };

  const handleCPEditorSave = (updated: SavedCPConfig) => {
    const updatedCPs = savedCPs.map(cp => cp.id === updated.id ? updated : cp);
    saveCPsToStorage(updatedCPs);
    
    // If the edited CP is currently active, load its updated styles/lines too!
    if (activeCPId === updated.id) {
      setPlayResX(updated.x);
      setPlayResY(updated.y);
      if (updated.styles) setStyles(updated.styles);
      if (updated.lines) setLines(updated.lines);
    }
  };


  const [adminClicks, setAdminClicks] = useState(0);
  const [isAdmin, setIsAdmin] = useState<boolean>(() => {
    if (isOwnerAccount) return true;
    if (typeof window !== 'undefined') {
      const searchParams = new URLSearchParams(window.location.search);
      if (searchParams.get('admin') === 'true') {
        localStorage.setItem('afx_is_owner', 'true');
        return true;
      }
      return localStorage.getItem('afx_is_owner') === 'true';
    }
    return false;
  });

  useEffect(() => {
    if (isOwnerAccount) {
      setIsAdmin(true);
    }
  }, [isOwnerAccount]);
  
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [passwordValue, setPasswordValue] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [toastType, setToastType] = useState<'success' | 'error' | 'info'>('info');

  const showToast = useCallback((msg: string, type: 'success' | 'error' | 'info' = 'info') => {
    setToastMessage(msg);
    setToastType(type);
    
    const timer = setTimeout(() => {
      setToastMessage(prev => prev === msg ? null : prev);
    }, 4500);
  }, []);

  const [saveMessage, setSaveMessage] = useState("");

  useEffect(() => {
    if (adminClicks >= 5) {
      setIsAdmin(true);
      setAdminClicks(0); // reset
      localStorage.setItem('afx_is_owner', 'true');
      localStorage.setItem('afx_is_owner', 'true');
      showToast("A-CED Owner Mode Unlocked!", "success");
    }
  }, [adminClicks, showToast]);

  const toggleAdmin = () => {
    setAdminClicks(prev => prev + 1);
  };

  const handleSave = async () => {
    if (activeCPId === 'create-new') {
      let name = newCPName.trim();
      if (!name) {
        const inputName = prompt("Nayi custom resolution preset ka name enter karein (e.g. 1080p Ultra):");
        if (!inputName || !inputName.trim()) {
          showToast("Preset name is required to save!", "error");
          return;
        }
        name = inputName.trim();
      }
      const newCP = {
        id: crypto.randomUUID(),
        name: name,
        x: playResX,
        y: playResY,
        styles: styles,
        lines: []
      };
      saveCPsToStorage([...savedCPs, newCP]);
      setNewCPName('');
      setActiveCPId(newCP.id);
      setLines([]);
      setEditingLineIdx(null);
      showToast(`Preset "${name}" successfully create ho gaya!`, "success");
      return;
    }

    if (!activeCPId) {
      // Save to global presets ONLY if no CP is active
      const updated = { styles, lines, playResX, playResY };
      setGlobalPresets(updated);
      await saveGlobalPresets(updated);
    }
    
    // Check if active CP exists, if so, update it silently
    if (activeCPId && savedCPs.some(cp => cp.id === activeCPId)) {
       updateCP(activeCPId);
       setSaveMessage('Saved successfully (Active C-P Updated)!');
    } else {
       setSaveMessage('Saved successfully!');
    }
    setTimeout(() => setSaveMessage(""), 3000);
  };

  useEffect(() => {
    // Only update globalPresets if we are NOT editing a specific CP
    if (!activeCPId && isAdmin) {
      const currentStr = JSON.stringify({ lines, styles, playResX, playResY });
      if (currentStr !== lastSavedRef.current) {
        lastSavedRef.current = currentStr;
        const updated = { styles, lines, playResX, playResY };
        setGlobalPresets(updated);
        saveGlobalPresets(updated).catch(e => console.error("Auto-save failed", e));
      }
    }
    
    if (activeCPId) {
      setSavedCPs(prev => {
        const target = prev.find(cp => cp.id === activeCPId);
        if (target && (target.isSystem || target.id.startsWith('sys-')) && !isAdmin) {
          // If it is a system/protected CP and user is not admin, do not auto-save edits to it
          return prev;
        }
        const next = prev.map(cp => {
          if (cp.id === activeCPId) {
            const isSys = cp.isSystem || cp.id.startsWith('sys-');
            return {
              ...cp,
              x: (isSys && !isAdmin) ? (cp.x || 1280) : playResX,
              y: (isSys && !isAdmin) ? (cp.y || 720) : playResY,
              styles,
              lines
            };
          }
          return cp;
        });
        localStorage.setItem('afx_global_cps_v2', JSON.stringify(next));
        return next;
      });
    }
  }, [styles, lines, playResX, playResY, activeCPId, isAdmin, globalPresets, setGlobalPresets]);


  const addLine = () => {
    const newLine: Subtitle = {
      id: Math.random().toString(36).substring(2, 9),
      index: lines.length + 1,
      start: 0,
      end: 10,
      text: "{\\pos(" + (playResX / 2) + "," + (playResY / 2) + ")}New Auto Line",
      style: styles[0]?.name || "Default",
      layer: 0,
      marginL: 0,
      marginR: 0,
      marginV: 0,
      effect: ""
    };
    setLines([...lines, newLine]);
    setEditingLineIdx(lines.length);
    setCurrentTime(newLine.start);
    setIsPlaying(true);
  };

  const updateLine = (idx: number, changes: Partial<Subtitle>) => {
    const newLines = [...lines];
    newLines[idx] = { ...newLines[idx], ...changes };
    setLines(newLines);
  };

  const currentLine = editingLineIdx !== null && editingLineIdx < lines.length ? lines[editingLineIdx] : null;
  const activeCP = savedCPs.find(cp => cp.id === activeCPId);
  const isCPLocked = !isAdmin && (!activeCPId || (activeCP ? (activeCP.isSystem || activeCP.id.startsWith('sys-')) : false));

  return (
    <div className="flex flex-col gap-4 sm:gap-6 w-full mx-auto pb-[max(2.5rem,env(safe-area-inset-bottom))]">

      {/* Global Actions Bar */}
      <div className="afx-studio-card afx-studio-card-cyan p-3.5 sm:px-6 sm:py-4 flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-4 relative z-10 transition-all">
        <div className="flex items-center justify-center sm:justify-start w-full sm:w-auto">
          <div onClick={toggleAdmin} className="flex items-center gap-3 cursor-default select-none group">
            <div className="w-10 h-10 bg-[#0a202b] rounded-xl border border-cyan-500/25 flex items-center justify-center group-hover:border-cyan-400/40 transition-colors shrink-0">
              <Undo2 className="w-5 h-5 text-cyan-400" />
            </div>
            <div className="flex flex-col items-center sm:items-start">
              <h2 className="text-[15px] font-semibold text-white tracking-tight leading-tight">History &amp; Advanced</h2>
              <p className="text-[11px] text-slate-400 font-medium">Styles &amp; Texts</p>
            </div>
          </div>
        </div>
        
        <div className="flex items-center gap-2 sm:gap-2.5 w-full sm:w-auto justify-between sm:justify-end bg-white/[0.03] sm:bg-transparent p-1.5 sm:p-0 rounded-xl border border-white/[0.07] sm:border-none">
          <div className="flex items-center gap-1.5 sm:gap-2 flex-1 sm:flex-none">
            <button
              onClick={handleUndo}
              disabled={!canUndo}
              className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-3 sm:px-4 py-2 bg-white/[0.04] hover:bg-white/[0.08] disabled:opacity-30 disabled:pointer-events-none rounded-xl text-xs sm:text-sm font-medium transition-all active:scale-95 text-slate-200 border border-white/[0.08] whitespace-nowrap shrink-0 cursor-pointer"
              title="Undo changes"
            >
              <Undo2 className="w-4 h-4" /> 
              <span className="hidden sm:inline">Undo</span>
            </button>
            <button
              onClick={handleRedo}
              disabled={!canRedo}
              className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-3 sm:px-4 py-2 bg-white/[0.04] hover:bg-white/[0.08] disabled:opacity-30 disabled:pointer-events-none rounded-xl text-xs sm:text-sm font-medium transition-all active:scale-95 text-slate-200 border border-white/[0.08] whitespace-nowrap shrink-0 cursor-pointer"
              title="Redo changes"
            >
              <Redo2 className="w-4 h-4" /> 
              <span className="hidden sm:inline">Redo</span>
            </button>
          </div>
          
          <div className="w-px h-7 bg-white/[0.08] hidden sm:block"></div>
          
          <button
            onClick={handleOpenRawEditor}
            className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 sm:px-5 py-2 bg-cyan-500 hover:bg-cyan-400 text-slate-950 rounded-xl text-xs sm:text-sm font-semibold transition-all active:scale-95 shadow-lg shadow-cyan-500/15 whitespace-nowrap shrink-0 cursor-pointer"
            title="Open Raw ASS Editor"
          >
            <Edit2 className="w-4 h-4" /> 
            <span>Raw ASS</span>
          </button>
        </div>
      </div>
      

      {/* C-P Configuration (Resolution) */}
      <div className="afx-studio-panel p-4 sm:p-5 flex flex-col xl:flex-row gap-5 sm:gap-6">
         <div className="flex-1">
             <h3 className="text-sm font-semibold text-white mb-4 flex items-center gap-2">
                <Maximize2 className="w-4 h-4 text-cyan-400" /> C-P Config (Custom Resolution)
                {activeCPId === 'create-new' && (
                  <span className="ml-2 px-2 py-0.5 text-[10px] font-semibold bg-cyan-500/12 text-cyan-300 border border-cyan-500/25 rounded-lg flex items-center gap-1">
                    Create Mode
                  </span>
                )}
             </h3>
             <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 items-stretch sm:items-end mb-4">
               <div className="flex items-end gap-2.5 flex-1 sm:flex-none">
                 <div className="flex flex-col gap-1.5 flex-1 sm:w-28">
                   <h4 className="text-[11px] font-medium text-slate-400 text-left">PlayResX</h4>
                   <input 
                     type="number" 
                     className={cn(
                       "w-full rounded-xl px-3 py-2 text-sm font-mono tabular-nums outline-none transition-all border",
                       isCPLocked 
                         ? "bg-[#070a10]/60 border-white/[0.06] text-slate-500 cursor-not-allowed" 
                         : "afx-studio-input text-white"
                     )}
                     value={playResX} 
                     onChange={e => setPlayResX(Number(e.target.value) || 1280)} 
                     placeholder="1280" 
                     disabled={isCPLocked}
                   />
                 </div>
                 
                 <div className="text-slate-500 font-semibold self-end mb-2.5 text-sm select-none font-mono">×</div>
                 
                 <div className="flex flex-col gap-1.5 flex-1 sm:w-28">
                   <h4 className="text-[11px] font-medium text-slate-400 text-left">
                     PlayResY
                   </h4>
                   <input 
                     type="number" 
                     className={cn(
                       "w-full rounded-xl px-3 py-2 text-sm font-mono tabular-nums outline-none transition-all border",
                       isCPLocked 
                         ? "bg-[#070a10]/60 border-white/[0.06] text-slate-500 cursor-not-allowed" 
                         : "afx-studio-input text-white"
                     )}
                     value={playResY} 
                     onChange={e => setPlayResY(Number(e.target.value) || 720)} 
                     placeholder="720" 
                     disabled={isCPLocked}
                   />
                 </div>
               </div>
               <button 
                 onClick={handleSave}
                 disabled={isCPLocked}
                 className={cn(
                   "w-full sm:w-auto font-semibold rounded-xl transition-all flex items-center justify-center gap-2 whitespace-nowrap shrink-0",
                   isCPLocked
                     ? "bg-white/[0.04] border border-white/[0.07] text-slate-500 cursor-not-allowed px-4 py-2 text-sm"
                     : "bg-cyan-500/12 hover:bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 active:scale-95 px-4 py-2 text-sm cursor-pointer"
                 )}
               >
                 {isCPLocked ? (
                   <>
                     <Lock className="w-4 h-4" /> System Locked
                   </>
                 ) : (
                   <>
                     {activeCPId === 'create-new' ? (
                       <>
                         <Plus className="w-4 h-4 text-cyan-400" /> Save New Preset
                       </>
                     ) : (
                       <>
                         <Save className="w-4 h-4" /> Save Default
                       </>
                     )}
                   </>
                 )}
               </button>
             </div>
             
             <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full sm:max-w-md">
                <input
                  type="text"
                  placeholder="Resolution Name (e.g. 1080p)"
                  value={newCPName}
                  onChange={(e) => { setNewCPName(e.target.value); if (isCPLocked && e.target.value.trim() !== '') { setActiveCPId('create-new'); } }}
                  className="afx-studio-input flex-1 rounded-xl px-3.5 py-2 text-sm"
                />
                <button 
                  onClick={handleCreateCP}
                  disabled={!newCPName.trim()}
                  className="px-4 py-2 bg-[#0a202b] hover:bg-cyan-500/20 text-cyan-300 font-semibold rounded-xl transition-all disabled:opacity-40 disabled:pointer-events-none flex items-center justify-center gap-2 shrink-0 border border-cyan-500/25 text-sm whitespace-nowrap cursor-pointer"
                >
                  <Save className="w-4 h-4" /> Save PRX/PRY
                </button>
             </div>
         </div>

         <div className="flex-1 border-t xl:border-t-0 xl:border-l border-white/[0.08] pt-4 xl:pt-0 xl:pl-6 overflow-hidden">
           <div className="flex flex-col xs:flex-row xs:items-center justify-between gap-2.5 mb-3.5 select-none">
             <div className="flex items-center gap-2">
               <h3 className="text-xs font-semibold text-slate-300 pr-2">Saved C-P Configurations</h3>
             </div>
             <button
               onClick={async () => {
                 const ok = await appConfirm('Kya aap system presets ko reset karna chahte hain? Sabhi custom changes reset ho jayenge.', {
                   title: 'Reset System Presets',
                   confirmText: 'Reset',
                   cancelText: 'Cancel',
                   destructive: true
                 });
                 if (ok) {
                   const savedCP = localStorage.getItem('afx_global_cps_v2');
                   if (savedCP) {
                     try {
                       const parsed = JSON.parse(savedCP);
                       const userOnly = parsed.filter((p: any) => !p.isSystem && !p.id.startsWith('sys-'));
                       const resetList = [...SYSTEM_CPS.map(s => ({ ...s })), ...userOnly];
                       saveCPsToStorage(resetList);
                     } catch(e) {
                       saveCPsToStorage(SYSTEM_CPS.map(s => ({ ...s })));
                     }
                   } else {
                     saveCPsToStorage(SYSTEM_CPS.map(s => ({ ...s })));
                   }
                   appToast('System presets successfully reset ho gaye hain!', 'success');
                   setTimeout(() => window.location.reload(), 600);
                 }
               }}
               className="text-[10px] text-amber-400 hover:text-amber-300 bg-amber-500/10 px-2.5 py-1 rounded border border-amber-500/20 transition-colors cursor-pointer"
             >
               Reset System Presets
             </button>
           </div>
           <div className="flex gap-2.5 overflow-x-auto custom-scrollbar pb-3.5 items-stretch">
             <div className={`border p-3.5 rounded-2xl shrink-0 flex flex-col justify-center gap-1 min-w-[145px] transition-all duration-200 cursor-pointer ${!activeCPId ? 'border-amber-500/40 bg-amber-500/[0.06] ring-1 ring-amber-500/15' : 'bg-[#070a10] hover:bg-[#0e131d] border-white/[0.07]'}`}>
               <button 
                 onClick={() => {
                   setActiveCPId(null);
                   setStyles(globalPresets?.styles || []);
                   setLines(globalPresets?.lines || []);
                   setPlayResX(globalPresets?.playResX || 1280);
                   setPlayResY(globalPresets?.playResY || 720);
                 }}
                 className="flex flex-col items-center justify-center text-center w-full h-full cursor-pointer outline-none"
               >
                 <span className={cn("font-semibold text-xs leading-tight transition-colors", !activeCPId ? 'text-amber-300' : 'text-slate-200 hover:text-amber-300')}>Normal</span>
                 <span className="text-[11px] text-slate-500 mt-1 select-none">Default Preset</span>
               </button>
             </div>

             {/* "+ Create New" Option button */}
             <div 
               className={`border p-3.5 rounded-2xl shrink-0 flex flex-col justify-center gap-1 min-w-[145px] transition-all duration-200 cursor-pointer ${
                 activeCPId === 'create-new' 
                   ? 'bg-cyan-500/[0.08] border-cyan-500/40 ring-1 ring-cyan-500/20' 
                   : 'bg-[#070a10] hover:bg-[#0e131d] border-white/[0.07]'
               }`}
               onClick={() => {
                 setActiveCPId('create-new');
                 setPlayResX(1280);
                 setPlayResY(720);
                 setNewCPName('');
               }}
             >
               <div className="flex flex-col items-center justify-center text-center w-full h-full select-none">
                 <span className={cn("font-semibold text-xs flex items-center gap-1 transition-colors", activeCPId === 'create-new' ? 'text-cyan-300' : 'text-cyan-400/80 hover:text-cyan-300')}>
                   <Plus className="w-3.5 h-3.5 stroke-[2.2]" /> Create
                 </span>
                 <span className="text-[11px] text-slate-500 mt-1">Custom Resolution</span>
               </div>
             </div>
           {savedCPs.length === 0 ? (
             <p className="text-xs text-slate-500 ml-2 mt-2 self-center">No custom CPs.</p>
           ) : (
             <>
               {savedCPs.map(cp => {
                 const isActive = cp.id === activeCPId;
                 const isSysCP = cp.isSystem || cp.id.startsWith('sys-');
                 const isLocked = isSysCP && !isAdmin;
                 return (
                 <div key={cp.id} className={cn("border rounded-2xl shrink-0 flex flex-col gap-2.5 min-w-[170px] sm:min-w-[180px] p-3.5 transition-all duration-200 relative justify-between", isActive ? 'border-cyan-500/45 bg-cyan-500/[0.07] ring-1 ring-cyan-500/15' : 'bg-[#070a10] hover:bg-[#0e131d] border-white/[0.07]')}>
                    <button 
                      onClick={() => loadCP(cp)}
                      className="text-left flex flex-col gap-0.5 group/btn cursor-pointer w-full outline-none"
                    >
                      <span className={cn("text-xs font-extrabold tracking-tight flex items-center gap-1.5 truncate transition-colors", isActive ? 'text-cyan-400' : 'text-gray-200 group-hover/btn:text-cyan-400')}>
                        {cp.name}
                        {isSysCP && (
                          <span 
                            onClick={(e) => {
                              e.stopPropagation();
                              if (!isAdmin) {
                                setShowPasswordModal(true);
                              } else {
                                setIsAdmin(false);
                                localStorage.removeItem('afx_is_owner');
                                showToast('Owner mode disabled!', 'info');
                              }
                            }}
                            className="cursor-pointer p-0.5 rounded hover:bg-white/10 flex items-center justify-center shrink-0"
                            title={isAdmin ? "System Preset (Unlocked) - Click to lock" : "Protected - Click to open Owner Password to Edit"}
                          >
                            {isAdmin ? (
                              <Unlock className="w-2.5 h-2.5 text-emerald-400" />
                            ) : (
                              <Lock className="w-2.5 h-2.5 text-amber-500/80" />
                            )}
                          </span>
                        )}
                      </span>
                      <span className="text-[10px] text-gray-500 font-mono font-normal">{cp.x} × {cp.y}</span>
                    </button>
                    
                    <AnimatePresence initial={false}>
                      {isActive && (
                        <motion.div 
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{ duration: 0.2 }}
                          className="pt-2.5 border-t border-white/[0.06] overflow-hidden flex items-center gap-1.5 mt-1"
                        >
                          {!isLocked ? (
                            <>
                              <button 
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setEditingCPConfig(cp);
                                  setIsCPEditorOpen(true);
                                }}
                                className="p-1.5 text-cyan-400 hover:text-white hover:bg-cyan-500/20 rounded-lg transition-all flex items-center justify-center cursor-pointer"
                                title="Directly View & Edit"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                              <button 
                                onClick={(e) => {
                                  e.stopPropagation();
                                  const snippet = {
                                    id: cp.id.startsWith('sys-') ? cp.id : `sys-${cp.x}-${cp.y}-${Math.random().toString(36).substring(2,6)}`,
                                    name: cp.name,
                                    x: cp.x,
                                    y: cp.y,
                                    styles: cp.styles || [],
                                    lines: cp.lines || []
                                  };
                                  navigator.clipboard.writeText(JSON.stringify(snippet, null, 2));
                                  appToast(`"${cp.name}" ka design code clipboard par copy ho gaya hai! Is copy kiye code ko AI chat box mein paste kar dijiye.`, 'success');
                                }}
                                className="p-1.5 text-emerald-400 hover:text-white hover:bg-emerald-500/20 rounded-lg transition-all flex items-center justify-center cursor-pointer"
                                title="Copy JSON Code for Global App (AI)"
                              >
                                <Copy className="w-3.5 h-3.5" />
                              </button>
                              <button 
                                onClick={(e) => updateCP(cp.id, e)}
                                className="p-1.5 text-blue-400 hover:text-white hover:bg-blue-500/20 rounded-lg transition-all flex items-center justify-center cursor-pointer"
                                title="Update with current settings"
                              >
                                <Save className="w-3.5 h-3.5" />
                              </button>
                              <button 
                                onClick={(e) => deleteCP(cp.id, e)}
                                className="p-1.5 text-rose-500/70 hover:text-white hover:bg-rose-500/20 rounded-lg transition-all flex items-center justify-center cursor-pointer ml-auto"
                                title="Delete CP"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          ) : (
                            <button 
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setShowPasswordModal(true);
                              }}
                              className="flex items-center justify-between w-full text-[9px] text-amber-500 hover:text-amber-400 font-bold uppercase tracking-wider font-mono select-none cursor-pointer bg-amber-500/10 hover:bg-amber-500/20 px-2 py-1 rounded transition-all border border-amber-500/20" 
                              title="Protected CP - Click to unlock with Owner Password to Edit"
                            >
                              <span>Protected (Unlock)</span>
                              <Lock className="w-2.5 h-2.5 animate-pulse" />
                            </button>
                          )}
                        </motion.div>
                      )}
                    </AnimatePresence>
                 </div>
                 );
               })}
             </>
           )}
           </div>
         </div>
      </div>

      {/* PREVIEW CONTAINER */}
      <div className="flex flex-col md:flex-row gap-6">
        <div className="flex-1">
          <div className="flex items-center justify-between mb-4">
             <h3 className="text-lg font-bold flex items-center gap-2">
               Preview
               <span className="text-xs font-normal text-cyan-400 bg-cyan-500/10 px-2 py-0.5 rounded-full border border-cyan-500/20">
                 {playResX}x{playResY}
               </span>
             </h3>
             <div className="flex items-center gap-2">
               <button 
                 onClick={() => setIsPlaying(!isPlaying)}
                 className="p-2 rounded-lg bg-white/10 hover:bg-white/20"
               >
                 {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
               </button>
             </div>
          </div>
          <div 
            className="w-full relative bg-transparent rounded-xl overflow-hidden pointer-events-none" 
            style={{ 
               paddingBottom: `${(playResY / playResX) * 100}%`,
               backgroundImage: "url('/cover.jpg')",
               backgroundSize: "cover",
               backgroundPosition: "center"
            }}
          >
            <div className="absolute inset-0 bg-black/40 shadow-2xl border border-white/10" />
            <div ref={containerRef} className="absolute inset-0">
              <JassubWasmOverlay
                assContent={stringifyASS(
                  '',
                  stringifyASSStyles(styles),
                  editingLineIdx !== null
                    ? lines.filter((_, i) => i === editingLineIdx)
                    : lines,
                  playResX,
                  playResY,
                  playResX,
                  playResY,
                  0
                )}
                currentTime={currentTime}
                width={containerSize.width}
                height={containerSize.height}
              />
            </div>
            {/* Time indicator */}
            <div className="absolute top-4 left-4 font-mono text-xs bg-black/60 px-2 py-1 rounded text-white font-medium shadow-lg backdrop-blur-md border border-white/10">
               0:00:{(currentTime).toFixed(2).padStart(5, '0')}
            </div>
          </div>
        </div>

        {/* EDITOR LIST */}
        <div className="w-full md:w-96 flex flex-col gap-4">
          <div className="flex justify-between items-center mb-0">
             <div className="flex items-center gap-2">
               <h3 className="text-lg font-bold">Auto Texts</h3>
               <button 
                 onClick={() => {
                   if (isAdmin) {
                     setIsAdmin(false);
                     localStorage.removeItem('afx_is_owner');
                     showToast('Owner mode disabled!', 'info');
                   } else {
                     setPasswordValue('');
                     setPasswordError('');
                     setShowPasswordModal(true);
                   }
                 }}
                 className={`p-1 text-xs rounded transition-colors ${isAdmin ? 'bg-amber-500/10 text-amber-400 hover:bg-amber-500/20' : 'text-gray-500 hover:text-gray-300'}`}
                 title={isAdmin ? "Exit owner mode" : "Enter owner mode to edit system lines"}
               >
                 {isAdmin ? <Unlock className="w-3.5 h-3.5 inline mr-1" /> : <Lock className="w-3.5 h-3.5 inline mr-1" />}
                 {isAdmin ? "Owner Active" : ""}
               </button>
             </div>
             <div className="flex items-center gap-2">
               <button onClick={handleSave} className="flex items-center gap-1 text-sm bg-cyan-700/30 text-cyan-200 px-3 py-1.5 rounded-lg hover:bg-cyan-600/40 font-bold border border-cyan-500/30 transition-all">
                 <Save className="w-4 h-4" /> Save
               </button>
               <button onClick={addLine} className="flex items-center gap-1 text-sm bg-cyan-500/20 text-cyan-400 px-3 py-1.5 rounded-lg hover:bg-cyan-500/30">
                 <Plus className="w-4 h-4" /> Add Text
               </button>
             </div>
          </div>

          <div className="flex-1 overflow-y-auto max-h-[500px] flex flex-col gap-3 pr-2 custom-scrollbar">
            {lines.map((line, idx) => {
              const isSysLine = isSystemLine(line.text);
              const isLocked = isSysLine && !isAdmin;
              return (
                <div 
                  key={`${line.id || 'line'}_${idx}`} 
                  onClick={() => handleEditClick(idx)}
                  className={cn(
                    "bg-white/5 border p-3 rounded-xl flex flex-col gap-2 transition-colors group",
                    isLocked ? "cursor-default opacity-90 border-white/5" : "cursor-pointer",
                    editingLineIdx === idx ? "border-cyan-500/50 bg-cyan-500/5" : "border-white/10 hover:border-white/20"
                  )}
                >
                    <div className="flex justify-between items-start">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[10px] bg-white/10 px-2 py-0.5 rounded font-mono text-cyan-400">{line.style}</span>
                        <span className="text-[10px] text-gray-400 font-mono">{line.start}s - {line.end}s</span>
                        {isSysLine && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (!isAdmin) {
                                setShowPasswordModal(true);
                              } else {
                                setIsAdmin(false);
                                localStorage.removeItem('afx_is_owner');
                                showToast('Owner mode disabled!', 'info');
                              }
                            }}
                            className={cn(
                              "text-[9px] border px-1.5 py-0.5 rounded flex items-center gap-1 font-mono transition-all cursor-pointer",
                              isAdmin 
                                ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20 hover:bg-emerald-500/20" 
                                : "bg-amber-500/10 text-amber-500 border-amber-500/20 hover:bg-amber-500/20"
                            )}
                            title={isAdmin ? "System line (Unlocked) - Click to lock" : "Protected - Click to unlock with Owner Password"}
                          >
                            {isAdmin ? <Unlock className="w-2.5 h-2.5 text-emerald-400" /> : <Lock className="w-2.5 h-2.5 text-amber-500/80" />}
                            {isAdmin ? "System" : "Protected"}
                          </button>
                        )}
                      </div>
                      <div className="flex gap-1">
                        {!isLocked && (
                          <button 
                            onClick={(e) => { 
                              e.stopPropagation(); 
                              setLines(lines.filter((_, i) => i !== idx)); 
                              if(editingLineIdx === idx) setEditingLineIdx(null);
                              else if (editingLineIdx !== null && editingLineIdx > idx) setEditingLineIdx(editingLineIdx - 1);
                            }}
                            className="p-1.5 hover:bg-red-500/20 rounded-lg text-gray-400 hover:text-red-400"
                            title="Delete text line"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>
                    <p className="text-sm font-mono break-all text-gray-300 line-clamp-3">{line.text}</p>
                </div>
              );
            })}
            {lines.length === 0 && (
               <div className="text-center p-8 text-gray-500 text-sm bg-white/5 rounded-xl border border-white/5 border-dashed">
                 No auto texts added.
               </div>
            )}
          </div>
        </div>
      </div>

      <AnimatePresence>
        {editingLineIdx !== null && currentLine && (() => {
          const isEditorLocked = isSystemLine(currentLine.text) && !isAdmin;
          return (
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              className="w-full afx-studio-panel overflow-hidden flex flex-col"
            >
              <div className="px-4 py-3 border-b border-white/[0.08] flex items-center justify-between bg-[#090c12]">
                <div className="flex items-center gap-4">
                   <h3 className="font-semibold text-sm text-white flex items-center gap-2">
                     <Type className="w-4 h-4 text-cyan-400" /> {isEditorLocked ? "Viewing Protected Text" : "Editing Text"}
                   </h3>
                   <div className="flex bg-[#070a10] rounded-xl p-1 border border-white/[0.08]">
                     {isEditorLocked ? (
                       <span className="text-gray-400 text-xs px-2 py-0.5 font-mono">
                         {currentLine.start.toFixed(2)}s - {currentLine.end.toFixed(2)}s (Locked)
                       </span>
                     ) : (
                       <>
                         <TimeInput value={currentLine.start} onChange={v => updateLine(editingLineIdx, {start: v})} className="bg-transparent text-xs w-16 text-center outline-none text-white border-none" />
                         <span className="text-gray-500 text-xs px-2">-</span>
                         <TimeInput value={currentLine.end} onChange={v => updateLine(editingLineIdx, {end: v})} className="bg-transparent text-xs w-16 text-center outline-none text-white border-none" />
                       </>
                     )}
                   </div>
                </div>
                <div className="flex items-center gap-2">
                  {!isEditorLocked && (
                    <button 
                      onClick={() => {
                        handleSave();
                        setEditingLineIdx(null);
                      }} 
                      className="flex items-center gap-2 bg-cyan-500/20 text-cyan-400 hover:bg-cyan-500/30 px-3 py-1.5 rounded-lg text-sm font-bold transition-colors"
                    >
                       <Save className="w-4 h-4" /> Save
                    </button>
                  )}
                  <button onClick={() => setEditingLineIdx(null)} className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white">
                     <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
              
              <div className="p-4 grid grid-cols-1 md:grid-cols-4 gap-4">
                 <div className="md:col-span-3 flex flex-col gap-2">
                   <div className="flex flex-col gap-1 h-full">
                      <div className="flex justify-between items-center mb-1">
                        <label className="text-[10px] font-bold uppercase tracking-widest opacity-40">RAW ASS TEXT (Code + Text)</label>
                        {isEditorLocked && (
                          <span className="text-[10px] text-amber-500 flex items-center gap-1 font-semibold">
                            <Lock className="w-3 h-3" /> Protected System Line
                          </span>
                        )}
                      </div>
                      <textarea 
                        spellCheck={false}
                        value={currentLine.text || ""}
                        onChange={(e) => updateLine(editingLineIdx, { text: e.target.value })}
                        className={cn(
                          "w-full h-full min-h-[140px] border rounded-xl p-4 text-sm font-mono outline-none resize-y",
                          isEditorLocked 
                            ? "bg-black/30 border-white/5 text-gray-400 cursor-not-allowed" 
                            : "bg-black/60 border-white/10 text-cyan-200 focus:border-cyan-500/50"
                        )}
                        placeholder="{\pos(x,y)}Dialogue text goes here..."
                        disabled={isEditorLocked}
                      />
                   </div>
                   {currentLine.text?.includes('{') && (
                      <div className="flex flex-wrap gap-2 mt-1">
                        {currentLine.text.match(/\{.*?\}/g)?.map((tag, i) => (
                          <span key={i} className="text-[10px] font-mono bg-cyan-500/10 text-cyan-400 px-2 py-1 rounded border border-cyan-500/20 truncate max-w-[200px]">
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}
                 </div>
                 <div className="flex flex-col gap-3">
                    <div>
                      <label className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-1 block">Style</label>
                      <select 
                        value={currentLine.style}
                        onChange={(e) => updateLine(editingLineIdx, { style: e.target.value })}
                        className={cn(
                          "w-full border rounded-lg px-3 py-2 text-sm outline-none",
                          isEditorLocked 
                            ? "bg-black/20 border-white/5 text-gray-400 cursor-not-allowed" 
                            : "bg-black/40 border-white/10 text-gray-200 focus:border-cyan-500/50"
                        )}
                        disabled={isEditorLocked}
                      >
                         {styles.map(s => <option key={s.name} value={s.name}>{s.name}</option>)}
                         {!styles.some(s => s.name === "Default") && <option value="Default">Default</option>}
                      </select>
                    </div>
                    <div>
                      <label className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-1 block">Layer</label>
                      <input 
                        type="number"
                        value={currentLine.layer}
                        onChange={(e) => updateLine(editingLineIdx, { layer: Number(e.target.value) || 0 })}
                        className={cn(
                          "w-full border rounded-lg px-3 py-2 text-sm outline-none",
                          isEditorLocked 
                            ? "bg-black/20 border-white/5 text-gray-400 cursor-not-allowed" 
                            : "bg-black/40 border-white/10 text-gray-200 focus:border-cyan-500/50"
                        )}
                        disabled={isEditorLocked}
                      />
                    </div>
                 </div>
              </div>
            </motion.div>
          );
        })()}
      </AnimatePresence>

      <div className="flex items-center justify-between mt-6">
        <div className="flex items-center gap-4">
          <h3 className="text-lg font-bold">Auto Styles Manager</h3>
          <AnimatePresence>
            {saveMessage && (
              <motion.span 
                initial={{ opacity: 0, x: -10 }} 
                animate={{ opacity: 1, x: 0 }} 
                exit={{ opacity: 0 }} 
                className="text-emerald-400 text-sm font-bold bg-emerald-500/10 px-3 py-1 rounded-full border border-emerald-500/20"
              >
                {saveMessage}
              </motion.span>
            )}
          </AnimatePresence>
        </div>
        <div className="flex gap-2">
          <button 
            onClick={handleSave}
            className="flex items-center gap-1 text-sm bg-emerald-500/20 text-emerald-400 px-3 py-1.5 rounded-lg hover:bg-emerald-500/30 font-bold"
          >
            <Save className="w-4 h-4" /> Save Changes
          </button>
          <button 
            onClick={() => {
              const newStyleName = "NewStyle_" + Math.random().toString(36).substring(2,6);
              const newStyle = styles.length > 0 ? { ...styles[0], name: newStyleName } : { ...parseASSStyles('[V4+ Styles]\nFormat: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding\nStyle: Default,Arial,20,&H00FFFFFF,&H00FFFFFF,&H00000000,&H00000000,0,0,0,0,100,100,0,0,1,1,1,2,10,10,10,1')[0], name: newStyleName };
              setStyles([...styles, newStyle]);
              setEditingStyleIdx(styles.length);
            }}
            className="flex items-center gap-1 text-sm bg-cyan-500/20 text-cyan-400 px-3 py-1.5 rounded-lg hover:bg-cyan-500/30"
          >
            <Plus className="w-4 h-4" /> Add Style
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
        {styles.map((s, idx) => {
          const isSysStyle = isSystemStyle(s.name);
          const isLocked = isSysStyle && !isAdmin;
          return (
            <div 
              key={idx} 
              className={cn(
                "bg-white/5 border rounded-xl flex items-center justify-between p-3 transition-colors",
                isLocked ? "border-white/5 opacity-90" : "border-white/10 hover:border-white/20"
              )}
            >
               <div className="flex flex-col">
                  <div className="flex items-center gap-1.5">
                    <span className="font-bold text-sm text-cyan-400">{s.name}</span>
                    {isSysStyle && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (!isAdmin) {
                            setShowPasswordModal(true);
                          } else {
                            setIsAdmin(false);
                            localStorage.removeItem('afx_is_owner');
                            showToast('Owner mode disabled!', 'info');
                          }
                        }}
                        className={cn(
                          "text-[9px] border px-1.5 py-0.5 rounded flex items-center gap-1 font-mono transition-all cursor-pointer",
                          isAdmin 
                            ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20 hover:bg-emerald-500/20" 
                            : "bg-amber-500/10 text-amber-500 border-amber-500/20 hover:bg-amber-500/20"
                        )}
                        title={isAdmin ? "System style (Unlocked) - Click to lock" : "Protected - Click to unlock with Owner Password"}
                      >
                        {isAdmin ? <Unlock className="w-2.5 h-2.5 text-emerald-400" /> : <Lock className="w-2.5 h-2.5 text-amber-500/80" />}
                        {isAdmin ? "System" : "Protected"}
                      </button>
                    )}
                  </div>
                  <span className="font-mono text-xs text-gray-500">{s.fontName} - {s.fontSize}</span>
               </div>
               <div className="flex gap-2">
                  {!isLocked ? (
                    <>
                      <button 
                        onClick={() => setEditingStyleIdx(idx)}
                        className="p-2 bg-white/10 hover:bg-white/20 rounded-lg text-white"
                        title="Edit Style (Aa)"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button 
                        onClick={() => {
                          setStyles(styles.filter((_, i) => i !== idx));
                          if (editingStyleIdx === idx) setEditingStyleIdx(null);
                        }}
                        className="p-2 hover:bg-red-500/20 rounded-lg text-gray-400 hover:text-red-400"
                        title="Delete Style"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </>
                  ) : (
                    <div className="p-2 text-gray-500" title="Protected Style - Unlock as Owner to Edit">
                      <Lock className="w-4 h-4" />
                    </div>
                  )}
               </div>
            </div>
          );
        })}
      </div>
      
      <div className="bg-[#0b0e14] border border-white/[0.08] rounded-2xl p-4 mt-2">
        <div className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-3 flex flex-wrap items-center gap-2 justify-between">
          <span className="flex items-center gap-1.5">
            Raw ASS Format Editor
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleOpenRawEditor}
              className="text-[10.5px] font-semibold normal-case tracking-normal bg-cyan-500/12 text-cyan-300 border border-cyan-500/30 px-2.5 py-1 rounded-lg flex items-center gap-1.5 hover:bg-cyan-500/20 transition-all cursor-pointer"
              title="Open full-screen Raw ASS Editor"
            >
              <Maximize2 className="w-3 h-3" /> Full Page
            </button>
            {isCPLocked ? (
              <button
                type="button"
                onClick={() => setShowPasswordModal(true)}
                className="text-[10px] normal-case tracking-normal bg-amber-500/10 text-amber-400 border border-amber-500/20 px-2 py-1 rounded-lg flex items-center gap-1 font-mono hover:bg-amber-500/20 transition-all cursor-pointer"
                title="Protected - Click to unlock with Owner Password"
              >
                <Lock className="w-3 h-3 text-amber-500/80" /> Protected
              </button>
            ) : (
              <span className="text-[10px] normal-case tracking-normal bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-1 rounded-lg flex items-center gap-1 font-mono">
                <Unlock className="w-3 h-3 text-emerald-400" /> Unlocked
              </span>
            )}
          </div>
        </div>
        <textarea 
           spellCheck={false}
           className={cn(
             "w-full bg-transparent font-mono text-xs outline-none h-48 resize-y custom-scrollbar transition-colors",
             isCPLocked ? "text-gray-500 cursor-not-allowed" : "text-cyan-200"
           )}
           value={stringifyASSStyles(styles).replace('[V4+ Styles]\nFormat: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding\n', '')}
           onChange={e => {
             if (isCPLocked) return;
             const val = e.target.value;
             try {
                const parsed = parseASSStyles('[V4+ Styles]\nFormat: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding\n' + val);
                setStyles(parsed);
             } catch (err) {}
           }}
           disabled={isCPLocked}
        />
        <p className="text-xs text-gray-500 mt-2">
          {isCPLocked 
            ? "Protected Settings - Unlock as Owner to Edit!" 
            : "Paste raw ASS style lines here. These will be added as default styles to every new project."
          }
        </p>
      </div>

      <AnimatePresence>
        {editingStyleIdx !== null && styles[editingStyleIdx] && (
          <StyleEditorModal 
            initialStyle={styles[editingStyleIdx]}
            customFonts={customFonts}
            onApply={(newStyle, close) => {
              const newList = [...styles];
              newList[editingStyleIdx] = newStyle;
              setStyles(newList);
              if (close) setEditingStyleIdx(null);
            }}
            onCancel={() => setEditingStyleIdx(null)}
          />
        )}
        
        {isCPEditorOpen && editingCPConfig && (
          <CPEditorModal
            isOpen={isCPEditorOpen}
            onClose={() => {
              setIsCPEditorOpen(false);
              setEditingCPConfig(null);
            }}
            cpConfig={editingCPConfig}
            customFonts={customFonts}
            onSave={handleCPEditorSave}
          />
        )}
        
      </AnimatePresence>

      {showRawEditor && typeof document !== 'undefined' && createPortal(
        <motion.div 
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 8 }}
          transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          className="fixed inset-0 z-[220] w-full h-[100dvh] bg-[#05070b] flex flex-col overflow-hidden overscroll-none"
        >
          {/* Full-Width Single-Row Page Header (PC & Mobile) */}
          <header className="shrink-0 afx-studio-header px-2.5 sm:px-6 py-2.5 sm:py-3 pt-[max(0.625rem,env(safe-area-inset-top))] pl-[max(0.625rem,env(safe-area-inset-left))] pr-[max(0.625rem,env(safe-area-inset-right))] flex items-center justify-between gap-2 sm:gap-4">
            <div className="flex items-center gap-2 sm:gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setShowRawEditor(false)}
                className="w-9 h-9 sm:w-10 sm:h-10 text-slate-300 hover:text-white rounded-xl hover:bg-white/[0.06] active:scale-95 transition-all cursor-pointer shrink-0 flex items-center justify-center"
                aria-label="Back"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div className="hidden sm:flex w-10 h-10 bg-[#0e1b33] border border-blue-500/25 rounded-xl items-center justify-center shrink-0">
                <FileText className="w-5 h-5 text-blue-400" />
              </div>
              <div className="min-w-0">
                <h3 className="text-[13px] sm:text-lg font-semibold tracking-tight text-white leading-tight truncate flex items-center gap-1.5">
                  <span className="truncate">FREEDOM EDITOR</span>
                  {isCPLocked && <Lock className="w-3.5 h-3.5 text-amber-400 shrink-0" />}
                </h3>
                <p className="text-[10.5px] sm:text-xs font-medium text-slate-400 truncate">
                  {isCPLocked ? "Protected .ASS (locked)" : "Raw .ASS full page editor"}
                </p>
              </div>
            </div>
            
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <button 
                type="button"
                onClick={() => setWrapText(!wrapText)}
                className={cn(
                  "justify-center items-center gap-1.5 px-2.5 sm:px-4 h-9 sm:h-10 rounded-xl text-[11px] sm:text-sm font-medium transition-all border whitespace-nowrap shrink-0 cursor-pointer flex",
                  wrapText 
                    ? "bg-cyan-500/12 text-cyan-300 border-cyan-500/30 hover:bg-cyan-500/20" 
                    : "bg-white/[0.04] text-slate-300 border-white/[0.08] hover:bg-white/[0.08]"
                )}
              >
                <span className="sm:hidden">{wrapText ? 'Wrap' : 'No Wrap'}</span>
                <span className="hidden sm:inline">Wrap {wrapText ? 'ON' : 'OFF'}</span>
              </button>

              <button 
                type="button"
                onClick={() => setShowRawEditor(false)}
                className="hidden sm:flex justify-center items-center gap-1.5 px-4 h-10 rounded-xl text-sm font-medium text-slate-300 hover:text-white bg-white/[0.04] hover:bg-white/[0.08] transition-colors border border-white/[0.08] whitespace-nowrap shrink-0 cursor-pointer"
              >
                Cancel
              </button>

              <button 
                type="button"
                onClick={handleApplyRawEditor}
                disabled={isCPLocked}
                className={cn(
                  "justify-center items-center gap-1.5 px-3 sm:px-5 h-9 sm:h-10 rounded-xl text-xs sm:text-sm font-semibold transition-all border whitespace-nowrap shrink-0 flex",
                  isCPLocked 
                    ? "bg-white/[0.04] text-slate-500 border-white/[0.06] cursor-not-allowed" 
                    : "bg-blue-500 hover:bg-blue-400 text-white border-blue-400/20 shadow-lg shadow-blue-500/15 active:scale-95 cursor-pointer"
                )}
              >
                {isCPLocked ? (
                  <>
                    <Lock className="w-3.5 h-3.5" />
                    <span>Locked</span>
                  </>
                ) : (
                  <>
                    <Save className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                    <span>Save</span>
                  </>
                )}
              </button>
            </div>
          </header>
          
          {/* Full-Bleed Edge-to-Edge Editor Area */}
          <div className="flex-1 min-h-0 bg-[#070a10] flex flex-col overflow-hidden">
            <textarea
              className={cn(
                "w-full h-full flex-1 bg-transparent border-0 outline-none font-mono text-[12.5px] sm:text-sm leading-6 sm:leading-7 px-3 sm:px-6 py-3.5 sm:py-4 resize-none custom-scrollbar overscroll-contain transition-colors",
                wrapText ? "whitespace-pre-wrap" : "whitespace-pre",
                isCPLocked ? "text-slate-500 cursor-not-allowed" : "text-[#73d5e6]"
              )}
              value={rawASSContent}
              onChange={e => {
                if (isCPLocked) return;
                setRawASSContent(e.target.value);
              }}
              disabled={isCPLocked}
              spellCheck={false}
              autoCapitalize="off"
              autoCorrect="off"
              autoComplete="off"
              placeholder="[Script Info]..."
            />
          </div>

          {/* Compact Full-Width Status Footer */}
          <footer className="shrink-0 px-3 sm:px-6 py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] bg-[#090c12] border-t border-white/[0.08] flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-400">
            <span>{rawASSContent ? rawASSContent.split('\n').length : 0} lines · {rawASSContent.length} chars</span>
            <span>{wrapText ? 'Wrap ON' : 'No Wrap'}</span>
          </footer>
        </motion.div>,
        document.body
      )}

      <div className="flex flex-col sm:flex-row justify-end items-stretch sm:items-center gap-3 mt-8 pb-4 z-30 w-full">
        {isAdmin && (
          <button 
            onClick={() => {
              const dataToExport = {
                systemCPs: savedCPs.filter(c => !c.isSystem),
                globalStyles: styles,
                globalLines: lines
              };
              const jsonStr = JSON.stringify(dataToExport, null, 2);
              navigator.clipboard.writeText(jsonStr).then(() => {
                 showToast('✅ A-CED Data Copy ho gaya hai! IMPORTANT: App walo ke liye update karne ke liye, copy kiya hua data abhi AI chat mein paste karke mujhe (AI ko) bhejo!', 'success');
              }).catch(err => {
                 showToast('❌ Copy failed! Console check karo.', 'error');
                 console.log(jsonStr);
              });
            }} 
            className="flex items-center justify-center gap-2 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 hover:border-emerald-500/50 px-5 py-3.5 sm:py-3 rounded-2xl font-extrabold text-xs sm:text-sm tracking-wider uppercase transition-all duration-300 shadow-xl shadow-emerald-950/20 w-full sm:w-auto active:scale-[0.98]"
          >
            <Type className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
            <span>A-CED (Apply Changes for Everyone)</span>
          </button>
        )}

        <button 
          onClick={handleSave} 
          className="flex items-center justify-center gap-2 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white px-6 py-3.5 sm:py-3 rounded-2xl font-extrabold text-xs sm:text-sm tracking-wider uppercase transition-all duration-300 shadow-xl shadow-cyan-500/15 w-full sm:w-auto active:scale-[0.98]"
        >
          <Save className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
          <span>Save Global Presets Configuration</span>
        </button>
      </div>

      {/* Custom Toast Notification component */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="fixed bottom-6 left-1/2 transform -translate-x-1/2 z-[100] max-w-sm w-full mx-auto px-4"
          >
            <div className={cn(
              "p-4 rounded-xl shadow-2xl border flex items-center gap-3 backdrop-blur-md text-sm font-semibold text-white",
              toastType === 'success' ? "bg-emerald-950/90 border-emerald-500/30 text-emerald-200" :
              toastType === 'error' ? "bg-red-950/90 border-red-500/30 text-red-200" :
              "bg-cyan-950/90 border-cyan-500/30 text-cyan-200"
            )}>
              <div className="flex-1">{toastMessage}</div>
              <button 
                onClick={() => setToastMessage(null)}
                className="opacity-70 hover:opacity-100 p-1 hover:bg-white/10 rounded transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Custom Password Input Dialog (Modal) */}
      <AnimatePresence>
        {showPasswordModal && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[90] flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.95, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 20 }}
              className="afx-studio-card afx-studio-card-amber max-w-md w-full p-6 relative"
            >
              <button 
                type="button"
                onClick={() => setShowPasswordModal(false)}
                className="absolute top-4 right-4 text-slate-400 hover:text-white hover:bg-white/[0.06] p-1.5 rounded-lg transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="flex items-center gap-3 mb-5">
                <div className="w-11 h-11 bg-[#241b0a] border border-amber-500/25 rounded-xl text-amber-400 flex items-center justify-center shrink-0">
                  <Lock className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-white">Owner Access Required</h3>
                  <p className="text-xs text-slate-400">System presets &amp; auto text edit/delete karne ke liye unlock karein.</p>
                </div>
              </div>

              <form 
                onSubmit={(e) => {
                  e.preventDefault();
                  if (passwordValue === 'RADHA9874') {
                    setIsAdmin(true);
                    localStorage.setItem('afx_is_owner', 'true');
                    setShowPasswordModal(false);
                    setPasswordValue('');
                    setPasswordError('');
                    showToast('Owner mode activated! Ab aap system presets aur lines edit/delete kar sakte hain.', 'success');
                  } else {
                    setPasswordError('Galat password! Dobara koshish karein.');
                  }
                }}
                className="flex flex-col gap-4"
              >
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1.5">Owner Password</label>
                  <input 
                    type="password"
                    autoFocus
                    value={passwordValue}
                    onChange={(e) => {
                      setPasswordValue(e.target.value);
                      if (passwordError) setPasswordError('');
                    }}
                    placeholder="Enter owner password..."
                    className="afx-studio-input w-full px-4 py-2.5 rounded-xl font-mono tracking-widest text-sm"
                  />
                  {passwordError && (
                    <p className="text-xs text-rose-400 mt-1.5 font-medium">{passwordError}</p>
                  )}
                </div>

                <div className="flex gap-2.5 mt-1">
                  <button
                    type="button"
                    onClick={() => setShowPasswordModal(false)}
                    className="flex-1 py-2.5 bg-white/[0.04] hover:bg-white/[0.08] text-slate-300 font-medium rounded-xl text-sm transition-colors border border-white/[0.08] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-2.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold rounded-xl text-sm transition-all shadow-lg shadow-cyan-500/15 cursor-pointer"
                  >
                    Unlock
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
};
