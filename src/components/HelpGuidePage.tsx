import React, { useState } from 'react';
import {
  HelpCircle,
  Search,
  X,
  Folder,
  Edit2,
  Type,
  Activity,
  Sparkles,
  Zap,
  Globe,
  FileVideo,
  Download,
  Move,
  Languages,
  BookOpen,
  Clock,
  Crosshair,
  Play,
  Check
} from 'lucide-react';
import { cn } from '../lib/utils';

type HelpCategory = 'all' | 'editor' | 'animations' | 'mkv' | 'styling' | 'tools';

interface GuideItem {
  id: string;
  title: string;
  category: Exclude<HelpCategory, 'all'>;
  badge: string;
  kaam: string;
  example: string;
  taur: string[];
  visual: React.ReactNode;
  tags: string[];
}

interface HelpGuidePageProps {
  effectivePlan: string;
  ultraFeatures: string[];
  onBackHome: () => void;
  onOpenBilling: () => void;
  onAddUltraFeature: (val: string) => void;
  onRemoveUltraFeature: (idx: number) => void;
}

const GUIDE_ITEMS: GuideItem[] = [
  {
    id: 'online-subs',
    title: 'Online Anime Subtitles',
    category: 'mkv',
    badge: 'New',
    kaam: 'Bina browser khole app ke andar hi kisi bhi anime episode ke .ASS / .SRT subtitles search karke 1-tap mein Editor mein kholne ke kaam aata hai.',
    example: 'Jaise "Solo Leveling" search karein → Episode chunein → 377 lines wali SRT/ASS par "Open →" dabayein.',
    taur: [
      'Sidebar mein "Online Subtitles" par tap karein.',
      'Anime ka naam likhein aur Anime Series / Movie select karein.',
      'Format badge (ASS/SRT) aur line count dekhkar "Open →" dabate hi project khul jayega.'
    ],
    tags: ['online subtitles', 'search anime', 'ass', 'srt', 'download'],
    visual: (
      <div className="w-full h-24 rounded-xl bg-[#060911] border border-white/[0.08] p-2.5 flex flex-col justify-between">
        <div className="flex items-center justify-between gap-2 bg-[#0e1420] border border-white/[0.08] rounded-lg px-2 py-1">
          <span className="text-[10px] text-zinc-400">🔍 Solo Leveling S01E01</span>
          <span className="text-[9px] font-bold px-2 py-0.5 rounded bg-cyan-500 text-[#070a10]">Search</span>
        </div>
        <div className="flex items-center justify-between gap-2 bg-white/[0.03] border border-white/[0.06] rounded-lg px-2.5 py-1.5">
          <div className="flex items-center gap-1.5">
            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300">ASS</span>
            <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-300">412 lines</span>
          </div>
          <span className="text-[9px] font-bold px-2 py-0.5 rounded-md bg-cyan-400 text-[#070a10]">Open →</span>
        </div>
      </div>
    )
  },
  {
    id: 'mkv-extractor',
    title: 'MKV Extractor (Subtitles + Fonts)',
    category: 'mkv',
    badge: 'New',
    kaam: 'Kisi bhi .MKV anime file ke andar chhupe embedded .ASS/.SRT subtitles aur .TTF/.OTF fonts ko bina internet ke phone par hi nikalne ke kaam aata hai.',
    example: 'MKV file select karein → "Install All Fonts" dabayein → "Extract Subtitles" karke seedha Editor mein kholein.',
    taur: [
      'Sidebar se "MKV Extractor" kholein aur "Select MKV" (ya "Editor MKV") dabayein.',
      'Embedded Fonts section mein "Install All Fonts" dabate hi saare fonts Font Manager mein save ho jayenge.',
      '"Extract Subtitles" dabakar "Open in Editor" ya "Save .ASS" karein (data 15 min tak safe rehta hai).'
    ],
    tags: ['mkv', 'extract', 'embedded fonts', 'embedded subtitles', 'ttf'],
    visual: (
      <div className="w-full h-24 rounded-xl bg-[#060911] border border-white/[0.08] p-2.5 flex flex-col justify-between">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold text-fuchsia-300">Episode_01.mkv</span>
          <span className="text-[9px] px-2 py-0.5 rounded-full bg-gradient-to-r from-fuchsia-600 to-cyan-600 text-white font-bold">Install All Fonts</span>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <div className="rounded-lg bg-white/[0.04] border border-white/[0.07] px-2 py-1 text-[9.5px] text-pink-200 flex items-center justify-between">
            <span>AfxFont.ttf</span>
            <Check className="w-3 h-3 text-emerald-400" />
          </div>
          <div className="rounded-lg bg-white/[0.04] border border-white/[0.07] px-2 py-1 text-[9.5px] text-cyan-200 flex items-center justify-between">
            <span>Track #3 ASS</span>
            <span className="text-[8.5px] font-bold text-cyan-300">Open →</span>
          </div>
        </div>
      </div>
    )
  },
  {
    id: 'url-downloads',
    title: 'Video from URL & 24h Downloads',
    category: 'mkv',
    badge: 'Updated',
    kaam: 'Direct video link ya Telegram/bot /watch/ link se superfast streaming aur 24 ghante tak resumable cache mein save karne ke kaam aata hai.',
    example: 'Editor me "Video from URL" par link paste karein → Watch karte hue background mein 100% download → "Save to Folder".',
    taur: [
      'Sidebar ya Editor se "Video from URL" kholein aur link paste karein.',
      '4-thread fast downloader background mein file cache karta rahega (24 ghante tak saved rehta hai).',
      'Sidebar → "Downloads" page par live speed, ETA aur poora file naam dekh sakte hain aur 100% par folder mein save kar sakte hain.'
    ],
    tags: ['url video', 'downloads', '24h cache', 'save folder', 'resume'],
    visual: (
      <div className="w-full h-24 rounded-xl bg-[#060911] border border-white/[0.08] p-2.5 flex flex-col justify-between">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] font-bold text-white truncate">[EP-06]+Slam+Dunk+[1080p].mkv</span>
          <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-fuchsia-500/20 text-fuchsia-300">78%</span>
        </div>
        <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
          <div className="h-full w-[78%] bg-gradient-to-r from-fuchsia-500 to-cyan-400" />
        </div>
        <div className="flex items-center justify-between text-[9px] text-zinc-400">
          <span>6.4 MB/s · 18s left · 24h cache</span>
          <span className="px-2 py-0.5 rounded bg-white/10 text-white font-semibold">Watch</span>
        </div>
      </div>
    )
  },
  {
    id: 'exoplayer-audio',
    title: 'Native ExoPlayer & Dual Audio (JP/HI/EN)',
    category: 'editor',
    badge: 'New',
    kaam: '10-bit HEVC .mkv videos aur AC3 audio ko bina lag ke hardware acceleration par chalane aur Japanese/Hindi/English audio switch karne ke kaam aata hai.',
    example: 'Dual-audio anime chalate waqt player ke bottom bar mein "JP / HI" button dabakar 1 tap mein audio badlein.',
    taur: [
      'Agar koi .mkv file browser player mein play na ho, toh app automatically Native Media3 ExoPlayer chalu kar deta hai.',
      'JASSUB subtitles upar crisp overlay par synced rehte hain.',
      'Player controls mein Audio Track badge ("JP" / "HI" / "EN") dabakar koi bhi audio track select karein.'
    ],
    tags: ['exoplayer', 'hevc', '10-bit', 'dual audio', 'japanese', 'hindi'],
    visual: (
      <div className="w-full h-24 rounded-xl bg-[#060911] border border-white/[0.08] p-2.5 flex flex-col justify-between">
        <div className="flex items-center justify-between">
          <span className="text-[9.5px] font-mono text-emerald-300 bg-emerald-500/15 px-2 py-0.5 rounded">Media3 Hardware Engine</span>
          <div className="flex items-center gap-1">
            <span className="text-[9px] font-bold px-2 py-0.5 rounded bg-cyan-500/20 border border-cyan-400/40 text-cyan-200">JP</span>
            <span className="text-[9px] font-bold px-2 py-0.5 rounded bg-white/5 text-zinc-400">HI</span>
            <span className="text-[9px] font-bold px-2 py-0.5 rounded bg-white/5 text-zinc-400">EN</span>
          </div>
        </div>
        <div className="text-center text-xs font-extrabold text-white drop-shadow">
          &quot;Kore ga ore no chikara da!&quot;
        </div>
        <div className="h-1 w-full bg-white/10 rounded-full overflow-hidden">
          <div className="h-full w-1/2 bg-cyan-400" />
        </div>
      </div>
    )
  },
  {
    id: 'animations-fx',
    title: 'Anime Animations & Play Line',
    category: 'animations',
    badge: 'New',
    kaam: 'Text par pro anime motion effects (Zoom, Jelly Wave, Flicker, Blur Reveal, Strobe) lagane aur apply karne se pehle real video par preview dekhne ke kaam aata hai.',
    example: 'Pencil modal → "Animation" → Preset chunein → "Play Line" dabakar video ke saath live dekhein → "Apply".',
    taur: [
      'Line ke Pencil icon ya Editor toolbar se "Animation" kholein.',
      'Kisi bhi preset par tap karte hi main video screen par live JASSUB preview chalne lagta hai (Color bhi badal sakte hain).',
      'Header mein green "Play Line" button dabakar us line ke Start se End tak real audio ke saath check karein, fir "Apply" karein.'
    ],
    tags: ['animations', 'play line', 'aegisub', 'fad', 'fx', 'color'],
    visual: (
      <div className="w-full h-24 rounded-xl bg-[#060911] border border-white/[0.08] p-2.5 flex flex-col justify-between">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold text-cyan-300">⚡ Gallus Impact Pop</span>
          <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 flex items-center gap-1">
            <Play className="w-2.5 h-2.5 fill-current" /> Play Line
          </span>
        </div>
        <div className="text-center text-sm font-black tracking-wide bg-gradient-to-r from-fuchsia-400 via-white to-cyan-300 bg-clip-text text-transparent">
          Devil Union...
        </div>
        <div className="flex justify-center gap-1.5">
          <span className="w-3.5 h-3.5 rounded-full bg-rose-500 border border-white/40" />
          <span className="w-3.5 h-3.5 rounded-full bg-cyan-400 border border-white/40" />
          <span className="w-3.5 h-3.5 rounded-full bg-amber-400 border border-white/40" />
        </div>
      </div>
    )
  },
  {
    id: 'pos-rotate',
    title: 'Position / Rotate (\\pos & \\frz)',
    category: 'animations',
    badge: 'New',
    kaam: 'Anime ke kisi board, sign ya character ke upar subtitle ko ungli se drag karke exact jagah rakhne aur rotate/resize karne ke kaam aata hai.',
    example: 'Pencil modal → "Position / Rotate" → Video par cyan box drag karein → Yellow knob ya slider se angle set karein.',
    taur: [
      'Kisi line ka Pencil modal kholein aur upar "Position / Rotate" button dabayein.',
      'Video ke upar subtitle ka cyan bounding box aa jayega — ungli se drag karke \\pos(x,y) set karein.',
      'Yellow Rotate knob ya neeche ke Rot / Size sliders se \\frz aur \\fscx/\\fscy adjust karke "Done" dabayein.'
    ],
    tags: ['position', 'rotate', 'pos', 'frz', 'drag', 'typesetting'],
    visual: (
      <div className="w-full h-24 rounded-xl bg-[#060911] border border-white/[0.08] p-2 relative overflow-hidden flex items-center justify-center">
        <div className="flex flex-col items-center" style={{ transform: 'rotate(-8deg)' }}>
          <div className="w-3.5 h-3.5 rounded-full bg-amber-400 border border-black mb-0.5" />
          <div className="px-3 py-1 rounded border-2 border-cyan-400 bg-cyan-950/40 text-[10.5px] font-bold text-white">
            Shinobi Academy
          </div>
        </div>
        <span className="absolute bottom-1.5 right-2 text-[9px] font-mono text-amber-300">\pos(640,320)\frz8</span>
      </div>
    )
  },
  {
    id: 'auto-follow-skip',
    title: 'Auto-Follow & Skip Flow',
    category: 'editor',
    badge: 'New',
    kaam: 'Video chalne ke saath active dialogue line par auto-scroll karne, aur Logo/Signs jaisi lines ko auto-scroll se skip karne ke kaam aata hai.',
    example: 'Follow ON karein → "Skip Flow" dabakar "AfxLogo" style ya selected lines tick karein taaki woh scroll na hon.',
    taur: [
      'Editor toolbar mein "Follow" button ON karein.',
      'Bagal mein "Skip Flow" par tap karein aur jin styles (jaise AfxLogo) ya lines ko skip karna hai unhe check karein.',
      'Ab video play hone par list sirf aapke dialogues ko hi follow karegi.'
    ],
    tags: ['auto follow', 'skip flow', 'scroll', 'filter'],
    visual: (
      <div className="w-full h-24 rounded-xl bg-[#060911] border border-white/[0.08] p-2.5 flex flex-col justify-between">
        <div className="flex items-center justify-between">
          <span className="text-[9.5px] font-bold text-emerald-300 flex items-center gap-1">
            <Crosshair className="w-3 h-3" /> Follow: ON
          </span>
          <span className="text-[9.5px] font-bold px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/40 text-amber-300">
            Skip (2)
          </span>
        </div>
        <div className="space-y-1 text-[9.5px]">
          <div className="px-2 py-0.5 rounded bg-white/[0.03] text-zinc-500 line-through">#1 [AfxLogo] Watermark (Skipped)</div>
          <div className="px-2 py-0.5 rounded bg-cyan-500/15 border border-cyan-400/30 text-cyan-200 font-semibold">#2 Main taiyar hoon! (Active)</div>
        </div>
      </div>
    )
  },
  {
    id: 'sync-video',
    title: '1-Tap Sync Video & Time Shift',
    category: 'tools',
    kaam: 'Agar subtitle video se aage ya peeche chal raha ho, toh 1 tap mein current video time par poori file sync ya +/- shift karne ke kaam aata hai.',
    example: 'Video ko pehle dialogue ki aawaz par pause karein → "Sync Video" dabate hi saari lines exact time par aa jayengi.',
    taur: [
      'Video ko pehli line bolne ke exact second par pause karein aur "Sync Video" dabayein.',
      'Ya "Time Shift" tool se + / - seconds (e.g. +1.5s ya -0.8s) daal kar sabhi ya selected lines shift karein.'
    ],
    tags: ['sync video', 'time shift', 'timing', 'delay'],
    visual: (
      <div className="w-full h-24 rounded-xl bg-[#060911] border border-white/[0.08] p-2.5 flex flex-col justify-between">
        <div className="flex items-center justify-between text-[10px] font-mono">
          <span className="text-rose-300">Old: 0:04.20</span>
          <span className="text-zinc-500">→</span>
          <span className="text-emerald-300 font-bold">Synced: 0:06.00</span>
        </div>
        <div className="flex items-center justify-center gap-2">
          <span className="px-2.5 py-1 rounded-lg bg-cyan-500/20 border border-cyan-400/40 text-cyan-200 text-[10px] font-bold flex items-center gap-1">
            <Clock className="w-3 h-3" /> Sync Video
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-white/[0.05] border border-white/10 text-zinc-300 text-[10px] font-semibold">
            +1.80s Shift
          </span>
        </div>
      </div>
    )
  },
  {
    id: 'fonts-style-editor',
    title: 'Font Manager & Style Editor',
    category: 'styling',
    kaam: 'Custom .TTF / .OTF fonts upload karke B/I/U/S check karne aur dark-glass Style Editor se font size, color, outline, shadow aur alignment badalne ke kaam aata hai.',
    example: 'Font Manager me font add karein → Pencil modal mein "Edit Style" kholkar primary color, outline & alignment (\an2) set karein.',
    taur: [
      'Sidebar → "Fonts" mein "+ Add Font" se apni .ttf / .otf file add karein.',
      'Editor mein kisi line ke "Edit Style" par tap karein — compact dark-glass Style Editor mein colors, margins, outline aur 3×3 alignment set karein.'
    ],
    tags: ['fonts', 'ttf', 'otf', 'style editor', 'color picker'],
    visual: (
      <div className="w-full h-24 rounded-xl bg-[#060911] border border-white/[0.08] p-2.5 flex items-center justify-between gap-3">
        <div className="flex flex-col gap-1">
          <span className="text-xs font-extrabold text-white">HelveticaRounded</span>
          <div className="flex gap-1 text-[9px] font-bold">
            <span className="px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-300">B</span>
            <span className="px-1.5 py-0.5 rounded bg-white/5 text-zinc-400">I</span>
            <span className="px-1.5 py-0.5 rounded bg-white/5 text-zinc-400">U</span>
            <span className="px-1.5 py-0.5 rounded bg-white/5 text-zinc-400">S</span>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-0.5 text-[8px] font-mono">
          {[7, 8, 9, 4, 5, 6, 1, 2, 3].map((n) => (
            <span
              key={n}
              className={`w-4 h-4 rounded flex items-center justify-center ${
                n === 2 ? 'bg-cyan-500 text-black font-bold' : 'bg-white/5 text-zinc-400'
              }`}
            >
              {n}
            </span>
          ))}
        </div>
      </div>
    )
  },
  {
    id: 'words-rules',
    title: 'Words Rules (Male ↔ Female)',
    category: 'tools',
    kaam: 'Hindi/Hinglish dialogues mein 1 tap mein ladke ke dialogue ko ladki ke hisaab se (e.g. "karunga" → "karungi", "dekhta" → "dekhti") badalne ke kaam aata hai.',
    example: 'Sidebar → "Words Rules" mein apna custom word pair add karein, phir Editor mein Gender button se turant convert karein.',
    taur: [
      'Sidebar se "Words Rules" kholein.',
      'Upar Male aur Female word daal kar "Add Word" karein (250+ rules pehle se built-in hain).',
      'Editor mein kisi bhi subtitle card par Gender icon dabate hi words convert ho jayenge.'
    ],
    tags: ['words rules', 'gender', 'male', 'female', 'hinglish'],
    visual: (
      <div className="w-full h-24 rounded-xl bg-[#060911] border border-white/[0.08] p-2.5 flex flex-col justify-center gap-2">
        <div className="flex items-center justify-between gap-2">
          <span className="flex-1 text-center py-1 rounded-lg bg-[#0e1420] border border-cyan-500/25 text-[10.5px] font-mono text-cyan-200">
            karunga
          </span>
          <span className="text-zinc-500 text-xs">⇄</span>
          <span className="flex-1 text-center py-1 rounded-lg bg-[#0e1420] border border-pink-500/25 text-[10.5px] font-mono text-pink-200">
            karungi
          </span>
        </div>
        <span className="text-[9px] text-center text-zinc-500">250+ built-in + custom Hindi/Hinglish pairs</span>
      </div>
    )
  },
  {
    id: 'style-texts-presets',
    title: 'Style & Texts (Global Presets)',
    category: 'styling',
    kaam: 'Apne channel ka fixed watermark/logo line aur default ASS styles save rakhne ke kaam aata hai taaki har naye episode mein automatic lag jaye.',
    example: '"Style & Texts" mein @AFX_SUBS watermark line save karein → naye project mein 1 tap mein load ho jayegi.',
    taur: [
      'Sidebar se "Style & Texts" kholein.',
      'Resolution preset (1280×720 ya 1920×1080), Global Styles, aur Auto Texts add karke Save karein.',
      'Raw ASS button se poora style code bhi direct edit kar sakte hain.'
    ],
    tags: ['global presets', 'watermark', 'style texts', 'resolution'],
    visual: (
      <div className="w-full h-24 rounded-xl bg-[#060911] border border-white/[0.08] p-2.5 flex flex-col justify-between">
        <div className="flex items-center justify-between text-[10px]">
          <span className="text-fuchsia-300 font-bold">1920×1080 Preset</span>
          <span className="text-zinc-400 font-mono">AfxLogo · Default</span>
        </div>
        <div className="rounded-lg bg-[#0e1420] border border-white/[0.06] px-2.5 py-1.5 text-[10px] text-cyan-200 truncate">
          @AFX_SUBS · Join Telegram for 1080p
        </div>
      </div>
    )
  },
  {
    id: 'projects-tools',
    title: 'Projects, Find/Replace & Export',
    category: 'tools',
    kaam: 'Saare projects auto-save rakhne, poore episode mein ek saath word replace karne, aur final .ASS / .SRT / Telegram par export karne ke kaam aata hai.',
    example: 'Find/Replace se character ka galat naam poore episode mein ek click mein sahi karein, aur top-right "Export" se .ASS save karein.',
    taur: [
      '"Projects" page par saare local + cloud projects auto-save rehte hain.',
      'Editor mein "Find" / "Batch" tools se bulk text clean ya uppercase/lowercase karein.',
      'Upar right corner mein "Export" dabakar .ASS, .SRT ya seedha Telegram par bhejein.'
    ],
    tags: ['projects', 'export', 'find replace', 'batch', 'telegram'],
    visual: (
      <div className="w-full h-24 rounded-xl bg-[#060911] border border-white/[0.08] p-2.5 flex flex-col justify-between">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold text-white">Black_Clover_E04.ass</span>
          <span className="text-[9px] font-bold px-2.5 py-0.5 rounded-full bg-cyan-400 text-[#070a10]">Export</span>
        </div>
        <div className="flex items-center gap-1.5 text-[9.5px] text-zinc-400">
          <span className="px-2 py-0.5 rounded bg-white/5 border border-white/10">.ASS</span>
          <span className="px-2 py-0.5 rounded bg-white/5 border border-white/10">.SRT</span>
          <span className="px-2 py-0.5 rounded bg-white/5 border border-white/10">Telegram</span>
        </div>
      </div>
    )
  }
];

export function HelpGuidePage({
  effectivePlan,
  ultraFeatures,
  onBackHome,
  onOpenBilling,
  onAddUltraFeature,
  onRemoveUltraFeature
}: HelpGuidePageProps) {
  const [helpSearch, setHelpSearch] = useState('');
  const [helpCategory, setHelpCategory] = useState<HelpCategory>('all');
  const [ultraInput, setUltraInput] = useState('');

  const filteredItems = GUIDE_ITEMS.filter((item) => {
    const q = helpSearch.trim().toLowerCase();
    const matchesQuery =
      !q ||
      item.title.toLowerCase().includes(q) ||
      item.kaam.toLowerCase().includes(q) ||
      item.example.toLowerCase().includes(q) ||
      item.taur.some((s) => s.toLowerCase().includes(q)) ||
      item.tags.some((t) => t.toLowerCase().includes(q));
    const matchesCat = helpCategory === 'all' || item.category === helpCategory;
    return matchesQuery && matchesCat;
  });

  const getCategoryIcon = (cat: GuideItem['category']) => {
    if (cat === 'editor') return <Edit2 className="w-3.5 h-3.5 text-cyan-300" />;
    if (cat === 'animations') return <Move className="w-3.5 h-3.5 text-amber-300" />;
    if (cat === 'mkv') return <FileVideo className="w-3.5 h-3.5 text-fuchsia-300" />;
    if (cat === 'styling') return <Type className="w-3.5 h-3.5 text-pink-300" />;
    return <Activity className="w-3.5 h-3.5 text-emerald-300" />;
  };

  return (
    <div className="relative z-10 flex flex-col gap-3.5 sm:gap-5 w-full mx-auto pb-14 select-none">
      {/* Clean Fonts-Page Header with MKV Fuchsia-Cyan Colors */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 px-0.5 pt-1">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-fuchsia-500/12 border border-fuchsia-500/25 flex items-center justify-center shrink-0">
            <HelpCircle className="w-4 h-4 text-fuchsia-300" strokeWidth={2.1} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="text-base font-extrabold tracking-tight text-white truncate">
                Help &amp; Guide
              </h2>
              <span className="text-[10.5px] font-mono font-bold text-fuchsia-300 bg-fuchsia-500/10 border border-fuchsia-500/20 px-2 py-0.5 rounded-full shrink-0">
                {GUIDE_ITEMS.length}
              </span>
            </div>
            <p className="text-[10.5px] text-zinc-400 truncate leading-tight">
              Har feature ka visual example &amp; simple step-by-step guide
            </p>
          </div>
        </div>

        <button
          onClick={onBackHome}
          className="h-9 px-3.5 rounded-full bg-[#141824] hover:bg-[#1a2030] border border-white/[0.12] text-zinc-200 text-xs font-semibold flex items-center gap-1.5 active:scale-95 transition-all cursor-pointer shrink-0"
        >
          ← Home
        </button>
      </div>

      {/* Search & Category Pills */}
      <div className="bg-[#090d15] border border-white/[0.08] rounded-2xl p-3 flex flex-col gap-2.5">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-zinc-500" />
          <input
            type="text"
            value={helpSearch}
            onChange={(e) => setHelpSearch(e.target.value)}
            placeholder="Search feature... (e.g. MKV, Animation, Position, Dual Audio, Fonts)"
            className="w-full rounded-xl border border-white/[0.08] bg-[#0e1420] pl-9 pr-9 py-2 text-xs text-white outline-none focus:border-cyan-400/50"
          />
          {helpSearch && (
            <button
              onClick={() => setHelpSearch('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white p-1 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 scrollbar-none">
          {[
            { id: 'all', label: 'All Guides' },
            { id: 'mkv', label: 'MKV & Online' },
            { id: 'animations', label: 'Animations & Pos' },
            { id: 'editor', label: 'Player & Follow' },
            { id: 'styling', label: 'Fonts & Styles' },
            { id: 'tools', label: 'Sync & Words' }
          ].map((cat) => (
            <button
              key={cat.id}
              onClick={() => setHelpCategory(cat.id as HelpCategory)}
              className={cn(
                'px-3 py-1 rounded-full text-[11px] font-semibold shrink-0 transition-all cursor-pointer border whitespace-nowrap',
                helpCategory === cat.id
                  ? 'bg-fuchsia-500/20 text-fuchsia-200 border-fuchsia-400/50'
                  : 'bg-[#0e1420] text-zinc-400 border-white/[0.06] hover:text-white'
              )}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Guide Cards Grid with Visual Preview Photos */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {filteredItems.map((item) => (
          <div
            key={item.id}
            className="bg-[#090d15] border border-white/[0.08] hover:border-fuchsia-400/35 rounded-2xl p-3.5 sm:p-4 flex flex-col gap-3 transition-colors"
          >
            {/* Card Header */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-white/[0.04] border border-white/[0.08] flex items-center justify-center shrink-0">
                  {getCategoryIcon(item.category)}
                </div>
                <h3 className="text-sm font-bold text-white truncate">{item.title}</h3>
              </div>
              {item.badge && (
                <span className="text-[9.5px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-cyan-500/15 border border-cyan-400/30 text-cyan-300 shrink-0">
                  {item.badge}
                </span>
              )}
            </div>

            {/* Visual Preview Mockup ("Photo") */}
            {item.visual}

            {/* What it does */}
            <div className="space-y-0.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">Kis kaam aata hai</span>
              <p className="text-xs text-zinc-300 leading-relaxed">{item.kaam}</p>
            </div>

            {/* Quick Example */}
            <div className="rounded-xl bg-[#0e1420] border border-white/[0.06] px-2.5 py-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-300 block mb-0.5">
                Example
              </span>
              <p className="text-[11.5px] text-zinc-200 leading-snug">{item.example}</p>
            </div>

            {/* Steps */}
            <div className="space-y-1.5 pt-2 border-t border-white/[0.06]">
              <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 block">
                Kaise use karein
              </span>
              <ul className="space-y-1.5">
                {item.taur.map((step, sIdx) => (
                  <li key={sIdx} className="flex gap-2 items-start text-[11.5px] text-zinc-300 leading-snug">
                    <span className="font-mono text-[10px] font-bold text-fuchsia-300 bg-fuchsia-500/15 border border-fuchsia-400/25 w-4.5 h-4.5 rounded flex items-center justify-center shrink-0 mt-0.5">
                      {sIdx + 1}
                    </span>
                    <span className="flex-1">{step}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        ))}
      </div>

      {filteredItems.length === 0 && (
        <div className="bg-[#090d15] border border-dashed border-white/[0.12] rounded-2xl py-12 flex flex-col items-center justify-center text-center">
          <HelpCircle className="w-6 h-6 text-zinc-500 mb-2" />
          <p className="text-sm font-semibold text-white">No matching guide found</p>
          <p className="text-xs text-zinc-400 mt-0.5">Try another keyword or switch category filter.</p>
        </div>
      )}

      {/* Premium Subbing Tutorials */}
      <div className="bg-[#090d15] border border-white/[0.08] rounded-2xl p-4">
        <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-white/[0.06]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-fuchsia-500/12 border border-fuchsia-500/25 flex items-center justify-center text-fuchsia-300">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">Premium Subbing Tutorials</h3>
              <p className="text-[11px] text-zinc-400">Platinum &amp; Ultra members</p>
            </div>
          </div>
          <span className="text-[10.5px] font-bold text-fuchsia-300">
            {['PLATINUM', 'ULTRA'].includes(effectivePlan) ? 'Unlocked' : 'Locked'}
          </span>
        </div>

        {!['PLATINUM', 'ULTRA'].includes(effectivePlan) ? (
          <div className="text-center py-3">
            <p className="text-xs text-zinc-400 mb-3">
              Upgrade to <strong className="text-white">PLATINUM</strong> or <strong className="text-white">ULTRA</strong> to unlock pro timing &amp; karaoke guides.
            </p>
            <button
              onClick={onOpenBilling}
              className="px-4 py-2 rounded-full bg-gradient-to-r from-fuchsia-600 to-cyan-600 text-white text-xs font-bold cursor-pointer active:scale-95"
            >
              Upgrade Now
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            <div className="bg-[#0e1420] border border-white/[0.06] p-3 rounded-xl">
              <span className="text-[10px] font-bold text-fuchsia-300 uppercase">Part 1 · Timing</span>
              <h4 className="text-xs font-bold text-white mt-0.5 mb-1">Word-By-Word Timing</h4>
              <p className="text-[11px] text-zinc-400">Speed control aur waveform se millisecond sync tricks.</p>
            </div>
            <div className="bg-[#0e1420] border border-white/[0.06] p-3 rounded-xl">
              <span className="text-[10px] font-bold text-pink-300 uppercase">Part 2 · Karaoke</span>
              <h4 className="text-xs font-bold text-white mt-0.5 mb-1">Karaoke &amp; \k Effects</h4>
              <p className="text-[11px] text-zinc-400">Inline \k tags se smooth OP/ED color-wave animations.</p>
            </div>
            <div className="bg-[#0e1420] border border-white/[0.06] p-3 rounded-xl">
              <span className="text-[10px] font-bold text-cyan-300 uppercase">Part 3 · Export</span>
              <h4 className="text-xs font-bold text-white mt-0.5 mb-1">Hardsub Export Tips</h4>
              <p className="text-[11px] text-zinc-400">Fonts match aur crisp 1080p/4K encode workflow.</p>
            </div>
          </div>
        )}
      </div>

      {/* Ultra Custom Feature Requests */}
      <div className="bg-[#090d15] border border-white/[0.08] rounded-2xl p-4">
        <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-white/[0.06]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-cyan-500/12 border border-cyan-500/25 flex items-center justify-center text-cyan-300">
              <Zap className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">Ultra Feature Requests</h3>
              <p className="text-[11px] text-zinc-400">Queue up to 3 custom features</p>
            </div>
          </div>
          <span className="text-[10.5px] font-bold text-cyan-300">
            {effectivePlan === 'ULTRA' ? 'Unlocked' : 'Ultra Only'}
          </span>
        </div>

        {effectivePlan !== 'ULTRA' ? (
          <div className="text-center py-3">
            <p className="text-xs text-zinc-400 mb-3">Only <strong className="text-white">ULTRA</strong> users can submit custom feature requests.</p>
            <button
              onClick={onOpenBilling}
              className="px-4 py-2 rounded-full bg-[#141824] border border-cyan-400/40 text-cyan-300 text-xs font-bold cursor-pointer active:scale-95"
            >
              Upgrade to Ultra
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-2.5">
            <div className="flex gap-2">
              <input
                type="text"
                value={ultraInput}
                onChange={(e) => setUltraInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && ultraInput.trim()) {
                    onAddUltraFeature(ultraInput.trim());
                    setUltraInput('');
                  }
                }}
                placeholder="Describe a feature request..."
                className="flex-1 rounded-xl border border-white/[0.1] bg-[#0e1420] px-3 py-2 text-xs text-white outline-none focus:border-cyan-400/50"
              />
              <button
                onClick={() => {
                  if (ultraInput.trim()) {
                    onAddUltraFeature(ultraInput.trim());
                    setUltraInput('');
                  }
                }}
                className="px-4 py-2 rounded-xl bg-cyan-500 text-[#070a10] text-xs font-extrabold cursor-pointer active:scale-95 shrink-0"
              >
                Request
              </button>
            </div>
            {ultraFeatures.length > 0 && (
              <div className="space-y-1.5">
                {ultraFeatures.map((ft, idx) => (
                  <div key={idx} className="flex items-center justify-between bg-[#0e1420] border border-white/[0.06] px-3 py-2 rounded-xl">
                    <span className="text-xs text-white truncate">#{idx + 1} · {ft}</span>
                    <button
                      onClick={() => onRemoveUltraFeature(idx)}
                      className="text-[11px] text-rose-300 hover:text-rose-200 px-2 py-0.5 rounded bg-rose-500/10 cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Contact Help Admin */}
      <div className="flex justify-center pt-2">
        <a
          href="https://t.me/+x6mCXS58rB5jNzA1"
          target="_blank"
          referrerPolicy="no-referrer"
          className="px-6 py-2.5 rounded-full bg-[#141824] hover:bg-[#1a2030] border border-white/[0.15] text-white text-xs font-bold cursor-pointer active:scale-95 transition-all"
        >
          Contact Help Admin (Telegram)
        </a>
      </div>
    </div>
  );
}

