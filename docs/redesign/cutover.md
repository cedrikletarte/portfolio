# Redesign cutover and rollback

How the redesigned site replaces the live cedrikletarte.com, and how it is rolled back. Decided in the
wayfinder ticket "How does the redesign replace the live site, and how is it rolled back?"
(`portfolio-d0i.14`), on 2026-12-10. See also ADR 0002 (Dockerfile and nginx config in this repo).

## Strategy

- **One cutover, when everything is ready.** No partial site goes live. The cutover criterion:
  - home and all 7 Project pages, in FR and EN;
  - the static fallback (one still per stage) works with reduced motion and without WebGL;
  - Lighthouse CI is green;
  - the real-phone check (deferred from the Art Direction refinement) is done on the local image (see
    below).
- **Integration branch `feat/redesign`.** Every implementation MR targets it; it is rebased on master
  regularly. Pushing to master builds and deploys, so nothing of the redesign reaches master before
  cutover. The single `feat/redesign` → master merge is the cutover, and it deletes all Next.js code.
- **No staging subdomain.** Pre-production checks run on the production image built and started locally
  (`docker build` + `docker run`), opened from a phone over the LAN IP. This tests the real nginx config,
  not `astro preview`.

## URL policy

- **No trailing slash.** `/fr` and `/en` stay the canonical, already-indexed URLs; `/fr/`, `/en/` and
  `/<lang>/<path>/` answer 301 to the slash-less URL.
- **Kept as they are:** `/fr`, `/en`, `/sitemap.xml`, `/robots.txt`, `/documents/cv_fr.pdf`,
  `/documents/cv_en.pdf`. The CV paths are permanent: they are in applications already sent.
- **`/`:** 302 to `/en` when `Accept-Language` prefers English, otherwise to `/fr` (header missing
  included), with `Vary: Accept-Language` (decided in portfolio-d0i.12).
- **Dropped, plain 404 (no redirect):** `/fr/opengraph-image`, `/en/opengraph-image`, `/api/contact`,
  the old `/assets/**`.
- **Anchors:** the new home keeps the ids `#projects` and `#contact`. Other old anchors (`#skills`…) are
  client-side only and simply land at the top.
- **`/favicon.ico`:** served, a small ICO generated from the same source as the SVG favicon, so implicit
  browser requests don't 404.
- **Unknown URLs:** the bilingual 404 page, status 404, `noindex`.

## Image and nginx

- Multi-stage Dockerfile in this repo: Node build stage (`astro build`), then an unprivileged nginx
  alpine image serving `dist/`. `nginx.conf` lives in this repo too (ADR 0002). docker-configs keeps
  only `deployments/portfolio/docker-compose.yml`.
- `build-job` builds from the repo's Dockerfile instead of fetching it from docker-configs, and tags
  every build `portfolio-app:<short-sha>` plus `portfolio-app:latest`.
- The compose file reads `image: portfolio-app:${IMAGE_TAG:-latest}`.
- A cleanup step keeps the last 5 `<short-sha>` tags plus `next-final`.
- No registry. `dependency-audit` and `image-scan` carry over unchanged (Trivy now scans the nginx
  image).

### Cache headers

| Path                                | `Cache-Control`                       |
| ----------------------------------- | ------------------------------------- |
| `/_astro/*` (hashed assets)         | `public, max-age=31536000, immutable` |
| HTML, `/sitemap.xml`, `/robots.txt` | `no-cache`                            |
| CV PDFs, OG images, favicons        | `public, max-age=3600`                |

Cloudflare does not cache HTML by default, so a deploy needs no purge.

## Runbook

### Before the merge

1. Cutover criterion above met; `feat/redesign` rebased on master, pipeline green.
2. Production image built and run locally; real-phone check done over the LAN.
3. Cloudflare Email Routing: create `contact@cedrikletarte.com` → Cédrik's Gmail; verify the
   destination address; let Cloudflare add its MX/SPF records (check no conflicting MX exists). Send a
   real test email from another account and confirm it arrives.
4. Cloudflare: check whether Crawler Hints is on and record the answer (it stays as it is either way).
5. On the docker host: `docker tag portfolio-app:latest portfolio-app:next-final` (the last Next.js
   image, the rollback target for cutover day).
6. docker-configs: update the compose file (`${IMAGE_TAG:-latest}`, nginx port). Keep the `MAIL_*`
   env for now, so a rollback to `next-final` still has a working contact form. Merge it just before
   the portfolio merge.

### Cutover

7. Merge `feat/redesign` into master. The pipeline builds, deploys, then runs the `smoke` job.
8. Cloudflare: turn off Scrape Shield email obfuscation.

### After the deploy

9. `smoke` job green (checks below), plus a manual look on desktop and phone in both languages.
10. Search Console (meta-tag verification kept): resubmit `/sitemap.xml`; request indexing of `/fr`,
    `/en` and one Project page per language; watch the coverage report for two weeks.
11. Once the new site is accepted: revoke the Gmail app password used by the old contact form, remove
    `MAIL_USER`, `MAIL_PASS` and `GITHUB_TOKEN` from GitLab CI variables, the compose file and the homelab
    env; delete
    `dockerfiles/portfolio/Dockerfile` from docker-configs.

## Smoke checks

A curl script in this repo, run by a `smoke` CI job after `deploy-job` against
`https://cedrikletarte.com`. Any failure fails the pipeline, and the existing GitLab → n8n webhook
notifies Discord.

- `/` with `Accept-Language: en` → 302 to `/en`; with no header → 302 to `/fr`; `Vary: Accept-Language`
  present.
- `/fr`, `/en` and every Project page listed in `/sitemap.xml` → 200.
- `/fr/` → 301 to `/fr`.
- An unknown URL → 404 with `noindex`.
- `/documents/cv_fr.pdf` and `/documents/cv_en.pdf` → 200, `application/pdf`.
- `/sitemap.xml` and `/robots.txt` → 200.
- One `/_astro/*` asset carries `immutable`.

## Rollback

Manual, no rebuild, under a minute, on the docker host:

```sh
docker tag portfolio-app:<previous-tag> portfolio-app:latest   # next-final on cutover day
docker compose -f <compose file> up -d
```

Then fix forward on a branch. There is no automatic rollback: a red `smoke` job alerts, a human decides.
If the cutover itself is rolled back, the Next.js site needs the `MAIL_*` env again for its contact
form, so step 11 waits until the new site is accepted.
