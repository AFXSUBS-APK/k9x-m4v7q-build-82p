import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  X,
  Crosshair,
  MoveRight,
  Crop,
  RotateCw,
  PenTool,
  Copy,
  Check,
  Download,
  Undo2,
  Trash2,
  Grid,
  Sparkles
} from 'lucide-react';
import { Subtitle, stripASSTags } from '../lib/subtitleUtils';
import { getAegisubIcon } from '../lib/aegisubIcons';

type GeometryTool = 'pos' | 'move' | 'clip' | 'vector_clip' | 'org' | 'rotatexy' | 'scale' | 'vector';

interface Point {
  x: number;
  y: number;
}

interface VisualGeometryModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeSubtitle: Subtitle | null;
  playResX: number;
  playResY: number;
  videoElement?: HTMLVideoElement | null;
  onApplyTag: (tag: string, mode: 'prepend' | 'replace_vector') => void;
}

export function VisualGeometryModal({
  isOpen,
  onClose,
  activeSubtitle,
  playResX,
  playResY,
  videoElement,
  onApplyTag,
}: VisualGeometryModalProps) {
  const resX = playResX > 0 ? playResX : 1280;
  const resY = playResY > 0 ? playResY : 720;

  const [tool, setTool] = useState<GeometryTool>('pos');
  const [showGrid, setShowGrid] = useState(true);
  const [useVideoFrame, setUseVideoFrame] = useState(true);
  const [copied, setCopied] = useState(false);

  // Geometry states in ASS PlayRes coordinates
  const [pos, setPos] = useState<Point>({ x: Math.round(resX / 2), y: Math.round(resY * 0.85) });
  const [moveStart, setMoveStart] = useState<Point>({ x: Math.round(resX * 0.25), y: Math.round(resY * 0.78) });
  const [moveEnd, setMoveEnd] = useState<Point>({ x: Math.round(resX * 0.75), y: Math.round(resY * 0.78) });
  const [moveT1, setMoveT1] = useState('');
  const [moveT2, setMoveT2] = useState('');

  const [clipA, setClipA] = useState<Point>({ x: Math.round(resX * 0.2), y: Math.round(resY * 0.2) });
  const [clipB, setClipB] = useState<Point>({ x: Math.round(resX * 0.8), y: Math.round(resY * 0.8) });
  const [inverseClip, setInverseClip] = useState(false);

  const [org, setOrg] = useState<Point>({ x: Math.round(resX / 2), y: Math.round(resY / 2) });
  const [rotZ, setRotZ] = useState(0);

  // Rotate XY (\frx / \fry) — visual_tool_rotatexy.cpp
  const [rotX, setRotX] = useState(0);
  const [rotY, setRotY] = useState(0);

  // Scale (\fscx / \fscy) — visual_tool_scale.cpp
  const [scaleX, setScaleX] = useState(100);
  const [scaleY, setScaleY] = useState(100);
  const [lockAspect, setLockAspect] = useState(false);

  // Vector drawing & Vector clip (straight lines or quadratic/cubic Bézier)
  const [vectorPoints, setVectorPoints] = useState<Point[]>([]);
  const [vectorScale, setVectorScale] = useState(1);
  const [vectorClosed, setVectorClosed] = useState(true);
  const [vectorBezier, setVectorBezier] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const dragHandleRef = useRef<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const txt = activeSubtitle?.text || '';

    const posMatch = txt.match(/\\pos\(\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*\)/);
    setPos(
      posMatch
        ? { x: Math.round(Number(posMatch[1])), y: Math.round(Number(posMatch[2])) }
        : { x: Math.round(resX / 2), y: Math.round(resY * 0.85) }
    );

    const moveMatch = txt.match(/\\move\(\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)(?:\s*,\s*(-?\d+)\s*,\s*(-?\d+))?\s*\)/);
    if (moveMatch) {
      setMoveStart({ x: Math.round(Number(moveMatch[1])), y: Math.round(Number(moveMatch[2])) });
      setMoveEnd({ x: Math.round(Number(moveMatch[3])), y: Math.round(Number(moveMatch[4])) });
      setMoveT1(moveMatch[5] ?? '');
      setMoveT2(moveMatch[6] ?? '');
    } else {
      setMoveStart({ x: Math.round(resX * 0.25), y: Math.round(resY * 0.78) });
      setMoveEnd({ x: Math.round(resX * 0.75), y: Math.round(resY * 0.78) });
      setMoveT1('');
      setMoveT2('');
    }

    const clipMatch = txt.match(/\\(i?clip)\(\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*\)/);
    if (clipMatch) {
      setInverseClip(clipMatch[1] === 'iclip');
      setClipA({ x: Math.round(Number(clipMatch[2])), y: Math.round(Number(clipMatch[3])) });
      setClipB({ x: Math.round(Number(clipMatch[4])), y: Math.round(Number(clipMatch[5])) });
    } else {
      setClipA({ x: Math.round(resX * 0.2), y: Math.round(resY * 0.2) });
      setClipB({ x: Math.round(resX * 0.8), y: Math.round(resY * 0.8) });
    }

    const orgMatch = txt.match(/\\org\(\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*\)/);
    setOrg(
      orgMatch
        ? { x: Math.round(Number(orgMatch[1])), y: Math.round(Number(orgMatch[2])) }
        : { x: Math.round(resX / 2), y: Math.round(resY / 2) }
    );

    const frzMatch = txt.match(/\\frz?(-?\d+(?:\.\d+)?)/);
    setRotZ(frzMatch ? Math.round(Number(frzMatch[1])) : 0);

    const frxMatch = txt.match(/\\frx(-?\d+(?:\.\d+)?)/);
    const fryMatch = txt.match(/\\fry(-?\d+(?:\.\d+)?)/);
    setRotX(frxMatch ? Math.round(Number(frxMatch[1])) : 0);
    setRotY(fryMatch ? Math.round(Number(fryMatch[1])) : 0);

    const fscxMatch = txt.match(/\\fscx(\d+(?:\.\d+)?)/);
    const fscyMatch = txt.match(/\\fscy(\d+(?:\.\d+)?)/);
    setScaleX(fscxMatch ? Math.round(Number(fscxMatch[1])) : 100);
    setScaleY(fscyMatch ? Math.round(Number(fscyMatch[1])) : 100);
  }, [isOpen, activeSubtitle, resX, resY]);

  const buildAssPath = (pts: Point[], closed: boolean, bezier: boolean): string => {
    if (pts.length === 0) return '';
    if (!bezier || pts.length < 3) {
      const cmds = pts.map((pt, i) => `${i === 0 ? 'm' : 'l'} ${pt.x} ${pt.y}`).join(' ');
      const closing = closed && pts.length > 2 ? ` l ${pts[0].x} ${pts[0].y}` : '';
      return `${cmds}${closing}`;
    }
    // Smooth Catmull-Rom -> cubic Bézier (b) ASS commands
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
  };

  const generatedTag = useMemo(() => {
    if (tool === 'pos') {
      return `{\\an5\\pos(${pos.x},${pos.y})}`;
    }
    if (tool === 'move') {
      const t1 = moveT1.trim();
      const t2 = moveT2.trim();
      if (t1 !== '' && t2 !== '') {
        return `{\\an5\\move(${moveStart.x},${moveStart.y},${moveEnd.x},${moveEnd.y},${Math.round(Number(t1) || 0)},${Math.round(Number(t2) || 0)})}`;
      }
      return `{\\an5\\move(${moveStart.x},${moveStart.y},${moveEnd.x},${moveEnd.y})}`;
    }
    if (tool === 'clip') {
      const x1 = Math.min(clipA.x, clipB.x);
      const y1 = Math.min(clipA.y, clipB.y);
      const x2 = Math.max(clipA.x, clipB.x);
      const y2 = Math.max(clipA.y, clipB.y);
      return `{\\${inverseClip ? 'iclip' : 'clip'}(${x1},${y1},${x2},${y2})}`;
    }
    if (tool === 'vector_clip') {
      const path = buildAssPath(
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
      const prefix = vectorScale > 1 ? `${vectorScale},` : '';
      return `{\\${inverseClip ? 'iclip' : 'clip'}(${prefix}${path})}`;
    }
    if (tool === 'org') {
      return `{\\org(${org.x},${org.y})\\frz${rotZ}}`;
    }
    if (tool === 'rotatexy') {
      return `{\\frx${rotX}\\fry${rotY}}`;
    }
    if (tool === 'scale') {
      return `{\\fscx${scaleX}\\fscy${scaleY}}`;
    }
    // Vector \p1 drawing
    if (vectorPoints.length < 2) {
      return `{\\p${vectorScale}}m 0 0 l 120 0 l 120 60 l 0 60{\\p0}`;
    }
    const path = buildAssPath(vectorPoints, vectorClosed, vectorBezier);
    return `{\\an7\\pos(0,0)\\p${vectorScale}}${path}{\\p0}`;
  }, [
    tool,
    pos,
    moveStart,
    moveEnd,
    moveT1,
    moveT2,
    clipA,
    clipB,
    inverseClip,
    org,
    rotZ,
    rotX,
    rotY,
    scaleX,
    scaleY,
    vectorPoints,
    vectorScale,
    vectorClosed,
    vectorBezier,
    resX,
    resY,
  ]);

  // Draw interactive geometry stage
  useEffect(() => {
    if (!isOpen) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = resX;
    canvas.height = resY;
    ctx.clearRect(0, 0, resX, resY);

    // Background checkerboard or current video frame
    const hasVideoFrame = useVideoFrame && videoElement && videoElement.readyState >= 2;
    if (hasVideoFrame && videoElement) {
      try {
        ctx.drawImage(videoElement, 0, 0, resX, resY);
        ctx.fillStyle = 'rgba(0,0,0,0.28)';
        ctx.fillRect(0, 0, resX, resY);
      } catch {
        ctx.fillStyle = '#090c14';
        ctx.fillRect(0, 0, resX, resY);
      }
    } else {
      ctx.fillStyle = '#0b0f18';
      ctx.fillRect(0, 0, resX, resY);
      const cell = Math.max(24, Math.round(resX / 32));
      ctx.fillStyle = '#141b2a';
      for (let y = 0; y < resY; y += cell) {
        for (let x = 0; x < resX; x += cell) {
          if (((x / cell) + (y / cell)) % 2 === 0) {
            ctx.fillRect(x, y, cell, cell);
          }
        }
      }
    }

    // Safe title & Rule-of-thirds grid
    if (showGrid) {
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.lineWidth = Math.max(1, resX / 1000);
      for (let i = 1; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo((resX / 3) * i, 0);
        ctx.lineTo((resX / 3) * i, resY);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(0, (resY / 3) * i);
        ctx.lineTo(resX, (resY / 3) * i);
        ctx.stroke();
      }
      ctx.setLineDash([8, 6]);
      ctx.strokeStyle = 'rgba(34,211,238,0.25)';
      ctx.strokeRect(resX * 0.05, resY * 0.05, resX * 0.9, resY * 0.9);
      ctx.setLineDash([]);
    }

    const previewText = activeSubtitle
      ? stripASSTags(activeSubtitle.text).replace(/\\[Nn]/g, ' ').slice(0, 48) || 'Sample Text'
      : 'SEROXSUB Preview';
    const fontSize = Math.max(28, Math.round(resY * 0.055));

    const drawHandle = (p: Point, color: string, label: string) => {
      const r = Math.max(9, Math.round(resX / 110));
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.fillStyle = '#000000bb';
      ctx.fillRect(p.x + r + 4, p.y - 14, 128, 22);
      ctx.fillStyle = color;
      ctx.font = `bold ${Math.max(13, Math.round(resX / 80))}px ui-monospace, monospace`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${label} (${p.x},${p.y})`, p.x + r + 8, p.y - 3);
    };

    if (tool === 'pos') {
      // Crosshair
      ctx.strokeStyle = 'rgba(34,211,238,0.55)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(pos.x, 0);
      ctx.lineTo(pos.x, resY);
      ctx.moveTo(0, pos.y);
      ctx.lineTo(resX, pos.y);
      ctx.stroke();

      ctx.font = `700 ${fontSize}px Inter, system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 6;
      ctx.strokeText(previewText, pos.x, pos.y);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(previewText, pos.x, pos.y);
      drawHandle(pos, '#22d3ee', 'POS');
    } else if (tool === 'move') {
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 3.5;
      ctx.setLineDash([10, 6]);
      ctx.beginPath();
      ctx.moveTo(moveStart.x, moveStart.y);
      ctx.lineTo(moveEnd.x, moveEnd.y);
      ctx.stroke();
      ctx.setLineDash([]);

      // Arrowhead
      const angle = Math.atan2(moveEnd.y - moveStart.y, moveEnd.x - moveStart.x);
      const head = 22;
      ctx.fillStyle = '#34d399';
      ctx.beginPath();
      ctx.moveTo(moveEnd.x, moveEnd.y);
      ctx.lineTo(moveEnd.x - head * Math.cos(angle - Math.PI / 6), moveEnd.y - head * Math.sin(angle - Math.PI / 6));
      ctx.lineTo(moveEnd.x - head * Math.cos(angle + Math.PI / 6), moveEnd.y - head * Math.sin(angle + Math.PI / 6));
      ctx.closePath();
      ctx.fill();

      drawHandle(moveStart, '#22d3ee', 'START');
      drawHandle(moveEnd, '#f43f5e', 'END');
    } else if (tool === 'clip') {
      const x1 = Math.min(clipA.x, clipB.x);
      const y1 = Math.min(clipA.y, clipB.y);
      const w = Math.abs(clipB.x - clipA.x);
      const h = Math.abs(clipB.y - clipA.y);

      ctx.fillStyle = inverseClip ? 'rgba(244,63,94,0.22)' : 'rgba(56,189,248,0.18)';
      ctx.fillRect(x1, y1, w, h);
      ctx.strokeStyle = inverseClip ? '#fb7185' : '#38bdf8';
      ctx.lineWidth = 3;
      ctx.strokeRect(x1, y1, w, h);

      drawHandle(clipA, '#38bdf8', 'P1');
      drawHandle(clipB, '#fbbf24', 'P2');
    } else if (tool === 'org') {
      ctx.save();
      ctx.translate(org.x, org.y);
      ctx.rotate((-rotZ * Math.PI) / 180);
      ctx.font = `700 ${fontSize}px Inter, system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 6;
      ctx.strokeText(previewText, 0, 0);
      ctx.fillStyle = '#c4b5fd';
      ctx.fillText(previewText, 0, 0);
      ctx.restore();

      drawHandle(org, '#a78bfa', 'ORG');
    } else if (tool === 'rotatexy') {
      // Pseudo-3D tilt preview matching \frx / \fry
      const radX = (rotX * Math.PI) / 180;
      const radY = (rotY * Math.PI) / 180;
      const sx = Math.max(0.15, Math.cos(radY));
      const sy = Math.max(0.15, Math.cos(radX));
      const skewY = Math.sin(radY) * 0.25;
      const skewX = Math.sin(radX) * 0.25;
      ctx.save();
      ctx.translate(resX / 2, resY / 2);
      ctx.transform(sx, skewY, skewX, sy, 0, 0);
      ctx.strokeStyle = 'rgba(34,211,238,0.45)';
      ctx.lineWidth = 2;
      ctx.strokeRect(-resX * 0.28, -resY * 0.14, resX * 0.56, resY * 0.28);
      ctx.font = `700 ${fontSize}px Inter, system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 6;
      ctx.strokeText(previewText, 0, 0);
      ctx.fillStyle = '#67e8f9';
      ctx.fillText(previewText, 0, 0);
      ctx.restore();
    } else if (tool === 'scale') {
      ctx.save();
      ctx.translate(resX / 2, resY / 2);
      ctx.scale(scaleX / 100, scaleY / 100);
      ctx.strokeStyle = 'rgba(52,211,153,0.45)';
      ctx.lineWidth = 2;
      ctx.strokeRect(-resX * 0.22, -resY * 0.08, resX * 0.44, resY * 0.16);
      ctx.font = `700 ${fontSize}px Inter, system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 6;
      ctx.strokeText(previewText, 0, 0);
      ctx.fillStyle = '#6ee7b7';
      ctx.fillText(previewText, 0, 0);
      ctx.restore();
    } else if (tool === 'vector' || tool === 'vector_clip') {
      const pts = vectorPoints;
      if (pts.length > 0) {
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        if (vectorBezier && pts.length >= 3) {
          const list = vectorClosed ? [...pts, pts[0]] : pts;
          for (let i = 0; i < list.length - 1; i++) {
            const p0 = list[Math.max(0, i - 1)];
            const p1 = list[i];
            const p2 = list[i + 1];
            const p3 = list[Math.min(list.length - 1, i + 2)];
            const c1x = p1.x + (p2.x - p0.x) / 6;
            const c1y = p1.y + (p2.y - p0.y) / 6;
            const c2x = p2.x - (p3.x - p1.x) / 6;
            const c2y = p2.y - (p3.y - p1.y) / 6;
            ctx.bezierCurveTo(c1x, c1y, c2x, c2y, p2.x, p2.y);
          }
        } else {
          for (let i = 1; i < pts.length; i++) {
            ctx.lineTo(pts[i].x, pts[i].y);
          }
        }
        if (vectorClosed && pts.length > 2) {
          ctx.closePath();
          ctx.fillStyle =
            tool === 'vector_clip'
              ? inverseClip
                ? 'rgba(244,63,94,0.24)'
                : 'rgba(56,189,248,0.20)'
              : 'rgba(168,85,247,0.32)';
          ctx.fill();
        }
        ctx.strokeStyle =
          tool === 'vector_clip' ? (inverseClip ? '#fb7185' : '#38bdf8') : '#c084fc';
        ctx.lineWidth = 3.5;
        ctx.stroke();

        pts.forEach((pt, idx) => {
          ctx.fillStyle = idx === 0 ? '#34d399' : tool === 'vector_clip' ? '#38bdf8' : '#c084fc';
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, Math.max(6, resX / 150), 0, Math.PI * 2);
          ctx.fill();
        });
      }
    }
  }, [
    isOpen,
    resX,
    resY,
    tool,
    showGrid,
    useVideoFrame,
    videoElement,
    activeSubtitle,
    pos,
    moveStart,
    moveEnd,
    clipA,
    clipB,
    inverseClip,
    org,
    rotZ,
    rotX,
    rotY,
    scaleX,
    scaleY,
    vectorPoints,
    vectorClosed,
    vectorBezier,
  ]);

  if (!isOpen) return null;

  const toResPoint = (e: React.PointerEvent<HTMLCanvasElement>): Point => {
    const rect = canvasRef.current!.getBoundingClientRect();
    const x = Math.round(Math.max(0, Math.min(resX, ((e.clientX - rect.left) / rect.width) * resX)));
    const y = Math.round(Math.max(0, Math.min(resY, ((e.clientY - rect.top) / rect.height) * resY)));
    return { x, y };
  };

  const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pt = toResPoint(e);
    e.currentTarget.setPointerCapture(e.pointerId);

    if (tool === 'pos') {
      dragHandleRef.current = 'pos';
      setPos(pt);
    } else if (tool === 'move') {
      if (dist(pt, moveStart) < dist(pt, moveEnd)) {
        dragHandleRef.current = 'moveStart';
        setMoveStart(pt);
      } else {
        dragHandleRef.current = 'moveEnd';
        setMoveEnd(pt);
      }
    } else if (tool === 'clip') {
      if (dist(pt, clipA) < dist(pt, clipB)) {
        dragHandleRef.current = 'clipA';
        setClipA(pt);
      } else {
        dragHandleRef.current = 'clipB';
        setClipB(pt);
      }
    } else if (tool === 'org') {
      dragHandleRef.current = 'org';
      setOrg(pt);
    } else if (tool === 'rotatexy') {
      dragHandleRef.current = 'rotatexy';
      setRotY(Math.round(((pt.x - resX / 2) / (resX / 2)) * 65));
      setRotX(Math.round(((resY / 2 - pt.y) / (resY / 2)) * 65));
    } else if (tool === 'scale') {
      dragHandleRef.current = 'scale';
      const nx = Math.max(20, Math.min(300, Math.round((pt.x / (resX / 2)) * 100)));
      const ny = lockAspect ? nx : Math.max(20, Math.min(300, Math.round((pt.y / (resY / 2)) * 100)));
      setScaleX(nx);
      setScaleY(ny);
    } else if (tool === 'vector' || tool === 'vector_clip') {
      setVectorPoints((prev) => [...prev, pt]);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragHandleRef.current) return;
    const pt = toResPoint(e);
    switch (dragHandleRef.current) {
      case 'pos':
        setPos(pt);
        break;
      case 'moveStart':
        setMoveStart(pt);
        break;
      case 'moveEnd':
        setMoveEnd(pt);
        break;
      case 'clipA':
        setClipA(pt);
        break;
      case 'clipB':
        setClipB(pt);
        break;
      case 'org':
        setOrg(pt);
        break;
      case 'rotatexy':
        setRotY(Math.round(((pt.x - resX / 2) / (resX / 2)) * 65));
        setRotX(Math.round(((resY / 2 - pt.y) / (resY / 2)) * 65));
        break;
      case 'scale': {
        const nx = Math.max(20, Math.min(300, Math.round((pt.x / (resX / 2)) * 100)));
        const ny = lockAspect ? nx : Math.max(20, Math.min(300, Math.round((pt.y / (resY / 2)) * 100)));
        setScaleX(nx);
        setScaleY(ny);
        break;
      }
    }
  };

  const handlePointerUp = () => {
    dragHandleRef.current = null;
  };

  const handleDownloadPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `afx_geometry_${tool}_${resX}x${resY}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleCopyTag = async () => {
    try {
      await navigator.clipboard.writeText(generatedTag);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // ignore
    }
  };

  return (
    <div
      className="fixed inset-0 z-[150] bg-[#070a10] sm:bg-black/85 sm:backdrop-blur-sm flex items-center justify-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full h-full sm:h-auto sm:max-w-5xl sm:max-h-[94dvh] bg-[#070a10] sm:bg-[#0b0e14] sm:border sm:border-white/10 sm:rounded-2xl shadow-2xl overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Clean App Top Bar */}
        <div className="px-3 sm:px-4 py-2.5 bg-[#090d14] border-b border-white/[0.08] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-white/[0.05] hover:bg-white/[0.1] flex items-center justify-center text-zinc-200 cursor-pointer shrink-0"
              title="Close"
            >
              <X className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h2 className="text-xs sm:text-sm font-bold text-white truncate">Geometry Studio</h2>
                <span className="text-[9.5px] font-mono text-amber-300 bg-amber-500/15 px-1.5 py-0.5 rounded-md shrink-0">
                  {resX}×{resY}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setShowGrid((g) => !g)}
              className={`w-8 h-8 sm:w-auto sm:px-2.5 sm:h-8 rounded-lg border text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer ${
                showGrid
                  ? 'bg-cyan-500/20 border-cyan-400/40 text-cyan-200'
                  : 'bg-white/[0.04] border-white/10 text-zinc-400'
              }`}
              title="Toggle Grid"
            >
              <Grid className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Grid</span>
            </button>
            {videoElement && (
              <button
                type="button"
                onClick={() => setUseVideoFrame((v) => !v)}
                className={`h-8 px-2.5 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                  useVideoFrame
                    ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-200'
                    : 'bg-white/[0.04] border-white/10 text-zinc-400'
                }`}
              >
                {useVideoFrame ? 'Video' : 'Grid BG'}
              </button>
            )}
            <button
              type="button"
              onClick={handleDownloadPng}
              className="w-8 h-8 sm:w-auto sm:px-2.5 sm:h-8 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-xs font-semibold text-white flex items-center justify-center gap-1 cursor-pointer"
              title="Export PNG Snapshot"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">PNG</span>
            </button>
            <button
              type="button"
              disabled={!activeSubtitle}
              onClick={() => {
                onApplyTag(generatedTag, tool === 'vector' ? 'replace_vector' : 'prepend');
                onClose();
              }}
              className="h-8 px-3 rounded-full bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-zinc-950 text-xs font-extrabold flex items-center gap-1 cursor-pointer disabled:opacity-40"
            >
              <Check className="w-3.5 h-3.5 stroke-[2.5]" />
              <span>Apply</span>
            </button>
          </div>
        </div>

        {/* Horizontal Scrollable App Tool Tabs */}
        <div className="px-3 py-2 bg-[#090d14] border-b border-white/[0.06] flex items-center gap-1.5 overflow-x-auto touch-pan-x scrollbar-none shrink-0">
          {[
            { id: 'pos', label: 'Position \\pos', icon: Crosshair, aegi: 'visual_standard' },
            { id: 'move', label: 'Motion \\move', icon: MoveRight, aegi: 'visual_standard' },
            { id: 'clip', label: 'Rect \\clip', icon: Crop, aegi: 'visual_clip' },
            { id: 'vector_clip', label: 'Vector \\clip', icon: PenTool, aegi: 'visual_vector_clip' },
            { id: 'org', label: 'Rotate Z \\org', icon: RotateCw, aegi: 'visual_rotatez' },
            { id: 'rotatexy', label: 'Rotate XY', icon: RotateCw, aegi: 'visual_rotatexy' },
            { id: 'scale', label: 'Scale \\fsc', icon: Grid, aegi: 'visual_scale' },
            { id: 'vector', label: 'Draw \\p1', icon: PenTool, aegi: 'visual_vector_clip' },
          ].map((item) => {
            const Icon = item.icon;
            const iconUrl = getAegisubIcon(item.aegi, 16);
            const active = tool === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTool(item.id as GeometryTool)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap ${
                  active
                    ? 'bg-amber-500/20 border-amber-400/40 text-amber-200'
                    : 'bg-white/[0.03] border-white/[0.06] text-zinc-400 hover:text-white'
                }`}
              >
                {iconUrl ? (
                  <img src={iconUrl} alt="" className="w-3.5 h-3.5 shrink-0" draggable={false} />
                ) : (
                  <Icon className="w-3.5 h-3.5" />
                )}
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Canvas Stage */}
        <div className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-4 flex flex-col gap-3 items-center justify-center bg-[#05080f]">
          <div className="w-full max-w-4xl border border-white/15 rounded-xl overflow-hidden shadow-2xl bg-black">
            <canvas
              ref={canvasRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              className="w-full h-auto block cursor-crosshair touch-none"
            />
          </div>

          {/* Tool-specific secondary controls */}
          <div className="w-full max-w-4xl flex flex-wrap items-center justify-between gap-2 text-xs">
            {tool === 'move' && (
              <div className="flex items-center gap-2">
                <span className="text-zinc-400">Timing (ms optional):</span>
                <input
                  type="number"
                  placeholder="t1"
                  value={moveT1}
                  onChange={(e) => setMoveT1(e.target.value)}
                  className="w-20 bg-[#070a10] border border-white/10 rounded-lg px-2 py-1 font-mono text-white"
                />
                <input
                  type="number"
                  placeholder="t2"
                  value={moveT2}
                  onChange={(e) => setMoveT2(e.target.value)}
                  className="w-20 bg-[#070a10] border border-white/10 rounded-lg px-2 py-1 font-mono text-white"
                />
              </div>
            )}

            {tool === 'clip' && (
              <label className="flex items-center gap-2 text-zinc-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={inverseClip}
                  onChange={(e) => setInverseClip(e.target.checked)}
                  className="accent-rose-400"
                />
                <span>Inverse Clip (\\iclip)</span>
              </label>
            )}

            {tool === 'org' && (
              <div className="flex items-center gap-2.5 flex-1 max-w-sm">
                <span className="text-zinc-400 shrink-0">Rotate \\frz:</span>
                <input
                  type="range"
                  min={-180}
                  max={180}
                  value={rotZ}
                  onChange={(e) => setRotZ(Number(e.target.value))}
                  className="flex-1 accent-purple-400"
                />
                <span className="font-mono text-purple-300 w-12 text-right">{rotZ}°</span>
              </div>
            )}

            {tool === 'rotatexy' && (
              <div className="flex flex-wrap items-center gap-4 w-full">
                <label className="flex items-center gap-2 flex-1 min-w-[180px]">
                  <span className="text-zinc-400 shrink-0">Tilt X (\\frx):</span>
                  <input
                    type="range"
                    min={-80}
                    max={80}
                    value={rotX}
                    onChange={(e) => setRotX(Number(e.target.value))}
                    className="flex-1 accent-cyan-400"
                  />
                  <span className="font-mono text-cyan-300 w-10 text-right">{rotX}°</span>
                </label>
                <label className="flex items-center gap-2 flex-1 min-w-[180px]">
                  <span className="text-zinc-400 shrink-0">Tilt Y (\\fry):</span>
                  <input
                    type="range"
                    min={-80}
                    max={80}
                    value={rotY}
                    onChange={(e) => setRotY(Number(e.target.value))}
                    className="flex-1 accent-cyan-400"
                  />
                  <span className="font-mono text-cyan-300 w-10 text-right">{rotY}°</span>
                </label>
                <button
                  type="button"
                  onClick={() => { setRotX(0); setRotY(0); }}
                  className="px-2 py-1 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-zinc-300 cursor-pointer"
                >
                  Reset
                </button>
              </div>
            )}

            {tool === 'scale' && (
              <div className="flex flex-wrap items-center gap-4 w-full">
                <label className="flex items-center gap-2 flex-1 min-w-[170px]">
                  <span className="text-zinc-400 shrink-0">Scale X:</span>
                  <input
                    type="range"
                    min={20}
                    max={300}
                    value={scaleX}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      setScaleX(v);
                      if (lockAspect) setScaleY(v);
                    }}
                    className="flex-1 accent-emerald-400"
                  />
                  <span className="font-mono text-emerald-300 w-12 text-right">{scaleX}%</span>
                </label>
                <label className="flex items-center gap-2 flex-1 min-w-[170px]">
                  <span className="text-zinc-400 shrink-0">Scale Y:</span>
                  <input
                    type="range"
                    min={20}
                    max={300}
                    value={scaleY}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      setScaleY(v);
                      if (lockAspect) setScaleX(v);
                    }}
                    className="flex-1 accent-emerald-400"
                  />
                  <span className="font-mono text-emerald-300 w-12 text-right">{scaleY}%</span>
                </label>
                <label className="flex items-center gap-1.5 text-zinc-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={lockAspect}
                    onChange={(e) => setLockAspect(e.target.checked)}
                    className="accent-emerald-400"
                  />
                  Lock
                </label>
                <button
                  type="button"
                  onClick={() => { setScaleX(100); setScaleY(100); }}
                  className="px-2 py-1 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-zinc-300 cursor-pointer"
                >
                  100%
                </button>
              </div>
            )}

            {(tool === 'vector' || tool === 'vector_clip') && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-zinc-400">Click stage to add points ({vectorPoints.length})</span>
                {tool === 'vector_clip' && (
                  <label className="flex items-center gap-1.5 text-rose-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={inverseClip}
                      onChange={(e) => setInverseClip(e.target.checked)}
                      className="accent-rose-400"
                    />
                    \\iclip
                  </label>
                )}
                <label className="flex items-center gap-1.5 text-zinc-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={vectorClosed}
                    onChange={(e) => setVectorClosed(e.target.checked)}
                    className="accent-purple-400"
                  />
                  Close
                </label>
                <label className="flex items-center gap-1.5 text-cyan-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={vectorBezier}
                    onChange={(e) => setVectorBezier(e.target.checked)}
                    className="accent-cyan-400"
                  />
                  Smooth Bézier (b)
                </label>
                <select
                  value={vectorScale}
                  onChange={(e) => setVectorScale(Number(e.target.value))}
                  className="bg-[#070a10] border border-white/10 rounded-lg px-2 py-1 font-mono text-white"
                >
                  <option value={1}>1× scale</option>
                  <option value={2}>2× scale</option>
                  <option value={4}>4× scale</option>
                </select>
                <button
                  type="button"
                  onClick={() => setVectorPoints((p) => p.slice(0, -1))}
                  disabled={vectorPoints.length === 0}
                  className="px-2 py-1 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-zinc-200 flex items-center gap-1 cursor-pointer disabled:opacity-40"
                >
                  <Undo2 className="w-3 h-3" /> Undo Pt
                </button>
                <button
                  type="button"
                  onClick={() => setVectorPoints([])}
                  disabled={vectorPoints.length === 0}
                  className="px-2 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-200 flex items-center gap-1 cursor-pointer disabled:opacity-40"
                >
                  <Trash2 className="w-3 h-3" /> Clear
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Footer Tag Preview & Apply */}
        <div className="px-4 py-3 bg-[#090c12] border-t border-white/[0.08] flex flex-wrap items-center gap-2 shrink-0">
          <code className="flex-1 min-w-[200px] bg-black/50 border border-white/10 rounded-xl px-3 py-2 text-[11px] font-mono text-cyan-300 truncate">
            {generatedTag}
          </code>
          <button
            type="button"
            onClick={handleCopyTag}
            className="px-3 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-xs font-semibold text-white flex items-center gap-1.5 cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
          <button
            type="button"
            disabled={!activeSubtitle}
            onClick={() => {
              onApplyTag(generatedTag, tool === 'vector' ? 'replace_vector' : 'prepend');
              onClose();
            }}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-zinc-950 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{activeSubtitle ? 'Apply to Active Line' : 'Select a Line First'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
