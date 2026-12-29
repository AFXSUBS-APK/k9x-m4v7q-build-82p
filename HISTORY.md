# AFXSUBS STUDIO — Update & Code History

Is file mein har major update ka Git commit hash aur summary saved hai. Agar koi naya design pasand na aaye aur pehle jaisa wapas karna ho, toh bas us commit hash se wapas restore kiya ja sakta hai (`git checkout <commit-hash> -- <file>`).

---

## Recent Commits (Latest First)

### 0. `fe11df7` — MX Player Style Fullscreen Controls + HISTORY.md
- **Changed:** `src/App.tsx`, `HISTORY.md`
- **What changed:** Fullscreen player ko MX Player style mein redesign kiya (`←` back, file name, clear middle area, bottom seekbar + `Lock` + `-10s` / `Play` / `+10s` + `Speed` + `Exit Fullscreen`).

### 1. `ae19043` — HUD Z-Index Fix
- **Changed:** `src/App.tsx`
- **What changed:** `Video Controls Overlay` ko `z-30` aur `FullscreenActiveSubtitleHUD` ko `z-20` kiya gaya taaki `Play` / `-10s` / `+10s` buttons ke upar HUD text na aaye.

### 2. `64d6b46` — Profile Page Full-Screen Redesign
- **Changed:** `src/components/ProfileModal.tsx`
- **What changed:** Modal popup ko full-screen mobile app page (`PROFILE`) banaya, `Gmail / Mobile` row add kiya, aur Owner Gmail (`aretdhadas@gmail.com`) ke liye `ULTRA` + `OWNER` badge dikhaya.

### 3. `b7adf7c` — Register 4 Fields + Permission Fallback
- **Changed:** `src/components/UserAuthModal.tsx`, `src/lib/userAccountAuth.ts`, `src/App.tsx`
- **What changed:** Register mein 4 fields (`Username`, `Gmail / Mobile Number`, `Password`, `Confirm Password`) lagaye, Firestore permission-denied par local fallback add kiya, aur `checkDailyProjectLimit` mein `customUser.contact` owner check add kiya.

### 4. `7bc4722` & `a5c60f8` — Built-in Fonts (`Afxhells` & `Afxhellsmax`)
- **Changed:** `Fonts/Afxhells.ttf`, `Fonts/Afxhellsmax.otf`, `public/fonts/`, `src/index.css`, `src/components/FontManager.tsx`, `src/components/JassubWasmOverlay.tsx`, `src/App.tsx`
- **What changed:** Dono custom renamed fonts ko `customFonts`, `@font-face`, aur JASSUB available fonts mein add kiya.

### 5. `5b4f24e` — Mobile UI Polish (Toolbar, Inline Cards, Dual Tab, Indigo Highlight)
- **Changed:** `src/App.tsx`, `src/components/TextSizeModal.tsx`, `src/components/VideoAspectRatioModal.tsx`, `src/components/TReplaceModal.tsx`, `src/components/BatchEditorModal.tsx`, `src/components/DualLanguageCompareView.tsx`, `src/lib/firebase.ts`, `server.ts`, `firestore.rules`
- **What changed:**
  - `Subtitle Size` & `Aspect & Fit` ko inline edge-to-edge cards banaya (`Zoom -/+` 1% steppers ke saath).
  - `TEXT REPLACE` & `BATCH EDITOR` ko full-screen app pages banaya.
  - `Compare` tab ka naam `Dual` kiya, aur `Cards` + `Dual` dono mein clicked line par indigo border (`ring-1 ring-indigo-400/70 border-indigo-400/60 bg-[#0f1322]`) lagaya.
  - Toolbar dividers aur extra `FIT` / `Video Size` pills hataye, `T Replace` par `ClipboardPaste` icon lagaya.
  - `aretdhadas@gmail.com` ko Owner list mein add kiya.

