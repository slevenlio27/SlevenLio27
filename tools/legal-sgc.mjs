// Genera las páginas legales de SGC (sgc/terminos.html, sgc/privacidad.html y
// sgc/avisos-legales.html) a partir de los documentos de la carpeta legal/ del
// repositorio de SGC.
//
// Uso: node tools/legal-sgc.mjs <ruta a la carpeta legal/ de SGC>
//
// Lo marcado en los documentos entre <!--privado--> y <!--/privado--> (cédula y
// dirección exacta) NO se publica: solo va dentro del programa.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ORIGIN = "https://www.slevenlio27.com";
const PROYECTO = "/proyectos#p-sgc-sistema-de-gestion-comercial";
const DOCS = [
  { md: "terminos-y-condiciones.md", file: "terminos", titulo: "Términos y condiciones", en: "Terms and conditions",
    desc: "Términos y condiciones de la licencia de uso de SGC, el sistema para distribuidoras y pulperías." },
  { md: "politica-de-privacidad.md", file: "privacidad", titulo: "Política de privacidad", en: "Privacy policy",
    desc: "Qué datos trata SGC, dónde quedan y quién puede verlos." },
  { md: "avisos-legales.md", file: "avisos-legales", titulo: "Avisos legales", en: "Legal notices",
    desc: "Límites de SGC: datos, facturación, impuestos y marcas de terceros." },
];

const dir = process.argv[2];
if (!dir) { console.error("Uso: node tools/legal-sgc.mjs <ruta a legal/ de SGC>"); process.exit(1); }

const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const urlDe = md => { const d = DOCS.find(x => x.md === md); return d ? `/sgc/${d.file}` : null; };

export function publico(md) {
  const abre = (md.match(/<!--privado-->/g) || []).length, cierra = (md.match(/<!--\/privado-->/g) || []).length;
  if (abre !== cierra) throw new Error("Hay un <!--privado--> sin su <!--/privado--> (o al revés)");
  return md.replace(/<!--privado-->[\s\S]*?<!--\/privado-->/g, "").replace(/<!--[\s\S]*?-->/g, "");
}

function inline(s) {
  let out = "", desde = 0;
  const re = /\*\*(.+?)\*\*|\[([^\]]+)\]\(([^)]+)\)/g;
  for (let m = re.exec(s); m; m = re.exec(s)) {
    out += esc(s.slice(desde, m.index));
    if (m[1] !== undefined) out += `<strong>${esc(m[1])}</strong>`;
    else { const u = urlDe(m[3]); out += u ? `<a href="${u}">${esc(m[2])}</a>` : esc(m[2]); }
    desde = m.index + m[0].length;
  }
  return out + esc(s.slice(desde));
}

const sinCorte = l => l.replace(/\\$/, "").trim();
const esItem = l => /^(?:(-|\*)|\d+\.)\s+/.test(l) && !/^\d+\.\d+\./.test(l);

export function html(md) {
  const L = publico(md).replace(/\r/g, "").split("\n");
  const out = [];
  let i = 0;
  while (i < L.length) {
    const l = L[i];
    if (!l.trim()) { i++; continue; }
    const h = /^(#{1,6})\s+(.*)$/.exec(l);
    if (h) { const n = Math.min(h[1].length, 3); out.push(`<h${n}>${inline(h[2].trim())}</h${n}>`); i++; continue; }
    if (l.startsWith(">")) {
      const v = []; while (i < L.length && L[i].startsWith(">")) v.push(inline(sinCorte(L[i++].replace(/^>\s?/, ""))));
      out.push(`<div class="nota">${v.join("<br>")}</div>`); continue;
    }
    if (l.trim().startsWith("|")) {
      const celdas = x => x.trim().replace(/^\||\|$/g, "").split("|").map(c => inline(c.trim()));
      const cab = celdas(l); i++;
      if (i < L.length && /^\|?[\s:|-]+\|?$/.test(L[i].trim())) i++;
      const filas = []; while (i < L.length && L[i].trim().startsWith("|")) filas.push(celdas(L[i++]));
      out.push(`<div class="tabla"><table><thead><tr>${cab.map(c => `<th>${c}</th>`).join("")}</tr></thead><tbody>${filas.map(f => `<tr>${f.map(c => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`);
      continue;
    }
    if (esItem(l)) {
      const ord = !/^(-|\*)\s/.test(l), v = [];
      while (i < L.length && esItem(L[i]) && !/^(-|\*)\s/.test(L[i]) === ord) v.push(`<li>${inline(L[i++].replace(/^(?:-|\*|\d+\.)\s+/, "").trim())}</li>`);
      out.push(`<${ord ? "ol" : "ul"}>${v.join("")}</${ord ? "ol" : "ul"}>`); continue;
    }
    const v = [];
    while (i < L.length && L[i].trim() && !/^(#{1,6}\s|>|\|)/.test(L[i]) && !(v.length && esItem(L[i]))) v.push(inline(sinCorte(L[i++])));
    out.push(`<p>${v.join("<br>")}</p>`);
  }
  return out.join("\n");
}

function pagina(doc, cuerpo) {
  const url = `${ORIGIN}/sgc/${doc.file}`;
  const title = `${doc.titulo} · SGC · Emilio Monzón`;
  const nav = DOCS.map(d => `<li><a href="/sgc/${d.file}"${d === doc ? ' aria-current="page"' : ""}>${esc(d.titulo)}</a></li>`).join("");
  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(doc.desc)}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="article">
<meta property="og:locale" content="es_NI">
<meta property="og:site_name" content="Emilio Monzón">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(doc.desc)}">
<meta property="og:url" content="${url}">
<meta name="theme-color" content="#070B16">
<script>try{var m=localStorage.getItem("theme");if(m==="dark"||m==="light")document.documentElement.dataset.theme=m;}catch(e){}</script>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Archivo:wght@400;500;600&family=Space+Grotesk:wght@500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/css/estilos.css">
<link rel="icon" href="/img/subidas/sgc-icono.png">
<style>
.legal-top { display: flex; align-items: center; gap: 16px; padding-block: 20px; border-bottom: 1px solid var(--line); flex-wrap: wrap; }
.legal-top .volver { color: var(--muted); text-decoration: none; font-size: .95rem; }
.legal-top .volver:hover { color: var(--ink); }
.legal-nav ul { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 28px; }
.legal-nav a { display: inline-block; padding: 7px 14px; border: 1px solid var(--line); border-radius: 999px; text-decoration: none; font-size: .95rem; color: var(--muted); }
.legal-nav a[aria-current="page"] { background: var(--pine); border-color: var(--pine); color: var(--pine-ink); font-weight: 600; }
.legal { max-width: 780px; padding-block: 24px 80px; }
.legal h1 { font-size: clamp(1.8rem, 4vw, 2.4rem); margin: 20px 0 18px; }
.legal h2 { font-size: 1.35rem; margin: 36px 0 10px; }
.legal h3 { font-size: 1.1rem; margin: 26px 0 8px; }
.legal p { margin: 10px 0; }
.legal ul, .legal ol { margin: 10px 0; padding-left: 24px; }
.legal ul { list-style: disc; }
.legal ol { list-style: decimal; }
.legal li { margin: 4px 0; }
.legal a { color: var(--pine); }
.legal .nota { background: var(--tint); border: 1px solid var(--line); border-radius: 12px; padding: 14px 18px; margin: 16px 0; color: var(--muted); }
.legal .tabla { overflow-x: auto; margin: 14px 0; }
.legal table { border-collapse: collapse; width: 100%; font-size: .97rem; }
.legal th, .legal td { text-align: left; padding: 10px 12px; border-bottom: 1px solid var(--line); vertical-align: top; }
.legal th { color: var(--muted); font-weight: 500; }
.legal .idioma { font-size: .9rem; color: var(--muted); margin-top: 8px; }
</style>
</head>
<body>
<header class="wrap legal-top">
  <a class="brand" href="/" aria-label="Emilio Monzón, Inicio"><span class="brand-mark" aria-hidden="true">EM</span><span class="brand-name">Emilio Monzón</span></a>
  <a class="volver" href="${PROYECTO}">← Volver a SGC</a>
</header>
<main id="main" class="wrap">
  <nav class="legal-nav" aria-label="Documentos legales de SGC"><ul>${nav}</ul></nav>
  <article class="legal">
    <p class="idioma" lang="en">${esc(doc.en)} of SGC. This document is available in Spanish only.</p>
${cuerpo}
  </article>
</main>
</body>
</html>
`;
}

fs.mkdirSync(path.join(ROOT, "sgc"), { recursive: true });
for (const d of DOCS) {
  const md = fs.readFileSync(path.join(dir, d.md), "utf8");
  const salida = pagina(d, html(md));
  if (/161-220494|Reparto Solidaridad/.test(salida)) throw new Error(`${d.md}: quedó un dato privado en la página`);
  fs.writeFileSync(path.join(ROOT, "sgc", `${d.file}.html`), salida);
  console.log(`sgc/${d.file}.html`);
}
