// Genera las páginas legales a partir de documentos en Markdown:
//   sgc/terminos, sgc/privacidad, sgc/privacidad-android y sgc/avisos-legales,
//   desde la carpeta legal/ del repositorio de SurtiNica, y
//   privacidad (la de esta página web), desde legal/privacidad-web.md.
//
// Uso: node tools/legal-sgc.mjs <ruta a la carpeta legal/ de SurtiNica>
//
// Lo marcado en los documentos entre <!--privado--> y <!--/privado--> NO se
// publica. Este repositorio es público: no escribas aquí esos datos, ni
// siquiera para buscarlos. La comprobación los toma de los propios documentos.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ORIGIN = "https://www.slevenlio27.com";
const PROYECTO = "/proyectos#p-surtinica-sistema-de-gestion-comercial";
const DOCS = [
  { md: "terminos-y-condiciones.md", url: "/sgc/terminos", titulo: "Términos y condiciones", en: "Terms and conditions of SurtiNica",
    desc: "Términos y condiciones de la licencia de uso de SurtiNica, el sistema para distribuidoras y pulperías." },
  { md: "politica-de-privacidad.md", url: "/sgc/privacidad", titulo: "Política de privacidad", en: "Privacy policy of SurtiNica",
    desc: "Qué datos trata SurtiNica, dónde quedan y quién puede verlos." },
  { md: "privacidad-android.md", url: "/sgc/privacidad-android", titulo: "Privacidad en Android", tituloPagina: "Política de privacidad de SurtiNica para Android", en: "Privacy policy of SurtiNica for Android",
    desc: "Política de privacidad de la app SurtiNica para Android (ni.sgc.app): qué datos guarda, cuándo salen del celular y cómo borrarlos." },
  { md: "avisos-legales.md", url: "/sgc/avisos-legales", titulo: "Avisos legales", en: "Legal notices of SurtiNica",
    desc: "Límites de SurtiNica: datos, facturación, impuestos y marcas de terceros." },
];
const WEB = { md: "privacidad-web.md", url: "/privacidad", titulo: "Política de privacidad", en: "Privacy policy of this website",
  desc: "Qué datos usa la página www.slevenlio27.com y con qué servicios se conecta." };

const FAVICON = (() => {
  const js = fs.readFileSync(path.join(ROOT, "contenido.js"), "utf8");
  const f = (JSON.parse(js.slice(js.indexOf("{"), js.lastIndexOf("}") + 1)).photos || {}).favicon || "";
  return /^img\/subidas\/[\w.-]+$/.test(f) ? "/" + f : "/img/subidas/sgc-icono.png";
})();

const dir = process.argv[2];
if (!dir) { console.error("Uso: node tools/legal-sgc.mjs <ruta a legal/ de SurtiNica>"); process.exit(1); }

const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const urlDe = md => { const d = DOCS.find(x => x.md === md); return d ? d.url : null; };

export function publico(md) {
  const abre = (md.match(/<!--privado-->/g) || []).length, cierra = (md.match(/<!--\/privado-->/g) || []).length;
  if (abre !== cierra) throw new Error("Hay un <!--privado--> sin su <!--/privado--> (o al revés)");
  return md.replace(/<!--privado-->[\s\S]*?<!--\/privado-->/g, "").replace(/<!--[\s\S]*?-->/g, "");
}

/** Lo privado de los documentos, para comprobar que no quedó en ninguna página: cada tramo, sus números (cédula) y sus palabras que no salen en el texto público. */
export function privados(mds) {
  const plano = x => x.replace(/[*_\\]/g, "");
  const visible = mds.map(m => plano(publico(m))).join("\n").toLowerCase();
  const tramos = mds.flatMap(md => [...md.matchAll(/<!--privado-->([\s\S]*?)<!--\/privado-->/g)])
    .map(m => plano(m[1]).replace(/^[\s,.;:(]+|[\s,.;:)]+$/g, ""));
  const palabras = tramos.flatMap(t => t.split(/[\s,.;:()]+/)).filter(p => p.length > 3 && (/\d{3}/.test(p) || !visible.includes(p.toLowerCase())));
  return [...new Set([...tramos, ...palabras])].filter(Boolean);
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
  const url = ORIGIN + doc.url, deSgc = doc !== WEB;
  const title = doc.tituloPagina ? `${doc.tituloPagina} · Emilio Monzón` : deSgc ? `${doc.titulo} · SurtiNica · Emilio Monzón` : `${doc.titulo} · Emilio Monzón`;
  const nav = DOCS.map(d => `<li><a href="${d.url}"${d === doc ? ' aria-current="page"' : ""}>${esc(d.titulo)}</a></li>`).join("");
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
<link rel="icon" href="${deSgc ? "/img/subidas/surtinica-icono.png" : FAVICON}">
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
  <a class="volver" href="${deSgc ? PROYECTO : "/"}">← ${deSgc ? "Volver a SurtiNica" : "Volver al inicio"}</a>
</header>
<main id="main" class="wrap">
${deSgc ? `  <nav class="legal-nav" aria-label="Documentos legales de SurtiNica"><ul>${nav}</ul></nav>\n` : ""}  <article class="legal">
    <p class="idioma" lang="en">${esc(doc.en)}. This document is available in Spanish only.</p>
${cuerpo}
  </article>
</main>
</body>
</html>
`;
}

const paginas = [...DOCS.map(d => ({ d, ruta: path.join(dir, d.md) })), { d: WEB, ruta: path.join(ROOT, "legal", WEB.md) }]
  .map(({ d, ruta }) => ({ d, md: fs.readFileSync(ruta, "utf8") }));
const secretos = privados(paginas.map(p => p.md));
// Primero se revisan todas y después se escriben, para no dejar el sitio a medias.
const listas = paginas.map(({ d, md }) => {
  const salida = pagina(d, html(md)), texto = salida.replace(/<[^>]+>/g, "");
  if (secretos.some(x => texto.toLowerCase().includes(esc(x).toLowerCase()))) throw new Error(`${d.md}: quedó un dato privado en la página`);
  if (/COMPLETAR|BORRADOR/.test(salida)) throw new Error(`${d.md}: todavía es un borrador o le faltan datos`);
  return { archivo: `${d.url.slice(1)}.html`, salida };
});
fs.mkdirSync(path.join(ROOT, "sgc"), { recursive: true });
for (const { archivo, salida } of listas) {
  fs.writeFileSync(path.join(ROOT, archivo), salida);
  console.log(archivo);
}
