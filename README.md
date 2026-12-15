# @luport/site-kit

Shared Astro building blocks for the Luport websites (games overview, The Slow Giant, Curve Ball, Circuit Breaker). English lives under `/`, German under `/de/`. No cookies, no tracking, no external scripts or fonts; every page works without JavaScript.

Versions are git tags (`v1` ... `v6`, ...). Push only the tag you need, one at a time (e.g. `git push origin v6`), never all tags at once.

## Install

Locally (current setup of the site repos):

```json
"dependencies": {
  "astro": "^5.0.0",
  "@astrojs/rss": "^4.0.0",
  "@luport/site-kit": "file:../luport-site-kit"
}
```

The kit repository is public (`luport-games/luport-site-kit`). Later from GitHub: `"@luport/site-kit": "github:luport-games/luport-site-kit#v6"`. The kit ships `.astro` and `.ts` source, which Astro compiles in the site build. If a copy (not a symlink) ends up in `node_modules`, add `vite: { ssr: { noExternal: ['@luport/site-kit'] } }` to `astro.config.mjs`.

## Exports

| Import | What |
|---|---|
| `@luport/site-kit/Base.astro` | Page shell: `<html lang>`, head (title, description, canonical, hreflang), theme CSS variables, language switch, footer, `<slot/>`, `<slot name="head"/>` |
| `@luport/site-kit/LangSwitch.astro` | Plain link to the other language (used by Base) |
| `@luport/site-kit/Footer.astro` | Impressum, Datenschutz (absolute links to `games.luport.de`), link to the overview, and a social section only if links are configured (see below) |
| `@luport/site-kit/Newsletter.astro` | Form; with `action={null}` it renders nothing |
| `@luport/site-kit/Impressum.astro`, `Privacy.astro` | Full legal text, prop `lang` (`'en'` or `'de'`) |
| `@luport/site-kit/legal-data` | `legal` (imprint data) and `hasPlaceholders` |
| `@luport/site-kit/devlog` | `devlogSchema`, `getPosts`, types |
| `@luport/site-kit/rss` | `devlogFeed` |
| `@luport/site-kit/i18n` | `Lang`, `otherLang`, `withBase`, `langPath`, `ui` strings, `legalUrls` |

## Usage

```astro
---
import Base from '@luport/site-kit/Base.astro';
const theme = { bg: '#101418', fg: '#eef2f4', accent: '#e8a33d', muted: '#8a949c',
                fontHeading: 'Georgia, serif', fontBody: 'system-ui, sans-serif' };
---
<Base lang="en" title="Curve Ball" description="..." altPath="/de/" theme={theme}>
  <h1>Curve Ball</h1>
</Base>
```

`altPath` is the path of the same page in the other language, relative to the site and without `base` (EN `/devlog/` pairs with DE `/de/devlog/`). The theme values become the CSS variables `--bg --fg --accent --muted --font-heading --font-body`; any `<` in a theme value is stripped (values are inlined into a `<style>`); Base only styles the shell, the site adds its own CSS.

### Devlog

`src/content.config.ts`:

```ts
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { devlogSchema } from '@luport/site-kit/devlog';

export const collections = {
  devlog: defineCollection({ loader: glob({ pattern: '**/*.md', base: './src/content/devlog' }), schema: devlogSchema }),
};
```

Posts live in `src/content/devlog/en/<slug>.md` and `.../de/<slug>.md`. Frontmatter: `title`, `date`, `summary`, optional `cover` (a bare file name inside `public/media/devlog/<slug>/`; no `/`, no `:`, so no URLs or paths), `coverAlt`, `draft` (default false), `wip` (default false).

`getPosts(await getCollection('devlog'), lang)` returns published posts, newest first. Drafts never appear, and `draft: true` in any language file hides that slug in all languages. For `'de'`, a missing German post is replaced by the English one with `fallback: true`: show a "(English)" note (`ui.en.english`). Each post has `slug`, `lang` (language actually shown), `fallback`, `data`, `entry`.

RSS, `src/pages/rss.xml.ts` and `src/pages/de/rss.xml.ts`:

```ts
import { devlogFeed } from '@luport/site-kit/rss';
export async function GET(context) {
  return devlogFeed(context, getPosts(await getCollection('devlog'), 'en'),
    { title: 'Curve Ball Devlog', base: import.meta.env.BASE_URL, lang: 'en' });
}
```

`lang` is required (`'en'` or `'de'`); the feed throws without it. The channel link is `site + base + (/de) + /devlog/`. Item links are `site + base + (/de) + /devlog/<slug>/`; fallback items get the suffix "(English)". Set `site` in `astro.config.mjs`.

### Legal pages

Only `games.luport.de` hosts them (the privacy policy covers all Luport sites: luport.de, games, ai and studio subdomains) (`/impressum/`, `/privacy/`, `/de/impressum/`, `/de/datenschutz/`); the footer of every site links there. Render them with `<Impressum lang="de" />` inside `Base`. Imprint data is maintained in `src/legal/data.ts` only: name, address, `phone` (a second fast contact channel besides email, required by § 5 DDG), optional `legalForm` and `vatId` (rendered only if non-empty). `hasPlaceholders` is computed from the data (`true` while any value still contains a `[...]` placeholder). The overview site's tests assert `hasPlaceholders === false` when `CI` is set, so the deploy workflow fails until real data are entered. The privacy text is a draft that the owner must review.

### Footer social links

The default list in `src/social.ts` (`socialLinks`) is **empty**, so no social section is rendered. Add `{ label, href }` entries there only after the owner has confirmed that the account exists and belongs to Luport Games. A page can also pass its own list: `<Base social={[...]} ...>` (or `<Footer social={...}>`). Links get `rel="noopener"`; no `rel="me"`.

### Error pages

`<Base noindex ...>` omits canonical/hreflang and adds `<meta name="robots" content="noindex">`; use it for `404.astro`.

### Newsletter

`<Newsletter action={null} lang={lang} />` renders nothing until a service exists. With a URL it renders a double-opt-in sign-up form (POST).

## Tests

`npm install && npm test` runs unit tests and builds `example/` (Astro site with `base: '/example'`), then inspects `dist/` HTML and RSS. The test links the kit into `example/node_modules` the way a `file:` install does.

## Rechte / Rights

© Fabrizio La Verde / Luport. Alle Rechte vorbehalten. Der Code und die Inhalte dieses Repos sind öffentlich einsehbar, aber nicht frei lizenziert.

© Fabrizio La Verde / Luport. All rights reserved. The code and content of this repository are publicly viewable but not freely licensed.

## Framed use (v6)
The start pages (games.luport.de etc.) open every project in a viewer iframe with their own back bar. `Base.astro` therefore adds the class `embedded` to `<html>` when framed (hides the kit header and the overview link). Entry pages (`<base>/` and `<base>/de/`) opened directly redirect to `<origin>/#<slug>` (slug = last segment of `base`) so they open in the viewer; all other pages stay as they are.
