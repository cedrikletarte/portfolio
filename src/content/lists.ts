import type { StackCategory } from '../design/tokens';

/**
 * Controlled lists: the only values content may use for stack tags, Icons and link types. The
 * content schemas derive their enums from here, so an unknown value fails the build, and adding
 * a value is a one-line change in this file.
 */

/** Every stack tag, by display name, with the category that gives it its hue. */
export const stackTags = {
  // Languages
  TypeScript: 'language',
  JavaScript: 'language',
  Java: 'language',
  'C#': 'language',
  Python: 'language',
  Rust: 'language',
  SQL: 'language',
  Bash: 'language',
  // Frameworks and libraries
  React: 'framework',
  'Next.js': 'framework',
  Vite: 'framework',
  Astro: 'framework',
  'Spring Boot': 'framework',
  'Spring Cloud Gateway': 'framework',
  Django: 'framework',
  Dash: 'framework',
  CesiumJS: 'framework',
  OGL: 'framework',
  Unity: 'framework',
  'XR Interaction Toolkit': 'framework',
  // Infrastructure
  Docker: 'infra',
  Ansible: 'infra',
  'GitLab CI/CD': 'infra',
  Traefik: 'infra',
  nginx: 'infra',
  CrowdSec: 'infra',
  Cloudflare: 'infra',
  WireGuard: 'infra',
  Linux: 'infra',
  PostgreSQL: 'infra',
  Redis: 'infra',
  Kafka: 'infra',
  MariaDB: 'infra',
  'Prometheus/Grafana': 'infra',
  TileServer: 'infra',
  Nominatim: 'infra',
  Lima: 'infra',
  'Active Directory': 'infra',
  SCCM: 'infra',
  // Tools
  Renovate: 'tool',
  n8n: 'tool',
  k6: 'tool',
  JWT: 'tool',
  'NASA GIBS': 'tool',
  Discord: 'tool',
} as const satisfies Record<string, StackCategory>;

export type StackTag = keyof typeof stackTags;

export const stackTagNames = Object.keys(stackTags) as [StackTag, ...StackTag[]];

export const categoryOf = (tag: StackTag): StackCategory => stackTags[tag];

/**
 * The Icons a Project may name. The particle engine maps each one to a shape generator through
 * a `Record<Icon, …>`, so adding an Icon here fails the typecheck until it can be drawn.
 */
export const icons = ['server', 'chart', 'globe', 'browser', 'drum', 'swing', 'city'] as const;

export type Icon = (typeof icons)[number];

/** Typed links of a Project page (labels in the dictionaries: Code, Demo, Video, Report). */
export const linkTypes = ['repo', 'live', 'video demo', 'doc'] as const;

export type LinkType = (typeof linkTypes)[number];
