export interface Theme {
  bg: string;
  fg: string;
  accent: string;
  muted: string;
  fontHeading: string;
  fontBody: string;
}

/** Drop "<" so a theme value can never close the <style> element it is inlined into. */
const clean = (v: string) => String(v).replace(/</g, '');

/** CSS custom properties for the theme (safe to inline via `set:html` in a <style>). */
export function themeCss(theme: Theme): string {
  return (
    `:root{--bg:${clean(theme.bg)};--fg:${clean(theme.fg)};--accent:${clean(theme.accent)};--muted:${clean(theme.muted)};` +
    `--font-heading:${clean(theme.fontHeading)};--font-body:${clean(theme.fontBody)}}`
  );
}
