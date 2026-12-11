// @ts-check
import { defineConfig, fontProviders } from 'astro/config';

// Unicode ranges of the Fontsource Latin and Latin Extended subsets (src/assets/fonts)
const LATIN =
  'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD';
const LATIN_EXT =
  'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF';

export default defineConfig({
  site: 'https://cedrikletarte.com',
  output: 'static',
  // nginx serves slash-less URLs (/fr, /fr/projets/<slug>) from <path>.html and 301s trailing slashes
  trailingSlash: 'never',
  build: { format: 'file' },
  // Self-hosted variable fonts, subset to Latin + Latin Extended. Astro writes the @font-face
  // rules and a metric-adjusted fallback for each family.
  fonts: [
    {
      provider: fontProviders.local(),
      name: 'Inter Tight',
      cssVariable: '--font-display',
      fallbacks: ['sans-serif'],
      display: 'swap',
      options: {
        variants: [
          {
            src: ['./src/assets/fonts/inter-tight-latin-wght-normal.woff2'],
            weight: '100 900',
            style: 'normal',
            unicodeRange: [LATIN],
          },
          {
            src: ['./src/assets/fonts/inter-tight-latin-ext-wght-normal.woff2'],
            // A weight range, so both files match bold text and the browser picks by
            // unicode-range: a lone 700 here won the match for bold and left Latin text to the
            // fallback. The local provider reports no subset; starting at 200, this range does not
            // contain `<Font preload>`'s 100–900 filter, which keeps the Latin file the only preload.
            weight: '200 900',
            style: 'normal',
            unicodeRange: [LATIN_EXT],
          },
        ],
      },
    },
    {
      provider: fontProviders.local(),
      name: 'Inter',
      cssVariable: '--font-text',
      fallbacks: ['sans-serif'],
      display: 'swap',
      options: {
        variants: [
          {
            src: ['./src/assets/fonts/inter-latin-wght-normal.woff2'],
            weight: '100 900',
            style: 'normal',
            unicodeRange: [LATIN],
          },
          {
            src: ['./src/assets/fonts/inter-latin-ext-wght-normal.woff2'],
            weight: '100 900',
            style: 'normal',
            unicodeRange: [LATIN_EXT],
          },
        ],
      },
    },
  ],
});
