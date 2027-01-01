import React, { useState } from 'react';
import { X, Check, Pipette } from 'lucide-react';
import { appToast } from '../lib/appNotify';

interface ColorPickerModalProps {
  initialColor: string; // e.g. "#FF0000"
  initialAlpha?: number; // 0 to 255
  onApply: (color: string, alpha?: number) => void;
  onCancel: () => void;
}

function hexToRgb(hex: string) {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result
    ? {
        r: parseInt(result[1], 16),
        g: parseInt(result[2], 16),
        b: parseInt(result[3], 16),
      }
    : { r: 0, g: 0, b: 0 };
}

function rgbToHex(r: number, g: number, b: number) {
  return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1).toUpperCase();
}

function hexToAss(hex: string) {
  const rgb = hexToRgb(hex);
  const rHex = rgb.r.toString(16).padStart(2, '0').toUpperCase();
  const gHex = rgb.g.toString(16).padStart(2, '0').toUpperCase();
  const bHex = rgb.b.toString(16).padStart(2, '0').toUpperCase();
  return `&H${bHex}${gHex}${rHex}&`;
}

function rgbToHsv(r: number, g: number, b: number) {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  const v = max;
  const d = max - min;
  const s = max === 0 ? 0 : d / max;

  if (max !== min) {
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      case b:
        h = (r - g) / d + 4;
        break;
    }
    h /= 6;
  }
  return { h: h * 360, s: s * 255, v: v * 255 };
}

function hsvToRgb(h: number, s: number, v: number) {
  h /= 360;
  s /= 255;
  v /= 255;
  let r = 0;
  let g = 0;
  let b = 0;
  const i = Math.floor(h * 6);
  const f = h * 6 - i;
  const p = v * (1 - s);
  const q = v * (1 - f * s);
  const t = v * (1 - (1 - f) * s);
  switch (i % 6) {
    case 0:
      r = v;
      g = t;
      b = p;
      break;
    case 1:
      r = q;
      g = v;
      b = p;
      break;
    case 2:
      r = p;
      g = v;
      b = t;
      break;
    case 3:
      r = p;
      g = q;
      b = v;
      break;
    case 4:
      r = t;
      g = p;
      b = v;
      break;
    case 5:
      r = v;
      g = p;
      b = q;
      break;
  }
  return { r: Math.round(r * 255), g: Math.round(g * 255), b: Math.round(b * 255) };
}

const QUICK_SWATCHES = [
  '#FFFFFF', '#CCCCCC', '#999999', '#666666', '#333333', '#000000',
  '#FF0000', '#FF6B00', '#FFD700', '#00FF00', '#00FFFF', '#0080FF',
  '#0000FF', '#8000FF', '#FF00FF', '#FF4D8D', '#800000', '#008000',
  '#000080', '#808000', '#008080', '#800080', '#FFA500', '#FFC0CB',
];

export function ColorPickerModal({ initialColor, initialAlpha, onApply, onCancel }: ColorPickerModalProps) {
  const [hex, setHex] = useState(initialColor);
  const [rgb, setRgb] = useState(hexToRgb(initialColor));
  const [hsv, setHsv] = useState(rgbToHsv(rgb.r, rgb.g, rgb.b));
  const [alpha, setAlpha] = useState(initialAlpha ?? 0);

  const SPECTRUM_SIZE = 160;

  const updateFromHex = (newHex: string) => {
    setHex(newHex);
    if (/^#[0-9A-F]{6}$/i.test(newHex)) {
      const newRgb = hexToRgb(newHex);
      setRgb(newRgb);
      setHsv(rgbToHsv(newRgb.r, newRgb.g, newRgb.b));
    }
  };

  const updateFromRgb = (r: number, g: number, b: number) => {
    const newHex = rgbToHex(r, g, b);
    setHex(newHex);
    setRgb({ r, g, b });
    setHsv(rgbToHsv(r, g, b));
  };

  const updateFromHsv = (h: number, s: number, v: number) => {
    const newRgb = hsvToRgb(h, s, v);
    setRgb(newRgb);
    setHex(rgbToHex(newRgb.r, newRgb.g, newRgb.b));
    setHsv({ h, s, v });
  };

  const pickSpectrumAt = (clientX: number, clientY: number, rect: DOMRect) => {
    const x = Math.max(0, Math.min(rect.width, clientX - rect.left));
    const y = Math.max(0, Math.min(rect.height, clientY - rect.top));
    const s = (x / Math.max(1, rect.width)) * 255;
    const v = ((rect.height - y) / Math.max(1, rect.height)) * 255;
    updateFromHsv(hsv.h, s, v);
  };

  const pickHueAt = (clientY: number, rect: DOMRect) => {
    const y = Math.max(0, Math.min(rect.height, clientY - rect.top));
    const h = ((rect.height - y) / Math.max(1, rect.height)) * 360;
    updateFromHsv(h, hsv.s, hsv.v);
  };

  const pureHue = hsvToRgb(hsv.h, 255, 255);
  const rgbColorStr = `rgb(${pureHue.r}, ${pureHue.g}, ${pureHue.b})`;

  const CompactNumberInput = ({
    label,
    value,
    onChange,
    max,
    disabled = false,
  }: {
    label: string;
    value: number;
    onChange: (v: number) => void;
    max: number;
    disabled?: boolean;
  }) => (
    <div className="flex items-center justify-between gap-1.5">
      <span className="text-[10.5px] text-zinc-400">{label}</span>
      <input
        type="number"
        min={0}
        max={max}
        disabled={disabled}
        value={Math.round(value)}
        onChange={(e) => onChange(Math.max(0, Math.min(max, parseInt(e.target.value, 10) || 0)))}
        className="w-12 rounded-md border border-white/[0.1] bg-[#0e1420] px-1.5 py-0.5 text-right text-[11px] font-mono text-white outline-none focus:border-cyan-400/60 disabled:opacity-40"
      />
    </div>
  );

  const handleEyeDropper = async () => {
    if (!('EyeDropper' in window)) {
      appToast('EyeDropper is not supported by your browser.', 'warning');
      return;
    }
    try {
      const eyeDropper = new (window as any).EyeDropper();
      const result = await eyeDropper.open();
      if (result?.sRGBHex) {
        updateFromHex(result.sRGBHex.toUpperCase());
      }
    } catch {}
  };

  return (
    <div className="fixed inset-0 z-[300] bg-black/70 backdrop-blur-sm flex justify-center items-center p-2.5 sm:p-4 pointer-events-auto">
      <div className="absolute inset-0" onClick={onCancel} />

      <div className="relative z-10 bg-[#090d15]/95 backdrop-blur-xl border border-white/[0.1] rounded-2xl shadow-[0_24px_80px_rgba(0,0,0,0.85)] select-none w-full max-w-md max-h-[90dvh] flex flex-col overflow-hidden text-white">
        {/* Header */}
        <div className="px-3.5 py-2.5 border-b border-white/[0.08] bg-[#0b101b] flex justify-between items-center shrink-0">
          <div className="flex items-center gap-2">
            <span className="w-4 h-4 rounded-md border border-white/25 shrink-0" style={{ backgroundColor: hex }} />
            <span className="text-xs font-bold tracking-tight text-white">Select Color</span>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="p-1 rounded-lg hover:bg-white/[0.08] text-zinc-400 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3 flex flex-col gap-2.5 overflow-y-auto custom-scrollbar">
          {/* Spectrum + Hue + Quick Codes */}
          <div className="flex gap-2.5 items-stretch">
            {/* Spectrum Area */}
            <div
              className="relative rounded-xl border border-white/[0.12] cursor-crosshair overflow-hidden touch-none shrink-0"
              style={{ width: SPECTRUM_SIZE, height: SPECTRUM_SIZE, backgroundColor: rgbColorStr }}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                pickSpectrumAt(e.clientX, e.clientY, e.currentTarget.getBoundingClientRect());
              }}
              onPointerMove={(e) => {
                if (e.buttons !== 1 && e.pointerType === 'mouse') return;
                if (e.buttons === 0 && e.pointerType === 'mouse') return;
                pickSpectrumAt(e.clientX, e.clientY, e.currentTarget.getBoundingClientRect());
              }}
            >
              <div className="absolute inset-0 bg-gradient-to-r from-white to-transparent" />
              <div className="absolute inset-0 bg-gradient-to-t from-black to-transparent" />
              <div
                className="absolute w-3.5 h-3.5 border-2 border-white rounded-full pointer-events-none shadow-[0_0_3px_rgba(0,0,0,0.9)]"
                style={{
                  left: (hsv.s / 255) * SPECTRUM_SIZE - 7,
                  top: ((255 - hsv.v) / 255) * SPECTRUM_SIZE - 7,
                }}
              />
            </div>

            {/* Hue Slider */}
            <div
              className="relative rounded-xl border border-white/[0.12] w-5 cursor-ns-resize touch-none shrink-0"
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                pickHueAt(e.clientY, e.currentTarget.getBoundingClientRect());
              }}
              onPointerMove={(e) => {
                if (e.buttons === 0 && e.pointerType === 'mouse') return;
                pickHueAt(e.clientY, e.currentTarget.getBoundingClientRect());
              }}
              style={{
                height: SPECTRUM_SIZE,
                background:
                  'linear-gradient(to bottom, #ff0000 0%, #ff00ff 17%, #0000ff 33%, #00ffff 50%, #00ff00 67%, #ffff00 83%, #ff0000 100%)',
              }}
            >
              <div
                className="absolute left-[-2px] right-[-2px] h-2 rounded-sm bg-white border border-black/80 pointer-events-none shadow"
                style={{
                  top: Math.max(0, Math.min(SPECTRUM_SIZE - 8, ((360 - hsv.h) / 360) * SPECTRUM_SIZE - 4)),
                }}
              />
            </div>

            {/* Right mini column: Preview + HTML + ASS + Alpha */}
            <div className="flex-1 min-w-0 flex flex-col justify-between gap-1.5">
              <div
                className="w-full h-9 rounded-xl border border-white/20 shadow-inner"
                style={{ backgroundColor: hex }}
              />
              <div className="flex flex-col gap-1">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[10px] text-zinc-400">HTML</span>
                  <input
                    type="text"
                    value={hex}
                    onChange={(e) => updateFromHex(e.target.value.toUpperCase())}
                    className="w-20 rounded-md border border-white/[0.1] bg-[#0e1420] px-1.5 py-0.5 text-[11px] font-mono text-cyan-300 outline-none focus:border-cyan-400/60"
                  />
                </div>
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[10px] text-zinc-400">ASS</span>
                  <input
                    type="text"
                    readOnly
                    value={hexToAss(hex)}
                    className="w-20 rounded-md border border-white/[0.08] bg-[#0e1420]/70 px-1.5 py-0.5 text-[10.5px] font-mono text-zinc-300 outline-none"
                  />
                </div>
                <CompactNumberInput
                  label="Alpha"
                  value={alpha}
                  max={255}
                  disabled={initialAlpha === undefined}
                  onChange={(v) => setAlpha(v)}
                />
              </div>
            </div>
          </div>

          {/* RGB + HSV Compact Cards */}
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-xl bg-white/[0.025] border border-white/[0.07] p-2 flex flex-col gap-1">
              <div className="text-[9.5px] font-bold uppercase tracking-wider text-cyan-300/80 mb-0.5">RGB</div>
              <CompactNumberInput label="Red" value={rgb.r} max={255} onChange={(v) => updateFromRgb(v, rgb.g, rgb.b)} />
              <CompactNumberInput label="Green" value={rgb.g} max={255} onChange={(v) => updateFromRgb(rgb.r, v, rgb.b)} />
              <CompactNumberInput label="Blue" value={rgb.b} max={255} onChange={(v) => updateFromRgb(rgb.r, rgb.g, v)} />
            </div>

            <div className="rounded-xl bg-white/[0.025] border border-white/[0.07] p-2 flex flex-col gap-1">
              <div className="text-[9.5px] font-bold uppercase tracking-wider text-cyan-300/80 mb-0.5">HSV</div>
              <CompactNumberInput label="Hue" value={hsv.h} max={360} onChange={(v) => updateFromHsv(v, hsv.s, hsv.v)} />
              <CompactNumberInput label="Sat" value={hsv.s} max={255} onChange={(v) => updateFromHsv(hsv.h, v, hsv.v)} />
              <CompactNumberInput label="Value" value={hsv.v} max={255} onChange={(v) => updateFromHsv(hsv.h, hsv.s, v)} />
            </div>
          </div>

          {/* Eyedropper + Swatches */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleEyeDropper}
              title="Pick a color from the screen"
              className="w-8 h-8 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.1] flex items-center justify-center text-cyan-300 shrink-0 cursor-pointer active:scale-95"
            >
              <Pipette className="w-4 h-4" />
            </button>
            <div className="flex-1 grid grid-cols-12 gap-1 p-1.5 rounded-xl bg-[#0e1420] border border-white/[0.08]">
              {QUICK_SWATCHES.map((c, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => updateFromHex(c)}
                  className={`w-full aspect-square rounded-sm cursor-pointer transition-transform hover:scale-110 ${
                    hex.toUpperCase() === c ? 'ring-1 ring-cyan-400 scale-110' : 'border border-white/10'
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-3.5 py-2.5 border-t border-white/[0.08] bg-[#0b101b] flex items-center justify-end gap-2 shrink-0">
          <button
            type="button"
            onClick={onCancel}
            className="px-3.5 py-1.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] text-xs font-semibold text-zinc-300 cursor-pointer active:scale-95"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onApply(hex, initialAlpha !== undefined ? alpha : undefined)}
            className="px-4 py-1.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-[#070a10] text-xs font-extrabold flex items-center gap-1 cursor-pointer active:scale-95"
          >
            <Check className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>OK</span>
          </button>
        </div>
      </div>
    </div>
  );
}
