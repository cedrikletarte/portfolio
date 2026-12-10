// Lighthouse CI: the performance budget of the redesign, on the built pages, mobile profile
// (Lighthouse's default form factor and throttling). Any assertion failing fails the `test` stage.
module.exports = {
  ci: {
    collect: {
      staticDistDir: './dist',
      // Astro writes /fr as fr.html; nginx maps one to the other in production
      url: ['/fr.html', '/en.html', '/fr/projets/homelab.html'],
      numberOfRuns: 3,
      settings: {
        chromeFlags: '--no-sandbox --headless=new --disable-dev-shm-usage',
      },
    },
    assert: {
      assertions: {
        // First-load JS, transfer size (the static server gzips like nginx does)
        'resource-summary:script:size': ['error', { maxNumericValue: 170 * 1024 }],
        'largest-contentful-paint': ['error', { maxNumericValue: 2000 }],
        'total-blocking-time': ['error', { maxNumericValue: 150 }],
        'cumulative-layout-shift': ['error', { maxNumericValue: 0.05 }],
      },
    },
    upload: {
      // Reports stay in the job's artifacts; nothing leaves the runner
      target: 'filesystem',
      outputDir: './.lighthouseci/reports',
    },
  },
};
