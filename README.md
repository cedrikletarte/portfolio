# Portfolio — cedrikletarte.com

A bilingual (FR/EN) static site built with Astro and served by nginx from a homelab. See
`docs/adr/` for why (Astro, fully static; Dockerfile and nginx config in this repo) and
`docs/redesign/` for the copy, the cutover and the Project inventory.

Live: [cedrikletarte.com](https://cedrikletarte.com)

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:4321/fr](http://localhost:4321/fr). The `/` language redirect, trailing-slash
redirects, the 404 status and cache headers live in `nginx.conf`, so check them on the production
image (below), not on the dev server.

## Scripts

| Command              | Description                                                         |
| -------------------- | ------------------------------------------------------------------- |
| `npm run dev`        | Start the dev server                                                |
| `npm run build`      | Build the static site into `dist/`                                  |
| `npm run typecheck`  | Type-check `.ts` and `.astro` files (`astro check`)                 |
| `npm run lint`       | Run ESLint                                                          |
| `npm test`           | Run the test suite once                                             |
| `npm run lhci`       | Lighthouse CI on `dist/` (needs Chrome, `CHROME_PATH`)              |
| `npm run smoke -- U` | Smoke checks against a served site at base URL `U` (POSIX sh, curl) |

## Production image

```bash
docker build -t portfolio-app:local .
sh scripts/ci/smoke-image.sh portfolio-app:local   # starts it and runs the smoke checks
docker run --rm -p 8080:8080 portfolio-app:local   # then open http://<lan-ip>:8080 from a phone
```

## Architecture

```
src/
  assets/fonts/   # Inter Tight + Inter, variable woff2 subset to Latin + Latin Extended (OFL)
  components/     # .astro components, no UI framework
  design/         # Design tokens: one source for the CSS custom properties and the shaders
  i18n/           # Typed FR/EN dictionaries (copy from docs/redesign/copy.md)
  layouts/
  pages/          # /fr, /en, the bilingual 404, sitemap.xml, robots.txt
  styles/
scripts/          # smoke.sh, and the CI helpers (image smoke, image tag pruning)
nginx.conf        # language redirect, trailing slashes, 404, cache headers
Dockerfile        # Node build stage, then unprivileged nginx
```
