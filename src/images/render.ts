import { join } from 'node:path';
import sharp from 'sharp';
import { actionHue, colors } from '../design/tokens';
import { rasterize } from '../particles/raster';
import { drawShape, hsl } from '../particles/shapes';
import type { Nebula, ShapeSpec } from '../sequence/stages';
import { OG_SIZE, stillKey, type StillFormat, type StillSize } from './paths';

/**
 * Build-time image encoders: the stills of the static path and the Project headers, the link
 * preview cards and the favicons, all drawn from the shape generators. Only the endpoints under
 * `src/pages/` import this module.
 */

/** Points of a still: the desktop count of the live engine. */
const STILL_POINTS = 18_000;
/** Size the shapes are rasterised at; smaller stills are downscaled from it. */
const MASTER = 720;

const masters = new Map<string, Promise<Buffer>>();

/** The shape at rest on a transparent background, as lossless PNG at the master size. */
function master(shape: ShapeSpec): Promise<Buffer> {
  const key = stillKey(shape);
  let png = masters.get(key);
  if (!png) {
    const pixels = rasterize(drawShape(shape, STILL_POINTS), MASTER);
    png = sharp(Buffer.from(pixels.buffer), { raw: { width: MASTER, height: MASTER, channels: 4 } })
      .png()
      .toBuffer();
    masters.set(key, png);
  }
  return png;
}

export async function renderStill(
  shape: ShapeSpec,
  size: StillSize,
  format: StillFormat,
): Promise<Buffer> {
  const image = sharp(await master(shape)).resize(size, size);
  return format === 'avif'
    ? image.avif({ quality: 55, effort: 4 }).toBuffer()
    : image.webp({ quality: 80, alphaQuality: 90 }).toBuffer();
}

// ---------------------------------------------------------------------------------------------
// Link preview cards

// Read from the project root: the build runs there, and bundling would move this module
const font = (file: string) => join(process.cwd(), 'src/assets/fonts/og', file);
const DISPLAY_FONT = font('inter-tight-700.ttf');
const TEXT_FONT = font('inter-400.ttf');

const escapeMarkup = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** One block of text as a transparent image, wrapped at `width`. */
async function text(
  content: string,
  options: { fontfile: string; family: string; px: number; color: string; width: number },
) {
  const { data, info } = await sharp({
    text: {
      text: `<span foreground="${options.color}">${escapeMarkup(content)}</span>`,
      font: `${options.family} ${options.px}`,
      fontfile: options.fontfile,
      width: options.width,
      dpi: 72,
      rgba: true,
      spacing: Math.round(options.px * 0.2),
    },
  })
    .png()
    .toBuffer({ resolveWithObject: true });
  return { input: data, height: info.height };
}

/** The nebula behind a shape, as on the home: two radial glows on near-black. */
function nebulaSvg(width: number, height: number, [a, b]: Nebula): Buffer {
  const css = (h: number, l: number) => {
    const [r, g, bl] = hsl(h, 85, l).map((v) => Math.round(v * 255));
    return `rgb(${r},${g},${bl})`;
  };
  return Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
      <defs>
        <radialGradient id="a" cx="72%" cy="42%" r="55%"><stop offset="0" stop-color="${css(a, 22)}" stop-opacity=".9"/><stop offset="1" stop-color="${css(a, 22)}" stop-opacity="0"/></radialGradient>
        <radialGradient id="b" cx="90%" cy="90%" r="45%"><stop offset="0" stop-color="${css(b, 20)}" stop-opacity=".8"/><stop offset="1" stop-color="${css(b, 20)}" stop-opacity="0"/></radialGradient>
      </defs>
      <rect width="100%" height="100%" fill="${colors.nearBlack}"/>
      <rect width="100%" height="100%" fill="url(#a)"/>
      <rect width="100%" height="100%" fill="url(#b)"/>
    </svg>`,
  );
}

export interface OgCard {
  shape: ShapeSpec;
  nebula: Nebula;
  /** The name: Cédrik's on the home, the Project's on a Project page. */
  heading: string;
  /** The title on the home, the Tagline on a Project page. */
  line: string;
  /** The site's address, at the bottom. */
  site: string;
}

/** A 1200 × 630 JPEG: the shape on the right, the name and its line on the left. */
export async function renderOgCard(card: OgCard): Promise<Buffer> {
  const { width, height } = OG_SIZE;
  const left = 72;
  const textWidth = 560;
  const shapeSize = 600;
  const [heading, line, site] = await Promise.all([
    text(card.heading, {
      fontfile: DISPLAY_FONT,
      family: 'Inter Tight Bold',
      px: 68,
      color: colors.ink,
      width: textWidth,
    }),
    text(card.line, {
      fontfile: TEXT_FONT,
      family: 'Inter',
      px: 34,
      color: colors.ink,
      width: textWidth,
    }),
    text(card.site, {
      fontfile: TEXT_FONT,
      family: 'Inter',
      px: 24,
      color: colors.dim,
      width: textWidth,
    }),
  ]);
  const gap = 24;
  const top = Math.max(48, Math.round((height - heading.height - gap - line.height) / 2) - 20);
  const shape = await sharp(await master(card.shape))
    .resize(shapeSize, shapeSize)
    .toBuffer();
  return sharp(nebulaSvg(width, height, card.nebula))
    .composite([
      { input: shape, left: width - shapeSize - 24, top: Math.round((height - shapeSize) / 2) },
      { input: heading.input, left, top },
      { input: line.input, left, top: top + heading.height + gap },
      { input: site.input, left, top: height - 56 - site.height },
    ])
    .jpeg({ quality: 84, mozjpeg: true })
    .toBuffer();
}

// ---------------------------------------------------------------------------------------------
// Favicons: one SVG source, a teal particle sphere on near-black

/** The favicon's SVG: a small sphere of teal particles, brighter towards the viewer. */
export function faviconSvg(): string {
  const n = 140;
  const golden = Math.PI * (3 - Math.sqrt(5));
  const dots: string[] = [];
  const points = Array.from({ length: n }, (_, i) => {
    const y = 1 - (2 * (i + 0.5)) / n;
    const rad = Math.sqrt(1 - y * y);
    const th = golden * i;
    return { x: Math.cos(th) * rad, y, z: Math.sin(th) * rad };
  }).sort((p, q) => p.z - q.z);
  for (const p of points) {
    const near = (p.z + 1) / 2;
    const [r, g, b] = hsl(actionHue, 80, 32 + near * 40).map((v) => Math.round(v * 255));
    dots.push(
      `<circle cx="${(32 + p.x * 22).toFixed(1)}" cy="${(32 - p.y * 22).toFixed(1)}" r="${(0.8 + near * 1.3).toFixed(2)}" fill="rgb(${r},${g},${b})"/>`,
    );
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="${colors.nearBlack}"/>${dots.join('')}</svg>`;
}

const faviconPng = (size: number) =>
  sharp(Buffer.from(faviconSvg()), { density: (72 * size) / 64 })
    .resize(size, size)
    .png()
    .toBuffer();

export const renderAppleTouchIcon = () => faviconPng(180);

/** `/favicon.ico`: 32 and 48 px PNGs in an ICO container. */
export async function renderFaviconIco(): Promise<Buffer> {
  const sizes = [32, 48];
  const images = await Promise.all(sizes.map(faviconPng));
  const header = Buffer.alloc(6 + 16 * images.length);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);
  let offset = header.length;
  images.forEach((png, i) => {
    const entry = 6 + 16 * i;
    header.writeUInt8(sizes[i]!, entry);
    header.writeUInt8(sizes[i]!, entry + 1);
    header.writeUInt16LE(1, entry + 4);
    header.writeUInt16LE(32, entry + 6);
    header.writeUInt32LE(png.length, entry + 8);
    header.writeUInt32LE(offset, entry + 12);
    offset += png.length;
  });
  return Buffer.concat([header, ...images]);
}
