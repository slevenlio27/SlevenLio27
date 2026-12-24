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
})();
