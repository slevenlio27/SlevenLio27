// Genera el HTML de cada página (contenido + datos estructurados) a partir de contenido.js.
// Uso: node tools/prerender.mjs   (requiere: npm i playwright && npx playwright install chromium)
import { chromium } from "playwright";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ORIGIN = "https://www.slevenlio27.com";
// Títulos y descripciones: viven en contenido.js (seo) y, si faltan, en js/defaults.js (SITE_DEFAULTS.seo).
const PAGES = [
  { file: "index.html", url: "/", key: "inicio" },
  { file: "sobre-mi.html", url: "/sobre-mi", key: "sobre" },
  { file: "proyectos.html", url: "/proyectos", key: "proyectos" },
  { file: "habilidades.html", url: "/habilidades", key: "habilidades" },
  { file: "experiencia.html", url: "/experiencia", key: "experiencia" },
  { file: "contacto.html", url: "/contacto", key: "contacto" },
];
const DEFAULTS = (() => { const sandbox = { window: {} }; vm.runInNewContext(fs.readFileSync(path.join(ROOT, "js/defaults.js"), "utf8"), sandbox); return sandbox.window.SITE_DEFAULTS || {}; })();
const DEFAULT_ICON = `<link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'><rect width='32' height='32' rx='8' fill='%2328C8E8'/><text x='16' y='21.5' font-family='Arial' font-weight='700' font-size='14' text-anchor='middle' fill='%23070B16'>EM</text></svg>">`;
const NAMES = { "/": "Inicio", "/sobre-mi": "Sobre mí", "/proyectos": "Proyectos", "/habilidades": "Habilidades", "/experiencia": "Experiencia", "/contacto": "Contacto" };

const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp", ".svg": "image/svg+xml", ".json": "application/json" };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (p === "/") p = "/index.html";
  let f = path.join(ROOT, p);
  if (!fs.existsSync(f) && fs.existsSync(f + ".html")) f += ".html";
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "content-type": MIME[path.extname(f)] || "application/octet-stream" });
  fs.createReadStream(f).pipe(res);
});
await new Promise(r => server.listen(0, r));
const base = `http://127.0.0.1:${server.address().port}`;

const abs = u => !u ? "" : /^https?:/i.test(u) ? u : `${ORIGIN}/${String(u).replace(/^\//, "")}`;
const ogImage = site => site.photos && /^img\/subidas\/[\w.-]+$/.test(site.photos.og || "") ? abs(site.photos.og) : `${ORIGIN}/img/og.jpg?v=2`;
const esc = s => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

function graph(site, page) {
  const t = f => (f && (f.es || "")).trim();
  const same = (site.socials || []).map(s => s.url).filter(u => /^https?:/i.test(u) && !/wa\.me/.test(u));
  const email = (site.contact && site.contact.email) || (site.socials || []).find(s => s.type === "email")?.url || "";
  const wa = (site.socials || []).find(s => s.type === "whatsapp")?.url || "";
  const phone = (wa.match(/wa\.me\/(\d+)/) || [])[1];
  const skills = ["tech", "tools"].flatMap(k => ((site.skills || {})[k] || {}).items || []).filter(i => i && i.show !== false).map(i => i && i.n && (i.n.es || i.n)).filter(x => typeof x === "string" && x);
  const g = [
    { "@type": "WebSite", "@id": `${ORIGIN}/#website`, url: `${ORIGIN}/`, name: site.name, inLanguage: "es", publisher: { "@id": `${ORIGIN}/#person` } },
    { "@type": "Person", "@id": `${ORIGIN}/#person`, name: site.name, jobTitle: t(site.role), url: `${ORIGIN}/`,
      image: abs(site.photos && site.photos.profile), description: t(site.share),
      address: { "@type": "PostalAddress", addressLocality: "Estelí", addressCountry: "NI" },
      ...(same.length ? { sameAs: same } : {}), ...(skills.length ? { knowsAbout: skills } : {}) },
    { "@type": "ProfessionalService", "@id": `${ORIGIN}/#service`, name: `${site.name} · Desarrollo web y móvil`, url: `${ORIGIN}/`,
      image: ogImage(site), description: t(site.share), founder: { "@id": `${ORIGIN}/#person` },
      areaServed: { "@type": "Country", name: "Nicaragua" },
      address: { "@type": "PostalAddress", addressLocality: "Estelí", addressCountry: "NI" },
      ...(email ? { email: email.replace(/^mailto:/, "") } : {}), ...(phone ? { telephone: "+" + phone } : {}),
      makesOffer: ["Sitios web y tiendas en línea", "Sistemas con panel de administración", "Apps Android"].map(n => ({ "@type": "Offer", itemOffered: { "@type": "Service", name: n } })) },
  ];
  if (page.url !== "/") g.push({ "@type": "BreadcrumbList", itemListElement: [
    { "@type": "ListItem", position: 1, name: NAMES["/"], item: `${ORIGIN}/` },
    { "@type": "ListItem", position: 2, name: NAMES[page.url], item: ORIGIN + page.url } ] });
  if (page.url === "/proyectos") g.push({ "@type": "ItemList", itemListElement: (site.projects || []).map((p, i) => ({
    "@type": "ListItem", position: i + 1, item: { "@type": "CreativeWork", name: t(p.title), description: t(p.desc || p.description), url: p.demo || p.url || undefined, author: { "@id": `${ORIGIN}/#person` } } })) });
  return { "@context": "https://schema.org", "@graph": g };
}

const browser = await chromium.launch();
const ctx = await browser.newContext({ locale: "es-NI", viewport: { width: 1280, height: 900 } });
await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
// Las cifras de valoraciones y descargas cambian con el tiempo: el HTML estático las deja vacías y la página las llena al cargar.
await ctx.addInitScript(() => { window.__PRERENDER__ = true; });
const siteData = (await (async () => { const p = await ctx.newPage(); await p.goto(base + "/contenido.js"); const txt = await p.evaluate(() => document.body.innerText); await p.close();
  return JSON.parse(txt.slice(txt.indexOf("{"), txt.lastIndexOf("}") + 1)); })());

for (const pg of PAGES) {
  const p = await ctx.newPage();
  await p.addInitScript(() => { try { localStorage.setItem("lang", "es"); localStorage.setItem("theme", "dark"); } catch (e) {} });
  await p.goto(base + pg.url, { waitUntil: "domcontentloaded" });
  await p.waitForSelector("html.ready", { timeout: 20000 });
  const inner = await p.evaluate(() => document.getElementById("root").innerHTML);
  await p.close();

  const seo = ((siteData.seo || {})[pg.key]) || {}, dseo = ((DEFAULTS.seo || {})[pg.key]) || {};
  const pick = f => ((seo[f] && seo[f].es) || "").trim() || ((dseo[f] && dseo[f].es) || "").trim();
  pg.title = pick("title"); pg.desc = pick("desc");
  const fp = path.join(ROOT, pg.file);
  let html = fs.readFileSync(fp, "utf8");
  html = html.replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(pg.title)}</title>`)
    .replace(/(<meta name="description" content=")[^"]*(")/, `$1${esc(pg.desc)}$2`)
    .replace(/(<meta property="og:title" content=")[^"]*(")/, `$1${esc(pg.title)}$2`)
    .replace(/(<meta property="og:description" content=")[^"]*(")/, `$1${esc(pg.desc)}$2`);
  // Canonical, idiomas alternativos, imagen para compartir y versión del contenido, en un bloque propio.
  // El sitio solo tiene URL en español: el inglés se activa con JavaScript sobre la misma URL, así que
  // hreflang declara "es" y "x-default" y no inventa una versión /en.
  const canon = ORIGIN + (pg.url === "/" ? "/" : pg.url), og = ogImage(siteData), customOg = og.indexOf("/img/subidas/") > 0;
  const seoBlock = `<!--seo:start--><link rel="canonical" href="${canon}">
<link rel="alternate" hreflang="es" href="${canon}">
<link rel="alternate" hreflang="x-default" href="${canon}">
<meta property="og:url" content="${canon}">
<meta property="og:image" content="${og}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(customOg ? `${siteData.name} · ${(siteData.role && siteData.role.es) || ""}` : "Emilio Monzón, desarrollador full stack, con capturas de sus proyectos")}">
<meta name="twitter:image" content="${og}">
<meta name="content-v" content="${esc(siteData.v == null ? "" : siteData.v)}"><!--seo:end-->`;
  if (/<!--seo:start-->/.test(html)) html = html.replace(/<!--seo:start-->[\s\S]*?<!--seo:end-->/, () => seoBlock);
  else {
    html = html.replace(/<link rel="canonical"[^>]*>\n?/, "").replace(/<meta property="og:(url|image|image:width|image:height|image:alt)"[^>]*>\n?/g, "").replace(/<meta name="twitter:image"[^>]*>\n?/, "");
    html = html.replace('<meta name="theme-color"', () => seoBlock + '\n<meta name="theme-color"');
  }
  html = html.replace(/(<link rel="preload" as="style" href="https:\/\/fonts[^>]*>\n?)?(<link href="https:\/\/fonts\.googleapis\.com[^>]*rel="stylesheet">)/, (m, pre, sheet) => sheet.replace(/^<link href="([^"]*)" rel="stylesheet">$/, '<link rel="preload" as="style" href="$1">\n$&'));
  const fav = siteData.photos && siteData.photos.favicon;
  const icon = fav && /^img\/subidas\/[\w.-]+$/.test(fav)
    ? `<link rel="icon" href="/${fav}"><link rel="apple-touch-icon" href="/${fav}">` : DEFAULT_ICON;
  html = html.replace(/<!--icon:start-->[\s\S]*?<!--icon:end-->/, () => `<!--icon:start-->${icon}<!--icon:end-->`);
  const ld = `<!--ld:start--><script type="application/ld+json">${JSON.stringify(graph(siteData, pg)).replace(/</g, "\\u003c")}</script><!--ld:end-->`;
  html = /<!--ld:start-->/.test(html) ? html.replace(/<!--ld:start-->[\s\S]*?<!--ld:end-->/, () => ld) : html.replace("</head>", () => ld + "\n</head>");
  const body = `<div id="root"><!--pre:start-->${inner}<!--pre:end--></div>`;
  html = /<!--pre:start-->/.test(html) ? html.replace(/<div id="root"><!--pre:start-->[\s\S]*?<!--pre:end--><\/div>/, () => body) : html.replace('<div id="root"></div>', () => body);
  fs.writeFileSync(fp, html);
  console.log("ok", pg.file, inner.length);
}
// /surtinica está escrita a mano: solo se le ponen los textos del panel. Se interpreta sin ejecutar sus scripts
// y se reescribe únicamente si algo cambió.
if (siteData.surtinica) {
  const fp = path.join(ROOT, "surtinica.html");
  const p = await ctx.newPage();
  await p.addScriptTag({ path: path.join(ROOT, "js/surtinica-contenido.js") });
  const nuevo = await p.evaluate(([html, datos]) => {
    const doc = new DOMParser().parseFromString(html, "text/html"), antes = doc.documentElement.outerHTML;
    window.aplicarSurtinica(doc, datos);
    return doc.documentElement.outerHTML === antes ? null : doc.documentElement.outerHTML;
  }, [fs.readFileSync(fp, "utf8"), siteData.surtinica]);
  await p.close();
  if (nuevo) fs.writeFileSync(fp, "<!DOCTYPE html>\n" + nuevo.replace(/^(<html[^>]*>)\s*<head>/, "$1\n<head>").replace(/<\/head>\s*<body>/, "</head>\n<body>").replace(/\s*<\/body>\s*<\/html>\s*$/, "\n</body>\n</html>\n"));
  console.log("ok surtinica.html", nuevo ? "actualizada" : "sin cambios");
}
// sitemap.xml: lastmod con la fecha del último cambio de contenido.js (o la de hoy si no hay git).
let last = new Date().toISOString().slice(0, 10);
try { last = execSync("git log -1 --format=%cs -- contenido.js", { cwd: ROOT }).toString().trim() || last; } catch (e) {}
const sm = path.join(ROOT, "sitemap.xml");
fs.writeFileSync(sm, fs.readFileSync(sm, "utf8").replace(/<lastmod>[^<]*<\/lastmod>/g, `<lastmod>${last}</lastmod>`));
await browser.close(); server.close();
