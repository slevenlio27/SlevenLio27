/* Panel de administración del portafolio.
   Guarda los cambios en tu repositorio de GitHub mediante la API de GitHub.
   Acceso: un token personal de GitHub con permiso de escritura SOLO sobre este repositorio. */
(() => {
  "use strict";
  const API = "https://api.github.com";
  const CONTENT_PATH = "contenido.js";
  const app = document.getElementById("app");
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const clone = o => JSON.parse(JSON.stringify(o));
  const L = (es, en) => ({ es: es || "", en: en || "" });

  /* ---------- sesión ---------- */
  const store = {
    get(k) { try { return sessionStorage.getItem(k) || localStorage.getItem(k) || ""; } catch (e) { return ""; } },
    set(k, v, remember) { try { (remember ? localStorage : sessionStorage).setItem(k, v); } catch (e) {} },
    clear(k) { try { sessionStorage.removeItem(k); localStorage.removeItem(k); } catch (e) {} }
  };
  const guessRepo = () => {
    const h = location.hostname, m = /^([^.]+)\.github\.io$/i.exec(h);
    if (!m) return { owner: "", repo: "" };
    const seg = location.pathname.split("/").filter(Boolean)[0];
    return { owner: m[1], repo: seg && !/\.html$/i.test(seg) ? seg : `${m[1]}.github.io` };
  };
  let session = null; // {owner, repo, token, branch}

  async function gh(path, opts = {}) {
    const res = await fetch(API + path, {
      ...opts,
      headers: { "Accept": "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28", "Authorization": `Bearer ${session.token}`, ...(opts.body ? { "Content-Type": "application/json" } : {}) },
      cache: "no-store"
    });
    if (!res.ok) { const err = new Error("HTTP " + res.status); err.status = res.status; try { err.body = await res.json(); } catch (e) {} throw err; }
    return res.status === 204 ? null : res.json();
  }
  const enc = str => { const bytes = new TextEncoder().encode(str); let bin = ""; for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(bin); };
  const dec = b64 => new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/\s/g, "")), c => c.charCodeAt(0)));
  const blobToB64 = blob => new Promise((r, j) => { const fr = new FileReader(); fr.onload = () => r(String(fr.result).split(",")[1]); fr.onerror = j; fr.readAsDataURL(blob); });
  const blobToDataUrl = blob => new Promise((r, j) => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.onerror = j; fr.readAsDataURL(blob); });

  /* ---------- login ---------- */
  function showLogin(msg) {
    const g = guessRepo();
    const owner = store.get("gh-owner") || g.owner, repo = store.get("gh-repo") || g.repo;
    app.innerHTML = `<div class="login"><form class="login-card" autocomplete="off">
      <h1>Administrar portafolio</h1>
      <p class="sub">Entra con tu token de GitHub para editar y publicar.</p>
      ${msg ? `<p class="err" role="alert">${esc(msg)}</p>` : ""}
      <div class="field"><label for="o">Usuario de GitHub</label><input id="o" type="text" value="${esc(owner)}" required autocapitalize="off" spellcheck="false"></div>
      <div class="field"><label for="r">Repositorio</label><input id="r" type="text" value="${esc(repo)}" required autocapitalize="off" spellcheck="false" placeholder="usuario.github.io"></div>
      <div class="field"><label for="tk">Token de acceso</label><input id="tk" type="password" required autocapitalize="off" spellcheck="false" placeholder="github_pat_…"></div>
      <p class="sub" style="margin:0">Por seguridad, el token no se guarda en este equipo: se te pedirá otra vez cuando cierres y vuelvas a abrir el navegador.</p>
      <button class="btn primary" type="submit" style="width:100%">Entrar</button>
      <details class="help"><summary>¿Cómo creo el token?</summary><ol>
        <li>En GitHub abre Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token.</li>
        <li>En <em>Repository access</em> elige <em>Only select repositories</em> y marca solo el repositorio del portafolio.</li>
        <li>En <em>Permissions → Repository permissions</em> pon <em>Contents</em> en <em>Read and write</em>.</li>
        <li>Genera el token, cópialo y pégalo aquí. Guárdalo en un lugar seguro: GitHub no lo vuelve a mostrar.</li>
      </ol></details>
    </form></div>`;
    const f = app.querySelector("form");
    f.addEventListener("submit", async e => {
      e.preventDefault();
      const btn = f.querySelector("button[type=submit]");
      btn.disabled = true; btn.textContent = "Verificando…";
      const o = f.querySelector("#o").value.trim(), r = f.querySelector("#r").value.trim(), tk = f.querySelector("#tk").value.trim();
      // El token nunca va a localStorage: solo a sessionStorage (se borra al
      // cerrar el navegador), para acotar el daño si se colara un XSS (F13).
      try { await login(o, r, tk); store.set("gh-owner", o, true); store.set("gh-repo", r, true); store.set("gh-token", tk, false); }
      catch (err) { showLogin(err.message); }
    });
  }
  async function login(owner, repo, token) {
    session = { owner, repo, token, branch: "main" };
    let info;
    try { info = await gh(`/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`); }
    catch (err) {
      session = null;
      if (err.status === 401) throw new Error("El token no es válido o ya venció.");
      if (err.status === 404) throw new Error("No se encontró el repositorio, o el token no tiene acceso a él.");
      throw new Error("No se pudo conectar con GitHub. Revisa tu conexión.");
    }
    if (!info.permissions || !info.permissions.push) { session = null; throw new Error("El token no tiene permiso de escritura (Contents: Read and write)."); }
    session.branch = info.default_branch || "main";
    session.siteUrl = info.homepage || (repo.toLowerCase() === `${owner.toLowerCase()}.github.io` ? `https://${owner}.github.io/` : `https://${owner}.github.io/${repo}/`);
    await loadContent();
    showEditor();
  }

  /* ---------- contenido ---------- */
  let saved = null, state = null, contentSha = null;
  const pending = {}; // ruta → {blob, dataUrl}
  const recent = {};  // archivos recién publicados: vista previa mientras GitHub Pages se actualiza
  async function loadContent() {
    const f = await gh(`/repos/${session.owner}/${session.repo}/contents/${CONTENT_PATH}?ref=${encodeURIComponent(session.branch)}`);
    contentSha = f.sha;
    const text = dec(f.content || "");
    const a = text.indexOf("{"), b = text.lastIndexOf("}");
    const data = JSON.parse(text.slice(a, b + 1));
    if (data.links && !data.socials) { data.socials = Object.keys(data.links).map(type => ({ type, url: data.links[type] || "" })); delete data.links; }
    saved = clone(data); state = clone(data);
  }
  const serialize = s => "// Contenido del portafolio. Lo genera admin.html al publicar; no hace falta editarlo a mano.\nwindow.SITE = " + JSON.stringify(s, null, 2) + ";\n";

  /* ---------- editor ---------- */
  const SECTIONS = { inicio: "Inicio", sobre: "Sobre mí", proyectos: "Proyectos", habilidades: "Habilidades", experiencia: "Experiencia", contacto: "Contacto" };
  const SOCIAL_TYPES = { whatsapp: "WhatsApp", github: "GitHub", instagram: "Instagram", linkedin: "LinkedIn", facebook: "Facebook", x: "X", youtube: "YouTube", tiktok: "TikTok", web: "Sitio web", email: "Correo" };
  const TABS = [["general", "General"], ["secciones", "Secciones"], ["inicio", "Inicio"], ["proyectos", "Proyectos"], ["valoraciones", "Valoraciones"], ["testimonios", "Testimonios"], ["habilidades", "Habilidades"], ["experiencia", "Experiencia"], ["contacto", "Contacto"], ["fotos", "Fotos"], ["buscadores", "Buscadores"], ["colores", "Colores"], ["botones", "Textos de interfaz"], ["surtinica", "SurtiNica"]];
  let tab = "general", lang = "es", frame = null, frameReady = false, device = "desktop";
  const dirty = () => JSON.stringify(state) !== JSON.stringify(saved);

  const previewUrl = () => (tab === "surtinica" ? "surtinica.html" : "index.html") + "?preview=1";
  // La pestaña SurtiNica muestra su propia página; las demás, el portafolio. replace() no llena el historial.
  let framePage = "";
  function swapPreview() {
    if (framePage === previewUrl()) return;
    framePage = previewUrl(); frameReady = false;
    frame.contentWindow.location.replace(new URL(framePage, location.href).href);
  }
  function showEditor() {
    app.innerHTML = `<div class="shell">
      <header class="topbar">
        <span class="title">Portafolio</span><span class="repo">${esc(session.owner)}/${esc(session.repo)}</span>
        <span class="spacer"></span>
        <span class="status" aria-live="polite"></span>
        <button class="btn only-mobile" type="button" data-toggle-preview>Vista previa</button>
        <a class="btn" href="${esc(session.siteUrl)}" target="_blank" rel="noopener">Ver sitio</a>
        <button class="btn" type="button" data-discard>Descartar</button>
        <button class="btn primary" type="button" data-publish>Publicar</button>
        <button class="btn" type="button" data-logout>Salir</button>
      </header>
      <div class="work">
        <section class="editor" aria-label="Editor">
          <div class="editor-head"><span class="lbl">Idioma que editas</span><div class="seg" role="group" aria-label="Idioma"><button type="button" data-lang="es">Español</button><button type="button" data-lang="en">English</button></div></div>
          <div class="tabs" role="tablist">${TABS.map(([k, l]) => `<button type="button" role="tab" data-tab="${k}" aria-selected="${k === tab}">${l}</button>`).join("")}</div>
          <div class="panel"></div>
        </section>
        <section class="preview" aria-label="Vista previa">
          <div class="preview-bar"><div class="seg dev" role="group" aria-label="Dispositivo"><button type="button" data-device="desktop" aria-pressed="true">Escritorio</button><button type="button" data-device="mobile" aria-pressed="false">Móvil</button></div></div>
          <div class="frame-wrap"><iframe title="Vista previa del portafolio" src="${previewUrl()}"></iframe></div>
        </section>
      </div>
    </div>`;
    frame = app.querySelector("iframe"); framePage = previewUrl(); frameReady = false;
    const shell = app.querySelector(".shell"), panel = app.querySelector(".panel");
    app.querySelector("[data-toggle-preview]").addEventListener("click", e => {
      const onP = shell.classList.toggle("show-preview");
      e.currentTarget.textContent = onP ? "Editar" : "Vista previa";
      if (onP) sendPreview();
    });
    app.querySelector("[data-logout]").addEventListener("click", () => {
      if (dirty() && !confirm("Tienes cambios sin publicar. ¿Salir de todos modos?")) return;
      store.clear("gh-token"); session = null; showLogin();
    });
    app.querySelector("[data-discard]").addEventListener("click", () => {
      if (!confirm("¿Descartar todos los cambios sin publicar?")) return;
      state = clone(saved); for (const k in pending) delete pending[k]; changed(); paint();
    });
    app.querySelector("[data-publish]").addEventListener("click", publish);
    app.querySelectorAll("[data-device]").forEach(b => b.addEventListener("click", () => {
      device = b.dataset.device;
      app.querySelectorAll("[data-device]").forEach(x => x.setAttribute("aria-pressed", x === b ? "true" : "false"));
      app.querySelector(".frame-wrap").classList.toggle("mobile", device === "mobile");
    }));
    app.querySelector(".editor-head .seg").addEventListener("click", e => {
      const b = e.target.closest("[data-lang]"); if (!b) return; lang = b.dataset.lang; paint(); sendPreview();
    });
    app.querySelector(".tabs").addEventListener("click", e => {
      const b = e.target.closest("[data-tab]"); if (!b) return; tab = b.dataset.tab;
      app.querySelectorAll(".tabs button").forEach(x => x.setAttribute("aria-selected", x === b ? "true" : "false"));
      paint(); panel.scrollTop = 0; swapPreview();
    });
    panel.addEventListener("input", onInput);
    panel.addEventListener("change", onChange);
    panel.addEventListener("click", onClick);
    paint(); refresh();
  }

  window.addEventListener("message", e => {
    if (!frame || e.source !== frame.contentWindow || !e.data || e.data.type !== "portfolio-ready") return;
    frameReady = true; sendPreview();
  });
  let sendTimer = null, animar = false;
  function sendPreview() {
    clearTimeout(sendTimer);
    sendTimer = setTimeout(() => {
      if (!frame || !frameReady) return;
      const assets = { ...recent }; for (const k in pending) assets[k] = pending[k].dataUrl;
      frame.contentWindow.postMessage({ type: "portfolio-state", state, assets, lang, animar }, "*");
      animar = false;
    }, 120);
  }
  function setStatus(msg, kind) { const s = app.querySelector(".topbar .status"); if (s) { s.textContent = msg; s.className = "status" + (kind ? " " + kind : ""); } }
  function refresh(msg, kind) {
    const d = dirty();
    const pub = app.querySelector("[data-publish]"), dis = app.querySelector("[data-discard]");
    if (pub) pub.disabled = !d; if (dis) dis.disabled = !d;
    setStatus(msg || (d ? "Cambios sin publicar" : "Todo publicado"), kind);
  }
  function changed() { refresh(); sendPreview(); }
  window.addEventListener("beforeunload", e => { if (state && dirty()) { e.preventDefault(); e.returnValue = ""; } });

  /* ---------- campos ---------- */
  const get = path => path.split(".").reduce((o, k) => o == null ? o : o[k], state);
  const set = (path, val) => {
    const ks = path.split("."); const last = ks.pop();
    let o = state; for (const k of ks) { if (o[k] == null) o[k] = {}; o = o[k]; }
    o[last] = val;
  };
  const ensure = path => { let v = get(path); if (!v || typeof v !== "object") { v = L(typeof v === "string" ? v : ""); set(path, v); } return v; };
  const tag = () => `<span class="lang-tag">${lang.toUpperCase()}</span>`;
  const phFor = (path, fallback) => { const v = get(path); return lang === "en" && v && v.es && !v.en ? v.es : (fallback || ""); };
  const tf = (label, path, multi, ph) => {
    const v = (get(path) || {})[lang] || "", p = esc(phFor(path, ph));
    return `<div class="field"><label>${label}${tag()}</label>${multi ? `<textarea data-i18n="${path}" placeholder="${p}">${esc(v)}</textarea>` : `<input type="text" data-i18n="${path}" value="${esc(v)}" placeholder="${p}">`}</div>`;
  };
  const pf = (label, path, type, ph) => `<div class="field"><label>${label}</label><input type="${type || "text"}" data-path="${path}" value="${esc(get(path) == null ? "" : get(path))}"${ph ? ` placeholder="${esc(ph)}"` : ""}></div>`;
  const uiPath = k => `ui.${lang}.${k}`;
  const DEF = window.SITE_DEFAULTS || { ui: { es: {}, en: {} }, theme: { dark: {}, light: {} } };
  const defOf = (l, k) => k.split(".").reduce((o, x) => o == null ? o : o[x], DEF.ui[l]);
  // Campo de texto de la interfaz: si está vacío muestra el texto por defecto como sugerencia.
  const uf = (label, k, multi) => {
    const v = esc(get(uiPath(k)) || ""), ph = esc(defOf(lang, k) || "");
    return `<div class="field"><label>${label}${tag()}</label>${multi ? `<textarea data-path="${uiPath(k)}" placeholder="${ph}">${v}</textarea>` : `<input type="text" data-path="${uiPath(k)}" value="${v}" placeholder="${ph}">`}</div>`;
  };
  // Las listas (servicios, pasos, palabras animadas) se copian del texto por defecto la primera vez que se editan.
  const seedLists = () => {
    for (const root of [state, saved]) for (const l of ["es", "en"]) {
      root.ui = root.ui || {}; root.ui[l] = root.ui[l] || {};
      for (const k of ["services", "process", "rotor"]) if (!Array.isArray(root.ui[l][k]) || !root.ui[l][k].length) root.ui[l][k] = clone(DEF.ui[l][k] || []);
      // Ícono y destacado explícitos: así reordenar servicios no los cambia de tarjeta.
      const sv = root.ui[l].services, ds = (DEF.ui[l] || {}).services || [], anyFeat = sv.some(x => x && x.featured !== undefined);
      sv.forEach((x, i) => { if (!x.icon) x.icon = (ds[i] || {}).icon || "web"; if (!anyFeat) x.featured = !!(ds[i] || {}).featured; });
    }
  };
  // Ícono y «Destacado» de un servicio: iguales en español e inglés. Lo que no se ha tocado se muestra con el valor por defecto.
  const svcList = l => (get(`ui.${l}.services`) || []);
  const svcFeat = (i, list) => list.some(x => x && x.featured !== undefined) ? (list[i] || {}).featured === true : !!((((DEF.ui[lang] || {}).services || [])[i] || {}).featured);
  const svcExtras = (key, it, i, list) => {
    if (key !== "services") return "";
    const icons = DEF.serviceIcons || [], dflt = (((DEF.ui[lang] || {}).services || [])[i] || {}).icon, cur = it.icon || dflt || "web";
    return `<div class="grid2"><div class="field"><label>Ícono</label><select data-svc="icon" data-i="${i}">${icons.map(o => `<option value="${o.id}"${o.id === cur ? " selected" : ""}>${esc(o.label)}</option>`).join("")}</select></div>`
      + `<div class="field"><label>Destacado</label><label class="check" style="margin:8px 0 0"><input type="checkbox" data-svc="featured" data-i="${i}"${svcFeat(i, list) ? " checked" : ""}> Resaltar esta tarjeta (solo una)</label></div></div>`;
  };
  const listEditor = (key, title, noun, rich) => {
    const items = get(uiPath(key)) || [];
    return (title ? `<p class="group-title">${title}</p>` : "") + items.map((it, i, a) => `<div class="card"><div class="card-top">${noun} ${i + 1}${tools(`ui.*.${key}`, i, a.length)}</div>`
      + `<div class="field"><label>Título${tag()}</label><input type="text" data-path="${uiPath(key)}.${i}.t" value="${esc(it.t || "")}"></div>`
      + `<div class="field"><label>Descripción${tag()}</label><textarea data-path="${uiPath(key)}.${i}.d">${esc(it.d || "")}</textarea></div>`
      + (rich ? svcExtras(key, it, i, a) + `<div class="field"><label>Incluye (una cosa por línea, opcional)${tag()}</label><textarea data-list="${uiPath(key)}.${i}.includes" placeholder="Diseño a medida&#10;Hosting el primer año">${esc((Array.isArray(it.includes) ? it.includes : []).join("\n"))}</textarea></div>`
        + `<div class="grid2"><div class="field"><label>Precio (opcional)${tag()}</label><input type="text" data-path="${uiPath(key)}.${i}.price" value="${esc(it.price || "")}" placeholder="Desde US$150"></div>`
        + `<div class="field"><label>Tiempo estimado${tag()}</label><input type="text" data-path="${uiPath(key)}.${i}.time" value="${esc(it.time || "")}" placeholder="${lang === "es" ? "2 a 3 semanas" : "2 to 3 weeks"}"></div></div>`
        + `<div class="field"><label>Mensaje de WhatsApp del botón${tag()}</label><input type="text" data-path="${uiPath(key)}.${i}.wa" value="${esc(it.wa || "")}" placeholder="${esc((defOf(lang, "waService") || "").replace(/\{servicio\}/g, it.t || ""))}"></div>` : "") + `</div>`).join("")
      + `<button class="btn small" type="button" data-add="ui.*.${key}">Agregar ${noun.toLowerCase()}</button>`;
  };
  const preview = p => pending[p] ? pending[p].dataUrl : (recent[p] || p);
  const upload = (label, path, accept) => {
    const cur = get(path), isPdf = /pdf/.test(accept);
    const thumbStyle = cur && !isPdf ? `background-image:url('${esc(preview(cur))}')` : "";
    return `<div class="upload"><div class="thumb" style="${thumbStyle}">${isPdf ? (cur ? "PDF" : "Sin archivo") : (cur ? "" : "Sin imagen")}</div><div class="actions">
      <button class="btn small" type="button" data-pick="${path}">${cur ? "Cambiar" : label}</button>
      ${cur ? `<button class="btn small" type="button" data-clear="${path}">Quitar</button>` : ""}
      <input type="file" accept="${accept}" hidden data-file="${path}"></div></div>`;
  };
  const tools = (list, i, len) => `<div class="tools"><button class="icon-btn" type="button" data-move="${list}|${i}|-1" aria-label="Subir"${i === 0 ? " disabled" : ""}>↑</button><button class="icon-btn" type="button" data-move="${list}|${i}|1" aria-label="Bajar"${i === len - 1 ? " disabled" : ""}>↓</button><button class="icon-btn" type="button" data-del="${list}|${i}" aria-label="Eliminar">×</button></div>`;

  function paint() {
    app.querySelectorAll("[data-lang]").forEach(b => b.setAttribute("aria-pressed", b.dataset.lang === lang ? "true" : "false"));
    const panel = app.querySelector(".panel");
    let h = lang === "en" ? `<p class="hint">Editas la versión en inglés. Si un campo queda vacío, el sitio muestra el texto en español.</p>` : "";
    if (tab === "general") {
      h += `<p class="group-title">Inicio</p>` + pf("Nombre", "name") + tf("Profesión", "role");
      h += `<p class="group-title">Sobre mí</p>` + tf("Saludo", "hello", true) + tf("Descripción", "about", true);
      h += `<p class="group-title">Pie de página</p>` + tf("Texto", "footer");
      h += `<p class="group-title">Buscadores y redes</p>` + tf("Descripción de la página", "share", true);
    }
    if (tab === "secciones") {
      h += `<p class="hint">Oculta las secciones que no quieras mostrar y cambia su nombre en el menú y en el título.</p>`;
      h += `<div class="card"><div class="card-top">Bloque de cierre «Hablemos»<label class="toggle" style="border:0;padding:0;gap:8px">Visible <input type="checkbox" data-section="ctaBand"${state.sections && state.sections.ctaBand === false ? "" : " checked"}></label></div><p class="hint">Invitación a contactarte al final de cada página (menos Contacto). Su texto se edita en la pestaña Inicio.</p></div>`;
      h += `<div class="card"><div class="card-top">Barra fija de WhatsApp en el celular<label class="toggle" style="border:0;padding:0;gap:8px">Visible <input type="checkbox" data-section="stickyCta"${state.sections && state.sections.stickyCta === false ? "" : " checked"}></label></div><p class="hint">Botón pegado al borde inferior en pantallas pequeñas. Su texto se edita en la pestaña Inicio.</p></div>`;
      h += `<div class="card"><div class="card-top">Testimonios<label class="toggle" style="border:0;padding:0;gap:8px">Visible <input type="checkbox" data-section="testimonials"${state.sections && state.sections.testimonials === true ? " checked" : ""}></label></div><p class="hint">Oculto por defecto. Aparece en Inicio y Proyectos solo si está activo y hay al menos un testimonio (pestaña Testimonios).</p>` + uf("Título de la sección", "testimonialsTitle") + `</div>`;
      for (const k of Object.keys(SECTIONS)) {
        h += `<div class="card"><div class="card-top">${SECTIONS[k]}${k === "inicio" ? "" : `<label class="toggle" style="border:0;padding:0;gap:8px">Visible <input type="checkbox" data-section="${k}"${state.sections && state.sections[k] === false ? "" : " checked"}></label>`}</div>` + uf("Nombre en el menú y título", `nav.${k}`) + `</div>`;
      }
    }
    if (tab === "inicio") {
      seedLists();
      h += `<p class="hint">Los textos de la portada. Si borras un texto, el sitio vuelve a usar el original (aparece en gris como sugerencia). Servicios y pasos se agregan, quitan y reordenan en español e inglés a la vez.</p>`;
      h += `<p class="group-title">Titular</p>` + uf("Titular principal", "heroTitle", true) + uf("Texto de apoyo", "heroLead", true) + uf("Línea de confianza (bajo los botones)", "heroTrust");
      h += `<div class="grid2">${uf("Botón principal (WhatsApp)", "wa")}${uf("Botón secundario", "seeWork")}</div>`;
      h += `<p class="group-title">Animaciones de la portada</p><p class="hint">Se apagan solas en el celular y para quien tiene activado «reducir movimiento».</p>`
        + `<label class="toggle" style="border:0;padding:0;gap:8px;margin-bottom:8px">Fondo de partículas (solo en computadora) <input type="checkbox" data-fx="particles"${state.fx && state.fx.particles === false ? "" : " checked"}></label>`
        + `<label class="toggle" style="border:0;padding:0;gap:8px;margin-bottom:12px">Frase que se escribe y borra <input type="checkbox" data-fx="typer"${state.fx && state.fx.typer === false ? "" : " checked"}></label>`;
      const pvc = (state.fx && state.fx.preview) || {}, pvm = pvc.mode || "slide";
      h += `<p class="group-title">Vista previa de proyectos</p><p class="hint">El marco de navegador de la portada muestra la captura de cada proyecto, uno tras otro. Elige qué proyectos aparecen con «Mostrar en la portada» en la pestaña Proyectos. Con «reducir movimiento» no cambia sola.</p>`
        + `<div class="grid2"><div class="field"><label>Animación de la vista previa</label><select data-fxp="mode">${[["slide", "Deslizar con profundidad (recomendada)"], ["fade", "Fundido cruzado con zoom suave"], ["scroll", "Desplazamiento vertical (capturas altas)"], ["none", "Sin animación"]].map(([v, l]) => `<option value="${v}"${pvm === v ? " selected" : ""}>${l}</option>`).join("")}</select></div>`
        + `<div class="field"><label>Segundos entre proyectos (3 a 15)</label><input type="number" min="3" max="15" step="1" data-fxp="seconds" value="${esc(pvc.seconds || 5)}"></div></div>`;
      h += `<p class="group-title">Frase animada</p><p class="hint">Aparece bajo el titular: «inicio» + una palabra que se escribe y borra.</p>` + uf("Inicio de la frase", "rotorPre")
        + `<div class="field"><label>Palabras (una por línea)${tag()}</label><textarea data-list="${uiPath("rotor")}">${esc((get(uiPath("rotor")) || []).join("\n"))}</textarea></div>`;
      h += `<p class="group-title">Servicios</p>` + uf("Título de la sección", "servicesTitle") + `<p class="hint">Cada servicio puede mostrar qué incluye, precio, tiempo y un botón de WhatsApp con el mensaje ya escrito. Lo que dejes vacío no se muestra. Estos datos se escriben por idioma.</p>` + listEditor("services", "", "Servicio", true);
      h += `<p class="group-title">Cifras para clientes</p><p class="hint">Números que generan confianza (ej. «12» proyectos entregados). Si no agregas ninguna, Proyectos muestra sus cifras automáticas. No inventes datos: agrega solo cifras reales.</p>`
        + (state.stats || []).map((x, i, a) => `<div class="card"><div class="card-top">Cifra ${i + 1}${tools("stats", i, a.length)}</div>` + pf("Valor", `stats.${i}.value`, "text", "12") + tf("Texto", `stats.${i}.label`, false, "proyectos entregados") + `</div>`).join("")
        + `<button class="btn small" type="button" data-add="stats">Agregar cifra</button>`;
      h += `<p class="group-title">Cómo trabajo</p>` + uf("Título de la sección", "processTitle") + listEditor("process", "", "Paso");
      h += `<p class="group-title">Bloque de cierre «Hablemos»</p><p class="hint">Aparece al final de Inicio, Proyectos, Habilidades, Experiencia y Sobre mí. Se activa o desactiva en la pestaña Secciones.</p>`
        + uf("Título", "ctaTitle") + uf("Texto", "ctaLead", true) + uf("Texto del botón", "ctaBtn");
      h += `<p class="group-title">Barra fija en el celular</p><p class="hint">Botón de WhatsApp pegado abajo en pantallas pequeñas. Se activa en la pestaña Secciones.</p>` + uf("Texto del botón", "stickyCta");
    }
    if (tab === "proyectos") {
      (state.projects || []).forEach((p, i, a) => {
        h += `<div class="card"><div class="card-top">Proyecto ${i + 1}${tools("projects", i, a.length)}</div>`
          + tf("Nombre", `projects.${i}.title`) + tf("Descripción", `projects.${i}.desc`, true)
          + `<p class="lbl">Ficha del caso (opcional)</p><p class="hint">Con un resumen, la ficha muestra resumen y resultado; la descripción larga queda en «Ver detalles técnicos».</p>`
          + tf("Resumen (máx. 30 palabras)", `projects.${i}.summary`, true) + `<p class="hint" data-wc="projects.${i}.summary"></p>`
          + tf("Resultado (sin inventar cifras)", `projects.${i}.result`, true, "Qué cambió para el cliente")
          + `<div class="grid2">` + pf("Cliente", `projects.${i}.client`) + pf("Año", `projects.${i}.year`, "text", "2026") + `</div>` + tf("Rubro", `projects.${i}.industry`, false, "Salones de belleza")
          + pf("Enlace a la demo", `projects.${i}.demo`, "url", "https://") + pf("Enlace al código", `projects.${i}.repo`, "url", "https://")
          + `<p class="lbl">Valoraciones y descargas (opcional)</p><p class="hint">Necesitan una «Clave del proyecto» y la configuración de la pestaña Valoraciones. Sin clave, el proyecto no muestra estrellas ni conteo.</p>`
          + pf("Clave del proyecto (letras, números y guiones; no la cambies después)", `projects.${i}.key`, "text", "mi-proyecto")
          + (p.key && a.some((q, j) => j !== i && q && String(q.key || "").trim() === String(p.key).trim()) ? `<p class="hint" style="color:#E5484D">⚠ Otro proyecto ya usa la clave «${esc(p.key)}». Cada proyecto necesita una clave distinta o sus estrellas y descargas se mezclan.</p>` : "")
          + `<label class="toggle" style="border:0;padding:0;gap:8px;margin:4px 0 8px">Permitir valoraciones (estrellas) <input type="checkbox" data-show="projects.${i}.rate"${p.rate === true ? " checked" : ""}></label>`
          + (p.download && p.download.repo ? `<div class="grid2"><div class="field"><label>Descargas iniciales</label><input type="number" min="0" step="1" data-int data-path="projects.${i}.downloadsBase" value="${esc(p.downloadsBase || 0)}"></div>`
            + `<div class="field"><label>Origen del conteo de descargas</label><select data-path="projects.${i}.downloadsSource">${[["github", "GitHub (suma las descargas de las versiones publicadas)"], ["contador", "Contador simple (cuenta cada clic, sin base de datos)"], ["clicks", "Clics con Supabase (cuenta cada clic en un botón de descarga)"], ["none", "No mostrar descargas"]].map(([v, l]) => `<option value="${v}"${(p.downloadsSource || "github") === v ? " selected" : ""}>${l}</option>`).join("")}</select></div></div>`
            + `<p class="hint">«Descargas iniciales» se suma al conteo mostrado (útil si ya había descargas antes de activar esto). «Clics con Supabase» es lo recomendado: guarda las descargas por día. Al cambiar de GitHub a Clics, escribe aquí el total que llevaba GitHub.</p>` : `<p class="hint">El conteo de descargas está disponible en proyectos con descarga.</p>`)
          + tf("Botón extra: texto (opcional)", `projects.${i}.cta.label`, false, "Pedir demo por WhatsApp") + pf("Botón extra: enlace", `projects.${i}.cta.url`, "url", "https://wa.me/505…")
          + `<p class="lbl">Ícono (opcional)</p><p class="hint">Aparece junto al nombre. Se recorta cuadrado.</p>` + upload("Subir ícono", `projects.${i}.icon`, "image/*")
          + `<p class="lbl">Captura</p>` + upload("Subir captura", `projects.${i}.image`, "image/*") + `<label class="toggle" style="border:0;padding:0;gap:8px;margin:8px 0">Mostrar en la portada (vista previa de Inicio; necesita captura) <input type="checkbox" data-show="projects.${i}.inHero"${p.inHero === false ? "" : " checked"}></label>` + tf("Descripción de la captura (accesibilidad, opcional)", `projects.${i}.imageAlt`, false, "Captura de pantalla de…")
          + `<p class="lbl">Capturas del celular (opcional)</p><p class="hint">Si el proyecto también tiene versión móvil, aparecen en teléfonos junto a la captura principal.</p>`
          + upload("Subir captura del celular", `projects.${i}.phone`, "image/*") + tf("Descripción de la 1.ª captura del celular (accesibilidad)", `projects.${i}.phoneAlt`) + upload("Subir otra del celular", `projects.${i}.phone2`, "image/*") + tf("Descripción de la 2.ª captura del celular (accesibilidad)", `projects.${i}.phone2Alt`)
          + `<p class="lbl">Más pantallas (opcional)</p><p class="hint">Miniaturas debajo de la captura principal; al tocarlas se ven en grande.</p>`
          + (Array.isArray(p.gallery) ? p.gallery : []).map((g, k, ga) => `<div class="card"><div class="card-top">Pantalla ${k + 1}${tools(`projects.${i}.gallery`, k, ga.length)}</div>`
            + upload("Subir pantalla", `projects.${i}.gallery.${k}.image`, "image/*") + tf("Título corto", `projects.${i}.gallery.${k}.cap`) + tf("Descripción (accesibilidad)", `projects.${i}.gallery.${k}.alt`) + `</div>`).join("")
          + `<button class="btn small" type="button" data-add="projects.${i}.gallery">Agregar pantalla</button></div>`;
      });
      h += `<button class="btn small" type="button" data-add="projects">Agregar proyecto</button>`;
    }
    if (tab === "valoraciones") {
      const mc = state.metrics || {}, mxOn = k => mc[k] !== false;
      h += `<p class="hint">Estrellas de valoración y conteo de descargas en la página Proyectos (y una insignia discreta en la portada). Funcionan con una base de datos de Supabase; si dejas la URL o la clave vacías, no se muestra ninguna valoración. Cada proyecto se activa en la pestaña Proyectos con su «Clave del proyecto».</p>`;
      h += `<p class="group-title">Qué mostrar</p>`
        + `<label class="toggle" style="border:0;padding:0;gap:8px;margin-bottom:8px">Mostrar valoración por estrellas <input type="checkbox" data-metric="stars"${mxOn("stars") ? " checked" : ""}></label>`
        + `<label class="toggle" style="border:0;padding:0;gap:8px;margin-bottom:12px">Mostrar conteo de descargas <input type="checkbox" data-metric="downloads"${mxOn("downloads") ? " checked" : ""}></label>`;
      h += `<p class="group-title">Conexión con Supabase</p>`
        + pf("URL de Supabase", "metrics.supabaseUrl", "url", "https://xxxxxxxx.supabase.co")
        + pf("Clave pública (publishable/anon) de Supabase", "metrics.supabaseKey", "text", "sb_publishable_…")
        + `<p class="hint">La clave pública está hecha para verse en el navegador: no pongas nunca la clave secreta (service_role). Para ver las descargas de cada día, su sistema operativo y dispositivo (descargas_equipo) y los votos, abre en Supabase el Table Editor y elige el esquema «portafolio». El SQL que crea todo está en supabase/migrations.</p>`;
      h += `<p class="group-title">Proyectos con valoración</p>`
        + ((state.projects || []).map(p => `<p class="hint"><strong>${esc((p.title || {}).es || "Proyecto")}</strong>: ${p.key ? `clave «${esc(p.key)}»` : "sin clave"} · estrellas ${p.rate === true ? "activadas" : "desactivadas"}${p.download && p.download.repo ? ` · descargas: ${p.downloadsSource === "contador" ? "contador simple" : p.downloadsSource === "clicks" ? "por clics" : p.downloadsSource === "none" ? "ocultas" : "GitHub"}${+p.downloadsBase ? ` (+${esc(p.downloadsBase)} iniciales)` : ""}` : ""}</p>`).join("") || `<p class="hint">Aún no hay proyectos.</p>`);
    }
    if (tab === "testimonios") {
      h += `<p class="hint">Solo con testimonios reales y con permiso de la persona. La sección se activa en la pestaña Secciones; mientras esté oculta o vacía, no aparece en el sitio.</p>`;
      (state.testimonials || []).forEach((x, i, a) => {
        h += `<div class="card"><div class="card-top">Testimonio ${i + 1}${tools("testimonials", i, a.length)}</div>`
          + pf("Nombre", `testimonials.${i}.name`) + tf("Cargo o negocio", `testimonials.${i}.role`) + tf("Testimonio", `testimonials.${i}.quote`, true)
          + `<div class="field"><label>Proyecto relacionado (opcional)</label><select data-path="testimonials.${i}.project"><option value="">Ninguno</option>${(state.projects || []).map(p => `<option value="${esc((p.title || {}).es || "")}"${x.project === (p.title || {}).es ? " selected" : ""}>${esc((p.title || {}).es || "")}</option>`).join("")}</select></div>`
          + `<p class="lbl">Foto (opcional)</p>` + upload("Subir foto", `testimonials.${i}.photo`, "image/*") + `</div>`;
      });
      h += `<button class="btn small" type="button" data-add="testimonials">Agregar testimonio</button>`;
    }
    if (tab === "habilidades") {
      const lv = (get(`ui.${lang}.levels`) || ["Básico", "Intermedio", "Avanzado", "Experto"]);
      const lvMode = (state.skills.display || "tags") === "levels";
      h += `<div class="field"><label>Cómo se ven las habilidades</label><select data-path="skills.display"><option value="tags"${lvMode ? "" : " selected"}>Etiquetas (recomendado para clientes: sin niveles ni años)</option><option value="levels"${lvMode ? " selected" : ""}>Con nivel y años</option></select></div>`;
      h += `<p class="hint">${lvMode ? "Se muestran el nivel, los años y la nota de cada habilidad." : "Solo se muestra el nombre. El nivel, los años y la nota se guardan por si cambias a «Con nivel y años»."} Desmarca «Mostrar» para ocultar una habilidad sin borrarla. Si un grupo queda vacío, no se muestra.</p>`;
      const showBox = (path, s) => `<label class="toggle" style="border:0;padding:0;gap:6px;white-space:nowrap">Mostrar <input type="checkbox" data-show="${path}"${s.show === false ? "" : " checked"}></label>`;
      for (const [g, l] of [["tech", "Lenguajes y frameworks"], ["tools", "Herramientas"]]) {
        h += `<p class="group-title">${l}</p>` + tf("Título del grupo", `skills.${g}.title`) + tf("Lo que construyo con esto (texto bajo el título; vacío = texto por defecto)", `skills.${g}.lead`, true, ((((DEF.skills || {}).lead || {})[g]) || {})[lang] || "");
        state.skills[g].items.forEach((s, i, a) => {
          h += `<div class="row skill"><input type="text" aria-label="Habilidad" data-i18n="skills.${g}.items.${i}.n" value="${esc((s.n || {})[lang] || "")}" placeholder="${esc(phFor(`skills.${g}.items.${i}.n`))}">
            <select aria-label="Nivel" data-path="skills.${g}.items.${i}.lvl" data-num>${[1, 2, 3, 4].map(k => `<option value="${k}"${+s.lvl === k ? " selected" : ""}>${esc(lv[k - 1])}</option>`).join("")}</select>
            <input type="number" min="0" max="60" aria-label="Años" placeholder="Años" data-path="skills.${g}.items.${i}.years" value="${esc(s.years)}">
            <button class="icon-btn" type="button" data-del="skills.${g}.items|${i}" aria-label="Eliminar">×</button></div>
            <div class="note">${showBox(`skills.${g}.items.${i}.show`, s)}<input type="text" aria-label="Nota" data-i18n="skills.${g}.items.${i}.note" value="${esc((s.note || {})[lang] || "")}" placeholder="${esc(phFor(`skills.${g}.items.${i}.note`, "Nota (opcional)"))}"></div>`;
        });
        h += `<button class="btn small" type="button" data-add="skills.${g}.items">Agregar</button>`;
      }
      h += `<p class="group-title">Personales</p>` + tf("Título del grupo", "skills.soft.title");
      state.skills.soft.items.forEach((s, i) => {
        h += `<div class="row soft"><input type="text" aria-label="Habilidad" data-i18n="skills.soft.items.${i}.n" value="${esc((s.n || {})[lang] || "")}" placeholder="${esc(phFor(`skills.soft.items.${i}.n`))}">
          <button class="icon-btn" type="button" data-del="skills.soft.items|${i}" aria-label="Eliminar">×</button></div>
          <div class="note">${showBox(`skills.soft.items.${i}.show`, s)}<input type="text" aria-label="Ejemplo" data-i18n="skills.soft.items.${i}.note" value="${esc((s.note || {})[lang] || "")}" placeholder="${esc(phFor(`skills.soft.items.${i}.note`, "Ejemplo concreto (opcional)"))}"></div>`;
      });
      h += `<button class="btn small" type="button" data-add="skills.soft.items">Agregar</button>`;
    }
    if (tab === "experiencia") {
      h += `<p class="hint">Se muestran en este orden; deja lo más reciente arriba.</p>`;
      (state.experience || []).forEach((e, i, a) => {
        h += `<div class="card"><div class="card-top">Entrada ${i + 1}${tools("experience", i, a.length)}</div>`
          + tf("Periodo", `experience.${i}.period`, false, "Mar 2023 – actualidad") + tf("Rol o proyecto", `experience.${i}.role`)
          + tf("Lugar o empresa", `experience.${i}.place`) + tf("Descripción y logros", `experience.${i}.desc`, true) + `</div>`;
      });
      h += `<button class="btn small" type="button" data-add="experience">Agregar entrada</button>`;
    }
    if (tab === "contacto") {
      h += pf("Correo", "contact.email", "email", "tu@correo.com") + tf("Texto de invitación", "contact.text", true);
      const CF = DEF.contactForm || {}, cfOn = !(state.contact.form && state.contact.form.enabled === false);
      const cff = (label, k, multi) => tf(label, `contact.form.${k}`, multi, (CF[k] || {})[lang] || "");
      h += `<p class="group-title">Formulario de cotización</p><p class="hint">Tres campos que abren WhatsApp con el mensaje armado. Sin servidor. En la plantilla usa {negocio}, {necesidad} y {nombre}.</p>`
        + `<label class="toggle" style="border:0;padding:0;gap:8px;margin-bottom:12px">Mostrar el formulario en Contacto <input type="checkbox" data-form-enabled${cfOn ? " checked" : ""}></label>`
        + cff("Título", "title") + cff("Texto de apoyo", "intro", true) + `<div class="grid2">` + cff("Etiqueta: negocio", "business") + cff("Etiqueta: necesidad", "need") + cff("Etiqueta: nombre", "name") + cff("Texto del botón", "button") + `</div>` + `<div class="grid2">` + cff("Ejemplo en el campo negocio", "phBusiness") + cff("Ejemplo en el campo necesidad", "phNeed") + cff("Ejemplo en el campo nombre", "phName") + `</div>` + cff("Plantilla del mensaje", "template", true);
      h += `<p class="group-title">Currículum (PDF)</p>${state.contact.cv ? `<p class="hint">${esc(state.contact.cvName || "CV.pdf")}</p>` : ""}` + upload("Subir PDF", "contact.cv", "application/pdf");
      h += `<p class="group-title">Redes</p><p class="hint">Para WhatsApp usa https://wa.me/ seguido de tu número con código de país.</p>`;
      h += `<label class="toggle" style="border:0;padding:0;gap:8px;margin-bottom:12px">Íconos con colores de marca <input type="checkbox" data-fx="brandIcons"${state.fx && state.fx.brandIcons === false ? "" : " checked"}></label>`;
      (state.socials || []).forEach((s, i, a) => {
        h += `<div class="row social"><select aria-label="Red" data-path="socials.${i}.type">${Object.keys(SOCIAL_TYPES).map(k => `<option value="${k}"${s.type === k ? " selected" : ""}>${SOCIAL_TYPES[k]}</option>`).join("")}</select>
          <input type="text" inputmode="url" aria-label="Enlace" data-path="socials.${i}.url" value="${esc(s.url)}" placeholder="${s.type === "email" ? "tu@correo.com" : "https://"}">
          <button class="icon-btn" type="button" data-del="socials|${i}" aria-label="Eliminar">×</button></div>`;
      });
      h += `<button class="btn small" type="button" data-add="socials">Agregar red</button>`;
    }
    if (tab === "fotos") {
      h += `<p class="group-title">Foto de perfil (Inicio)</p><p class="hint">Cuadrada, idealmente de 800 × 800 px o más.</p>` + upload("Subir foto", "photos.profile", "image/*");
      h += `<p class="group-title">Foto de Sobre mí</p><p class="hint">Vertical, proporción 3:4.</p>` + upload("Subir foto", "photos.about", "image/*");
      h += `<p class="group-title">Ícono de la pestaña (favicon)</p><p class="hint">Se recorta cuadrado y se reduce a 256 × 256 px. Usa una imagen con el rostro o logo bien centrado.</p>` + upload("Subir ícono", "photos.favicon", "image/*");
      h += `<p class="group-title">Imagen para compartir (WhatsApp, redes, buscadores)</p><p class="hint">Se recorta a 1200 × 630 px. Es la imagen que aparece cuando alguien comparte un enlace de tu sitio. Si no subes ninguna, se usa la original.</p>` + upload("Subir imagen", "photos.og", "image/*");
      h += `<p class="hint">Las capturas de proyectos se cambian en la pestaña Proyectos.</p>`;
    }
    if (tab === "buscadores") {
      const SD = DEF.seo || {};
      h += `<p class="hint">Lo que ven Google y quien recibe tu enlace: título (hasta 60 caracteres) y descripción (hasta 155). Si borras un texto, se usa el original (en gris). Los buscadores indexan la versión en español; la versión en inglés se muestra al visitante.</p>`;
      for (const k of Object.keys(SECTIONS)) {
        h += `<div class="card"><div class="card-top">${SECTIONS[k]}</div>`
          + tf("Título", `seo.${k}.title`, false, ((SD[k] || {}).title || {})[lang]) + `<p class="hint" data-cc="seo.${k}.title|60"></p>`
          + tf("Descripción", `seo.${k}.desc`, true, ((SD[k] || {}).desc || {})[lang]) + `<p class="hint" data-cc="seo.${k}.desc|155"></p></div>`;
      }
    }
    if (tab === "colores") {
      const keys = [["accent", "Acento"], ["accent2", "Acento 2"], ["bg", "Fondo"]];
      h += `<p class="hint">Colores del sitio. Acento y Acento 2 forman el degradado de los botones; el color del texto del botón se elige solo para que se lea bien. Si no cambias nada, se usan los colores originales.</p>`;
      for (const [mode, label, base] of [["dark", "Tema oscuro (principal)", "theme"], ["light", "Tema claro", "theme.light"]]) {
        h += `<div class="palette"><div class="palette-head">${label}</div><div class="swatches" style="grid-template-columns:repeat(3,1fr)">`
          + keys.map(([k, l]) => `<label class="swatch"><input type="color" data-path="${base}.${k}" value="${esc(get(`${base}.${k}`) || DEF.theme[mode][k])}">${l}</label>`).join("") + `</div></div>`;
      }
      h += `<button class="btn small" type="button" data-reset-theme>Restablecer colores originales</button>`;
    }
    if (tab === "botones") {
      h += `<p class="hint">Textos fijos de la interfaz, por idioma.</p>`;
      h += `<p class="group-title">Valoraciones y descargas</p><div class="grid2">${uf("Título de las estrellas", "mx.rateQ")}${uf("Etiqueta de cada estrella ({n} = número)", "mx.star")}${uf("Voto (singular)", "mx.vote")}${uf("Votos (plural)", "mx.votes")}${uf("Descarga (singular)", "mx.dl")}${uf("Descargas (plural)", "mx.dls")}${uf("«de 5» (lectores de pantalla)", "mx.of5")}${uf("Tras calificar", "mx.thanks")}${uf("Tras cambiar la calificación", "mx.changed")}${uf("Si ya calificó ({n} = número)", "mx.yours")}${uf("Si hubo un error", "mx.fail")}</div>`;
      h += `<p class="group-title">Proyectos</p><div class="grid2">${uf("Botón demo", "demo")}${uf("Botón código", "repo")}</div>`;
      h += `<p class="group-title">Contacto</p><div class="grid2">${uf("Botón correo", "mail")}${uf("Botón copiar", "copy")}${uf("Al copiar", "copied")}${uf("Botón CV", "cv")}</div>`;
      h += `<p class="group-title">Habilidades</p><div class="grid2">${[0, 1, 2, 3].map(i => uf(`Nivel ${i + 1}`, `levels.${i}`)).join("")}${uf("Año (singular)", "yearOne")}${uf("Años (plural)", "yearMany")}</div>${uf("Indicación al pie de habilidades personales", "tapHint")}`;
    }
    if (tab === "surtinica") h = surtinicaPanel();
    panel.innerHTML = h;
    panel.querySelectorAll("[data-wc]").forEach(x => wordCount(x.dataset.wc));
    panel.querySelectorAll("[data-cc]").forEach(x => charCount(x.dataset.cc));
  }
  /* Página /surtinica: solo en español, así que los textos son cadenas simples. */
  const ST = "surtinica";
  const ta = (label, path) => `<div class="field"><label>${label}</label><textarea data-path="${path}">${esc(get(path) || "")}</textarea></div>`;
  const stLineas = (label, path) => `<div class="field"><label>${label}</label><textarea data-list="${path}">${esc((get(path) || []).join("\n"))}</textarea></div>`;
  const stLista = (path, noun, a, b, al, bl) => (get(path) || []).map((x, i, all) => `<div class="card"><div class="card-top">${noun} ${i + 1}${tools(path, i, all.length)}</div>`
    + pf(al, `${path}.${i}.${a}`) + ta(bl, `${path}.${i}.${b}`) + `</div>`).join("") + `<button class="btn small" type="button" data-add="${path}">Agregar ${noun.toLowerCase()}</button>`;
  function surtinicaPanel() {
    // Los ajustes que falten se ponen en las dos copias para que no cuenten como cambios.
    for (const root of [state, saved]) {
      const s = root[ST] = root[ST] || {};
      s.anim = Object.assign({ entrada: true, siempre: false, cierre: true, ritmo: "normal" }, s.anim);
      for (const [a, b] of [["equipos", "pc"], ["equipos", "cel"], ["preguntas", "lista"]]) { s[a] = s[a] || {}; s[a][b] = s[a][b] || []; }
    }
    const g = t => `<p class="group-title">${t}</p>`;
    const check = (label, k) => `<label class="toggle" style="border:0;padding:0;gap:8px;margin-bottom:8px">${label} <input type="checkbox" data-show="${ST}.anim.${k}"${get(`${ST}.anim.${k}`) ? " checked" : ""}></label>`;
    let h = `<p class="hint">Textos de la página /surtinica. Está solo en español: «Idioma que editas» no cambia nada aquí. Si borras un texto, la página conserva el que tenía escrito.</p>`;
    h += g("Animaciones") + check("Animación al abrir", "entrada") + check("Repetirla en cada visita (si no, una vez)", "siempre") + check("Animación al salir al portafolio", "cierre")
      + `<div class="field"><label>Ritmo</label><select data-path="${ST}.anim.ritmo">${[["rapido", "Rápido"], ["normal", "Normal"], ["app", "Como en la app (más pausado)"]].map(([v, l]) => `<option value="${v}"${get(`${ST}.anim.ritmo`) === v ? " selected" : ""}>${l}</option>`).join("")}</select></div>`
      + `<button class="btn small" type="button" data-animar>Ver la animación</button><p class="hint">Se reproduce en la vista previa. No se mueve si este equipo tiene activado «reducir movimiento».</p>`;
    h += g("Portada") + ta("Titular (los espacios entre «en la PC» y «en tu celular» no parten la línea)", `${ST}.portada.titulo`) + ta("Texto de apoyo", `${ST}.portada.entrada`)
      + pf("Línea de la tienda: parte destacada", `${ST}.portada.destacado`) + pf("Línea de la tienda: resto", `${ST}.portada.resto`);
    h += g("El mismo sistema en los dos") + pf("Título", `${ST}.equipos.titulo`) + ta("Bajada", `${ST}.equipos.bajada`) + pf("Título de la PC", `${ST}.equipos.pcTitulo`)
      + stLista(`${ST}.equipos.pc`, "Punto de la PC", "t", "d", "Título", "Descripción") + `<div style="height:14px"></div>` + pf("Título del celular", `${ST}.equipos.celTitulo`)
      + stLista(`${ST}.equipos.cel`, "Punto del celular", "t", "d", "Título", "Descripción");
    h += g("Conexión") + pf("Título", `${ST}.conexion.titulo`) + [0, 1, 2].map(i => `<div class="card">` + pf(`Modo ${i + 1}`, `${ST}.conexion.modos.${i}.t`) + ta("Descripción", `${ST}.conexion.modos.${i}.d`) + `</div>`).join("")
      + pf("Licencia: inicio en negrita", `${ST}.licencia.titulo`) + ta("Licencia: texto", `${ST}.licencia.texto`);
    h += g("Videos") + pf("Título", `${ST}.videos.titulo`) + [0, 1].map(i => `<div class="card">` + pf(`Título del grupo ${i + 1}`, `${ST}.videos.grupos.${i}.titulo`)
      + [0, 1].map(j => pf(`Video ${j + 1}: título`, `${ST}.videos.grupos.${i}.videos.${j}.t`) + pf(`Video ${j + 1}: pie`, `${ST}.videos.grupos.${i}.videos.${j}.d`)).join("") + `</div>`).join("");
    h += g("Descargar") + pf("Título", `${ST}.descargar.titulo`) + ta("Bajada", `${ST}.descargar.bajada`) + stLineas("Pasos en Windows (uno por línea)", `${ST}.descargar.windows`) + stLineas("Pasos en Android (uno por línea)", `${ST}.descargar.android`);
    h += g("Preguntas") + `<p class="hint">Sin preguntas, la sección no se muestra.</p>` + pf("Título", `${ST}.preguntas.titulo`) + stLista(`${ST}.preguntas.lista`, "Pregunta", "q", "a", "Pregunta", "Respuesta");
    h += g("Franja de licencia") + ta("Texto", `${ST}.franja.texto`) + pf("Texto del botón", `${ST}.franja.boton`) + ta("Mensaje de WhatsApp", `${ST}.franja.mensaje`);
    h += g("Buscadores y redes") + pf("Título de la página", `${ST}.seo.titulo`) + ta("Descripción", `${ST}.seo.descripcion`);
    return h;
  }

  // Contador de caracteres de título y descripción SEO; si el campo está vacío cuenta el texto por defecto.
  function charCount(spec) {
    const [path, max] = spec.split("|"), out = app.querySelector(`[data-cc="${spec}"]`); if (!out) return;
    const [, k, f] = path.split("."), own = (((get(path) || {})[lang]) || "").trim();
    const def = ((((DEF.seo || {})[k] || {})[f] || {})[lang]) || "", n = (own || def).length, over = n > +max;
    out.textContent = n + " de " + max + " caracteres" + (own ? "" : " (texto original)") + (over ? ": acórtalo para que no se corte en Google." : "");
    out.style.color = over ? "var(--err)" : "";
  }

  // Contador de palabras del resumen del caso (máximo 30).
  function wordCount(path) {
    const out = app.querySelector(`[data-wc="${path}"]`); if (!out) return;
    const n = (((get(path) || {})[lang]) || "").trim().split(/\s+/).filter(Boolean).length;
    out.textContent = n + " de 30 palabras" + (n > 30 ? ": acórtalo para que se lea de un vistazo." : "");
  }
  function onInput(e) {
    const el = e.target;
    if (el.dataset.i18n) { ensure(el.dataset.i18n)[lang] = el.value; wordCount(el.dataset.i18n); app.querySelectorAll("[data-cc]").forEach(x => charCount(x.dataset.cc)); changed(); return; }
    if (el.dataset.list) { set(el.dataset.list, el.value.split("\n").map(x => x.trim()).filter(Boolean)); changed(); return; }
    if (el.dataset.path) {
      let v = el.value;
      if ("num" in el.dataset) v = parseInt(v, 10) || 1;
      if ("int" in el.dataset) v = Math.max(0, parseInt(v, 10) || 0);
      set(el.dataset.path, v); changed();
      if (el.dataset.path === "skills.display") paint();
      if (el.tagName === "SELECT" && el.dataset.path.startsWith("socials")) paint();
    }
  }
  function onChange(e) {
    const el = e.target;
    if (el.dataset.metric) { state.metrics = state.metrics || {}; state.metrics[el.dataset.metric] = el.checked; changed(); return; }
    if ("formEnabled" in el.dataset) { set("contact.form.enabled", el.checked); changed(); return; }
    if (el.dataset.fxp) {
      state.fx = state.fx || {}; state.fx.preview = state.fx.preview || {};
      state.fx.preview[el.dataset.fxp] = el.dataset.fxp === "seconds" ? Math.min(15, Math.max(3, parseInt(el.value, 10) || 5)) : el.value;
      if (el.dataset.fxp === "seconds") el.value = state.fx.preview.seconds;
      changed(); return;
    }
    if (el.dataset.fx) { state.fx = state.fx || {}; state.fx[el.dataset.fx] = el.checked; changed(); return; }
    if (el.dataset.svc) {
      const i = +el.dataset.i, langs = ["es", "en"];
      if (el.dataset.svc === "icon") langs.forEach(l => { const it = svcList(l)[i]; if (it) it.icon = el.value; });
      else langs.forEach(l => { const a = svcList(l); a.forEach((it, k) => { it.featured = el.checked && k === i; }); });
      changed(); paint(); return;
    }
    if (el.dataset.show) { set(el.dataset.show, el.checked); changed(); return; }
    if (el.dataset.section) { state.sections = state.sections || {}; state.sections[el.dataset.section] = el.checked; changed(); return; }
    if (el.dataset.file && el.files && el.files[0]) handleFile(el.dataset.file, el.files[0]);
  }
  const blank = {
    stats: () => ({ value: "", label: L() }),
    testimonials: () => ({ name: "", role: L(), quote: L(), photo: "", project: "" }),
    projects: () => ({ title: L("Nuevo proyecto"), desc: L(), stack: "", image: "", inHero: true, phone: "", phone2: "", demo: "", repo: "" }),
    experience: () => ({ period: L(), role: L("Nuevo rol"), place: L(), desc: L() }),
    "skills.tech.items": () => ({ n: L("Nueva"), lvl: 2, years: "", note: L(), show: true }),
    "skills.tools.items": () => ({ n: L("Nueva"), lvl: 2, years: "", note: L(), show: true }),
    "skills.soft.items": () => ({ n: L("Nueva", "New"), note: L(), show: true }),
    socials: () => ({ type: "linkedin", url: "" }),
    gallery: () => ({ image: "", cap: L(), alt: L() }),
    "surtinica.equipos.pc": () => ({ t: "", d: "" }),
    "surtinica.equipos.cel": () => ({ t: "", d: "" }),
    "surtinica.preguntas.lista": () => ({ q: "", a: "" }),
    services: () => ({ t: "Nuevo servicio", d: "", icon: "web", featured: false, includes: [], price: "", time: "", wa: "" }),
    process: () => ({ t: "Nuevo paso", d: "" })
  };
  function onClick(e) {
    const b = e.target.closest("button"); if (!b) return;
    if ("animar" in b.dataset) { animar = true; const sh = app.querySelector(".shell"); if (matchMedia("(max-width: 900px)").matches && !sh.classList.contains("show-preview")) app.querySelector("[data-toggle-preview]").click(); else sendPreview(); return; }
    if ("resetTheme" in b.dataset) { if (!confirm("¿Volver a los colores originales?")) return; delete state.theme; changed(); paint(); return; }
    // Listas por idioma (ui.*.services): se aplican a español e inglés a la vez para que no se desalineen.
    const both = k => k.includes(".*.") ? ["es", "en"].map(l => get(k.replace(".*.", "." + l + "."))) : [get(k)];
    if (b.dataset.add && b.dataset.add.includes(".*.")) { both(b.dataset.add).forEach(a => a.push(blank[b.dataset.add.split(".").pop()]())); changed(); paint(); return; }
    if (b.dataset.del && b.dataset.del.includes(".*.")) { const [list, i] = b.dataset.del.split("|"); if (!confirm("¿Eliminar este elemento (en español e inglés)?")) return; both(list).forEach(a => a.splice(+i, 1)); changed(); paint(); return; }
    if (b.dataset.move && b.dataset.move.includes(".*.")) { const [list, i, d] = b.dataset.move.split("|"), x = +i, y = x + +d; both(list).forEach(a => { if (a[y]) [a[x], a[y]] = [a[y], a[x]]; }); changed(); paint(); return; }
    if (b.dataset.add) { let a = get(b.dataset.add); if (!Array.isArray(a)) { a = []; set(b.dataset.add, a); } a.push((blank[b.dataset.add] || blank[b.dataset.add.split(".").pop()])()); changed(); paint(); }
    if (b.dataset.del) { const [list, i] = b.dataset.del.split("|"); if (!confirm("¿Eliminar este elemento?")) return; get(list).splice(+i, 1); changed(); paint(); }
    if (b.dataset.move) { const [list, i, d] = b.dataset.move.split("|"); const a = get(list), x = +i, y = x + +d; [a[x], a[y]] = [a[y], a[x]]; changed(); paint(); }
    if (b.dataset.pick) b.parentElement.querySelector("input[type=file]").click();
    if (b.dataset.clear) { const p = get(b.dataset.clear); delete pending[p]; set(b.dataset.clear, ""); if (b.dataset.clear === "contact.cv") state.contact.cvName = ""; changed(); paint(); }
  }
  const slug = s => (s || "archivo").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\.[a-z0-9]+$/, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "archivo";
  async function handleFile(path, file) {
    const isPdf = file.type === "application/pdf";
    try {
      if (isPdf && file.size > 20 * 1024 * 1024) throw new Error("El PDF pesa más de 20 MB.");
      setStatus(isPdf ? "Preparando PDF…" : "Preparando imagen…");
      const icon = path === "photos.favicon" || /^projects\.\d+\.icon$/.test(path) || /^testimonials\.\d+\.photo$/.test(path);
      const blob = isPdf ? file : icon ? await squareIcon(file, 256) : path === "photos.og" ? await ogImage(file) : await resize(file, 1600);
      const repoPath = isPdf ? `archivos/${slug(file.name)}-${Date.now()}.pdf` : `img/subidas/${slug(file.name)}-${Date.now()}.${icon ? "png" : "jpg"}`;
      pending[repoPath] = { blob, dataUrl: await blobToDataUrl(blob) };
      const prev = get(path); if (prev && pending[prev]) delete pending[prev];
      set(path, repoPath);
      if (isPdf) state.contact.cvName = file.name;
      changed(); paint();
    } catch (err) { refresh(err.message || "No se pudo leer el archivo. Prueba con otro.", "err"); }
  }
  // Imagen para compartir: recorte centrado de 1200 × 630 (la proporción que usan WhatsApp y las redes).
  function ogImage(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file), img = new Image();
      img.onload = () => {
        const W = 1200, H = 630, k = Math.max(W / img.width, H / img.height), c = document.createElement("canvas");
        c.width = W; c.height = H;
        c.getContext("2d").drawImage(img, (W - img.width * k) / 2, (H - img.height * k) / 2, img.width * k, img.height * k);
        URL.revokeObjectURL(url);
        c.toBlob(b => b ? resolve(b) : reject(new Error("No se pudo procesar la imagen.")), "image/jpeg", 0.85);
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("Ese archivo no parece una imagen válida.")); };
      img.src = url;
    });
  }
  function squareIcon(file, size) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file), img = new Image();
      img.onload = () => {
        const side = Math.min(img.width, img.height), c = document.createElement("canvas");
        c.width = c.height = size;
        c.getContext("2d").drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, size, size);
        URL.revokeObjectURL(url);
        c.toBlob(b => b ? resolve(b) : reject(new Error("No se pudo procesar la imagen.")), "image/png");
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("Ese archivo no parece una imagen válida.")); };
      img.src = url;
    });
  }
  function resize(file, max) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file), img = new Image();
      img.onload = () => {
        const s = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement("canvas");
        c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        c.toBlob(b => b ? resolve(b) : reject(new Error("No se pudo procesar la imagen.")), "image/jpeg", 0.85);
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("Ese archivo no parece una imagen válida.")); };
      img.src = url;
    });
  }

  /* ---------- publicar ---------- */
  let publishing = false;
  async function publish() {
    if (publishing || !dirty()) return;
    publishing = true;
    const btn = app.querySelector("[data-publish]"); btn.disabled = true;
    try {
      state.v = Date.now().toString(36); // nueva versión de contenido: el HTML la usa para pedir contenido.js
      const json = JSON.stringify(state);
      const toUpload = Object.keys(pending).filter(p => json.includes(JSON.stringify(p)));
      let n = 0;
      for (const p of toUpload) {
        n++; setStatus(`Subiendo archivo ${n} de ${toUpload.length}…`);
        await gh(`/repos/${session.owner}/${session.repo}/contents/${p.split("/").map(encodeURIComponent).join("/")}`, {
          method: "PUT", body: JSON.stringify({ message: `Sube ${p} desde admin`, content: await blobToB64(pending[p].blob), branch: session.branch })
        });
        recent[p] = pending[p].dataUrl; delete pending[p];
      }
      for (const k of Object.keys(pending)) delete pending[k];
      setStatus("Guardando contenido…");
      const res = await gh(`/repos/${session.owner}/${session.repo}/contents/${CONTENT_PATH}`, {
        method: "PUT", body: JSON.stringify({ message: "Actualiza contenido desde admin", content: enc(serialize(state)), sha: contentSha, branch: session.branch })
      });
      contentSha = res.content.sha;
      saved = clone(state);
      refresh("Publicado. GitHub Pages tarda uno o dos minutos en mostrar los cambios.", "ok");
    } catch (err) {
      if (err.status === 409) refresh("El contenido cambió en GitHub desde que abriste el panel. Copia tus cambios importantes, recarga la página y vuelve a intentarlo.", "err");
      else if (err.status === 401) { refresh("Tu sesión venció. Vuelve a entrar.", "err"); }
      else if (err.status === 403 || err.status === 404) refresh("El token no tiene permiso para escribir en este repositorio.", "err");
      else if (err.status === 422) refresh("GitHub rechazó un archivo (puede ser demasiado grande).", "err");
      else refresh("No se pudo publicar. Revisa tu conexión e inténtalo de nuevo.", "err");
      btn.disabled = false;
    } finally { publishing = false; }
  }

  /* ---------- inicio ---------- */
  // Borra cualquier token que una versión anterior hubiera dejado guardado en
  // el equipo con "Recordar"; de aquí en adelante el token solo vive en la
  // sesión del navegador (F13).
  try { localStorage.removeItem("gh-token"); } catch (e) {}
  const tk = store.get("gh-token"), o = store.get("gh-owner"), r = store.get("gh-repo");
  if (tk && o && r) {
    app.innerHTML = `<div class="login"><p class="sub">Conectando con GitHub…</p></div>`;
    login(o, r, tk).catch(err => { store.clear("gh-token"); showLogin(err.message); });
  } else showLogin();
})();
