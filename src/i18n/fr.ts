import type { Dictionary } from './dictionary';

export const fr = {
  meta: {
    title: 'Cédrik Letarte · Développeur full-stack et DevOps',
    description:
      "Développeur full-stack et DevOps à Montréal, diplômé de l'ÉTS en mai 2027. Je construis le produit, et l'infrastructure sur laquelle il tourne.",
    ogLocale: 'fr_CA',
  },
  hero: {
    name: 'Cédrik Letarte',
    title: 'Développeur full-stack et DevOps',
    education: "Génie logiciel à l'ÉTS, diplômé en mai 2027",
    availability: 'Disponible à temps plein dès mai 2027',
    location: 'Montréal · hybride ou à distance',
    internships: 'Stages :',
    contact: 'Me contacter',
    cv: 'CV (PDF)',
  },
  positioning: {
    message: "Je construis le produit, et l'infrastructure sur laquelle il tourne.",
    groups: { languages: 'Langages', web: 'Web', devops: 'DevOps', data: 'Données' },
  },
  ring: '{n} projets, et ça continue.',
  sections: {
    projects: 'Projets',
    experience: 'Expérience',
    contact: 'Contact',
    education: 'Formation',
    contactIntro: 'Un poste, une question, un projet : écrivez-moi, je réponds vite.',
    copy: 'Copier',
    copied: 'Adresse copiée',
    cv: 'CV (PDF)',
    otherCv: 'English version',
  },
  nav: {
    projects: 'Projets',
    experience: 'Expérience',
    contact: 'Contact',
    cv: 'CV',
    skip: 'Aller au contenu',
    menu: 'Menu',
    closeMenu: 'Fermer le menu',
    switchLabel: 'EN',
    switchAria: 'Read in English',
  },
  project: {
    previous: '← Projet précédent',
    next: 'Projet suivant →',
    all: 'Tous les projets',
    view: 'Voir le projet →',
    links: { repo: 'Code', live: 'Démo', 'video demo': 'Vidéo', doc: 'Rapport' },
    proofPoints: 'Preuves',
    contexts: {
      personal: 'Projet personnel',
      course: 'Cours {course}, ÉTS',
      internship: 'Stage',
    },
  },
  footer: {
    sourceCode: 'Code source',
    servedFrom: 'Servi depuis mon homelab',
  },
  notFound: {
    heading: 'Page introuvable',
    body: "Cette page n'existe pas, ou plus. Mon homelab, lui, tourne toujours.",
    home: 'Accueil',
    projects: 'Projets',
  },
  routes: {
    projectsAnchor: 'projets',
    projectsSegment: 'projets',
  },
} satisfies Dictionary;
