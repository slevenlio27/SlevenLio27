/* Página de SurtiNica: cambia el negocio de las dos pantallas, reproduce los videos y apunta a la última versión. */
(() => {
  "use strict";
  const botones = [...document.querySelectorAll(".tipo button")], pantallas = [...document.querySelectorAll("[data-negocio]")];
  botones.forEach(b => b.addEventListener("click", () => {
    botones.forEach(x => x.setAttribute("aria-pressed", String(x === b)));
    pantallas.forEach(i => { const si = i.dataset.negocio === b.dataset.tipo; i.classList.toggle("ver", si); i.setAttribute("aria-hidden", String(!si)); });
  }));

  const videos = [...document.querySelectorAll(".reel video")];
  videos.forEach(v => {
    const b = v.parentElement.querySelector("button");
    v.controls = false; b.hidden = false;
    b.addEventListener("click", () => { v.play().catch(() => { v.controls = true; b.hidden = true; }); });
    v.addEventListener("play", () => {
      const tenia = document.activeElement === b;
      videos.forEach(o => { if (o !== v) o.pause(); });
      v.controls = true; b.hidden = true; if (tenia) v.focus();
    });
    v.addEventListener("ended", () => { v.controls = false; b.hidden = false; v.load(); });
  });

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
