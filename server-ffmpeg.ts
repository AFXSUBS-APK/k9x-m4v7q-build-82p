import type { Express, Request, Response } from "express";
import { spawn, type ChildProcess } from "child_process";
import crypto from "crypto";
import fs from "fs";
import os from "os";
import path from "path";

const TEMP_ROOT = path.resolve(os.tmpdir(), "afx-ffmpeg-studio");
const PUBLIC_FONTS_DIR = path.resolve(process.cwd(), "public", "fonts");

const MAX_UPLOAD_BYTES = 450 * 1024 * 1024; // 450 MB
const MAX_FONT_BYTES = 15 * 1024 * 1024; // 15 MB
const MAX_ASS_BYTES = 5 * 1024 * 1024; // 5 MB
const MAX_CONCURRENT_RENDERS = 2;
const SESSION_TTL_MS = 45 * 60 * 1000; // 45 minutes
const RENDER_TIMEOUT_MS = 15 * 60 * 1000; // 15 minutes

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const ALLOWED_MEDIA_EXTS = new Set([
  ".mp4", ".mkv", ".webm", ".mov", ".avi", ".m4v", ".ts", ".flv", ".wmv",
  ".mp3", ".wav", ".m4a", ".aac", ".flac", ".ogg"
]);
const ALLOWED_FONT_EXTS = new Set([".ttf", ".otf", ".woff", ".woff2"]);

const ALLOWED_OUTPUT_FORMATS = new Set(["mp4", "mkv", "webm"]);
const ALLOWED_PRESETS = new Set(["ultrafast", "superfast", "veryfast", "faster", "fast", "medium"]);
const ALLOWED_AUDIO_MODES = new Set(["copy", "aac", "opus", "mute"]);
const ALLOWED_RESOLUTIONS = new Set(["source", "1920x1080", "1280x720", "854x480", "720x1280"]);

export interface ProbeInfo {
  duration: number;
  width: number;
  height: number;
  fps: number;
  formatName: string;
  sizeBytes: number;
  videoCodec: string | null;
  audioCodec: string | null;
  audioChannels: number;
  audioSampleRate: number;
  hasVideo: boolean;
  hasAudio: boolean;
}

interface RenderJobState {
  status: "idle" | "running" | "done" | "error" | "cancelled";
  progress: number;
  currentTimeSec: number;
  totalDurationSec: number;
  speed: string;
  fps: number;
  outputFileName: string | null;
  outputPath: string | null;
  outputSizeBytes: number;
  error: string | null;
  startedAt: number | null;
  completedAt: number | null;
  commandSummary: string;
  stderrTail: string[];
  process: ChildProcess | null;
}

interface MediaSession {
  id: string;
  dir: string;
  fontsDir: string;
  inputPath: string;
  originalName: string;
  sizeBytes: number;
  probe: ProbeInfo | null;
  createdAt: number;
  lastAccessAt: number;
  uploadedFonts: string[];
  job: RenderJobState;
}

const sessions = new Map<string, MediaSession>();

function ensureDir(dirPath: string) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

function resolveInside(baseDir: string, fileName: string): string {
  const safeBase = path.basename(fileName);
  const resolved = path.resolve(baseDir, safeBase);
  const normalizedBase = path.resolve(baseDir);
  if (!resolved.startsWith(normalizedBase + path.sep)) {
    throw new Error("Invalid file path");
  }
  return resolved;
}

function sanitizeBaseName(rawName: string, fallback = "video"): string {
  const base = path.basename(rawName || fallback);
  const dot = base.lastIndexOf(".");
  const stem = dot > 0 ? base.slice(0, dot) : base;
  const cleaned = stem.replace(/[^a-zA-Z0-9._ -]/g, "_").replace(/\s+/g, " ").trim();
  return (cleaned || fallback).slice(0, 80);
}

function sanitizeMediaExt(rawName: string): string {
  const ext = path.extname(rawName || "").toLowerCase();
  if (ALLOWED_MEDIA_EXTS.has(ext)) return ext;
  return ".mp4";
}

function escapeFfmpegFilterPath(value: string): string {
  return value
    .replace(/\\/g, "/")
    .replace(/:/g, "\\:")
    .replace(/'/g, "\\'")
    .replace(/\[/g, "\\[")
    .replace(/\]/g, "\\]")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;");
}

function getActiveRenderCount(): number {
  let count = 0;
  for (const s of sessions.values()) {
    if (s.job.status === "running") count++;
  }
  return count;
}

function cleanupSession(sessionId: string) {
  const session = sessions.get(sessionId);
  if (!session) return;
  if (session.job.process) {
    try {
      session.job.process.kill("SIGKILL");
    } catch {
      // ignore
    }
    session.job.process = null;
  }
  sessions.delete(sessionId);
  try {
    fs.rmSync(session.dir, { recursive: true, force: true });
  } catch {
    // ignore
  }
}

function getValidSession(sessionId: string): MediaSession | null {
  if (!UUID_REGEX.test(sessionId)) return null;
  const session = sessions.get(sessionId);
  if (!session) return null;
  session.lastAccessAt = Date.now();
  return session;
}

function copyDefaultFontsToSession(targetFontsDir: string) {
  ensureDir(targetFontsDir);
  if (!fs.existsSync(PUBLIC_FONTS_DIR)) return;
  try {
    const entries = fs.readdirSync(PUBLIC_FONTS_DIR);
    for (const entry of entries) {
      const ext = path.extname(entry).toLowerCase();
      if (!ALLOWED_FONT_EXTS.has(ext)) continue;
      const src = path.resolve(PUBLIC_FONTS_DIR, entry);
      if (!src.startsWith(PUBLIC_FONTS_DIR + path.sep)) continue;
      const dst = resolveInside(targetFontsDir, entry);
      if (!fs.existsSync(dst)) {
        fs.copyFileSync(src, dst);
      }
    }
  } catch {
    // ignore font copy failure
  }
}

function runProcessCapture(
  cmd: string,
  args: string[],
  timeoutMs = 15000
): Promise<{ code: number | null; stdout: string; stderr: string }> {
  return new Promise((resolve) => {
    let stdout = "";
    let stderr = "";
    let finished = false;
    const proc = spawn(cmd, args, { shell: false });

    const timer = setTimeout(() => {
      if (!finished) {
        finished = true;
        try {
          proc.kill("SIGKILL");
        } catch {
          // ignore
        }
        resolve({ code: -1, stdout, stderr: stderr + "\nTimed out" });
      }
    }, timeoutMs);

    proc.stdout.on("data", (chunk: Buffer) => {
      if (stdout.length < 2 * 1024 * 1024) stdout += chunk.toString("utf8");
    });
    proc.stderr.on("data", (chunk: Buffer) => {
      if (stderr.length < 512 * 1024) stderr += chunk.toString("utf8");
    });
    proc.on("error", (err) => {
      if (!finished) {
        finished = true;
        clearTimeout(timer);
        resolve({ code: -1, stdout, stderr: err.message });
      }
    });
    proc.on("close", (code) => {
      if (!finished) {
        finished = true;
        clearTimeout(timer);
        resolve({ code, stdout, stderr });
      }
    });
  });
}

function parseFps(rate?: string): number {
  if (!rate || typeof rate !== "string") return 0;
  const parts = rate.split("/");
  if (parts.length === 2) {
    const num = Number(parts[0]);
    const den = Number(parts[1]);
    if (Number.isFinite(num) && Number.isFinite(den) && den > 0) {
      return Number((num / den).toFixed(3));
    }
  }
  const val = Number(rate);
  return Number.isFinite(val) ? Number(val.toFixed(3)) : 0;
}

async function probeMedia(filePath: string, sizeBytes: number): Promise<ProbeInfo | null> {
  const result = await runProcessCapture(
    "ffprobe",
    ["-v", "quiet", "-print_format", "json", "-show_format", "-show_streams", filePath],
    20000
  );
  if (result.code !== 0 || !result.stdout) return null;
  try {
    const parsed = JSON.parse(result.stdout);
    const streams: any[] = Array.isArray(parsed.streams) ? parsed.streams : [];
    const videoStream = streams.find((s) => s.codec_type === "video" && s.disposition?.attached_pic !== 1);
    const audioStream = streams.find((s) => s.codec_type === "audio");
    const duration = Number(parsed.format?.duration || videoStream?.duration || audioStream?.duration || 0);
    return {
      duration: Number.isFinite(duration) ? duration : 0,
      width: Number(videoStream?.width || 0),
      height: Number(videoStream?.height || 0),
      fps: parseFps(videoStream?.avg_frame_rate || videoStream?.r_frame_rate),
      formatName: String(parsed.format?.format_name || "unknown"),
      sizeBytes,
      videoCodec: videoStream?.codec_name ? String(videoStream.codec_name) : null,
      audioCodec: audioStream?.codec_name ? String(audioStream.codec_name) : null,
      audioChannels: Number(audioStream?.channels || 0),
      audioSampleRate: Number(audioStream?.sample_rate || 0),
      hasVideo: Boolean(videoStream),
      hasAudio: Boolean(audioStream),
    };
  } catch {
    return null;
  }
}

function parseTimeToSeconds(raw: string): number {
  const match = raw.match(/(\d+):(\d{2}):(\d{2}\.?\d*)/);
  if (!match) return 0;
  return Number(match[1]) * 3600 + Number(match[2]) * 60 + Number(match[3]);
}

function publicJobView(session: MediaSession) {
  const j = session.job;
  return {
    status: j.status,
    progress: j.progress,
    currentTimeSec: Number(j.currentTimeSec.toFixed(2)),
    totalDurationSec: Number(j.totalDurationSec.toFixed(2)),
    speed: j.speed,
    fps: j.fps,
    outputFileName: j.outputFileName,
    outputSizeBytes: j.outputSizeBytes,
    error: j.error,
    startedAt: j.startedAt,
    completedAt: j.completedAt,
    commandSummary: j.commandSummary,
    downloadUrl: j.status === "done" && j.outputFileName ? `/api/ffmpeg/session/${session.id}/download` : null,
  };
}

let cachedCaps: {
  ffmpegAvailable: boolean;
  ffprobeAvailable: boolean;
  libassEnabled: boolean;
  subtitlesFilterEnabled: boolean;
  libx264Enabled: boolean;
  libvpxVp9Enabled: boolean;
  ffmpegVersion: string;
  bundledFonts: string[];
  checkedAt: number;
} | null = null;

async function detectCapabilities() {
  if (cachedCaps && Date.now() - cachedCaps.checkedAt < 5 * 60 * 1000) {
    return cachedCaps;
  }
  const [ver, filters, encoders] = await Promise.all([
    runProcessCapture("ffmpeg", ["-version"], 8000),
    runProcessCapture("ffmpeg", ["-hide_banner", "-filters"], 8000),
    runProcessCapture("ffmpeg", ["-hide_banner", "-encoders"], 8000),
  ]);
  const ffprobeRes = await runProcessCapture("ffprobe", ["-version"], 8000);

  const firstLine = ver.stdout.split("\n")[0]?.trim() || "";
  const libassEnabled = /\bass\s+V->V\b/.test(filters.stdout);
  const subtitlesFilterEnabled = /\bsubtitles\s+V->V\b/.test(filters.stdout);
  const libx264Enabled = /\blibx264\b/.test(encoders.stdout);
  const libvpxVp9Enabled = /\blibvpx-vp9\b/.test(encoders.stdout);

  let bundledFonts: string[] = [];
  if (fs.existsSync(PUBLIC_FONTS_DIR)) {
    bundledFonts = fs
      .readdirSync(PUBLIC_FONTS_DIR)
      .filter((f) => ALLOWED_FONT_EXTS.has(path.extname(f).toLowerCase()));
  }

  cachedCaps = {
    ffmpegAvailable: ver.code === 0,
    ffprobeAvailable: ffprobeRes.code === 0,
    libassEnabled,
    subtitlesFilterEnabled,
    libx264Enabled,
    libvpxVp9Enabled,
    ffmpegVersion: firstLine || "unavailable",
    bundledFonts,
    checkedAt: Date.now(),
  };
  return cachedCaps;
}

export function registerFFmpegRoutes(app: Express) {
  ensureDir(TEMP_ROOT);

  // Periodic cleanup of expired sessions
  const cleanupInterval = setInterval(() => {
    const now = Date.now();
    for (const [id, session] of sessions.entries()) {
      if (session.job.status !== "running" && now - session.lastAccessAt > SESSION_TTL_MS) {
        cleanupSession(id);
      }
    }
  }, 5 * 60 * 1000);
  cleanupInterval.unref?.();

  // 1. Real server capabilities
  app.get("/api/ffmpeg/capabilities", async (_req: Request, res: Response) => {
    try {
      const caps = await detectCapabilities();
      return res.json({
        ...caps,
        maxUploadMB: Math.round(MAX_UPLOAD_BYTES / (1024 * 1024)),
        activeRenders: getActiveRenderCount(),
        maxConcurrentRenders: MAX_CONCURRENT_RENDERS,
      });
    } catch (err: any) {
      return res.status(500).json({ error: err?.message || "Capabilities check failed" });
    }
  });

  // 2. Streaming media upload (handles large MP4/MKV/WebM/audio without RAM buffering)
  app.post("/api/ffmpeg/session/upload", (req: Request, res: Response) => {
    const rawFileName = String(req.headers["x-file-name"] || "video.mp4");
    const decodedName = (() => {
      try {
        return decodeURIComponent(rawFileName);
      } catch {
        return rawFileName;
      }
    })();

    const ext = sanitizeMediaExt(decodedName);
    const originalName = `${sanitizeBaseName(decodedName, "media")}${ext}`;
    const sessionId = crypto.randomUUID();
    const sessionDir = path.resolve(TEMP_ROOT, sessionId);
    const fontsDir = path.resolve(sessionDir, "fonts");
    ensureDir(sessionDir);
    copyDefaultFontsToSession(fontsDir);

    const inputPath = resolveInside(sessionDir, `input${ext}`);
    const writeStream = fs.createWriteStream(inputPath);
    let receivedBytes = 0;
    let aborted = false;

    const failAndCleanup = (statusCode: number, message: string) => {
      if (aborted) return;
      aborted = true;
      writeStream.destroy();
      try {
        fs.rmSync(sessionDir, { recursive: true, force: true });
      } catch {
        // ignore
      }
      if (!res.headersSent) {
        res.status(statusCode).json({ error: message });
      }
    };

    req.on("data", (chunk: Buffer) => {
      receivedBytes += chunk.length;
      if (receivedBytes > MAX_UPLOAD_BYTES) {
        req.pause();
        failAndCleanup(413, `File size limit exceeded (max ${Math.round(MAX_UPLOAD_BYTES / (1024 * 1024))} MB).`);
      }
    });

    req.on("error", (err) => {
      failAndCleanup(500, err.message || "Upload stream error");
    });

    writeStream.on("error", (err) => {
      failAndCleanup(500, err.message || "Disk write failed");
    });

    writeStream.on("finish", async () => {
      if (aborted) return;
      if (receivedBytes === 0) {
        failAndCleanup(400, "Uploaded file empty hai.");
        return;
      }

      const probe = await probeMedia(inputPath, receivedBytes);
      const session: MediaSession = {
        id: sessionId,
        dir: sessionDir,
        fontsDir,
        inputPath,
        originalName,
        sizeBytes: receivedBytes,
        probe,
        createdAt: Date.now(),
        lastAccessAt: Date.now(),
        uploadedFonts: [],
        job: {
          status: "idle",
          progress: 0,
          currentTimeSec: 0,
          totalDurationSec: probe?.duration || 0,
          speed: "",
          fps: 0,
          outputFileName: null,
          outputPath: null,
          outputSizeBytes: 0,
          error: null,
          startedAt: null,
          completedAt: null,
          commandSummary: "",
          stderrTail: [],
          process: null,
        },
      };
      sessions.set(sessionId, session);

      return res.json({
        sessionId,
        fileName: originalName,
        sizeBytes: receivedBytes,
        probe,
      });
    });

    req.pipe(writeStream);
  });

  // 3. Upload a custom font (.ttf/.otf/.woff/.woff2) into session fontsdir for libass
  app.post("/api/ffmpeg/session/:id/font", (req: Request, res: Response) => {
    const session = getValidSession(req.params.id);
    if (!session) return res.status(404).json({ error: "Session expired or not found" });

    if (session.uploadedFonts.length >= 20) {
      return res.status(400).json({ error: "Max 20 custom fonts per session allowed" });
    }

    const rawName = String(req.headers["x-file-name"] || "font.ttf");
    const decoded = (() => {
      try {
        return decodeURIComponent(rawName);
      } catch {
        return rawName;
      }
    })();
    const ext = path.extname(decoded).toLowerCase();
    if (!ALLOWED_FONT_EXTS.has(ext)) {
      return res.status(400).json({ error: "Sirf .ttf, .otf, .woff, .woff2 fonts supported hain" });
    }

    const safeFileName = `${sanitizeBaseName(decoded, "font")}${ext}`;
    const dest = resolveInside(session.fontsDir, safeFileName);
    const writeStream = fs.createWriteStream(dest);
    let size = 0;
    let aborted = false;

    req.on("data", (chunk: Buffer) => {
      size += chunk.length;
      if (size > MAX_FONT_BYTES) {
        aborted = true;
        req.pause();
        writeStream.destroy();
        try {
          fs.rmSync(dest, { force: true });
        } catch {
          // ignore
        }
        if (!res.headersSent) res.status(413).json({ error: "Font file too large (max 15 MB)" });
      }
    });

    writeStream.on("error", () => {
      if (!aborted && !res.headersSent) res.status(500).json({ error: "Font save failed" });
    });

    writeStream.on("finish", () => {
      if (aborted) return;
      if (!session.uploadedFonts.includes(safeFileName)) {
        session.uploadedFonts.push(safeFileName);
      }
      res.json({ ok: true, fileName: safeFileName, sizeBytes: size, uploadedFonts: session.uploadedFonts });
    });

    req.pipe(writeStream);
  });

  // 4. Real FFmpeg audio waveform & RMS extraction (supports MKV, AC3, DTS, HEVC anime rips!)
  app.post("/api/ffmpeg/session/:id/waveform", async (req: Request, res: Response) => {
    const session = getValidSession(req.params.id);
    if (!session) return res.status(404).json({ error: "Session expired or not found" });

    if (session.probe && !session.probe.hasAudio) {
      return res.status(400).json({ error: "Is media file mein koi audio track nahi mila." });
    }

    const peaksPerSecRaw = Number(req.body?.peaksPerSec || 10);
    const peaksPerSec = Math.max(4, Math.min(25, Math.round(peaksPerSecRaw)));
    const sampleRate = 8000;
    const samplesPerBin = Math.floor(sampleRate / peaksPerSec);
    const maxBins = 10 * 3600 * peaksPerSec; // cap safety

    const peaks: number[] = [];
    const rms: number[] = [];
    let binPeak = 0;
    let binSqSum = 0;
    let binCount = 0;
    let remainder = Buffer.alloc(0);
    let stderr = "";
    let finished = false;

    const proc = spawn(
      "ffmpeg",
      [
        "-v", "error",
        "-i", session.inputPath,
        "-vn",
        "-ac", "1",
        "-ar", String(sampleRate),
        "-f", "s16le",
        "pipe:1",
      ],
      { shell: false }
    );

    const timer = setTimeout(() => {
      if (!finished) {
        finished = true;
        try {
          proc.kill("SIGKILL");
        } catch {
          // ignore
        }
        if (!res.headersSent) res.status(504).json({ error: "Waveform extraction timeout" });
      }
    }, 90000);

    proc.stdout.on("data", (chunk: Buffer) => {
      if (peaks.length >= maxBins) return;
      const combined = remainder.length > 0 ? Buffer.concat([remainder, chunk]) : chunk;
      const usableLen = combined.length - (combined.length % 2);
      remainder = combined.subarray(usableLen);

      for (let i = 0; i < usableLen; i += 2) {
        const sample = combined.readInt16LE(i) / 32768;
        const abs = Math.abs(sample);
        if (abs > binPeak) binPeak = abs;
        binSqSum += sample * sample;
        binCount++;

        if (binCount >= samplesPerBin) {
          peaks.push(Number(binPeak.toFixed(4)));
          rms.push(Number(Math.sqrt(binSqSum / binCount).toFixed(4)));
          binPeak = 0;
          binSqSum = 0;
          binCount = 0;
          if (peaks.length >= maxBins) break;
        }
      }
    });

    proc.stderr.on("data", (chunk: Buffer) => {
      if (stderr.length < 4096) stderr += chunk.toString("utf8");
    });

    proc.on("error", (err) => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      res.status(500).json({ error: err.message });
    });

    proc.on("close", (code) => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      if (binCount > 0 && peaks.length < maxBins) {
        peaks.push(Number(binPeak.toFixed(4)));
        rms.push(Number(Math.sqrt(binSqSum / binCount).toFixed(4)));
      }
      if (code !== 0 && peaks.length === 0) {
        return res.status(500).json({ error: stderr.trim() || "FFmpeg audio decode failed" });
      }
      return res.json({
        peaks,
        rms,
        peaksPerSec,
        duration: Number((peaks.length / peaksPerSec).toFixed(3)),
        source: "ffmpeg_pcm",
      });
    });
  });

  // 5. Render a single pixel-accurate libass frame preview as JPEG
  app.post("/api/ffmpeg/session/:id/preview-frame", async (req: Request, res: Response) => {
    const session = getValidSession(req.params.id);
    if (!session) return res.status(404).json({ error: "Session expired or not found" });

    if (session.probe && !session.probe.hasVideo) {
      return res.status(400).json({ error: "Is file mein video stream nahi hai." });
    }

    const assContent = typeof req.body?.assContent === "string" ? req.body.assContent : "";
    if (!assContent || Buffer.byteLength(assContent, "utf8") > MAX_ASS_BYTES) {
      return res.status(400).json({ error: "Valid ASS content required (max 5 MB)" });
    }

    const maxDur = session.probe?.duration || 36000;
    const timestampRaw = Number(req.body?.timestamp ?? 0);
    const timestamp = Number.isFinite(timestampRaw) ? Math.max(0, Math.min(maxDur, timestampRaw)) : 0;

    const assFileName = "preview.ass";
    const assPath = resolveInside(session.dir, assFileName);
    fs.writeFileSync(assPath, assContent, "utf8");

    const format = req.body?.format === "png" ? "png" : "jpeg";
    const isPng = format === "png";
    const filterArg = `ass=filename=${escapeFfmpegFilterPath(assFileName)}:fontsdir=${escapeFfmpegFilterPath("fonts")}`;
    const args = [
      "-v", "error",
      "-i", session.inputPath,
      "-ss", timestamp.toFixed(3),
      "-vf", filterArg,
      "-frames:v", "1",
      ...(isPng ? ["-c:v", "png"] : ["-q:v", "3"]),
      "-f", "image2pipe",
      "pipe:1",
    ];

    const proc = spawn("ffmpeg", args, { cwd: session.dir, shell: false });
    const chunks: Buffer[] = [];
    let stderr = "";
    let finished = false;

    const timer = setTimeout(() => {
      if (!finished) {
        finished = true;
        try {
          proc.kill("SIGKILL");
        } catch {
          // ignore
        }
        if (!res.headersSent) res.status(504).json({ error: "Frame preview timeout" });
      }
    }, 30000);

    proc.stdout.on("data", (chunk: Buffer) => {
      chunks.push(chunk);
    });
    proc.stderr.on("data", (chunk: Buffer) => {
      if (stderr.length < 4096) stderr += chunk.toString("utf8");
    });
    proc.on("error", (err) => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      if (!res.headersSent) res.status(500).json({ error: err.message });
    });
    proc.on("close", (code) => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      const imageBuf = Buffer.concat(chunks);
      if (code !== 0 || imageBuf.length === 0) {
        if (!res.headersSent) {
          res.status(500).json({ error: stderr.trim() || "libass frame render failed" });
        }
        return;
      }
      res.setHeader("Content-Type", isPng ? "image/png" : "image/jpeg");
      res.setHeader("Cache-Control", "no-store");
      if (isPng) {
        const stem = sanitizeBaseName(session.originalName, "frame");
        res.setHeader("Content-Disposition", `inline; filename="${stem}_${timestamp.toFixed(2).replace(".", "-")}s.png"`);
      }
      res.send(imageBuf);
    });
  });

  // 6. Start real FFmpeg + libass hardsub burn-in render job
  app.post("/api/ffmpeg/session/:id/render", (req: Request, res: Response) => {
    const session = getValidSession(req.params.id);
    if (!session) return res.status(404).json({ error: "Session expired or not found" });

    if (session.probe && !session.probe.hasVideo) {
      return res.status(400).json({ error: "Hardsub burn-in ke liye video stream wali file upload karein." });
    }

    if (session.job.status === "running") {
      return res.status(409).json({ error: "Ek render job pehle se chal raha hai." });
    }

    if (getActiveRenderCount() >= MAX_CONCURRENT_RENDERS) {
      return res.status(429).json({ error: "Server abhi busy hai. Thodi der baad try karein." });
    }

    const assContent = typeof req.body?.assContent === "string" ? req.body.assContent : "";
    if (!assContent || Buffer.byteLength(assContent, "utf8") > MAX_ASS_BYTES) {
      return res.status(400).json({ error: "ASS subtitle content required (max 5 MB)" });
    }

    const outputFormatRaw = String(req.body?.outputFormat || "mp4").toLowerCase();
    const outputFormat = ALLOWED_OUTPUT_FORMATS.has(outputFormatRaw) ? outputFormatRaw : "mp4";

    const presetRaw = String(req.body?.preset || "veryfast").toLowerCase();
    const preset = ALLOWED_PRESETS.has(presetRaw) ? presetRaw : "veryfast";

    const crfNum = Math.round(Number(req.body?.crf ?? 20));
    const crf = Number.isFinite(crfNum) ? Math.max(15, Math.min(35, crfNum)) : 20;

    const audioModeRaw = String(req.body?.audioMode || "aac").toLowerCase();
    const audioMode = ALLOWED_AUDIO_MODES.has(audioModeRaw) ? audioModeRaw : "aac";

    const resolutionRaw = String(req.body?.resolution || "source");
    const resolution = ALLOWED_RESOLUTIONS.has(resolutionRaw) ? resolutionRaw : "source";

    const startTimeRaw = req.body?.startTime !== undefined && req.body?.startTime !== "" ? Number(req.body.startTime) : null;
    const endTimeRaw = req.body?.endTime !== undefined && req.body?.endTime !== "" ? Number(req.body.endTime) : null;
    const startTime = startTimeRaw !== null && Number.isFinite(startTimeRaw) && startTimeRaw >= 0 ? startTimeRaw : null;
    const endTime = endTimeRaw !== null && Number.isFinite(endTimeRaw) && endTimeRaw > (startTime || 0) ? endTimeRaw : null;

    const assFileName = "burn_subs.ass";
    const assPath = resolveInside(session.dir, assFileName);
    fs.writeFileSync(assPath, assContent, "utf8");

    const baseStem = sanitizeBaseName(session.originalName, "subtitled");
    const outputFileName = `${baseStem}_hardsub.${outputFormat}`;
    const outputPath = resolveInside(session.dir, outputFileName);
    if (fs.existsSync(outputPath)) {
      try {
        fs.rmSync(outputPath, { force: true });
      } catch {
        // ignore
      }
    }

    const filters: string[] = [];
    if (resolution !== "source") {
      const [w, h] = resolution.split("x");
      filters.push(`scale=${w}:${h}:force_original_aspect_ratio=decrease,pad=${w}:${h}:(ow-iw)/2:(oh-ih)/2`);
    }
    filters.push(`ass=filename=${escapeFfmpegFilterPath(assFileName)}:fontsdir=${escapeFfmpegFilterPath("fonts")}`);

    const args: string[] = ["-y", "-hide_banner", "-i", session.inputPath];
    if (startTime !== null) {
      args.push("-ss", startTime.toFixed(3));
    }
    if (endTime !== null) {
      const clipDur = Math.max(0.2, endTime - (startTime || 0));
      args.push("-t", clipDur.toFixed(3));
    }

    args.push("-vf", filters.join(","));

    if (outputFormat === "webm") {
      args.push("-c:v", "libvpx-vp9", "-crf", String(Math.max(20, crf + 8)), "-b:v", "0", "-deadline", "realtime");
    } else {
      args.push("-c:v", "libx264", "-preset", preset, "-crf", String(crf), "-pix_fmt", "yuv420p");
      if (outputFormat === "mp4") {
        args.push("-movflags", "+faststart");
      }
    }

    if (audioMode === "mute" || (session.probe && !session.probe.hasAudio)) {
      args.push("-an");
    } else if (audioMode === "copy" && outputFormat !== "webm") {
      args.push("-c:a", "copy");
    } else if (audioMode === "opus" || outputFormat === "webm") {
      args.push("-c:a", "libopus", "-b:a", "128k");
    } else {
      args.push("-c:a", "aac", "-b:a", "192k");
    }

    args.push(outputPath);

    const totalDurationSec =
      endTime !== null
        ? Math.max(0.5, endTime - (startTime || 0))
        : Math.max(0.5, (session.probe?.duration || 60) - (startTime || 0));

    session.job = {
      status: "running",
      progress: 0,
      currentTimeSec: 0,
      totalDurationSec,
      speed: "",
      fps: 0,
      outputFileName,
      outputPath,
      outputSizeBytes: 0,
      error: null,
      startedAt: Date.now(),
      completedAt: null,
      commandSummary: `ffmpeg -vf ass=burn_subs.ass:fontsdir=fonts (${outputFormat.toUpperCase()}, CRF ${crf}, ${preset})`,
      stderrTail: [],
      process: null,
    };

    const proc = spawn("ffmpeg", args, { cwd: session.dir, shell: false });
    session.job.process = proc;

    const timeoutHandle = setTimeout(() => {
      if (session.job.status === "running") {
        session.job.status = "error";
        session.job.error = "Render timeout (15 min limit exceeded)";
        session.job.completedAt = Date.now();
        try {
          proc.kill("SIGKILL");
        } catch {
          // ignore
        }
      }
    }, RENDER_TIMEOUT_MS);

    proc.stderr.on("data", (chunk: Buffer) => {
      const text = chunk.toString("utf8");
      const lines = text.split(/[\r\n]+/).filter(Boolean);
      for (const line of lines) {
        session.job.stderrTail.push(line);
        if (session.job.stderrTail.length > 20) session.job.stderrTail.shift();

        const timeMatch = line.match(/time=(\d+:\d{2}:\d{2}\.?\d*)/);
        if (timeMatch) {
          const cur = parseTimeToSeconds(timeMatch[1]);
          session.job.currentTimeSec = cur;
          session.job.progress = Math.min(99, Math.max(1, Math.round((cur / totalDurationSec) * 100)));
        }
        const speedMatch = line.match(/speed=\s*([\d.]+x)/);
        if (speedMatch) session.job.speed = speedMatch[1];

        const fpsMatch = line.match(/fps=\s*([\d.]+)/);
        if (fpsMatch) session.job.fps = Number(fpsMatch[1]) || 0;
      }
    });

    proc.on("error", (err) => {
      clearTimeout(timeoutHandle);
      session.job.process = null;
      if (session.job.status === "running") {
        session.job.status = "error";
        session.job.error = err.message;
        session.job.completedAt = Date.now();
      }
    });

    proc.on("close", (code) => {
      clearTimeout(timeoutHandle);
      session.job.process = null;
      if (session.job.status === "cancelled") {
        return;
      }
      if (code === 0 && fs.existsSync(outputPath)) {
        const stat = fs.statSync(outputPath);
        session.job.status = "done";
        session.job.progress = 100;
        session.job.currentTimeSec = totalDurationSec;
        session.job.outputSizeBytes = stat.size;
        session.job.completedAt = Date.now();
      } else {
        session.job.status = "error";
        const tailMsg = session.job.stderrTail.slice(-4).join(" | ");
        session.job.error = tailMsg || `FFmpeg exited with code ${code}`;
        session.job.completedAt = Date.now();
      }
    });

    return res.json({ ok: true, job: publicJobView(session) });
  });

  // 7. Poll job status
  app.get("/api/ffmpeg/session/:id/status", (req: Request, res: Response) => {
    const session = getValidSession(req.params.id);
    if (!session) return res.status(404).json({ error: "Session expired or not found" });
    return res.json({
      sessionId: session.id,
      fileName: session.originalName,
      probe: session.probe,
      uploadedFonts: session.uploadedFonts,
      job: publicJobView(session),
    });
  });

  // 8. Cancel running render
  app.post("/api/ffmpeg/session/:id/cancel", (req: Request, res: Response) => {
    const session = getValidSession(req.params.id);
    if (!session) return res.status(404).json({ error: "Session expired or not found" });
    if (session.job.process) {
      session.job.status = "cancelled";
      session.job.completedAt = Date.now();
      session.job.error = "Render cancelled by user";
      try {
        session.job.process.kill("SIGKILL");
      } catch {
        // ignore
      }
      session.job.process = null;
    }
    return res.json({ ok: true, job: publicJobView(session) });
  });

  // 9. Download rendered output file
  app.get("/api/ffmpeg/session/:id/download", (req: Request, res: Response) => {
    const session = getValidSession(req.params.id);
    if (!session) return res.status(404).json({ error: "Session expired or not found" });
    if (session.job.status !== "done" || !session.job.outputPath || !session.job.outputFileName) {
      return res.status(404).json({ error: "Output file abhi ready nahi hai" });
    }
    const safePath = resolveInside(session.dir, session.job.outputFileName);
    if (!fs.existsSync(safePath)) {
      return res.status(404).json({ error: "Output file nahi mili" });
    }
    res.setHeader("Content-Disposition", `attachment; filename="${session.job.outputFileName}"`);
    res.sendFile(safePath);
  });

  // 10. Delete session & free disk space
  app.delete("/api/ffmpeg/session/:id", (req: Request, res: Response) => {
    if (!UUID_REGEX.test(req.params.id)) {
      return res.status(400).json({ error: "Invalid session id" });
    }
    cleanupSession(req.params.id);
    return res.json({ ok: true });
  });
}
