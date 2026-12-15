import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, symlinkSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { getPosts, devlogSchema } from '../src/devlog.ts';
import { devlogFeed } from '../src/rss.ts';
import { otherLang, withBase } from '../src/i18n.ts';
import { hasPlaceholders, legal, missingRequired } from '../src/legal/data.ts';
import { socialLinks } from '../src/social.ts';
import { themeCss } from '../src/theme.ts';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = (p) => readFileSync(join(root, 'example/dist', p), 'utf8');

// ---------- pure logic ----------
const e = (id, date, extra = {}) => ({
  id,
  data: { title: `T ${id}`, date: new Date(date), summary: 's', draft: false, wip: false, ...extra },
});
const entries = [
  e('en/old', '2026-01-01'),
  e('en/new', '2026-03-01'),
  e('en/hidden', '2026-04-01', { draft: true }),
  e('de/new', '2026-03-02', { title: 'Neu' }),
  e('de/only-de', '2026-02-01'),
  e('de/draft-de', '2026-05-01', { draft: true }),
  e('en/draft-de', '2026-05-02'),
];

test('devlogSchema: defaults draft/wip to false and parses dates', () => {
  const r = devlogSchema.parse({ title: 'x', date: '2026-02-03', summary: 's', cover: 'c.png', coverAlt: 'alt' });
  assert.equal(r.draft, false);
  assert.equal(r.wip, false);
  assert.ok(r.date instanceof Date);
});

test('devlogSchema: cover and coverAlt are optional, title is required', () => {
  assert.ok(devlogSchema.safeParse({ title: 'x', date: '2026-02-03', summary: 's' }).success);
  assert.ok(!devlogSchema.safeParse({ date: '2026-02-03', summary: 's' }).success);
});

test('getPosts(en): drops drafts, newest first, no fallback flag', () => {
  const posts = getPosts(entries, 'en');
  assert.deepEqual(posts.map((p) => p.slug), ['new', 'old']);
  assert.ok(posts.every((p) => p.fallback === false && p.lang === 'en'));
});

test('getPosts(de): own posts, EN fallback with fallback:true, drafts never appear', () => {
  const posts = getPosts(entries, 'de');
  const bySlug = Object.fromEntries(posts.map((p) => [p.slug, p]));
  assert.equal(bySlug['new'].fallback, false);
  assert.equal(bySlug['new'].data.title, 'Neu');
  assert.equal(bySlug['old'].fallback, true);
  assert.equal(bySlug['old'].lang, 'en');
  assert.equal(bySlug['only-de'].fallback, false);
  assert.ok(!('hidden' in bySlug));
  // a DE draft hides the slug entirely; the EN file does not stand in for it
  assert.ok(!('draft-de' in bySlug));
  const dates = posts.map((p) => +p.data.date);
  assert.deepEqual(dates, [...dates].sort((a, b) => b - a));
});

test('i18n helpers', () => {
  assert.equal(otherLang('en'), 'de');
  assert.equal(withBase('/example', '/de/'), '/example/de/');
  assert.equal(withBase('/example/', 'devlog/'), '/example/devlog/');
  assert.equal(withBase('/', '/de/'), '/de/');
  assert.equal(withBase('', '/'), '/');
});

test('devlogFeed: links carry base, umlauts survive, drafts absent', async () => {
  const posts = getPosts(
    [e('en/a', '2026-03-01', { title: 'Größe & Brücke' }), e('en/d', '2026-03-02', { draft: true })],
    'en',
  );
  const res = await devlogFeed({ site: new URL('https://games.luport.de') }, posts, {
    title: 'Slow Giant Devlog',
    base: '/slow-giant',
    lang: 'en',
  });
  const xml = await res.text();
  assert.match(xml, /<link>https:\/\/games\.luport\.de\/slow-giant\/devlog\/a\/<\/link>/);
  assert.ok(xml.includes('Größe &amp; Brücke'));
  assert.ok(!xml.includes('T en/d'));
});

test('devlogFeed: DE feed links under /de/ and marks English fallbacks', async () => {
  const posts = getPosts([e('en/a', '2026-03-01', { title: 'Hello' })], 'de');
  const res = await devlogFeed({ site: new URL('https://games.luport.de') }, posts, {
    title: 'Devlog', base: '/curveball/', lang: 'de',
  });
  const xml = await res.text();
  assert.match(xml, /<link>https:\/\/games\.luport\.de\/curveball\/de\/devlog\/a\/<\/link>/);
  assert.ok(xml.includes('Hello (English)'));
});

test('devlogFeed: channel link carries base (and /de/ for German)', async () => {
  const site = { site: new URL('https://games.luport.de') };
  const en = await (await devlogFeed(site, [], { title: 'T', base: '/slow-giant', lang: 'en' })).text();
  assert.match(en, /<channel>[\s\S]*?<link>https:\/\/games\.luport\.de\/slow-giant\/devlog\/<\/link>/);
  const de = await (await devlogFeed(site, [], { title: 'T', base: '/slow-giant/', lang: 'de' })).text();
  assert.match(de, /<channel>[\s\S]*?<link>https:\/\/games\.luport\.de\/slow-giant\/de\/devlog\/<\/link>/);
});

test('devlogFeed: lang is required', async () => {
  await assert.rejects(async () =>
    devlogFeed({ site: new URL('https://x.test') }, [], { title: 'T', base: '/' }),
  /lang/);
});

test('themeCss: strips "<" so values cannot close the style element', () => {
  const css = themeCss({ bg: '#000', fg: '#fff', accent: '#f00', muted: '#888',
    fontHeading: 'x</style><script>alert(1)</script>', fontBody: 'sans-serif' });
  assert.ok(!css.includes('<'));
  assert.match(css, /--bg:#000;/);
});

test('legal data: hasPlaceholders is computed from the data (any "[" left)', () => {
  const strings = [];
  (function collect(v) {
    if (typeof v === 'string') strings.push(v);
    else if (Array.isArray(v)) v.forEach(collect);
    else if (v && typeof v === 'object') Object.values(v).forEach(collect);
  })(legal);
  assert.equal(hasPlaceholders, strings.some((v) => v.includes('[')) || missingRequired(legal).length > 0);
});

test('legal data: empty required fields count like placeholders, phone is optional', () => {
  assert.deepEqual(missingRequired(legal), []);
  const empty = structuredClone(legal);
  empty.provider.de.name = '';
  empty.provider.en.street = '  ';
  empty.email = '';
  assert.deepEqual(missingRequired(empty), ['provider.en.street', 'provider.de.name', 'email']);
  const noPhone = structuredClone(legal);
  noPhone.provider.en.phone = '';
  noPhone.provider.de.phone = '';
  assert.deepEqual(missingRequired(noPhone), []);
});

test('legal data: filled in, no placeholders; phone/legalForm/vatId empty', () => {
  assert.equal(hasPlaceholders, false);
  assert.equal(legal.provider.de.name, 'Fabrizio La Verde');
  assert.equal(legal.email, 'luport.games@gmail.com');
  assert.equal(legal.provider.en.phone, '');
  assert.equal(legal.provider.de.phone, '');
  assert.equal(legal.legalForm, '');
  assert.equal(legal.vatId, '');
});

test('social: central list is empty until accounts are confirmed', () => {
  assert.deepEqual(socialLinks, []);
});

test('devlog: a draft in any language hides the slug in every language', () => {
  const es = [
    e('en/x', '2026-03-01', { draft: true }),
    e('de/x', '2026-03-01'),
    e('de/y', '2026-03-02', { draft: true }),
    e('en/y', '2026-03-02'),
    e('en/z', '2026-03-03'),
  ];
  assert.deepEqual(getPosts(es, 'de').map((p) => p.slug), ['z']);
  assert.deepEqual(getPosts(es, 'en').map((p) => p.slug), ['z']);
});

test('devlogSchema: cover must be a bare file name (no "/" and no ":")', () => {
  const base = { title: 'x', date: '2026-02-03', summary: 's' };
  assert.ok(devlogSchema.safeParse({ ...base, cover: 'cover.webp' }).success);
  for (const bad of ['/media/c.webp', 'https://x.test/c.png', 'a/b.png', 'data:image/png;base64,AA', '../c.png']) {
    assert.ok(!devlogSchema.safeParse({ ...base, cover: bad }).success, bad);
  }
});

// ---------- built example site ----------
before(() => {
  const link = join(root, 'example/node_modules/@luport/site-kit');
  if (!existsSync(link)) {
    mkdirSync(dirname(link), { recursive: true });
    symlinkSync('../../..', link, 'dir'); // behaves like a `file:..` install
  }
  rmSync(join(root, 'example/dist'), { recursive: true, force: true });
  execFileSync('npx', ['astro', 'build', '--root', 'example'], { cwd: root, stdio: 'pipe' });
});

test('Base sets lang, theme CSS variables, canonical and hreflang', () => {
  const en = dist('index.html');
  assert.match(en, /<html lang="en"/);
  assert.match(en, /--bg:#101418/);
  assert.match(en, /--accent:#e8a33d/);
  assert.match(en, /--font-heading:/);
  assert.match(en, /<link rel="canonical" href="https:\/\/example\.test\/example\/"/);
  assert.match(en, /hreflang="de" href="https:\/\/example\.test\/example\/de\/"/);
  const de = dist('de/index.html');
  assert.match(de, /<html lang="de"/);
});

test('LangSwitch is a plain link to the other language', () => {
  assert.match(dist('index.html'), /<a [^>]*href="\/example\/de\/"[^>]*hreflang="de"/);
  assert.match(dist('de/index.html'), /<a [^>]*href="\/example\/"[^>]*hreflang="en"/);
});

test('LangSwitch aria-label is localized', () => {
  assert.match(dist('index.html'), /<nav class="lang-switch" aria-label="Language"/);
  assert.match(dist('de/index.html'), /<nav class="lang-switch" aria-label="Sprache"/);
});

test('Footer links Impressum, Datenschutz, social and overview (absolute)', () => {
  const en = dist('index.html');
  assert.ok(en.includes('href="https://games.luport.de/impressum/"'));
  assert.ok(en.includes('href="https://games.luport.de/privacy/"'));
  assert.ok(en.includes('href="https://games.luport.de/"'));
  assert.ok(!/footer-social/.test(en), 'no social section by default');
  assert.ok(!/rel="[^"]*\bme\b/.test(en), 'no rel=me');
  const de = dist('de/index.html');
  assert.ok(de.includes('href="https://games.luport.de/de/impressum/"'));
  assert.ok(de.includes('href="https://games.luport.de/de/datenschutz/"'));
  assert.ok(de.includes('href="https://games.luport.de/de/"'));
});

test('Footer renders a social section only when the social prop is given (no rel=me)', () => {
  const h = dist('social/index.html');
  assert.match(h, /class="footer-social"/);
  assert.ok(h.includes('href="https://example.test/account"'));
  assert.ok(!/rel="[^"]*\bme\b/.test(h));
});

test('404: no canonical/hreflang, noindex', () => {
  const h = dist('404.html');
  assert.ok(!/rel="canonical"/.test(h));
  assert.ok(!/hreflang/.test(h.replace(/<nav class="lang-switch"[\s\S]*?<\/nav>/, '')));
  assert.match(h, /<meta name="robots" content="noindex"/);
});

test('only the small inline embed script, no external scripts, fonts or CDNs', () => {
  for (const f of ['index.html', 'de/index.html', 'devlog/index.html', 'privacy/index.html']) {
    const html = dist(f);
    assert.ok(!/<script[^>]*\bsrc=/i.test(html), `${f} has an external script`);
    assert.equal((html.match(/<script/gi) ?? []).length, 1, `${f}: exactly one inline script`);
    assert.ok(!/fonts\.(googleapis|gstatic)|cdn\./i.test(html), `${f} external font/CDN`);
    assert.ok(!/<link[^>]+rel="stylesheet"[^>]+href="https?:/i.test(html));
  }
});

test('framed pages hide their own header and overview link (class "embedded" on <html>)', () => {
  for (const f of ['index.html', 'de/index.html', 'devlog/index.html', 'privacy/index.html', '404.html']) {
    const html = dist(f);
    assert.match(html, /window\.self!==window\.top/, f);
    assert.match(html, /className\+=' embedded'/, f);
    assert.match(html, /html\.embedded \.site-header\{display:none\}/, f);
    assert.match(html, /html\.embedded \.footer-brand\{display:none\}/, f);
  }
});

test('entry pages (base root, EN and DE) open the start page viewer when called directly', () => {
  const en = dist('index.html');
  assert.match(en, /location\.replace\(location\.origin\+'\/#example'\)/);
  assert.ok(en.includes("localStorage.setItem('luport-lang','en')"));
  const de = dist('de/index.html');
  assert.match(de, /location\.replace\(location\.origin\+'\/#example'\)/);
  assert.ok(de.includes("localStorage.setItem('luport-lang','de')"));
});

test('other pages (devlog, legal, 404) never redirect', () => {
  for (const f of ['devlog/index.html', 'privacy/index.html', 'de/datenschutz/index.html', '404.html']) {
    assert.ok(!/location\.replace/.test(dist(f)), f);
  }
});

test('Newsletter renders nothing for action:null and a form otherwise', () => {
  assert.ok(!/<form/i.test(dist('index.html')));
  const nl = dist('newsletter/index.html');
  assert.match(nl, /<form[^>]+action="https:\/\/newsletter\.example\.test\/subscribe"[^>]+method="post"/);
  assert.match(nl, /type="email"/);
});

test('devlog lists: no drafts, newest first, DE fallback marked (English)', () => {
  const en = dist('devlog/index.html');
  assert.ok(!en.includes('Secret draft'));
  assert.ok(en.indexOf('Second post') < en.indexOf('First post'));
  assert.ok(en.includes('/example/devlog/second-post/'));
  const de = dist('de/devlog/index.html');
  assert.ok(!de.includes('Secret draft'));
  assert.ok(de.includes('Zweiter Beitrag'));
  assert.match(de, /First post<\/a> <span lang="en">\(English\)<\/span>/);
  assert.ok(!existsSync(join(root, 'example/dist/devlog/secret-draft/index.html')));
});

test('RSS: links contain base, umlauts correct, no drafts', () => {
  const xml = dist('rss.xml');
  assert.ok(xml.includes('<link>https://example.test/example/devlog/second-post/</link>'));
  assert.ok(xml.includes('Größe der Brücke'));
  assert.ok(!xml.includes('Secret draft'));
  const de = dist('de/rss.xml');
  assert.ok(de.includes('https://example.test/example/de/devlog/second-post/'));
  assert.ok(de.includes('First post (English)'));
});

test('Impressum EN/DE: legal basis, provider data, email', () => {
  const de = dist('de/impressum/index.html');
  assert.match(de, /<html lang="de"/);
  assert.ok(de.includes('Angaben gemäß § 5 DDG'));
  assert.ok(de.includes('Verantwortlich für den Inhalt nach § 18 Abs. 2 MStV'));
  assert.ok(de.includes('Fabrizio La Verde') && de.includes('Leuschnerstraße 23') && de.includes('67063 Ludwigshafen am Rhein'));
  assert.ok(de.includes('luport.games@gmail.com'));
  assert.ok(!/\[[^\]]+\]/.test(de));
  const en = dist('impressum/index.html');
  assert.ok(en.includes('Legal notice'));
  assert.ok(en.includes('§ 5 DDG') && en.includes('§ 18 (2) MStV'));
  assert.ok(en.includes('Leuschnerstrasse 23') && en.includes('Ludwigshafen am Rhein, Germany'));
  // phone is optional and not rendered while empty
  assert.ok(!/Telefon:|Phone:/.test(en + de));
  // optional fields are not rendered while empty
  assert.ok(!/USt|VAT|Rechtsform|Legal form/.test(en + de));
});

test('Impressum renders legalForm and vatId when set', () => {
  const h = dist('impressum-full/index.html');
  assert.ok(h.includes('Test GbR') && h.includes('DE123456789'));
  assert.match(h, /VAT ID/);
});

test('Privacy EN/DE: GitHub Pages as host, all Luport sites, no newsletter section, no cookies', () => {
  for (const [file, lang] of [['privacy/index.html', 'en'], ['de/datenschutz/index.html', 'de']]) {
    const h = dist(file);
    assert.match(h, new RegExp(`<html lang="${lang}"`));
    assert.ok(h.includes('GitHub Pages'));
    for (const s of ['luport.de', 'games.luport.de', 'ai.luport.de', 'studio.luport.de', 'consulting.luport.de']) {
      assert.ok(h.includes(s), `${file} missing ${s}`);
    }
    // general wording instead of single projects, so future projects are covered
    for (const s of ['slow-giant', 'curveball', 'cerebro', 'statusline', 'block-shots']) {
      assert.ok(!h.match(/<article class="legal"[\s\S]*<\/article>/)[0].includes(s), `${file} must not list single project ${s}`);
    }
    assert.ok(lang === 'de' ? /mit (seinen|ihren) Projektseiten/.test(h) : /with (its|their) project pages/.test(h), `${file} project pages wording`);
    assert.ok(!/newsletter|opt-in/i.test(h.match(/<article class="legal"[\s\S]*<\/article>/)[0]), `${file} must not mention a newsletter`);
    assert.ok(!/without JavaScript|ohne JavaScript/.test(h.match(/<article class="legal"[\s\S]*<\/article>/)[0]), `${file} must not claim JS-free`);
    assert.ok(h.includes('luport-lang') || /local storage|lokalen Speicher/.test(h), `${file} must mention the language setting in local storage`);
    assert.ok(/<h2>9\. /.test(h) && !/<h2>10\. /.test(h), `${file} numbering must end at 9`);
    assert.ok(h.includes('youtube-nocookie.com') && h.includes('Gordon House, Barrow Street, Dublin 4') && h.includes('https://policies.google.com/privacy'), `${file} YouTube section`);
    assert.match(h, /Art\. 6 (Abs\. 1 lit\. a DSGVO|\(1\)\(a\) GDPR)/);
    assert.match(h, /Art\. 6 (Abs\. 1 lit\. f DSGVO|\(1\)\(f\) GDPR)/);
  }
  const en = dist('privacy/index.html');
  const de = dist('de/datenschutz/index.html');
  for (const h of [en, de]) {
    assert.match(h, /Data Privacy Framework/);
    assert.match(h, /Art\. 45/);
    assert.ok(h.includes('https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement'));
    assert.match(h, /class="objection"/);
    assert.match(h, /Art\. 21/);
    assert.match(h, /Google/);
    assert.match(h, /Gmail/);
  }
  assert.ok(de.includes('Art. 21 DSGVO: Du') && en.includes('Art. 21 GDPR: You'), 'space after the objection heading');
  assert.ok(dist('de/datenschutz/index.html').includes('Datenschutzerklärung'));
  assert.ok(dist('de/datenschutz/index.html').includes('Cookies'));
});
