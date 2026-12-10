# Astro rather than Next.js for the redesign

The redesigned site is mostly static, bilingual content plus one client-side piece (the particle sequence), and it must hold a first-load budget of about 170 KB gzip of JS. The current Next.js app works, but React and the Next runtime alone take roughly 100 KB of that budget, and the Project content model (one folder per Project, validated at build) would need a hand-written loader. We rebuild on Astro instead: pages render to HTML at build with no JS by default, the Content Layer validates Projects with Zod, i18n routing and image optimisation are built in, and the Node adapter keeps the single server route the contact form needs inside the same Docker image.

## Considered Options

- **Keep Next.js 16**: already known, with next-intl and CI in place; rejected for its runtime weight against the budget and the custom content plumbing.
- **Plain Vite**: Astro is built on Vite, so the particle engine is identical either way; rejected because pre-rendering, content loading, i18n routes, image handling and a separate contact server would all be hand-written (roughly one to two weeks of plumbing).
- **SvelteKit**: light, but no gain over Astro for a mostly static site and no existing familiarity.

## Consequences

- No UI framework (React, Svelte…) is integrated: components are `.astro`, and the only client scripts are the particle engine (plain TypeScript on OGL) and the scroll driver. Reintroducing React would cost the budget this ADR protects.
- The Docker image keeps its shape (a Node server on one port); only its start command changes in docker-configs.
