import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Check,
  CheckCircle2,
  Loader2,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import { Subtitle } from '../lib/subtitleUtils';
import { getAegisubIcon } from '../lib/aegisubIcons';
import {
  AegisubSpellCheckerInstance,
  SpellCheckerFactory,
  SpellIssue,
  replaceAllWordOccurrences,
  replaceWordAtOffset,
  resetCustomDictionary,
  scanSubtitlesForSpelling,
} from '../lib/aegisubSpellchecker';

interface SpellcheckerPanelProps {
  subtitles: Subtitle[];
  onApplySubtitles: (nextSubs: Subtitle[], summary: string) => void;
  onJumpToSubtitle?: (index: number) => void;
  onFlash: (type: 'ok' | 'err', text: string) => void;
}

function formatTimeShort(seconds: number): string {
  const s = Math.max(0, seconds || 0);
  const mins = Math.floor(s / 60);
  const secs = Math.floor(s % 60);
  const cs = Math.floor((s % 1) * 100);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
}

export function SpellcheckerPanel({
  subtitles,
  onApplySubtitles,
  onJumpToSubtitle,
  onFlash,
}: SpellcheckerPanelProps) {
  const [checker, setChecker] = useState<AegisubSpellCheckerInstance | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [dictVersion, setDictVersion] = useState(0);

  const [ignoreAllCaps, setIgnoreAllCaps] = useState(true);
  const [allowHinglish, setAllowHinglish] = useState(true);
  const [ignoredWords, setIgnoredWords] = useState<Set<string>>(() => new Set());
  const [ignoredIds, setIgnoredIds] = useState<Set<string>>(() => new Set());
  const [searchQuery, setSearchQuery] = useState('');

  const [selectedIssueId, setSelectedIssueId] = useState<string | null>(null);
  const [replacement, setReplacement] = useState('');
  const [showDictionary, setShowDictionary] = useState(false);
  const [newDictWord, setNewDictWord] = useState('');
  const [dictSearch, setDictSearch] = useState('');

  const loadEngine = () => {
    setLoading(true);
    setLoadError(null);
    SpellCheckerFactory.getSpellChecker()
      .then((instance) => {
        setChecker(instance);
        setLoading(false);
      })
      .catch((err) => {
        setLoadError(err instanceof Error ? err.message : 'Unable to initialize spellchecker');
        setLoading(false);
      });
  };

  useEffect(() => {
    loadEngine();
  }, []);

  const allIssues = useMemo(() => {
    if (!checker) return [] as SpellIssue[];
    return scanSubtitlesForSpelling(subtitles, checker, {
      ignoreAllCaps,
      ignoreNumbers: true,
      allowHinglish,
      ignoredWords,
    }).filter((issue) => !ignoredIds.has(issue.id));
    // dictVersion forces rescan after custom dictionary changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [checker, subtitles, ignoreAllCaps, allowHinglish, ignoredWords, ignoredIds, dictVersion]);

  const filteredIssues = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return allIssues;
    return allIssues.filter(
      (issue) =>
        issue.word.toLowerCase().includes(q) ||
        String(issue.lineNumber).includes(q) ||
        issue.contextBefore.toLowerCase().includes(q) ||
        issue.contextAfter.toLowerCase().includes(q)
    );
  }, [allIssues, searchQuery]);

  const activeIssue = useMemo(() => {
    if (filteredIssues.length === 0) return null;
    return filteredIssues.find((i) => i.id === selectedIssueId) || filteredIssues[0];
  }, [filteredIssues, selectedIssueId]);

  const suggestions = useMemo(() => {
    if (!checker || !activeIssue) return [];
    return checker.getSuggestions(activeIssue.word);
  }, [checker, activeIssue]);

  useEffect(() => {
    if (activeIssue) {
      setSelectedIssueId(activeIssue.id);
      setReplacement(suggestions[0] || activeIssue.word);
    } else {
      setReplacement('');
    }
    // Only reset replacement input when the selected issue ID changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeIssue?.id]);

  const uniqueMisspelledCount = useMemo(
    () => new Set(allIssues.map((i) => i.word.toLowerCase())).size,
    [allIssues]
  );

  const customWords = useMemo(() => {
    if (!checker) return [];
    const list = checker.getCustomWordsList();
    const q = dictSearch.trim().toLowerCase();
    return q ? list.filter((w) => w.toLowerCase().includes(q)) : list;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [checker, dictVersion, dictSearch]);

  const handleReplace = () => {
    if (!activeIssue) return;
    const clean = replacement.trim();
    if (!clean) return;
    const next = subtitles.map((sub, idx) => {
      if (idx !== activeIssue.subIndex) return sub;
      return {
        ...sub,
        text: replaceWordAtOffset(sub.text || '', activeIssue.startOffset, activeIssue.endOffset, clean),
      };
    });
    onApplySubtitles(next, `Replaced "${activeIssue.word}" → "${clean}" (line #${activeIssue.lineNumber})`);
    onFlash('ok', `Replaced "${activeIssue.word}" → "${clean}"`);
  };

  const handleReplaceAll = () => {
    if (!activeIssue) return;
    const clean = replacement.trim();
    if (!clean) return;
    const { subtitles: next, count } = replaceAllWordOccurrences(subtitles, activeIssue.word, clean);
    if (count === 0) return;
    onApplySubtitles(next, `Replaced ${count}× "${activeIssue.word}" → "${clean}"`);
    onFlash('ok', `Replaced ${count}× "${activeIssue.word}" → "${clean}"`);
  };

  const handleIgnoreOnce = () => {
    if (!activeIssue) return;
    setIgnoredIds((prev) => {
      const next = new Set(prev);
      next.add(activeIssue.id);
      return next;
    });
  };

  const handleIgnoreAll = () => {
    if (!activeIssue) return;
    const lower = activeIssue.word.toLowerCase();
    setIgnoredWords((prev) => {
      const next = new Set(prev);
      next.add(lower);
      return next;
    });
    onFlash('ok', `Ignored "${activeIssue.word}" for this session`);
  };

  const handleAddToDictionary = (wordToAdd?: string) => {
    if (!checker) return;
    const target = (wordToAdd ?? activeIssue?.word ?? '').trim();
    if (!target) return;
    checker.addWord(target);
    setDictVersion((v) => v + 1);
    onFlash('ok', `Added "${target}" to personal dictionary`);
  };

  const handleRemoveFromDictionary = (word: string) => {
    if (!checker) return;
    checker.removeWord(word);
    setDictVersion((v) => v + 1);
    onFlash('ok', `Removed "${word}" from dictionary`);
  };

  const handleResetSession = () => {
    setIgnoredIds(new Set());
    setIgnoredWords(new Set());
    setDictVersion((v) => v + 1);
    onFlash('ok', 'Rescanned all subtitle lines');
  };

  const handleResetCustomDict = () => {
    resetCustomDictionary();
    SpellCheckerFactory.resetInstance();
    setDictVersion((v) => v + 1);
    loadEngine();
    onFlash('ok', 'Cleared personal dictionary');
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-16 gap-3 text-zinc-400">
        <Loader2 className="w-6 h-6 animate-spin text-cyan-400" />
        <p className="text-xs">Loading Hunspell English dictionary…</p>
      </div>
    );
  }

  if (loadError || !checker) {
    return (
      <div className="rounded-xl border border-rose-500/30 bg-rose-950/20 p-5 flex flex-col items-center gap-3 text-center">
        <AlertCircle className="w-6 h-6 text-rose-400" />
        <div className="space-y-1">
          <p className="text-sm font-medium text-rose-200">Spellchecker dictionary failed to load</p>
          <p className="text-xs text-rose-300/80">{loadError || 'Unknown error'}</p>
        </div>
        <button
          type="button"
          onClick={loadEngine}
          className="px-3 py-1.5 rounded-md bg-white/10 hover:bg-white/15 text-xs text-white flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Retry
        </button>
      </div>
    );
  }

  const spellIcon = getAegisubIcon('spellcheck_toolbutton', 24);

  return (
    <div className="space-y-4">
      {/* Header & options */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          {spellIcon && (
            <img src={spellIcon} alt="" className="w-6 h-6 mt-0.5 shrink-0" draggable={false} />
          )}
          <div>
            <h3 className="text-sm font-semibold text-white">Spell Checker (Hunspell · en_US)</h3>
            <p className="text-xs text-zinc-400">
              Scans dialogue words outside ASS {'{...}'} override tags and vector drawings.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowDictionary((prev) => !prev)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border flex items-center gap-1.5 cursor-pointer transition-colors ${
              showDictionary
                ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-200'
                : 'bg-white/5 hover:bg-white/10 border-white/10 text-zinc-200'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            Dictionary ({checker.getCustomWordsList().length})
          </button>
          <button
            type="button"
            onClick={handleResetSession}
            className="px-3 py-1.5 rounded-lg text-xs font-medium bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-200 flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Rescan
          </button>
        </div>
      </div>

      {/* Filters & stats strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-3 py-2.5 rounded-lg bg-white/[0.03] border border-white/10 text-xs">
        <div className="flex flex-wrap items-center gap-4 text-zinc-300">
          <label className="flex items-center gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={allowHinglish}
              onChange={(e) => setAllowHinglish(e.target.checked)}
              className="accent-cyan-500"
            />
            <span>Allow Hinglish &amp; anime words</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={ignoreAllCaps}
              onChange={(e) => setIgnoreAllCaps(e.target.checked)}
              className="accent-cyan-500"
            />
            <span>Ignore ALL CAPS</span>
          </label>
        </div>

        <div className="flex items-center gap-3 text-zinc-400 tabular-nums">
          <span>{subtitles.length} lines</span>
          <span className="text-zinc-600">·</span>
          <span className={allIssues.length > 0 ? 'text-amber-300 font-medium' : 'text-emerald-300 font-medium'}>
            {allIssues.length} {allIssues.length === 1 ? 'issue' : 'issues'} ({uniqueMisspelledCount} unique)
          </span>
        </div>
      </div>

      {/* Optional personal dictionary drawer */}
      {showDictionary && (
        <div className="rounded-xl border border-white/10 bg-[#090d14] p-3.5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-zinc-200">Personal Dictionary (Saved in Browser)</span>
            <button
              type="button"
              onClick={handleResetCustomDict}
              className="text-[11px] text-rose-300 hover:text-rose-200 cursor-pointer"
            >
              Clear all
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            <input
              type="text"
              value={newDictWord}
              onChange={(e) => setNewDictWord(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && newDictWord.trim()) {
                  handleAddToDictionary(newDictWord);
                  setNewDictWord('');
                }
              }}
              placeholder="Add custom word…"
              className="flex-1 min-w-[160px] px-2.5 py-1.5 rounded-md bg-black/40 border border-white/10 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-cyan-500/60"
            />
            <button
              type="button"
              onClick={() => {
                if (!newDictWord.trim()) return;
                handleAddToDictionary(newDictWord);
                setNewDictWord('');
              }}
              className="px-3 py-1.5 rounded-md bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-semibold flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add
            </button>
            <input
              type="text"
              value={dictSearch}
              onChange={(e) => setDictSearch(e.target.value)}
              placeholder="Filter dictionary…"
              className="w-44 px-2.5 py-1.5 rounded-md bg-black/40 border border-white/10 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-cyan-500/60"
            />
          </div>
          {customWords.length === 0 ? (
            <p className="text-xs text-zinc-500">No custom words saved yet.</p>
          ) : (
            <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto">
              {customWords.map((word) => (
                <span
                  key={word}
                  className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-white/5 border border-white/10 text-xs text-zinc-200"
                >
                  <span>{word}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveFromDictionary(word)}
                    className="text-zinc-500 hover:text-rose-300 cursor-pointer"
                    aria-label={`Remove ${word}`}
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Main spellchecker workspace */}
      {allIssues.length === 0 ? (
        <div className="rounded-xl border border-emerald-500/20 bg-emerald-950/15 py-12 px-4 flex flex-col items-center gap-2 text-center">
          <CheckCircle2 className="w-8 h-8 text-emerald-400" />
          <p className="text-sm font-medium text-emerald-200">No spelling issues found</p>
          <p className="text-xs text-zinc-400">
            All {subtitles.length} subtitle lines passed the {checker.getCurrentLanguage()} spellcheck.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left: Issue list */}
          <div className="lg:col-span-6 rounded-xl border border-white/10 bg-[#090d14] flex flex-col overflow-hidden">
            <div className="p-2.5 border-b border-white/10 flex items-center gap-2">
              <Search className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter flagged words or lines…"
                className="w-full bg-transparent text-xs text-white placeholder:text-zinc-500 focus:outline-none"
              />
            </div>
            <div className="max-h-[360px] overflow-y-auto divide-y divide-white/5">
              {filteredIssues.length === 0 ? (
                <p className="text-xs text-zinc-500 p-4 text-center">No matching issues.</p>
              ) : (
                filteredIssues.map((issue) => {
                  const selected = activeIssue?.id === issue.id;
                  return (
                    <button
                      key={issue.id}
                      type="button"
                      onClick={() => setSelectedIssueId(issue.id)}
                      className={`w-full text-left px-3 py-2.5 transition-colors cursor-pointer ${
                        selected ? 'bg-cyan-500/12 border-l-2 border-cyan-400' : 'hover:bg-white/[0.04]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="text-xs font-semibold text-amber-300">{issue.word}</span>
                        <span className="text-[11px] text-zinc-500 tabular-nums">
                          #{issue.lineNumber} · {formatTimeShort(issue.startTime)}
                        </span>
                      </div>
                      <p className="text-[11px] text-zinc-400 truncate">
                        <span>{issue.contextBefore}</span>
                        <span className="text-white underline decoration-amber-400/80 underline-offset-2 font-medium">
                          {issue.word}
                        </span>
                        <span>{issue.contextAfter}</span>
                      </p>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Right: Active word inspector */}
          {activeIssue && (
            <div className="lg:col-span-6 rounded-xl border border-white/10 bg-[#090d14] p-4 space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[11px] text-zinc-400 tabular-nums">
                    Line #{activeIssue.lineNumber} · {formatTimeShort(activeIssue.startTime)}
                  </p>
                  <p className="text-lg font-semibold text-amber-300 break-words">{activeIssue.word}</p>
                </div>
                {onJumpToSubtitle && (
                  <button
                    type="button"
                    onClick={() => onJumpToSubtitle(activeIssue.subIndex)}
                    className="px-2.5 py-1.5 rounded-md bg-white/5 hover:bg-white/10 border border-white/10 text-xs text-zinc-200 cursor-pointer shrink-0"
                  >
                    Go to Line
                  </button>
                )}
              </div>

              {/* Context preview */}
              <div className="rounded-lg bg-black/40 border border-white/5 px-3 py-2 text-xs text-zinc-300 leading-relaxed break-words">
                <span>{activeIssue.contextBefore}</span>
                <span className="bg-amber-500/20 text-amber-200 px-1 rounded underline decoration-amber-400 underline-offset-2 font-semibold">
                  {activeIssue.word}
                </span>
                <span>{activeIssue.contextAfter}</span>
              </div>

              {/* Change to input */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-medium text-zinc-400">Replace with</label>
                <input
                  type="text"
                  value={replacement}
                  onChange={(e) => setReplacement(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleReplace();
                  }}
                  className="w-full px-3 py-2 rounded-lg bg-black/50 border border-white/15 text-sm text-white focus:outline-none focus:border-cyan-500"
                />
              </div>

              {/* Suggestions */}
              <div className="space-y-1.5">
                <p className="text-[11px] font-medium text-zinc-400">
                  Suggestions ({suggestions.length})
                </p>
                {suggestions.length === 0 ? (
                  <p className="text-xs text-zinc-500">No dictionary suggestions available.</p>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 max-h-36 overflow-y-auto">
                    {suggestions.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setReplacement(s)}
                        onDoubleClick={() => {
                          setReplacement(s);
                          const next = subtitles.map((sub, idx) => {
                            if (idx !== activeIssue.subIndex) return sub;
                            return {
                              ...sub,
                              text: replaceWordAtOffset(
                                sub.text || '',
                                activeIssue.startOffset,
                                activeIssue.endOffset,
                                s
                              ),
                            };
                          });
                          onApplySubtitles(next, `Replaced "${activeIssue.word}" → "${s}"`);
                        }}
                        className={`px-2.5 py-1.5 rounded-md text-xs text-left truncate border cursor-pointer transition-colors ${
                          replacement === s
                            ? 'bg-cyan-500/20 border-cyan-500/50 text-cyan-100'
                            : 'bg-white/[0.04] hover:bg-white/[0.08] border-white/5 text-zinc-200'
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Action buttons */}
              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleReplace}
                  className="px-3 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  Replace
                </button>
                <button
                  type="button"
                  onClick={handleReplaceAll}
                  className="px-3 py-2 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/40 text-cyan-200 text-xs font-semibold cursor-pointer"
                >
                  Replace All
                </button>
                <button
                  type="button"
                  onClick={handleIgnoreOnce}
                  className="px-3 py-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-200 text-xs font-medium cursor-pointer"
                >
                  Ignore
                </button>
                <button
                  type="button"
                  onClick={handleIgnoreAll}
                  className="px-3 py-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-200 text-xs font-medium cursor-pointer"
                >
                  Ignore All
                </button>
                <button
                  type="button"
                  onClick={() => handleAddToDictionary()}
                  className="col-span-2 px-3 py-2 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-200 text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add &ldquo;{activeIssue.word}&rdquo; to Dictionary
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
