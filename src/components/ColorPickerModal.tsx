import React, { useState, useEffect, useRef } from 'react';
import { appToast } from '../lib/appNotify';

interface ColorPickerModalProps {
  initialColor: string; // e.g. "#FF0000"
  initialAlpha?: number; // 0 to 255
  onApply: (color: string, alpha?: number) => void;
  onCancel: () => void;
}

// Convert #RRGGBB to RGB
function hexToRgb(hex: string) {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result ? {
    r: parseInt(result[1], 16),
    g: parseInt(result[2], 16),
    b: parseInt(result[3], 16)
  } : { r: 0, g: 0, b: 0 };
}

// Convert RGB to #RRGGBB
function rgbToHex(r: number, g: number, b: number) {
  return "#" + (1 << 24 | r << 16 | g << 8 | b).toString(16).slice(1).toUpperCase();
}

// Convert #RRGGBB to ASS &HBBRRGG&
function hexToAss(hex: string) {
  const rgb = hexToRgb(hex);
  const rHex = rgb.r.toString(16).padStart(2, '0').toUpperCase();
  const gHex = rgb.g.toString(16).padStart(2, '0').toUpperCase();
  const bHex = rgb.b.toString(16).padStart(2, '0').toUpperCase();
  return `&H${bHex}${gHex}${rHex}&`; // Note: ASS format is BBGGRR (Actually standard ASS is AABBGGRR, but typically &Hbbggrr&)
}

// Convert RGB to HSV
function rgbToHsv(r: number, g: number, b: number) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s, v = max;
  const d = max - min;
  s = max === 0 ? 0 : d / max;

  if (max === min) {
    h = 0; // achromatic
  } else {
    switch (max) {
      case r: h = (g - b) / d + (g < b ? 6 : 0); break;
      case g: h = (b - r) / d + 2; break;
      case b: h = (r - g) / d + 4; break;
    }
    h /= 6;
  }
  return { h: h * 360, s: s * 255, v: v * 255 };
}

// Convert RGB to HSL
function rgbToHsl(r: number, g: number, b: number) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s, l = (max + min) / 2;

  if (max === min) {
    h = s = 0; // achromatic
  } else {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = (g - b) / d + (g < b ? 6 : 0); break;
      case g: h = (b - r) / d + 2; break;
      case b: h = (r - g) / d + 4; break;
    }
    h /= 6;
  }
  return { h: h * 360, s: s * 255, l: l * 255 };
}

// Convert HSV to RGB
function hsvToRgb(h: number, s: number, v: number) {
  h /= 360; s /= 255; v /= 255;
  let r = 0, g = 0, b = 0;
  const i = Math.floor(h * 6);
  const f = h * 6 - i;
  const p = v * (1 - s);
  const q = v * (1 - f * s);
  const t = v * (1 - (1 - f) * s);
  switch (i % 6) {
    case 0: r = v, g = t, b = p; break;
    case 1: r = q, g = v, b = p; break;
    case 2: r = p, g = v, b = t; break;
    case 3: r = p, g = q, b = v; break;
    case 4: r = t, g = p, b = v; break;
    case 5: r = v, g = p, b = q; break;
  }
  return { r: Math.round(r * 255), g: Math.round(g * 255), b: Math.round(b * 255) };
}

export function ColorPickerModal({ initialColor, initialAlpha, onApply, onCancel }: ColorPickerModalProps) {
  const [hex, setHex] = useState(initialColor);
  const [rgb, setRgb] = useState(hexToRgb(initialColor));
  const [hsv, setHsv] = useState(rgbToHsv(rgb.r, rgb.g, rgb.b));
  const [alpha, setAlpha] = useState(initialAlpha ?? 0);
  
  const SPECTRUM_WIDTH = 180;
  const SPECTRUM_HEIGHT = 180;

  const updateFromHex = (newHex: string) => {
    setHex(newHex);
    const newRgb = hexToRgb(newHex);
    setRgb(newRgb);
    setHsv(rgbToHsv(newRgb.r, newRgb.g, newRgb.b));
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

  const handleSpectrumAreaClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(0, Math.min(SPECTRUM_WIDTH, e.clientX - rect.left));
    const y = Math.max(0, Math.min(SPECTRUM_HEIGHT, e.clientY - rect.top));
    
    // In HSV mode, x represents Saturation, y represents inverse Value
    const s = (x / SPECTRUM_WIDTH) * 255;
    const v = ((SPECTRUM_HEIGHT - y) / SPECTRUM_HEIGHT) * 255;
    updateFromHsv(hsv.h, s, v);
  };
  
  const handleSpectrumAreaDrag = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.buttons !== 1) return;
    handleSpectrumAreaClick(e);
  };

  const handleHueSliderClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const y = Math.max(0, Math.min(SPECTRUM_HEIGHT, e.clientY - rect.top));
    const h = ((SPECTRUM_HEIGHT - y) / SPECTRUM_HEIGHT) * 360;
    updateFromHsv(h, hsv.s, hsv.v);
  };

  const handleHueSliderDrag = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.buttons !== 1) return;
    handleHueSliderClick(e);
  };

  const hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);

  const rgbColorStr = `rgb(${hsvToRgb(hsv.h, 255, 255).r}, ${hsvToRgb(hsv.h, 255, 255).g}, ${hsvToRgb(hsv.h, 255, 255).b})`;

  const NumberInput = ({ label, value, onChange, max, disabled = false, labelWidth = "w-[35px]" }: { label: string, value: number, onChange: (v: number) => void, max: number, disabled?: boolean, labelWidth?: string }) => (
    <div className="flex items-center gap-1 mb-1 justify-end">
      <label className={`text-xs ${labelWidth} text-black`}>{label}:</label>
      <div className={`flex items-center border border-[#999999] bg-white w-[60px] h-[22px] ${disabled ? 'opacity-50 bg-gray-100' : ''}`}>
        <input 
          type="text" 
          value={Math.round(value)} 
          disabled={disabled}
          onChange={e => onChange(Math.max(0, Math.min(max, parseInt(e.target.value) || 0)))}
          className="w-full text-xs px-1 outline-none font-sans bg-transparent text-black"
        />
        <div className="flex flex-col border-l border-[#999999] w-[14px] h-full bg-[#f0f0f0] shrink-0">
          <button 
            type="button"
            disabled={disabled}
            onClick={() => onChange(Math.min(max, Math.round(value) + 1))} 
            className="flex-1 flex items-center justify-center hover:bg-[#e0e0e0] border-b border-[#999999] active:bg-gray-300 disabled:opacity-50"
          >
            <svg width="6" height="4" viewBox="0 0 6 4" fill="black"><path d="M0 4L3 0L6 4H0Z"/></svg>
          </button>
          <button 
            type="button"
            disabled={disabled}
            onClick={() => onChange(Math.max(0, Math.round(value) - 1))} 
            className="flex-1 flex items-center justify-center hover:bg-[#e0e0e0] active:bg-gray-300 disabled:opacity-50"
          >
            <svg width="6" height="4" viewBox="0 0 6 4" fill="black"><path d="M0 0L3 4L6 0H0Z"/></svg>
          </button>
        </div>
      </div>
    </div>
  );

  const handleEyeDropper = async () => {
    if (!('EyeDropper' in window)) {
      appToast("EyeDropper is not supported by your browser.", "warning");
      return;
    }
    try {
      const eyeDropper = new (window as any).EyeDropper();
      const result = await eyeDropper.open();
      if (result && result.sRGBHex) {
        updateFromHex(result.sRGBHex.toUpperCase());
      }
    } catch (e) {
      // User canceled or error
    }
  };

  return (
    <div className="fixed inset-0 z-[300] flex justify-center items-center pointer-events-auto">
      {/* Background Dim */}
      <div className="absolute inset-0 bg-transparent" onClick={onCancel} />
      
      <div className="relative z-10 bg-[#f0f0f0] border border-[#a0a0a0] shadow-[inset_1px_1px_#fff,2px_2px_10px_rgba(0,0,0,0.3)] select-none max-w-[95vw] max-h-[95vh] flex flex-col rounded-sm overflow-hidden text-black font-sans">
        {/* Title Bar */}
        <div className="bg-white border-b border-[#a0a0a0] flex justify-between items-center px-3 py-1.5 cursor-move shrink-0 text-black">
          <span className="text-xs font-semibold">Select Color</span>
          <button onClick={onCancel} className="text-black hover:bg-gray-200 px-2 text-lg leading-none">&times;</button>
        </div>

        <div className="p-3 flex flex-col md:flex-row gap-4 overflow-y-auto">
          {/* Left panel: Spectrum */}
          <div>
            <div className="text-xs font-semibold mb-2 text-black">Color spectrum</div>
            <div className="flex justify-between items-center mb-2">
              <label className="text-xs text-black">Spectrum mode: 
                <select className="ml-1 border border-gray-400 text-xs py-0.5 text-black">
                  <option>HSV/H</option>
                </select>
              </label>
              <div className="w-8 h-8 border border-gray-400" style={{ backgroundColor: hex }} />
            </div>
            
            <div className="flex gap-2">
               {/* Spectrum Area */}
               <div 
                 className="relative border border-gray-400 cursor-crosshair box-content shadow-[inset_1px_1px_3px_rgba(0,0,0,0.5)]"
                 style={{ width: SPECTRUM_WIDTH, height: SPECTRUM_HEIGHT, backgroundColor: rgbColorStr }}
                 onMouseDown={handleSpectrumAreaClick}
                 onMouseMove={handleSpectrumAreaDrag}
                 onTouchStart={(e) => {
                   const touch = e.touches[0];
                   const rect = e.currentTarget.getBoundingClientRect();
                   const x = Math.max(0, Math.min(SPECTRUM_WIDTH, touch.clientX - rect.left));
                   const y = Math.max(0, Math.min(SPECTRUM_HEIGHT, touch.clientY - rect.top));
                   const s = (x / SPECTRUM_WIDTH) * 255;
                   const v = ((SPECTRUM_HEIGHT - y) / SPECTRUM_HEIGHT) * 255;
                   updateFromHsv(hsv.h, s, v);
                 }}
                 onTouchMove={(e) => {
                   const touch = e.touches[0];
                   const rect = e.currentTarget.getBoundingClientRect();
                   const x = Math.max(0, Math.min(SPECTRUM_WIDTH, touch.clientX - rect.left));
                   const y = Math.max(0, Math.min(SPECTRUM_HEIGHT, touch.clientY - rect.top));
                   const s = (x / SPECTRUM_WIDTH) * 255;
                   const v = ((SPECTRUM_HEIGHT - y) / SPECTRUM_HEIGHT) * 255;
                   updateFromHsv(hsv.h, s, v);
                 }}
               >
                 <div className="absolute inset-0 bg-gradient-to-r from-white to-transparent" />
                 <div className="absolute inset-0 bg-gradient-to-t from-black to-transparent" />
                 {/* Cursor */}
                 <div 
                   className="absolute w-3 h-3 border border-white rounded-full pointer-events-none shadow-[0_0_1px_rgba(0,0,0,0.5)]"
                   style={{ 
                     left: (hsv.s / 255) * SPECTRUM_WIDTH - 6,
                     top: ((255 - hsv.v) / 255) * SPECTRUM_HEIGHT - 6,
                   }}
                 />
               </div>

               {/* Hue Slider */}
               <div 
                 className="relative border border-gray-400 w-5 cursor-crosshair box-content shadow-[inset_1px_1px_3px_rgba(0,0,0,0.5)]"
                 onClick={handleHueSliderClick}
                 onMouseMove={handleHueSliderDrag}
                 onTouchStart={(e) => {
                   const touch = e.touches[0];
                   const rect = e.currentTarget.getBoundingClientRect();
                   const y = Math.max(0, Math.min(SPECTRUM_HEIGHT, touch.clientY - rect.top));
                   const h = ((SPECTRUM_HEIGHT - y) / SPECTRUM_HEIGHT) * 360;
                   updateFromHsv(h, hsv.s, hsv.v);
                 }}
                 onTouchMove={(e) => {
                   const touch = e.touches[0];
                   const rect = e.currentTarget.getBoundingClientRect();
                   const y = Math.max(0, Math.min(SPECTRUM_HEIGHT, touch.clientY - rect.top));
                   const h = ((SPECTRUM_HEIGHT - y) / SPECTRUM_HEIGHT) * 360;
                   updateFromHsv(h, hsv.s, hsv.v);
                 }}
                 style={{
                   height: SPECTRUM_HEIGHT,
                   background: 'linear-gradient(to bottom, #ff0000 0%, #ff00ff 17%, #0000ff 33%, #00ffff 50%, #00ff00 67%, #ffff00 83%, #ff0000 100%)'
                 }}
               >
                 {/* Slider Thumb */}
                 <div 
                   className="absolute left-[-2px] right-[-2px] h-2 bg-white border border-black pointer-events-none"
                   style={{
                      top: Math.max(0, ((360 - hsv.h) / 360) * SPECTRUM_HEIGHT - 4)
                   }}
                 />
               </div>
            </div>
          </div>

          {/* Right panel: Inputs */}
          <div className="flex flex-col gap-2">
             {/* RGB color */}
             <fieldset className="border border-[#e0e0e0] p-2 pb-1 rounded relative m-0">
                <legend className="text-[11px] px-1 text-black font-sans -ml-1">RGB color</legend>
                <div className="flex gap-4">
                  <div className="flex flex-col gap-0.5">
                    <NumberInput label="Red" value={rgb.r} max={255} onChange={v => updateFromRgb(v, rgb.g, rgb.b)} labelWidth="w-[35px]" />
                    <NumberInput label="Green" value={rgb.g} max={255} onChange={v => updateFromRgb(rgb.r, v, rgb.b)} labelWidth="w-[35px]" />
                    <NumberInput label="Blue" value={rgb.b} max={255} onChange={v => updateFromRgb(rgb.r, rgb.g, v)} labelWidth="w-[35px]" />
                  </div>
                  <div className="flex flex-col gap-0.5">
                     <div className="flex items-center gap-1 mb-0 justify-end">
                        <label className="text-xs w-[35px] text-black">ASS:</label>
                        <input type="text" readOnly value={hexToAss(hex)} className="border border-[#999999] bg-white px-1 text-xs w-[70px] h-[22px] text-black outline-none" />
                     </div>
                     <div className="flex items-center gap-1 mb-0 justify-end">
                        <label className="text-xs w-[35px] text-black">HTML:</label>
                        <input type="text" value={hex} onChange={e => updateFromHex(e.target.value)} className="border border-[#999999] bg-white px-1 text-xs w-[70px] h-[22px] text-black outline-none" />
                     </div>
                     <NumberInput label="Alpha" value={alpha} max={255} onChange={v => setAlpha(v)} disabled={initialAlpha === undefined} labelWidth="w-[35px]" />
                  </div>
                </div>
             </fieldset>

             <div className="flex gap-2 w-full mt-0">
                <fieldset className="border border-[#e0e0e0] p-2 pb-1 rounded relative flex-1 m-0">
                   <legend className="text-[11px] px-1 text-black font-sans -ml-1">HSL color</legend>
                   <div className="flex flex-col gap-0.5">
                     <NumberInput label="Hue" value={hsl.h} max={360} onChange={() => {}} labelWidth="w-[30px]" />
                     <NumberInput label="Sat." value={hsl.s} max={255} onChange={() => {}} labelWidth="w-[30px]" />
                     <NumberInput label="Lum." value={hsl.l} max={255} onChange={() => {}} labelWidth="w-[30px]" />
                   </div>
                </fieldset>
                <fieldset className="border border-[#e0e0e0] p-2 pb-1 rounded relative flex-1 m-0">
                   <legend className="text-[11px] px-1 text-black font-sans -ml-1">HSV color</legend>
                   <div className="flex flex-col gap-0.5">
                     <NumberInput label="Hue" value={hsv.h} max={360} onChange={v => updateFromHsv(v, hsv.s, hsv.v)} labelWidth="w-[30px]" />
                     <NumberInput label="Sat." value={hsv.s} max={255} onChange={v => updateFromHsv(hsv.h, v, hsv.v)} labelWidth="w-[30px]" />
                     <NumberInput label="Value" value={hsv.v} max={255} onChange={v => updateFromHsv(hsv.h, hsv.s, v)} labelWidth="w-[30px]" />
                   </div>
                </fieldset>
             </div>
             
             {/* Palette */}
             <div className="mt-2 flex gap-2">
                <button 
                  type="button"
                  onClick={handleEyeDropper}
                  className="border border-gray-400 bg-white p-1 hover:bg-gray-100 active:bg-gray-200"
                  title="Pick a color from the screen"
                >
                   <div className="w-6 h-6 bg-[#f0f0f0] border border-gray-300 flex flex-col items-center justify-center relative overflow-hidden">
                     {/* Eyedropper icon SVG */}
                     <svg className="w-4 h-4 text-black rotate-[-45deg] translate-y-[-1px] translate-x-[1px]" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z"></path></svg>
                     <div className="absolute inset-0 outline-none shadow-[inset_0_0_1px_1px_rgba(255,255,255,1)] pointer-events-none"></div>
                   </div>
                </button>
                <div className="flex-1 border border-gray-400 p-0.5 bg-black flex flex-wrap gap-0">
                   {/* Dummy palette squares for Aegisub look */}
                   {['#000000', '#333333', '#666666', '#999999', '#CCCCCC', '#FFFFFF', '#FF0000', '#00FF00', '#0000FF', '#FFFF00', '#00FFFF', '#FF00FF', '#800000', '#008000', '#000080', '#808000', '#008080', '#800080', '#FFA500', '#A52A2A', '#8B4513', '#2E8B57', '#4682B4', '#D2691E', '#FFC0CB', '#FFD700', '#ADFF2F', '#7FFFD4', '#EE82EE'].slice(0, 24).map((c, i) => (
                      <div key={i} className="w-4 h-4 cursor-pointer hover:border hover:border-white" style={{ backgroundColor: c }} onClick={() => updateFromHex(c)} />
                   ))}
                </div>
             </div>

             {/* Action Buttons */}
             <div className="flex justify-between items-end h-full gap-2 mt-2">
                <button type="button" onClick={() => onApply(hex, initialAlpha !== undefined ? alpha : undefined)} className="px-5 py-1 text-sm bg-white border border-gray-400 hover:bg-blue-50 shadow-sm flex-1 text-black">OK</button>
                <button type="button" onClick={onCancel} className="px-5 py-1 text-sm bg-white border border-gray-400 hover:bg-gray-50 shadow-sm flex-1 text-black">Cancel</button>
             </div>
          </div>
        </div>
      </div>
    </div>
  );
}
