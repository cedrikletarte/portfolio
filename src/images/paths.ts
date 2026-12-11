import type { Lang } from '../i18n';
import type { Page } from '../i18n/routes';
import type { ShapeSpec } from '../sequence/stages';

/**
 * URLs of the images rendered at build from the shape generators. Pages link to them through
 * these helpers; the endpoints under `src/pages/` produce them. Nothing here touches the encoders,
 * so components can import it.
 */

/** Widths of every still: 360 for phones and the Project header, 720 for the sequence. */
export const STILL_SIZES = [360, 720] as const;
export type StillSize = (typeof STILL_SIZES)[number];
export const STILL_FORMATS = ['avif', 'webp'] as const;
export type StillFormat = (typeof STILL_FORMATS)[number];

/** A shape's file name stem: `hero`, `positioning`, `ring`, `icon-server`, `stack-<slug>`. */
export function stillKey(shape: ShapeSpec): string {
  switch (shape.kind) {
    case 'sphere':
      return 'hero';
    case 'positioning':
    case 'ring':
      return shape.kind;
    case 'icon':
      return `icon-${shape.icon}`;
    case 'stack':
      return `stack-${shape.slug}`;
  }
}

export const stillPath = (shape: ShapeSpec, size: StillSize, format: StillFormat) =>
  `/stills/${stillKey(shape)}-${size}.${format}`;

/** `srcset` of a still in one format, every width. */
export const stillSrcset = (shape: ShapeSpec, format: StillFormat) =>
  STILL_SIZES.map((size) => `${stillPath(shape, size, format)} ${size}w`).join(', ');

/** The link preview card of a page: `/og/fr.jpg`, `/og/en/homelab.jpg`. */
export const ogPath = (page: Page, lang: Lang) =>
  page.kind === 'home' ? `/og/${lang}.jpg` : `/og/${lang}/${page.slug}.jpg`;

export const OG_SIZE = { width: 1200, height: 630 } as const;
