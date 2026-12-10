/**
 * Reads what the content rules need from a video file, without ffmpeg: its duration and whether
 * it carries an audio track. MP4 (ISO BMFF boxes) and WebM (EBML elements) are walked just deep
 * enough to find the movie header / segment info and the track types.
 */

export interface VideoFacts {
  /** Seconds. */
  duration: number;
  audio: boolean;
}

export type VideoFormat = 'mp4' | 'webm';

export function probeVideo(bytes: Uint8Array, format: VideoFormat): VideoFacts {
  const facts = format === 'mp4' ? probeMp4(bytes) : probeWebm(bytes);
  if (facts.duration === undefined) throw new Error(`no duration found in the ${format} file`);
  return { duration: facts.duration, audio: facts.audio };
}

interface Partial {
  duration?: number;
  audio: boolean;
}

// --- MP4 -----------------------------------------------------------------------------------------

const MP4_CONTAINERS = new Set(['moov', 'trak', 'mdia']);

function probeMp4(bytes: Uint8Array): Partial {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const facts: Partial = { audio: false };
  const ascii = (at: number) => String.fromCharCode(...bytes.subarray(at, at + 4));

  const walk = (start: number, end: number) => {
    let at = start;
    while (at + 8 <= end) {
      let size = view.getUint32(at);
      const type = ascii(at + 4);
      let header = 8;
      if (size === 1) {
        size = Number(view.getBigUint64(at + 8));
        header = 16;
      } else if (size === 0) {
        size = end - at;
      }
      if (size < header || at + size > end) throw new Error(`malformed mp4 box '${type}'`);
      const body = at + header;
      if (MP4_CONTAINERS.has(type)) walk(body, at + size);
      if (type === 'mvhd') {
        const v1 = bytes[body] === 1;
        const timescale = view.getUint32(body + (v1 ? 20 : 12));
        const duration = v1 ? Number(view.getBigUint64(body + 24)) : view.getUint32(body + 16);
        facts.duration = duration / timescale;
      }
      if (type === 'hdlr' && ascii(body + 8) === 'soun') facts.audio = true;
      at += size;
    }
  };
  walk(0, bytes.length);
  return facts;
}

// --- WebM ----------------------------------------------------------------------------------------

const EBML = {
  segment: 0x18538067,
  info: 0x1549a966,
  timecodeScale: 0x2ad7b1,
  duration: 0x4489,
  tracks: 0x1654ae6b,
  trackEntry: 0xae,
  trackType: 0x83,
} as const;

const WEBM_MASTERS = new Set<number>([EBML.segment, EBML.info, EBML.tracks, EBML.trackEntry]);
const AUDIO_TRACK = 2;

/** Variable-length integer at `at`: its value (marker bit kept for ids) and byte length. */
function vint(bytes: Uint8Array, at: number, keepMarker: boolean) {
  const first = bytes[at];
  if (first === undefined || first === 0) throw new Error('malformed webm element');
  const length = Math.clz32(first) - 23;
  let value = keepMarker ? first : first & (0xff >> length);
  let allOnes = value === 0xff >> length;
  for (let i = 1; i < length; i++) {
    value = value * 256 + bytes[at + i];
    allOnes &&= bytes[at + i] === 0xff;
  }
  return { value, length, unknown: !keepMarker && allOnes };
}

function probeWebm(bytes: Uint8Array): Partial {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const facts: Partial = { audio: false };
  let scale = 1_000_000;
  let rawDuration: number | undefined;

  const uint = (at: number, size: number) => {
    let value = 0;
    for (let i = 0; i < size; i++) value = value * 256 + bytes[at + i];
    return value;
  };

  const walk = (start: number, end: number) => {
    let at = start;
    while (at < end) {
      const id = vint(bytes, at, true);
      const size = vint(bytes, at + id.length, false);
      const body = at + id.length + size.length;
      const stop = size.unknown ? end : Math.min(body + size.value, end);
      if (WEBM_MASTERS.has(id.value)) walk(body, stop);
      else if (size.unknown) return; // an unknown-size element we don't need: nothing after it
      if (id.value === EBML.timecodeScale) scale = uint(body, size.value);
      if (id.value === EBML.duration) {
        rawDuration = size.value === 4 ? view.getFloat32(body) : view.getFloat64(body);
      }
      if (id.value === EBML.trackType && uint(body, size.value) === AUDIO_TRACK) facts.audio = true;
      at = stop;
    }
  };
  walk(0, bytes.length);
  if (rawDuration !== undefined) facts.duration = (rawDuration * scale) / 1e9;
  return facts;
}
