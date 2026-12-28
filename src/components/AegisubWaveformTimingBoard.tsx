import React, { useRef, useEffect, useState, useCallback } from 'react';
import { 
  Play, 
  Pause, 
  Maximize2, 
  Minimize2, 
  Volume2, 
  ZoomIn, 
  ZoomOut, 
  Check, 
  ChevronRight, 
  ChevronLeft,
  AudioLines,
  Zap,
  Activity
} from 'lucide-react';
import { Subtitle } from '../lib/subtitleUtils';

interface AegisubWaveformTimingBoardProps {
  currentTime: number;
  duration: number;
  activeSubtitle: Subtitle | null;
  onUpdateSubtitle: (updates: Partial<Subtitle>) => void;
  onSeek: (time: number) => void;
  isPlaying: boolean;
  onTogglePlay: () => void;
  onNextLine: () => void;
  onPrevLine: () => void;
  videoUrl: string | null;
  externalPeaks?: number[] | null;
  externalPeaksLabel?: string;
  onOpenFFmpegStudio?: () => void;
}

export function AegisubWaveformTimingBoard({
  currentTime,
  duration,
  activeSubtitle,
  onUpdateSubtitle,
  onSeek,
  isPlaying,
  onTogglePlay,
  onNextLine,
  onPrevLine,
  videoUrl,
  externalPeaks,
  externalPeaksLabel,
  onOpenFFmpegStudio
}: AegisubWaveformTimingBoardProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  
  // Custom states matching Aegisub parameters
  const [zoom, setZoom] = useState(40); // Pixels per second
  const [gain, setGain] = useState(1.5); // Vertical multiplier
  const [viewMode, setViewMode] = useState<'wave' | 'spectrum'>('wave');
  const [realPeaks, setRealPeaks] = useState<number[] | null>(null);
  const [decodingStatus, setDecodingStatus] = useState<'idle' | 'decoding' | 'success' | 'failed'>('idle');
  
  const [canvasWidth, setCanvasWidth] = useState(800);
  const canvasHeight = 110;

  // Track resizing of panel
  useEffect(() => {
    if (!containerRef.current) return;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setCanvasWidth(Math.floor(entry.contentRect.width));
      }
    });
    observer.observe(containerRef.current);
    
    const rect = containerRef.current.getBoundingClientRect();
    if (rect.width > 0) setCanvasWidth(Math.floor(rect.width));
    
    return () => observer.disconnect();
  }, []);

  // Web Audio Audio decoding structure for the actual video if loaded!
  useEffect(() => {
    if (!videoUrl) {
      setRealPeaks(null);
      setDecodingStatus('idle');
      return;
    }

    let isCancelled = false;
    setDecodingStatus('decoding');

    const decodeAudio = async () => {
      try {
        const response = await fetch(videoUrl);
        if (!response.ok) throw new Error("Fetch failed");
        
        const arrayBuffer = await response.arrayBuffer();
        if (isCancelled) return;

        const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
        const audioCtx = new AudioContextClass();
        
        // Decode audio data safely in thread
        const decodedBuffer = await audioCtx.decodeAudioData(arrayBuffer);
        if (isCancelled) {
          audioCtx.close();
          return;
        }

        const channelData = decodedBuffer.getChannelData(0);
        const sampleRate = decodedBuffer.sampleRate;
        
        // Generate average peak values per 0.1s (10 peaks per second)
        const peakInterval = 0.1; // 100ms blocks
        const pointsCount = Math.ceil(decodedBuffer.duration / peakInterval);
        const generatedPeaks: number[] = new Array(pointsCount);

        const samplesPerBlock = Math.floor(sampleRate * peakInterval);
        for (let i = 0; i < pointsCount; i++) {
          const startSample = i * samplesPerBlock;
          const endSample = Math.min((i + 1) * samplesPerBlock, channelData.length);
          
          let maxVal = 0;
          for (let s = startSample; s < endSample; s++) {
            const val = Math.abs(channelData[s]);
            if (val > maxVal) maxVal = val;
          }
          generatedPeaks[i] = maxVal;
        }

        audioCtx.close();
        if (!isCancelled) {
          setRealPeaks(generatedPeaks);
          setDecodingStatus('success');
        }
      } catch (err) {
        console.warn("Audio Context decoding failed, falling back to procedural waves:", err);
        if (!isCancelled) {
          setDecodingStatus('failed');
        }
      }
    };

    decodeAudio();

    return () => {
      isCancelled = true;
    };
  }, [videoUrl]);

  // Viewport time calculations (Keep current time centered)
  const viewWidthSeconds = canvasWidth / zoom;
  const viewStartTime = Math.max(0, currentTime - viewWidthSeconds / 2);
  const viewEndTime = viewStartTime + viewWidthSeconds;

  // Convert Time to X pixel offset on canvas
  const getX = useCallback((time: number) => {
    return (time - viewStartTime) * zoom;
  }, [viewStartTime, zoom]);

  // Convert X pixel to Time coordinate
  const getTime = useCallback((x: number) => {
    return viewStartTime + (x / zoom);
  }, [viewStartTime, zoom]);

  // Handle Dragging Timing Blocks on Waveform
  const dragRef = useRef<{
    type: 'start' | 'end' | 'middle';
    origStart: number;
    origEnd: number;
    startX: number;
  } | null>(null);

  const getActiveZone = useCallback(() => {
    if (!activeSubtitle) return null;
    const sX = getX(activeSubtitle.start);
    const eX = getX(activeSubtitle.end);
    return { sX, eX };
  }, [activeSubtitle, getX]);

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!activeSubtitle) return;
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    
    const mouseX = e.clientX - rect.left;
    const mouseTime = getTime(mouseX);
    const zone = getActiveZone();
    
    if (e.button === 0) { // Left Click
      if (zone) {
        // Check if cursor clicked near start marker handle (within 8px)
        if (Math.abs(mouseX - zone.sX) < 8) {
          dragRef.current = { type: 'start', origStart: activeSubtitle.start, origEnd: activeSubtitle.end, startX: e.clientX };
          return;
        }
        // Check if cursor clicked near end marker handle (within 8px)
        if (Math.abs(mouseX - zone.eX) < 8) {
          dragRef.current = { type: 'end', origStart: activeSubtitle.start, origEnd: activeSubtitle.end, startX: e.clientX };
          return;
        }
        // Clicking inside block permits moving overall timing block
        if (mouseX > zone.sX && mouseX < zone.eX) {
          dragRef.current = { type: 'middle', origStart: activeSubtitle.start, origEnd: activeSubtitle.end, startX: e.clientX };
          return;
        }
      }
      
      // Standard click on empty waveform area sets Start Time
      onUpdateSubtitle({ start: Math.max(0, mouseTime) });
    } else if (e.button === 2) { // Right Click
      // sets End Time
      e.preventDefault();
      onUpdateSubtitle({ end: Math.min(duration, mouseTime) });
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    
    const mouseX = e.clientX - rect.left;
    const zone = getActiveZone();
    
    // Change Cursor based on Position
    if (canvasRef.current) {
      if (dragRef.current) {
        canvasRef.current.style.cursor = 'ew-resize';
      } else if (zone && (Math.abs(mouseX - zone.sX) < 8 || Math.abs(mouseX - zone.eX) < 8)) {
        canvasRef.current.style.cursor = 'ew-resize';
      } else if (zone && mouseX > zone.sX && mouseX < zone.eX) {
        canvasRef.current.style.cursor = 'grab';
      } else {
        canvasRef.current.style.cursor = 'crosshair';
      }
    }

    if (!dragRef.current || !activeSubtitle) return;

    // Execute active dragging shift
    const deltaX = e.clientX - dragRef.current.startX;
    const deltaTime = deltaX / zoom;

    if (dragRef.current.type === 'start') {
      const newStart = Math.min(activeSubtitle.end - 0.1, Math.max(0, dragRef.current.origStart + deltaTime));
      onUpdateSubtitle({ start: newStart });
    } else if (dragRef.current.type === 'end') {
      const newEnd = Math.max(activeSubtitle.start + 0.1, Math.min(duration, dragRef.current.origEnd + deltaTime));
      onUpdateSubtitle({ end: newEnd });
    } else if (dragRef.current.type === 'middle') {
      const blockDuration = dragRef.current.origEnd - dragRef.current.origStart;
      const newStart = Math.max(0, dragRef.current.origStart + deltaTime);
      onUpdateSubtitle({ start: newStart, end: newStart + blockDuration });
    }
  };

  const handleMouseUp = () => {
    dragRef.current = null;
  };

  const handleDoubleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const mouseX = e.clientX - rect.left;
    const mouseTime = getTime(mouseX);
    onSeek(Math.max(0, Math.min(duration, mouseTime)));
  };

  // Rendering Loop for the Waveform Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Set pixel ratio
    const dpr = window.devicePixelRatio || 1;
    canvas.width = canvasWidth * dpr;
    canvas.height = canvasHeight * dpr;
    ctx.scale(dpr, dpr);

    // Context drawing bounds
    const w = canvasWidth;
    const h = canvasHeight;

    // Clear Canvas with sleek aegisub grid navy theme
    ctx.fillStyle = '#060a12';
    ctx.fillRect(0, 0, w, h);

    // Draw secondary grid lines (each 0.5s or 1.0s)
    const labelSpacing = zoom > 60 ? 0.5 : 1.0;
    const startGridTime = Math.floor(viewStartTime / labelSpacing) * labelSpacing;

    ctx.strokeStyle = '#22d3ee08';
    ctx.lineWidth = 1;

    for (let t = startGridTime; t <= viewEndTime; t += labelSpacing) {
      const gx = getX(t);
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, h);
      ctx.stroke();

      // Time Stamp tags
      if (Math.abs(t % 1) < 0.01) {
        ctx.fillStyle = '#22d3ee30';
        ctx.font = '8px ui-monospace, SFMono-Regular, monospace';
        ctx.fillText(`${formatTimeDisplay(t)}s`, gx + 3, h - 5);
      }
    }

    // DRAW AUDIO PATH (WAVEFORM / SPECTRUM)
    ctx.lineWidth = 1.5;
    
    // Fallback Procedural peaks generator if real Audio buffering failed
    const sampleWidth = 2.5; // width of peaks bar
    const totalBars = Math.ceil(w / sampleWidth);
    
    for (let col = 0; col < totalBars; col++) {
      const barX = col * sampleWidth;
      const barTime = getTime(barX);
      
      let peak = 0;

      const activePeaks = externalPeaks && externalPeaks.length > 0 ? externalPeaks : realPeaks;
      if (activePeaks) {
        // Read actual decoded samples (FFmpeg PCM or WebAudio)
        const sampleIdx = Math.floor(barTime * 10); // 10 samples per sec
        if (sampleIdx >= 0 && sampleIdx < activePeaks.length) {
          peak = activePeaks[sampleIdx];
        }
      } else {
        // Super High-fidelity Procedural noise representing vocal patterns
        // Vocals have periods of speech and silence (based on 0.8Hz-3Hz waves)
        const syllableOsc = Math.sin(barTime * 4) * Math.sin(barTime * 1.5);
        const noiseGen = (Math.sin(barTime * 45) * 0.2 + Math.cos(barTime * 110) * 0.15);
        
        let voiceBurst = 0.02;
        if (syllableOsc > -0.2) {
          // Generate peaks corresponding to vocal chords activity
          voiceBurst = Math.abs(syllableOsc) * (0.3 + Math.abs(noiseGen));
        }

        // Add visual hum / ambient noise
        const hum = Math.abs(Math.sin(barTime * 200)) * 0.02;
        peak = Math.min(1.0, voiceBurst + hum);
      }

      // Apply Aegisub audio vertical gain slider
      const scaledPeak = Math.min(0.95, peak * gain);
      const barHeight = scaledPeak * (h - 25);

      const colorGradient = ctx.createLinearGradient(0, h / 2 - barHeight / 2, 0, h / 2 + barHeight / 2);
      
      if (viewMode === 'wave') {
        // Classic green timeline wave
        colorGradient.addColorStop(0, '#10b981bf');
        colorGradient.addColorStop(0.5, '#34d399');
        colorGradient.addColorStop(1, '#10b981bf');
        ctx.strokeStyle = colorGradient;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(barX, h / 2 - barHeight / 2);
        ctx.lineTo(barX, h / 2 + barHeight / 2);
        ctx.stroke();
      } else {
        // Glowing Neon Spectrogram frequencies
        colorGradient.addColorStop(0, '#c084fc20');
        colorGradient.addColorStop(0.3, '#38bdf8e0');
        colorGradient.addColorStop(0.8, '#ec4899');
        colorGradient.addColorStop(1, '#c084fc20');
        ctx.fillStyle = colorGradient;
        ctx.fillRect(barX, (h - 15) - barHeight, sampleWidth - 0.5, barHeight);
      }
    }

    // DRAW ACTIVE TIMING SUBTITLE TARGET ZONE
    if (activeSubtitle) {
      const zoneStart = getX(activeSubtitle.start);
      const zoneEnd = getX(activeSubtitle.end);

      // Translucent timing box frame
      ctx.fillStyle = '#06b6d418'; // aegisub translucent timing bar
      ctx.fillRect(zoneStart, 0, zoneEnd - zoneStart, h);

      // Left boundary limit line (red/cyan selector)
      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(zoneStart, 0);
      ctx.lineTo(zoneStart, h);
      ctx.stroke();

      // Right boundary limit line
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(zoneEnd, 0);
      ctx.lineTo(zoneEnd, h);
      ctx.stroke();

      // Handle icons inside boundaries
      ctx.fillStyle = '#22d3ee';
      ctx.beginPath();
      ctx.arc(zoneStart, h / 2, 4, 0, 2 * Math.PI);
      ctx.fill();

      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(zoneEnd, h / 2, 4, 0, 2 * Math.PI);
      ctx.fill();

      // Subtitle dialogue text overlay at the top border of timing wave
      const textClip = activeSubtitle.text.replace(/\{.*?\}/g, '');
      ctx.fillStyle = '#ffffff60';
      ctx.font = '10px Inter, system-ui, sans-serif';
      ctx.fillText(textClip.slice(0, 35) + (textClip.length > 35 ? '...' : ''), zoneStart + 5, 16);
    }

    // DRAW SCRUBBING RED PLAYHEAD LINE
    const playheadX = getX(currentTime);
    if (playheadX >= 0 && playheadX <= w) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1;
      ctx.shadowColor = '#00000080';
      ctx.shadowBlur = 4;
      ctx.beginPath();
      ctx.moveTo(playheadX, 0);
      ctx.lineTo(playheadX, h);
      ctx.stroke();
      
      // Clean up shadow state
      ctx.shadowBlur = 0;

      // Small round hook at bottom
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(playheadX, 0, 3.5, 0, 2 * Math.PI);
      ctx.fill();
    }
    
  }, [canvasWidth, viewStartTime, viewEndTime, currentTime, activeSubtitle, zoom, gain, viewMode, realPeaks, externalPeaks, getX, getTime]);

  // Secondary audio playbacks (Saves time timings with micro adjustments)
  const playSelection = () => {
    if (!activeSubtitle) return;
    onSeek(activeSubtitle.start);
    if (!isPlaying) onTogglePlay();
    
    // Auto scheduling stop exactly when timing boundaries hit!
    const timer = setTimeout(() => {
      onTogglePlay();
    }, (activeSubtitle.end - activeSubtitle.start) * 1000);

    return () => clearTimeout(timer);
  };

  const shiftStart = (secs: number) => {
    if (!activeSubtitle) return;
    onUpdateSubtitle({ start: Math.max(0, activeSubtitle.start + secs) });
  };

  const shiftEnd = (secs: number) => {
    if (!activeSubtitle) return;
    onUpdateSubtitle({ end: Math.max(activeSubtitle.start + 0.1, activeSubtitle.end + secs) });
  };

  return (
    <div ref={containerRef} className="w-full afx-studio-panel p-3 sm:p-3.5 flex flex-col gap-2.5">
      
      {/* Waveform Header Panel with Timing Settings */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] pb-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-[#0a202b] border border-cyan-500/25 flex items-center justify-center text-cyan-400 shrink-0">
            <AudioLines className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h4 className="text-xs font-semibold tracking-tight text-white truncate">Timing Waveform</h4>
            <p className="text-[11px] text-slate-400 truncate">
              <span className="hidden sm:inline">Left-click: Start · Right-click: End · </span>
              Drag handles to shift
            </p>
          </div>
        </div>

        {/* Decoder Status & FFmpeg PCM Trigger */}
        <div className="flex items-center gap-1.5 shrink-0">
          {(decodingStatus !== 'idle' || (externalPeaks && externalPeaks.length > 0)) && (
            <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg border border-white/[0.08] bg-[#070a10] text-[10px] font-mono shrink-0">
              <span className={`w-1.5 h-1.5 rounded-full ${
                externalPeaks && externalPeaks.length > 0
                  ? 'bg-emerald-400'
                  : decodingStatus === 'success'
                  ? 'bg-emerald-400'
                  : decodingStatus === 'decoding'
                  ? 'bg-amber-400'
                  : 'bg-rose-400'
              }`} />
              <span className="text-slate-300 font-medium">
                {externalPeaks && externalPeaks.length > 0
                  ? (externalPeaksLabel || 'FFmpeg PCM')
                  : decodingStatus === 'decoding'
                  ? 'Decoding...'
                  : decodingStatus === 'success'
                  ? 'Waveform'
                  : 'Pseudo Signal'}
              </span>
            </div>
          )}
          {onOpenFFmpegStudio && (
            <button
              type="button"
              onClick={onOpenFFmpegStudio}
              className="px-2.5 py-1 rounded-lg border border-emerald-500/30 bg-[#0a221e] hover:bg-emerald-500/20 text-emerald-300 text-[10px] font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
              title="Extract real audio waveform with server FFmpeg (supports MKV, AC3, HEVC)"
            >
              FFmpeg PCM
            </button>
          )}
        </div>
      </div>

      {/* WAVE DRAWING BOARD */}
      <div className="relative border border-white/[0.08] bg-[#070a10] rounded-xl overflow-hidden shadow-inner">
        <canvas 
          ref={canvasRef}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          onDoubleClick={handleDoubleClick}
          onContextMenu={e => e.preventDefault()}
          className="w-full select-none block"
          style={{ height: `${canvasHeight}px` }}
        />
        
        {/* Playhead Time Counter Overlay */}
        <div className="absolute top-2 left-2 px-1.5 py-0.5 rounded bg-black/60 border border-white/5 text-[9px] font-mono text-cyan-400/80 pointer-events-none select-none">
          W-TIME: {formatTimeDisplay(currentTime)}s
        </div>
      </div>

      {/* RETRO TRANSPORT BUTTONS + VOLUME & ZOOM SLIDERS */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-x-2.5">
        <div className="flex flex-wrap items-center gap-1 md:gap-1.5 justify-start">
          {/* Seek Pre-Line */}
          <button 
            onClick={onPrevLine}
            className="h-8 w-8 bg-white/5 hover:bg-white/10 active:scale-95 transition-all text-gray-400 hover:text-white rounded-lg flex items-center justify-center border border-white/5 cursor-pointer"
            title="Symmetrical Previous line"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          {/* Toggle Play / Pause */}
          <button 
            onClick={onTogglePlay}
            className={`h-8 px-2 sm:px-3 rounded-lg flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider transition-all border cursor-pointer ${isPlaying ? 'bg-red-500/10 text-red-400 border-red-500/20' : 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20'}`}
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5 fill-current" />}
            <span className="hidden sm:inline">{isPlaying ? 'PAUSE' : 'PLAY'}</span>
          </button>

          {/* Play timing selection */}
          <button 
            onClick={playSelection}
            disabled={!activeSubtitle}
            className="h-8 px-2 sm:px-3 bg-[#ec4899]/10 hover:bg-[#ec4899]/15 border border-[#ec4899]/20 hover:border-[#ec4899]/40 text-[#ec4899] disabled:opacity-30 rounded-lg flex items-center justify-center gap-1 text-[10px] font-extrabold uppercase tracking-widest active:scale-95 transition-all cursor-pointer"
            title="Play active timed duration block only"
          >
            <Zap className="w-3.5 h-3.5 fill-current" />
            <span className="hidden sm:inline">TIMED</span>
          </button>

          {/* Symmetrical Timing Tweakers */}
          <div className="flex items-center gap-0.5 bg-white/5 p-0.5 rounded-lg border border-white/5">
            <button onClick={() => shiftStart(-0.1)} className="px-1.5 py-1 text-[8.5px] sm:text-[9.5px] font-bold text-gray-400 hover:text-cyan-400 transition-colors uppercase cursor-pointer" title="Shift subtitle start -100ms">S-100</button>
            <button onClick={() => shiftStart(0.1)} className="px-1.5 py-1 text-[8.5px] sm:text-[9.5px] font-bold text-gray-400 hover:text-cyan-400 transition-colors uppercase cursor-pointer" title="Shift subtitle start +100ms">S+100</button>
            <span className="w-px h-3 bg-white/10 mx-0.5 sm:mx-1" />
            <button onClick={() => shiftEnd(-0.1)} className="px-1.5 py-1 text-[8.5px] sm:text-[9.5px] font-bold text-gray-400 hover:text-red-400 transition-colors uppercase cursor-pointer" title="Shift subtitle end -100ms">E-100</button>
            <button onClick={() => shiftEnd(0.1)} className="px-1.5 py-1 text-[8.5px] sm:text-[9.5px] font-bold text-gray-400 hover:text-red-400 transition-colors uppercase cursor-pointer" title="Shift subtitle end +100ms">E+100</button>
          </div>

          {/* Seek Next-Line */}
          <button 
            onClick={onNextLine}
            className="h-8 w-8 bg-white/5 hover:bg-white/10 active:scale-95 transition-all text-gray-400 hover:text-white rounded-lg flex items-center justify-center border border-white/5 cursor-pointer"
            title="Symmetrical Next line"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* CONTROLLER SCALING CONTROLS */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-4 shrink-0">
          {/* Spectrum/Wave Mode Switcher */}
          <div className="flex gap-1.5 bg-white/5 p-0.5 rounded-lg border border-white/5 shrink-0 select-none">
            <button 
              onClick={() => setViewMode('wave')} 
              className={`px-2 py-1 text-[9px] font-extrabold uppercase tracking-wide rounded transition-all cursor-pointer ${viewMode === 'wave' ? 'bg-[#10b981] text-white shadow-sm' : 'text-gray-400 hover:text-white'}`}
            >
              Waves
            </button>
            <button 
              onClick={() => setViewMode('spectrum')} 
              className={`px-2 py-1 text-[9px] font-extrabold uppercase tracking-wide rounded transition-all cursor-pointer ${viewMode === 'spectrum' ? 'bg-[#ec4899] text-white shadow-sm' : 'text-gray-400 hover:text-white'}`}
            >
              Spectrum
            </button>
          </div>

          {/* Sliders Container */}
          <div className="flex items-center gap-3">
            {/* Visual Zoom adjustment slider */}
            <div className="flex items-center gap-1.5 group shrink-0">
              <ZoomIn className="w-3.5 h-3.5 text-zinc-500 group-hover:text-cyan-400 transition-colors" />
              <input 
                type="range"
                min={15}
                max={150}
                value={zoom}
                onChange={e => setZoom(parseInt(e.target.value))}
                className="w-14 sm:w-16 md:w-20 accent-cyan-400 h-1 bg-white/15 rounded cursor-pointer ring-0 outline-none"
                title="Aegisub Waveform Zoom scaling"
              />
              <span className="text-[8.5px] font-mono text-zinc-500 font-bold">{zoom}px</span>
            </div>

            {/* Voice gain / Volume peak booster */}
            <div className="flex items-center gap-1.5 group shrink-0">
              <Volume2 className="w-3.5 h-3.5 text-zinc-500 group-hover:text-emerald-400 transition-colors" />
              <input 
                type="range"
                min={0.5}
                max={4.0}
                step={0.1}
                value={gain}
                onChange={e => setGain(parseFloat(e.target.value))}
                className="w-14 sm:w-16 md:w-20 accent-emerald-400 h-1 bg-white/15 rounded cursor-pointer ring-0 outline-none"
                title="Aegisub waves amplitude multiplier"
              />
              <span className="text-[8.5px] font-mono text-zinc-500 font-bold">{gain.toFixed(1)}x</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// Format seconds into short visual decimal duration values
function formatTimeDisplay(secs: number): string {
  if (isNaN(secs)) return "0.00";
  return secs.toFixed(2);
}
