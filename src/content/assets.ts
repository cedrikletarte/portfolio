import type { ImageMetadata } from 'astro';

/**
 * Media files of the Project folders, through Vite: images as `astro:assets` sources (optimised
 * at build), videos copied as hashed files. The loader has already checked every file exists;
 * a path missing here still fails the build.
 */

const images = import.meta.glob<{ default: ImageMetadata }>(
  '/content/projects/*/*.{png,jpg,jpeg,webp,avif}',
  { eager: true },
);

const videos = import.meta.glob<string>('/content/projects/*/*.{mp4,webm}', {
  eager: true,
  query: '?url',
  import: 'default',
});

const key = (slug: string, file: string) => `/content/projects/${slug}/${file}`;

export function projectImage(slug: string, file: string): ImageMetadata {
  const image = images[key(slug, file)];
  if (!image) throw new Error(`${key(slug, file)}: not an image the build can optimise`);
  return image.default;
}

export function projectVideo(slug: string, file: string): string {
  const url = videos[key(slug, file)];
  if (!url) throw new Error(`${key(slug, file)}: video not found`);
  return url;
}
