import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';

const WAVE_PATH = 'M2 23H14L22 7L32 37L42 15L48 23H62';

const SPARKS = [
  { cx: 22, cy: 7, dx: -6, dy: -9, color: '#9c73ff', delay: 0.34 },
  { cx: 32, cy: 37, dx: 4, dy: 8, color: '#4f8cf9', delay: 0.44 },
  { cx: 42, cy: 15, dx: 8, dy: -8, color: '#22d3ee', delay: 0.52 },
];

type AnimMode = 0 | 1 | 2 | 3;

const MODE_COUNT = 4;
const AUTO_CYCLE_MS = 3400;

export function HeroPulseLogo() {
  const [state, setState] = useState<{ key: number; mode: AnimMode }>({
    key: 0,
    mode: 0,
  });
  const timerRef = useRef<number | null>(null);

  const scheduleNext = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => {
      setState((prev) => ({
        key: prev.key + 1,
        mode: ((prev.mode + 1) % MODE_COUNT) as AnimMode,
      }));
    }, AUTO_CYCLE_MS);
  };

  useEffect(() => {
    scheduleNext();
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, [state.key]);

  const handleTap = () => {
    setState((prev) => ({
      key: prev.key + 1,
      mode: ((prev.mode + 1) % MODE_COUNT) as AnimMode,
    }));
  };

  const { key, mode } = state;

  // Per-mode GPU-only transform choreography (1.5s – 1.85s, silky 60fps on mobile)
  const svgAnimation =
    mode === 0
      ? {
          initial: { scale: 0.84, scaleY: 0.72, rotate: 0, y: 0, scaleX: 1 },
          animate: {
            scale: [0.84, 1.12, 0.96, 1.05, 1],
            scaleY: [0.72, 1.18, 0.9, 1.08, 1],
            rotate: 0,
            y: 0,
            scaleX: 1,
          },
          transition: {
            duration: 1.5,
            times: [0, 0.28, 0.54, 0.78, 1],
            ease: [0.16, 1, 0.3, 1] as const,
          },
        }
      : mode === 1
        ? {
            // Ulta ghoom: slight wind-up clockwise, then full reverse counter-clockwise spin
            initial: { rotate: 0, scale: 1, scaleX: 1, scaleY: 1, y: 0 },
            animate: {
              rotate: [0, 26, -372, -360],
              scale: [1, 1.06, 0.9, 1],
              y: [0, -3, -6, 0],
            },
            transition: {
              duration: 1.55,
              times: [0, 0.2, 0.78, 1],
              ease: [0.22, 1, 0.36, 1] as const,
            },
          }
        : mode === 2
          ? {
              // Position se niche gir kar bounce karega, fir wapas apni jagah snap karega
              initial: { y: 0, rotate: 0, scaleX: 1, scaleY: 1, scale: 1 },
              animate: {
                y: [0, -6, 62, 48, 60, 60, -9, 0],
                rotate: [0, -5, 15, 6, 10, 8, -4, 0],
                scaleY: [1, 1.06, 0.74, 1.08, 0.84, 0.95, 1.08, 1],
                scaleX: [1, 0.96, 1.18, 0.94, 1.08, 1.02, 0.95, 1],
              },
              transition: {
                duration: 1.9,
                times: [0, 0.12, 0.36, 0.48, 0.58, 0.68, 0.86, 1],
                ease: [0.22, 1, 0.36, 1] as const,
              },
            }
          : {
              // Reverse horizontal coin flip + crisp return
              initial: { scaleX: 1, scaleY: 1, rotate: 0, y: 0, scale: 1 },
              animate: {
                scaleX: [1, -1, 1, -1, 1],
                y: [0, -9, -3, -6, 0],
                rotate: [0, -7, 5, -3, 0],
              },
              transition: {
                duration: 1.55,
                times: [0, 0.26, 0.52, 0.76, 1],
                ease: [0.22, 1, 0.36, 1] as const,
              },
            };

  return (
    <motion.button
      type="button"
      onClick={handleTap}
      aria-label="Play next AFX waveform animation"
      whileTap={{ scale: 0.92 }}
      className="relative z-20 flex items-center justify-center w-[54px] h-[46px] sm:w-[72px] sm:h-[60px] shrink-0 cursor-pointer select-none touch-manipulation outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/50 rounded-2xl"
    >
      {/* Subtle single hairline shockwave ring on mode 0 only */}
      {mode === 0 && (
        <motion.span
          key={`ring-${key}`}
          aria-hidden="true"
          initial={{ scale: 0.68, opacity: 0.42 }}
          animate={{ scale: 1.75, opacity: 0 }}
          transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1], delay: 0.16 }}
          className="pointer-events-none absolute w-9 h-9 sm:w-11 sm:h-11 rounded-full border border-indigo-400/55"
        />
      )}

      {/* Ghost home slot outline visible only while wave drops down (mode 2) */}
      {mode === 2 && (
        <motion.svg
          key={`ghost-${key}`}
          viewBox="0 0 64 44"
          className="pointer-events-none absolute w-[46px] h-[32px] sm:w-[64px] sm:h-[44px] overflow-visible"
          fill="none"
          aria-hidden="true"
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 0.28, 0.22, 0] }}
          transition={{ duration: 1.8, times: [0, 0.2, 0.72, 1] }}
        >
          <path
            d={WAVE_PATH}
            stroke="#6e6df7"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray="3.5 4"
          />
        </motion.svg>
      )}

      {/* Very soft, tight ambient tint matching reference photo (no loud box halo) */}
      <motion.span
        key={`tint-${key}`}
        aria-hidden="true"
        initial={{ opacity: 0.18 }}
        animate={{
          opacity: mode === 2 ? [0.22, 0.06, 0.06, 0.24] : [0.18, 0.32, 0.22],
        }}
        transition={{ duration: 1.4, ease: 'easeOut' }}
        className="pointer-events-none absolute inset-[6px] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(108,108,247,0.34)_0%,rgba(34,211,238,0.16)_52%,rgba(0,0,0,0)_80%)] blur-[5px]"
      />

      {/* Animated SVG waveform — crisp photo-matched glow */}
      <motion.svg
        key={`wave-${key}`}
        viewBox="0 0 64 44"
        className="relative z-10 w-[46px] h-[32px] sm:w-[64px] sm:h-[44px] overflow-visible"
        fill="none"
        aria-hidden="true"
        initial={svgAnimation.initial}
        animate={svgAnimation.animate}
        transition={svgAnimation.transition}
        style={{ transformOrigin: '50% 50%' }}
      >
        <defs>
          <linearGradient
            id="afxPulseGradLive"
            x1="2"
            y1="22"
            x2="62"
            y2="22"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#9468ff" />
            <stop offset="34%" stopColor="#6f6cf7" />
            <stop offset="68%" stopColor="#4c8ff6" />
            <stop offset="100%" stopColor="#22d3ee" />
          </linearGradient>
          <filter
            id="afxWaveGlowSoft"
            x="-25%"
            y="-35%"
            width="150%"
            height="170%"
          >
            <feGaussianBlur stdDeviation="1.55" result="softBlur" />
            <feComponentTransfer in="softBlur" result="tonedBlur">
              <feFuncA type="linear" slope="0.62" />
            </feComponentTransfer>
            <feMerge>
              <feMergeNode in="tonedBlur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Faint base track visible briefly during draw-in on mode 0 */}
        {mode === 0 && (
          <path
            d={WAVE_PATH}
            stroke="rgba(110,109,247,0.16)"
            strokeWidth="4.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {/* Primary waveform with restrained photo-matched soft glow */}
        <motion.path
          d={WAVE_PATH}
          stroke="url(#afxPulseGradLive)"
          strokeWidth="5.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          filter="url(#afxWaveGlowSoft)"
          initial={mode === 0 ? { pathLength: 0, opacity: 0.65 } : { pathLength: 1, opacity: 1 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={
            mode === 0
              ? { duration: 0.8, ease: [0.16, 1, 0.3, 1] }
              : { duration: 0.2 }
          }
        />

        {/* Quick subtle sheen sweep (reverse direction on mode 1 reverse spin) */}
        <motion.path
          d={WAVE_PATH}
          stroke="#e0f2fe"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={{
            pathLength: 0.16,
            pathOffset: mode === 1 ? 0.84 : 0,
            opacity: 0,
          }}
          animate={{
            pathOffset: mode === 1 ? [0.84, 0] : [0, 0.84],
            opacity: [0, 0.72, 0.72, 0],
          }}
          transition={{
            duration: 0.9,
            delay: mode === 0 ? 0.45 : 0.22,
            ease: 'easeInOut',
          }}
        />

        {/* Small delicate peak sparks on pulse burst (mode 0) */}
        {mode === 0 &&
          SPARKS.map((sp, i) => (
            <motion.circle
              key={i}
              cx={sp.cx}
              cy={sp.cy}
              r="1.6"
              fill={sp.color}
              initial={{ x: 0, y: 0, scale: 0, opacity: 0 }}
              animate={{
                x: [0, sp.dx],
                y: [0, sp.dy],
                scale: [0, 1, 0],
                opacity: [0, 0.75, 0],
              }}
              transition={{
                duration: 0.82,
                delay: sp.delay,
                ease: [0.16, 1, 0.3, 1],
              }}
            />
          ))}
      </motion.svg>
    </motion.button>
  );
}
