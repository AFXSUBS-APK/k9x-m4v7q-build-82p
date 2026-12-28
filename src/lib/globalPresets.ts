import { get, set } from 'idb-keyval';
import { ASSStyle, Subtitle } from './subtitleUtils';
import { parseTime } from './subtitleUtils';

export interface GlobalPresets {
  styles: ASSStyle[];
  lines: Subtitle[];
  playResX?: number;
  playResY?: number;
}

export interface SavedCPConfig {
  id: string;
  name: string;
  x: number;
  y: number;
  styles?: ASSStyle[];
  lines?: Subtitle[];
  isSystem?: boolean;
}

export interface SavedGlobalPreset {
  id: string;
  name: string;
  data: GlobalPresets;
  isSystem?: boolean;
}

const DEFAULT_GLOBAL_STYLES: ASSStyle[] = [
  {
    "name": "AfxLogo",
    "fontName": "HelveticaRounded LT Std BdCn",
    "fontSize": 52,
    "primaryColor": "#FFFFFF",
    "primaryAlpha": 1,
    "secondaryColor": "#C3F5F9",
    "secondaryAlpha": 1,
    "outlineColor": "#000000",
    "outlineAlpha": 1,
    "backColor": "#000000",
    "backAlpha": 0.33333333333333337,
    "bold": false,
    "italic": false,
    "underline": false,
    "strikeout": false,
    "scaleX": 1,
    "scaleY": 1,
    "spacing": 0,
    "angle": 0,
    "borderStyle": 1,
    "outline": 1.7,
    "shadow": 2,
    "alignment": 2,
    "marginL": 20,
    "marginR": 20,
    "marginV": 50,
    "encoding": 1
  }
];

const DEFAULT_GLOBAL_LINES: Subtitle[] = [
  {
    "id": "g6rgcykgm",
    "index": 1,
    "start": 0,
    "end": 10,
    "text": "{\\an2\\alpha&HFF&\\t(0,4000,\\alpha&H00&)\\fscx128\\fscy96\\c&H32DEE9&\\pos(645.334,133.334)}Hindi Subbed by: {\\c&H271EE0&}Shanks\\N{\\c&HFFFFFF&}Telegram Channel: {\\c&HFF7135&}@Afx_Anime",
    "style": "AfxLogo",
    "layer": 0,
    "marginL": 0,
    "marginR": 0,
    "marginV": 0,
    "effect": ""
  },
  {
    "id": "wnsl7y6",
    "index": 2,
    "start": 1260,
    "end": 1320,
    "text": "{\\an9\\bord1\\blur3\\shad0\\fs32\\c&HFFFFFF&\\alpha&H60&\\fscx100\\fscy120\\pos(993.334,33.332)}Anime Episodes - @AFX_SUBS Telegram Channel Upload Hota Hain\\N Baki Channel Dekhne Mile Toh Oh Chorii Kaa Upload Hoga.. Please.. \\N@Team_AFX Channel Join Kare or [Anime Freedom X] Support Kare...",
    "style": "AfxLogo",
    "layer": 0,
    "marginL": 0,
    "marginR": 0,
    "marginV": 0,
    "effect": ""
  },
  {
    "id": "80xsjr6",
    "index": 3,
    "start": 0,
    "end": 1200,
    "text": "{\\an1\\fad(500,500)\\alpha&HC0&\\blur2.5\\bord0.8\\shad0.4\\3c&H000000&\\3a&HFF&\\4c&H000000&\\4a&HFF&\\c&HFFFFFF&\\pos(12.998,711.5)\\1a&HC8&\\fscx38\\fscy28}WWW.AFXSUBS.IN",
    "style": "AfxLogo",
    "layer": 0,
    "marginL": 0,
    "marginR": 0,
    "marginV": 0,
    "effect": ""
  }
];

export const SYSTEM_CPS: SavedCPConfig[] = [
  {
    id: 'sys-640-360',
    name: '6/3 - 640/360',
    x: 640,
    y: 360,
    isSystem: true,
    styles: [
      {
        "name": "AfxLogo",
        "fontName": "HelveticaRounded LT Std BdCn",
        "fontSize": 26,
        "primaryColor": "#FFFFFF",
        "primaryAlpha": 1,
        "secondaryColor": "#C3F5F9",
        "secondaryAlpha": 1,
        "outlineColor": "#000000",
        "outlineAlpha": 1,
        "backColor": "#000000",
        "backAlpha": 0.33333333333333337,
        "bold": false,
        "italic": false,
        "underline": false,
        "strikeout": false,
        "scaleX": 1,
        "scaleY": 1,
        "spacing": 0,
        "angle": 0,
        "borderStyle": 1,
        "outline": 1.1,
        "shadow": 1.3,
        "alignment": 2,
        "marginL": 20,
        "marginR": 20,
        "marginV": 25,
        "encoding": 1
      }
    ],
    lines: [
      {
        "id": "6h8rfyd",
        "index": 1,
        "start": 0,
        "end": 1200,
        "text": "{\\an1\\fad(500,500)\\alpha&HC0&\\blur2.5\\bord0.8\\shad0.4\\3c&H000000&\\3a&HFF&\\4c&H000000&\\4a&HFF&\\c&HFFFFFF&\\pos(6.499,355.75)\\1a&HC8&\\fscx38\\fscy28}WWW.AFXSUBS.IN",
        "style": "AfxLogo",
        "layer": 0,
        "marginL": 0,
        "marginR": 0,
        "marginV": 0,
        "effect": ""
      },
      {
        "id": "45w2yej",
        "index": 2,
        "start": 0,
        "end": 10,
        "text": "{\\an2\\alpha&HFF&\\t(0,4000,\\alpha&H00&)\\fscx128\\fscy96\\c&H32DEE9&\\pos(322.667,66.667)}Hindi Subbed by: {\\c&H271EE0&}Shanks\\N{\\c&HFFFFFF&}Telegram Channel: {\\c&HFF7135&}@Afx_Anime",
        "style": "AfxLogo",
        "layer": 0,
        "marginL": 0,
        "marginR": 0,
        "marginV": 0,
        "effect": ""
      },
      {
        "id": "ggg1qnp",
        "index": 3,
        "start": 1260,
        "end": 1320,
        "text": "{\\an9\\bord1\\blur3\\shad0\\fs32\\c&HFFFFFF&\\alpha&H60&\\fscx50\\fscy60\\pos(496.667,16.666)}Anime Episodes - @AFX_SUBS Telegram Channel Upload Hota Hain\\N Baki Channel Dekhne Mile Toh Oh Chorii Kaa Upload Hoga.. Please.. \\N@Team_AFX Channel Join Kare or [Anime Freedom X] Support Kare...",
        "style": "AfxLogo",
        "layer": 0,
        "marginL": 0,
        "marginR": 0,
        "marginV": 0,
        "effect": ""
      }
    ]
  },
  {
    id: 'sys-1280-720',
    name: '12/7 - 1280/720',
    x: 1280,
    y: 720,
    isSystem: true,
    styles: [
      {
        "name": "AfxLogo",
        "fontName": "HelveticaRounded LT Std BdCn",
        "fontSize": 52,
        "primaryColor": "#FFFFFF",
        "primaryAlpha": 1,
        "secondaryColor": "#C3F5F9",
        "secondaryAlpha": 1,
        "outlineColor": "#000000",
        "outlineAlpha": 1,
        "backColor": "#000000",
        "backAlpha": 0.33333333333333337,
        "bold": false,
        "italic": false,
        "underline": false,
        "strikeout": false,
        "scaleX": 1,
        "scaleY": 1,
        "spacing": 0,
        "angle": 0,
        "borderStyle": 1,
        "outline": 1.7,
        "shadow": 2,
        "alignment": 2,
        "marginL": 20,
        "marginR": 20,
        "marginV": 50,
        "encoding": 1
      }
    ],
    lines: [
      {
        "id": "g6rgcykgm",
        "index": 1,
        "start": 0,
        "end": 10,
        "text": "{\\an2\\alpha&HFF&\\t(0,4000,\\alpha&H00&)\\fscx128\\fscy96\\c&H32DEE9&\\pos(645.334,133.334)}Hindi Subbed by: {\\c&H271EE0&}Shanks\\N{\\c&HFFFFFF&}Telegram Channel: {\\c&HFF7135&}@Afx_Anime",
        "style": "AfxLogo",
        "layer": 0,
        "marginL": 0,
        "marginR": 0,
        "marginV": 0,
        "effect": ""
      },
      {
        "id": "wnsl7y6",
        "index": 2,
        "start": 1260,
        "end": 1320,
        "text": "{\\an9\\bord1\\blur3\\shad0\\fs32\\c&HFFFFFF&\\alpha&H60&\\fscx100\\fscy120\\pos(993.334,33.332)}Anime Episodes - @AFX_SUBS Telegram Channel Upload Hota Hain\\N Baki Channel Dekhne Mile Toh Oh Chorii Kaa Upload Hoga.. Please.. \\N@Team_AFX Channel Join Kare or [Anime Freedom X] Support Kare...",
        "style": "AfxLogo",
        "layer": 0,
        "marginL": 0,
        "marginR": 0,
        "marginV": 0,
        "effect": ""
      },
      {
        "id": "80xsjr6",
        "index": 3,
        "start": 0,
        "end": 1200,
        "text": "{\\an1\\fad(500,500)\\alpha&HC0&\\blur2.5\\bord0.8\\shad0.4\\3c&H000000&\\3a&HFF&\\4c&H000000&\\4a&HFF&\\c&HFFFFFF&\\pos(12.998,711.5)\\1a&HC8&\\fscx38\\fscy28}WWW.AFXSUBS.IN",
        "style": "AfxLogo",
        "layer": 0,
        "marginL": 0,
        "marginR": 0,
        "marginV": 0,
        "effect": ""
      }
    ]
  },
  {
    id: 'sys-1920-1080',
    name: '19/10 - 1920/1080',
    x: 1920,
    y: 1080,
    isSystem: true,
    styles: [
      {
        "name": "AfxLogo",
        "fontName": "HelveticaRounded LT Std BdCn",
        "fontSize": 78,
        "primaryColor": "#FFFFFF",
        "primaryAlpha": 1,
        "secondaryColor": "#C3F5F9",
        "secondaryAlpha": 1,
        "outlineColor": "#000000",
        "outlineAlpha": 1,
        "backColor": "#000000",
        "backAlpha": 0.33333333333333337,
        "bold": false,
        "italic": false,
        "underline": false,
        "strikeout": false,
        "scaleX": 1,
        "scaleY": 1,
        "spacing": 0,
        "angle": 0,
        "borderStyle": 1,
        "outline": 3.3,
        "shadow": 3.9,
        "alignment": 2,
        "marginL": 60,
        "marginR": 60,
        "marginV": 75,
        "encoding": 1
      }
    ],
    lines: [
      {
        "id": "4131vx4nm",
        "index": 1,
        "start": 0,
        "end": 1200,
        "text": "{\\an1\\fad(500,500)\\alpha&HC0&\\blur7.5\\bord2.4\\shad1.2\\3c&H000000&\\3a&HFF&\\4c&H000000&\\4a&HFF&\\c&HFFFFFF&\\pos(19.5,1067.25)\\1a&HC8&\\fscx38\\fscy28}WWW.AFXSUBS.IN",
        "style": "AfxLogo",
        "layer": 0,
        "marginL": 0,
        "marginR": 0,
        "marginV": 0,
        "effect": ""
      },
      {
        "id": "xtigpzc9q",
        "index": 2,
        "start": 0,
        "end": 10,
        "text": "{\\an2\\alpha&HFF&\\t(0,4000,\\alpha&H00&)\\fscx128\\fscy96\\c&H32DEE9&\\pos(968,200)}Hindi Subbed by: {\\c&H271EE0&}Shanks\\N{\\c&HFFFFFF&}Telegram Channel: {\\c&HFF7135&}@Afx_Anime",
        "style": "AfxLogo",
        "layer": 0,
        "marginL": 0,
        "marginR": 0,
        "marginV": 0,
        "effect": ""
      },
      {
        "id": "94hlh76zc",
        "index": 3,
        "start": 1260,
        "end": 1320,
        "text": "{\\an9\\bord3\\blur9\\shad0\\fs96\\c&HFFFFFF&\\alpha&H60&\\fscx50\\fscy60\\pos(1490,50)}Anime Episodes - @AFX_SUBS Telegram Channel Upload Hota Hain\\N Baki Channel Dekhne Mile Toh Oh Chorii Kaa Upload Hoga.. Please.. \\N@Team_AFX Channel Join Kare or [Anime Freedom X] Support Kare...",
        "style": "AfxLogo",
        "layer": 0,
        "marginL": 0,
        "marginR": 0,
        "marginV": 0,
        "effect": ""
      }
    ]
  }
];

export const SYSTEM_TEMPLATES: SavedGlobalPreset[] = [
  /* System templates will go here */
];

export async function getGlobalPresets(): Promise<GlobalPresets> {
  const data = await get('afx_global_presets');
  if (data) {
    return data as GlobalPresets;
  }
  return { styles: DEFAULT_GLOBAL_STYLES, lines: DEFAULT_GLOBAL_LINES, playResX: 1280, playResY: 720 };
}

export function getMatchingCPConfig(playResX: number, playResY: number): SavedCPConfig | null {
  const savedCPStr = localStorage.getItem('afx_global_cps_v2');
  let parsedCPs: SavedCPConfig[] = [];
  if (savedCPStr) {
    try {
      parsedCPs = JSON.parse(savedCPStr);
    } catch(e) {}
  }
  const allCPs = [...parsedCPs, ...SYSTEM_CPS.filter(s => !parsedCPs.some(p => s.id === p.id))];
  
  // Find exact match
  const match = allCPs.find(cp => cp.x === playResX && cp.y === playResY);
  return match || null;
}

export async function saveGlobalPresets(presets: GlobalPresets): Promise<void> {
  await set('afx_global_presets', presets);
}
