/** Minimal base styles. Kept as a string (not a component <style>) so the kit also builds when linked from outside the site root. */
export const baseCss = `
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--fg);font-family:var(--font-body);line-height:1.6}
h1,h2,h3{font-family:var(--font-heading);line-height:1.2}
a{color:var(--accent)}
.skip{position:absolute;left:-999px}
.skip:focus{left:8px;top:8px;background:var(--bg);padding:4px 8px}
.site-header{display:flex;justify-content:space-between;align-items:center;gap:16px;padding:12px 20px}
.crumbs ol{display:flex;flex-wrap:wrap;align-items:center;gap:4px 10px;list-style:none;margin:0;padding:0;color:var(--muted);font-weight:700;letter-spacing:.06em;text-transform:uppercase;font-size:.85rem}
.crumbs li{display:inline-flex;align-items:center;gap:10px}
.crumbs li+li::before{content:"/";opacity:.6}
.crumbs a{color:var(--muted);text-decoration:none}
.crumbs a:hover{color:var(--accent)}
.crumbs [aria-current]{color:var(--accent)}
main{max-width:1088px;margin:0 auto;padding:0 20px 40px}
.site-footer{border-top:1px solid var(--muted);color:var(--muted);padding:20px;font-size:.9rem;text-align:center}
.site-footer ul{list-style:none;margin:8px 0;padding:0;display:flex;gap:16px;justify-content:center;flex-wrap:wrap}
.newsletter input,.newsletter button{font:inherit;padding:6px 10px}
.newsletter-note{color:var(--muted);font-size:.9rem}
.objection{border:2px solid var(--accent);padding:12px 16px;border-radius:6px}
html.embedded .site-header{display:none}
html.embedded .footer-brand{display:none}
`;
