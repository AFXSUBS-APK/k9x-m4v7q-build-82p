import React, { useState, useEffect, useRef } from 'react';
import { Capacitor, CapacitorHttp } from '@capacitor/core';
import {
  Globe,
  Search,
  Film,
  Tv,
  Download,
  ExternalLink,
  Loader2,
  Sparkles,
  Languages,
  AlertCircle,
  ArrowRight
} from 'lucide-react';
import { cn } from '../lib/utils';
import { appToast } from '../lib/appNotify';

interface OnlineSubtitlesPageProps {
  onImportSubtitleContent: (fileName: string, content: string) => Promise<void> | void;
  onBackHome?: () => void;
}

interface AnimeMetaResult {
  id: string;
  name: string;
  poster?: string;
  year?: string;
  releaseInfo?: string;
  type: 'series' | 'movie';
}

interface SubtitleResult {
  id: string;
  lang: string;
  url: string;
  subtitleFileName?: string;
  movieReleaseName?: string;
  releaseGroup?: string;
}

function getSubtitleFormat(sub: SubtitleResult): 'ASS' | 'SSA' | 'SRT' | 'VTT' {
  const name = (sub.subtitleFileName || sub.url || '').toLowerCase();
  if (name.endsWith('.ass')) return 'ASS';
  if (name.endsWith('.ssa')) return 'SSA';
  if (name.endsWith('.vtt')) return 'VTT';
  return 'SRT';
}

function countSubtitleLines(text: string): number {
  const dialogueMatches = text.match(/^Dialogue:/gim);
  if (dialogueMatches && dialogueMatches.length > 0) {
    return dialogueMatches.length;
  }
  const cueMatches = text.match(/-->/g);
  if (cueMatches && cueMatches.length > 0) {
    return cueMatches.length;
  }
  return text.split(/\r?\n/).filter((l) => l.trim().length > 0).length;
}

const LANG_LABELS: Record<string, string> = {
  eng: 'English',
  hin: 'Hindi',
  jpn: 'Japanese',
  spa: 'Spanish',
  fre: 'French',
  fra: 'French',
  ger: 'German',
  deu: 'German',
  ara: 'Arabic',
  por: 'Portuguese',
  pob: 'Portuguese (BR)',
  ita: 'Italian',
  rus: 'Russian',
  ind: 'Indonesian',
  may: 'Malay',
  tha: 'Thai',
  kor: 'Korean',
  chi: 'Chinese',
  zho: 'Chinese',
  tur: 'Turkish',
  vie: 'Vietnamese',
  pol: 'Polish',
  dut: 'Dutch',
  nld: 'Dutch',
};

function formatLangLabel(code: string): string {
  const clean = (code || 'unk').toLowerCase().trim();
  return LANG_LABELS[clean] || clean.toUpperCase();
}

function parseSearchInput(raw: string): { cleanTitle: string; parsedSeason?: number; parsedEpisode?: number } {
  let text = raw.trim();
  let parsedSeason: number | undefined;
  let parsedEpisode: number | undefined;

  // Match patterns like "S02E04", "S2 E04", "s1 e12"
  const seMatch = text.match(/\b[sS](\d{1,2})\s*[eE](\d{1,3})\b/);
  if (seMatch) {
    parsedSeason = parseInt(seMatch[1], 10);
    parsedEpisode = parseInt(seMatch[2], 10);
    text = text.replace(seMatch[0], '').trim();
  } else {
    // Match standalone "E04" or "EP 04" or "Episode 4"
    const epMatch = text.match(/\b(?:ep(?:isode)?|e)\s*(\d{1,3})\b/i);
    if (epMatch) {
      parsedEpisode = parseInt(epMatch[1], 10);
      text = text.replace(epMatch[0], '').trim();
    }
  }

  return {
    cleanTitle: text.replace(/\s{2,}/g, ' ').trim(),
    parsedSeason,
    parsedEpisode,
  };
}

async function fetchJsonCrossPlatform<T = any>(url: string): Promise<T> {
  if (Capacitor.isNativePlatform()) {
    const res = await CapacitorHttp.get({
      url,
      headers: { Accept: 'application/json' },
    });
    if (res.status < 200 || res.status >= 300) {
      throw new Error(`HTTP ${res.status}`);
    }
    return typeof res.data === 'string' ? JSON.parse(res.data) : res.data;
  }

  const res = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  return res.json();
}

async function fetchTextCrossPlatform(url: string): Promise<string> {
  if (Capacitor.isNativePlatform()) {
    const res = await CapacitorHttp.get({
      url,
      responseType: 'text',
    });
    if (res.status < 200 || res.status >= 300) {
      throw new Error(`HTTP ${res.status}`);
    }
    return typeof res.data === 'string' ? res.data : JSON.stringify(res.data);
  }

  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  return res.text();
}

export function OnlineSubtitlesPage({ onImportSubtitleContent }: OnlineSubtitlesPageProps) {
  const [query, setQuery] = useState('');
  const [mediaType, setMediaType] = useState<'series' | 'movie'>('series');
  const [season, setSeason] = useState(1);
  const [episode, setEpisode] = useState(1);

  const [isSearchingAnime, setIsSearchingAnime] = useState(false);
  const [animeResults, setAnimeResults] = useState<AnimeMetaResult[]>([]);
  const [selectedAnime, setSelectedAnime] = useState<AnimeMetaResult | null>(null);

  const [isLoadingSubs, setIsLoadingSubs] = useState(false);
  const [subResults, setSubResults] = useState<SubtitleResult[]>([]);
  const [selectedLangFilter, setSelectedLangFilter] = useState<string>('all');
  const [downloadingSubId, setDownloadingSubId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [subLineCounts, setSubLineCounts] = useState<Record<string, number>>({});
  const subTextCacheRef = useRef<Record<string, string>>({});

  const fetchSubtitlesForAnime = async (
    anime: AnimeMetaResult,
    targetSeason: number,
    targetEpisode: number
  ) => {
    setSelectedAnime(anime);
    setIsLoadingSubs(true);
    setSubResults([]);
    setSelectedLangFilter('all');
    setErrorMsg(null);

    try {
      const subUrl =
        anime.type === 'series'
          ? `https://opensubtitles-v3.strem.io/subtitles/series/${encodeURIComponent(anime.id)}:${targetSeason}:${targetEpisode}.json`
          : `https://opensubtitles-v3.strem.io/subtitles/movie/${encodeURIComponent(anime.id)}.json`;

      const data = await fetchJsonCrossPlatform<{ subtitles?: SubtitleResult[] }>(subUrl);
      const list = Array.isArray(data?.subtitles) ? data.subtitles : [];
      setSubResults(list);
      if (list.length === 0) {
        setErrorMsg(
          anime.type === 'series'
            ? `No subtitles found for ${anime.name} (S${String(targetSeason).padStart(2, '0')}E${String(targetEpisode).padStart(2, '0')}). Try another episode or anime match.`
            : `No subtitles found for ${anime.name}.`
        );
      }
    } catch (err: any) {
      setErrorMsg(`Failed to load subtitles (${err?.message || 'Network error'}).`);
    } finally {
      setIsLoadingSubs(false);
    }
  };

  const handleSearchAnime = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const { cleanTitle, parsedSeason, parsedEpisode } = parseSearchInput(query);
    if (!cleanTitle) {
      appToast('Please enter an anime name to search.', 'error');
      return;
    }

    const nextSeason = parsedSeason ?? season;
    const nextEpisode = parsedEpisode ?? episode;
    if (parsedSeason !== undefined) setSeason(parsedSeason);
    if (parsedEpisode !== undefined) setEpisode(parsedEpisode);

    setIsSearchingAnime(true);
    setErrorMsg(null);
    setAnimeResults([]);
    setSelectedAnime(null);
    setSubResults([]);

    try {
      const searchUrl = `https://v3-cinemeta.strem.io/catalog/${mediaType}/top/search=${encodeURIComponent(cleanTitle)}.json`;
      const data = await fetchJsonCrossPlatform<{ metas?: AnimeMetaResult[] }>(searchUrl);
      const metas = (Array.isArray(data?.metas) ? data.metas : []).slice(0, 10).map((m) => ({
        id: m.id,
        name: m.name,
        poster: m.poster,
        year: m.year || m.releaseInfo,
        type: mediaType,
      }));

      setAnimeResults(metas);
      if (metas.length === 0) {
        setErrorMsg(`No ${mediaType === 'series' ? 'anime series' : 'movies'} found for "${cleanTitle}".`);
      } else {
        // Automatically load subtitles for top match
        await fetchSubtitlesForAnime(metas[0], nextSeason, nextEpisode);
      }
    } catch (err: any) {
      setErrorMsg(`Search failed (${err?.message || 'Network error'}). Check your internet connection.`);
    } finally {
      setIsSearchingAnime(false);
    }
  };

  const buildSuggestedFileName = (sub: SubtitleResult, content: string) => {
    const baseName = (selectedAnime?.name || query || 'Anime_Subtitle')
      .replace(/[\\/:*?"<>|]/g, '')
      .trim();
    const epTag =
      selectedAnime?.type === 'series'
        ? ` - S${String(season).padStart(2, '0')}E${String(episode).padStart(2, '0')}`
        : '';
    const isAss = content.includes('[Script Info]') || content.includes('[V4+ Styles]');
    const ext = isAss ? 'ass' : 'srt';
    return `${baseName}${epTag} (${sub.lang.toUpperCase()}).${ext}`;
  };

  const getSubtitleText = async (sub: SubtitleResult): Promise<string> => {
    const cached = subTextCacheRef.current[sub.id];
    if (cached) return cached;
    const text = await fetchTextCrossPlatform(sub.url);
    if (!text || text.trim().length < 10) {
      throw new Error('Downloaded subtitle file is empty');
    }
    subTextCacheRef.current[sub.id] = text;
    const lines = countSubtitleLines(text);
    setSubLineCounts((prev) => ({ ...prev, [sub.id]: lines }));
    return text;
  };

  const handleOpenInEditor = async (sub: SubtitleResult) => {
    setDownloadingSubId(sub.id);
    try {
      const text = await getSubtitleText(sub);
      const fileName = buildSuggestedFileName(sub, text);
      await onImportSubtitleContent(fileName, text);
      appToast(`Imported "${fileName}" into Editor!`, 'success');
    } catch (err: any) {
      appToast(`Download failed: ${err?.message || 'Could not fetch subtitle'}`, 'error');
    } finally {
      setDownloadingSubId(null);
    }
  };

  const handleSaveFileOnly = async (sub: SubtitleResult) => {
    setDownloadingSubId(sub.id);
    try {
      const text = await getSubtitleText(sub);
      const fileName = buildSuggestedFileName(sub, text);
      const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(blobUrl);
      appToast(`Saved "${fileName}"`, 'success');
    } catch (err: any) {
      appToast(`Download failed: ${err?.message || 'Could not fetch subtitle'}`, 'error');
    } finally {
      setDownloadingSubId(null);
    }
  };

  // Language counts
  const langCounts = subResults.reduce<Record<string, number>>((acc, s) => {
    const key = (s.lang || 'unk').toLowerCase();
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});

  const sortedLangs = Object.keys(langCounts).sort((a, b) => {
    const priority = ['eng', 'hin', 'jpn'];
    const pa = priority.indexOf(a);
    const pb = priority.indexOf(b);
    if (pa !== -1 && pb !== -1) return pa - pb;
    if (pa !== -1) return -1;
    if (pb !== -1) return 1;
    return langCounts[b] - langCounts[a];
  });

  const filteredSubs =
    selectedLangFilter === 'all'
      ? subResults
      : subResults.filter((s) => (s.lang || 'unk').toLowerCase() === selectedLangFilter);

  // Prefetch line counts for visible filtered subtitles (in small batches)
  useEffect(() => {
    if (filteredSubs.length === 0) return;
    let cancelled = false;
    const targets = filteredSubs.slice(0, 12).filter((s) => subLineCounts[s.id] === undefined);
    if (targets.length === 0) return;

    (async () => {
      for (let i = 0; i < targets.length; i += 3) {
        if (cancelled) break;
        const batch = targets.slice(i, i + 3);
        await Promise.allSettled(
          batch.map(async (sub) => {
            if (cancelled) return;
            try {
              await getSubtitleText(sub);
            } catch {
              // Ignore prefetch errors for individual entries
            }
          })
        );
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [filteredSubs]);

  return (
    <div className="relative z-10 flex flex-col gap-3.5 sm:gap-5 w-full mx-auto pb-8">
      {/* Sleek Dark-Glass App Header */}
      <div className="flex items-center justify-between gap-2 px-0.5 pt-1">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-cyan-500/12 border border-cyan-500/25 flex items-center justify-center shrink-0">
            <Globe className="w-4 h-4 text-cyan-300" strokeWidth={2.1} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="text-base font-extrabold tracking-tight text-white truncate">
                Anime Subtitles
              </h2>
              <span className="text-[10px] font-bold text-cyan-300 bg-cyan-500/10 border border-cyan-500/20 px-2 py-0.5 rounded-full shrink-0">
                Online
              </span>
            </div>
            <p className="text-[11px] text-zinc-400 truncate leading-tight">
              Search anime episodes &amp; open subtitles in 1 tap
            </p>
          </div>
        </div>
      </div>

      {/* Search Form Card */}
      <form
        onSubmit={handleSearchAnime}
        className="bg-[#090d15] border border-white/[0.08] rounded-2xl p-3.5 flex flex-col gap-3"
      >
        <div className="flex items-center gap-2">
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search anime (e.g. Solo Leveling, Black Clover S2 E04)"
              className="w-full h-10 bg-[#070a10] border border-white/[0.08] focus:border-cyan-500/45 rounded-xl pl-10 pr-3 text-xs sm:text-sm text-white placeholder:text-zinc-500 outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={isSearchingAnime}
            className="h-10 px-4 rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-60 text-[#070a10] text-xs font-bold flex items-center gap-1.5 shrink-0 active:scale-95 transition-all cursor-pointer"
          >
            {isSearchingAnime ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Search className="w-3.5 h-3.5 stroke-[2.5]" />
            )}
            <span>Search</span>
          </button>
        </div>

        {/* Media Type + Season / Episode Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex bg-[#070a10] border border-white/[0.06] rounded-xl p-0.5">
            <button
              type="button"
              onClick={() => setMediaType('series')}
              className={cn(
                'px-3 py-1.5 rounded-lg text-[11px] font-semibold flex items-center gap-1.5 transition-colors cursor-pointer',
                mediaType === 'series'
                  ? 'bg-cyan-500/18 text-cyan-300'
                  : 'text-zinc-400 hover:text-white'
              )}
            >
              <Tv className="w-3.5 h-3.5" />
              <span>Anime Series</span>
            </button>
            <button
              type="button"
              onClick={() => setMediaType('movie')}
              className={cn(
                'px-3 py-1.5 rounded-lg text-[11px] font-semibold flex items-center gap-1.5 transition-colors cursor-pointer',
                mediaType === 'movie'
                  ? 'bg-cyan-500/18 text-cyan-300'
                  : 'text-zinc-400 hover:text-white'
              )}
            >
              <Film className="w-3.5 h-3.5" />
              <span>Anime Movie</span>
            </button>
          </div>

          {mediaType === 'series' && (
            <div className="flex items-center gap-2">
              <label className="flex items-center gap-1.5 bg-[#070a10] border border-white/[0.08] rounded-xl px-2.5 h-8 text-[11px] text-zinc-400">
                <span>Season</span>
                <input
                  type="number"
                  min={1}
                  max={99}
                  value={season}
                  onChange={(e) => setSeason(Math.max(1, Number(e.target.value) || 1))}
                  className="w-10 bg-transparent text-white font-bold text-center outline-none"
                />
              </label>
              <label className="flex items-center gap-1.5 bg-[#070a10] border border-white/[0.08] rounded-xl px-2.5 h-8 text-[11px] text-zinc-400">
                <span>Ep</span>
                <input
                  type="number"
                  min={1}
                  max={9999}
                  value={episode}
                  onChange={(e) => setEpisode(Math.max(1, Number(e.target.value) || 1))}
                  className="w-12 bg-transparent text-white font-bold text-center outline-none"
                />
              </label>
              {selectedAnime && (
                <button
                  type="button"
                  onClick={() => fetchSubtitlesForAnime(selectedAnime, season, episode)}
                  disabled={isLoadingSubs}
                  className="h-8 px-3 rounded-xl bg-[#141824] hover:bg-[#1a2030] border border-white/[0.1] text-cyan-300 text-[11px] font-semibold cursor-pointer active:scale-95 transition-all"
                >
                  Reload Ep
                </button>
              )}
            </div>
          )}
        </div>
      </form>

      {/* Quick Suggestions when empty */}
      {animeResults.length === 0 && !isSearchingAnime && !errorMsg && (
        <div className="bg-[#090d15] border border-white/[0.08] rounded-2xl p-4 flex flex-col gap-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-zinc-300">
            <Sparkles className="w-3.5 h-3.5 text-cyan-300" />
            <span>Popular Anime Quick Search</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {[
              'Solo Leveling',
              'Black Clover',
              'Jujutsu Kaisen',
              'Demon Slayer',
              'Attack on Titan',
              'One Piece',
              'Naruto Shippuden',
            ].map((title) => (
              <button
                key={title}
                type="button"
                onClick={() => {
                  setQuery(title);
                  setMediaType('series');
                }}
                className="px-3 py-1.5 rounded-full bg-[#121622] hover:bg-[#171d2c] border border-white/[0.08] hover:border-cyan-500/35 text-xs text-zinc-200 transition-colors cursor-pointer"
              >
                {title}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Matched Anime Strip */}
      {animeResults.length > 0 && (
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between px-0.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
              Select Anime Match ({animeResults.length})
            </span>
          </div>
          <div className="flex gap-2.5 overflow-x-auto pb-1.5 custom-scrollbar">
            {animeResults.map((item) => {
              const isSelected = selectedAnime?.id === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => fetchSubtitlesForAnime(item, season, episode)}
                  className={cn(
                    'flex items-center gap-2.5 p-2 pr-3 rounded-2xl border shrink-0 text-left transition-all cursor-pointer max-w-[230px]',
                    isSelected
                      ? 'bg-[#0d1624] border-cyan-400/60'
                      : 'bg-[#090d15] border-white/[0.08] hover:border-white/20'
                  )}
                >
                  {item.poster ? (
                    <img
                      src={item.poster}
                      alt={item.name}
                      className="w-10 h-14 rounded-xl object-cover bg-[#070a10] shrink-0"
                    />
                  ) : (
                    <div className="w-10 h-14 rounded-xl bg-[#121622] flex items-center justify-center shrink-0">
                      <Film className="w-4 h-4 text-zinc-500" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-white truncate">{item.name}</div>
                    <div className="text-[10.5px] text-zinc-400 mt-0.5">
                      {item.year || (item.type === 'series' ? 'Series' : 'Movie')}
                    </div>
                    {isSelected && (
                      <span className="inline-block mt-1 text-[9.5px] font-bold text-cyan-300 bg-cyan-500/15 px-1.5 py-0.5 rounded">
                        Selected
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Error / Empty Notice */}
      {errorMsg && (
        <div className="bg-[#090d15] border border-amber-500/30 rounded-2xl p-3.5 flex items-center gap-2.5 text-xs text-amber-200">
          <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Loading Subtitles */}
      {isLoadingSubs && (
        <div className="bg-[#090d15] border border-white/[0.08] rounded-2xl py-10 flex flex-col items-center justify-center gap-2 text-zinc-400">
          <Loader2 className="w-6 h-6 text-cyan-400 animate-spin" />
          <span className="text-xs">Fetching available subtitles...</span>
        </div>
      )}

      {/* Subtitle Results List */}
      {!isLoadingSubs && subResults.length > 0 && (
        <div className="flex flex-col gap-2.5">
          {/* Language Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 custom-scrollbar">
            <button
              type="button"
              onClick={() => setSelectedLangFilter('all')}
              className={cn(
                'px-3 py-1 rounded-full border text-[11px] font-semibold shrink-0 cursor-pointer transition-colors',
                selectedLangFilter === 'all'
                  ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-300'
                  : 'bg-[#090d15] border-white/[0.08] text-zinc-400 hover:text-white'
              )}
            >
              All ({subResults.length})
            </button>
            {sortedLangs.map((langCode) => (
              <button
                key={langCode}
                type="button"
                onClick={() => setSelectedLangFilter(langCode)}
                className={cn(
                  'px-3 py-1 rounded-full border text-[11px] font-semibold shrink-0 cursor-pointer transition-colors',
                  selectedLangFilter === langCode
                    ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-300'
                    : 'bg-[#090d15] border-white/[0.08] text-zinc-400 hover:text-white'
                )}
              >
                {formatLangLabel(langCode)} ({langCounts[langCode]})
              </button>
            ))}
          </div>

          {/* Subtitle Cards */}
          <div className="flex flex-col gap-2">
            {filteredSubs.map((sub, idx) => {
              const isBusy = downloadingSubId === sub.id;
              const fmt = getSubtitleFormat(sub);
              return (
                <div
                  key={`${sub.id}-${idx}`}
                  className="bg-[#090d15] border border-white/[0.08] hover:border-white/[0.15] rounded-2xl p-3 flex items-center justify-between gap-2.5 transition-colors"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center shrink-0">
                      <Languages className="w-4 h-4 text-cyan-300" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-xs sm:text-sm font-bold text-white truncate">
                          {formatLangLabel(sub.lang)}
                        </span>
                        <span className="text-[9.5px] font-mono uppercase px-1.5 py-0.5 rounded bg-white/[0.06] text-zinc-300">
                          {sub.lang}
                        </span>
                        <span
                          className={cn(
                            'text-[9.5px] font-mono font-bold uppercase px-1.5 py-0.5 rounded border',
                            fmt === 'ASS' || fmt === 'SSA'
                              ? 'bg-purple-500/15 text-purple-300 border-purple-500/30'
                              : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                          )}
                        >
                          {fmt}
                        </span>
                        {subLineCounts[sub.id] !== undefined && (
                          <span className="text-[9.5px] font-mono font-semibold px-1.5 py-0.5 rounded bg-cyan-500/10 text-cyan-300 border border-cyan-500/20">
                            {subLineCounts[sub.id]} lines
                          </span>
                        )}
                      </div>
                      <div className="text-[10.5px] text-zinc-500 truncate">
                        {sub.subtitleFileName ||
                          `${selectedAnime?.name || ''}${
                            selectedAnime?.type === 'series'
                              ? ` · S${String(season).padStart(2, '0')}E${String(episode).padStart(2, '0')}`
                              : ''
                          } · #${sub.id}`}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleSaveFileOnly(sub)}
                      className="w-8 h-8 rounded-xl bg-[#121622] hover:bg-[#171d2c] border border-white/[0.08] text-zinc-300 hover:text-white flex items-center justify-center cursor-pointer active:scale-95 transition-all"
                      title="Save Subtitle File"
                    >
                      <Download className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleOpenInEditor(sub)}
                      className="h-8 px-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-60 text-[#070a10] text-[11px] font-bold flex items-center gap-1 cursor-pointer active:scale-95 transition-all"
                    >
                      {isBusy ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <>
                          <span>Open</span>
                          <ArrowRight className="w-3 h-3 stroke-[2.5]" />
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

