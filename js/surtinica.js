/* Página de SurtiNica: entrada y cierre como los de la app, visor de capturas y videos, menú del celular,
   preguntas, cambio de negocio, enlace de la última versión y conteo de descargas. */
(() => {
  "use strict";
  const raiz = document.documentElement;
  const SALE = "cubic-bezier(0.23, 1, 0.32, 1)", MUEVE = "cubic-bezier(0.77, 0, 0.175, 1)", HOJA = "cubic-bezier(0.32, 0.72, 0, 1)";
  const ABRE = 360, CIERRA = 240;
  const preview = /[?&]preview=1/.test(location.search) && window.parent !== window;
  const quieto = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const conMovimiento = () => typeof Element.prototype.animate === "function" && !quieto();

  /* ---------- entrada y cierre (los tiempos vienen de Portada.tsx y Cierre.tsx de la app) ---------- */
  const telon = document.querySelector(".telon");
  const marca = telon.querySelector(".ent-marca"), tienda = telon.querySelector(".ent-tienda"), nombre = telon.querySelector(".ent-nombre");
  const capas = [...telon.querySelectorAll(".capa")], piezas = n => telon.querySelectorAll(`[data-pieza=${n}]`);
  const ARMADA = { transform: "none", opacity: 1 };
  let anims = [], relojes = [], soltar = () => {};
  const ritmo = () => ({ rapido: .7, app: 1.35 })[raiz.dataset.stRitmo] || 1;
  const pon = (el, cuadros, delay, duration, easing = SALE, fill = "backwards") => {
    const r = ritmo();
    if (el) anims.push(el.animate(cuadros, { delay: delay * r, duration: duration * r, easing, fill }));
  };
  const luego = (f, ms) => relojes.push(setTimeout(f, ms));
  function quitarTelon() {
    soltar(); relojes.forEach(clearTimeout); relojes = [];
    anims.forEach(a => a.cancel()); anims = [];
    raiz.classList.remove("con-telon", "cerrando"); telon.classList.remove("vivo");
  }
  // Escucha el primer toque, tecla o rueda. Devuelve cómo dejar de escuchar.
  function alTocar(f, eventos) {
    eventos.forEach(e => addEventListener(e, f, { passive: true, capture: true }));
    return () => eventos.forEach(e => removeEventListener(e, f, { capture: true }));
  }
  // Cuánto mover y encoger la marca del centro para que caiga sobre la del encabezado.
  function alEncabezado() {
    const d = document.querySelector(".marca img").getBoundingClientRect(), m = marca.getBoundingClientRect(), t = tienda.getBoundingClientRect();
    const s = d.width / t.width;
    return `translate(${d.left - m.left}px, ${d.top - m.top - s * (t.top - m.top)}px) scale(${s})`;
  }
  const centrada = () => `translateX(${(marca.offsetWidth - tienda.getBoundingClientRect().width) / 2}px) scale(1.6)`;

  function entrada() {
    try { sessionStorage.setItem("st-entrada", "1"); } catch (e) {}
    const fuera = `translateY(${-(innerHeight + 120)}px)`, destino = alEncabezado(), sola = centrada();
    pon(piezas("pared")[0], [{ transform: "translateY(45%)", opacity: 0 }, ARMADA], 0, 380);
    piezas("toldo").forEach((p, i) => pon(p, [{ transform: "translateY(-90%)", opacity: 0 }, ARMADA], 110 + i * 50, 340));
    piezas("vano").forEach((p, i) => pon(p, [{ transform: "scale(.9)", opacity: 0 }, ARMADA], 300 + i * 40, 220));
    pon(piezas("caja")[0], [{ transform: "translateX(-70%)", opacity: 0 }, ARMADA], 420, 280);
    // La tienda empieza sola y grande en el centro; luego deja lugar al nombre.
    pon(tienda, [{ transform: sola }, { transform: "none" }], 560, 260, MUEVE);
    pon(nombre, [{ transform: "translateX(-14px)", opacity: 0 }, ARMADA], 700, 240);
    // Las ondas suben (primero la naranja) y destapan la página mientras la marca va a su sitio.
    capas.forEach((c, i) => pon(c, [{ transform: "none" }, { transform: fuera }], 900 + (3 - i) * 55, 640, HOJA, "both"));
    pon(marca, [{ transform: "none" }, { transform: destino }], 930, 700, MUEVE, "both");
    pon(document.querySelector(".toldo"), [{ transform: "translateY(-100%)" }, { transform: "none" }], 1150, 560, HOJA);
    pon(document.querySelector(".portada .pc"), [{ transform: "translateY(105%)" }, { transform: "none" }], 1220, 600, HOJA);
    pon(document.querySelector(".portada .cel"), [{ transform: "translateY(105%)" }, { transform: "none" }], 1300, 580, HOJA);
    telon.classList.add("vivo");
    luego(quitarTelon, 1890 * ritmo());
    let saltado = false;
    const dejar = alTocar(e => {
      if (saltado) return; saltado = true; dejar();
      anims.forEach(a => a.finish());
      // El toque que salta la entrada no debe pulsar lo que hay debajo (podría ser un botón de descarga).
      if (e.type === "pointerdown") {
        const tragar = x => { x.preventDefault(); x.stopImmediatePropagation(); };
        addEventListener("click", tragar, { capture: true, once: true });
        setTimeout(() => removeEventListener("click", tragar, { capture: true }), 600);
      }
      setTimeout(quitarTelon, 120);
    }, ["pointerdown", "keydown", "wheel", "touchmove", "scroll"]);
    soltar = dejar;
  }

  function salir(url) {
    if (raiz.classList.contains("cerrando")) return;
    let ido = false;
    const ir = () => { if (ido) return; ido = true; location.assign(url); };
    try { sessionStorage.removeItem("st-entrada"); } catch (e) {}
    // La navegación no depende de que la animación salga bien.
    setTimeout(ir, 890 * ritmo());
    try {
      quitarTelon();
      raiz.classList.add("con-telon", "cerrando");
      const fuera = `translateY(${-(innerHeight + 120)}px)`;
      // 1. Las ondas bajan y tapan la página.
      capas.forEach((c, i) => pon(c, [{ transform: fuera }, { transform: "none" }], i * 45, 400, HOJA, "both"));
      pon(marca, [{ transform: `translateY(${-innerHeight * .3}px)`, opacity: 0 }, ARMADA], 150, 300, HOJA, "both");
      // 2. Se va el nombre y la tienda vuelve al centro.
      pon(nombre, [ARMADA, { transform: "translateX(-14px)", opacity: 0 }], 460, 110, SALE, "forwards");
      pon(tienda, [{ transform: "none" }, { transform: centrada() }], 480, 170, MUEVE, "forwards");
      // 3. Se desarma en el orden contrario.
      pon(piezas("caja")[0], [ARMADA, { transform: "translateX(-70%)", opacity: 0 }], 610, 110, SALE, "forwards");
      piezas("vano").forEach((p, i) => pon(p, [ARMADA, { transform: "scale(.9)", opacity: 0 }], 690 - i * 20, 110, SALE, "forwards"));
      piezas("toldo").forEach((p, i) => pon(p, [ARMADA, { transform: "translateY(-90%)", opacity: 0 }], 650 + (4 - i) * 18, 140, SALE, "forwards"));
      pon(piezas("pared")[0], [ARMADA, { transform: "translateY(45%)", opacity: 0 }], 740, 130, SALE, "forwards");
      telon.classList.add("vivo");
      soltar = alTocar(ir, ["pointerdown", "keydown"]);
    } catch (e) { ir(); }
  }
  // Al volver con «atrás», la página sale de la memoria como se dejó: sin telón.
  addEventListener("pageshow", e => { if (e.persisted) quitarTelon(); });
  if (raiz.classList.contains("con-telon")) { try { entrada(); } catch (e) { quitarTelon(); } }

  // Solo al ir al portafolio: ni legales, ni descargas, ni pestañas nuevas.
  const haciaPortafolio = (a, e) => !a.hasAttribute("download") && a.target !== "_blank" && a.origin === location.origin
    && /^\/(index(\.html)?|proyectos(\.html)?)?$/.test(a.pathname) && !(e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey);

  /* ---------- capas que se abren encima (visor y menú): «atrás» del celular las cierra ---------- */
  let capa = null, volviendo = false, despues = null;
  if (history.state && history.state.stCapa) history.replaceState(null, "");
  function abrirCapa(cerrar) {
    capa = cerrar; raiz.classList.add("con-capa");
    history.pushState({ stCapa: 1 }, "");
  }
  // Cierra por botón, Esc o fondo: se deshace la entrada del historial y popstate hace el resto.
  function pedirCierre(luegoDe) {
    if (volviendo) return;
    despues = luegoDe || null;
    if (history.state && history.state.stCapa) { volviendo = true; history.back(); } else alVolver();
  }
  function alVolver() {
    volviendo = false;
    const c = capa, f = despues; capa = despues = null;
    if (c) c();
    // Después de cerrar: antes, el navegador repone la posición anterior y anula el salto.
    if (f) setTimeout(f, CIERRA + 40);
  }
  addEventListener("popstate", alVolver);
  function prepararDialogo(d) {
    d.addEventListener("cancel", e => { e.preventDefault(); pedirCierre(); });
    // Algunos navegadores cierran con un segundo Esc sin avisar antes.
    d.addEventListener("close", () => { if (capa && !d.open) pedirCierre(); });
    d.querySelector(".cerrar").addEventListener("click", () => pedirCierre());
  }

  /* ---------- menú del celular ---------- */
  const cajon = document.querySelector(".cajon"), botonMenu = document.querySelector(".menu-btn");
  const hojaMenu = cajon.querySelector(".hoja"), veloMenu = cajon.querySelector(".velo");
  let menuAnims = [];
  prepararDialogo(cajon);
  botonMenu.addEventListener("click", () => {
    if (cajon.open) cajon.close();
    cajon.showModal(); botonMenu.setAttribute("aria-expanded", "true");
    abrirCapa(cerrarMenu);
    if (conMovimiento()) menuAnims = [
      hojaMenu.animate([{ transform: "translateX(-100%)" }, { transform: "none" }], { duration: ABRE, easing: HOJA }),
      veloMenu.animate([{ opacity: 0 }, { opacity: 1 }], { duration: ABRE, easing: "ease" })];
  });
  function cerrarMenu() {
    raiz.classList.remove("con-capa"); botonMenu.setAttribute("aria-expanded", "false");
    const fin = () => { menuAnims.forEach(a => a.cancel()); menuAnims = []; if (cajon.open) cajon.close(); botonMenu.focus({ preventScroll: true }); };
    if (!conMovimiento()) return fin();
    // Si todavía se está abriendo, se devuelve desde donde va.
    if (menuAnims[0] && menuAnims[0].playState === "running") menuAnims.forEach(a => a.updatePlaybackRate(-ABRE / CIERRA));
    else menuAnims = [
      hojaMenu.animate([{ transform: "none" }, { transform: "translateX(-100%)" }], { duration: CIERRA, easing: HOJA, fill: "forwards" }),
      veloMenu.animate([{ opacity: 1 }, { opacity: 0 }], { duration: CIERRA, easing: "ease", fill: "forwards" })];
    menuAnims[0].onfinish = fin;
  }
  veloMenu.addEventListener("click", () => pedirCierre());
  cajon.querySelector("nav").addEventListener("click", e => {
    const a = e.target.closest("a"); if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault(); e.stopPropagation();
    const h = a.getAttribute("href");
    pedirCierre(() => {
      if (h[0] === "#") { if (location.hash === h) document.querySelector(h).scrollIntoView(); else location.hash = h; }
      else if (!preview) { if (raiz.dataset.stCierre !== "false" && conMovimiento()) salir(a.href); else location.assign(a.href); }
    });
  });

  /* ---------- visor: la captura o el video crecen desde su lugar y vuelven a él ---------- */
  const visor = document.createElement("dialog");
  visor.className = "visor";
  visor.innerHTML = '<div class="velo"></div><div class="visor-caja"></div><button class="cerrar" type="button" aria-label="Cerrar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>';
  document.body.append(visor);
  const caja = visor.querySelector(".visor-caja"), velo = visor.querySelector(".velo");
  prepararDialogo(visor);
  caja.addEventListener("click", e => { if (e.target === caja) pedirCierre(); });
  let vista = null; // {boton, origen(), medio, vuelo, anim, fondo}
  const cruce = (a, b) => ({ left: Math.max(a.left, b.left), top: Math.max(a.top, b.top), right: Math.min(a.right, b.right), bottom: Math.min(a.bottom, b.bottom) });
  // Dónde está la imagen entera (aunque su marco la recorte) y qué parte se ve.
  function enPagina(img, marco) {
    const c = img.getBoundingClientRect(), r = img.tagName === "IMG" ? img.width && img.getAttribute("width") / img.getAttribute("height") : 9 / 16;
    let w = c.width, h = w / r;
    if (h < c.height) { h = c.height; w = h * r; }
    const todo = { left: c.left - (w - c.width) / 2, top: c.top, width: w, height: h };
    return { todo, visible: cruce(c, marco.getBoundingClientRect()), radio: parseFloat(getComputedStyle(marco).borderRadius) || 0 };
  }
  // Cuadros del vuelo: escala pareja y recorte, para que nada se deforme.
  function cuadros(grande, chico) {
    const g = grande.getBoundingClientRect(), s = chico.todo.width / g.width, c = caja.getBoundingClientRect();
    const recorte = (v, x, y, k, radio) => `inset(${Math.max(0, v.top - y) / k}px ${Math.max(0, x + g.width * k - v.right) / k}px ${Math.max(0, y + g.height * k - v.bottom) / k}px ${Math.max(0, v.left - x) / k}px round ${radio / k}px)`;
    return [
      { transform: `translate(${chico.todo.left - g.left}px, ${chico.todo.top - g.top}px) scale(${s})`, clipPath: recorte(chico.visible, chico.todo.left, chico.todo.top, s, chico.radio) },
      { transform: "none", clipPath: recorte(cruce(g, c), g.left, g.top, 1, 10) }];
  }
  function volador(src, grande) {
    const g = grande.getBoundingClientRect(), i = new Image();
    i.src = src; i.alt = ""; i.className = "visor-vuelo";
    Object.assign(i.style, { left: g.left + "px", top: g.top + "px", width: g.width + "px", height: g.height + "px" });
    visor.append(i); return i;
  }
  function medida(ratio) {
    const W = innerWidth - 24, H = innerHeight - 100;
    // Captura de PC en un celular: alta para que se lea, y se desliza de lado.
    if (ratio > 1 && W < H * ratio * .8) { const h = Math.min(H, 460); return [h * ratio, h]; }
    const w = Math.min(W, H * ratio, ratio > 1 ? 1440 : ratio < .5 ? 520 : 560);
    return [w, w / ratio];
  }
  function abrirVisor(boton, fuente, marco, video) {
    if (visor.open) return;
    const ratio = video ? 9 / 16 : fuente.getAttribute("width") / fuente.getAttribute("height");
    const medio = document.createElement(video ? "video" : "img");
    const src = video ? video.getAttribute("poster") : fuente.currentSrc || fuente.src;
    if (video) Object.assign(medio, { src: video.getAttribute("src"), poster: src, controls: true, playsInline: true, preload: "none" });
    else Object.assign(medio, { src, alt: fuente.alt });
    if (video) medio.setAttribute("aria-label", video.getAttribute("aria-label"));
    const [w, h] = medida(ratio);
    medio.style.width = w + "px"; medio.style.height = h + "px";
    caja.replaceChildren(medio);
    visor.setAttribute("aria-label", video ? video.getAttribute("aria-label") : fuente.alt);
    const origen = () => enPagina(video ? video : fuente, marco);
    const chico = origen();
    videos.forEach(v => v.pause());
    visor.showModal(); caja.scrollLeft = 0; visor.querySelector(".cerrar").focus();
    abrirCapa(cerrarVisor);
    vista = { boton, origen, medio, src };
    // play() tiene que salir del mismo toque o el navegador lo bloquea.
    if (video) medio.play().catch(() => {});
    if (!conMovimiento()) return;
    caja.classList.add("volando");
    const v = vista;
    v.vuelo = volador(src, medio);
    v.anim = v.vuelo.animate(cuadros(medio, chico), { duration: ABRE, easing: HOJA, fill: "both" });
    v.fondo = velo.animate([{ opacity: 0 }, { opacity: 1 }], { duration: ABRE, easing: "ease", fill: "both" });
    v.anim.onfinish = () => { caja.classList.remove("volando"); v.vuelo.remove(); v.vuelo = null; };
  }
  function cerrarVisor() {
    const v = vista; if (!v) return;
    raiz.classList.remove("con-capa");
    if (v.medio.tagName === "VIDEO") v.medio.pause();
    const fin = () => {
      if (v.vuelo) v.vuelo.remove();
      if (v.fondo) v.fondo.cancel();
      if (v.medio.tagName === "VIDEO") { v.medio.removeAttribute("src"); v.medio.load(); }
      caja.classList.remove("volando"); caja.replaceChildren(); vista = null;
      if (visor.open) visor.close();
      v.boton.focus({ preventScroll: true });
    };
    if (!conMovimiento()) return fin();
    if (v.vuelo) { // aún se abría: se devuelve desde donde va
      v.anim.updatePlaybackRate(-ABRE / CIERRA); v.fondo.updatePlaybackRate(-ABRE / CIERRA);
    } else {
      const chico = v.origen();
      v.vuelo = volador(v.src, v.medio);
      v.anim = v.vuelo.animate(cuadros(v.medio, chico).reverse(), { duration: CIERRA, easing: HOJA, fill: "both" });
      caja.classList.add("volando");
      if (v.fondo) v.fondo.cancel();
      v.fondo = velo.animate([{ opacity: 1 }, { opacity: 0 }], { duration: CIERRA, easing: "ease", fill: "both" });
    }
    v.anim.onfinish = fin;
  }

  // Un botón sobre cada captura. Lo pone el script: sin él no hay botones que no hacen nada.
  const marcos = [...document.querySelectorAll(".portada .pantalla, .vista .pantalla")].map(marco => {
    const b = document.createElement("button");
    b.type = "button"; b.className = "ver-grande";
    const imagen = () => marco.querySelector("img.ver") || marco.querySelector("img");
    const rotular = () => b.setAttribute("aria-label", "Ver en grande: " + imagen().alt);
    b.addEventListener("click", () => abrirVisor(b, imagen(), marco));
    marco.append(b); rotular();
    return rotular;
  });

  /* ---------- videos ---------- */
  const videos = [...document.querySelectorAll(".reel video")];
  videos.forEach(v => {
    const b = v.parentElement.querySelector("button");
    v.controls = false; b.hidden = false;
    b.addEventListener("click", () => abrirVisor(b, null, v.parentElement, v));
  });

  /* ---------- Distribuidora o Pulpería ---------- */
  const tipo = document.querySelector(".tipo"), botones = [...tipo.querySelectorAll("button")], pantallas = [...document.querySelectorAll("[data-negocio]")];
  botones.forEach(b => b.addEventListener("click", () => {
    tipo.dataset.sel = b.dataset.tipo;
    botones.forEach(x => x.setAttribute("aria-pressed", String(x === b)));
    pantallas.forEach(i => { const si = i.dataset.negocio === b.dataset.tipo; i.classList.toggle("ver", si); i.setAttribute("aria-hidden", String(!si)); });
    marcos.forEach(f => f());
  }));

  /* ---------- preguntas: se abren y se cierran con movimiento, y se pueden interrumpir ---------- */
  document.addEventListener("click", e => {
    const s = e.target.closest(".preguntas summary"); if (!s || !conMovimiento()) return;
    e.preventDefault();
    const d = s.parentElement, desde = d.offsetHeight, abrir = !d.open || d.classList.contains("cerrando");
    if (d.anim) d.anim.cancel();
    d.open = true; d.classList.toggle("cerrando", !abrir);
    const borde = d.offsetHeight - d.clientHeight, hasta = abrir ? d.offsetHeight : s.offsetHeight + borde;
    d.anim = d.animate([{ height: desde + "px" }, { height: hasta + "px" }], { duration: abrir ? ABRE : CIERRA, easing: HOJA, fill: "forwards" });
    d.anim.onfinish = () => { d.open = abrir; d.classList.remove("cerrando"); d.anim.cancel(); d.anim = null; };
  });

  // Las flechas de «los dos conectados» se mueven cuando el dibujo entra en pantalla.
  const juntos = document.querySelector(".juntos");
  if (juntos && "IntersectionObserver" in window) {
    const ojo = new IntersectionObserver(es => { if (es[0].isIntersecting) { juntos.classList.add("visto"); ojo.disconnect(); } }, { threshold: .6 });
    ojo.observe(juntos.querySelector("svg"));
  }

  /* ---------- salida hacia el portafolio ---------- */
  document.addEventListener("click", e => {
    const a = e.target.closest("a[href]"); if (!a || e.defaultPrevented || !haciaPortafolio(a, e)) return;
    if (preview) return e.preventDefault(); // en la vista previa del panel no se sale de la página
    if (raiz.dataset.stCierre === "false" || !conMovimiento()) return;
    e.preventDefault(); salir(a.href);
  });

  /* ---------- vista previa del panel ---------- */
  if (preview) {
    const s = document.createElement("script");
    s.src = "js/surtinica-contenido.js";
    s.onload = () => {
      addEventListener("message", e => {
        // Solo del panel: la ventana que contiene esta página y del mismo sitio.
        if (e.source !== window.parent || e.origin !== location.origin || !e.data || e.data.type !== "portfolio-state") return;
        window.aplicarSurtinica(document, (e.data.state || {}).surtinica);
        marcos.forEach(f => f());
        if (e.data.animar && conMovimiento()) { quitarTelon(); scrollTo(0, 0); raiz.classList.add("con-telon"); setTimeout(() => { try { entrada(); } catch (x) { quitarTelon(); } }, 60); }
      });
      window.parent.postMessage({ type: "portfolio-ready" }, location.origin);
    };
    document.head.append(s);
  }

  // El HTML trae el enlace de una versión fija; si GitHub responde, se cambia por el de la última publicada.
  fetch("https://api.github.com/repos/slevenlio27/sgc-descargas/releases/latest", { headers: { Accept: "application/vnd.github+json" } })
    .then(r => r.ok ? r.json() : Promise.reject())
    .then(j => {
      const a = (j.assets || []).find(x => /^SGC_[\w.-]+_instalador\.exe$/.test(x.name)); if (!a) return;
      document.querySelectorAll("[data-windows]").forEach(e => { e.href = a.browser_download_url; });
      document.querySelectorAll("[data-version]").forEach(e => { e.textContent = String(j.tag_name).replace(/^v/, ""); });
    }).catch(() => {});

  // Cuenta las descargas de esta página junto con las de la ficha del proyecto «sgc», con la configuración del panel.
  // Igual que en js/app.js: una vez por navegador cada 10 minutos y sin frenar la descarga.
  const contenido = () => window.SITE ? Promise.resolve() : new Promise((ok, mal) => {
    const s = document.createElement("script"); s.src = "contenido.js"; s.onload = ok; s.onerror = mal; document.head.append(s);
  });
  // Sistema y tipo de equipo de quien descarga, para el desglose por día (sin IP ni datos de la persona).
  // El iPad se presenta como Mac; lo delata la pantalla táctil. Está repetido en js/app.js.
  const equipo = () => {
    const ua = navigator.userAgent || "", ipad = /iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
    const sistema = /Android/i.test(ua) ? "Android" : ipad || /iPhone|iPod/.test(ua) ? "iPhone/iPad" : /Windows/i.test(ua) ? "Windows" : /Macintosh/.test(ua) ? "Mac" : /CrOS/.test(ua) ? "Otro" : /Linux|X11/.test(ua) ? "Linux" : "Otro";
    const dispositivo = ipad || (sistema === "Android" && !/Mobile/i.test(ua)) ? "Tablet" : sistema === "Android" || sistema === "iPhone/iPad" ? "Celular" : sistema === "Otro" && !/CrOS/.test(ua) ? "Otro" : "PC";
    return { p_sistema: sistema, p_dispositivo: dispositivo };
  };
  document.addEventListener("click", e => {
    const a = e.target.closest('a[href*="/sgc-descargas/releases/"]'); if (!a) return;
    if (preview) return; // probar desde el panel no cuenta
    const k = "mx-ctr:sgc", ahora = Date.now();
    try { if (ahora - (+localStorage.getItem(k) || 0) < 6e5) return; localStorage.setItem(k, String(ahora)); } catch (x) {}
    contenido().then(() => {
      const d = window.SITE || {}, m = d.metrics || {}, p = (d.projects || []).find(x => x.key === "sgc");
      if (!p || p.downloadsSource !== "clicks" || m.downloads === false || !m.supabaseUrl || !m.supabaseKey) return;
      return fetch(m.supabaseUrl.replace(/\/+$/, "") + "/rest/v1/rpc/portafolio_sumar_descarga", { method: "POST", keepalive: true,
        headers: { apikey: m.supabaseKey, "Content-Type": "application/json" }, body: JSON.stringify({ p_proyecto: "sgc", ...equipo() }) });
    }).catch(() => {});
  });
})();
