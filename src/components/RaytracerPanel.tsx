import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Download, Play, RotateCcw, Sparkles } from 'lucide-react';
import { Subtitle } from '../lib/subtitleUtils';
import {
  DEMO_RAYTRACE_SCENE_TEXT,
  parseRaySceneLines,
  pixelsToAssVectorLines,
  renderRayScene
} from '../lib/raytracer';

interface RaytracerPanelProps {
  subtitles: Subtitle[];
  onExportAssLines: (newLines: Subtitle[], summary: string) => void;
}

export function RaytracerPanel({ subtitles, onExportAssLines }: RaytracerPanelProps) {
  const [sceneText, setSceneText] = useState(DEMO_RAYTRACE_SCENE_TEXT);
  const [res, setRes] = useState<'96x72' | '128x96' | '160x120'>('128x96');
  const [maxDepth, setMaxDepth] = useState(2);
  const [maxAssBlocks, setMaxAssBlocks] = useState(600);
  const [renderTick, setRenderTick] = useState(1);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [w, h] = res.split('x').map(Number);

  const rendered = useMemo(() => {
    void renderTick;
    const scene = parseRaySceneLines(sceneText.split(/\r?\n/));
    return {
      scene,
      result: renderRayScene(scene, w, h, maxDepth),
    };
  }, [sceneText, w, h, maxDepth, renderTick]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    canvas.width = rendered.result.width;
    canvas.height = rendered.result.height;
    const imgData = new ImageData(
      new Uint8ClampedArray(rendered.result.pixels),
      rendered.result.width,
      rendered.result.height
    );
    ctx.putImageData(imgData, 0, 0);
  }, [rendered]);

  const handleLoadFromProject = () => {
    const sceneLines = subtitles
      .map((s) => s.text.trim())
      .filter((t) => /^(light|tri)\s+/i.test(t));
    if (sceneLines.length > 0) {
      setSceneText(sceneLines.join('\n'));
      setRenderTick((t) => t + 1);
    }
  };

  const handleDownloadPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = `afx_raytrace_${w}x${h}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleExportToAss = () => {
    const blocks = pixelsToAssVectorLines(rendered.result, 640, 480, 0, 5, maxAssBlocks);
    if (blocks.length === 0) return;
    const baseId = Date.now();
    const generated: Subtitle[] = blocks.map((b, idx) => ({
      id: `ray_${baseId}_${idx}`,
      index: idx + 1,
      start: b.start,
      end: b.end,
      style: 'Default',
      layer: 0,
      marginL: 0,
      marginR: 0,
      marginV: 0,
      effect: 'raytrace',
      text: `{\\pos(${b.x},${b.y})\\1c&H${b.hexBgr}&\\bord0\\shad0\\p1}m 0 0 l ${b.blockW} 0 ${b.blockW} ${b.blockH} 0 ${b.blockH}{\\p0}`,
    }));
    onExportAssLines(generated, `Raytracer exported ${generated.length} \\p1 vector block(s).`);
  };

  const projectSceneCount = subtitles.filter((s) => /^(light|tri)\s+/i.test(s.text.trim())).length;

  return (
    <div className="space-y-3">
      <div className="rounded-xl bg-white/[0.03] border border-white/[0.07] p-3 text-xs text-zinc-300">
        <p className="font-semibold text-white">ASS Raytracer (jfs 2007 port)</p>
        <p className="text-zinc-400 mt-0.5">
          Subtitle lines se <code className="text-cyan-300">light x y z r g b</code> aur{' '}
          <code className="text-cyan-300">tri x1 y1 z1 ... r g b</code> scene read karke shadows &amp; reflections ke saath render karta hai.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        {/* Scene Input */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">
              Scene Commands ({rendered.scene.lights.length} lights, {rendered.scene.tris.length} tris)
            </span>
            <div className="flex items-center gap-1.5">
              {projectSceneCount > 0 && (
                <button
                  type="button"
                  onClick={handleLoadFromProject}
                  className="px-2 py-1 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/30 text-[10.5px] font-semibold text-cyan-200 cursor-pointer"
                >
                  Load Project ({projectSceneCount})
                </button>
              )}
              <button
                type="button"
                onClick={() => setSceneText(DEMO_RAYTRACE_SCENE_TEXT)}
                className="px-2 py-1 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-[10.5px] text-zinc-300 flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" /> Demo
              </button>
            </div>
          </div>

          <textarea
            value={sceneText}
            onChange={(e) => setSceneText(e.target.value)}
            rows={7}
            spellCheck={false}
            className="w-full bg-[#060910] border border-white/10 rounded-xl p-3 font-mono text-[11px] text-cyan-200 leading-relaxed outline-none focus:border-cyan-400/50 resize-none"
          />

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={res}
              onChange={(e) => setRes(e.target.value as any)}
              className="bg-[#070a10] border border-white/10 rounded-lg px-2.5 py-1.5 text-xs font-mono text-white"
            >
              <option value="96x72">96×72 (Fast)</option>
              <option value="128x96">128×96 (Balanced)</option>
              <option value="160x120">160×120 (Crisp)</option>
            </select>

            <select
              value={maxDepth}
              onChange={(e) => setMaxDepth(Number(e.target.value))}
              className="bg-[#070a10] border border-white/10 rounded-lg px-2.5 py-1.5 text-xs font-mono text-white"
            >
              <option value={0}>Bounces: 0</option>
              <option value={1}>Bounces: 1</option>
              <option value={2}>Bounces: 2</option>
              <option value={3}>Bounces: 3</option>
            </select>

            <button
              type="button"
              onClick={() => setRenderTick((t) => t + 1)}
              className="px-3 py-1.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/35 text-xs font-bold text-cyan-200 flex items-center gap-1 cursor-pointer"
            >
              <Play className="w-3 h-3" /> Render
            </button>
          </div>
        </div>

        {/* Rendered Preview */}
        <div className="flex flex-col gap-2">
          <div className="rounded-xl border border-white/10 bg-[#05080f] p-2 flex items-center justify-center">
            <canvas
              ref={canvasRef}
              className="w-full max-w-[320px] aspect-[4/3] rounded-lg"
              style={{ imageRendering: 'pixelated' }}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px] text-zinc-400 font-mono">
            <span>Hits: {rendered.result.hitCount.toLocaleString()} px</span>
            <label className="flex items-center gap-1.5">
              <span>ASS cap:</span>
              <select
                value={maxAssBlocks}
                onChange={(e) => setMaxAssBlocks(Number(e.target.value))}
                className="bg-[#070a10] border border-white/10 rounded px-1.5 py-0.5 text-[10.5px] text-white"
              >
                <option value={300}>300 blocks</option>
                <option value={600}>600 blocks</option>
                <option value={1000}>1000 blocks</option>
              </select>
            </label>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadPng}
              className="flex-1 py-2 px-3 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-xs font-semibold text-white flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> PNG
            </button>
            <button
              type="button"
              disabled={rendered.result.hitCount === 0}
              onClick={handleExportToAss}
              className="flex-1 py-2 px-3 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-zinc-950 text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40"
            >
              <Sparkles className="w-3.5 h-3.5" /> Export \p1 ASS
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
