export type Lang = 'en' | 'de';

export const langs: Lang[] = ['en', 'de'];

export function otherLang(lang: Lang): Lang {
  return lang === 'en' ? 'de' : 'en';
}

/** Prefix a site path with the Astro `base` ("/slow-giant", "/" or ""). */
export function withBase(base: string, path: string): string {
  const b = base.replace(/\/+$/, '');
  const p = path.startsWith('/') ? path : `/${path}`;
  return `${b}${p}`;
}

/** Path inside a site for a language: EN lives at "/", DE under "/de/". */
export function langPath(lang: Lang, path = '/'): string {
  const p = path.startsWith('/') ? path : `/${path}`;
  return lang === 'de' ? `/de${p}` : p;
}

export const ui = {
  en: {
    langNav: 'Language',
    switchTo: 'Deutsch',
    switchLabel: 'Auf Deutsch lesen',
    overview: 'All Luport Games',
    impressum: 'Legal notice',
    privacy: 'Privacy',
    english: '(English)',
    newsletterTitle: 'Newsletter',
    newsletterEmail: 'Email address',
    newsletterSubmit: 'Subscribe',
    newsletterNote: 'Double opt-in: you will receive a confirmation email first.',
    skip: 'Skip to content',
  },
  de: {
    langNav: 'Sprache',
    switchTo: 'English',
    switchLabel: 'Read in English',
    overview: 'Alle Luport Games',
    impressum: 'Impressum',
    privacy: 'Datenschutz',
    english: '(English)',
    newsletterTitle: 'Newsletter',
    newsletterEmail: 'E-Mail-Adresse',
    newsletterSubmit: 'Anmelden',
    newsletterNote: 'Double-Opt-in: Du erhältst zuerst eine Bestätigungs-E-Mail.',
    skip: 'Zum Inhalt springen',
  },
} as const;

export const HUB = 'https://games.luport.de';

/** Absolute URLs of the central legal pages (hosted on games.luport.de only). */
export const legalUrls = {
  en: { impressum: `${HUB}/impressum/`, privacy: `${HUB}/privacy/`, overview: `${HUB}/` },
  de: { impressum: `${HUB}/de/impressum/`, privacy: `${HUB}/de/datenschutz/`, overview: `${HUB}/de/` },
} as const;
