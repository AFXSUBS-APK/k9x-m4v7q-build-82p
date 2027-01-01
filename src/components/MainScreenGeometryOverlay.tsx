import React, { useRef, useState } from 'react';
import { Check, Crosshair, MoveRight, Crop, RotateCw, PenTool, Grid, Undo2, Trash2, X } from 'lucide-react';
import { cn } from '../lib/utils';

export type DirectGeometryTool = 'pos' | 'move' | 'clip' | 'vector_clip' | 'org' | 'rotatexy' | 'scale' | 'vector';

export interface GeoPoint {
  x: number;
  y: number;
}

export interface DirectGeometryState {
  tool: DirectGeometryTool;
  pos: GeoPoint;
  moveStart: GeoPoint;
  moveEnd: GeoPoint;
  clipA: GeoPoint;
  clipB: GeoPoint;
  inverseClip: boolean;
  org: GeoPoint;
  rotZ: number;
  rotX: number;
  rotY: number;
  scaleX: number;
  scaleY: number;
  vectorPoints: GeoPoint[];
  vectorClosed: boolean;
  vectorBezier: boolean;
}

export function buildDirectAssPath(pts: GeoPoint[], closed: boolean, bezier: boolean): string {
  if (pts.length === 0) return '';
  if (!bezier || pts.length < 3) {
    const cmds = pts.map((pt, i) => `${i === 0 ? 'm' : 'l'} ${pt.x} ${pt.y}`).join(' ');
    const closing = closed && pts.length > 2 ? ` l ${pts[0].x} ${pts[0].y}` : '';
    return `${cmds}${closing}`;
  }
  const list = closed ? [...pts, pts[0]] : pts;
  let out = `m ${list[0].x} ${list[0].y}`;
  for (let i = 0; i < list.length - 1; i++) {
    const p0 = list[Math.max(0, i - 1)];
    const p1 = list[i];
    const p2 = list[i + 1];
    const p3 = list[Math.min(list.length - 1, i + 2)];
    const c1x = Math.round(p1.x + (p2.x - p0.x) / 6);
    const c1y = Math.round(p1.y + (p2.y - p0.y) / 6);
    const c2x = Math.round(p2.x - (p3.x - p1.x) / 6);
    const c2y = Math.round(p2.y - (p3.y - p1.y) / 6);
    out += ` b ${c1x} ${c1y} ${c2x} ${c2y} ${p2.x} ${p2.y}`;
  }
  return out;
}

export function buildDirectGeometryTag(state: DirectGeometryState, resX: number, resY: number): string {
  const { tool, pos, moveStart, moveEnd, clipA, clipB, inverseClip, org, rotZ, rotX, rotY, scaleX, scaleY, vectorPoints, vectorClosed, vectorBezier } = state;
  if (tool === 'pos') {
    const rotPart = rotZ !== 0 ? `\\frz${rotZ}` : '';
    const scalePart = scaleX !== 100 || scaleY !== 100 ? `\\fscx${scaleX}\\fscy${scaleY}` : '';
    return `{\\pos(${pos.x},${pos.y})${rotPart}${scalePart}}`;
  }
  if (tool === 'move') return `{\\move(${moveStart.x},${moveStart.y},${moveEnd.x},${moveEnd.y})}`;
  if (tool === 'clip') {
    const x1 = Math.min(clipA.x, clipB.x);
    const y1 = Math.min(clipA.y, clipB.y);
    const x2 = Math.max(clipA.x, clipB.x);
    const y2 = Math.max(clipA.y, clipB.y);
    return `{\\${inverseClip ? 'iclip' : 'clip'}(${x1},${y1},${x2},${y2})}`;
  }
  if (tool === 'vector_clip') {
    const path = buildDirectAssPath(
      vectorPoints.length >= 2
        ? vectorPoints
        : [
            { x: Math.round(resX * 0.25), y: Math.round(resY * 0.25) },
            { x: Math.round(resX * 0.75), y: Math.round(resY * 0.25) },
            { x: Math.round(resX * 0.65), y: Math.round(resY * 0.75) },
            { x: Math.round(resX * 0.35), y: Math.round(resY * 0.75) },
          ],
      vectorClosed,
      vectorBezier
    );
    return `{\\${inverseClip ? 'iclip' : 'clip'}(${path})}`;
  }
  if (tool === 'org') return `{\\org(${org.x},${org.y})\\frz${rotZ}}`;
  if (tool === 'rotatexy') return `{\\frx${rotX}\\fry${rotY}}`;
  if (tool === 'scale') return `{\\fscx${scaleX}\\fscy${scaleY}}`;
  if (vectorPoints.length < 2) return `{\\p1}m 0 0 l 120 0 l 120 60 l 0 60{\\p0}`;
  return `{\\an7\\pos(0,0)\\p1}${buildDirectAssPath(vectorPoints, vectorClosed, vectorBezier)}{\\p0}`;
}

interface StageProps {
  state: DirectGeometryState;
  previewText?: string;
  resX: number;
  resY: number;
  onChange: (next: DirectGeometryState) => void;
  onCommit?: (next: DirectGeometryState) => void;
}

export const MainScreenGeometryStage: React.FC<StageProps> = ({ state, previewText, resX, resY, onChange, onCommit }) => {
  const stageRef = useRef<HTMLDivElement>(null);
  const dragHandleRef = useRef<string | null>(null);
  const latestStateRef = useRef<DirectGeometryState>(state);
  latestStateRef.current = state;

  const toResPoint = (clientX: number, clientY: number): GeoPoint => {
    const el = stageRef.current;
    if (!el) return { x: Math.round(resX / 2), y: Math.round(resY / 2) };
    const rect = el.getBoundingClientRect();
    const nx = Math.max(0, Math.min(resX, Math.round(((clientX - rect.left) / Math.max(1, rect.width)) * resX)));
    const ny = Math.max(0, Math.min(resY, Math.round(((clientY - rect.top) / Math.max(1, rect.height)) * resY)));
    return { x: nx, y: ny };
  };

  const dist = (a: GeoPoint, b: GeoPoint) => Math.hypot(a.x - b.x, a.y - b.y);

  const buildNextState = (handle: string, pt: GeoPoint): DirectGeometryState => {
    const cur = latestStateRef.current;
    if (handle === 'pos') return { ...cur, pos: pt };
    if (handle === 'posRotate') {
      const dx = pt.x - cur.pos.x;
      const dy = cur.pos.y - pt.y;
      // Angle from top (up = 0 deg, counter-clockwise positive for ASS \frz)
      const deg = Math.round((Math.atan2(-dx, dy) * 180) / Math.PI);
      return { ...cur, rotZ: Math.max(-180, Math.min(180, deg)) };
    }
    if (handle === 'moveStart') return { ...cur, moveStart: pt };
    if (handle === 'moveEnd') return { ...cur, moveEnd: pt };
    if (handle === 'clipA') return { ...cur, clipA: pt };
    if (handle === 'clipB') return { ...cur, clipB: pt };
    if (handle === 'org') return { ...cur, org: pt };
    if (handle === 'rotatexy') {
      return {
        ...cur,
        rotY: Math.round(((pt.x - resX / 2) / (resX / 2)) * 65),
        rotX: Math.round(((resY / 2 - pt.y) / (resY / 2)) * 65),
      };
    }
    if (handle === 'scale') {
      const nx = Math.max(20, Math.min(300, Math.round((pt.x / (resX / 2)) * 100)));
      const ny = Math.max(20, Math.min(300, Math.round((pt.y / (resY / 2)) * 100)));
      return { ...cur, scaleX: nx, scaleY: ny };
    }
    return cur;
  };

  const pctX = (x: number) => `${(x / resX) * 100}%`;
  const pctY = (y: number) => `${(y / resY) * 100}%`;

  const clipX1 = Math.min(state.clipA.x, state.clipB.x);
  const clipY1 = Math.min(state.clipA.y, state.clipB.y);
  const clipX2 = Math.max(state.clipA.x, state.clipB.x);
  const clipY2 = Math.max(state.clipA.y, state.clipB.y);

  return (
    <div
      ref={stageRef}
      onPointerDown={(e) => {
        e.stopPropagation();
        const pt = toResPoint(e.clientX, e.clientY);
        if (state.tool === 'vector' || state.tool === 'vector_clip') {
          const next = { ...state, vectorPoints: [...state.vectorPoints, pt] };
          onChange(next);
          if (onCommit) onCommit(next);
          return;
        }
        try { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); } catch {}
        let handle: string = state.tool;
        if (state.tool === 'pos') {
          const rad = (-state.rotZ * Math.PI) / 180;
          const knobDist = Math.round(resY * 0.085);
          const knobPt = {
            x: state.pos.x + Math.sin(rad) * knobDist,
            y: state.pos.y - Math.cos(rad) * knobDist,
          };
          if (dist(pt, knobPt) < Math.max(36, resX * 0.045)) {
            handle = 'posRotate';
          }
        } else if (state.tool === 'move') {
          handle = dist(pt, state.moveStart) < dist(pt, state.moveEnd) ? 'moveStart' : 'moveEnd';
        } else if (state.tool === 'clip') {
          handle = dist(pt, state.clipA) < dist(pt, state.clipB) ? 'clipA' : 'clipB';
        }
        dragHandleRef.current = handle;
        const next = buildNextState(handle, pt);
        latestStateRef.current = next;
        onChange(next);
      }}
      onPointerMove={(e) => {
        if (!dragHandleRef.current) return;
        e.stopPropagation();
        const next = buildNextState(dragHandleRef.current, toResPoint(e.clientX, e.clientY));
        latestStateRef.current = next;
        onChange(next);
      }}
      onPointerUp={(e) => {
        e.stopPropagation();
        if (dragHandleRef.current && onCommit) {
          onCommit(latestStateRef.current);
        }
        dragHandleRef.current = null;
        try { (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId); } catch {}
      }}
      onPointerCancel={() => {
        if (dragHandleRef.current && onCommit) {
          onCommit(latestStateRef.current);
        }
        dragHandleRef.current = null;
      }}
      onClick={(e) => e.stopPropagation()}
      className="absolute inset-0 z-[35] touch-none select-none cursor-crosshair"
    >
      {/* Subtle alignment grid */}
      <div className="absolute inset-0 grid grid-cols-4 grid-rows-4 pointer-events-none opacity-20">
        {Array.from({ length: 16 }).map((_, i) => (
          <div key={i} className="border-r border-b border-cyan-300/30" />
        ))}
      </div>

      {/* SVG Guides */}
      <svg viewBox={`0 0 ${resX} ${resY}`} className="absolute inset-0 w-full h-full pointer-events-none">
        {state.tool === 'move' && (
          <line
            x1={state.moveStart.x}
            y1={state.moveStart.y}
            x2={state.moveEnd.x}
            y2={state.moveEnd.y}
            stroke="#22d3ee"
            strokeWidth="3"
            strokeDasharray="8 6"
          />
        )}
        {state.tool === 'clip' && (
          <rect
            x={clipX1}
            y={clipY1}
            width={Math.max(4, clipX2 - clipX1)}
            height={Math.max(4, clipY2 - clipY1)}
            fill="rgba(245, 158, 11, 0.14)"
            stroke="#f59e0b"
            strokeWidth="3"
            strokeDasharray="8 4"
          />
        )}
        {(state.tool === 'vector' || state.tool === 'vector_clip') && state.vectorPoints.length >= 2 && (
          <polygon
            points={state.vectorPoints.map((p) => `${p.x},${p.y}`).join(' ')}
            fill="rgba(34, 211, 238, 0.18)"
            stroke="#22d3ee"
            strokeWidth="3"
          />
        )}
      </svg>

      {/* Interactive Handles */}
      {state.tool === 'pos' && (
        <div
          style={{
            left: pctX(state.pos.x),
            top: pctY(state.pos.y),
            transform: `translate(-50%, -50%) rotate(${-state.rotZ}deg) scale(${state.scaleX / 100}, ${state.scaleY / 100})`,
          }}
          className="absolute pointer-events-none flex flex-col items-center"
        >
          {/* Direct Rotation Knob */}
          <div className="w-5 h-5 rounded-full bg-amber-400 border-2 border-zinc-950 shadow-[0_0_10px_rgba(251,191,36,0.9)] flex items-center justify-center mb-0.5">
            <RotateCw className="w-2.5 h-2.5 text-zinc-950" />
          </div>
          <div className="w-0.5 h-3 bg-amber-400/80" />
          {/* Bounding Box */}
          <div className="relative px-3 py-1 rounded-lg border-2 border-cyan-400 bg-cyan-950/25 shadow-[0_0_20px_rgba(34,211,238,0.45)] backdrop-blur-[1px]">
            <div className="text-xs sm:text-sm font-bold text-white/90 whitespace-nowrap max-w-[220px] truncate drop-shadow">
              {previewText || 'Subtitle'}
            </div>
            {/* Center Anchor Dot */}
            <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-cyan-300 border border-zinc-950" />
          </div>
        </div>
      )}

      {state.tool === 'move' && (
        <>
          <div
            style={{ left: pctX(state.moveStart.x), top: pctY(state.moveStart.y) }}
            className="absolute -translate-x-1/2 -translate-y-1/2 w-5 h-5 rounded-full border-2 border-white bg-emerald-400 shadow-lg pointer-events-none"
          />
          <div
            style={{ left: pctX(state.moveEnd.x), top: pctY(state.moveEnd.y) }}
            className="absolute -translate-x-1/2 -translate-y-1/2 w-5 h-5 rounded-full border-2 border-white bg-cyan-400 shadow-lg pointer-events-none"
          />
        </>
      )}

      {state.tool === 'clip' && (
        <>
          <div
            style={{ left: pctX(state.clipA.x), top: pctY(state.clipA.y) }}
            className="absolute -translate-x-1/2 -translate-y-1/2 w-5 h-5 rounded-full border-2 border-white bg-amber-400 shadow-lg pointer-events-none"
          />
          <div
            style={{ left: pctX(state.clipB.x), top: pctY(state.clipB.y) }}
            className="absolute -translate-x-1/2 -translate-y-1/2 w-5 h-5 rounded-full border-2 border-white bg-amber-400 shadow-lg pointer-events-none"
          />
        </>
      )}

      {state.tool === 'org' && (
        <div
          style={{ left: pctX(state.org.x), top: pctY(state.org.y) }}
          className="absolute -translate-x-1/2 -translate-y-1/2 w-6 h-6 rounded-full border-2 border-white bg-purple-400 shadow-lg pointer-events-none"
        />
      )}

      {(state.tool === 'vector' || state.tool === 'vector_clip') &&
        state.vectorPoints.map((pt, i) => (
          <div
            key={i}
            style={{ left: pctX(pt.x), top: pctY(pt.y) }}
            className="absolute -translate-x-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full border border-white bg-cyan-400 pointer-events-none"
          />
        ))}
    </div>
  );
};

interface BarProps {
  state: DirectGeometryState;
  lineNumber: number | null;
  onChange: (next: DirectGeometryState) => void;
  onClose: () => void;
}

export const MainScreenGeometryBar: React.FC<BarProps> = ({ state, lineNumber, onChange, onClose }) => {
  const tools: Array<{ id: DirectGeometryTool; label: string; icon: React.ReactNode }> = [
    { id: 'pos', label: 'Pos', icon: <Crosshair className="w-3.5 h-3.5" /> },
    { id: 'move', label: 'Move', icon: <MoveRight className="w-3.5 h-3.5" /> },
    { id: 'clip', label: 'Clip', icon: <Crop className="w-3.5 h-3.5" /> },
    { id: 'vector_clip', label: 'Vec Clip', icon: <PenTool className="w-3.5 h-3.5" /> },
    { id: 'org', label: 'Rot Z', icon: <RotateCw className="w-3.5 h-3.5" /> },
    { id: 'rotatexy', label: 'Rot XY', icon: <RotateCw className="w-3.5 h-3.5" /> },
    { id: 'scale', label: 'Scale', icon: <Grid className="w-3.5 h-3.5" /> },
    { id: 'vector', label: 'Draw', icon: <PenTool className="w-3.5 h-3.5" /> },
  ];

  return (
    <div className="w-full bg-[#090d16] border-b border-white/[0.09] px-2.5 py-2 flex flex-col gap-2">
      {/* Header Row */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-xs font-bold text-amber-300">Geometry On Video</span>
          {lineNumber !== null && (
            <span className="text-[10px] font-mono text-cyan-300 bg-cyan-500/15 px-1.5 py-0.5 rounded">
              Line #{lineNumber}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          className="h-7 px-3 rounded-full bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold text-xs flex items-center gap-1 cursor-pointer"
        >
          <Check className="w-3.5 h-3.5 stroke-[2.5]" />
          <span>Done</span>
        </button>
      </div>

      {/* Horizontal Tool Pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto touch-pan-x scrollbar-none">
        {tools.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => onChange({ ...state, tool: t.id })}
            className={cn(
              "h-8 px-2.5 rounded-lg border text-[11px] font-semibold flex items-center gap-1.5 shrink-0 cursor-pointer transition-colors",
              state.tool === t.id
                ? "bg-amber-500/20 border-amber-400/55 text-amber-200"
                : "bg-white/[0.04] border-white/[0.08] text-zinc-300 hover:text-white"
            )}
          >
            {t.icon}
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      {/* Compact Tool Controls */}
      <div className="flex items-center justify-between gap-2 flex-wrap text-[11px]">
        {state.tool === 'pos' && (
          <div className="flex flex-col gap-1.5 w-full">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-zinc-400">
                Drag box · X: <span className="text-cyan-300">{state.pos.x}</span> Y: <span className="text-cyan-300">{state.pos.y}</span>
              </span>
              {(state.rotZ !== 0 || state.scaleX !== 100 || state.scaleY !== 100) && (
                <button
                  type="button"
                  onClick={() => onChange({ ...state, rotZ: 0, scaleX: 100, scaleY: 100 })}
                  className="px-2 py-0.5 rounded bg-white/[0.08] text-zinc-300 text-[10px] font-semibold cursor-pointer"
                >
                  Reset
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 w-full">
              <div className="flex items-center gap-2">
                <span className="text-[10.5px] font-mono text-amber-300 shrink-0 w-20">Rot: {state.rotZ}°</span>
                <input
                  type="range"
                  min={-180}
                  max={180}
                  value={state.rotZ}
                  onChange={(e) => onChange({ ...state, rotZ: Number(e.target.value) })}
                  className="flex-1 h-1.5 accent-amber-400 cursor-pointer"
                />
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[10.5px] font-mono text-cyan-300 shrink-0 w-20">Size: {state.scaleX}%</span>
                <input
                  type="range"
                  min={50}
                  max={200}
                  value={state.scaleX}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    onChange({ ...state, scaleX: v, scaleY: v });
                  }}
                  className="flex-1 h-1.5 accent-cyan-400 cursor-pointer"
                />
              </div>
            </div>
          </div>
        )}
        {state.tool === 'org' && (
          <div className="flex items-center gap-2 w-full">
            <span className="text-zinc-400 shrink-0">Rotate Z: {state.rotZ}°</span>
            <input
              type="range"
              min={-180}
              max={180}
              value={state.rotZ}
              onChange={(e) => onChange({ ...state, rotZ: Number(e.target.value) })}
              className="flex-1 h-1.5 accent-amber-400 cursor-pointer"
            />
          </div>
        )}
        {state.tool === 'scale' && (
          <div className="flex items-center gap-3 w-full">
            <span className="text-zinc-400 shrink-0">Scale X: {state.scaleX}%</span>
            <input
              type="range"
              min={20}
              max={250}
              value={state.scaleX}
              onChange={(e) => onChange({ ...state, scaleX: Number(e.target.value) })}
              className="flex-1 h-1.5 accent-cyan-400 cursor-pointer"
            />
            <span className="text-zinc-400 shrink-0">Y: {state.scaleY}%</span>
            <input
              type="range"
              min={20}
              max={250}
              value={state.scaleY}
              onChange={(e) => onChange({ ...state, scaleY: Number(e.target.value) })}
              className="flex-1 h-1.5 accent-cyan-400 cursor-pointer"
            />
          </div>
        )}
        {(state.tool === 'clip' || state.tool === 'vector_clip') && (
          <button
            type="button"
            onClick={() => onChange({ ...state, inverseClip: !state.inverseClip })}
            className={cn(
              "px-2.5 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer",
              state.inverseClip ? "bg-rose-500/20 border-rose-400/50 text-rose-200" : "bg-white/[0.05] border-white/10 text-zinc-300"
            )}
          >
            {state.inverseClip ? 'Inverse (\\iclip)' : 'Normal (\\clip)'}
          </button>
        )}
        {(state.tool === 'vector' || state.tool === 'vector_clip') && (
          <div className="flex items-center gap-1.5 ml-auto">
            <button
              type="button"
              onClick={() => onChange({ ...state, vectorPoints: state.vectorPoints.slice(0, -1) })}
              disabled={state.vectorPoints.length === 0}
              className="px-2 py-1 rounded-lg bg-white/[0.06] text-zinc-200 flex items-center gap-1 cursor-pointer disabled:opacity-40"
            >
              <Undo2 className="w-3 h-3" /> Undo Pt
            </button>
            <button
              type="button"
              onClick={() => onChange({ ...state, vectorPoints: [] })}
              disabled={state.vectorPoints.length === 0}
              className="px-2 py-1 rounded-lg bg-rose-500/15 text-rose-200 flex items-center gap-1 cursor-pointer disabled:opacity-40"
            >
              <Trash2 className="w-3 h-3" /> Clear
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

