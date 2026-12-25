/* Portafolio · renderizador multipágina.
   El contenido vive en contenido.js (lo genera admin.html). Cada página HTML
   indica cuál es con <body data-page="...">. */
(() => {
  "use strict";
  const PAGES = { inicio: "/", sobre: "/sobre-mi", proyectos: "/proyectos", habilidades: "/habilidades", experiencia: "/experiencia", contacto: "/contacto" };
  const ORDER = ["inicio", "sobre", "proyectos", "habilidades", "experiencia"];
  const page = (document.body.dataset.page in PAGES) ? document.body.dataset.page : "inicio";

  const BASE = {
    name: "", brand: { es: "", en: "" }, role: { es: "", en: "" }, hello: { es: "", en: "" }, about: { es: "", en: "" },
    footer: { es: "", en: "" }, share: { es: "", en: "" },
    photos: { profile: "", about: "", favicon: "", og: "" },
    socials: [],
    contact: { email: "", cv: "", cvName: "", text: { es: "", en: "" }, form: {} },
    projects: [], experience: [], stats: [], testimonials: [],
    skills: { display: ((window.SITE_DEFAULTS || {}).skills || {}).display || "tags", tech: { title: { es: "", en: "" }, items: [] }, tools: { title: { es: "", en: "" }, items: [] }, soft: { title: { es: "", en: "" }, items: [] } },
    sections: { sobre: true, proyectos: true, habilidades: true, experiencia: true, contacto: true, ctaBand: true, stickyCta: true, testimonials: false },
    theme: {},
    fx: (window.SITE_DEFAULTS || {}).fx || { particles: true, typer: true, brandIcons: true, preview: { mode: "slide", seconds: 5 } },
    metrics: (window.SITE_DEFAULTS || {}).metrics || { stars: true, downloads: true, supabaseUrl: "", supabaseKey: "" },
    seo: (window.SITE_DEFAULTS || {}).seo || {},
    ui: (window.SITE_DEFAULTS || {}).ui || { es: {}, en: {} }
  };
  const merge = (base, over) => {
    if (Array.isArray(base)) return Array.isArray(over) && over.length ? over : base;
    if (base && typeof base === "object") {
      if (over && typeof over === "object" && !Array.isArray(over)) {
        const out = {};
        for (const k of new Set([...Object.keys(base), ...Object.keys(over)])) out[k] = k in base ? merge(base[k], over[k]) : over[k];
        return out;
      }
      return base;
    }
    return over === undefined || over === null || over === "" ? base : over;
  };
  const normalize = raw => {
    const s = JSON.parse(JSON.stringify(raw || {}));
    if (s.links && !s.socials) s.socials = Object.keys(s.links).map(type => ({ type, url: s.links[type] || "" }));
    delete s.links;
    // Los textos de botones antiguos del admin no deben pisar los nuevos por defecto si están vacíos.
    return merge(BASE, s);
  };

  let state = normalize({}), assetMap = {}, ratios = {}, dims = {};
  let lang = "es";
  try { lang = localStorage.getItem("lang") || ""; } catch (e) {}
  if (lang !== "es" && lang !== "en") lang = (navigator.language || "es").toLowerCase().startsWith("en") ? "en" : "es";
  const t = f => (f && typeof f === "object") ? (String(f[lang] || "").trim() || String(f.es || "").trim()) : String(f || "").trim();
  const tOnly = f => (f && typeof f === "object") ? String(f[lang] || "").trim() : String(f || "").trim();
  const ui = () => merge(BASE.ui[lang], (state.ui || {})[lang]);

  /* ---------- helpers ---------- */
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const safeUrl = u => (u && !/^\s*(javascript|vbscript|data:text)/i.test(u)) ? String(u).trim() : "";
  const src = u => safeUrl(assetMap[u] || u);
  const initials = n => (n || "").split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join("").toUpperCase();
  const host = u => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch (e) { return ""; } };
  const paras = s => s.split(/\n+/).map(x => x.trim()).filter(Boolean).map(x => `<p>${esc(x)}</p>`).join("");
  const on = k => k === "inicio" || state.sections[k] !== false;
  const svg = (d, extra) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"${extra || ""}>${d}</svg>`;
  const ICONS = {
    whatsapp: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.87 9.87 0 0 0 4.74 1.21c5.46 0 9.91-4.45 9.91-9.91S17.5 2 12.04 2Zm0 18.15c-1.48 0-2.93-.4-4.2-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.2 8.2 0 0 1-1.26-4.38c0-4.54 3.7-8.24 8.25-8.24 4.54 0 8.24 3.7 8.24 8.24 0 4.55-3.7 8.24-8.24 8.24Zm4.52-6.16c-.25-.12-1.47-.72-1.69-.81-.23-.08-.39-.12-.56.13-.17.24-.64.8-.78.97-.15.17-.29.19-.54.06-.25-.12-1.05-.39-1.99-1.23-.74-.66-1.23-1.47-1.38-1.72-.14-.25-.01-.38.11-.5.11-.11.25-.29.37-.43.13-.15.17-.25.25-.42.08-.17.04-.31-.02-.43-.06-.13-.56-1.34-.76-1.84-.2-.48-.41-.42-.56-.43h-.48c-.17 0-.43.06-.66.31-.22.25-.86.85-.86 2.07 0 1.22.89 2.4 1.01 2.56.12.17 1.75 2.67 4.23 3.74.59.26 1.05.41 1.41.52.59.19 1.13.16 1.56.1.48-.07 1.47-.6 1.67-1.18.21-.58.21-1.07.15-1.18-.06-.1-.22-.16-.47-.28Z"/></svg>',
    github: '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8z"/></svg>',
    instagram: svg('<rect x="4" y="4" width="16" height="16" rx="4"/><circle cx="12" cy="12" r="3.2"/><path d="M16.5 7.5v.01"/>'),
    linkedin: svg('<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 11v5"/><path d="M8 8v.01"/><path d="M12 16v-5"/><path d="M16 16v-3a2 2 0 0 0-4 0"/>'),
    facebook: svg('<path d="M7 10v4h3v7h4v-7h3l1-4h-4V8a1 1 0 0 1 1-1h3V3h-3a5 5 0 0 0-5 5v2H7"/>'),
    x: svg('<path d="M4 4l11.7 16H20L8.3 4z"/><path d="M4 20l6.8-6.8m2.4-2.4L20 4"/>'),
    youtube: svg('<rect x="3" y="5" width="18" height="14" rx="4"/><path d="M10 9l5 3-5 3z"/>'),
    tiktok: svg('<path d="M21 7.9v4a10 10 0 0 1-5-1.9v4.5a6.5 6.5 0 1 1-8-6.3v4.3a2.5 2.5 0 1 0 4 2V3h4.1A6 6 0 0 0 21 7.9z"/>'),
    web: svg('<circle cx="12" cy="12" r="9"/><path d="M3.6 9h16.8"/><path d="M3.6 15h16.8"/><path d="M11.5 3a17 17 0 0 0 0 18"/><path d="M12.5 3a17 17 0 0 1 0 18"/>'),
    email: svg('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>'),
    copy: svg('<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/>'),
    book: svg('<path d="M4 5a2 2 0 0 1 2-2h13v15H6a2 2 0 0 0-2 2z"/><path d="M4 20a2 2 0 0 0 2 2h13v-4"/><path d="M9 7h6"/>'),
    down: svg('<path d="M12 4v11"/><path d="m7 10 5 5 5-5"/><path d="M5 20h14"/>'),
    out: svg('<path d="M14 4h6v6"/><path d="M20 4 11 13"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>'),
    moon: svg('<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z"/>'),
    sun: svg('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'),
    menu: svg('<path d="M4 7h16M4 12h16M4 17h16"/>'),
    x2: svg('<path d="M6 6l12 12M18 6 6 18"/>'),
    pin: svg('<path d="M12 21s7-6.1 7-11.5A7 7 0 0 0 5 9.5C5 14.9 12 21 12 21Z"/><circle cx="12" cy="9.5" r="2.5"/>'),
    check: svg('<path d="m5 12 4.5 4.5L19 7"/>'),
    code: svg('<path d="m8 8-5 4 5 4"/><path d="m16 8 5 4-5 4"/><path d="m14 5-4 14"/>'),
    wrench: svg('<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>'),
    arrow: svg('<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>'),
    prev: svg('<path d="m15 6-6 6 6 6"/>'),
    next: svg('<path d="m9 6 6 6-6 6"/>')
  };
  const LABELS = { whatsapp: "WhatsApp", github: "GitHub", instagram: "Instagram", linkedin: "LinkedIn", facebook: "Facebook", x: "X", youtube: "YouTube", tiktok: "TikTok", web: "Web", email: "Email" };
  const socialUrl = s => {
    let url = safeUrl(s.url);
    if (s.type === "email" && url && !/^mailto:/i.test(url)) url = "mailto:" + url;
    return url;
  };
  const waLink = () => { const s = state.socials.find(x => x.type === "whatsapp" && safeUrl(x.url)); return s ? safeUrl(s.url) : ""; };
  const email = () => (state.contact.email || "").trim();

  /* Acción principal de contacto: WhatsApp si existe, si no, correo; si no, la página de contacto. */
  const primaryCta = (label, cls) => {
    const u = ui(), wa = waLink(), em = email();
    if (wa) return `<a class="btn btn-cta ${cls || ""}" href="${esc(wa)}" target="_blank" rel="noopener">${ICONS.whatsapp}<span>${esc(label || u.wa)}</span></a>`;
    if (em) return `<a class="btn btn-cta ${cls || ""}" href="mailto:${esc(em)}">${ICONS.email}<span>${esc(label || u.noWa)}</span></a>`;
    return `<a class="btn btn-cta ${cls || ""}" href="${PAGES.contacto}"><span>${esc(label || u.ctaBtn)}</span></a>`;
  };

  /* ---------- descarga inteligente (proyectos con campo `download`) ---------- */
  const DL_OPTS = [
    { id: "win", os: "windows", label: "Windows", sub: "64 bits · instalador .exe", re: /_windows_amd64_setup\.exe$/, file: (n, v) => `${n}_${v}_windows_amd64_setup.exe` },
    { id: "mac-arm", os: "mac", label: "macOS · Apple Silicon", sub: "M1, M2, M3…", re: /_darwin_arm64\.tar\.gz$/, file: (n, v) => `${n}_${v}_darwin_arm64.tar.gz` },
    { id: "mac-x64", os: "mac", label: "macOS · Intel", sub: "", re: /_darwin_amd64\.tar\.gz$/, file: (n, v) => `${n}_${v}_darwin_amd64.tar.gz` },
    { id: "deb", os: "linux", label: "Linux · .deb", sub: "Debian, Ubuntu, Mint", re: /_linux_amd64\.deb$/, file: (n, v) => `${n}_${v}_linux_amd64.deb` },
    { id: "rpm", os: "linux", label: "Linux · .rpm", sub: "Fedora, openSUSE", re: /_linux_amd64\.rpm$/, file: (n, v) => `${n}_${v}_linux_amd64.rpm` },
    { id: "tgz", os: "linux", label: "Linux · .tar.gz", sub: "cualquier distribución", re: /_linux_amd64\.tar\.gz$/, file: (n, v) => `${n}_${v}_linux_amd64.tar.gz` }
  ];
  const detectOS = () => {
    const ua = navigator.userAgent || "", pl = (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || "";
    if (/Android|iPhone|iPad|iPod/i.test(ua) || (/Mac/i.test(pl) && navigator.maxTouchPoints > 1)) return "mobile";
    if (/Win/i.test(pl) || /Windows/i.test(ua)) return "windows";
    if (/Mac/i.test(pl)) return "mac";
    if (/CrOS/i.test(ua)) return "other";
    if (/Linux|X11/i.test(pl + ua)) return "linux";
    return "other";
  };
  // Datos de la última versión publicada (se consultan una vez por repositorio; si falla, se usan los enlaces de la versión fija).
  const releases = {};
  const dlRepo = p => { const d = p.download; return d && /^[\w.-]+\/[\w.-]+$/.test(d.repo || "") ? d : null; };
  // Modo de un solo archivo (download.file, p. ej. "SGC_{v}_instalador.exe"): un botón directo al instalador.
  const fileOpt = d => {
    const f = String(d.file || "");
    return { id: "file", os: "windows", re: new RegExp("^" + f.replace(/[.*+?^$()|[\]\\]/g, "\\$&").replace(/\{v\}/g, "[\\w.-]+") + "$"), file: (n, v) => f.replace(/\{v\}/g, v) };
  };
  const dlAsset = (r, d, o) => r && r.assets.find(x => (d.file || x.name.startsWith(d.repo.split("/")[1] + "_")) && o.re.test(x.name));
  const dlLink = (d, o) => {
    const r = releases[d.repo], name = d.repo.split("/")[1];
    const a = dlAsset(r, d, o); if (a) return { url: a.browser_download_url, tag: r.tag.replace(/^.*?(?=v\d)/, "") };
    const v = String(d.version || "").replace(/^v/, "");
    // download.url (opcional, p. ej. "descargas/SoftPan_{v}_x64-setup.exe"): el instalador está en este mismo sitio.
    if (d.url) return { url: String(d.url).replace(/\{v\}/g, v), tag: "v" + v };
    // download.tag (opcional, p. ej. "sge-v{v}") permite publicar varias apps en un mismo repositorio.
    const tag = d.tag ? String(d.tag).replace(/\{v\}/g, v) : "v" + v;
    return { url: `https://github.com/${d.repo}/releases/download/${tag}/${o.file(name, v)}`, tag: "v" + v };
  };
  const dlButton = (d, o, main) => {
    const l = dlLink(d, o);
    return `<span class="dl-item"><a class="btn btn-ghost dl-opt" href="${esc(l.url)}" rel="noopener" data-dl-opt="${o.id}" data-dl-repo="${esc(d.repo)}">${ICONS.down}<span>${esc(main ? ui().dl.get + " " + o.label : o.label)}</span></a>${o.sub ? `<small class="dl-sub">${esc(o.sub)}</small>` : ""}</span>`;
  };
  // Manual de usuario (opcional, download.manual = { url, label, sub }): botón al lado del instalador.
  const manualItem = d => {
    const m = d.manual, url = m && safeUrl(m.url); if (!url) return "";
    return `<span class="dl-item"><a class="btn btn-ghost dl-manual" href="${esc(url)}"${/^https?:/i.test(url) ? ' target="_blank"' : " download"} rel="noopener">${ICONS.book}<span>${esc(t(m.label) || ui().dl.manual)}</span></a>${t(m.sub) ? `<small class="dl-sub">${esc(t(m.sub))}</small>` : ""}</span>`;
  };
  // App para Android (opcional, download.android = { file, ready, label, sub, note, soon }): segundo botón, con enlace fijo a la
  // última versión. Aparece solo cuando esa versión trae el .apk; mientras tanto se ve «soon». Con ready: true se muestra siempre.
  const droid = d => d.android && /^[\w.-]+\.apk$/i.test(d.android.file || "") ? d.android : null;
  const droidOn = d => { const a = droid(d), r = releases[d.repo]; return !!a && (a.ready === true || !!(r && r.assets.some(x => x.name === a.file))); };
  const isAndroid = () => /Android/i.test(navigator.userAgent || "");
  const droidItem = d => {
    const a = droid(d); if (!a) return "";
    return `<span class="dl-item" data-dl-droid="on"${droidOn(d) ? "" : " hidden"}><a class="btn btn-ghost dl-opt" href="https://github.com/${esc(d.repo)}/releases/latest/download/${esc(a.file)}" rel="noopener" data-dl-opt="android" data-dl-repo="${esc(d.repo)}">${ICONS.down}<span>${esc(t(a.label) || ui().dl.get + " Android")}</span></a>${t(a.sub) ? `<small class="dl-sub">${esc(t(a.sub))}</small>` : ""}</span>`;
  };
  const droidNotes = d => {
    const a = droid(d), on = droidOn(d); if (!a) return "";
    return `${t(a.note) ? `<p class="dl-note" data-dl-droid="on"${on ? "" : " hidden"}>${esc(t(a.note))}</p>` : ""}${t(a.soon) ? `<p class="dl-note" data-dl-droid="off"${on ? " hidden" : ""}>${esc(t(a.soon))}</p>` : ""}`;
  };
  // download.paused = { es, en } (opcional): quita el botón del instalador y muestra ese aviso; el manual sigue disponible.
  const fileBlock = (d, u, p) => {
    if (d.paused) return `<div class="dl">${manualItem(d) ? `<div class="dl-main">${manualItem(d)}</div>` : ""}<p class="dl-note">${esc(t(d.paused))}</p></div>`;
    const l = dlLink(d, fileOpt(d)), os = detectOS(), onDroid = isAndroid() && !!droid(d);
    const win = `<span class="dl-item"><a class="btn btn-ghost dl-opt" href="${esc(l.url)}" rel="noopener" data-dl-opt="file" data-dl-repo="${esc(d.repo)}">${ICONS.down}<span>${esc(t(d.label) || u.get + " Windows")}</span></a><small class="dl-sub">${esc(u.win)}</small></span>`;
    return `<div class="dl" data-dl data-dl-key="${esc(pkey(p))}">
      <div class="dl-main">${onDroid ? droidItem(d) + win : win + droidItem(d)}${manualItem(d)}</div>
      ${t(d.note) ? `<p class="dl-note">${esc(t(d.note))}</p>` : ""}
      ${droidNotes(d)}
      ${os !== "windows" ? `<p class="dl-note"${onDroid ? ` data-dl-droid="off"${droidOn(d) ? " hidden" : ""}` : ""}>${esc(u.desktop)}</p>` : ""}
      <p class="dl-meta"><span data-dl-ver>${esc(u.ver + " " + l.tag)}</span>${t(d.meta) ? ` · ${esc(t(d.meta))}` : ""}</p></div>`;
  };
  const downloadBlock = p => {
    const d = dlRepo(p); if (!d) return "";
    if (d.file) return fileBlock(d, ui().dl, p);
    const u = ui().dl, os = detectOS(), l0 = dlLink(d, DL_OPTS[0]);
    const mine = DL_OPTS.filter(o => o.os === os), rest = DL_OPTS.filter(o => !mine.includes(o));
    const lead = os === "mobile" ? `<p class="dl-note">${esc(u.mobile)}</p>`
      : os === "other" ? `<p class="dl-note">${esc(u.other)}</p>`
      : `<div class="dl-main">${mine.map((o, i) => dlButton(d, o, os === "mac" || i === 0)).join("")}</div>${os === "mac" ? `<p class="dl-note">${esc(u.mac)}</p>` : ""}`;
    return `<div class="dl" data-dl data-dl-key="${esc(pkey(p))}">
      ${lead}${manualItem(d) ? `<div class="dl-main">${manualItem(d)}</div>` : ""}
      <p class="dl-meta"><span data-dl-ver>${esc(u.ver + " " + l0.tag)}</span> · ${esc(u.free)}</p>
      <details class="dl-more"${os === "mobile" || os === "other" ? " open" : ""}><summary>${esc(u.more)}</summary>
        <div class="dl-list">${(os === "mobile" || os === "other" ? DL_OPTS : rest).map(o => dlButton(d, o, false)).join("")}</div>
        <a class="dl-all" href="https://github.com/${esc(d.repo)}/releases" target="_blank" rel="noopener">${esc(u.all)}</a>
      </details></div>`;
  };
  // Cambia los enlaces a la última versión publicada cuando GitHub responde.
  const refreshDownloads = () => {
    document.querySelectorAll("[data-dl-opt]").forEach(a => {
      const d = dlRepo(state.projects.find(p => dlRepo(p) && dlRepo(p).repo === a.dataset.dlRepo) || {}); if (!d) return;
      const o = a.dataset.dlOpt === "file" ? fileOpt(d) : DL_OPTS.find(x => x.id === a.dataset.dlOpt), as = o && dlAsset(releases[d.repo], d, o);
      if (as) a.href = as.browser_download_url;
    });
    document.querySelectorAll("[data-dl-droid]").forEach(el => {
      const a = el.closest("[data-dl]").querySelector('[data-dl-opt="android"]'), d = a && dlRepo(state.projects.find(p => dlRepo(p) && dlRepo(p).repo === a.dataset.dlRepo) || {});
      if (d) el.hidden = (el.dataset.dlDroid === "on") !== droidOn(d);
    });
    // La etiqueta de versión sale del enlace del botón principal, para que nunca discrepen.
    document.querySelectorAll("[data-dl-ver]").forEach(el => {
      const a = el.closest("[data-dl]").querySelector('[data-dl-opt]:not([data-dl-opt="android"])'), m = a && /\/download\/([^/]+)\//.exec(a.href);
      if (m) el.textContent = ui().dl.ver + " " + m[1].replace(/^.*?(?=v\d)/, "");
    });
  };
  const loadReleases = () => state.projects.map(dlRepo).filter(Boolean).forEach(d => {
    if (releases[d.repo] !== undefined) return;
    releases[d.repo] = null;
    fetch(`https://api.github.com/repos/${d.repo}/releases/latest`, { headers: { Accept: "application/vnd.github+json" } })
      .then(r => r.ok ? r.json() : Promise.reject())
      .then(j => { if (j && j.tag_name && Array.isArray(j.assets)) { releases[d.repo] = { tag: j.tag_name, assets: j.assets }; refreshDownloads(); } })
      .catch(() => {});
  });

  /* ---------- valoraciones y conteo de descargas ----------
     Solo para proyectos con `key`. Valoraciones y conteo por clics viven en Supabase (RPC por fetch, sin librería);
     el conteo «github» suma las descargas de los instaladores de las versiones publicadas.
     Sin URL y clave de Supabase no se muestra ni se pide nada de valoraciones. El HTML generado (prerender) deja
     los contenedores vacíos; se llenan aquí, al cargar la página. */
  const MX_INSTALLER = /\.(exe|msi|dmg|appimage|deb|rpm|zip|apk|tar\.gz)$/i;
  const mxPrerender = !!window.__PRERENDER__;
  const mxCfg = () => {
    const m = state.metrics || {}, url = String(m.supabaseUrl || "").trim().replace(/\/+$/, ""), key = String(m.supabaseKey || "").trim();
    return { stars: m.stars !== false, downloads: m.downloads !== false, url: /^https:\/\/[^\s/]+/i.test(url) ? url : "", key };
  };
  const backend = () => { const c = mxCfg(); return c.url && c.key ? c : null; };
  const pkey = p => { const k = String((p && p.key) || "").trim(); return /^[\w-]{1,60}$/.test(k) ? k : ""; };
  const rateOn = p => !!pkey(p) && p.rate === true && mxCfg().stars && !!backend();
  const dlSource = p => { const s = String(p.downloadsSource || "github"); return s === "clicks" || s === "contador" || s === "none" ? s : "github"; };
  const dlOn = p => !!pkey(p) && mxCfg().downloads && !!dlRepo(p) && dlSource(p) !== "none";
  let mxWarned = false;
  const mxWarn = e => { if (!mxWarned) { mxWarned = true; try { console.warn("[valoraciones] no disponible:", e && e.message ? e.message : e); } catch (x) {} } };
  const rpc = (fn, body, extra) => {
    const b = backend(); if (!b) return Promise.reject(new Error("sin backend"));
    return fetch(`${b.url}/rest/v1/rpc/${fn}`, { method: "POST", headers: { apikey: b.key, ...(b.key.startsWith("eyJ") ? { Authorization: "Bearer " + b.key } : {}), "Content-Type": "application/json" }, body: JSON.stringify(body), ...(extra || {}) })
      .then(r => r.ok ? r.json() : Promise.reject(new Error("HTTP " + r.status)));
  };
  const rowOf = r => { const x = Array.isArray(r) ? r[0] : r; return x && typeof x === "object" && x.proyecto ? { prom: x.promedio == null ? null : +x.promedio, votos: +x.votos || 0, desc: +x.descargas || 0 } : null; };
  let summary = {}, summaryLoaded = false;
  const fmt = (n, dec) => {
    const loc = lang === "es" ? "es" : "en";
    try { return new Intl.NumberFormat(loc, dec ? { minimumFractionDigits: 1, maximumFractionDigits: 1 } : { useGrouping: "always" }).format(n); }
    catch (e) { try { return new Intl.NumberFormat(loc).format(n); } catch (x) { return String(n); } }
  };
  const loadSummary = () => {
    if (mxPrerender || summaryLoaded || !backend() || !state.projects.some(p => pkey(p) && (rateOn(p) || (dlOn(p) && dlSource(p) === "clicks")))) return;
    summaryLoaded = true;
    rpc("portafolio_resumen", {}).then(rows => {
      (Array.isArray(rows) ? rows : []).forEach(x => { const r = rowOf(x); if (r) summary[x.proyecto] = r; });
      paintMetrics();
    }).catch(e => { summaryLoaded = false; mxWarn(e); });
  };
  // Contador simple (downloadsSource "contador"): sin base de datos propia, usa el servicio gratuito Abacus
  // (abacus.jasoncameron.dev). /get lee el total y /hit suma 1. El contador se borra si pasa 6 meses sin visitas.
  const CTR_API = "https://abacus.jasoncameron.dev", CTR_NS = "slevenlio27-com";
  const ctrKey = k => "descargas-" + k;
  const ctr = {};
  const loadCounters = () => {
    if (mxPrerender) return;
    state.projects.filter(p => dlOn(p) && dlSource(p) === "contador").forEach(p => {
      const k = pkey(p); if (ctr[k] !== undefined) return;
      ctr[k] = null;
      fetch(`${CTR_API}/get/${CTR_NS}/${ctrKey(k)}`, { cache: "no-store" })
        .then(r => r.status === 404 ? { value: 0 } : r.ok ? r.json() : Promise.reject(new Error("contador HTTP " + r.status)))
        .then(j => { ctr[k] = +j.value || 0; paintMetrics(); })
        .catch(e => { ctr[k] = undefined; mxWarn(e); });
    });
  };
  // Descargas de GitHub: una consulta por repositorio, guardada una hora en sessionStorage (la API sin token permite 60 por hora).
  const ghRel = {};
  const loadGhCounts = () => {
    if (mxPrerender) return;
    const repos = new Set(state.projects.filter(p => dlOn(p) && dlSource(p) === "github").map(p => dlRepo(p).repo));
    let cached = false;
    repos.forEach(repo => {
      if (ghRel[repo] !== undefined) return;
      const ck = "mx-gh:" + repo;
      try { const c = JSON.parse(sessionStorage.getItem(ck) || "null"); if (c && Date.now() - c.t < (c.d ? 36e5 : 6e5)) { ghRel[repo] = c.d; cached = true; return; } } catch (e) {}
      ghRel[repo] = null;
      fetch(`https://api.github.com/repos/${repo}/releases?per_page=100`, { headers: { Accept: "application/vnd.github+json" } })
        .then(r => r.ok ? r.json() : Promise.reject(new Error("GitHub HTTP " + r.status)))
        .then(j => {
          const d = (Array.isArray(j) ? j : []).filter(r => r && !r.draft).map(r => ({ tag: String(r.tag_name || ""), n: (r.assets || []).filter(a => MX_INSTALLER.test(a.name || "")).reduce((s, a) => s + (+a.download_count || 0), 0) }));
          ghRel[repo] = d; try { sessionStorage.setItem(ck, JSON.stringify({ t: Date.now(), d })); } catch (e) {}
          paintMetrics();
        })
        .catch(e => { ghRel[repo] = false; try { sessionStorage.setItem(ck, JSON.stringify({ t: Date.now(), d: null })); } catch (x) {} mxWarn(e); });
    });
    if (cached) paintMetrics();
  };
  const ghTotal = p => {
    const d = dlRepo(p), list = ghRel[d.repo]; if (!Array.isArray(list)) return null;
    const prefix = d.tag ? String(d.tag).split("{v}")[0] : "";
    return list.filter(r => r.tag.startsWith(prefix)).reduce((s, r) => s + r.n, 0);
  };
  // Lo que se muestra de un proyecto: { rating: {avg, votes} | null, dl: total | null }
  const mxInfo = p => {
    const k = pkey(p), s = summary[k], out = { rating: null, dl: null };
    if (rateOn(p) && s && s.votos > 0 && s.prom != null) out.rating = { avg: s.prom, votes: s.votos };
    if (dlOn(p)) {
      const base = Math.max(0, Math.floor(+p.downloadsBase || 0)), src = dlSource(p);
      const n = src === "clicks" ? (backend() && s ? s.desc : 0) : src === "contador" ? (ctr[k] || 0) : (ghTotal(p) || 0);
      if (base + n > 0) out.dl = base + n;
    }
    return out;
  };
  const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 2.6l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 16.9l-5.7 3.2 1.2-6.4L2.8 9.3l6.4-.8L12 2.6z"/></svg>';
  const mxSummaryHtml = (p, chip) => {
    const m = ui().mx, i = mxInfo(p), bits = [];
    if (i.rating) bits.push(`<span class="mx-item mx-rating"><span class="mx-star">${STAR}</span><strong>${esc(fmt(i.rating.avg, 1))}</strong><span class="visually-hidden"> ${esc(m.of5)}</span>${chip ? "" : `<span class="mx-sub">· ${esc(fmt(i.rating.votes) + " " + (i.rating.votes === 1 ? m.vote : m.votes))}</span>`}</span>`);
    if (i.dl) bits.push(`<span class="mx-item mx-dl">${ICONS.down}<strong>${esc(fmt(i.dl))}</strong><span class="${chip ? "visually-hidden" : "mx-sub"}"> ${esc(i.dl === 1 ? m.dl : m.dls)}</span></span>`);
    return bits.join("");
  };
  const mxRaterHtml = p => {
    const m = ui().mx, k = pkey(p), mine = myVote(k);
    return `<div class="rate" data-rate="${esc(k)}"><p class="rate-q" id="rate-q-${esc(k)}">${esc(m.rateQ)}</p>
      <div class="stars" role="radiogroup" aria-labelledby="rate-q-${esc(k)}">${[1, 2, 3, 4, 5].map(n => `<button type="button" class="star${n <= mine ? " on" : ""}" role="radio" aria-checked="${n === mine}" tabindex="${n === (mine || 1) ? 0 : -1}" data-star="${n}" style="--i:${n - 1}" aria-label="${esc(m.star.replace("{n}", n))}">${STAR}</button>`).join("")}</div>
      <p class="rate-msg" role="status" aria-live="polite">${esc(mine ? m.yours.replace("{n}", mine) : "")}</p></div>`;
  };
  // Llena los contenedores (resumen, insignias y valoración) con los datos que haya; lo que no tenga datos queda oculto.
  const paintMetrics = () => {
    if (mxPrerender) return;
    const byKey = {}; state.projects.forEach(p => { const k = pkey(p); if (k && !byKey[k]) byKey[k] = p; });
    document.querySelectorAll("[data-mx-sum],[data-mx-chip]").forEach(el => {
      const p = byKey[el.dataset.mxSum || el.dataset.mxChip]; if (!p) return;
      const h = mxSummaryHtml(p, "mxChip" in el.dataset);
      if (el.innerHTML !== h) el.innerHTML = h;
      el.hidden = !h;
    });
    document.querySelectorAll("[data-mx-rate]").forEach(el => {
      const p = byKey[el.dataset.mxRate], on = !!p && rateOn(p);
      if (on && !el.firstElementChild) el.innerHTML = mxRaterHtml(p);
      el.hidden = !on;
    });
  };
  /* Voto de este navegador: un identificador anónimo y la calificación propia quedan en localStorage. */
  let voterMem = "";
  const voter = () => {
    let id = ""; try { id = localStorage.getItem("mx-voter") || ""; } catch (e) {}
    if (!id) id = voterMem;
    if (!id) {
      id = window.crypto && crypto.randomUUID ? crypto.randomUUID() : "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, c => { const r = Math.random() * 16 | 0; return (c === "x" ? r : (r & 3 | 8)).toString(16); });
      voterMem = id; try { localStorage.setItem("mx-voter", id); } catch (e) {}
    }
    return id;
  };
  const myVote = k => { try { const n = parseInt(localStorage.getItem("mx-vote:" + k), 10); return n >= 1 && n <= 5 ? n : 0; } catch (e) { return 0; } };
  const starFill = (box, n) => box.querySelectorAll(".star").forEach((b, i) => b.classList.toggle("on", i < n));
  const castVote = async (box, n) => {
    const k = box.dataset.rate, stars = box.querySelector(".stars"), msg = box.querySelector(".rate-msg"), m = ui().mx, before = myVote(k);
    if (box.dataset.busy) return;
    // En la vista previa del admin no se envían votos reales: solo se muestra cómo se vería.
    if (preview) { starFill(box, n); msg.textContent = m.thanks; return; }
    box.dataset.busy = "1"; stars.setAttribute("aria-busy", "true");
    try {
      const row = rowOf(await rpc("portafolio_votar", { p_proyecto: k, p_voter: voter(), p_estrellas: n }));
      try { localStorage.setItem("mx-vote:" + k, String(n)); } catch (e) {}
      if (row) summary[k] = row;
      stars.querySelectorAll(".star").forEach((b, i) => { b.setAttribute("aria-checked", String(i + 1 === n)); b.tabIndex = i + 1 === n ? 0 : -1; });
      starFill(box, n);
      const pick = stars.querySelector(`[data-star="${n}"]`);
      if (pick && !reduceMotion.matches) { pick.classList.remove("pop"); void pick.offsetWidth; pick.classList.add("pop"); }
      msg.textContent = before ? m.changed : m.thanks;
      paintMetrics();
    } catch (e) { mxWarn(e); starFill(box, before); msg.textContent = m.fail; }
    delete box.dataset.busy; stars.removeAttribute("aria-busy");
  };
  // Sistema y tipo de equipo de quien descarga, para el desglose por día (sin IP ni datos de la persona).
  // El iPad se presenta como Mac; lo delata la pantalla táctil. Está repetido en js/surtinica.js.
  const equipo = () => {
    const ua = navigator.userAgent || "", ipad = /iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
    const sistema = /Android/i.test(ua) ? "Android" : ipad || /iPhone|iPod/.test(ua) ? "iPhone/iPad" : /Windows/i.test(ua) ? "Windows" : /Macintosh/.test(ua) ? "Mac" : /CrOS/.test(ua) ? "Otro" : /Linux|X11/.test(ua) ? "Linux" : "Otro";
    const dispositivo = ipad || (sistema === "Android" && !/Mobile/i.test(ua)) ? "Tablet" : sistema === "Android" || sistema === "iPhone/iPad" ? "Celular" : sistema === "Otro" && !/CrOS/.test(ua) ? "Otro" : "PC";
    return { p_sistema: sistema, p_dispositivo: dispositivo };
  };
  // Una vez por navegador cada 10 minutos, para que tocar el botón varias veces no infle el total.
  const firstClick = (k, box) => {
    const sk = "mx-ctr:" + k; let last = 0; try { last = +localStorage.getItem(sk) || 0; } catch (x) {}
    const now = Date.now(); if (now - last < 6e5 || now - (box._mxAt || 0) < 3000) return false;
    box._mxAt = now; try { localStorage.setItem(sk, String(now)); } catch (x) {}
    return true;
  };
  document.addEventListener("click", e => {
    const b = e.target.closest && e.target.closest(".rate .star");
    if (b) { castVote(b.closest(".rate"), +b.dataset.star); return; }
    // Descargas con conteo por clics: se avisa sin esperar y sin tocar el enlace, para no frenar nunca la descarga.
    const a = e.target.closest && e.target.closest("[data-dl-opt]"), box = a && a.closest("[data-dl]"), k = box && box.dataset.dlKey;
    if (!k || preview || mxPrerender) return;
    const p = state.projects.find(x => pkey(x) === k);
    if (!p || !dlOn(p)) return;
    if (dlSource(p) === "contador") {
      if (!firstClick(k, box)) return;
      try {
        fetch(`${CTR_API}/hit/${CTR_NS}/${ctrKey(k)}`, { keepalive: true, cache: "no-store" })
          .then(r => r.ok ? r.json() : Promise.reject(new Error("contador HTTP " + r.status)))
          .then(j => { const v = +j.value; if (isFinite(v)) { ctr[k] = v; paintMetrics(); } })
          .catch(mxWarn);
      } catch (x) { mxWarn(x); }
      return;
    }
    if (dlSource(p) !== "clicks" || !backend()) return;
    if (!firstClick(k, box)) return;
    try {
      rpc("portafolio_sumar_descarga", { p_proyecto: k, ...equipo() }, { keepalive: true }).then(n => {
        const v = Array.isArray(n) ? n[0] : n;
        if (typeof v === "number" && isFinite(v)) { summary[k] = Object.assign(summary[k] || { prom: null, votos: 0 }, { desc: v }); paintMetrics(); }
      }).catch(mxWarn);
    } catch (x) { mxWarn(x); }
  });
  // Estrellas con teclado (flechas, Inicio y Fin mueven el foco; Espacio o Intro califican) y vista previa al pasar o enfocar.
  document.addEventListener("keydown", e => {
    const b = e.target.closest && e.target.closest(".rate .star"); if (!b) return;
    const box = b.closest(".rate"), all = [...box.querySelectorAll(".star")], i = all.indexOf(b);
    const to = { ArrowRight: i + 1, ArrowUp: i + 1, ArrowLeft: i - 1, ArrowDown: i - 1, Home: 0, End: 4 }[e.key];
    if (to == null) return;
    e.preventDefault(); const nb = all[Math.max(0, Math.min(4, to))];
    all.forEach(x => { x.tabIndex = x === nb ? 0 : -1; }); nb.focus();
  });
  const preFill = (e, n) => { const b = e.target.closest && e.target.closest(".rate .star"); if (b) starFill(b.closest(".rate"), n === null ? +b.dataset.star : n); };
  const restore = e => { const box = e.target.closest && e.target.closest(".rate"); if (box && !box.contains(e.relatedTarget)) starFill(box, myVote(box.dataset.rate)); };
  document.addEventListener("animationend", e => { const b = e.target.closest && e.target.closest(".star.pop"); if (b) b.classList.remove("pop"); });
  document.addEventListener("mouseover", e => preFill(e, null));
  document.addEventListener("focusin", e => preFill(e, null));
  document.addEventListener("mouseout", restore);
  document.addEventListener("focusout", restore);
  const loadMetrics = () => { paintMetrics(); loadSummary(); loadGhCounts(); loadCounters(); };

  /* ---------- marcos de capturas ---------- */
  // width y height reservan el espacio de la imagen antes de que cargue (evita saltos de diseño).
  const wh = u => dims[u] ? ` width="${dims[u][0]}" height="${dims[u][1]}"` : "";
  const isPortrait = url => (ratios[url] || 0) > 1.15;
  const shot = (p, opts) => {
    const img = src(p.image), title = t(p.title), demo = safeUrl(p.demo), o = opts || {};
    const alt = t(p.imageAlt) || ((lang === "es" ? "Captura de " : "Screenshot of ") + title);
    const media = img ? `<img src="${esc(img)}" alt="${esc(alt)}"${wh(img)} loading="${o.eager ? "eager" : "lazy"}" decoding="async" onerror="this.remove()">` : "";
    const fallback = `<span class="shot-initials" aria-hidden="true">${esc(initials(title))}</span>`;
    const at = o.slot == null ? "" : ` data-slot="${o.slot}"`;
    if (img && isPortrait(img)) return `<figure class="device phone ${o.cls || ""}"${at}><div class="phone-screen">${fallback}${media}</div></figure>`;
    return `<figure class="device browser ${o.cls || ""}"${at}>
      <div class="browser-bar" aria-hidden="true"><i></i><i></i><i></i><span>${esc(host(demo) || title)}</span></div>
      <div class="browser-screen"${img && ratios[img] ? ` style="--r:${Math.max(.42, Math.min(.75, ratios[img])).toFixed(3)}"` : ""}>${fallback}${media}</div></figure>`;
  };

  // Capturas de la versión móvil que acompañan a la principal (opcionales, hasta dos).
  const phones = p => [p.phone, p.phone2].map(src).filter(Boolean);
  // Más pantallas del proyecto (opcional): miniaturas que cambian la captura principal.
  const gallery = p => (Array.isArray(p.gallery) ? p.gallery : []).filter(g => g && src(g.image));
  const thumbs = p => {
    const g = gallery(p); if (!g.length || !src(p.image)) return "";
    const items = [{ image: p.image, cap: { es: ui().overview, en: ui().overview } }, ...g];
    return `<ul class="shot-thumbs" aria-label="${esc(ui().screens + t(p.title))}">${items.map((x, k) => {
      const u = src(x.image), cap = t(x.cap);
      return `<li><button type="button" data-shot="${esc(u)}" data-cap="${esc(cap)}" data-alt="${esc(t(x.alt))}" aria-pressed="${k ? "false" : "true"}"><img src="${esc(u)}" alt="" loading="lazy" decoding="async"><span>${esc(cap)}</span></button></li>`;
    }).join("")}</ul>`;
  };

  /* ---------- piezas compartidas ---------- */
  const header = () => {
    const u = ui(), dark = document.documentElement.dataset.theme !== "light";
    const tools = `<button class="icon-btn" type="button" data-lang aria-label="${esc(u.langSwitch)}"><span class="lang-code">${lang === "es" ? "EN" : "ES"}</span></button>
      <button class="icon-btn" type="button" data-theme-toggle aria-label="${esc(dark ? u.themeLight : u.themeDark)}">${dark ? ICONS.sun : ICONS.moon}</button>`;
    const links = ORDER.filter(on).map(k => `<li><a href="${PAGES[k]}"${k === page ? ' aria-current="page"' : ""}>${esc(u.nav[k])}</a></li>`).join("");
    return `<header class="site-header" id="header">
  <div class="wrap header-row">
    <a class="brand" href="${PAGES.inicio}" aria-label="${esc(state.name)}, ${esc(u.nav.inicio)}">
      <span class="brand-mark" aria-hidden="true">${esc(initials(state.name))}</span>
      <span class="brand-name" title="${esc(state.name)}">${esc(state.name)}</span>
    </a>
    <nav class="nav" id="nav" aria-label="${esc(u.sections)}">
      <ul>${links}</ul>
      <a class="btn btn-cta btn-sm nav-cta" href="${PAGES.contacto}"${page === "contacto" ? ' aria-current="page"' : ""}>${esc(u.nav.contacto)}</a>
      <div class="nav-tools">${tools}</div>
    </nav>
    <div class="header-tools">
      <div class="desk-tools">${tools}</div>
      <a class="btn btn-cta btn-sm mobile-cta" href="${PAGES.contacto}"${page === "contacto" ? ' aria-current="page"' : ""}>${esc(u.nav.contacto)}</a>
      <button class="icon-btn menu-btn" type="button" data-menu aria-expanded="false" aria-controls="nav" aria-label="${esc(u.menu)}">${ICONS.menu}</button>
    </div>
  </div>
</header>`;
  };
  const pageHead = (title, lead) => `<header class="page-head wrap"><h1>${esc(title)}</h1>${lead ? `<p class="lead">${esc(lead)}</p>` : ""}</header>`;
  const socials = cls => state.socials.filter(s => socialUrl(s)).length ? `<ul class="socials${(state.fx || {}).brandIcons === false ? "" : " brand"} ${cls || ""}">${state.socials.filter(s => socialUrl(s)).map(s => {
    const url = socialUrl(s), lbl = LABELS[s.type] || "Web";
    return `<li><a href="${esc(url)}" aria-label="${lbl}" data-net="${esc(s.type)}"${/^mailto:/i.test(url) ? "" : ' target="_blank" rel="noopener"'}>${ICONS[s.type] || ICONS.web}</a></li>`;
  }).join("")}</ul>` : "";
  /* Bloque de cierre «Hablemos» (todas las páginas menos contacto). */
  const ctaBand = () => {
    if (page === "contacto" || state.sections.ctaBand === false) return "";
    const u = ui();
    return `<section class="cta-band" aria-labelledby="cta-title"><div class="wrap cta-inner">
  <div class="cta-text"><h2 id="cta-title">${esc(u.ctaTitle)}</h2>${u.ctaLead ? `<p class="cta-lead">${esc(u.ctaLead)}</p>` : ""}</div>
  <div class="cta-actions">${primaryCta(u.ctaBtn, "btn-lg")}</div>
</div></section>`;
  };
  /* Barra fija inferior en móvil con el botón de WhatsApp. */
  const stickyBar = () => (page === "contacto" || state.sections.stickyCta === false) ? "" : `<div class="sticky-cta" data-sticky>${primaryCta(ui().stickyCta)}</div>`;
  /* Colores editables desde el admin: solo se aplican si son hex válidos. */
  const HEX = /^#[0-9a-f]{6}$/i;
  const lum = h => { const c = [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4)); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  // Tinta del botón: la oscura o la blanca, la que mejor contraste dé con el más exigente de los dos colores.
  const inkFor = (a, b) => ratio("#070B16", a) >= 4.5 && ratio("#070B16", b) >= 4.5 ? "#070B16" : (Math.min(ratio("#FFFFFF", a), ratio("#FFFFFF", b)) > Math.min(ratio("#070B16", a), ratio("#070B16", b)) ? "#FFFFFF" : "#070B16");
  const themeCss = (sel, o) => {
    o = o || {}; const d = [];
    const a = HEX.test(o.accent || "") ? o.accent : "", b = HEX.test(o.accent2 || "") ? o.accent2 : "", bg = HEX.test(o.bg || "") ? o.bg : "";
    if (a) d.push(`--pine:${a};--amber:${a};--live:${a};--pine-ink:${inkFor(a, a)}`);
    if (b) d.push(`--violet:${b}`);
    if (a || b) { const x = a || (sel === "dark" ? "#28C8E8" : "#0A7FA0"), y = b || (sel === "dark" ? "#8A6AF6" : "#6A4BE0"); d.push(`--cta-bg:linear-gradient(90deg,${x},${y});--amber-ink:${inkFor(x, y)}`); }
    if (bg) d.push(`--bg:${bg}`);
    return d.length ? `${sel === "dark" ? ":root" : ':root[data-theme="light"]'}{${d.join(";")}}` : "";
  };
  const applyTheme = () => {
    const th = state.theme || {};
    let el = document.getElementById("theme-vars");
    if (!el) { el = document.createElement("style"); el.id = "theme-vars"; document.head.appendChild(el); }
    el.textContent = themeCss("dark", th) + themeCss("light", th.light);
    const mt = document.querySelector('meta[name="theme-color"]');
    if (mt) mt.setAttribute("content", HEX.test(th.bg || "") ? th.bg : "#070B16");
  };
  // Enlaces a los documentos legales de un proyecto (campo opcional `legal` en contenido.js).
  const legalLinks = p => {
    const ls = (Array.isArray(p.legal) ? p.legal : []).filter(l => l && /^\/[\w/-]+$/.test(l.url || "") && t(l.label));
    return ls.length ? `<ul class="case-legal">${ls.map(l => `<li><a href="${esc(l.url)}">${esc(t(l.label))}</a></li>`).join("")}</ul>` : "";
  };
  const footer = () => {
    const list = socials();
    return `<footer class="site-footer"><div class="wrap footer-row">${list}<a class="footer-legal" href="/privacidad">${lang === "es" ? "Política de privacidad" : "Privacy policy (Spanish)"}</a></div></footer>`;
  };

  /* ---------- vistas ---------- */
  const withImage = () => state.projects.filter(p => src(p.image));
  /* Vista previa de la portada: un solo marco de navegador que muestra la captura de cada proyecto, uno tras otro.
     Animación y segundos se eligen en el admin (fx.preview). Cada proyecto aparece salvo que tenga inHero === false. */
  const PV_MODES = ["slide", "fade", "scroll", "none"];
  const pvCfg = () => {
    const p = (state.fx && state.fx.preview) || {};
    const secs = Math.min(15, Math.max(3, parseFloat(p.seconds) || 5));
    return { mode: PV_MODES.includes(p.mode) ? p.mode : "slide", ms: Math.round(secs * 1000) };
  };
  const heroShots = () => withImage().filter(p => p.inHero !== false);
  const previewHtml = list => {
    if (!list.length) return "";
    const cfg = pvCfg(), many = list.length > 1, u = ui();
    const slides = list.map((p, i) => {
      const img = src(p.image), title = t(p.title), r = ratios[img] || 0;
      const alt = t(p.imageAlt) || ((lang === "es" ? "Captura de " : "Screenshot of ") + title);
      const tall = cfg.mode === "scroll" && r > .7 ? " tall" : "";
      return `<div class="pv-slide${i ? "" : " is-active"}" data-title="${esc(title)}"${i ? ' aria-hidden="true"' : ""}><span class="shot-initials" aria-hidden="true">${esc(initials(title))}</span><img class="${tall.trim()}" src="${esc(img)}" alt="${esc(alt)}"${wh(img)} loading="${i ? "lazy" : "eager"}" decoding="async" onerror="this.remove()">${pkey(p) ? `<span class="mx-chip" data-mx-chip="${esc(pkey(p))}" hidden></span>` : ""}</div>`;
    }).join("");
    const dots = many ? `<div class="pv-dots" role="group" aria-label="${esc(u.pvLabel)}">${list.map((p, i) => `<button class="pv-dot${i ? "" : " done"}" type="button" data-pv-go="${i}" aria-label="${esc(u.pvGo + t(p.title))}"${i ? "" : ' aria-current="true"'}><span class="pv-track"><span class="pv-fill"></span></span></button>`).join("")}</div>` : "";
    return `<div class="pv" data-pv data-mode="${cfg.mode}" data-ms="${cfg.ms}">
  <figure class="device browser pv-frame"><div class="browser-bar"><i aria-hidden="true"></i><i aria-hidden="true"></i><i aria-hidden="true"></i><span class="pv-title" data-pv-title aria-live="polite" aria-atomic="true">${esc(t(list[0].title))}</span></div>
  <div class="pv-screen">${slides}</div></figure>${dots}</div>`;
  };
  let rotStop = null, projIndex = 0;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const stopRotation = () => { if (rotStop) rotStop(); rotStop = null; };
  const startRotation = () => {
    stopRotation();
    const box = document.querySelector("[data-pv]");
    if (!box) return;
    const slides = [...box.querySelectorAll(".pv-slide")], dots = [...box.querySelectorAll(".pv-dot")], title = box.querySelector("[data-pv-title]");
    const n = slides.length; if (n < 2) return;
    const mode = box.dataset.mode, ms = +box.dataset.ms || 5000, manual = reduceMotion.matches;
    box.classList.toggle("pv-manual", manual);
    heroShots().forEach(p => { const im = new Image(); im.src = src(p.image); });
    let cur = 0, prog = null, titleTimer = 0, hover = false, focus = false, seen = true;
    const imgAnims = new Map();
    const canRun = () => !hover && !focus && seen && !document.hidden;
    const sync = () => { const run = canRun(); if (prog) run ? prog.play() : prog.pause(); imgAnims.forEach(a => run ? a.play() : a.pause()); };
    const setTitle = txt => {
      clearTimeout(titleTimer);
      if (manual || mode === "none") { title.textContent = txt; return; }
      title.classList.add("is-swap");
      titleTimer = setTimeout(() => { title.textContent = txt; title.classList.remove("is-swap"); }, 160);
    };
    const go = i => {
      const prev = cur; cur = i;
      if (prog) prog.cancel(); prog = null;
      imgAnims.forEach((a, k) => { if (k !== i && k !== prev) { a.cancel(); imgAnims.delete(k); } });
      if (imgAnims.has(i)) { imgAnims.get(i).cancel(); imgAnims.delete(i); }
      slides.forEach((s, k) => {
        s.classList.toggle("is-active", k === i);
        s.classList.toggle("is-prev", k === prev && k !== i);
        s.setAttribute("aria-hidden", k === i ? "false" : "true");
      });
      dots.forEach((d, k) => { d.classList.toggle("done", k < i || (manual && k === i)); if (k === i) d.setAttribute("aria-current", "true"); else d.removeAttribute("aria-current"); });
      if (i !== prev) setTitle(slides[i].dataset.title);
      if (manual) return;
      const im = slides[i].querySelector("img");
      if (im && mode === "fade") imgAnims.set(i, im.animate([{ transform: "scale(1)" }, { transform: "scale(1.07)" }], { duration: ms + 900, easing: "linear", fill: "forwards" }));
      if (im && mode === "scroll" && im.classList.contains("tall")) {
        const dy = im.offsetHeight - slides[i].clientHeight;
        if (dy > 6) imgAnims.set(i, im.animate([{ transform: "translateY(0)", offset: 0 }, { transform: "translateY(0)", offset: .14 }, { transform: `translateY(${-dy}px)`, offset: .9 }, { transform: `translateY(${-dy}px)`, offset: 1 }], { duration: ms, easing: "cubic-bezier(.45, 0, .55, 1)", fill: "forwards" }));
      }
      const fill = dots[i].querySelector(".pv-fill");
      prog = fill.animate([{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], { duration: ms, easing: "linear", fill: "forwards" });
      prog.finished.then(() => go((cur + 1) % n)).catch(() => {});
      sync();
    };
    const onIn = () => { hover = true; sync(); }, onOut = () => { hover = false; sync(); };
    const onFocusIn = e => { if (e.target.matches && e.target.matches(":focus-visible")) { focus = true; sync(); } };
    const onFocusOut = () => { focus = false; sync(); };
    const onVis = () => sync();
    const onClick = e => { const b = e.target.closest("[data-pv-go]"); if (b) go(+b.dataset.pvGo); };
    const onKey = e => {
      const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (!d) return;
      const k = (cur + d + n) % n; go(k); dots[k].focus(); e.preventDefault();
    };
    box.addEventListener("mouseenter", onIn); box.addEventListener("mouseleave", onOut);
    box.addEventListener("focusin", onFocusIn); box.addEventListener("focusout", onFocusOut);
    box.addEventListener("click", onClick); box.addEventListener("keydown", onKey);
    document.addEventListener("visibilitychange", onVis);
    const io = "IntersectionObserver" in window ? new IntersectionObserver(es => { seen = es[es.length - 1].isIntersecting; sync(); }) : null;
    if (io) io.observe(box);
    const mq = () => { stopRotation(); startRotation(); };
    reduceMotion.addEventListener && reduceMotion.addEventListener("change", mq);
    dots.forEach((d, k) => { if (k) d.classList.remove("done"); });
    go(0);
    rotStop = () => {
      clearTimeout(titleTimer);
      if (prog) prog.cancel(); imgAnims.forEach(a => a.cancel());
      box.removeEventListener("mouseenter", onIn); box.removeEventListener("mouseleave", onOut);
      box.removeEventListener("focusin", onFocusIn); box.removeEventListener("focusout", onFocusOut);
      box.removeEventListener("click", onClick); box.removeEventListener("keydown", onKey);
      document.removeEventListener("visibilitychange", onVis);
      reduceMotion.removeEventListener && reduceMotion.removeEventListener("change", mq);
      if (io) io.disconnect();
    };
  };

  /* ---------- animaciones: fondo vivo, texto que se escribe, contadores y barras ----------
     No corren con «reducir movimiento», ni al generar el HTML (prerender), y se pausan fuera de pantalla
     o con la pestaña oculta. En equipos modestos el fondo usa menos puntos y 30 cuadros por segundo. */
  const stackOf = p => (p.stack || "").split(",").map(x => x.trim()).filter(Boolean);
  const countNum = (n, cls) => `<strong class="${cls}" aria-hidden="true" data-count-to="${n}">${n}</strong><span class="visually-hidden">${n}</span>`;
  const projectStats = list => {
    const u = ui(), techs = new Set(list.flatMap(stackOf).map(x => x.toLowerCase()));
    const ready = list.filter(p => safeUrl(p.demo) || dlRepo(p)).length;
    const custom = customStatItems();
    const items = custom.length ? custom : [[list.length, u.statProjects], [ready, u.statReady], [techs.size, u.statTech]].filter(([n]) => n > 0);
    return `<section class="wrap stats">${statsList(items)}</section>`;
  };
  const techBars = list => {
    if (list.length < 2) return "";
    const u = ui(), m = new Map();
    list.forEach(p => new Set(stackOf(p)).forEach(x => { const k = x.toLowerCase(), e = m.get(k) || { n: x, c: 0 }; e.c++; m.set(k, e); }));
    const top = [...m.values()].sort((a, b) => b.c - a.c).slice(0, 6);
    if (!top.length) return "";
    const of = (n => (n === 1 ? u.techOne : u.techOf).replace("{n}", n))(list.length);
    return `<section class="block wrap tech" aria-labelledby="tech-title">
  <h2 id="tech-title" class="block-title">${esc(u.techTitle)}</h2>
  <ul class="tech-bars" data-fx-group>${top.map((x, k) => `<li><span class="tech-name">${esc(x.n)}</span><span class="tech-val">${countNum(x.c, "tech-num")} ${esc(of)}</span><span class="bar" aria-hidden="true"><i style="--p:${(x.c / list.length).toFixed(3)};--d:${k}"></i></span></li>`).join("")}</ul>
</section>`;
  };

  const lowEnd = () => (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 2 || !!(navigator.connection && navigator.connection.saveData);
  const fxOff = () => reduceMotion.matches || navigator.webdriver || !("IntersectionObserver" in window);
  const smallScreen = window.matchMedia("(max-width: 760px)");
  let fxStops = [];
  const stopFx = () => { fxStops.forEach(f => f()); fxStops = []; };

  // Fondo de la portada: puntos que flotan y se unen con líneas finas (colores del tema).
  const particles = cv => {
    const ctx = cv.getContext && cv.getContext("2d"); if (!ctx) return () => {};
    const css = getComputedStyle(document.documentElement), light = document.documentElement.dataset.theme === "light";
    const rgb = v => { const m = /#([\da-f]{6})/i.exec(v || ""), n = m ? parseInt(m[1], 16) : 0x28c8e8; return `${n >> 16},${n >> 8 & 255},${n & 255}`; };
    const c1 = rgb(css.getPropertyValue("--pine")), c2 = rgb(css.getPropertyValue("--violet"));
    const weak = lowEnd(), dpr = Math.min(window.devicePixelRatio || 1, weak ? 1 : 1.5), alpha = light ? .6 : .85, LINK = 140;
    const step = weak ? 1000 / 30 : 1000 / 60;
    let w = 0, h = 0, pts = [], raf = 0, seen = false, last = 0;
    const size = () => {
      const r = cv.getBoundingClientRect(), ow = w || r.width, oh = h || r.height;
      if (!r.width || !r.height) return;
      w = r.width; h = r.height;
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (pts.length) { pts.forEach(p => { p.x *= w / ow; p.y *= h / oh; }); return; }
      const n = Math.round(Math.min(weak ? 28 : 64, Math.max(16, w * h / (weak ? 26000 : 15000))));
      pts = Array.from({ length: n }, (_, i) => ({ x: Math.random() * w, y: Math.random() * h, vx: (Math.random() - .5) * .3, vy: (Math.random() - .5) * .3, r: 1.2 + Math.random() * 1.8, c: i % 3 ? c1 : c2 }));
    };
    const draw = k => {
      ctx.clearRect(0, 0, w, h);
      for (const p of pts) {
        p.x += p.vx * k; p.y += p.vy * k;
        if (p.x < -10) p.x = w + 10; else if (p.x > w + 10) p.x = -10;
        if (p.y < -10) p.y = h + 10; else if (p.y > h + 10) p.y = -10;
      }
      ctx.lineWidth = 1;
      for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
        const a = pts[i], b = pts[j], dx = a.x - b.x, dy = a.y - b.y, d2 = dx * dx + dy * dy;
        if (d2 > LINK * LINK) continue;
        ctx.strokeStyle = `rgba(${a.c},${((1 - Math.sqrt(d2) / LINK) * alpha * .55).toFixed(3)})`;
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      }
      for (const p of pts) { ctx.fillStyle = `rgba(${p.c},${alpha})`; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.2832); ctx.fill(); }
    };
    const loop = now => {
      raf = requestAnimationFrame(loop);
      const dt = now - last; if (dt < step - 2) return;
      last = now; draw(Math.min(dt, 100) / 16.7);
    };
    const run = () => {
      const go = seen && !document.hidden;
      if (go && !raf) { last = performance.now(); raf = requestAnimationFrame(loop); }
      else if (!go && raf) { cancelAnimationFrame(raf); raf = 0; }
    };
    const io = new IntersectionObserver(es => { seen = es[es.length - 1].isIntersecting; run(); });
    const ro = "ResizeObserver" in window ? new ResizeObserver(() => { size(); if (!raf) draw(0); }) : null;
    size(); draw(0);
    io.observe(cv); if (ro) ro.observe(cv);
    document.addEventListener("visibilitychange", run);
    cv.classList.add("on");
    return () => { cancelAnimationFrame(raf); raf = 0; io.disconnect(); if (ro) ro.disconnect(); document.removeEventListener("visibilitychange", run); ctx.clearRect(0, 0, w, h); cv.classList.remove("on"); };
  };

  // «Desarrollo de …»: borra y escribe cada palabra de la lista.
  const typer = el => {
    const words = (ui().rotor || []).filter(Boolean); if (words.length < 2) return () => {};
    const box = el.closest(".hero-kicker");
    let i = 0, txt = words[0], del = true, timer = 0, seen = true;
    const tick = () => {
      timer = 0;
      if (!seen || document.hidden) return;
      let wait;
      if (del) { txt = txt.slice(0, -1); wait = 38; if (!txt) { del = false; i = (i + 1) % words.length; wait = 280; } }
      else { const w = words[i]; txt = w.slice(0, txt.length + 1); wait = 75; if (txt === w) { del = true; wait = 2200; } }
      el.textContent = txt; timer = setTimeout(tick, wait);
    };
    const resume = () => { if (!timer && seen && !document.hidden) timer = setTimeout(tick, 400); };
    const io = new IntersectionObserver(es => { seen = es[es.length - 1].isIntersecting; resume(); });
    io.observe(box); document.addEventListener("visibilitychange", resume);
    box.classList.add("typing"); timer = setTimeout(tick, 2200);
    return () => { clearTimeout(timer); io.disconnect(); document.removeEventListener("visibilitychange", resume); box.classList.remove("typing"); el.textContent = words[0]; };
  };

  // Contadores que suben de 0 y barras que se llenan la primera vez que aparecen en pantalla.
  const reveal = g => {
    const nums = [...g.querySelectorAll("[data-count-to]")];
    let raf = 0;
    const done = () => { cancelAnimationFrame(raf); g.classList.remove("fx-pending"); nums.forEach(n => { n.textContent = n.dataset.countTo; }); };
    g.classList.add("fx-pending"); nums.forEach(n => { n.textContent = "0"; });
    const io = new IntersectionObserver(es => {
      if (!es.some(e => e.isIntersecting)) return;
      io.disconnect(); g.classList.remove("fx-pending");
      const t0 = performance.now(), D = 1100;
      const tick = now => {
        const k = Math.min(1, (now - t0) / D), e = 1 - Math.pow(1 - k, 3);
        nums.forEach(n => { n.textContent = String(Math.round(e * +n.dataset.countTo)); });
        if (k < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    }, { threshold: .3 });
    io.observe(g);
    return () => { io.disconnect(); done(); };
  };

  const startFx = () => {
    stopFx();
    if (fxOff()) return;
    const fx = state.fx || {};
    // Las partículas no se dibujan en el celular: ahorran batería y datos, y compiten con el texto.
    const cv = document.querySelector("[data-fx]"); if (cv && fx.particles !== false && !smallScreen.matches) fxStops.push(particles(cv));
    const ro = document.querySelector("[data-rotor]"); if (ro && fx.typer !== false) fxStops.push(typer(ro));
    document.querySelectorAll("[data-fx-group]").forEach(g => fxStops.push(reveal(g)));
  };
  if (reduceMotion.addEventListener) reduceMotion.addEventListener("change", startFx);
  if (smallScreen.addEventListener) smallScreen.addEventListener("change", startFx);

  /* Servicio con acción: incluye, precio, tiempo y botón de WhatsApp con mensaje prellenado. */
  const SVC_ICONS = {
    web: svg('<circle cx="12" cy="12" r="9"/><path d="M3.6 9h16.8M3.6 15h16.8"/><path d="M11.5 3a17 17 0 0 0 0 18M12.5 3a17 17 0 0 1 0 18"/>'),
    sistema: svg('<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M9 9v11"/>'),
    movil: svg('<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>'),
    tienda: svg('<path d="M5 8h14l-1 12H6L5 8Z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/>'),
    panel: svg('<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'),
    nube: svg('<path d="M7 18a4.5 4.5 0 0 1-.6-8.96A6 6 0 0 1 18 10.5 3.75 3.75 0 0 1 17.5 18H7Z"/>'),
    auto: svg('<path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z"/>'),
    chat: svg('<path d="M4 5h16v11H9l-5 4V5Z"/>')
  };
  /* Ícono y destacado de cada servicio: lo que no esté definido se toma de los valores por defecto (por posición). */
  const svcIcon = (s, i) => { const d = ((BASE.ui[lang] || {}).services || [])[i] || {}; const k = s.icon || d.icon; return SVC_ICONS[k] ? k : "web"; };
  const svcFeatured = (list, s, i) => {
    if (list.some(x => x && x.featured !== undefined)) return s.featured === true;
    const d = ((BASE.ui[lang] || {}).services || [])[i]; return !!(d && d.featured);
  };
  const waNumber = () => (/wa\.me\/(\d+)/.exec(waLink()) || [])[1] || "";
  const serviceItem = (s, i, list) => {
    const u = ui(), inc = (Array.isArray(s.includes) ? s.includes : String(s.includes || "").split("\n")).map(x => String(x).trim()).filter(Boolean).slice(0, 3), feat = svcFeatured(list, s, i);
    const price = String(s.price || "").trim(), time = String(s.time || "").trim(), num = waNumber();
    const msg = String(s.wa || "").trim() || u.waService.replace(/\{servicio\}/g, s.t);
    return `<li class="svc${feat ? " svc-featured" : ""}"><span class="svc-icon">${SVC_ICONS[svcIcon(s, i)]}</span><h3>${esc(s.t)}</h3><p>${esc(s.d)}</p>
      ${inc.length ? `<p class="svc-label">${esc(u.svcIncludes)}</p><ul class="svc-includes">${inc.map(x => `<li>${ICONS.check}<span>${esc(x)}</span></li>`).join("")}</ul>` : ""}
      ${price || time ? `<p class="svc-meta">${price ? `<strong class="svc-price">${esc(price)}</strong>` : ""}${time ? `<span>${esc(u.svcTime)}: ${esc(time)}</span>` : ""}</p>` : ""}
      ${num ? `<a class="btn ${feat ? "btn-cta" : "btn-ghost"} btn-sm svc-btn" href="https://wa.me/${num}?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">${ICONS.whatsapp}<span>${esc(u.svcBtn)}</span></a>` : ""}</li>`;
  };
  /* Cifras propias (state.stats). Si no hay, Proyectos calcula las suyas. */
  const customStatItems = () => (Array.isArray(state.stats) ? state.stats : []).map(x => [String(x.value == null ? "" : x.value).trim(), t(x.label)]).filter(([v, l]) => v && l);
  const statNum = v => /^\d{1,6}$/.test(v) ? countNum(v, "stat-num") : `<strong class="stat-num">${esc(v)}</strong>`;
  const statsList = items => `<ul class="stat-list" data-fx-group>${items.map(([n, l]) => `<li>${statNum(String(n))}<span>${esc(l)}</span></li>`).join("")}</ul>`;
  const customStats = () => { const it = customStatItems(); return it.length ? `<section class="block wrap stats stats-home">${statsList(it)}</section>` : ""; };
  /* Testimonios: solo si la sección está activa y hay al menos uno. */
  const testimonialsBlock = home => {
    const list = (Array.isArray(state.testimonials) ? state.testimonials : []).filter(x => x && t(x.quote));
    if (state.sections.testimonials !== true || !list.length) return "";
    const u = ui();
    return `<section class="block wrap" aria-labelledby="tm-title${home ? "-h" : ""}">
  <h2 id="tm-title${home ? "-h" : ""}" class="block-title">${esc(u.testimonialsTitle)}</h2>
  <ul class="testimonials">${list.map(x => {
      const ph = src(x.photo), proj = state.projects.find(p => x.project && p.title && p.title.es === x.project);
      return `<li><figure><blockquote><p>${esc(t(x.quote))}</p></blockquote>
      <figcaption>${ph ? `<img class="tm-photo" src="${esc(ph)}" alt="" width="48" height="48" loading="lazy" onerror="this.remove()">` : `<span class="tm-photo tm-initials" aria-hidden="true">${esc(initials(x.name))}</span>`}
        <span><strong>${esc(x.name)}</strong>${t(x.role) ? `<small>${esc(t(x.role))}</small>` : ""}${proj && page !== "proyectos" ? `<a href="${PAGES.proyectos}#${slug(proj)}">${esc(u.seeProject)}: ${esc(t(proj.title).split(/\s·\s/)[0])}</a>` : ""}</span></figcaption></figure></li>`;
    }).join("")}</ul>
</section>`;
  };
  /* Formulario corto de cotización: arma el mensaje y abre WhatsApp (sin servidor). */
  const formCfg = () => merge((window.SITE_DEFAULTS || {}).contactForm || {}, (state.contact && state.contact.form) || {});
  const quoteForm = () => {
    const c = formCfg(); if (c.enabled === false) return "";
    if (!waNumber() && !email()) return "";
    const ph = v => t(v) ? ` placeholder="${esc(t(v))}"` : "";
    const f = (id, k, extra) => `<div class="qf-field"><label for="qf-${id}">${esc(t(c[k]))}</label>${extra}</div>`;
    return `<form class="quote-form" data-quote novalidate aria-labelledby="qf-title">
    <h2 id="qf-title">${esc(t(c.title))}</h2>${t(c.intro) ? `<p class="qf-intro">${esc(t(c.intro))}</p>` : ""}
    ${f("business", "business", `<input id="qf-business" name="negocio" type="text" required autocomplete="organization" aria-describedby="qf-err"${ph(c.phBusiness)}>`)}
    ${f("need", "need", `<textarea id="qf-need" name="necesidad" rows="3" required aria-describedby="qf-err"${ph(c.phNeed)}></textarea>`)}
    ${f("name", "name", `<input id="qf-name" name="nombre" type="text" required autocomplete="name" aria-describedby="qf-err"${ph(c.phName)}>`)}
    <p class="qf-err" id="qf-err" role="alert" hidden>${esc(lang === "es" ? "Completa los tres campos para continuar." : "Fill in all three fields to continue.")}</p>
    <button class="btn btn-cta" type="submit">${ICONS.whatsapp}<span>${esc(t(c.button))}</span></button></form>`;
  };
  const quoteMessage = (c, v) => t(c.template).replace(/\{(negocio|necesidad|nombre)\}/g, (_, k) => v[k]);
  const quoteUrl = v => {
    const c = formCfg(), msg = quoteMessage(c, v), num = waNumber();
    if (num) return `https://wa.me/${num}?text=${encodeURIComponent(msg)}`;
    return `mailto:${email()}?subject=${encodeURIComponent(v.negocio)}&body=${encodeURIComponent(msg)}`;
  };

  const views = {
    inicio() {
      const u = ui(), collageHtml = previewHtml(heroShots());
      const words = (u.rotor || []).filter(Boolean);
      const kicker = words.length ? `<p class="hero-kicker"><span aria-hidden="true">${esc(u.rotorPre)} <span class="rotor" data-rotor>${esc(words[0])}</span><span class="caret"></span></span><span class="visually-hidden">${esc(u.rotorPre + " " + words.join(", "))}.</span></p>` : "";
      return `
<div class="hero-stage">
<canvas class="hero-fx" data-fx aria-hidden="true"></canvas>
<section class="hero wrap">
  <div class="hero-copy">
    <p class="hero-who"><span class="avatar">${src(state.photos.profile) ? `<img src="${esc(src(state.photos.profile))}" alt=""${wh(src(state.photos.profile))} onerror="this.remove()">` : ""}</span><span><strong>${esc(state.name)}</strong><span>${esc(t(state.role))}</span></span></p>
    <h1>${esc(u.heroTitle)}</h1>
    ${kicker}
    <p class="lead">${esc(u.heroLead)}</p>
    <div class="hero-actions">${primaryCta()}${on("proyectos") ? `<a class="btn btn-ghost" href="${PAGES.proyectos}">${esc(u.seeWork)}</a>` : ""}</div>
    ${u.heroTrust ? `<p class="hero-trust">${ICONS.check}<span>${esc(u.heroTrust)}</span></p>` : ""}
  </div>
  ${collageHtml}
</section>
</div>
<section class="block wrap" aria-labelledby="svc-title">
  <h2 id="svc-title" class="block-title">${esc(u.servicesTitle)}</h2>
  <ul class="services">${u.services.map((s, i, a) => serviceItem(s, i, a)).join("")}</ul>
</section>${customStats()}
<section class="block wrap" aria-labelledby="proc-title">
  <h2 id="proc-title" class="block-title">${esc(u.processTitle)}</h2>
  <ol class="process">${u.process.map(s => `<li><h3>${esc(s.t)}</h3><p>${esc(s.d)}</p></li>`).join("")}</ol>
</section>${testimonialsBlock(true)}`;
    },

    sobre() {
      const u = ui(), hello = t(state.hello), about = tOnly(state.about), soft = state.skills.soft.items.filter(x => x && x.show !== false);
      const pic = src(state.photos.about) || src(state.photos.profile);
      return `${pageHead(u.aboutTitle)}
<section class="wrap about">
  <div class="about-text">${hello ? paras(hello) : ""}${about ? paras(about) : ""}${!hello && !about ? `<p class="muted">${esc(u.empty)}</p>` : ""}
  </div>
  ${pic ? `<figure class="about-photo"><img src="${esc(pic)}" alt="${esc(state.name)}"${wh(pic)} decoding="async" onerror="this.closest('figure').remove()"></figure>` : ""}
</section>
${soft.length ? `<section class="block wrap" aria-labelledby="traits-title">
  <h2 id="traits-title" class="block-title">${esc(u.traits)}</h2>
  <ul class="traits">${soft.map(s => `<li><span class="trait-ic" aria-hidden="true">${ICONS.check}</span><span><strong>${esc(t(s.n))}</strong>${t(s.note) ? `<small>${esc(t(s.note))}</small>` : ""}</span></li>`).join("")}</ul>
</section>` : ""}`;
    },

    proyectos() {
      const u = ui(), list = state.projects;
      if (!list.length) return `${pageHead(u.projectsTitle, u.projectsLead)}
<section class="wrap cases"><p class="muted">${esc(u.empty)}</p></section>`;
      const cur = Math.min(projIndex, list.length - 1);
      const short = p => t(p.title).split(/\s·\s/)[0];
      const slides = list.map((p, i) => {
        const demo = safeUrl(p.demo), repo = safeUrl(p.repo), cta = safeUrl(p.cta && p.cta.url);
        // `page` (opcional, { url, label }): página propia del proyecto en este mismo sitio.
        const own = p.page && /^\/[\w/-]+$/.test(p.page.url || "") && t(p.page.label) ? `<a class="btn btn-ghost" href="${esc(p.page.url)}"><span>${esc(t(p.page.label))}</span></a>` : "";
        const stack = (p.stack || "").split(",").map(x => x.trim()).filter(Boolean);
        return `<article class="case slide${i % 2 ? " flip" : ""}" id="${slug(p)}" role="group" aria-roledescription="slide" aria-label="${i + 1} ${esc(u.of)} ${list.length}" data-slide="${i}">
    <div class="case-media${gallery(p).length ? " has-thumbs" : ""}">${phones(p).length ? `<div class="duo">${shot(p)}${phones(p).map((u, k) => `<figure class="device phone duo-phone duo-phone-${k + 1}"><div class="phone-screen"><img src="${esc(u)}" alt="${esc(t(k ? p.phone2Alt : p.phoneAlt) || ((lang === "es" ? "Versión móvil de " : "Mobile version of ") + t(p.title) + (phones(p).length > 1 ? " (" + (k + 1) + ")" : "")))}" loading="lazy" decoding="async" onerror="this.closest('figure').remove()"></div></figure>`).join("")}</div>` : shot(p)}${thumbs(p)}</div>
    <div class="case-body">
      ${demo ? `<p class="case-live"><span class="dot" aria-hidden="true"></span><span>${esc(u.live)}</span></p>` : ""}
      ${src(p.icon) ? `<div class="case-head"><img class="case-icon" src="${esc(src(p.icon))}" alt="" width="56" height="56" onerror="this.remove()"><h2>${esc(t(p.title))}</h2></div>` : `<h2>${esc(t(p.title))}</h2>`}
      ${caseMeta(p)}
      ${pkey(p) ? `<div class="mx" data-mx-sum="${esc(pkey(p))}" hidden></div>` : ""}
      ${t(p.summary) ? `<p class="case-desc">${esc(t(p.summary))}</p>${t(p.result) ? `<p class="case-result"><strong>${esc(u.caseResult)}</strong><span>${esc(t(p.result))}</span></p>` : ""}
      ${t(p.desc) || featureList(p) ? `<details class="case-details"><summary>${esc(u.caseDetails)}</summary>${t(p.desc) ? `<p class="case-desc">${esc(t(p.desc))}</p>` : ""}${featureList(p)}</details>` : ""}`
        : `${t(p.desc) ? `<p class="case-desc">${esc(t(p.desc))}</p>` : ""}${featureList(p)}`}
      ${stack.length ? `<h3 class="case-label">${esc(u.built)}</h3><ul class="tags">${stack.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}
      ${demo || repo || cta || own ? `<div class="case-links">${cta ? `<a class="btn btn-cta" href="${esc(cta)}" target="_blank" rel="noopener">${/wa\.me|whatsapp/i.test(cta) ? ICONS.whatsapp : ""}<span>${esc(t(p.cta.label) || u.demo)}</span></a>` : ""}${own}${demo ? `<a class="btn ${cta ? "btn-ghost" : "btn-cta"}" href="${esc(demo)}" target="_blank" rel="noopener">${esc(u.demo)}${ICONS.out}</a>` : ""}${repo ? `<a class="btn btn-ghost" href="${esc(repo)}" target="_blank" rel="noopener">${ICONS.github}${esc(u.repo)}</a>` : ""}</div>` : ""}
      ${downloadBlock(p)}
      ${legalLinks(p)}
      ${pkey(p) ? `<div class="mx-rate" data-mx-rate="${esc(pkey(p))}" hidden></div>` : ""}
    </div>
  </article>`;
      }).join("");
      const tabs = list.map((p, i) => `<li><button type="button" class="car-tab" data-go="${i}"${i === cur ? ' aria-current="true"' : ""}>${src(p.icon) ? `<img src="${esc(src(p.icon))}" alt="" width="22" height="22" onerror="this.remove()">` : ""}<span>${esc(short(p))}</span></button></li>`).join("");
      return `${pageHead(u.projectsTitle, u.projectsLead)}
${projectStats(list)}
<section class="wrap carousel" data-carousel role="region" aria-roledescription="carousel" aria-label="${esc(u.carousel)}">
  <div class="car-bar">
    <button class="icon-btn car-arrow" type="button" data-step="-1" aria-label="${esc(u.prevProject)}">${ICONS.prev}</button>
    <ul class="car-tabs" aria-label="${esc(u.carousel)}">${tabs}</ul>
    <button class="icon-btn car-arrow" type="button" data-step="1" aria-label="${esc(u.nextProject)}">${ICONS.next}</button>
  </div>
  <div class="car-viewport" data-viewport tabindex="0" aria-label="${esc(u.carousel)}">${slides}</div>
  <p class="car-count" data-count role="status" aria-live="polite">${cur + 1} ${esc(u.of)} ${list.length}</p>
</section>
${techBars(list)}${testimonialsBlock(false)}`;
    },

    habilidades() {
      const u = ui(), S = state.skills, levels = S.display === "levels";
      const shown = G => G.items.filter(s => s && s.show !== false && t(s.n));
      const group = k => {
        const G = S[k], items = shown(G); if (!items.length) return "";
        const lead = t(G.lead) || t((((window.SITE_DEFAULTS || {}).skills || {}).lead || {})[k]);
        const head = `<section class="skill-group" aria-labelledby="sg-${k}"><header class="sg-head"><span class="sg-icon" aria-hidden="true">${ICONS[k === "tech" ? "code" : "wrench"]}</span><div><h2 id="sg-${k}" class="sg-title">${esc(t(G.title))}</h2>${lead ? `<p class="sg-lead">${esc(lead)}</p>` : ""}</div><span class="sg-count" aria-hidden="true">${items.length}</span></header>`;
        if (!levels) return `${head}<ul class="tags tags-lg skill-tags">${items.map(s => `<li>${esc(t(s.n))}</li>`).join("")}</ul></section>`;
        return `${head}
          <ul class="skill-list">${items.map(s => {
          const lvl = Math.max(1, Math.min(4, Number(s.lvl) || 1)), y = Number(s.years), lv = u.levels[lvl - 1] || "";
          const meta = `<span>${esc(lv)}</span>${y ? `<span>${y} ${y === 1 ? u.yearOne : u.yearMany}</span>` : ""}`;
          return `<li class="skill"><div class="skill-top"><strong>${esc(t(s.n))}</strong><span class="skill-meta">${meta}</span></div>
            <div class="meter" role="meter" aria-valuenow="${lvl}" aria-valuemin="1" aria-valuemax="4" aria-label="${esc(t(s.n))}: ${esc(lv)}">${[1, 2, 3, 4].map(n => `<i${n <= lvl ? ' class="on"' : ""}></i>`).join("")}</div>
            ${t(s.note) ? `<p class="skill-note">${esc(t(s.note))}</p>` : ""}</li>`;
        }).join("")}</ul></section>`;
      };
      return `${pageHead(u.skillsTitle, u.skillsLead)}
<div class="wrap skills${levels ? "" : " skills-tags"}">${group("tech")}${group("tools")}</div>
`;
    },

    experiencia() {
      const u = ui(), items = state.experience.filter(e => t(e.role) || t(e.desc));
      /* hito actual: sin fecha de fin o con «a la actualidad / present» en cualquiera de los dos idiomas */
      const isNow = e => { const p = [e.period && e.period.es, e.period && e.period.en].filter(Boolean).join(" "); return /actualidad|presente|\bpresent\b|\bcurrent(ly)?\b|\bnow\b|\bahora\b|\bhoy\b|[–—-]\s*$/i.test(p); };
      return `${pageHead(u.expTitle, u.expLead)}
<section class="wrap">${items.length ? `<ol class="timeline">${items.map(e => `<li${isNow(e) ? ' class="is-now"' : ""}>
  <p class="tl-period">${esc(t(e.period))}</p>
  <div class="tl-body"><h2>${esc(t(e.role))}</h2>${t(e.place) ? `<p class="tl-place">${esc(t(e.place))}</p>` : ""}${t(e.desc) ? `<p>${esc(t(e.desc))}</p>` : ""}</div>
</li>`).join("")}</ol>` : `<p class="muted">${esc(u.empty)}</p>`}</section>`;
    },

    contacto() {
      const u = ui(), em = email(), cv = src(state.contact.cv), wa = waLink(), txt = t(state.contact.text), form = quoteForm();
      return `<section class="wrap contact">
  <div class="contact-main">
    <h1>${esc(u.contactTitle)}</h1>
    ${txt ? `<p class="lead">${esc(txt)}</p>` : ""}
    <div class="contact-actions">${primaryCta(null, "btn-lg")}</div>
    ${em ? `<div class="email-row">${wa ? `<p class="contact-alt">${esc(u.contactAlt)}</p>` : ""}
      <a class="email-link" href="mailto:${esc(em)}">${ICONS.email}<span>${esc(em)}</span></a>
      <button class="btn btn-ghost btn-sm" type="button" data-copy>${ICONS.copy}<span>${esc(u.copy)}</span></button>
      <span class="visually-hidden" role="status" aria-live="polite" data-copy-status></span>
    </div>` : ""}
    ${cv ? `<ul class="contact-more"><li><a href="${esc(cv)}" download="${esc(state.contact.cvName || "CV.pdf")}">${ICONS.down}<span>${esc(u.cv)}</span></a></li></ul>` : ""}
  </div>
  <div class="contact-grid${form ? "" : " solo"}">
    ${form}
    <aside class="brief" aria-labelledby="brief-title">
      <h2 id="brief-title">${esc(u.brief)}</h2>
      <ol>${u.briefItems.map(x => `<li>${esc(x)}</li>`).join("")}</ol>
    </aside>
  </div>
</section>`;
    }
  };
  // Datos del caso (opcionales): cliente, rubro y año.
  const caseMeta = p => {
    const u = ui(), bits = [[u.caseClient, p.client && String(p.client).trim()], ["", t(p.industry)], [u.caseYear, p.year && String(p.year).trim()]].filter(b => b[1]);
    return bits.length ? `<ul class="case-meta">${bits.map(([k, v]) => `<li>${k ? `<span>${esc(k)}</span> ` : ""}<strong>${esc(v)}</strong></li>`).join("")}</ul>` : "";
  };
  // Lista de características del proyecto (campo opcional `features`: [{es, en}]).
  const featureList = p => {
    const fs = (Array.isArray(p.features) ? p.features : []).map(f => t(f)).filter(Boolean);
    return fs.length ? `<h3 class="case-label">${esc(ui().dl.features)}</h3><ul class="case-features">${fs.map(f => `<li>${ICONS.check}<span>${esc(f)}</span></li>`).join("")}</ul>` : "";
  };
  const slugOf = s => "p-" + s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const slug = p => slugOf(t(p.title) || "proyecto");
  // `oldTitles` (opcional): nombres anteriores del proyecto, para que los enlaces #p-… ya compartidos sigan abriendo su ficha.
  const oldSlugs = p => (Array.isArray(p.oldTitles) ? p.oldTitles : []).map(slugOf);


  /* Carrusel de la página de proyectos: desliza (móvil), flechas o teclado (PC); la ficha cambia con cada proyecto. */
  let carStop = null;
  const stopCarousel = () => { if (carStop) carStop(); carStop = null; };
  const startCarousel = () => {
    stopCarousel();
    const root = document.querySelector("[data-carousel]"); if (!root) return;
    const vp = root.querySelector("[data-viewport]"), slides = [...vp.querySelectorAll(".slide")];
    const tabs = [...root.querySelectorAll(".car-tab")], count = root.querySelector("[data-count]"), tabBar = root.querySelector(".car-tabs");
    const fade = () => { const m = tabBar.scrollWidth - tabBar.clientWidth; tabBar.classList.toggle("fade-l", tabBar.scrollLeft > 4); tabBar.classList.toggle("fade-r", m > 4 && tabBar.scrollLeft < m - 4); };
    const n = slides.length, behavior = () => reduceMotion.matches ? "auto" : "smooth";
    let idx = Math.min(projIndex, n - 1), userMoved = false, raf = 0;
    const left = i => slides[i].offsetLeft - slides[0].offsetLeft;
    const fit = () => { vp.style.height = ""; const cs = getComputedStyle(vp); vp.style.height = (slides[idx].offsetHeight + parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom)) + "px"; };
    const mark = () => {
      projIndex = idx;
      slides.forEach((sl, i) => sl.classList.toggle("is-active", i === idx));
      tabs.forEach((b, i) => { if (i === idx) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current"); });
      count.textContent = `${idx + 1} ${ui().of} ${n}`;
      const b = tabs[idx];
      if (b && tabBar.scrollWidth > tabBar.clientWidth) tabBar.scrollTo({ left: b.offsetLeft - (tabBar.clientWidth - b.offsetWidth) / 2, behavior: behavior() });
      fit();
      if (userMoved) { try { history.replaceState(null, "", "#" + slides[idx].id); } catch (e) {} }
    };
    const go = (i, instant) => {
      idx = Math.max(0, Math.min(n - 1, i)); userMoved = !instant;
      vp.scrollTo({ left: left(idx), behavior: instant ? "auto" : behavior() });
      mark();
    };
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const x = vp.scrollLeft; let best = 0, d = Infinity;
        slides.forEach((_, i) => { const dd = Math.abs(left(i) - x); if (dd < d) { d = dd; best = i; } });
        if (best !== idx) { idx = best; userMoved = true; mark(); }
      });
    };
    const onClick = e => {
      const g = e.target.closest("[data-go]"), st = e.target.closest("[data-step]");
      if (g && root.contains(g)) go(Number(g.dataset.go));
      else if (st && root.contains(st)) go(idx + Number(st.dataset.step));
    };
    const onKey = e => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      const tg = e.target; if (tg && (tg.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(tg.tagName))) return;
      const k = e.key;
      if (k === "ArrowRight") go(idx + 1); else if (k === "ArrowLeft") go(idx - 1);
      else if (k === "Home" && tg === vp) go(0); else if (k === "End" && tg === vp) go(n - 1);
      else return;
      e.preventDefault();
    };
    // Si se enfoca un enlace de otra ficha con Tab, el carrusel la muestra.
    const onFocus = e => { const sl = e.target.closest && e.target.closest(".slide"); const i = sl ? slides.indexOf(sl) : -1; if (i >= 0 && i !== idx) { idx = i; userMoved = true; mark(); } };
    const onResize = () => { vp.scrollTo({ left: left(idx), behavior: "auto" }); fit(); fade(); };
    const ro = "ResizeObserver" in window ? new ResizeObserver(() => fit()) : null;
    if (ro) slides.forEach(sl => ro.observe(sl));
    vp.addEventListener("scroll", onScroll, { passive: true });
    tabBar.addEventListener("scroll", fade, { passive: true });
    vp.addEventListener("focusin", onFocus);
    root.addEventListener("click", onClick);
    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    // Abre el proyecto indicado en la URL (#p-...), si existe.
    const hashId = location.hash && decodeURIComponent(location.hash.slice(1)), hi = slides.findIndex((sl, i) => sl.id === hashId || (state.projects[i] && oldSlugs(state.projects[i]).includes(hashId)));
    if (hi >= 0) idx = hi;
    vp.scrollTo({ left: left(idx), behavior: "auto" }); mark(); fade();
    carStop = () => { tabBar.removeEventListener("scroll", fade); cancelAnimationFrame(raf); if (ro) ro.disconnect(); vp.removeEventListener("scroll", onScroll); vp.removeEventListener("focusin", onFocus); root.removeEventListener("click", onClick); document.removeEventListener("keydown", onKey); window.removeEventListener("resize", onResize); };
  };

  /* ---------- render ---------- */
  function render() {
    const u = ui();
    document.documentElement.lang = lang;
    const navName = page === "inicio" ? "" : u.nav[page];
    // Título y descripción de cada página: vienen de la pestaña Buscadores del admin (o de los valores por defecto).
    const sp = (state.seo || {})[page] || {}, sTitle = t(sp.title), sDesc = t(sp.desc);
    if (lang === "en" || sTitle) {
      document.title = sTitle || [navName, state.name].filter(Boolean).join(" · ") || document.title;
      const md = document.querySelector('meta[name="description"]');
      const d = sDesc || (lang === "en" ? t(state.share) : "");
      if (md && d) md.setAttribute("content", d);
    }
    const skip = document.querySelector(".skip");
    if (skip) skip.textContent = lang === "es" ? "Saltar al contenido" : "Skip to content";
    applyTheme();
    stopRotation(); stopCarousel(); stopFx();
    document.getElementById("root").innerHTML = `${header()}<main id="main" class="page page-${page}">${views[page]()}</main>${ctaBand()}${footer()}${stickyBar()}`;
    document.body.classList.toggle("has-sticky", !!document.querySelector("[data-sticky]"));
    wire(); startRotation(); startCarousel(); startFx();
    loadReleases(); refreshDownloads(); loadMetrics();
  }

  /* ---------- comportamiento ---------- */
  function wire() {
    const head = document.getElementById("header");
    head.querySelectorAll("[data-lang]").forEach(b => b.addEventListener("click", () => {
      lang = lang === "es" ? "en" : "es";
      try { localStorage.setItem("lang", lang); } catch (e) {}
      render();
    }));
    head.querySelectorAll("[data-theme-toggle]").forEach(b => b.addEventListener("click", () => {
      const root = document.documentElement;
      const isDark = root.dataset.theme !== "light";
      root.dataset.theme = isDark ? "light" : "dark";
      try { localStorage.setItem("theme", root.dataset.theme); } catch (e) {}
      render();
      const again = [...document.querySelectorAll("[data-theme-toggle]")].find(x => x.offsetParent);
      if (again) again.focus();
    }));
    const menuBtn = head.querySelector("[data-menu]"), nav = document.getElementById("nav");
    const setMenu = open => {
      head.classList.toggle("menu-open", open);
      menuBtn.setAttribute("aria-expanded", String(open));
      menuBtn.setAttribute("aria-label", open ? ui().close : ui().menu);
      menuBtn.innerHTML = open ? ICONS.x2 : ICONS.menu;
    };
    menuBtn.addEventListener("click", () => setMenu(!head.classList.contains("menu-open")));
    document.addEventListener("keydown", e => { if (e.key === "Escape" && head.classList.contains("menu-open")) { setMenu(false); menuBtn.focus(); } });
    nav.addEventListener("click", e => { if (e.target.closest("a")) setMenu(false); });

    const qf = document.querySelector("[data-quote]");
    if (qf) qf.addEventListener("submit", e => {
      e.preventDefault();
      const v = {}; let bad = null;
      ["negocio", "necesidad", "nombre"].forEach(k => { const el = qf.elements[k]; v[k] = el.value.trim(); const miss = !v[k]; el.setAttribute("aria-invalid", miss ? "true" : "false"); if (miss && !bad) bad = el; });
      const err = qf.querySelector(".qf-err"); err.hidden = !bad;
      if (bad) { bad.focus(); return; }
      const a = document.createElement("a"); a.href = quoteUrl(v); a.target = "_blank"; a.rel = "noopener"; a.hidden = true;
      document.body.appendChild(a); a.click(); a.remove();
    });
    const copyBtn = document.querySelector("[data-copy]");
    if (copyBtn) copyBtn.addEventListener("click", async () => {
      const label = copyBtn.querySelector("span"), status = document.querySelector("[data-copy-status]");
      try { await navigator.clipboard.writeText(email()); label.textContent = ui().copied; if (status) status.textContent = ui().copied; }
      catch (e) { const r = document.createRange(); r.selectNodeContents(document.querySelector(".email-link span")); const s = getSelection(); s.removeAllRanges(); s.addRange(r); }
      setTimeout(() => { label.textContent = ui().copy; if (status) status.textContent = ""; }, 2000);
    });
    onScroll();
  }
  const onScroll = () => { const h = document.getElementById("header"); if (h) h.classList.toggle("scrolled", window.scrollY > 8); };
  window.addEventListener("scroll", onScroll, { passive: true });

  /* Mide la proporción de las capturas para elegir marco de teléfono o de navegador. */
  const measure = () => Promise.all([...state.projects.map(p => src(p.image)), src(state.photos.profile), src(state.photos.about)].filter(Boolean).map(url => new Promise(res => {
    if (ratios[url]) return res();
    const im = new Image();
    const done = () => { if (im.naturalWidth) { ratios[url] = im.naturalHeight / im.naturalWidth; dims[url] = [im.naturalWidth, im.naturalHeight]; } res(); };
    im.onload = done; im.onerror = () => res(); im.src = url;
    setTimeout(res, 2500);
  })));

  /* ---------- arranque ---------- */
  // Ícono de la pestaña: si hay una foto subida, reemplaza el ícono por defecto.
  const applyIcon = () => {
    const u = src(state.photos && state.photos.favicon); if (!u) return;
    document.querySelectorAll('link[rel="icon"], link[rel="apple-touch-icon"]').forEach(l => l.remove());
    ["icon", "apple-touch-icon"].forEach(rel => { const l = document.createElement("link"); l.rel = rel; l.href = u; document.head.appendChild(l); });
  };
  // Miniaturas de un proyecto: muestran esa pantalla en la captura principal.
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-shot]"), box = b && b.closest(".case-media"), img = box && box.querySelector(".browser-screen img");
    if (!img) return;
    img.src = b.dataset.shot;
    img.alt = b.dataset.alt || ((lang === "es" ? "Captura de " : "Screenshot of ") + (box.closest(".case").querySelector("h2").textContent) + (b.dataset.cap ? ": " + b.dataset.cap : ""));
    box.querySelectorAll("[data-shot]").forEach(x => x.setAttribute("aria-pressed", x === b ? "true" : "false"));
  });
  const preview = /[?&]preview=1/.test(location.search) && window.parent !== window;
  const boot = data => {
    state = normalize(data);
    measure().then(() => {
      render(); applyIcon();
      const h = page !== "proyectos" && location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1)));
      if (h) h.scrollIntoView();
      document.documentElement.classList.add("ready");
    });
  };
  if (preview) {
    window.addEventListener("message", e => {
      // Solo se acepta el mensaje si viene del mismo sitio (el panel admin en
      // una pestaña que contiene esta página). Así, si otra web la mete en un
      // marco, no puede inyectar contenido ni ejecutar código aquí.
      if (e.origin !== location.origin || e.source !== window.parent || !e.data || e.data.type !== "portfolio-state") return;
      assetMap = e.data.assets || {};
      if (e.data.lang && e.data.lang !== lang) lang = e.data.lang;
      const y = window.scrollY;
      state = normalize(e.data.state);
      measure().then(() => { render(); applyIcon(); window.scrollTo(0, y); document.documentElement.classList.add("ready"); });
    });
    window.parent.postMessage({ type: "portfolio-ready" }, "*");
  } else {
    // contenido.js se pide con una versión estable (la publica el admin y la copia el prerender en el HTML):
    // la URL solo cambia cuando hay contenido nuevo, y no-cache pregunta al servidor si cambió (304 si no).
    const vm = document.querySelector('meta[name="content-v"]'), ver = vm ? vm.content : "";
    const url = "contenido.js" + (ver ? "?v=" + encodeURIComponent(ver) : "");
    const inject = () => { const sc = document.createElement("script"); sc.src = url; sc.onload = () => boot(window.SITE); sc.onerror = () => boot({}); document.head.appendChild(sc); };
    if ("fetch" in window) fetch(url, { cache: "no-cache" }).then(r => r.ok ? r.text() : Promise.reject()).then(txt => {
      const sc = document.createElement("script"); sc.text = txt; document.head.appendChild(sc); sc.remove();
      if (window.SITE) boot(window.SITE); else inject();
    }).catch(inject);
    else inject();
  }
})();
