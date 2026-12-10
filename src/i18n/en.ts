import type { Dictionary } from './dictionary';

export const en = {
  meta: {
    title: 'Cédrik Letarte · Full-stack & DevOps developer',
    description:
      'Full-stack & DevOps developer in Montréal, ÉTS graduate in May 2027. I build the product, and the infrastructure it runs on.',
    ogLocale: 'en_CA',
  },
  hero: {
    name: 'Cédrik Letarte',
    title: 'Full-stack & DevOps developer',
    education: 'Software engineering at ÉTS, graduating May 2027',
    availability: 'Available full-time from May 2027',
    location: 'Montréal · hybrid or remote',
    internships: 'Internships:',
    contact: 'Contact me',
    cv: 'CV (PDF)',
  },
  positioning: {
    message: 'I build the product, and the infrastructure it runs on.',
    groups: { languages: 'Languages', web: 'Web', devops: 'DevOps', data: 'Data' },
  },
  ring: '{n} Projects, and counting.',
  sections: {
    projects: 'Projects',
    experience: 'Experience',
    contact: 'Contact',
    education: 'Education',
    contactIntro: 'A role, a question, a project: write to me, I answer quickly.',
    copy: 'Copy',
    copied: 'Address copied',
    cv: 'CV (PDF)',
    otherCv: 'Version française',
  },
  nav: {
    projects: 'Projects',
    experience: 'Experience',
    contact: 'Contact',
    cv: 'CV',
    skip: 'Skip to content',
    menu: 'Menu',
    closeMenu: 'Close menu',
    switchLabel: 'FR',
    switchAria: 'Lire en français',
  },
  project: {
    previous: '← Previous project',
    next: 'Next project →',
    all: 'All projects',
    view: 'View project →',
    links: { repo: 'Code', live: 'Demo', 'video demo': 'Video', doc: 'Report' },
    proofPoints: 'Proof points',
    contexts: {
      personal: 'Personal project',
      course: '{course} course, ÉTS',
      internship: 'Internship',
    },
  },
  footer: {
    sourceCode: 'Source code',
    servedFrom: 'Served from my homelab',
  },
  notFound: {
    heading: 'Page not found',
    body: "This page doesn't exist, or no longer does. My homelab is still up, though.",
    home: 'Home',
    projects: 'Projects',
  },
  routes: {
    projectsAnchor: 'projects',
    projectsSegment: 'projects',
  },
} satisfies Dictionary;
