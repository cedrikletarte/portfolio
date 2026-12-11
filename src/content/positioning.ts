import { categoryHues } from '../design/tokens';
import type { Dictionary } from '../i18n/dictionary';
import type { StackTag } from './lists';

/**
 * The Positioning stage's keyword groups (docs/redesign/copy.md), each shown in one of the four
 * category hues. Keywords are stack tags, so each one is a controlled, verifiable value: a
 * keyword appears only if a kept Project or an Experience uses it.
 */
export const positioningGroups: {
  group: keyof Dictionary['positioning']['groups'];
  hue: number;
  keywords: StackTag[];
}[] = [
  {
    group: 'languages',
    hue: categoryHues.language,
    keywords: ['TypeScript', 'Java', 'C#', 'Python', 'Rust', 'SQL', 'Bash'],
  },
  {
    group: 'web',
    hue: categoryHues.framework,
    keywords: ['React', 'Next.js', 'Astro', 'Spring Boot', 'Django'],
  },
  {
    group: 'devops',
    hue: categoryHues.infra,
    keywords: ['Docker', 'GitLab CI/CD', 'Ansible', 'Traefik', 'Prometheus/Grafana', 'Linux'],
  },
  { group: 'data', hue: categoryHues.tool, keywords: ['PostgreSQL', 'Redis', 'MariaDB'] },
];
