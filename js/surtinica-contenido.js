/* Llena /surtinica con lo que se edita en el panel (contenido.js, clave «surtinica»).
   Lo usan la vista previa del panel y tools/prerender.mjs. Todo entra como texto, nunca como HTML.
   Un dato vacío o ausente deja el texto original; data-st-base lo recuerda cuando ya se cambió. */
window.aplicarSurtinica = function (doc, datos) {
  "use strict";
  if (!datos || typeof datos !== "object") return;
  const leer = ruta => ruta.split(".").reduce((o, k) => o == null ? o : o[k], datos);
  const texto = v => typeof v === "string" && v.trim() ? v : "";
  function poner(el, marca, valor, actual, escribir) {
    const base = el.getAttribute(marca), nuevo = valor || (base !== null ? base : actual);
    if (nuevo === actual) return;
    escribir(nuevo);
    if (base === null) el.setAttribute(marca, actual);
    else if (nuevo === base) el.removeAttribute(marca);
  }
  const atributo = (el, nombre, valor) => { if (el) poner(el, "data-st-base-" + nombre, valor, el.getAttribute(nombre) || "", v => el.setAttribute(nombre, v)); };
  const escrito = (el, valor) => { if (el) poner(el, "data-st-base", valor, el.textContent, v => { el.textContent = v; }); };

  doc.querySelectorAll("[data-st]").forEach(el => escrito(el, texto(leer(el.getAttribute("data-st")))));

  // Listas de tamaño variable.
  const crear = (tag, t) => { const e = doc.createElement(tag); if (t !== undefined) e.textContent = t; return e; };
  const TIPOS = {
    td: {
      leer: li => ({ t: (li.querySelector("strong") || {}).textContent || "", d: [...li.childNodes].filter(n => n.nodeName !== "STRONG").map(n => n.textContent).join("") }),
      limpiar: x => ({ t: texto(x && x.t), d: texto(x && x.d) }), vale: x => x.t || x.d,
      pintar: x => { const li = crear("li"); li.append(crear("strong", x.t), x.d); return li; }
    },
    li: { leer: li => li.textContent, limpiar: texto, vale: x => x, pintar: x => crear("li", x) },
    qa: {
      leer: d => ({ q: d.querySelector("summary").textContent, a: d.querySelector("p").textContent }),
      limpiar: x => ({ q: texto(x && x.q), a: texto(x && x.a) }), vale: x => x.q,
      pintar: x => { const d = crear("details"), c = crear("div"); c.append(crear("p", x.a)); d.append(crear("summary", x.q), c); return d; }
    }
  };
  doc.querySelectorAll("[data-st-lista]").forEach(el => {
    const tipo = TIPOS[el.getAttribute("data-st-tipo")], dato = leer(el.getAttribute("data-st-lista"));
    const lista = Array.isArray(dato) ? dato.map(tipo.limpiar).filter(tipo.vale) : null;
    // Las preguntas vacías esconden la sección; las demás listas vacías dejan la original.
    const preguntas = el.getAttribute("data-st-tipo") === "qa";
    const valor = lista && (lista.length || preguntas) ? JSON.stringify(lista) : "";
    poner(el, "data-st-base", valor, JSON.stringify([...el.children].map(tipo.leer)), v => el.replaceChildren(...JSON.parse(v).map(tipo.pintar)));
    if (preguntas) el.closest("section").toggleAttribute("hidden", !el.children.length);
  });

  // El nombre de cada video también va en sus etiquetas para lectores de pantalla.
  doc.querySelectorAll(".reels figure").forEach(f => {
    const t = f.querySelector("figcaption strong").textContent;
    atributo(f.querySelector("video"), "aria-label", "Video: " + t);
    atributo(f.querySelector("button"), "aria-label", "Ver el video «" + t + "»");
  });

  const wa = doc.querySelector("[data-st-wa]");
  if (wa) {
    const m = texto(leer(wa.getAttribute("data-st-wa")));
    atributo(wa, "href", m && wa.getAttribute("href").split("?")[0] + "?text=" + encodeURIComponent(m));
  }

  // Ajustes que lee el script en línea antes del primer pintado.
  const anim = datos.anim || {}, html = doc.documentElement;
  ["entrada", "siempre", "cierre"].forEach(k => { if (typeof anim[k] === "boolean") html.setAttribute("data-st-" + k, String(anim[k])); });
  if (["rapido", "normal", "app"].includes(anim.ritmo)) html.setAttribute("data-st-ritmo", anim.ritmo);

  // Buscadores y redes.
  const titulo = texto(leer("seo.titulo")), desc = texto(leer("seo.descripcion"));
  escrito(doc.querySelector("title"), titulo);
  atributo(doc.querySelector('meta[property="og:title"]'), "content", titulo);
  atributo(doc.querySelector('meta[name="description"]'), "content", desc);
  atributo(doc.querySelector('meta[property="og:description"]'), "content", desc);
  const ld = doc.querySelector('script[type="application/ld+json"]');
  if (ld) {
    const o = JSON.parse(ld.textContent);
    poner(ld, "data-st-base", desc, o.description, v => { o.description = v; ld.textContent = JSON.stringify(o).replace(/</g, "\\u003c"); });
  }
};
