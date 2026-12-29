import { useEffect, useRef } from 'react';
import JASSUB from 'jassub';
import jassubWorkerUrl from 'jassub/dist/worker/worker.js?worker&url';

export type JassubStatus = 'idle' | 'loading' | 'ready' | 'error';

interface JassubWasmOverlayProps {
  /** Full ASS script text (Header + V4+ Styles + Events) */
  assContent: string;
  /** Current timeline / playback time in seconds */
  currentTime: number;
  /** Overlay CSS container width in px */
  width: number;
  /** Overlay CSS container height in px */
  height: number;
  /** Optional video element for synced frame updates */
  videoElement?: HTMLVideoElement | null;
  /** Callback for engine status updates */
  onStatusChange?: (status: JassubStatus, errorMessage?: string) => void;
}

const STUDIO_AVAILABLE_FONTS: Record<string, string> = {
  'liberation sans': '/jassub/default.woff2',
  'afxhells': '/fonts/Afxhells.ttf',
  'afxhellsmax': '/fonts/Afxhellsmax.otf',
  'helveticarounded lt std bdcn': '/fonts/HelveticaRoundedLTStd-BdCn.ttf',
  'helvetica rounded': '/fonts/HelveticaRoundedLTStd-BdCn.ttf',
  'helveticarounded': '/fonts/HelveticaRoundedLTStd-BdCn.ttf',
  'vtks mint': '/fonts/vtks_mint.ttf',
  'gakuran-demo': '/fonts/Gakuran-Demo.otf',
  'gakuran demo': '/fonts/Gakuran-Demo.otf',
  'gakuran': '/fonts/Gakuran-Demo.otf',
};

const MAX_RENDER_HEIGHT = 2160;

function computePixelSize(cssWidth: number, cssHeight: number): { width: number; height: number } {
  const safeW = Math.max(2, Math.round(cssWidth));
  const safeH = Math.max(2, Math.round(cssHeight));
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  let targetW = Math.round(safeW * dpr);
  let targetH = Math.round(safeH * dpr);
  if (targetH > MAX_RENDER_HEIGHT) {
    const scale = MAX_RENDER_HEIGHT / targetH;
    targetH = MAX_RENDER_HEIGHT;
    targetW = Math.max(2, Math.round(targetW * scale));
  }
  return { width: targetW, height: targetH };
}

export function JassubWasmOverlay({
  assContent,
  currentTime,
  width,
  height,
  videoElement,
  onStatusChange,
}: JassubWasmOverlayProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const instanceRef = useRef<JASSUB | null>(null);
  const readyRef = useRef<boolean>(false);
  const latestTimeRef = useRef<number>(currentTime);
  const latestAssRef = useRef<string>(assContent);
  const latestSizeRef = useRef<{ width: number; height: number }>(computePixelSize(width, height));
  const lastRenderedAssRef = useRef<string>('');
  const onStatusChangeRef = useRef(onStatusChange);

  useEffect(() => {
    onStatusChangeRef.current = onStatusChange;
  }, [onStatusChange]);

  useEffect(() => {
    latestTimeRef.current = currentTime;
  }, [currentTime]);

  useEffect(() => {
    latestAssRef.current = assContent;
  }, [assContent]);

  useEffect(() => {
    latestSizeRef.current = computePixelSize(width, height);
  }, [width, height]);

  // Mount JASSUB (WebAssembly / libass) on an imperatively created OffscreenCanvas
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    if (typeof WebAssembly === 'undefined' || typeof Worker === 'undefined') {
      onStatusChangeRef.current?.('error', 'WebAssembly ya Web Workers is browser mein supported nahi hain.');
      return;
    }

    const testCanvas = document.createElement('canvas');
    if (typeof testCanvas.transferControlToOffscreen !== 'function') {
      onStatusChangeRef.current?.('error', 'OffscreenCanvas is browser mein supported nahi hai.');
      return;
    }

    let cancelled = false;
    onStatusChangeRef.current?.('loading');

    // Create a fresh canvas element so StrictMode remounts never reuse a transferred canvas
    host.innerHTML = '';
    const canvas = document.createElement('canvas');
    canvas.className = 'w-full h-full block pointer-events-none';
    const initialSize = latestSizeRef.current;
    canvas.width = initialSize.width;
    canvas.height = initialSize.height;
    host.appendChild(canvas);

    let instance: JASSUB | null = null;
    try {
      const initialAss = latestAssRef.current;
      lastRenderedAssRef.current = initialAss;

      const origin = window.location.origin;
      instance = new JASSUB({
        canvas,
        subContent: initialAss,
        workerUrl: jassubWorkerUrl,
        wasmUrl: `${origin}/jassub/jassub-worker.wasm`,
        wasmWorkerUrl: `${origin}/jassub/jassub-worker.js`,
        modernWasmUrl: `${origin}/jassub/jassub-worker-modern.wasm`,
        modernWasmWorkerUrl: `${origin}/jassub/jassub-worker-modern.js`,
        availableFonts: STUDIO_AVAILABLE_FONTS,
        defaultFont: 'liberation sans',
        queryFonts: 'localandremote',
        maxRenderHeight: MAX_RENDER_HEIGHT,
      });

      instanceRef.current = instance;

      instance.ready
        .then(async () => {
          if (cancelled || !instance) return;
          readyRef.current = true;
          const sz = latestSizeRef.current;
          await instance.resize(true, sz.width, sz.height);
          // Sync if assContent changed while WASM was booting
          if (latestAssRef.current !== lastRenderedAssRef.current) {
            lastRenderedAssRef.current = latestAssRef.current;
            await instance.renderer.setTrack(latestAssRef.current);
          }
          await instance.manualRender(
            {
              expectedDisplayTime: performance.now(),
              width: sz.width,
              height: sz.height,
              mediaTime: latestTimeRef.current,
            },
            true
          );
          if (!cancelled) {
            onStatusChangeRef.current?.('ready');
          }
        })
        .catch((err: unknown) => {
          if (cancelled) return;
          readyRef.current = false;
          const msg = err instanceof Error ? err.message : 'JASSUB WebAssembly initialize nahi ho paya.';
          console.error('[JASSUB] Init error:', err);
          onStatusChangeRef.current?.('error', msg);
        });
    } catch (err: unknown) {
      readyRef.current = false;
      const msg = err instanceof Error ? err.message : 'JASSUB WebAssembly start nahi ho paya.';
      console.error('[JASSUB] Construct error:', err);
      onStatusChangeRef.current?.('error', msg);
    }

    return () => {
      cancelled = true;
      readyRef.current = false;
      instanceRef.current = null;
      if (instance) {
        instance.destroy().catch(() => {
          // ignore cleanup race
        });
      }
      if (host) {
        host.innerHTML = '';
      }
    };
  }, []);

  // Update ASS track when subtitles/styles/resolution/font override change (debounced for snappy typing)
  useEffect(() => {
    if (!readyRef.current || !instanceRef.current) return;
    if (assContent === lastRenderedAssRef.current) return;

    const timer = window.setTimeout(() => {
      const inst = instanceRef.current;
      if (!inst || !readyRef.current) return;
      lastRenderedAssRef.current = assContent;
      const sz = latestSizeRef.current;
      inst.renderer
        .setTrack(assContent)
        .then(() =>
          inst.manualRender(
            {
              expectedDisplayTime: performance.now(),
              width: sz.width,
              height: sz.height,
              mediaTime: latestTimeRef.current,
            },
            true
          )
        )
        .catch((err: unknown) => {
          console.warn('[JASSUB] Track update warning:', err);
        });
    }, 45);

    return () => window.clearTimeout(timer);
  }, [assContent]);

  // Resize backing OffscreenCanvas when container size changes
  useEffect(() => {
    const inst = instanceRef.current;
    if (!inst || !readyRef.current) return;
    const sz = computePixelSize(width, height);
    latestSizeRef.current = sz;
    inst
      .resize(true, sz.width, sz.height)
      .then(() =>
        inst.manualRender(
          {
            expectedDisplayTime: performance.now(),
            width: sz.width,
            height: sz.height,
            mediaTime: latestTimeRef.current,
          },
          true
        )
      )
      .catch(() => {
        // ignore transient resize error
      });
  }, [width, height]);

  // Frame-accurate render on currentTime change (paused scrubbing, preview mode, seeking)
  useEffect(() => {
    const inst = instanceRef.current;
    if (!inst || !readyRef.current) return;
    const sz = latestSizeRef.current;
    inst
      .manualRender(
        {
          expectedDisplayTime: performance.now(),
          width: sz.width,
          height: sz.height,
          mediaTime: currentTime,
        },
        false
      )
      .catch(() => {
        // ignore dropped frame
      });
  }, [currentTime]);

  // Extra video frame callback sync for crisp 60fps playback when a <video> is loaded
  useEffect(() => {
    if (!videoElement) return;
    const rvfc = (videoElement as HTMLVideoElement & {
      requestVideoFrameCallback?: (cb: (now: number, meta: VideoFrameCallbackMetadata) => void) => number;
      cancelVideoFrameCallback?: (handle: number) => void;
    }).requestVideoFrameCallback;
    const cancelRvfc = (videoElement as HTMLVideoElement & {
      cancelVideoFrameCallback?: (handle: number) => void;
    }).cancelVideoFrameCallback;
    if (typeof rvfc !== 'function') return;

    let active = true;
    let handle = 0;

    const tick = (_now: number, meta: VideoFrameCallbackMetadata) => {
      if (!active) return;
      const inst = instanceRef.current;
      if (inst && readyRef.current) {
        const sz = latestSizeRef.current;
        inst
          .manualRender(
            {
              expectedDisplayTime: meta.expectedDisplayTime,
              width: sz.width,
              height: sz.height,
              mediaTime: meta.mediaTime,
            },
            false
          )
          .catch(() => {});
      }
      handle = rvfc.call(videoElement, tick);
    };

    handle = rvfc.call(videoElement, tick);
    return () => {
      active = false;
      if (typeof cancelRvfc === 'function' && handle) {
        cancelRvfc.call(videoElement, handle);
      }
    };
  }, [videoElement]);

  return (
    <div
      ref={hostRef}
      className="absolute inset-0 pointer-events-none select-none overflow-hidden"
      aria-hidden="true"
    />
  );
}
