export interface MkvSubtitleTrack {
  trackNumber: number;
  uid?: string;
  codecId: string;
  format: 'ass' | 'ssa' | 'srt' | 'vtt' | 'bitmap' | 'unknown';
  language: string;
  name: string;
  codecPrivateText: string;
  defaultDurationNs?: number;
  isTextExtractable: boolean;
}

export interface MkvAttachmentFont {
  id: string;
  fileName: string;
  mimeType: string;
  size: number;
  extension: string;
  isFont: boolean;
  data: Uint8Array;
}

export interface MkvScanResult {
  fileName: string;
  fileSize: number;
  timecodeScaleNs: number;
  durationMs: number | null;
  subtitleTracks: MkvSubtitleTrack[];
  attachments: MkvAttachmentFont[];
  hasClusters: boolean;
}

export interface ExtractedSubtitleTrack {
  trackNumber: number;
  fileName: string;
  format: 'ass' | 'ssa' | 'srt' | 'vtt';
  lineCount: number;
  content: string;
}

// EBML IDs (Matroska)
const ID_EBML = 0x1a45dfa3;
const ID_SEGMENT = 0x18538067;
const ID_SEEK_HEAD = 0x114d9b74;
const ID_SEEK = 0x4dbb;
const ID_SEEK_ID = 0x53ab;
const ID_SEEK_POSITION = 0x53ac;
const ID_INFO = 0x1549a966;
const ID_TIMECODE_SCALE = 0x2ad7b1;
const ID_DURATION = 0x4489;
const ID_TRACKS = 0x1654ae6b;
const ID_TRACK_ENTRY = 0xae;
const ID_TRACK_NUMBER = 0xd7;
const ID_TRACK_UID = 0x73c5;
const ID_TRACK_TYPE = 0x83;
const ID_CODEC_ID = 0x86;
const ID_CODEC_PRIVATE = 0x63a2;
const ID_TRACK_NAME = 0x536e;
const ID_LANGUAGE = 0x22b59c;
const ID_LANGUAGE_BCP47 = 0x22b59d;
const ID_DEFAULT_DURATION = 0x23e383;
const ID_ATTACHMENTS = 0x1941a469;
const ID_ATTACHED_FILE = 0x61a7;
const ID_FILE_NAME = 0x466e;
const ID_FILE_MIME_TYPE = 0x4660;
const ID_FILE_DATA = 0x465c;
const ID_CLUSTER = 0x1f43b675;
const ID_CLUSTER_TIMECODE = 0xe7;
const ID_SIMPLE_BLOCK = 0xa3;
const ID_BLOCK_GROUP = 0xa0;
const ID_BLOCK = 0xa1;
const ID_BLOCK_DURATION = 0x9b;

const textDecoder = new TextDecoder('utf-8', { fatal: false });

function readVintId(buf: Uint8Array, pos: number): { id: number; length: number } | null {
  if (pos >= buf.length) return null;
  const first = buf[pos];
  if (first === 0) return null;
  let mask = 0x80;
  let length = 1;
  while (length <= 4 && (first & mask) === 0) {
    mask >>= 1;
    length++;
  }
  if (length > 4 || pos + length > buf.length) return null;
  let id = 0;
  for (let i = 0; i < length; i++) {
    id = id * 256 + buf[pos + i];
  }
  return { id, length };
}

function readVintSize(buf: Uint8Array, pos: number): { value: number; length: number; unknown: boolean } | null {
  if (pos >= buf.length) return null;
  const first = buf[pos];
  if (first === 0) return null;
  let mask = 0x80;
  let length = 1;
  while (length <= 8 && (first & mask) === 0) {
    mask >>= 1;
    length++;
  }
  if (length > 8 || pos + length > buf.length) return null;

  let value = first & (mask - 1);
  let allOnes = value === mask - 1;
  for (let i = 1; i < length; i++) {
    const b = buf[pos + i];
    if (b !== 0xff) allOnes = false;
    value = value * 256 + b;
  }
  return { value, length, unknown: allOnes };
}

function readUInt(buf: Uint8Array, start: number, len: number): number {
  let val = 0;
  for (let i = 0; i < len; i++) {
    val = val * 256 + buf[start + i];
  }
  return val;
}

function readFloat(buf: Uint8Array, start: number, len: number): number {
  const view = new DataView(buf.buffer, buf.byteOffset + start, len);
  if (len === 4) return view.getFloat32(0, false);
  if (len === 8) return view.getFloat64(0, false);
  return 0;
}

function readUtf8(buf: Uint8Array, start: number, len: number): string {
  return textDecoder.decode(buf.subarray(start, start + len)).replace(/\0+$/g, '');
}

async function readFileRange(file: File, start: number, end: number): Promise<Uint8Array> {
  const clampedEnd = Math.min(file.size, Math.max(start, end));
  const ab = await file.slice(start, clampedEnd).arrayBuffer();
  return new Uint8Array(ab);
}

function parseInfo(buf: Uint8Array): { timecodeScaleNs: number; durationRaw: number | null } {
  let pos = 0;
  let timecodeScaleNs = 1_000_000;
  let durationRaw: number | null = null;
  while (pos < buf.length) {
    const idRes = readVintId(buf, pos);
    if (!idRes) break;
    const sizeRes = readVintSize(buf, pos + idRes.length);
    if (!sizeRes || sizeRes.unknown) break;
    const dataStart = pos + idRes.length + sizeRes.length;
    const dataEnd = Math.min(buf.length, dataStart + sizeRes.value);
    if (idRes.id === ID_TIMECODE_SCALE) {
      timecodeScaleNs = readUInt(buf, dataStart, dataEnd - dataStart) || 1_000_000;
    } else if (idRes.id === ID_DURATION) {
      durationRaw = readFloat(buf, dataStart, dataEnd - dataStart);
    }
    pos = dataEnd;
  }
  return { timecodeScaleNs, durationRaw };
}

function classifySubtitleCodec(codecId: string): { format: MkvSubtitleTrack['format']; extractable: boolean } {
  const upper = codecId.toUpperCase();
  if (upper === 'S_TEXT/ASS') return { format: 'ass', extractable: true };
  if (upper === 'S_TEXT/SSA') return { format: 'ssa', extractable: true };
  if (upper === 'S_TEXT/UTF8' || upper === 'S_TEXT/ASCII') return { format: 'srt', extractable: true };
  if (upper === 'S_TEXT/WEBVTT') return { format: 'vtt', extractable: true };
  if (upper.includes('PGS') || upper.includes('VOBSUB') || upper.includes('DVBSUB')) {
    return { format: 'bitmap', extractable: false };
  }
  return { format: 'unknown', extractable: false };
}

function parseTracks(buf: Uint8Array): MkvSubtitleTrack[] {
  const tracks: MkvSubtitleTrack[] = [];
  let pos = 0;
  while (pos < buf.length) {
    const idRes = readVintId(buf, pos);
    if (!idRes) break;
    const sizeRes = readVintSize(buf, pos + idRes.length);
    if (!sizeRes || sizeRes.unknown) break;
    const dataStart = pos + idRes.length + sizeRes.length;
    const dataEnd = Math.min(buf.length, dataStart + sizeRes.value);

    if (idRes.id === ID_TRACK_ENTRY) {
      let tPos = dataStart;
      let trackNumber = 0;
      let trackType = 0;
      let codecId = '';
      let codecPrivateText = '';
      let name = '';
      let language = 'und';
      let defaultDurationNs: number | undefined;
      let uid: string | undefined;

      while (tPos < dataEnd) {
        const tid = readVintId(buf, tPos);
        if (!tid) break;
        const tsize = readVintSize(buf, tPos + tid.length);
        if (!tsize || tsize.unknown) break;
        const ts = tPos + tid.length + tsize.length;
        const te = Math.min(dataEnd, ts + tsize.value);

        if (tid.id === ID_TRACK_NUMBER) trackNumber = readUInt(buf, ts, te - ts);
        else if (tid.id === ID_TRACK_UID) uid = String(readUInt(buf, ts, te - ts));
        else if (tid.id === ID_TRACK_TYPE) trackType = readUInt(buf, ts, te - ts);
        else if (tid.id === ID_CODEC_ID) codecId = readUtf8(buf, ts, te - ts);
        else if (tid.id === ID_CODEC_PRIVATE) codecPrivateText = readUtf8(buf, ts, te - ts);
        else if (tid.id === ID_TRACK_NAME) name = readUtf8(buf, ts, te - ts);
        else if (tid.id === ID_LANGUAGE) language = readUtf8(buf, ts, te - ts) || 'und';
        else if (tid.id === ID_LANGUAGE_BCP47) {
          const bcp = readUtf8(buf, ts, te - ts);
          if (bcp) language = bcp;
        } else if (tid.id === ID_DEFAULT_DURATION) defaultDurationNs = readUInt(buf, ts, te - ts);

        tPos = te;
      }

      // TrackType 0x11 (17) = Subtitle
      if (trackType === 0x11 && trackNumber > 0) {
        const { format, extractable } = classifySubtitleCodec(codecId);
        tracks.push({
          trackNumber,
          uid,
          codecId,
          format,
          language,
          name,
          codecPrivateText,
          defaultDurationNs,
          isTextExtractable: extractable
        });
      }
    }
    pos = dataEnd;
  }
  return tracks;
}

function parseAttachments(buf: Uint8Array): MkvAttachmentFont[] {
  const items: MkvAttachmentFont[] = [];
  let pos = 0;
  let idx = 0;
  while (pos < buf.length) {
    const idRes = readVintId(buf, pos);
    if (!idRes) break;
    const sizeRes = readVintSize(buf, pos + idRes.length);
    if (!sizeRes || sizeRes.unknown) break;
    const dataStart = pos + idRes.length + sizeRes.length;
    const dataEnd = Math.min(buf.length, dataStart + sizeRes.value);

    if (idRes.id === ID_ATTACHED_FILE) {
      let fPos = dataStart;
      let fileName = `attachment_${idx + 1}`;
      let mimeType = 'application/octet-stream';
      let data: Uint8Array = new Uint8Array(0);

      while (fPos < dataEnd) {
        const fid = readVintId(buf, fPos);
        if (!fid) break;
        const fsize = readVintSize(buf, fPos + fid.length);
        if (!fsize || fsize.unknown) break;
        const fs = fPos + fid.length + fsize.length;
        const fe = Math.min(dataEnd, fs + fsize.value);

        if (fid.id === ID_FILE_NAME) fileName = readUtf8(buf, fs, fe - fs) || fileName;
        else if (fid.id === ID_FILE_MIME_TYPE) mimeType = readUtf8(buf, fs, fe - fs) || mimeType;
        else if (fid.id === ID_FILE_DATA) data = buf.slice(fs, fe);

        fPos = fe;
      }

      const ext = (fileName.split('.').pop() || '').toLowerCase();
      const isFont =
        ['ttf', 'otf', 'woff', 'woff2', 'ttc'].includes(ext) ||
        mimeType.toLowerCase().includes('font') ||
        mimeType.toLowerCase().includes('truetype') ||
        mimeType.toLowerCase().includes('opentype');

      items.push({
        id: `att_${idx}_${fileName}`,
        fileName,
        mimeType,
        size: data.byteLength,
        extension: ext,
        isFont,
        data
      });
      idx++;
    }
    pos = dataEnd;
  }
  return items;
}

function parseSeekHead(buf: Uint8Array): Array<{ id: number; segmentOffset: number }> {
  const seeks: Array<{ id: number; segmentOffset: number }> = [];
  let pos = 0;
  while (pos < buf.length) {
    const idRes = readVintId(buf, pos);
    if (!idRes) break;
    const sizeRes = readVintSize(buf, pos + idRes.length);
    if (!sizeRes || sizeRes.unknown) break;
    const dataStart = pos + idRes.length + sizeRes.length;
    const dataEnd = Math.min(buf.length, dataStart + sizeRes.value);

    if (idRes.id === ID_SEEK) {
      let sPos = dataStart;
      let seekId = 0;
      let seekPos = -1;
      while (sPos < dataEnd) {
        const sid = readVintId(buf, sPos);
        if (!sid) break;
        const ssize = readVintSize(buf, sPos + sid.length);
        if (!ssize || ssize.unknown) break;
        const ss = sPos + sid.length + ssize.length;
        const se = Math.min(dataEnd, ss + ssize.value);
        if (sid.id === ID_SEEK_ID) seekId = readUInt(buf, ss, se - ss);
        else if (sid.id === ID_SEEK_POSITION) seekPos = readUInt(buf, ss, se - ss);
        sPos = se;
      }
      if (seekId && seekPos >= 0) {
        seeks.push({ id: seekId, segmentOffset: seekPos });
      }
    }
    pos = dataEnd;
  }
  return seeks;
}

/**
 * Fast header-only scan of an MKV/WebM file.
 * Reads EBML header, Segment, SeekHead, Info, Tracks, and Attachments without scanning video clusters.
 */
export async function scanMkvFile(file: File): Promise<MkvScanResult> {
  const headerBuf = await readFileRange(file, 0, Math.min(file.size, 65536));
  let pos = 0;

  // Skip EBML header if present
  const firstId = readVintId(headerBuf, pos);
  if (!firstId) {
    throw new Error('Invalid MKV/EBML file header');
  }
  if (firstId.id === ID_EBML) {
    const ebmlSize = readVintSize(headerBuf, pos + firstId.length);
    if (!ebmlSize || ebmlSize.unknown) throw new Error('Invalid EBML header size');
    pos += firstId.length + ebmlSize.length + ebmlSize.value;
  }

  // Expect Segment
  const segId = readVintId(headerBuf, pos);
  if (!segId || segId.id !== ID_SEGMENT) {
    throw new Error('Matroska Segment not found. Make sure this is a valid .mkv/.webm file.');
  }
  const segSize = readVintSize(headerBuf, pos + segId.length);
  if (!segSize) throw new Error('Invalid Segment size');
  const segmentDataStart = pos + segId.length + segSize.length;
  const segmentEnd = segSize.unknown ? file.size : Math.min(file.size, segmentDataStart + segSize.value);

  let timecodeScaleNs = 1_000_000;
  let durationRaw: number | null = null;
  let subtitleTracks: MkvSubtitleTrack[] = [];
  let attachments: MkvAttachmentFont[] = [];
  let hasClusters = false;

  let gotInfo = false;
  let gotTracks = false;
  let gotAttachments = false;

  const seekTargets: Array<{ id: number; absOffset: number }> = [];

  const readElementAt = async (absOffset: number): Promise<{ id: number; dataStart: number; dataEnd: number } | null> => {
    if (absOffset >= segmentEnd) return null;
    const probe = await readFileRange(file, absOffset, Math.min(segmentEnd, absOffset + 16));
    const idRes = readVintId(probe, 0);
    if (!idRes) return null;
    const sizeRes = readVintSize(probe, idRes.length);
    if (!sizeRes) return null;
    const dataStart = absOffset + idRes.length + sizeRes.length;
    const dataEnd = sizeRes.unknown ? segmentEnd : Math.min(segmentEnd, dataStart + sizeRes.value);
    return { id: idRes.id, dataStart, dataEnd };
  };

  // Walk top-level Segment children at the beginning until we hit first Cluster (or finish SeekHead/Tracks/Attachments)
  let cursor = segmentDataStart;
  let steps = 0;
  while (cursor < segmentEnd && steps < 64) {
    steps++;
    const el = await readElementAt(cursor);
    if (!el) break;

    if (el.id === ID_CLUSTER) {
      hasClusters = true;
      break;
    }

    const byteLen = el.dataEnd - el.dataStart;
    if (el.id === ID_SEEK_HEAD && byteLen <= 1024 * 1024) {
      const buf = await readFileRange(file, el.dataStart, el.dataEnd);
      const seeks = parseSeekHead(buf);
      for (const s of seeks) {
        if (s.id === ID_INFO || s.id === ID_TRACKS || s.id === ID_ATTACHMENTS) {
          seekTargets.push({ id: s.id, absOffset: segmentDataStart + s.segmentOffset });
        }
      }
    } else if (el.id === ID_INFO && byteLen <= 1024 * 1024) {
      const buf = await readFileRange(file, el.dataStart, el.dataEnd);
      const info = parseInfo(buf);
      timecodeScaleNs = info.timecodeScaleNs;
      durationRaw = info.durationRaw;
      gotInfo = true;
    } else if (el.id === ID_TRACKS && byteLen <= 8 * 1024 * 1024) {
      const buf = await readFileRange(file, el.dataStart, el.dataEnd);
      subtitleTracks = parseTracks(buf);
      gotTracks = true;
    } else if (el.id === ID_ATTACHMENTS && byteLen <= 128 * 1024 * 1024) {
      const buf = await readFileRange(file, el.dataStart, el.dataEnd);
      attachments = parseAttachments(buf);
      gotAttachments = true;
    }

    cursor = el.dataEnd;
  }

  // If SeekHead pointed to Info/Tracks/Attachments stored at the end of the MKV, jump directly there!
  for (const target of seekTargets) {
    if (target.id === ID_INFO && gotInfo) continue;
    if (target.id === ID_TRACKS && gotTracks) continue;
    if (target.id === ID_ATTACHMENTS && gotAttachments) continue;
    const el = await readElementAt(target.absOffset);
    if (!el) continue;
    const byteLen = el.dataEnd - el.dataStart;
    if (el.id === ID_INFO && !gotInfo && byteLen <= 1024 * 1024) {
      const buf = await readFileRange(file, el.dataStart, el.dataEnd);
      const info = parseInfo(buf);
      timecodeScaleNs = info.timecodeScaleNs;
      durationRaw = info.durationRaw;
      gotInfo = true;
    } else if (el.id === ID_TRACKS && !gotTracks && byteLen <= 8 * 1024 * 1024) {
      const buf = await readFileRange(file, el.dataStart, el.dataEnd);
      subtitleTracks = parseTracks(buf);
      gotTracks = true;
    } else if (el.id === ID_ATTACHMENTS && !gotAttachments && byteLen <= 128 * 1024 * 1024) {
      const buf = await readFileRange(file, el.dataStart, el.dataEnd);
      attachments = parseAttachments(buf);
      gotAttachments = true;
    }
  }

  const durationMs = durationRaw !== null ? Math.round((durationRaw * timecodeScaleNs) / 1_000_000) : null;

  return {
    fileName: file.name,
    fileSize: file.size,
    timecodeScaleNs,
    durationMs,
    subtitleTracks,
    attachments,
    hasClusters
  };
}

interface RawSubtitlePacket {
  trackNumber: number;
  startMs: number;
  durationMs: number | null;
  payload: string;
}

function formatAssTimestamp(msTotal: number): string {
  const clamped = Math.max(0, Math.round(msTotal));
  const cs = Math.floor((clamped % 1000) / 10);
  const totalSec = Math.floor(clamped / 1000);
  const s = totalSec % 60;
  const totalMin = Math.floor(totalSec / 60);
  const m = totalMin % 60;
  const h = Math.floor(totalMin / 60);
  return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
}

function formatSrtTimestamp(msTotal: number): string {
  const clamped = Math.max(0, Math.round(msTotal));
  const ms = clamped % 1000;
  const totalSec = Math.floor(clamped / 1000);
  const s = totalSec % 60;
  const totalMin = Math.floor(totalSec / 60);
  const m = totalMin % 60;
  const h = Math.floor(totalMin / 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')},${String(ms).padStart(3, '0')}`;
}

function parseBlockHeader(buf: Uint8Array, start: number, end: number): { trackNumber: number; relTimecode: number; payloadStart: number } | null {
  if (start >= end) return null;
  const trackVint = readVintSize(buf, start);
  if (!trackVint) return null;
  const afterTrack = start + trackVint.length;
  if (afterTrack + 3 > end) return null;
  const view = new DataView(buf.buffer, buf.byteOffset + afterTrack, 2);
  const relTimecode = view.getInt16(0, false);
  // flags byte at afterTrack + 2 (subtitle blocks are unlaced)
  return {
    trackNumber: trackVint.value,
    relTimecode,
    payloadStart: afterTrack + 3
  };
}

/**
 * Streams through MKV Clusters in chunks to extract embedded text subtitle tracks (ASS/SSA/SRT/VTT).
 * Skips video/audio block payloads to keep memory low even on multi-GB MKVs.
 */
export async function extractMkvSubtitles(
  file: File,
  tracks: MkvSubtitleTrack[],
  timecodeScaleNs: number,
  onProgress?: (percent: number) => void
): Promise<ExtractedSubtitleTrack[]> {
  const targetTracks = tracks.filter((t) => t.isTextExtractable);
  if (targetTracks.length === 0) return [];

  const targetSet = new Set(targetTracks.map((t) => t.trackNumber));
  const packetsByTrack = new Map<number, RawSubtitlePacket[]>();
  for (const t of targetTracks) packetsByTrack.set(t.trackNumber, []);

  const scaleMs = timecodeScaleNs / 1_000_000;

  // Locate Segment start
  const headProbe = await readFileRange(file, 0, Math.min(file.size, 65536));
  let pos = 0;
  const firstId = readVintId(headProbe, pos);
  if (firstId && firstId.id === ID_EBML) {
    const es = readVintSize(headProbe, pos + firstId.length);
    if (es && !es.unknown) pos += firstId.length + es.length + es.value;
  }
  const segId = readVintId(headProbe, pos);
  if (!segId || segId.id !== ID_SEGMENT) throw new Error('Invalid MKV Segment');
  const segSize = readVintSize(headProbe, pos + segId.length);
  if (!segSize) throw new Error('Invalid MKV Segment size');
  const segmentDataStart = pos + segId.length + segSize.length;
  const segmentEnd = segSize.unknown ? file.size : Math.min(file.size, segmentDataStart + segSize.value);

  const readHeaderAt = async (absOffset: number): Promise<{ id: number; dataStart: number; dataEnd: number } | null> => {
    if (absOffset >= segmentEnd) return null;
    const probe = await readFileRange(file, absOffset, Math.min(segmentEnd, absOffset + 16));
    const idRes = readVintId(probe, 0);
    if (!idRes) return null;
    const sizeRes = readVintSize(probe, idRes.length);
    if (!sizeRes) return null;
    const dataStart = absOffset + idRes.length + sizeRes.length;
    const dataEnd = sizeRes.unknown ? segmentEnd : Math.min(segmentEnd, dataStart + sizeRes.value);
    return { id: idRes.id, dataStart, dataEnd };
  };

  let cursor = segmentDataStart;
  let lastReportedPct = -1;

  while (cursor < segmentEnd) {
    const el = await readHeaderAt(cursor);
    if (!el) break;

    if (onProgress) {
      const pct = Math.min(99, Math.floor(((cursor - segmentDataStart) / Math.max(1, segmentEnd - segmentDataStart)) * 100));
      if (pct !== lastReportedPct) {
        lastReportedPct = pct;
        onProgress(pct);
      }
    }

    if (el.id !== ID_CLUSTER) {
      cursor = el.dataEnd;
      continue;
    }

    // Parse inside Cluster without loading giant cluster if > 16MB, or read element-by-element in a sliding buffer
    let clusterTimecode = 0;
    const clusterLen = el.dataEnd - el.dataStart;

    if (clusterLen <= 16 * 1024 * 1024) {
      const cBuf = await readFileRange(file, el.dataStart, el.dataEnd);
      let cPos = 0;
      while (cPos < cBuf.length) {
        const cid = readVintId(cBuf, cPos);
        if (!cid) break;
        const csize = readVintSize(cBuf, cPos + cid.length);
        if (!csize) break;
        const cs = cPos + cid.length + csize.length;
        const ce = csize.unknown ? cBuf.length : Math.min(cBuf.length, cs + csize.value);

        if (cid.id === ID_CLUSTER_TIMECODE) {
          clusterTimecode = readUInt(cBuf, cs, ce - cs);
        } else if (cid.id === ID_SIMPLE_BLOCK) {
          const blk = parseBlockHeader(cBuf, cs, ce);
          if (blk && targetSet.has(blk.trackNumber)) {
            const startMs = (clusterTimecode + blk.relTimecode) * scaleMs;
            const payload = readUtf8(cBuf, blk.payloadStart, ce - blk.payloadStart);
            packetsByTrack.get(blk.trackNumber)!.push({
              trackNumber: blk.trackNumber,
              startMs,
              durationMs: null,
              payload
            });
          }
        } else if (cid.id === ID_BLOCK_GROUP) {
          let gPos = cs;
          let blkInfo: { trackNumber: number; relTimecode: number; payload: string } | null = null;
          let durationUnits: number | null = null;
          while (gPos < ce) {
            const gid = readVintId(cBuf, gPos);
            if (!gid) break;
            const gsize = readVintSize(cBuf, gPos + gid.length);
            if (!gsize || gsize.unknown) break;
            const gs = gPos + gid.length + gsize.length;
            const ge = Math.min(ce, gs + gsize.value);
            if (gid.id === ID_BLOCK) {
              const blk = parseBlockHeader(cBuf, gs, ge);
              if (blk && targetSet.has(blk.trackNumber)) {
                blkInfo = {
                  trackNumber: blk.trackNumber,
                  relTimecode: blk.relTimecode,
                  payload: readUtf8(cBuf, blk.payloadStart, ge - blk.payloadStart)
                };
              }
            } else if (gid.id === ID_BLOCK_DURATION) {
              durationUnits = readUInt(cBuf, gs, ge - gs);
            }
            gPos = ge;
          }
          if (blkInfo) {
            packetsByTrack.get(blkInfo.trackNumber)!.push({
              trackNumber: blkInfo.trackNumber,
              startMs: (clusterTimecode + blkInfo.relTimecode) * scaleMs,
              durationMs: durationUnits !== null ? durationUnits * scaleMs : null,
              payload: blkInfo.payload
            });
          }
        }
        cPos = ce;
      }
      cursor = el.dataEnd;
    } else {
      // Fallback for huge/streaming cluster: walk headers one by one
      let cPos = el.dataStart;
      while (cPos < el.dataEnd) {
        const sub = await readHeaderAt(cPos);
        if (!sub) break;
        if (sub.id === ID_CLUSTER_TIMECODE) {
          const b = await readFileRange(file, sub.dataStart, sub.dataEnd);
          clusterTimecode = readUInt(b, 0, b.length);
        } else if (sub.id === ID_SIMPLE_BLOCK && sub.dataEnd - sub.dataStart <= 512 * 1024) {
          const b = await readFileRange(file, sub.dataStart, sub.dataEnd);
          const blk = parseBlockHeader(b, 0, b.length);
          if (blk && targetSet.has(blk.trackNumber)) {
            packetsByTrack.get(blk.trackNumber)!.push({
              trackNumber: blk.trackNumber,
              startMs: (clusterTimecode + blk.relTimecode) * scaleMs,
              durationMs: null,
              payload: readUtf8(b, blk.payloadStart, b.length - blk.payloadStart)
            });
          }
        } else if (sub.id === ID_BLOCK_GROUP && sub.dataEnd - sub.dataStart <= 512 * 1024) {
          const b = await readFileRange(file, sub.dataStart, sub.dataEnd);
          let gPos = 0;
          let blkInfo: { trackNumber: number; relTimecode: number; payload: string } | null = null;
          let durationUnits: number | null = null;
          while (gPos < b.length) {
            const gid = readVintId(b, gPos);
            if (!gid) break;
            const gsize = readVintSize(b, gPos + gid.length);
            if (!gsize || gsize.unknown) break;
            const gs = gPos + gid.length + gsize.length;
            const ge = Math.min(b.length, gs + gsize.value);
            if (gid.id === ID_BLOCK) {
              const blk = parseBlockHeader(b, gs, ge);
              if (blk && targetSet.has(blk.trackNumber)) {
                blkInfo = {
                  trackNumber: blk.trackNumber,
                  relTimecode: blk.relTimecode,
                  payload: readUtf8(b, blk.payloadStart, ge - blk.payloadStart)
                };
              }
            } else if (gid.id === ID_BLOCK_DURATION) {
              durationUnits = readUInt(b, gs, ge - gs);
            }
            gPos = ge;
          }
          if (blkInfo) {
            packetsByTrack.get(blkInfo.trackNumber)!.push({
              trackNumber: blkInfo.trackNumber,
              startMs: (clusterTimecode + blkInfo.relTimecode) * scaleMs,
              durationMs: durationUnits !== null ? durationUnits * scaleMs : null,
              payload: blkInfo.payload
            });
          }
        }
        cPos = sub.dataEnd;
      }
      cursor = el.dataEnd;
    }
  }

  onProgress?.(100);

  const baseName = file.name.replace(/\.(mkv|webm|mka)$/i, '');
  const results: ExtractedSubtitleTrack[] = [];

  for (const track of targetTracks) {
    const pkts = packetsByTrack.get(track.trackNumber) || [];
    pkts.sort((a, b) => a.startMs - b.startMs);

    const langTag = track.language && track.language !== 'und' ? `.${track.language}` : '';
    const outFileName = `${baseName}${langTag}.track${track.trackNumber}.${track.format}`;

    if (track.format === 'ass' || track.format === 'ssa') {
      const headerBase = (track.codecPrivateText || '').trim() ||
        `[Script Info]\nScriptType: v4.00+\nPlayResX: 1920\nPlayResY: 1080\n\n[V4+ Styles]\nFormat: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding\nStyle: Default,Arial,48,&H00FFFFFF,&H000000FF,&H00000000,&H64000000,0,0,0,0,100,100,0,0,1,2,1,2,20,20,20,1`;

      const hasEventsSection = /\[Events\]/i.test(headerBase);
      const eventsHeader = hasEventsSection
        ? ''
        : `\n\n[Events]\nFormat: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text`;

      const dialogueLines: string[] = [];
      const sortedEntries: Array<{ readOrder: number; startMs: number; line: string }> = [];

      for (let i = 0; i < pkts.length; i++) {
        const p = pkts[i];
        const dur = p.durationMs ?? (track.defaultDurationNs ? track.defaultDurationNs / 1_000_000 : 2500);
        const startStr = formatAssTimestamp(p.startMs);
        const endStr = formatAssTimestamp(p.startMs + dur);

        // Matroska S_TEXT/ASS payload: ReadOrder,Layer,Style,Name,MarginL,MarginR,MarginV,Effect,Text
        const parts = p.payload.split(',');
        let readOrder = i;
        let layer = '0';
        let style = 'Default';
        let name = '';
        let marginL = '0';
        let marginR = '0';
        let marginV = '0';
        let effect = '';
        let text = p.payload;

        if (parts.length >= 9) {
          readOrder = parseInt(parts[0], 10);
          if (Number.isNaN(readOrder)) readOrder = i;
          layer = parts[1] || '0';
          style = parts[2] || 'Default';
          name = parts[3] || '';
          marginL = parts[4] || '0';
          marginR = parts[5] || '0';
          marginV = parts[6] || '0';
          effect = parts[7] || '';
          text = parts.slice(8).join(',');
        }

        const line = `Dialogue: ${layer},${startStr},${endStr},${style},${name},${marginL},${marginR},${marginV},${effect},${text}`;
        sortedEntries.push({ readOrder, startMs: p.startMs, line });
      }

      sortedEntries.sort((a, b) => a.readOrder - b.readOrder || a.startMs - b.startMs);
      for (const e of sortedEntries) dialogueLines.push(e.line);

      const content = `${headerBase}${eventsHeader}\n${dialogueLines.join('\n')}\n`;
      results.push({
        trackNumber: track.trackNumber,
        fileName: outFileName,
        format: track.format,
        lineCount: dialogueLines.length,
        content
      });
    } else if (track.format === 'vtt') {
      const blocks = pkts.map((p) => {
        const dur = p.durationMs ?? 2500;
        const start = formatSrtTimestamp(p.startMs).replace(',', '.');
        const end = formatSrtTimestamp(p.startMs + dur).replace(',', '.');
        return `${start} --> ${end}\n${p.payload.trim()}`;
      });
      results.push({
        trackNumber: track.trackNumber,
        fileName: outFileName,
        format: 'vtt',
        lineCount: blocks.length,
        content: `WEBVTT\n\n${blocks.join('\n\n')}\n`
      });
    } else {
      const blocks = pkts.map((p, idx) => {
        const dur = p.durationMs ?? 2500;
        const start = formatSrtTimestamp(p.startMs);
        const end = formatSrtTimestamp(p.startMs + dur);
        return `${idx + 1}\n${start} --> ${end}\n${p.payload.trim()}`;
      });
      results.push({
        trackNumber: track.trackNumber,
        fileName: outFileName,
        format: 'srt',
        lineCount: blocks.length,
        content: `${blocks.join('\n\n')}\n`
      });
    }
  }

  return results;
}

