// Pone en sitemap.xml la fecha (lastmod) real de cada página: la del último commit de su archivo,
// o la de hoy si el archivo tiene cambios sin guardar. Las URL se añaden a mano en sitemap.xml.
// Uso: node tools/sitemap.mjs   (tools/prerender.mjs también lo ejecuta; necesita el historial completo de git)
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ORIGIN = "https://www.slevenlio27.com";
const git = (...args) => execFileSync("git", args, { cwd: ROOT }).toString().trim();

const archivoDe = (loc) => {
  const p = decodeURIComponent(loc.replace(ORIGIN, "")).replace(/^\//, "");
  if (!p) return "index.html";
  return path.extname(p) ? p : p + ".html";
};

export function actualizarSitemap() {
  const sm = path.join(ROOT, "sitemap.xml");
  const hoy = new Date().toISOString().slice(0, 10);
  const xml = fs.readFileSync(sm, "utf8").replace(/(<loc>([^<]*)<\/loc>\s*<lastmod>)[^<]*/g, (_, antes, loc) => {
    const archivo = archivoDe(loc);
    if (!fs.existsSync(path.join(ROOT, archivo))) throw new Error(`sitemap.xml: ${loc} no existe (${archivo})`);
    const fecha = git("status", "--porcelain", "--", archivo) ? hoy : git("log", "-1", "--format=%cs", "--", archivo);
    return antes + (fecha || hoy);
  });
  fs.writeFileSync(sm, xml);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) actualizarSitemap();
