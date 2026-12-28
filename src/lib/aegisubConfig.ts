/**
 * Official Aegisub default hotkeys, menus, and toolbars
 * Directly generated from default_hotkey.json, default_menu.json, and default_toolbar.json
 */

export type AegisubHotkeyMap = Record<string, Record<string, string[]>>;

export interface AegisubMenuItem {
  command?: string;
  submenu?: string;
  text?: string;
  special?: string;
  recent?: string;
}

export const DEFAULT_AEGISUB_HOTKEYS: AegisubHotkeyMap = {
  "Always": {
    "audio/commit": [
      "KP_Enter"
    ],
    "audio/play/selection": [
      "KP_5"
    ],
    "audio/play/selection/after": [
      "KP_3"
    ],
    "audio/play/selection/before": [
      "KP_1"
    ],
    "audio/stop": [
      "KP_8"
    ],
    "time/length/decrease": [
      "KP_7"
    ],
    "time/length/increase": [
      "KP_9"
    ],
    "time/next": [
      "KP_2"
    ],
    "time/prev": [
      "KP_0"
    ],
    "time/start/decrease": [
      "KP_4"
    ],
    "time/start/increase": [
      "KP_6"
    ]
  },
  "Audio": {
    "app/toggle/global_hotkeys": [
      "Ctrl-KP_Multiply"
    ],
    "audio/commit": [
      "Enter",
      "G"
    ],
    "audio/commit/default": [
      "Shift-G"
    ],
    "audio/play/line": [
      "R"
    ],
    "audio/play/selection": [
      "S",
      "Space"
    ],
    "audio/play/selection/after": [
      "W"
    ],
    "audio/play/selection/before": [
      "Q"
    ],
    "audio/play/selection/begin": [
      "E"
    ],
    "audio/play/selection/end": [
      "D"
    ],
    "audio/play/to_end": [
      "T"
    ],
    "audio/play/toggle": [
      "B"
    ],
    "audio/scroll/left": [
      "A"
    ],
    "audio/scroll/right": [
      "F"
    ],
    "audio/stop": [
      "H"
    ],
    "time/lead/in": [
      "C"
    ],
    "time/lead/out": [
      "V"
    ],
    "time/length/decrease": [
      "KP_Subtract"
    ],
    "time/length/decrease/shift": [
      "Shift-KP_Subtract"
    ],
    "time/length/increase": [
      "KP_Add"
    ],
    "time/length/increase/shift": [
      "Shift-KP_Add"
    ],
    "time/next": [
      "Right",
      "X"
    ],
    "time/prev": [
      "Left",
      "Z"
    ]
  },
  "Default": {
    "app/exit": [
      "Ctrl-Q"
    ],
    "app/options": [
      "Alt-O"
    ],
    "edit/find_replace": [
      "Ctrl-H"
    ],
    "edit/line/copy": [
      "Ctrl-C"
    ],
    "edit/line/cut": [
      "Ctrl-X"
    ],
    "edit/line/delete": [
      "Ctrl-Delete"
    ],
    "edit/line/duplicate/shift": [
      "Ctrl-D"
    ],
    "edit/line/duplicate/shift_back": [
      "Ctrl-Shift-D"
    ],
    "edit/line/paste": [
      "Ctrl-V"
    ],
    "edit/line/paste/over": [
      "Ctrl-Shift-V"
    ],
    "edit/redo": [
      "Ctrl-Y"
    ],
    "edit/undo": [
      "Ctrl-Z"
    ],
    "grid/line/next": [
      "Ctrl-KP_2"
    ],
    "grid/line/prev": [
      "Ctrl-KP_8"
    ],
    "grid/move/down": [
      "Alt-Down"
    ],
    "grid/move/up": [
      "Alt-Up"
    ],
    "help/contents": [
      "F1"
    ],
    "subtitle/find": [
      "Ctrl-F"
    ],
    "subtitle/find/next": [
      "F3"
    ],
    "subtitle/new": [
      "Ctrl-N"
    ],
    "subtitle/open": [
      "Ctrl-O"
    ],
    "subtitle/save": [
      "Ctrl-S",
      "F2"
    ],
    "subtitle/save/as": [
      "Ctrl-Shift-S"
    ],
    "time/frame/current": [
      "Ctrl-6"
    ],
    "time/shift": [
      "Ctrl-I"
    ],
    "time/snap/end_video": [
      "Ctrl-4"
    ],
    "time/snap/scene": [
      "Ctrl-5"
    ],
    "time/snap/start_video": [
      "Ctrl-3"
    ],
    "video/focus_seek": [
      "Ctrl-Space"
    ],
    "video/frame/next": [
      "Ctrl-KP_6"
    ],
    "video/frame/prev": [
      "Ctrl-KP_4"
    ],
    "video/jump": [
      "Ctrl-G"
    ],
    "video/jump/end": [
      "Ctrl-2"
    ],
    "video/jump/start": [
      "Ctrl-1"
    ],
    "video/play": [
      "Ctrl-P"
    ],
    "video/zoom/in": [
      "Ctrl-KP_Add"
    ],
    "video/zoom/out": [
      "Ctrl-KP_Subtract"
    ]
  },
  "Styling Assistant": {
    "audio/play/selection": [
      "End"
    ],
    "grid/line/next": [
      "PageDown"
    ],
    "grid/line/prev": [
      "PageUp"
    ],
    "tool/styling_assistant/commit": [
      "Enter",
      "KP_Enter"
    ],
    "tool/styling_assistant/preview": [
      "F8"
    ],
    "video/play/line": [
      "Home"
    ]
  },
  "Subtitle Edit Box": {
    "edit/color/outline": [
      "Alt-3"
    ],
    "edit/color/primary": [
      "Alt-1"
    ],
    "edit/color/secondary": [
      "Alt-2"
    ],
    "edit/color/shadow": [
      "Alt-4"
    ],
    "grid/line/next/create": [
      "Enter",
      "KP_Enter"
    ]
  },
  "Subtitle Grid": {
    "subtitle/select/all": [
      "Ctrl-A"
    ],
    "video/frame/next": [
      "Right"
    ],
    "video/frame/next/boundary": [
      "Ctrl-Right"
    ],
    "video/frame/next/keyframe": [
      "Shift-Right"
    ],
    "video/frame/next/large": [
      "Alt-Right"
    ],
    "video/frame/prev": [
      "Left"
    ],
    "video/frame/prev/boundary": [
      "Ctrl-Left"
    ],
    "video/frame/prev/keyframe": [
      "Shift-Left"
    ],
    "video/frame/prev/large": [
      "Alt-Left"
    ]
  },
  "Translation Assistant": {
    "audio/play/selection": [
      "End"
    ],
    "tool/translation_assistant/commit": [
      "Enter",
      "KP_Enter"
    ],
    "tool/translation_assistant/insert_original": [
      "Insert"
    ],
    "tool/translation_assistant/next": [
      "PageDown"
    ],
    "tool/translation_assistant/prev": [
      "PageUp"
    ],
    "tool/translation_assistant/preview": [
      "F8"
    ],
    "video/play/line": [
      "Home"
    ]
  },
  "Video": {
    "video/frame/next": [
      "Right"
    ],
    "video/frame/next/boundary": [
      "Ctrl-Right"
    ],
    "video/frame/next/keyframe": [
      "Shift-Right"
    ],
    "video/frame/next/large": [
      "Alt-Right"
    ],
    "video/frame/prev": [
      "Left"
    ],
    "video/frame/prev/boundary": [
      "Ctrl-Left"
    ],
    "video/frame/prev/keyframe": [
      "Shift-Left"
    ],
    "video/frame/prev/large": [
      "Alt-Left"
    ],
    "video/tool/clip": [
      "H"
    ],
    "video/tool/cross": [
      "A"
    ],
    "video/tool/drag": [
      "S"
    ],
    "video/tool/rotate/xy": [
      "F"
    ],
    "video/tool/rotate/z": [
      "D"
    ],
    "video/tool/scale": [
      "G"
    ],
    "video/tool/vector_clip": [
      "J"
    ]
  }
};

export const DEFAULT_AEGISUB_MENUS: Record<string, AegisubMenuItem[]> = {
  "grid_context": [
    {
      "command": "subtitle/insert/before",
      "text": "&Insert (before)"
    },
    {
      "command": "subtitle/insert/after",
      "text": "Insert (after)"
    },
    {
      "command": "subtitle/insert/before/videotime",
      "text": "Insert at video time (before)"
    },
    {
      "command": "subtitle/insert/after/videotime",
      "text": "Insert at video time (after)"
    },
    {},
    {
      "command": "edit/line/duplicate"
    },
    {
      "command": "edit/line/split/before"
    },
    {
      "command": "edit/line/split/after"
    },
    {},
    {
      "command": "grid/swap"
    },
    {
      "command": "edit/line/join/concatenate",
      "text": "&Join (concatenate)"
    },
    {
      "command": "edit/line/join/keep_first",
      "text": "Join (keep first)"
    },
    {
      "command": "edit/line/join/as_karaoke",
      "text": "Join (as Karaoke)"
    },
    {},
    {
      "command": "time/continuous/start",
      "text": "&Make times continuous (change start)"
    },
    {
      "command": "time/continuous/end",
      "text": "&Make times continuous (change end)"
    },
    {
      "command": "edit/line/recombine"
    },
    {},
    {
      "command": "audio/save/clip"
    },
    {},
    {
      "command": "edit/line/cut"
    },
    {
      "command": "edit/line/copy"
    },
    {
      "command": "edit/line/paste"
    },
    {
      "command": "edit/line/paste/over"
    },
    {},
    {
      "command": "edit/line/delete"
    }
  ],
  "main": [
    {
      "submenu": "main/file",
      "text": "&File"
    },
    {
      "submenu": "main/edit",
      "text": "&Edit"
    },
    {
      "submenu": "main/subtitle",
      "text": "&Subtitle"
    },
    {
      "submenu": "main/timing",
      "text": "&Timing"
    },
    {
      "submenu": "main/video",
      "text": "&Video"
    },
    {
      "submenu": "main/audio",
      "text": "&Audio"
    },
    {
      "special": "automation",
      "text": "A&utomation"
    },
    {
      "submenu": "main/view",
      "text": "Vie&w"
    },
    {
      "submenu": "main/help",
      "text": "&Help",
      "special": "help"
    }
  ],
  "main/file": [
    {
      "command": "subtitle/new"
    },
    {
      "command": "subtitle/open"
    },
    {
      "command": "subtitle/open/charset"
    },
    {
      "command": "subtitle/open/video"
    },
    {
      "command": "subtitle/open/autosave"
    },
    {
      "command": "subtitle/save"
    },
    {
      "command": "subtitle/save/as"
    },
    {
      "command": "tool/export"
    },
    {
      "recent": "Subtitle"
    },
    {},
    {
      "command": "subtitle/properties"
    },
    {
      "command": "subtitle/attachment"
    },
    {
      "command": "tool/font_collector"
    },
    {},
    {
      "command": "app/new_window"
    },
    {
      "command": "app/exit",
      "special": "exit"
    }
  ],
  "main/edit": [
    {
      "command": "edit/undo"
    },
    {
      "command": "edit/redo"
    },
    {},
    {
      "command": "edit/line/cut"
    },
    {
      "command": "edit/line/copy"
    },
    {
      "command": "edit/line/paste"
    },
    {
      "command": "edit/line/paste/over"
    },
    {},
    {
      "command": "subtitle/find"
    },
    {
      "command": "subtitle/find/next"
    },
    {
      "command": "edit/find_replace"
    }
  ],
  "main/subtitle": [
    {
      "command": "tool/style/manager"
    },
    {
      "command": "tool/style/assistant"
    },
    {
      "command": "tool/translation_assistant"
    },
    {
      "command": "tool/resampleres"
    },
    {
      "command": "subtitle/spellcheck"
    },
    {},
    {
      "command": "tool/assdraw"
    },
    {
      "submenu": "main/subtitle/insert lines",
      "text": "&Insert Lines"
    },
    {
      "command": "edit/line/duplicate"
    },
    {
      "command": "edit/line/split/before"
    },
    {
      "command": "edit/line/split/after"
    },
    {
      "command": "edit/line/delete"
    },
    {},
    {
      "submenu": "main/subtitle/join lines",
      "text": "Join Lines"
    },
    {
      "command": "edit/line/recombine"
    },
    {
      "command": "edit/line/split/by_karaoke"
    },
    {},
    {
      "submenu": "main/subtitle/sort lines",
      "text": "Sort All Lines"
    },
    {
      "submenu": "main/subtitle/sort selected lines",
      "text": "Sort Selected Lines"
    },
    {
      "command": "grid/swap"
    },
    {
      "command": "tool/line/select"
    },
    {
      "command": "subtitle/select/all"
    }
  ],
  "main/subtitle/insert lines": [
    {
      "command": "subtitle/insert/before"
    },
    {
      "command": "subtitle/insert/after"
    },
    {
      "command": "subtitle/insert/before/videotime"
    },
    {
      "command": "subtitle/insert/after/videotime"
    }
  ],
  "main/subtitle/join lines": [
    {
      "command": "edit/line/join/concatenate"
    },
    {
      "command": "edit/line/join/keep_first"
    },
    {
      "command": "edit/line/join/as_karaoke"
    }
  ],
  "main/subtitle/sort lines": [
    {
      "command": "grid/sort/start"
    },
    {
      "command": "grid/sort/end"
    },
    {
      "command": "grid/sort/style"
    },
    {
      "command": "grid/sort/actor"
    },
    {
      "command": "grid/sort/effect"
    },
    {
      "command": "grid/sort/layer"
    }
  ],
  "main/subtitle/sort selected lines": [
    {
      "command": "grid/sort/start/selected"
    },
    {
      "command": "grid/sort/end/selected"
    },
    {
      "command": "grid/sort/style/selected"
    },
    {
      "command": "grid/sort/actor/selected"
    },
    {
      "command": "grid/sort/effect/selected"
    },
    {
      "command": "grid/sort/layer/selected"
    }
  ],
  "main/timing": [
    {
      "command": "time/shift"
    },
    {
      "command": "tool/time/postprocess"
    },
    {
      "command": "tool/time/kanji"
    },
    {},
    {
      "command": "time/snap/start_video"
    },
    {
      "command": "time/snap/end_video"
    },
    {
      "command": "time/snap/scene"
    },
    {
      "command": "time/frame/current"
    },
    {},
    {
      "submenu": "main/timing/make times continuous",
      "text": "Make Times Continuous"
    }
  ],
  "main/timing/make times continuous": [
    {
      "command": "time/continuous/start"
    },
    {
      "command": "time/continuous/end"
    }
  ],
  "main/video": [
    {
      "command": "video/open"
    },
    {
      "command": "video/close"
    },
    {
      "recent": "Video"
    },
    {
      "command": "video/open/dummy"
    },
    {
      "command": "video/details"
    },
    {},
    {
      "command": "timecode/open"
    },
    {
      "command": "timecode/save"
    },
    {
      "command": "timecode/close"
    },
    {
      "recent": "Timecodes"
    },
    {},
    {
      "command": "keyframe/open"
    },
    {
      "command": "keyframe/save"
    },
    {
      "command": "keyframe/close"
    },
    {
      "recent": "Keyframes"
    },
    {},
    {
      "command": "video/detach"
    },
    {
      "submenu": "main/video/set zoom",
      "text": "Set &Zoom"
    },
    {
      "submenu": "main/video/override ar",
      "text": "Override &AR"
    },
    {
      "command": "video/show_overscan"
    },
    {},
    {
      "command": "video/jump"
    },
    {
      "command": "video/jump/start"
    },
    {
      "command": "video/jump/end"
    }
  ],
  "main/video/set zoom": [
    {
      "command": "video/zoom/50"
    },
    {
      "command": "video/zoom/100"
    },
    {
      "command": "video/zoom/200"
    }
  ],
  "main/video/override ar": [
    {
      "command": "video/aspect/default"
    },
    {
      "command": "video/aspect/full"
    },
    {
      "command": "video/aspect/wide"
    },
    {
      "command": "video/aspect/cinematic"
    },
    {
      "command": "video/aspect/custom"
    }
  ],
  "main/audio": [
    {
      "command": "audio/open"
    },
    {
      "command": "audio/open/video"
    },
    {
      "command": "audio/close"
    },
    {
      "recent": "Audio"
    },
    {},
    {
      "command": "audio/view/spectrum"
    },
    {
      "command": "audio/view/waveform"
    },
    {
      "command": "audio/open/blank"
    },
    {
      "command": "audio/open/noise"
    }
  ],
  "main/view": [
    {
      "command": "app/language"
    },
    {
      "command": "app/options",
      "special": "options"
    },
    {},
    {
      "command": "app/display/subs"
    },
    {
      "command": "app/display/video_subs"
    },
    {
      "command": "app/display/audio_subs"
    },
    {
      "command": "app/display/full"
    },
    {},
    {
      "command": "grid/tags/show"
    },
    {
      "command": "grid/tags/simplify"
    },
    {
      "command": "grid/tags/hide"
    },
    {},
    {
      "command": "app/toggle/toolbar"
    }
  ],
  "main/help": [
    {
      "command": "help/contents"
    },
    {},
    {
      "command": "help/website"
    },
    {
      "command": "help/forums"
    },
    {
      "command": "help/bugs"
    },
    {},
    {
      "command": "help/irc"
    },
    {
      "command": "app/updates"
    },
    {
      "command": "app/about",
      "special": "about"
    },
    {
      "command": "app/log"
    }
  ],
  "video_context": [
    {
      "command": "video/frame/save"
    },
    {
      "command": "video/frame/copy"
    },
    {},
    {
      "command": "video/frame/save/raw"
    },
    {
      "command": "video/frame/copy/raw"
    },
    {},
    {
      "command": "video/copy_coordinates"
    }
  ]
};

export const DEFAULT_AEGISUB_TOOLBARS: Record<string, string[]> = {
  "audio": [
    "time/prev",
    "time/next",
    "audio/play/selection",
    "audio/play/line",
    "audio/stop",
    "",
    "audio/play/selection/before",
    "audio/play/selection/after",
    "audio/play/selection/begin",
    "audio/play/selection/end",
    "audio/play/to_end",
    "",
    "time/lead/in",
    "time/lead/out",
    "",
    "audio/commit",
    "audio/go_to",
    "",
    "audio/opt/autocommit",
    "audio/opt/autonext",
    "audio/opt/autoscroll",
    "audio/opt/spectrum",
    "app/toggle/global_hotkeys",
    "",
    "audio/karaoke"
  ],
  "main": [
    "subtitle/new",
    "subtitle/open",
    "subtitle/save",
    "",
    "video/jump",
    "video/zoom/in",
    "video/zoom/out",
    "video/jump/start",
    "video/jump/end",
    "",
    "time/snap/start_video",
    "time/snap/end_video",
    "subtitle/select/visible",
    "time/snap/scene",
    "time/frame/current",
    "",
    "tool/style/manager",
    "subtitle/properties",
    "subtitle/attachment",
    "tool/font_collector",
    "",
    "am/meta",
    "",
    "tool/assdraw",
    "",
    "time/shift",
    "tool/style/assistant",
    "tool/translation_assistant",
    "tool/resampleres",
    "tool/time/postprocess",
    "tool/time/kanji",
    "subtitle/spellcheck",
    "",
    "app/options",
    "grid/tag/cycle_hiding"
  ],
  "video": [
    "video/play",
    "video/play/line",
    "video/stop",
    "video/opt/autoscroll"
  ],
  "visual_tools": [
    "video/tool/cross",
    "video/tool/drag",
    "video/tool/rotate/z",
    "video/tool/rotate/xy",
    "video/tool/scale",
    "video/tool/clip",
    "video/tool/vector_clip",
    "",
    "help/video"
  ]
};

const STORAGE_KEY = "afx_aegisub_hotkeys_v1";

export function loadCustomHotkeys(): AegisubHotkeyMap {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_AEGISUB_HOTKEYS);
    const parsed = JSON.parse(raw) as AegisubHotkeyMap;
    const merged: AegisubHotkeyMap = structuredClone(DEFAULT_AEGISUB_HOTKEYS);
    for (const ctx of Object.keys(parsed)) {
      merged[ctx] = { ...(merged[ctx] || {}), ...parsed[ctx] };
    }
    return merged;
  } catch {
    return structuredClone(DEFAULT_AEGISUB_HOTKEYS);
  }
}

export function saveCustomHotkeys(map: AegisubHotkeyMap): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore storage quota errors
  }
}

export function resetCustomHotkeys(): AegisubHotkeyMap {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
  return structuredClone(DEFAULT_AEGISUB_HOTKEYS);
}

/**
 * Formats a KeyboardEvent into Aegisub hotkey notation (e.g. "Ctrl-Shift-D", "Alt-1", "F3").
 */
export function eventToAegisubKey(e: KeyboardEvent): string | null {
  if (["Control", "Shift", "Alt", "Meta"].includes(e.key)) return null;
  const parts: string[] = [];
  if (e.ctrlKey || e.metaKey) parts.push("Ctrl");
  if (e.altKey) parts.push("Alt");
  if (e.shiftKey) parts.push("Shift");

  let key = e.key;
  if (key === " ") key = "Space";
  else if (key === "ArrowRight") key = "Right";
  else if (key === "ArrowLeft") key = "Left";
  else if (key === "ArrowUp") key = "Up";
  else if (key === "ArrowDown") key = "Down";
  else if (key === "Escape") key = "Escape";
  else if (key.length === 1) key = key.toUpperCase();

  if (e.location === 3) {
    const numMap: Record<string, string> = {
      "0": "KP_0", "1": "KP_1", "2": "KP_2", "3": "KP_3", "4": "KP_4",
      "5": "KP_5", "6": "KP_6", "7": "KP_7", "8": "KP_8", "9": "KP_9",
      "+": "KP_Add", "-": "KP_Subtract", "*": "KP_Multiply", "Enter": "KP_Enter",
    };
    if (numMap[e.key]) key = numMap[e.key];
  }

  parts.push(key);
  return parts.join("-");
}

export function cleanMenuLabel(text?: string, command?: string): string {
  if (text) return text.replace(/&/g, "");
  if (!command) return "";
  return command
    .split("/")
    .map((seg) => seg.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()))
    .join(" › ");
}

export function findHotkeyForCommand(map: AegisubHotkeyMap, command: string): string | null {
  for (const ctx of Object.keys(map)) {
    const bindings = map[ctx]?.[command];
    if (bindings && bindings.length > 0) return bindings[0];
  }
  return null;
}
