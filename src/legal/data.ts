/**
 * Single source of the imprint data for all Luport Games sites.
 * Filled in by the owner on 2026-12-15. `hasPlaceholders` is computed from this data: it is
 * true while any value contains a bracketed "[...]" placeholder or a required field is empty,
 * and the overview site's tests fail in CI while it is true (deployment is blocked).
 */
export interface ProviderData {
  name: string;
  street: string;
  city: string;
  /** optional second fast contact channel besides email (§ 5 DDG); rendered only if non-empty */
  phone: string;
  responsible: string;
}

export interface LegalData {
  provider: { en: ProviderData; de: ProviderData };
  email: string;
  /** optional: rendered only if non-empty, e.g. "Einzelunternehmen" */
  legalForm: string;
  /** optional: VAT ID, rendered only if non-empty */
  vatId: string;
  brand: string;
  hub: string;
  sites: readonly string[];
}

export const legal: LegalData = {
  provider: {
    en: {
      name: 'Fabrizio La Verde',
      street: 'Leuschnerstrasse 23',
      city: '67063 Ludwigshafen am Rhein, Germany',
      phone: '',
      responsible: 'Fabrizio La Verde, address as above',
    },
    de: {
      name: 'Fabrizio La Verde',
      street: 'Leuschnerstraße 23',
      city: '67063 Ludwigshafen am Rhein',
      phone: '',
      responsible: 'Fabrizio La Verde, Anschrift wie oben',
    },
  },
  email: 'luport.games@gmail.com',
  legalForm: '',
  vatId: '',
  brand: 'Luport',
  hub: 'games.luport.de',
  sites: [
    'luport.de',
    'games.luport.de',
    'games.luport.de/slow-giant/',
    'games.luport.de/curveball/',
    'games.luport.de/circuit-breaker/',
    'games.luport.de/block-shots/',
    'games.luport.de/bouncing-balls/',
    'ai.luport.de',
    'ai.luport.de/cerebro/',
    'ai.luport.de/statusline/',
    'studio.luport.de',
  ],
};

function anyPlaceholder(v: unknown): boolean {
  if (typeof v === 'string') return /\[[^\]]+\]/.test(v);
  if (Array.isArray(v)) return v.some(anyPlaceholder);
  if (v && typeof v === 'object') return Object.values(v).some(anyPlaceholder);
  return false;
}

/** required fields: an empty value counts like a placeholder (phone, legalForm, vatId are optional) */
export function missingRequired(d: LegalData): string[] {
  const missing: string[] = [];
  for (const lang of ['en', 'de'] as const) {
    for (const k of ['name', 'street', 'city', 'responsible'] as const) {
      if (!d.provider[lang][k].trim()) missing.push(`provider.${lang}.${k}`);
    }
  }
  if (!d.email.trim()) missing.push('email');
  return missing;
}

/** true while any value in `legal` still contains a bracketed placeholder or a required field is empty */
export const hasPlaceholders: boolean = anyPlaceholder(legal) || missingRequired(legal).length > 0;
