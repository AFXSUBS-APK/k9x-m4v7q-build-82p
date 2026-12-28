import React, { useState } from 'react';
import { ASSStyle } from '../lib/subtitleUtils';
import { motion } from 'framer-motion';
import { ColorPickerModal } from './ColorPickerModal';

function NumberInput({ value, onChange, step = 1, min, max, className = "w-16" }: { value: number, onChange: (val: number) => void, step?: number, min?: number, max?: number, className?: string }) {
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

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleBlur();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      updateVal(Number(value) + step);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      updateVal(Number(value) - step);
    }
  };

  const updateVal = (newVal: number) => {
    let valStr = newVal.toFixed(10);
    valStr = parseFloat(valStr).toString();
    newVal = parseFloat(valStr);
    
    if (min !== undefined && newVal < min) newVal = min;
    if (max !== undefined && newVal > max) newVal = max;
    onChange(newVal);
  }

  return (
    <div className={`flex items-stretch border border-gray-400 bg-white h-[26px] ${className}`}>
      <input 
        type="text" 
        value={localVal}
        onChange={e => setLocalVal(e.target.value)}
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
        className="flex-1 w-full min-w-0 bg-transparent px-1 py-0.5 text-right outline-none text-sm"
      />
      <div className="flex flex-col border-l border-gray-400 bg-[#e1e1e1] w-4 shrink-0">
        <button 
          onClick={() => updateVal(Number(value) + step)} 
          className="flex-1 hover:bg-[#d0d0d0] border-b border-gray-400 flex items-center justify-center active:bg-[#c0c0c0]"
          type="button"
        >
          <svg width="6" height="4" viewBox="0 0 6 4"><polygon points="0,4 3,0 6,4" fill="black"/></svg>
        </button>
        <button 
          onClick={() => updateVal(Number(value) - step)} 
          className="flex-1 hover:bg-[#d0d0d0] flex items-center justify-center active:bg-[#c0c0c0]"
          type="button"
        >
          <svg width="6" height="4" viewBox="0 0 6 4"><polygon points="0,0 3,4 6,0" fill="black"/></svg>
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
  const [style, setStyle] = useState<ASSStyle>({...initialStyle});
  const [previewText, setPreviewText] = useState("Aegisub");
  const [previewBgColor, setPreviewBgColor] = useState("#808080");
  const [activeColorPicker, setActiveColorPicker] = useState<{ field: keyof ASSStyle | 'preview', color: string, alpha?: number } | null>(null);

  const handleChange = (field: keyof ASSStyle, value: any) => {
    setStyle(prev => ({...prev, [field]: value}));
  };

  const handleApply = (close: boolean) => {
    onApply(style, close);
  };

  const handleColorChange = (e: React.ChangeEvent<HTMLInputElement>, field: keyof ASSStyle) => {
    handleChange(field, e.target.value.toUpperCase());
  };

  const openColorPicker = (field: keyof ASSStyle | 'preview', initialColor: string) => {
    let alphaVal: number | undefined = undefined;
    if (field === 'primaryColor') alphaVal = style.primaryAlpha;
    else if (field === 'secondaryColor') alphaVal = style.secondaryAlpha;
    else if (field === 'outlineColor') alphaVal = style.outlineAlpha;
    else if (field === 'backColor') alphaVal = style.backAlpha;

    let initialAlpha: number | undefined = undefined;
    if (alphaVal !== undefined) {
      initialAlpha = Math.round((1 - alphaVal) * 255);
    }

    setActiveColorPicker({ field, color: initialColor, alpha: initialAlpha });
  };

  return (
    <div className="fixed inset-0 z-[200] bg-black/60 flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="bg-[#f0f0f0] p-3 rounded shadow-2xl flex flex-col gap-3 text-black font-sans w-full max-w-4xl max-h-[95vh] overflow-y-auto border border-gray-300"
      >
        <div className="flex items-center gap-2 pb-1 border-b border-gray-400 font-semibold mb-1">
           <span className="text-pink-600 font-serif italic font-bold">S</span>
           <span>Style Editor</span>
        </div>
        <div className="flex items-center justify-between pb-1">
           <span className="text-sm">Style Name</span>
        </div>
        
        <div className="flex flex-col md:flex-row gap-4 min-w-0">
          {/* LEFT COLUMN */}
          <div className="flex flex-col gap-3 flex-1 min-w-0">
            <input 
              type="text" 
              value={style.name} 
              onChange={e => handleChange('name', e.target.value)}
              className="w-full border border-gray-400 px-2 py-1 bg-white text-black outline-none focus:border-blue-500"
            />
            
            {/* Font */}
            <fieldset className="border border-[#d0d0d0] p-3 pt-1 rounded">
              <legend className="text-xs px-1 text-gray-700">Font</legend>
              <div className="flex items-center gap-2 mb-2 w-full">
                <div className="flex-1 min-w-0 overflow-hidden relative border border-gray-400 bg-white">
                  <select 
                    value={style.fontName}
                    onChange={e => handleChange('fontName', e.target.value)}
                    className="w-full bg-transparent px-2 py-1 pr-6 min-w-0 max-w-full overflow-hidden text-ellipsis whitespace-nowrap appearance-none outline-none"
                  >
                    <option value={style.fontName}>{style.fontName}</option>
                    {customFonts.filter(f => f !== style.fontName).map(f => (
                      <option key={f} value={f}>{f}</option>
                    ))}
                    <option value="Arial">Arial</option>
                    <option value="Tahoma">Tahoma</option>
                  </select>
                  <div className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none opacity-50">
                    <svg width="10" height="6" viewBox="0 0 10 6" fill="none"><path d="M1 1L5 5L9 1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
                  </div>
                </div>
                <NumberInput 
                  value={style.fontSize}
                  onChange={v => handleChange('fontSize', v)}
                />
              </div>
              <div className="flex flex-wrap gap-2 sm:gap-4 items-center mt-2">
                <label className="flex items-center gap-1 text-sm"><input type="checkbox" checked={style.bold} onChange={e => handleChange('bold', e.target.checked)} /> Bold</label>
                <label className="flex items-center gap-1 text-sm"><input type="checkbox" checked={style.italic} onChange={e => handleChange('italic', e.target.checked)} /> Italic</label>
                <label className="flex items-center gap-1 text-sm"><input type="checkbox" checked={style.underline} onChange={e => handleChange('underline', e.target.checked)} /> Underline</label>
                <label className="flex items-center gap-1 text-sm"><input type="checkbox" checked={style.strikeout} onChange={e => handleChange('strikeout', e.target.checked)} /> Strikeout</label>
              </div>
            </fieldset>

            {/* Colors */}
            <fieldset className="border border-[#d0d0d0] p-3 pt-1 rounded">
              <legend className="text-xs px-1 text-gray-700">Colors</legend>
              <div className="flex flex-wrap justify-between gap-2 text-black">
                {[
                  { label: "Primary", field: "primaryColor", alphaField: "primaryAlpha" },
                  { label: "Secondary", field: "secondaryColor", alphaField: "secondaryAlpha" },
                  { label: "Outline", field: "outlineColor", alphaField: "outlineAlpha" },
                  { label: "Shadow", field: "backColor", alphaField: "backAlpha" }, // ASS back color is used for shadow
                ].map(c => (
                  <div key={c.label} className="flex flex-col items-center gap-1">
                    <span className="text-xs">{c.label}</span>
                    <div 
                      className="relative border border-gray-400 w-12 h-6 cursor-pointer" 
                      style={{ 
                        backgroundColor: `${style[c.field as keyof ASSStyle]}${Math.round((style[c.alphaField as keyof ASSStyle] as number) * 255).toString(16).padStart(2, '0')}` 
                      }}
                      onClick={() => openColorPicker(c.field as keyof ASSStyle, style[c.field as keyof ASSStyle] as string)}
                    />
                    <input 
                      type="number"
                      min={0} max={255}
                      className="border border-gray-400 w-12 mt-1 px-1 text-xs"
                      value={Math.round((1 - (style[c.alphaField as keyof ASSStyle] as number)) * 255)}
                      onChange={e => handleChange(c.alphaField as keyof ASSStyle, 1 - (Math.max(0, Math.min(255, parseInt(e.target.value) || 0)) / 255))}
                    />
                  </div>
                ))}
              </div>
            </fieldset>

            <div className="flex flex-col sm:flex-row gap-4">
              {/* Margins */}
              <fieldset className="border border-[#d0d0d0] p-3 pt-1 rounded flex-1">
                <legend className="text-xs px-1 text-gray-700">Margins</legend>
                <div className="flex flex-wrap gap-2 justify-between">
                  {[
                    { label: "Left", field: "marginL" },
                    { label: "Right", field: "marginR" },
                    { label: "Vert", field: "marginV" }
                  ].map(m => (
                    <div key={m.label} className="flex flex-col items-center gap-1">
                      <span className="text-xs">{m.label}</span>
                      <NumberInput 
                        value={style[m.field as keyof ASSStyle] as number}
                        onChange={v => handleChange(m.field as keyof ASSStyle, v)}
                      />
                    </div>
                  ))}
                </div>
              </fieldset>

              {/* Alignment */}
              <fieldset className="border border-[#d0d0d0] p-3 pt-1 rounded w-full sm:w-32">
                <legend className="text-xs px-1 text-gray-700">Alignment</legend>
                <div className="grid grid-cols-3 gap-y-2 gap-x-1 place-items-start pl-2 mt-2">
                  {[7, 8, 9, 4, 5, 6, 1, 2, 3].map(pos => (
                    <label key={pos} className="flex items-center gap-1 cursor-pointer">
                      <input 
                        type="radio" 
                        name="alignment" 
                        value={pos} 
                        checked={style.alignment === pos} 
                        onChange={() => handleChange('alignment', pos)}
                        className="w-3 h-3 m-0"
                      />
                      <span className="text-xs">{pos}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            </div>
          </div>

          {/* RIGHT COLUMN */}
          <div className="flex flex-col gap-3 flex-1 min-w-0">
             
             {/* Outline */}
             <fieldset className="border border-[#d0d0d0] p-3 pt-1 rounded">
              <legend className="text-xs px-1 text-gray-700">Outline</legend>
              <div className="flex flex-wrap items-center gap-2 sm:gap-4">
                <div className="flex items-center gap-2">
                  <span className="text-sm">Outline:</span>
                  <NumberInput value={style.outline} onChange={v => handleChange('outline', v)} step={0.1} />
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm">Shadow:</span>
                  <NumberInput value={style.shadow} onChange={v => handleChange('shadow', v)} step={0.1} />
                </div>
                <label className="flex items-center gap-1 text-sm ml-auto">
                  <input type="checkbox" checked={style.borderStyle === 3} onChange={e => handleChange('borderStyle', e.target.checked ? 3 : 1)} />
                  Opaque box
                </label>
              </div>
            </fieldset>

            {/* Miscellaneous */}
            <fieldset className="border border-[#d0d0d0] p-3 pt-1 rounded">
              <legend className="text-xs px-1 text-gray-700">Miscellaneous</legend>
              <div className="grid grid-cols-2 gap-y-2 gap-x-4">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-sm whitespace-nowrap">Scale X%:</span>
                  <NumberInput value={Math.round(style.scaleX * 100)} onChange={v => handleChange('scaleX', v / 100)} />
                </div>
                <div className="flex items-center justify-between gap-1">
                  <span className="text-sm whitespace-nowrap">Scale Y%:</span>
                  <NumberInput value={Math.round(style.scaleY * 100)} onChange={v => handleChange('scaleY', v / 100)} />
                </div>
                <div className="flex items-center justify-between gap-1">
                  <span className="text-sm whitespace-nowrap">Rotation:</span>
                  <NumberInput value={style.angle} onChange={v => handleChange('angle', v)} />
                </div>
                <div className="flex items-center justify-between gap-1">
                  <span className="text-sm whitespace-nowrap">Spacing:</span>
                  <NumberInput value={style.spacing} onChange={v => handleChange('spacing', v)} step={0.1} />
                </div>
              </div>
              <div className="flex items-center gap-2 mt-2">
                <span className="text-sm">Encoding:</span>
                <select value={style.encoding} onChange={e => handleChange('encoding', Number(e.target.value))} className="flex-1 border border-gray-400 bg-white px-2 py-1">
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
            </fieldset>

            <div className="hidden">
              {/* Preview removed */}
              <fieldset className="border border-[#d0d0d0] p-3 pt-1 rounded flex-1 flex flex-col">
                <legend className="text-xs px-1 text-gray-700">Preview</legend>
                <div 
                  className="flex-1 w-full relative overflow-hidden bg-white mb-2"
                  style={{
                    backgroundImage: `linear-gradient(45deg, #ccc 25%, transparent 25%), linear-gradient(-45deg, #ccc 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #ccc 75%), linear-gradient(-45deg, transparent 75%, #ccc 75%)`,
                    backgroundSize: '20px 20px',
                    backgroundPosition: '0 0, 0 10px, 10px -10px, -10px 0px',
                    backgroundColor: previewBgColor
                  }}
                >
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span style={{
                      fontFamily: `'${style.fontName}', sans-serif`,
                      fontSize: `40px`, // Fixed for preview so it fits
                      color: `${style.primaryColor}${Math.round(style.primaryAlpha * 255).toString(16).padStart(2, '0')}`,
                      fontWeight: style.bold ? 'bold' : 'normal',
                      fontStyle: style.italic ? 'italic' : 'normal',
                      textDecoration: [style.underline && 'underline', style.strikeout && 'line-through'].filter(Boolean).join(' '),
                      WebkitTextStroke: style.borderStyle === 1 ? `${style.outline}px ${style.outlineColor}${Math.round(style.outlineAlpha * 255).toString(16).padStart(2, '0')}` : 'none',
                      filter: style.borderStyle === 1 ? `drop-shadow(${style.shadow}px ${style.shadow}px 0px ${style.backColor}${Math.round(style.backAlpha * 255).toString(16).padStart(2, '0')})` : 'none',
                      backgroundColor: style.borderStyle === 3 ? `${style.backColor}${Math.round(style.backAlpha * 255).toString(16).padStart(2, '0')}` : 'transparent',
                      padding: style.borderStyle === 3 ? `${style.outline}px` : '0',
                      letterSpacing: `${style.spacing}px`,
                      transform: `scaleX(${style.scaleX}) scaleY(${style.scaleY}) rotate(${style.angle}deg)`,
                    }}>{previewText}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <input type="text" value={previewText} onChange={e => setPreviewText(e.target.value)} className="flex-1 border border-gray-400 bg-white px-2 py-0.5 text-sm" />
                  <div 
                    className="relative border border-gray-400 w-8 h-6 cursor-pointer" 
                    style={{ backgroundColor: previewBgColor }}
                    onClick={() => openColorPicker('preview', previewBgColor)}
                  />
                </div>
              </fieldset>
            </div>
          </div>
        </div>

        {/* Buttons */}
        <div className="flex flex-wrap justify-end gap-2 mt-2 pt-2 border-t border-gray-300">
           <button type="button" onClick={() => handleApply(true)} className="min-w-[80px] flex-1 sm:flex-none bg-[#e1e1e1] hover:bg-[#d0d0d0] border border-gray-400 rounded px-4 py-1 text-sm shadow-sm active:bg-[#c0c0c0]">OK</button>
           <button type="button" onClick={onCancel} className="min-w-[80px] flex-1 sm:flex-none bg-[#e1e1e1] hover:bg-[#d0d0d0] border border-gray-400 rounded px-4 py-1 text-sm shadow-sm active:bg-[#c0c0c0]">Cancel</button>
           <button type="button" onClick={() => handleApply(false)} className="min-w-[80px] flex-1 sm:flex-none bg-[#e1e1e1] hover:bg-[#d0d0d0] border border-gray-400 rounded px-4 py-1 text-sm shadow-sm active:bg-[#c0c0c0]">Apply</button>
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
                const alphaFraction = 1 - (newAlpha / 255);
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
