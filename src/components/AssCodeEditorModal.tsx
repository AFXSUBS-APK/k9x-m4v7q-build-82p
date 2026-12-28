import React, { useMemo, useRef, useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  Code2,
  Check,
  Search,
  Replace,
  Copy,
  Download,
  AlertTriangle,
  CheckCircle2,
  WrapText,
  Sparkles,
  Wrench
} from 'lucide-react';
import { parseASS, ASSStyle, Subtitle } from '../lib/subtitleUtils';
import {
  tokenizeDialogueBody,
  markDrawings,
  syntaxHighlightDialogue,
  DialogueSyntaxStyle,
  getAssCalltip,
  maxLineLength,
  CharCountFlag,
  findAllTagless,
  replaceAllTagless,
} from '../lib/libaegisubAss';
import { LibAegisubToolsModal } from './LibAegisubToolsModal';

interface AssCodeEditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialContent: string;
  projectName?: string;
  onApply: (parsed: {
    header?: string;
    styles?: string;
    playResX?: number;
    playResY?: number;
    layoutResX?: number;
    layoutResY?: number;
    wrapStyle?: number;
    stylesList?: ASSStyle[];
    subtitles?: Subtitle[];
  }) => void;
}

interface ValidationIssue {
  line: number;
  message: string;
  severity: 'error' | 'warn';
}

const SNIPPETS = [
  { label: '\\pos', code: '{\\pos(640,360)}' },
  { label: '\\move', code: '{\\move(200,600,640,600)}' },
  { label: '\\fad', code: '{\\fad(200,200)}' },
  { label: '\\an8', code: '{\\an8}' },
  { label: '\\bord', code: '{\\bord3\\blur1.5}' },
  { label: '\\clip', code: '{\\clip(100,100,1180,620)}' },
  { label: '\\t scale', code: '{\\t(0,300,\\fscx115\\fscy115)}' },
  { label: '\\k', code: '{\\kf40}' },
  { label: '\\c cyan', code: '{\\c&HFFFF00&}' },
  { label: '\\frz', code: '{\\frz-10}' },
];

function renderHighlightedLine(line: string): React.ReactNode {
  if (!line) return '\u00A0';
  const trimmed = line.trim();

  // Comments
  if (trimmed.startsWith(';')) {
    return <span className="text-zinc-500 italic">{line}</span>;
  }
  // Section headers [Script Info], [V4+ Styles], [Events]
  if (/^\[[^\]]+\]$/.test(trimmed)) {
    return <span className="text-amber-300 font-bold">{line}</span>;
  }
  // Format / Style / Key: Value
  if (trimmed.startsWith('Format:')) {
    return (
      <>
        <span className="text-purple-300 font-semibold">Format:</span>
        <span className="text-zinc-400">{line.slice(line.indexOf('Format:') + 7)}</span>
      </>
    );
  }
  if (trimmed.startsWith('Style:')) {
    const colon = line.indexOf(':');
    return (
      <>
        <span className="text-pink-300 font-semibold">{line.slice(0, colon + 1)}</span>
        <span className="text-zinc-200">{line.slice(colon + 1)}</span>
      </>
    );
  }
  if (trimmed.startsWith('Dialogue:') || trimmed.startsWith('Comment:')) {
    const isComment = trimmed.startsWith('Comment:');
    const colon = line.indexOf(':');
    const prefix = line.slice(0, colon + 1);
    const rest = line.slice(colon + 1);

    // Split text body from metadata (9 commas before Dialogue text in ASS)
    let commaCount = 0;
    let textStart = -1;
    for (let i = 0; i < rest.length; i++) {
      if (rest[i] === ',') {
        commaCount++;
        if (commaCount === 9) {
          textStart = i + 1;
          break;
        }
      }
    }

    const meta = textStart >= 0 ? rest.slice(0, textStart) : rest;
    const textPart = textStart >= 0 ? rest.slice(textStart) : '';

    // Highlight timestamps in metadata
    const metaNodes = meta.split(/(\d+:\d{2}:\d{2}\.\d{2})/g).map((seg, i) =>
      /^\d+:\d{2}:\d{2}\.\d{2}$/.test(seg) ? (
        <span key={`m-${i}`} className="text-emerald-300">
          {seg}
        </span>
      ) : (
        <span key={`m-${i}`} className="text-zinc-400">
          {seg}
        </span>
      )
    );

    // Exact libaegisub dialogue lexer + drawing detector + syntax highlighter
    const lexTokens = markDrawings(textPart, tokenizeDialogueBody(textPart));
    const styledRanges = syntaxHighlightDialogue(textPart, lexTokens);
    const textNodes = styledRanges.map((r, i) => {
      const seg = textPart.slice(r.start, r.start + r.length);
      let cls = isComment ? 'text-zinc-500' : 'text-zinc-100';
      switch (r.style) {
        case DialogueSyntaxStyle.OVERRIDE:
          cls = 'text-sky-400 font-semibold';
          break;
        case DialogueSyntaxStyle.TAG:
          cls = 'text-cyan-300 font-semibold';
          break;
        case DialogueSyntaxStyle.PARAMETER:
          cls = 'text-amber-200';
          break;
        case DialogueSyntaxStyle.PUNCTUATION:
          cls = 'text-zinc-400';
          break;
        case DialogueSyntaxStyle.LINE_BREAK:
          cls = 'text-amber-400 font-bold';
          break;
        case DialogueSyntaxStyle.DRAWING:
          cls = 'text-fuchsia-300/80';
          break;
        case DialogueSyntaxStyle.ERROR:
          cls = 'text-rose-400 font-bold underline';
          break;
        case DialogueSyntaxStyle.COMMENT:
          cls = 'text-zinc-500 italic';
          break;
        default:
          break;
      }
      return (
        <span key={`t-${i}`} className={cls}>
          {seg}
        </span>
      );
    });

    return (
      <>
        <span className={isComment ? 'text-zinc-500 font-semibold' : 'text-sky-300 font-semibold'}>
          {prefix}
        </span>
        {metaNodes}
        {textNodes}
      </>
    );
  }

  // Generic Key: Value in [Script Info]
  const colonIdx = line.indexOf(':');
  if (colonIdx > 0 && colonIdx < 28 && !trimmed.startsWith('{')) {
    return (
      <>
        <span className="text-violet-300">{line.slice(0, colonIdx + 1)}</span>
        <span className="text-zinc-200">{line.slice(colonIdx + 1)}</span>
      </>
    );
  }

  return <span className="text-zinc-200">{line}</span>;
}

function validateAssScript(content: string): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const lines = content.split(/\r?\n/);

  lines.forEach((line, idx) => {
    const lineNum = idx + 1;
    const trimmed = line.trim();
    if (!trimmed.startsWith('Dialogue:') && !trimmed.startsWith('Comment:')) return;

    const opens = (line.match(/\{/g) || []).length;
    const closes = (line.match(/\}/g) || []).length;
    if (opens !== closes) {
      issues.push({
        line: lineNum,
        message: `Unmatched brace ({=${opens}, }=${closes})`,
        severity: 'error',
      });
    }

    const parts = line.slice(line.indexOf(':') + 1).split(',');
    if (parts.length < 10) {
      issues.push({
        line: lineNum,
        message: `Expected 10 ASS fields, found ${parts.length}`,
        severity: 'error',
      });
    } else {
      const startTs = parts[1].trim();
      const endTs = parts[2].trim();
      const tsRe = /^\d+:\d{2}:\d{2}\.\d{2}$/;
      if (!tsRe.test(startTs) || !tsRe.test(endTs)) {
        issues.push({
          line: lineNum,
          message: `Invalid timestamp (${startTs} → ${endTs})`,
          severity: 'warn',
        });
      }
    }
  });

  return issues;
}

export function AssCodeEditorModal({
  isOpen,
  onClose,
  initialContent,
  projectName = 'script.ass',
  onApply,
}: AssCodeEditorModalProps) {
  const [content, setContent] = useState(initialContent);
  const [wrap, setWrap] = useState(false);
  const [findQuery, setFindQuery] = useState('');
  const [replaceQuery, setReplaceQuery] = useState('');
  const [showFind, setShowFind] = useState(false);
  const [taglessFind, setTaglessFind] = useState(true);
  const [showToolsModal, setShowToolsModal] = useState(false);
  const [copied, setCopied] = useState(false);
  const [applyError, setApplyError] = useState<string | null>(null);
  const [cursorLine, setCursorLine] = useState(1);
  const [cursorCol, setCursorCol] = useState(0);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const highlightRef = useRef<HTMLDivElement | null>(null);
  const gutterRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      setContent(initialContent);
      setApplyError(null);
      setCursorLine(1);
      setCursorCol(0);
    }
  }, [isOpen, initialContent]);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  const lines = useMemo(() => content.split('\n'), [content]);
  const issues = useMemo(() => validateAssScript(content), [content]);
  const errorCount = useMemo(() => issues.filter((i) => i.severity === 'error').length, [issues]);

  const activeLineInfo = useMemo(() => {
    const rawLine = lines[cursorLine - 1] ?? '';
    const trimmed = rawLine.trimStart();
    if (!trimmed.startsWith('Dialogue:') && !trimmed.startsWith('Comment:')) {
      return { body: '', bodyOffset: -1, cpl: 0, calltip: null };
    }
    const colon = rawLine.indexOf(':');
    let commas = 0;
    let bodyOffset = -1;
    for (let i = colon + 1; i < rawLine.length; i++) {
      if (rawLine[i] === ',') {
        commas++;
        if (commas === 9) {
          bodyOffset = i + 1;
          break;
        }
      }
    }
    if (bodyOffset < 0) return { body: '', bodyOffset: -1, cpl: 0, calltip: null };
    const body = rawLine.slice(bodyOffset);
    const cpl = maxLineLength(body, CharCountFlag.IGNORE_BLOCKS);
    const calltip = cursorCol >= bodyOffset ? getAssCalltip(body, cursorCol - bodyOffset) : null;
    return { body, bodyOffset, cpl, calltip };
  }, [lines, cursorLine, cursorCol]);

  const matchCount = useMemo(() => {
    if (!findQuery) return 0;
    if (taglessFind) {
      let total = 0;
      for (const ln of lines) {
        const trimmed = ln.trimStart();
        let body = ln;
        if (trimmed.startsWith('Dialogue:') || trimmed.startsWith('Comment:')) {
          const colon = ln.indexOf(':');
          let commas = 0;
          for (let i = colon + 1; i < ln.length; i++) {
            if (ln[i] === ',') {
              commas++;
              if (commas === 9) {
                body = ln.slice(i + 1);
                break;
              }
            }
          }
        }
        total += findAllTagless(body, findQuery).length;
      }
      return total;
    }
    const escaped = findQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return (content.match(new RegExp(escaped, 'gi')) || []).length;
  }, [content, lines, findQuery, taglessFind]);

  if (!isOpen) return null;

  const syncScroll = () => {
    const ta = textareaRef.current;
    if (!ta) return;
    if (highlightRef.current) {
      highlightRef.current.scrollTop = ta.scrollTop;
      highlightRef.current.scrollLeft = ta.scrollLeft;
    }
    if (gutterRef.current) {
      gutterRef.current.scrollTop = ta.scrollTop;
    }
  };

  const updateCursorLine = () => {
    const ta = textareaRef.current;
    if (!ta) return;
    const pos = ta.selectionStart || 0;
    const before = ta.value.slice(0, pos);
    const lastNl = before.lastIndexOf('\n');
    setCursorLine(before.split('\n').length);
    setCursorCol(pos - (lastNl + 1));
  };

  const insertSnippet = (snippet: string) => {
    const ta = textareaRef.current;
    if (!ta) return;
    const start = ta.selectionStart ?? content.length;
    const end = ta.selectionEnd ?? content.length;
    const next = content.slice(0, start) + snippet + content.slice(end);
    setContent(next);
    window.requestAnimationFrame(() => {
      ta.focus();
      ta.setSelectionRange(start + snippet.length, start + snippet.length);
      updateCursorLine();
    });
  };

  const jumpToLine = (lineNum: number) => {
    const ta = textareaRef.current;
    if (!ta) return;
    const targetLines = content.split('\n');
    let offset = 0;
    for (let i = 0; i < Math.min(lineNum - 1, targetLines.length); i++) {
      offset += targetLines[i].length + 1;
    }
    ta.focus();
    ta.setSelectionRange(offset, offset + (targetLines[lineNum - 1]?.length || 0));
    ta.scrollTop = Math.max(0, (lineNum - 5) * 22);
    syncScroll();
    setCursorLine(lineNum);
  };

  const handleReplaceAll = () => {
    if (!findQuery) return;
    if (taglessFind) {
      setContent((prev) => replaceAllTagless(prev, findQuery, replaceQuery).text);
      return;
    }
    const escaped = findQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    setContent((prev) => prev.replace(new RegExp(escaped, 'gi'), replaceQuery));
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  const handleDownload = () => {
    const base = projectName.replace(/\.[^.]+$/, '') || 'script';
    const blob = new Blob([content], { type: 'application/octet-stream' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${base}.ass`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleApply = () => {
    try {
      const parsed = parseASS(content);
      onApply(parsed);
      onClose();
    } catch (err: any) {
      setApplyError(err?.message || 'ASS parse error — syntax check karein.');
    }
  };

  if (typeof document === 'undefined') return null;

  return createPortal(
    <>
      <div className="fixed inset-0 z-[180] w-full h-[100dvh] bg-[#05070b] flex flex-col overflow-hidden overscroll-none">
        {/* Full-Width Page Header (PC & Mobile) */}
        <header className="shrink-0 afx-studio-header px-2.5 sm:px-6 py-2.5 sm:py-3 pt-[max(0.625rem,env(safe-area-inset-top))] pl-[max(0.625rem,env(safe-area-inset-left))] pr-[max(0.625rem,env(safe-area-inset-right))] flex items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 sm:w-10 sm:h-10 text-slate-300 hover:text-white rounded-xl hover:bg-white/[0.06] active:scale-95 transition-all cursor-pointer shrink-0 flex items-center justify-center"
              aria-label="Back"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="hidden sm:flex w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-400/30 items-center justify-center text-cyan-300 shrink-0">
              <Code2 className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-[13px] sm:text-base font-bold text-white truncate leading-tight">
                ASS Code Studio
              </h2>
              <p className="text-[10px] sm:text-[11px] font-mono text-slate-400 truncate tabular-nums">
                {lines.length}L • Ln {cursorLine}
                {activeLineInfo.bodyOffset >= 0 ? ` • CPL ${activeLineInfo.cpl}` : ''} •{' '}
                {issues.length === 0 ? 'OK' : `${issues.length} issue(s)`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <div className="hidden md:flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setShowFind((s) => !s)}
                className={`px-3 h-9 rounded-xl text-xs font-semibold border flex items-center gap-1.5 cursor-pointer transition-all ${
                  showFind
                    ? 'bg-cyan-500/20 text-cyan-200 border-cyan-400/40'
                    : 'bg-white/[0.04] text-zinc-300 border-white/10 hover:bg-white/[0.08]'
                }`}
              >
                <Search className="w-3.5 h-3.5" />
                <span>Find</span>
              </button>
              <button
                type="button"
                onClick={() => setShowToolsModal(true)}
                className="px-3 h-9 rounded-xl text-xs font-semibold border bg-white/[0.04] text-amber-200 border-amber-400/30 hover:bg-amber-500/15 flex items-center gap-1.5 cursor-pointer transition-all"
                title="libaegisub Tools (DP Wrap, YCbCr, VFR/SMPTE, Keyframes, Kana, UUEncode)"
              >
                <Wrench className="w-3.5 h-3.5" />
                <span>Tools</span>
              </button>
              <button
                type="button"
                onClick={() => setWrap((w) => !w)}
                className={`px-3 h-9 rounded-xl text-xs font-semibold border flex items-center gap-1.5 cursor-pointer transition-all ${
                  wrap
                    ? 'bg-purple-500/20 text-purple-200 border-purple-400/40'
                    : 'bg-white/[0.04] text-zinc-300 border-white/10 hover:bg-white/[0.08]'
                }`}
              >
                <WrapText className="w-3.5 h-3.5" />
                <span>{wrap ? 'Wrap ON' : 'Wrap OFF'}</span>
              </button>
              <button
                type="button"
                onClick={handleCopy}
                className="px-3 h-9 rounded-xl text-xs font-semibold bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-zinc-200 flex items-center gap-1.5 cursor-pointer transition-all"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
              <button
                type="button"
                onClick={handleDownload}
                className="px-3 h-9 rounded-xl text-xs font-semibold bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-zinc-200 flex items-center gap-1.5 cursor-pointer transition-all"
              >
                <Download className="w-3.5 h-3.5" />
                <span>.ASS</span>
              </button>
            </div>
            <button
              type="button"
              onClick={handleApply}
              className="px-3 sm:px-4 h-9 sm:h-10 rounded-xl text-xs sm:text-sm font-bold bg-emerald-500 hover:bg-emerald-400 text-zinc-950 flex items-center gap-1.5 cursor-pointer active:scale-95 transition-all whitespace-nowrap shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span className="sm:hidden">Apply</span>
              <span className="hidden sm:inline">Apply to Project</span>
            </button>
          </div>
        </header>

        {/* Mobile Quick Action Row */}
        <div className="md:hidden shrink-0 px-2.5 py-1.5 bg-[#090d16] border-b border-white/[0.06] flex items-center gap-1.5 overflow-x-auto scrollbar-none">
          <button
            type="button"
            onClick={() => setShowFind((s) => !s)}
            className={`px-2.5 h-8 rounded-lg text-[11px] font-semibold border flex items-center gap-1 shrink-0 cursor-pointer ${
              showFind
                ? 'bg-cyan-500/20 text-cyan-200 border-cyan-400/40'
                : 'bg-white/[0.04] text-zinc-300 border-white/10'
            }`}
          >
            <Search className="w-3.5 h-3.5" />
            <span>Find</span>
          </button>
          <button
            type="button"
            onClick={() => setShowToolsModal(true)}
            className="px-2.5 h-8 rounded-lg text-[11px] font-semibold border bg-white/[0.04] text-amber-200 border-amber-400/30 flex items-center gap-1 shrink-0 cursor-pointer"
          >
            <Wrench className="w-3.5 h-3.5" />
            <span>Tools</span>
          </button>
          <button
            type="button"
            onClick={() => setWrap((w) => !w)}
            className={`px-2.5 h-8 rounded-lg text-[11px] font-semibold border flex items-center gap-1 shrink-0 cursor-pointer ${
              wrap
                ? 'bg-purple-500/20 text-purple-200 border-purple-400/40'
                : 'bg-white/[0.04] text-zinc-300 border-white/10'
            }`}
          >
            <WrapText className="w-3.5 h-3.5" />
            <span>{wrap ? 'Wrap ON' : 'No Wrap'}</span>
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="px-2.5 h-8 rounded-lg text-[11px] font-semibold bg-white/[0.04] border border-white/10 text-zinc-200 flex items-center gap-1 shrink-0 cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="px-2.5 h-8 rounded-lg text-[11px] font-semibold bg-white/[0.04] border border-white/10 text-zinc-200 flex items-center gap-1 shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>.ASS</span>
          </button>
        </div>

        {/* Snippet Bar */}
        <div className="px-2.5 sm:px-6 py-2 bg-[#0a0f1a] border-b border-white/[0.06] flex items-center gap-1.5 overflow-x-auto scrollbar-none shrink-0">
          <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider shrink-0 mr-1">
            Insert Tag:
          </span>
          {SNIPPETS.map((s) => (
            <button
              key={s.label}
              type="button"
              onClick={() => insertSnippet(s.code)}
              className="px-2 py-1 rounded-md bg-white/[0.04] hover:bg-cyan-500/20 border border-white/[0.08] hover:border-cyan-400/35 text-[11px] font-mono text-cyan-300 shrink-0 cursor-pointer"
              title={s.code}
            >
              {s.label}
            </button>
          ))}
        </div>

        {/* Find / Replace Bar */}
        {showFind && (
          <div className="px-4 py-2 bg-[#101624] border-b border-white/[0.08] flex flex-wrap items-center gap-2 shrink-0">
            <input
              type="text"
              placeholder="Find text..."
              value={findQuery}
              onChange={(e) => setFindQuery(e.target.value)}
              className="bg-black/40 border border-white/10 rounded-lg px-2.5 py-1 text-xs font-mono text-white outline-none focus:border-cyan-400/50 w-44"
            />
            <input
              type="text"
              placeholder="Replace with..."
              value={replaceQuery}
              onChange={(e) => setReplaceQuery(e.target.value)}
              className="bg-black/40 border border-white/10 rounded-lg px-2.5 py-1 text-xs font-mono text-white outline-none focus:border-cyan-400/50 w-44"
            />
            <button
              type="button"
              onClick={() => setTaglessFind((t) => !t)}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold border cursor-pointer ${
                taglessFind
                  ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40'
                  : 'bg-white/[0.04] text-zinc-400 border-white/10'
              }`}
              title="Ignore {...} override tags while searching & keep inner tags on replace"
            >
              Tagless {taglessFind ? 'ON' : 'OFF'}
            </button>
            <button
              type="button"
              onClick={handleReplaceAll}
              disabled={!findQuery}
              className="px-3 py-1 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/35 text-xs font-semibold text-cyan-200 flex items-center gap-1 cursor-pointer disabled:opacity-40"
            >
              <Replace className="w-3 h-3" />
              <span>Replace All</span>
            </button>
            <span className="text-[11px] font-mono text-zinc-400">
              {findQuery ? `${matchCount} match(es)` : ''}
            </span>
          </div>
        )}

        {/* Live ASS Override Tag Calltip Bar */}
        {activeLineInfo.calltip && (
          <div className="px-4 py-1.5 bg-cyan-950/50 border-b border-cyan-400/20 text-[11px] font-mono flex items-center gap-2 shrink-0">
            <span className="text-[10px] uppercase tracking-wider text-cyan-400 font-bold">Tag Hint</span>
            <span className="text-zinc-300">
              {activeLineInfo.calltip.text.slice(0, activeLineInfo.calltip.highlightStart)}
              <span className="text-cyan-200 font-bold bg-cyan-500/25 px-0.5 rounded">
                {activeLineInfo.calltip.text.slice(
                  activeLineInfo.calltip.highlightStart,
                  activeLineInfo.calltip.highlightEnd
                )}
              </span>
              {activeLineInfo.calltip.text.slice(activeLineInfo.calltip.highlightEnd)}
            </span>
          </div>
        )}

        {applyError && (
          <div className="px-4 py-2 bg-rose-500/15 border-b border-rose-500/30 text-xs text-rose-200 flex items-center gap-2 shrink-0">
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{applyError}</span>
          </div>
        )}

        {/* Code Area: Line Number Gutter + Highlight Layer + Transparent Textarea */}
        <div className="flex-1 min-h-0 flex overflow-hidden bg-[#05080f] relative">
          <div
            ref={gutterRef}
            className="w-12 sm:w-14 bg-[#090d17] border-r border-white/[0.06] py-3 px-2 text-right font-mono text-[11px] leading-[22px] text-zinc-600 select-none overflow-hidden shrink-0"
          >
            {lines.map((_, idx) => {
              const lineNum = idx + 1;
              const hasIssue = issues.some((it) => it.line === lineNum);
              return (
                <div
                  key={lineNum}
                  onClick={() => jumpToLine(lineNum)}
                  className={`cursor-pointer ${
                    hasIssue
                      ? 'text-rose-400 font-bold'
                      : lineNum === cursorLine
                      ? 'text-cyan-300'
                      : ''
                  }`}
                >
                  {lineNum}
                </div>
              );
            })}
          </div>

          <div className="flex-1 relative overflow-hidden">
            {/* Syntax-highlighted mirror layer */}
            <div
              ref={highlightRef}
              aria-hidden="true"
              className={`absolute inset-0 p-3 font-mono text-[12px] leading-[22px] pointer-events-none overflow-hidden ${
                wrap ? 'whitespace-pre-wrap break-words' : 'whitespace-pre'
              }`}
            >
              {lines.map((ln, idx) => (
                <div key={idx} className={idx + 1 === cursorLine ? 'bg-white/[0.03]' : ''}>
                  {renderHighlightedLine(ln)}
                </div>
              ))}
            </div>

            {/* Interactive input layer */}
            <textarea
              ref={textareaRef}
              value={content}
              onChange={(e) => {
                setContent(e.target.value);
                updateCursorLine();
              }}
              onScroll={syncScroll}
              onClick={updateCursorLine}
              onKeyUp={updateCursorLine}
              spellCheck={false}
              autoCapitalize="off"
              autoCorrect="off"
              className={`absolute inset-0 w-full h-full p-3 font-mono text-[12px] leading-[22px] bg-transparent text-transparent caret-cyan-300 selection:bg-cyan-500/30 outline-none resize-none overflow-auto ${
                wrap ? 'whitespace-pre-wrap break-words' : 'whitespace-pre'
              }`}
            />
          </div>
        </div>

        {/* Validator Status Bar */}
        <footer className="px-3 sm:px-6 py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] bg-[#090c12] border-t border-white/[0.08] flex items-center justify-between gap-2 overflow-x-auto shrink-0">
          {issues.length === 0 ? (
            <div className="flex items-center gap-1.5 text-[11px] text-emerald-400 shrink-0">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Koi syntax error nahi mila.</span>
            </div>
          ) : (
            <div className="flex items-center gap-2 overflow-x-auto">
              <span className="text-[11px] font-semibold text-amber-300 shrink-0">
                {errorCount} error / {issues.length - errorCount} warn:
              </span>
              {issues.slice(0, 5).map((issue, i) => (
                <button
                  key={`${issue.line}-${i}`}
                  type="button"
                  onClick={() => jumpToLine(issue.line)}
                  className="px-2 py-0.5 rounded bg-rose-500/15 border border-rose-500/30 text-[10.5px] font-mono text-rose-200 hover:bg-rose-500/25 shrink-0 cursor-pointer"
                >
                  Ln {issue.line}: {issue.message}
                </button>
              ))}
            </div>
          )}
          <span className="text-[10px] font-mono text-zinc-500 shrink-0">UTF-8 • ASS v4+</span>
        </footer>
      </div>

      <LibAegisubToolsModal isOpen={showToolsModal} onClose={() => setShowToolsModal(false)} />
    </>,
    document.body
  );
}
