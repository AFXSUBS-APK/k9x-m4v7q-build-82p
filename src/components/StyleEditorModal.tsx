import React, { useState } from 'react';
import { ASSStyle } from '../lib/subtitleUtils';
import { motion } from 'framer-motion';
import { X, Check, Type } from 'lucide-react';
import { ColorPickerModal } from './ColorPickerModal';

function NumberInput({
  value,
  onChange,
  step = 1,
  min,
  max,
  className = 'w-16',
}: {
  value: number;
  onChange: (val: number) => void;
  step?: number;
  min?: number;
  max?: number;
  className?: string;
}) {
  const [localVal, setLocalVal] = useState(value.toString());

  React.useEffect(() => {
    setLocalVal(value.toString());
  }, [value]);

  const handleBlur = () => {
    let parsed = parseFloat(localVal);
    if (isNaN(parsed)) parsed = 0;
    if (min !== undefined && parsed < min) parsed = min;
    if (max !== undefined && parsed > max) parsed = max;
    setLocalVal(parsed.toString());
    onChange(parsed);
  };

  const updateVal = (newVal: number) => {
    const valStr = parseFloat(newVal.toFixed(10)).toString();
    let clamped = parseFloat(valStr);
    if (min !== undefined && clamped < min) clamped = min;
    if (max !== undefined && clamped > max) clamped = max;
    onChange(clamped);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') handleBlur();
    else if (e.key === 'ArrowUp') {
      e.preventDefault();
      updateVal(Number(value) + step);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      updateVal(Number(value) - step);
    }
  };

  return (
    <div className={`flex items-stretch rounded-lg border border-white/[0.1] bg-[#0e1420] h-7 overflow-hidden ${className}`}>
      <input
        type="text"
        value={localVal}
        onChange={(e) => setLocalVal(e.target.value)}
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
        className="flex-1 w-full min-w-0 bg-transparent px-1.5 text-right outline-none text-[11px] font-mono text-white"
      />
      <div className="flex flex-col border-l border-white/[0.08] bg-white/[0.04] w-4 shrink-0">
        <button
          onClick={() => updateVal(Number(value) + step)}
          className="flex-1 hover:bg-white/[0.1] border-b border-white/[0.08] flex items-center justify-center active:bg-white/[0.15] cursor-pointer"
          type="button"
        >
          <svg width="6" height="4" viewBox="0 0 6 4">
            <polygon points="0,4 3,0 6,4" fill="#94a3b8" />
          </svg>
        </button>
        <button
          onClick={() => updateVal(Number(value) - step)}
          className="flex-1 hover:bg-white/[0.1] flex items-center justify-center active:bg-white/[0.15] cursor-pointer"
          type="button"
        >
          <svg width="6" height="4" viewBox="0 0 6 4">
            <polygon points="0,0 3,4 6,0" fill="#94a3b8" />
          </svg>
        </button>
      </div>
    </div>
  );
}

interface StyleEditorModalProps {
  initialStyle: ASSStyle;
  onApply: (style: ASSStyle, close: boolean) => void;
  onCancel: () => void;
  customFonts: string[];
}

export function StyleEditorModal({ initialStyle, onApply, onCancel, customFonts }: StyleEditorModalProps) {
  const [style, setStyle] = useState<ASSStyle>({ ...initialStyle });
  const [previewBgColor, setPreviewBgColor] = useState('#808080');
  const [activeColorPicker, setActiveColorPicker] = useState<{ field: keyof ASSStyle | 'preview'; color: string; alpha?: number } | null>(null);

  const handleChange = (field: keyof ASSStyle, value: any) => {
    setStyle((prev) => ({ ...prev, [field]: value }));
  };

  const handleApply = (close: boolean) => {
    onApply(style, close);
  };

  const openColorPicker = (field: keyof ASSStyle | 'preview', initialColor: string) => {
    let alphaVal: number | undefined;
    if (field === 'primaryColor') alphaVal = style.primaryAlpha;
    else if (field === 'secondaryColor') alphaVal = style.secondaryAlpha;
    else if (field === 'outlineColor') alphaVal = style.outlineAlpha;
    else if (field === 'backColor') alphaVal = style.backAlpha;

    const initialAlpha = alphaVal !== undefined ? Math.round((1 - alphaVal) * 255) : undefined;
    setActiveColorPicker({ field, color: initialColor, alpha: initialAlpha });
  };

  return (
    <div className="fixed inset-0 z-[200] bg-black/70 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 8 }}
        transition={{ duration: 0.16 }}
        className="bg-[#090d15]/95 backdrop-blur-xl rounded-2xl shadow-[0_24px_80px_rgba(0,0,0,0.8)] flex flex-col gap-2.5 text-white w-full max-w-2xl max-h-[90dvh] overflow-hidden border border-white/[0.1]"
      >
        {/* Header */}
        <div className="px-3.5 py-2.5 border-b border-white/[0.08] bg-[#0b101b] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-lg bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-300">
              <Type className="w-3.5 h-3.5" />
            </div>
            <span className="text-xs sm:text-sm font-bold tracking-tight text-white">Style Editor</span>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="p-1 rounded-lg hover:bg-white/[0.08] text-zinc-400 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="px-3.5 py-1 flex flex-col gap-2.5 overflow-y-auto custom-scrollbar">
          {/* Style Name */}
          <div className="flex items-center gap-2">
            <label className="text-[11px] font-semibold text-zinc-400 shrink-0 w-20">Style Name</label>
            <input
              type="text"
              value={style.name}
              onChange={(e) => handleChange('name', e.target.value)}
              className="flex-1 min-w-0 rounded-lg border border-white/[0.1] bg-[#0e1420] px-2.5 py-1.5 text-xs font-semibold text-white outline-none focus:border-cyan-400/60"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {/* LEFT COLUMN */}
            <div className="flex flex-col gap-2.5 min-w-0">
              {/* Font Card */}
              <div className="rounded-xl bg-white/[0.025] border border-white/[0.07] p-2.5 flex flex-col gap-2">
                <div className="text-[10px] font-bold uppercase tracking-wider text-cyan-300/80">Font</div>
                <div className="flex items-center gap-1.5 w-full">
                  <div className="flex-1 min-w-0 relative rounded-lg border border-white/[0.1] bg-[#0e1420]">
                    <select
                      value={style.fontName}
                      onChange={(e) => handleChange('fontName', e.target.value)}
                      className="w-full bg-transparent px-2 py-1 pr-6 text-xs text-white min-w-0 overflow-hidden text-ellipsis whitespace-nowrap appearance-none outline-none cursor-pointer"
                    >
                      <option value={style.fontName} className="bg-[#0e1420] text-white">
                        {style.fontName}
                      </option>
                      {customFonts
                        .filter((f) => f !== style.fontName)
                        .map((f) => (
                          <option key={f} value={f} className="bg-[#0e1420] text-white">
                            {f}
                          </option>
                        ))}
                      <option value="Arial" className="bg-[#0e1420] text-white">
                        Arial
                      </option>
                      <option value="Tahoma" className="bg-[#0e1420] text-white">
                        Tahoma
                      </option>
                    </select>
                    <div className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none text-zinc-400">
                      <svg width="9" height="5" viewBox="0 0 10 6" fill="none">
                        <path d="M1 1L5 5L9 1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </div>
                  </div>
                  <NumberInput value={style.fontSize} onChange={(v) => handleChange('fontSize', v)} className="w-16 shrink-0" />
                </div>

                {/* B / I / U / S toggles */}
                <div className="grid grid-cols-4 gap-1.5">
                  {[
                    { key: 'bold', label: 'Bold', short: 'B', cls: 'font-bold' },
                    { key: 'italic', label: 'Italic', short: 'I', cls: 'italic font-serif' },
                    { key: 'underline', label: 'Underline', short: 'U', cls: 'underline' },
                    { key: 'strikeout', label: 'Strike', short: 'S', cls: 'line-through' },
                  ].map((item) => {
                    const active = !!(style[item.key as keyof ASSStyle] as boolean);
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => handleChange(item.key as keyof ASSStyle, !active)}
                        className={`h-7 rounded-lg border text-[11px] flex items-center justify-center gap-1 cursor-pointer transition-all ${
                          active
                            ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-200 font-semibold'
                            : 'bg-white/[0.03] border-white/[0.07] text-zinc-400 hover:text-white'
                        }`}
                      >
                        <span className={item.cls}>{item.short}</span>
                        <span className="hidden sm:inline text-[10px]">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Colors Card */}
              <div className="rounded-xl bg-white/[0.025] border border-white/[0.07] p-2.5 flex flex-col gap-2">
                <div className="text-[10px] font-bold uppercase tracking-wider text-cyan-300/80">Colors &amp; Alpha</div>
                <div className="grid grid-cols-4 gap-2">
                  {[
                    { label: 'Primary', field: 'primaryColor', alphaField: 'primaryAlpha' },
                    { label: 'Secondary', field: 'secondaryColor', alphaField: 'secondaryAlpha' },
                    { label: 'Outline', field: 'outlineColor', alphaField: 'outlineAlpha' },
                    { label: 'Shadow', field: 'backColor', alphaField: 'backAlpha' },
                  ].map((c) => (
                    <div key={c.label} className="flex flex-col items-center gap-1">
                      <span className="text-[10px] text-zinc-400">{c.label}</span>
                      <button
                        type="button"
                        className="w-full h-6 rounded-md border border-white/20 cursor-pointer shadow-inner"
                        style={{
                          backgroundColor: `${style[c.field as keyof ASSStyle]}${Math.round(
                            (style[c.alphaField as keyof ASSStyle] as number) * 255
                          )
                            .toString(16)
                            .padStart(2, '0')}`,
                        }}
                        onClick={() => openColorPicker(c.field as keyof ASSStyle, style[c.field as keyof ASSStyle] as string)}
                      />
                      <input
                        type="number"
                        min={0}
                        max={255}
                        className="w-full rounded-md border border-white/[0.1] bg-[#0e1420] px-1 py-0.5 text-center text-[10px] font-mono text-zinc-200 outline-none focus:border-cyan-400/50"
                        value={Math.round((1 - (style[c.alphaField as keyof ASSStyle] as number)) * 255)}
                        onChange={(e) =>
                          handleChange(
                            c.alphaField as keyof ASSStyle,
                            1 - Math.max(0, Math.min(255, parseInt(e.target.value, 10) || 0)) / 255
                          )
                        }
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Margins Card */}
              <div className="rounded-xl bg-white/[0.025] border border-white/[0.07] p-2.5 flex flex-col gap-2">
                <div className="text-[10px] font-bold uppercase tracking-wider text-cyan-300/80">Margins</div>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { label: 'Left', field: 'marginL' },
                    { label: 'Right', field: 'marginR' },
                    { label: 'Vert', field: 'marginV' },
                  ].map((m) => (
                    <div key={m.label} className="flex flex-col gap-1">
                      <span className="text-[10px] text-zinc-400 text-center">{m.label}</span>
                      <NumberInput
                        value={style[m.field as keyof ASSStyle] as number}
                        onChange={(v) => handleChange(m.field as keyof ASSStyle, v)}
                        className="w-full"
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* RIGHT COLUMN */}
            <div className="flex flex-col gap-2.5 min-w-0">
              {/* Alignment Card */}
              <div className="rounded-xl bg-white/[0.025] border border-white/[0.07] p-2.5 flex items-center justify-between gap-3">
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-cyan-300/80">Alignment</div>
                  <div className="text-[10.5px] text-zinc-400 mt-0.5">Numpad position (\an{style.alignment})</div>
                </div>
                <div className="grid grid-cols-3 gap-1">
                  {[7, 8, 9, 4, 5, 6, 1, 2, 3].map((pos) => {
                    const active = style.alignment === pos;
                    return (
                      <button
                        key={pos}
                        type="button"
                        onClick={() => handleChange('alignment', pos)}
                        className={`w-7 h-6 rounded-md text-[10.5px] font-mono font-bold border cursor-pointer transition-all ${
                          active
                            ? 'bg-cyan-500 text-[#070a10] border-cyan-400 shadow-sm'
                            : 'bg-[#0e1420] text-zinc-400 border-white/[0.08] hover:text-white'
                        }`}
                      >
                        {pos}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Outline & Shadow Card */}
              <div className="rounded-xl bg-white/[0.025] border border-white/[0.07] p-2.5 flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-cyan-300/80">Outline &amp; Shadow</div>
                  <button
                    type="button"
                    onClick={() => handleChange('borderStyle', style.borderStyle === 3 ? 1 : 3)}
                    className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border cursor-pointer transition-colors ${
                      style.borderStyle === 3
                        ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-200'
                        : 'bg-white/[0.04] border-white/[0.08] text-zinc-400 hover:text-white'
                    }`}
                  >
                    Opaque Box
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="text-[11px] text-zinc-300">Outline</span>
                    <NumberInput value={style.outline} onChange={(v) => handleChange('outline', v)} step={0.1} className="w-16" />
                  </div>
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="text-[11px] text-zinc-300">Shadow</span>
                    <NumberInput value={style.shadow} onChange={(v) => handleChange('shadow', v)} step={0.1} className="w-16" />
                  </div>
                </div>
              </div>

              {/* Transform & Encoding Card */}
              <div className="rounded-xl bg-white/[0.025] border border-white/[0.07] p-2.5 flex flex-col gap-2">
                <div className="text-[10px] font-bold uppercase tracking-wider text-cyan-300/80">Transform &amp; Encoding</div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[11px] text-zinc-300 whitespace-nowrap">Scale X%</span>
                    <NumberInput value={Math.round(style.scaleX * 100)} onChange={(v) => handleChange('scaleX', v / 100)} className="w-14" />
                  </div>
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[11px] text-zinc-300 whitespace-nowrap">Scale Y%</span>
                    <NumberInput value={Math.round(style.scaleY * 100)} onChange={(v) => handleChange('scaleY', v / 100)} className="w-14" />
                  </div>
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[11px] text-zinc-300 whitespace-nowrap">Rotation</span>
                    <NumberInput value={style.angle} onChange={(v) => handleChange('angle', v)} className="w-14" />
                  </div>
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[11px] text-zinc-300 whitespace-nowrap">Spacing</span>
                    <NumberInput value={style.spacing} onChange={(v) => handleChange('spacing', v)} step={0.1} className="w-14" />
                  </div>
                </div>
                <div className="flex items-center gap-2 pt-0.5">
                  <span className="text-[11px] text-zinc-400 shrink-0">Encoding</span>
                  <select
                    value={style.encoding}
                    onChange={(e) => handleChange('encoding', Number(e.target.value))}
                    className="flex-1 rounded-lg border border-white/[0.1] bg-[#0e1420] px-2 py-1 text-[11px] text-white outline-none focus:border-cyan-400/50 cursor-pointer"
                  >
                    <option value={1}>1 - Default</option>
                    <option value={0}>0 - ANSI</option>
                    <option value={128}>128 - Shift_JIS</option>
                    <option value={129}>129 - Hangeul</option>
                    <option value={134}>134 - GB2312</option>
                    <option value={136}>136 - CHINESEBIG5</option>
                    <option value={161}>161 - Greek</option>
                    <option value={162}>162 - Turkish</option>
                    <option value={177}>177 - Hebrew</option>
                    <option value={178}>178 - Arabic</option>
                    <option value={186}>186 - Baltic</option>
                    <option value={204}>204 - Russian</option>
                    <option value={222}>222 - Thai</option>
                    <option value={238}>238 - East European</option>
                    <option value={255}>255 - OEM</option>
                  </select>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Buttons */}
        <div className="px-3.5 py-2.5 border-t border-white/[0.08] bg-[#0b101b] flex items-center justify-end gap-2 shrink-0">
          <button
            type="button"
            onClick={onCancel}
            className="px-3.5 py-1.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] text-xs font-semibold text-zinc-300 cursor-pointer active:scale-95 transition-all"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => handleApply(false)}
            className="px-3.5 py-1.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/40 text-xs font-bold text-cyan-200 cursor-pointer active:scale-95 transition-all"
          >
            Apply
          </button>
          <button
            type="button"
            onClick={() => handleApply(true)}
            className="px-4 py-1.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-[#070a10] text-xs font-extrabold flex items-center gap-1 cursor-pointer active:scale-95 transition-all"
          >
            <Check className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>OK</span>
          </button>
        </div>
      </motion.div>

      {activeColorPicker && (
        <ColorPickerModal
          initialColor={activeColorPicker.color}
          initialAlpha={activeColorPicker.alpha}
          onApply={(color, newAlpha) => {
            if (activeColorPicker.field === 'preview') {
              setPreviewBgColor(color);
            } else {
              handleChange(activeColorPicker.field, color);
              if (newAlpha !== undefined) {
                const alphaFraction = 1 - newAlpha / 255;
                if (activeColorPicker.field === 'primaryColor') handleChange('primaryAlpha', alphaFraction);
                else if (activeColorPicker.field === 'secondaryColor') handleChange('secondaryAlpha', alphaFraction);
                else if (activeColorPicker.field === 'outlineColor') handleChange('outlineAlpha', alphaFraction);
                else if (activeColorPicker.field === 'backColor') handleChange('backAlpha', alphaFraction);
              }
            }
            setActiveColorPicker(null);
          }}
          onCancel={() => setActiveColorPicker(null)}
        />
      )}
    </div>
  );
}
