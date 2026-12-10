import type { Dictionary, Lang } from './dictionary';
import { en } from './en';
import { fr } from './fr';

export { langs, type Dictionary, type Lang } from './dictionary';

const dictionaries: Record<Lang, Dictionary> = { fr, en };

export const t = (lang: Lang): Dictionary => dictionaries[lang];

/** CV PDF in a language; the paths are permanent (they are in applications already sent). */
export const cvPath = (lang: Lang): string => `/documents/cv_${lang}.pdf`;
