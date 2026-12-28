import React, { useMemo, useState } from 'react';
import {
  X,
  WrapText,
  Palette,
  Clock,
  Film,
  Languages,
  Binary,
  Copy,
  Check,
  AlertTriangle,
} from 'lucide-react';
import {
  WrapMode,
  wrapSubtitleTextDP,
  maxLineLength,
  CharCountFlag,
  assUuEncode,
  assUuDecode,
  parseAgiColor,
  formatAgiColor,
  YCbCrConverter,
  YCbCrMatrix,
  YCbCrRange,
  Framerate,
  parseAssTimeMs,
  formatAssTimeMs,
  parseKeyframes,
  serializeKeyframes,
  kanaToRomaji,
  romajiToKana,
  autoMatchKaraoke,
} from '../lib/libaegisub';

interface LibAegisubToolsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type ToolTab = 'wrap' | 'color' | 'vfr' | 'keyframe' | 'kana' | 'uuencode';

const TABS: Array<{ id: ToolTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'wrap', label: 'DP Wrap', icon: WrapText },
  { id: 'color', label: 'YCbCr Color', icon: Palette },
  { id: 'vfr', label: 'VFR / SMPTE', icon: Clock },
  { id: 'keyframe', label: 'Keyframes', icon: Film },
  { id: 'kana', label: 'Kana Sync', icon: Languages },
  { id: 'uuencode', label: 'UUEncode', icon: Binary },
];

const MATRIX_OPTIONS = [
  { value: YCbCrMatrix.BT601, label: 'BT.601 (SD)' },
  { value: YCbCrMatrix.BT709, label: 'BT.709 (HD)' },
  { value: YCbCrMatrix.FCC, label: 'FCC' },
  { value: YCbCrMatrix.SMPTE240M, label: 'SMPTE 240M' },
];

export function LibAegisubToolsModal({ isOpen, onClose }: LibAegisubToolsModalProps) {
  const [tab, setTab] = useState<ToolTab>('wrap');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Wrap state
  const [wrapInput, setWrapInput] = useState(
    '{\\an2}Agar tum is line ko balanced tareeke se todna chahte ho to DP wrap sabse best result deta hai.'
  );
  const [wrapMax, setWrapMax] = useState(42);
  const [wrapMode, setWrapMode] = useState<WrapMode>(WrapMode.Balanced);

  // Color state
  const [colorInput, setColorInput] = useState('&H00FF88&');
  const [srcMat, setSrcMat] = useState<YCbCrMatrix>(YCbCrMatrix.BT601);
  const [srcRange, setSrcRange] = useState<YCbCrRange>(YCbCrRange.TV);
  const [dstMat, setDstMat] = useState<YCbCrMatrix>(YCbCrMatrix.BT709);
  const [dstRange, setDstRange] = useState<YCbCrRange>(YCbCrRange.TV);

  // VFR / SMPTE state
  const [vfrText, setVfrText] = useState('# timecode format v1\nAssume 23.976\n0,100,29.97');
  const [useCfrDrop, setUseCfrDrop] = useState(false);
  const [cfrFps, setCfrFps] = useState('29.97');
  const [timeInput, setTimeInput] = useState('0:01:00.00');

  // Keyframe state
  const [kfInput, setKfInput] = useState('#options: cabac=1\nin:0 out:0 type:I\nin:1 out:1 type:P\nin:2 out:2 type:B\nin:3 out:3 type:I');

  // Kana state
  const [srcSyls, setSrcSyls] = useState('ko no se kai wo');
  const [dstText, setDstText] = useState('この世界を');
  const [kanaQuery, setKanaQuery] = useState('しゃ');

  // UUEncode state
  const [uuMode, setUuMode] = useState<'encode' | 'decode'>('encode');
  const [uuInput, setUuInput] = useState('SEROXSUB ASS Embedded Data');

  const wrapOutput = useMemo(
    () => wrapSubtitleTextDP(wrapInput, wrapMax, wrapMode),
    [wrapInput, wrapMax, wrapMode]
  );

  const wrapCpl = useMemo(
    () => maxLineLength(wrapOutput, CharCountFlag.IGNORE_BLOCKS),
    [wrapOutput]
  );

  const colorResult = useMemo(() => {
    const parsed = parseAgiColor(colorInput);
    if (!parsed) return null;
    const conv = new YCbCrConverter(srcMat, srcRange, dstMat, dstRange);
    const converted = conv.rgbToRgb(parsed);
    return { parsed, converted };
  }, [colorInput, srcMat, srcRange, dstMat, dstRange]);

  const vfrResult = useMemo(() => {
    try {
      const fr = useCfrDrop
        ? Framerate.fromFps(parseFloat(cfrFps) || 29.97, true)
        : Framerate.fromTimecodeText(vfrText);
      const ms = parseAssTimeMs(timeInput);
      const frame = fr.frameAtTime(ms);
      return {
        ok: true as const,
        fps: fr.fps(),
        ms,
        frame,
        smpte: fr.toSmpte(ms, useCfrDrop && fr.drop ? ';' : ':'),
        assTime: formatAssTimeMs(fr.timeAtFrame(frame), true),
      };
    } catch (e: any) {
      return { ok: false as const, error: e?.message || 'Invalid VFR/FPS' };
    }
  }, [useCfrDrop, cfrFps, vfrText, timeInput]);

  const kfResult = useMemo(() => {
    try {
      const parsed = parseKeyframes(kfInput);
      return {
        ok: true as const,
        format: parsed.format,
        keyframes: parsed.keyframes,
        serialized: serializeKeyframes(parsed.keyframes, 0),
      };
    } catch (e: any) {
      return { ok: false as const, error: e?.message || 'Unknown format' };
    }
  }, [kfInput]);

  const kanaResult = useMemo(() => {
    const syls = srcSyls.split(/\s+/).filter(Boolean);
    const match = autoMatchKaraoke(syls, dstText);
    const dstChars = Array.from(dstText);
    return {
      match,
      matchedSrc: syls.slice(0, match.sourceLength).join(' '),
      matchedDst: dstChars.slice(0, match.destinationLength).join(''),
      toRomaji: kanaToRomaji(kanaQuery),
      toKana: romajiToKana(kanaQuery).map((p) => p.kana),
    };
  }, [srcSyls, dstText, kanaQuery]);

  const uuOutput = useMemo(() => {
    try {
      if (uuMode === 'encode') {
        const bytes = new TextEncoder().encode(uuInput);
        return assUuEncode(bytes, true);
      }
      const bytes = assUuDecode(uuInput);
      return new TextDecoder().decode(bytes);
    } catch (e: any) {
      return `Error: ${e?.message || 'Conversion failed'}`;
    }
  }, [uuMode, uuInput]);

  if (!isOpen) return null;

  const copyText = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1400);
    } catch {
      // ignore
    }
  };

  return (
    <div
      className="fixed inset-0 z-[190] bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[88dvh] bg-[#090c12] border border-white/10 rounded-2xl shadow-2xl overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 py-3 bg-[#101727] border-b border-white/[0.08] flex items-center justify-between shrink-0">
          <div>
            <h2 className="text-sm font-bold text-white">libaegisub Tools Suite</h2>
            <p className="text-[11px] text-zinc-400">
              DP Wrap • YCbCr Color • VFR/SMPTE • Keyframes • Kana Matcher • ASS UUEncode
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="px-3 py-2 bg-[#0b0e14] border-b border-white/[0.06] flex items-center gap-1.5 overflow-x-auto shrink-0">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 shrink-0 border cursor-pointer ${
                tab === id
                  ? 'bg-cyan-500/20 text-cyan-200 border-cyan-400/40'
                  : 'bg-white/[0.03] text-zinc-400 border-white/10 hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="p-4 overflow-y-auto space-y-4 flex-1 text-xs">
          {tab === 'wrap' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-3">
                <label className="flex items-center gap-2 text-zinc-300">
                  Max chars:
                  <input
                    type="number"
                    min={12}
                    max={120}
                    value={wrapMax}
                    onChange={(e) => setWrapMax(Number(e.target.value) || 42)}
                    className="w-16 bg-black/40 border border-white/10 rounded-lg px-2 py-1 text-white font-mono"
                  />
                </label>
                <select
                  value={wrapMode}
                  onChange={(e) => setWrapMode(Number(e.target.value) as WrapMode)}
                  className="bg-black/40 border border-white/10 rounded-lg px-2.5 py-1 text-white"
                >
                  <option value={WrapMode.Balanced}>Balanced (DP)</option>
                  <option value={WrapMode.BalancedFirstLonger}>First Line Longer</option>
                  <option value={WrapMode.BalancedLastLonger}>Last Line Longer</option>
                  <option value={WrapMode.Greedy}>Greedy</option>
                </select>
                <span className="font-mono text-cyan-300">Max Line CPL: {wrapCpl}</span>
              </div>
              <textarea
                value={wrapInput}
                onChange={(e) => setWrapInput(e.target.value)}
                rows={3}
                className="w-full bg-black/40 border border-white/10 rounded-xl p-2.5 font-mono text-zinc-100 outline-none focus:border-cyan-400/50"
              />
              <div className="bg-black/40 border border-white/10 rounded-xl p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10.5px] font-bold uppercase tracking-wider text-zinc-400">
                    Output
                  </span>
                  <button
                    type="button"
                    onClick={() => copyText('wrap', wrapOutput)}
                    className="px-2 py-1 rounded bg-white/10 hover:bg-white/15 text-zinc-200 flex items-center gap-1 cursor-pointer"
                  >
                    {copiedKey === 'wrap' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    Copy
                  </button>
                </div>
                <pre className="font-mono text-cyan-200 whitespace-pre-wrap break-words">{wrapOutput}</pre>
              </div>
            </div>
          )}

          {tab === 'color' && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  value={colorInput}
                  onChange={(e) => setColorInput(e.target.value)}
                  placeholder="&HBBGGRR&, #RRGGBB, rgb(...)"
                  className="bg-black/40 border border-white/10 rounded-lg px-2.5 py-1.5 font-mono text-white"
                />
                <div className="flex items-center gap-1.5">
                  <select
                    value={srcMat}
                    onChange={(e) => setSrcMat(Number(e.target.value) as YCbCrMatrix)}
                    className="flex-1 bg-black/40 border border-white/10 rounded-lg px-2 py-1.5 text-white"
                  >
                    {MATRIX_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>From {o.label}</option>
                    ))}
                  </select>
                  <select
                    value={srcRange}
                    onChange={(e) => setSrcRange(Number(e.target.value) as YCbCrRange)}
                    className="bg-black/40 border border-white/10 rounded-lg px-2 py-1.5 text-white"
                  >
                    <option value={YCbCrRange.TV}>TV</option>
                    <option value={YCbCrRange.PC}>PC</option>
                  </select>
                </div>
                <div className="flex items-center gap-1.5">
                  <select
                    value={dstMat}
                    onChange={(e) => setDstMat(Number(e.target.value) as YCbCrMatrix)}
                    className="flex-1 bg-black/40 border border-white/10 rounded-lg px-2 py-1.5 text-white"
                  >
                    {MATRIX_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>To {o.label}</option>
                    ))}
                  </select>
                  <select
                    value={dstRange}
                    onChange={(e) => setDstRange(Number(e.target.value) as YCbCrRange)}
                    className="bg-black/40 border border-white/10 rounded-lg px-2 py-1.5 text-white"
                  >
                    <option value={YCbCrRange.TV}>TV</option>
                    <option value={YCbCrRange.PC}>PC</option>
                  </select>
                </div>
              </div>

              {!colorResult ? (
                <div className="flex items-center gap-2 text-rose-300 bg-rose-500/10 border border-rose-500/30 rounded-xl p-3">
                  <AlertTriangle className="w-4 h-4" />
                  Valid color format daalo: `#RRGGBB`, `#RGB`, `rgb(r,g,b)`, `&HBBGGRR&`, `&HAABBGGRR`, ya SSA decimal.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="bg-black/40 border border-white/10 rounded-xl p-3 space-y-2">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="w-9 h-9 rounded-lg border border-white/20 shrink-0"
                        style={{ backgroundColor: formatAgiColor(colorResult.parsed, 'hex') }}
                      />
                      <span className="font-bold text-white">Source Color</span>
                    </div>
                    <div className="font-mono text-zinc-300 space-y-0.5">
                      <div>HEX: {formatAgiColor(colorResult.parsed, 'hex')}</div>
                      <div>RGB: {formatAgiColor(colorResult.parsed, 'rgb')}</div>
                      <div>ASS Tag: {formatAgiColor(colorResult.parsed, 'ass_override')}</div>
                      <div>ASS Style: {formatAgiColor(colorResult.parsed, 'ass_style')}</div>
                      <div>SSA Int: {formatAgiColor(colorResult.parsed, 'ssa')}</div>
                    </div>
                  </div>
                  <div className="bg-black/40 border border-cyan-400/25 rounded-xl p-3 space-y-2">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="w-9 h-9 rounded-lg border border-white/20 shrink-0"
                        style={{ backgroundColor: formatAgiColor(colorResult.converted, 'hex') }}
                      />
                      <span className="font-bold text-cyan-200">Converted Color</span>
                    </div>
                    <div className="font-mono text-cyan-100 space-y-0.5">
                      <div>HEX: {formatAgiColor(colorResult.converted, 'hex')}</div>
                      <div>RGB: {formatAgiColor(colorResult.converted, 'rgb')}</div>
                      <div>ASS Tag: {formatAgiColor(colorResult.converted, 'ass_override')}</div>
                      <div>ASS Style: {formatAgiColor(colorResult.converted, 'ass_style')}</div>
                      <div>SSA Int: {formatAgiColor(colorResult.converted, 'ssa')}</div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === 'vfr' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-3">
                <label className="flex items-center gap-1.5 text-zinc-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={useCfrDrop}
                    onChange={(e) => setUseCfrDrop(e.target.checked)}
                  />
                  CFR Drop-Frame Mode
                </label>
                {useCfrDrop && (
                  <input
                    value={cfrFps}
                    onChange={(e) => setCfrFps(e.target.value)}
                    className="w-24 bg-black/40 border border-white/10 rounded-lg px-2 py-1 font-mono text-white"
                  />
                )}
                <label className="flex items-center gap-2 text-zinc-300">
                  ASS Time:
                  <input
                    value={timeInput}
                    onChange={(e) => setTimeInput(e.target.value)}
                    className="w-28 bg-black/40 border border-white/10 rounded-lg px-2 py-1 font-mono text-white"
                  />
                </label>
              </div>
              {!useCfrDrop && (
                <textarea
                  value={vfrText}
                  onChange={(e) => setVfrText(e.target.value)}
                  rows={5}
                  placeholder="# timecode format v1 ya v2 paste karein"
                  className="w-full bg-black/40 border border-white/10 rounded-xl p-2.5 font-mono text-zinc-100 outline-none focus:border-cyan-400/50"
                />
              )}
              {vfrResult.ok ? (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono">
                  <div className="bg-black/40 border border-white/10 rounded-xl p-2.5">
                    <div className="text-[10px] text-zinc-500">Avg FPS</div>
                    <div className="text-cyan-300 font-bold">{vfrResult.fps.toFixed(3)}</div>
                  </div>
                  <div className="bg-black/40 border border-white/10 rounded-xl p-2.5">
                    <div className="text-[10px] text-zinc-500">Frame #</div>
                    <div className="text-white font-bold">{vfrResult.frame}</div>
                  </div>
                  <div className="bg-black/40 border border-white/10 rounded-xl p-2.5">
                    <div className="text-[10px] text-zinc-500">SMPTE</div>
                    <div className="text-emerald-300 font-bold">{vfrResult.smpte}</div>
                  </div>
                  <div className="bg-black/40 border border-white/10 rounded-xl p-2.5">
                    <div className="text-[10px] text-zinc-500">Frame Start</div>
                    <div className="text-amber-300 font-bold">{vfrResult.assTime}</div>
                  </div>
                </div>
              ) : (
                <div className="text-rose-300 bg-rose-500/10 border border-rose-500/30 rounded-xl p-3">
                  {vfrResult.error}
                </div>
              )}
            </div>
          )}

          {tab === 'keyframe' && (
            <div className="space-y-3">
              <textarea
                value={kfInput}
                onChange={(e) => setKfInput(e.target.value)}
                rows={5}
                placeholder="Paste Aegisub v1, x264, XviD/FFmpeg 2-pass, or DivX map..."
                className="w-full bg-black/40 border border-white/10 rounded-xl p-2.5 font-mono text-zinc-100 outline-none focus:border-cyan-400/50"
              />
              {kfResult.ok ? (
                <div className="bg-black/40 border border-white/10 rounded-xl p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-emerald-300 font-semibold">
                      Detected: {kfResult.format} • {kfResult.keyframes.length} keyframes
                    </span>
                    <button
                      type="button"
                      onClick={() => copyText('kf', kfResult.serialized)}
                      className="px-2 py-1 rounded bg-white/10 hover:bg-white/15 text-zinc-200 flex items-center gap-1 cursor-pointer"
                    >
                      {copiedKey === 'kf' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                      Copy v1
                    </button>
                  </div>
                  <pre className="font-mono text-cyan-200 max-h-36 overflow-y-auto">{kfResult.serialized}</pre>
                </div>
              ) : (
                <div className="text-rose-300 bg-rose-500/10 border border-rose-500/30 rounded-xl p-3">
                  {kfResult.error}
                </div>
              )}
            </div>
          )}

          {tab === 'kana' && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <label className="space-y-1 text-zinc-300">
                  Source syllables (space-separated)
                  <input
                    value={srcSyls}
                    onChange={(e) => setSrcSyls(e.target.value)}
                    className="w-full bg-black/40 border border-white/10 rounded-lg px-2.5 py-1.5 font-mono text-white"
                  />
                </label>
                <label className="space-y-1 text-zinc-300">
                  Destination Japanese text
                  <input
                    value={dstText}
                    onChange={(e) => setDstText(e.target.value)}
                    className="w-full bg-black/40 border border-white/10 rounded-lg px-2.5 py-1.5 font-mono text-white"
                  />
                </label>
              </div>
              <div className="bg-black/40 border border-white/10 rounded-xl p-3 font-mono text-cyan-200">
                Match: <span className="text-white font-bold">{kanaResult.matchedSrc || '—'}</span> →{' '}
                <span className="text-emerald-300 font-bold">{kanaResult.matchedDst || '—'}</span>{' '}
                <span className="text-zinc-400">
                  (src={kanaResult.match.sourceLength}, dst={kanaResult.match.destinationLength})
                </span>
              </div>
              <div className="bg-black/40 border border-white/10 rounded-xl p-3 space-y-2">
                <label className="flex items-center gap-2 text-zinc-300">
                  Lookup Kana / Romaji:
                  <input
                    value={kanaQuery}
                    onChange={(e) => setKanaQuery(e.target.value)}
                    className="w-32 bg-black/50 border border-white/10 rounded-lg px-2 py-1 font-mono text-white"
                  />
                </label>
                <div className="font-mono text-zinc-300">
                  Kana→Romaji: {kanaResult.toRomaji.join(', ') || '—'} • Romaji→Kana:{' '}
                  {kanaResult.toKana.join(', ') || '—'}
                </div>
              </div>
            </div>
          )}

          {tab === 'uuencode' && (
            <div className="space-y-3">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setUuMode('encode')}
                  className={`px-3 py-1 rounded-lg font-semibold border cursor-pointer ${
                    uuMode === 'encode'
                      ? 'bg-cyan-500/20 text-cyan-200 border-cyan-400/40'
                      : 'bg-white/[0.04] text-zinc-400 border-white/10'
                  }`}
                >
                  Encode
                </button>
                <button
                  type="button"
                  onClick={() => setUuMode('decode')}
                  className={`px-3 py-1 rounded-lg font-semibold border cursor-pointer ${
                    uuMode === 'decode'
                      ? 'bg-cyan-500/20 text-cyan-200 border-cyan-400/40'
                      : 'bg-white/[0.04] text-zinc-400 border-white/10'
                  }`}
                >
                  Decode
                </button>
              </div>
              <textarea
                value={uuInput}
                onChange={(e) => setUuInput(e.target.value)}
                rows={4}
                className="w-full bg-black/40 border border-white/10 rounded-xl p-2.5 font-mono text-zinc-100 outline-none focus:border-cyan-400/50"
              />
              <div className="bg-black/40 border border-white/10 rounded-xl p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10.5px] font-bold uppercase tracking-wider text-zinc-400">
                    Result
                  </span>
                  <button
                    type="button"
                    onClick={() => copyText('uu', uuOutput)}
                    className="px-2 py-1 rounded bg-white/10 hover:bg-white/15 text-zinc-200 flex items-center gap-1 cursor-pointer"
                  >
                    {copiedKey === 'uu' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    Copy
                  </button>
                </div>
                <pre className="font-mono text-cyan-200 whitespace-pre-wrap break-all">{uuOutput}</pre>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
