/**
 * The shape every UI dictionary must have. `fr.ts` and `en.ts` are checked against it with
 * `satisfies`, so a missing or misspelled key fails the typecheck.
 *
 * Strings are copied verbatim from docs/redesign/copy.md. French strings carry a non-breaking
 * space ( ) before `: ; ! ?`.
 */
export interface Dictionary {
  meta: {
    title: string;
    description: string;
    /** Open Graph locale. */
    ogLocale: 'fr_CA' | 'en_CA';
  };
  hero: {
    name: string;
    title: string;
    education: string;
    availability: string;
    location: string;
    /** Prefix of the internships line, which is derived from the Experience collection. */
    internships: string;
    contact: string;
    cv: string;
  };
  positioning: {
    message: string;
    groups: { languages: string; web: string; devops: string; data: string };
  };
  /** `{n}` is replaced by the number of published Projects. */
  ring: string;
  sections: {
    projects: string;
    experience: string;
    contact: string;
    education: string;
    contactIntro: string;
    copy: string;
    copied: string;
    /** The CV in the page's language, then the other one. */
    cv: string;
    otherCv: string;
  };
  nav: {
    projects: string;
    experience: string;
    contact: string;
    cv: string;
    skip: string;
    menu: string;
    closeMenu: string;
    /** Label of the switch, which shows the target language. */
    switchLabel: string;
    switchAria: string;
  };
  project: {
    previous: string;
    next: string;
    all: string;
    view: string;
    links: { repo: string; live: string; 'video demo': string; doc: string };
    /** Heading of the Proof Points on a Project page. */
    proofPoints: string;
    /** The context line of a Project header; `{course}` is the course code. */
    contexts: { personal: string; course: string; internship: string };
  };
  footer: {
    sourceCode: string;
    servedFrom: string;
  };
  notFound: {
    heading: string;
    body: string;
    home: string;
    projects: string;
  };
  /** Translated anchors and paths. */
  routes: {
    projectsAnchor: string;
    projectsSegment: string;
  };
}

export type Lang = 'fr' | 'en';

export const langs = ['fr', 'en'] as const satisfies readonly Lang[];
