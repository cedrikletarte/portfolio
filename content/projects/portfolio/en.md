---
name: Portfolio
tagline: 'This site: WebGL particles, fully static, served from my homelab.'
summary: >-
  I wanted a portfolio that shows my projects before describing them, without the weight of a web
  app. On my own, I rebuilt it as a static Astro site, with a WebGL particle engine that draws each
  project, served by nginx from my homelab.
proofPoints:
  - title: 170 KB of JavaScript at most, checked in CI
    text: >-
      Lighthouse CI fails if a page goes over 170 KB of JavaScript, a 2 s LCP, 150 ms of blocking
      time or a 0.05 layout shift; the deploy waits for this test.
    evidence: https://github.com/cedrikletarte/portfolio/blob/HEAD/lighthouserc.cjs
  - title: WebGL particles, no framework
    text: >-
      The engine, in TypeScript on OGL, uploads both shapes to the GPU once; the shader runs the
      transition, and each frame updates only a few uniforms.
    evidence: https://github.com/cedrikletarte/portfolio/blob/HEAD/src/particles/engine.ts
  - title: Stills and OG cards drawn from the same shapes
    text: >-
      At build, a software rendering of the same shapes produces the stills, the Open Graph cards
      and the favicons; without WebGL or with reduced motion, the page stays complete.
    evidence: https://github.com/cedrikletarte/portfolio/blob/HEAD/src/particles/raster.ts
  - title: Every Project validated at build
    text: >-
      A Zod loader reads each Project folder and fails the build when a rule breaks: French and
      English required, lengths, media, videos of 30 s at most.
    evidence: https://github.com/cedrikletarte/portfolio/blob/HEAD/src/content/projects.ts
  - title: Built, scanned and deployed by GitLab CI
    text: >-
      An unprivileged nginx image, built in CI, deployed to the homelab, checked by a smoke test
      and scanned by Trivy.
    evidence: https://github.com/cedrikletarte/portfolio/blob/HEAD/.gitlab-ci.yml
---
