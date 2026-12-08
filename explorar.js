import { auth, db, collection, getDocs } from "./firebase-config.js";
import { esc, avatarMiniHtml } from "./utils.js";
import { estrellasHtml } from "./resenas.js";

function clave(texto) {
  return String(texto || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

function textoMedia(media) {
  return media.toFixed(1).replace(".", ",");
}

document.addEventListener("DOMContentLoaded", async () => {
  const contenedor = document.getElementById("cards-container");
  const suggestCard = document.getElementById("suggest-card");
  if (!contenedor) return;

  const inputBusqueda = document.getElementById("ex-search");
  const chipsBox = document.getElementById("ex-chips");
  const contador = document.getElementById("ex-count");

  const panel = document.createElement("div");
  panel.id = "skill-people";
  panel.className = "skill-people";
  panel.style.display = "none";
  contenedor.insertAdjacentElement("afterend", panel);

  let habilidades = [];
  let filtro = "todas";
  let seleccionada = null; // clave de la habilidad con el panel abierto

  /* ---------- Esqueletos de carga ---------- */
  function mostrarEsqueletos() {
    for (let i = 0; i < 8; i++) {
      const s = document.createElement("div");
      s.className = "ex-skel";
      s.setAttribute("aria-hidden", "true");
      contenedor.insertBefore(s, suggestCard);
    }
    if (contador) contador.textContent = "Cargando habilidades…";
  }
  function quitarEsqueletos() {
    contenedor.querySelectorAll(".ex-skel").forEach((s) => s.remove());
  }

  /* ---------- Panel de personas ---------- */
  function cerrarPanel() {
    panel.style.display = "none";
    panel.innerHTML = "";
    seleccionada = null;
    document.querySelectorAll(".card.selected").forEach((c) => c.classList.remove("selected"));
  }

  function abrirPanel(item, personas, tarjeta) {
    document.querySelectorAll(".card.selected").forEach((c) => c.classList.remove("selected"));
    tarjeta.classList.add("selected");
    seleccionada = item.clave;

    const miUid = auth.currentUser ? auth.currentUser.uid : null;
    const ordenadas = [...personas].sort((a, b) =>
      (b.media - a.media) || (b.total - a.total) || a.nombre.localeCompare(b.nombre, "es")
    );

    const filas = ordenadas.map((p) => {
      const esYo = p.uid === miUid;
      const enlace = esYo ? "perfil.html" : "perfil-publico.html?uid=" + encodeURIComponent(p.uid);
      const valoracion = p.total
        ? `${estrellasHtml(p.media)} <strong>${textoMedia(p.media)}</strong> (${p.total})`
        : `<span class="person-norating">Sin reseñas todavía</span>`;
      const bioRecortada = p.bio.length > 110 ? p.bio.slice(0, 110) + "…" : p.bio;

      return `
        <a class="person-item" href="${enlace}">
          ${avatarMiniHtml(p.nombre, p.foto)}
          <div class="person-body">
            <div class="person-name"><strong>${esc(p.nombre)}</strong>${esYo ? ' <span class="person-me">(tú)</span>' : ""}</div>
            <div class="person-rating">${valoracion}</div>
            ${bioRecortada ? `<div class="person-bio">${esc(bioRecortada)}</div>` : ""}
          </div>
          <span class="person-arrow">→</span>
        </a>
      `;
    }).join("");

    const titulo = personas.length === 1 ? "1 persona ofrece" : personas.length + " personas ofrecen";

    panel.innerHTML = `
      <div class="skill-people-header">
        <h3>${titulo} «${esc(item.nombre)}»</h3>
        <button type="button" class="skill-people-close" aria-label="Cerrar">✕</button>
      </div>
      <div class="skill-people-list">${filas}</div>
    `;
    panel.style.display = "block";
    panel.querySelector(".skill-people-close").addEventListener("click", cerrarPanel);
    panel.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  /* ---------- Filtrado ---------- */
  function pasaFiltro(item) {
    const personas = Array.from(item.personas.values());
    if (filtro === "varias") return personas.length > 1;
    if (filtro === "resenas") return personas.some((p) => p.total > 0);
    return true;
  }

  function pasaBusqueda(item, q) {
    if (!q) return true;
    if (clave(item.nombre).includes(q)) return true;
    // también busca por el nombre de las personas que la ofrecen
    return Array.from(item.personas.values()).some((p) => clave(p.nombre).includes(q));
  }

  /* ---------- Pintado de tarjetas ---------- */
  function pintar() {
    const q = clave(inputBusqueda ? inputBusqueda.value : "");
    const visibles = habilidades.filter((h) => pasaFiltro(h) && pasaBusqueda(h, q));

    contenedor.querySelectorAll(".card:not(.card-suggest), .ex-empty").forEach((n) => n.remove());

    if (seleccionada && !visibles.some((h) => h.clave === seleccionada)) cerrarPanel();

    if (contador) {
      contador.textContent = visibles.length === habilidades.length
        ? (habilidades.length === 1 ? "1 habilidad" : habilidades.length + " habilidades")
        : visibles.length + " de " + habilidades.length + " habilidades";
    }

    if (visibles.length === 0) {
      const vacio = document.createElement("div");
      vacio.className = "ex-empty";
      const buscado = inputBusqueda && inputBusqueda.value.trim();
      vacio.innerHTML = `
        <h3>${buscado ? "No encontramos «" + esc(buscado) + "»" : "No hay habilidades con este filtro"}</h3>
        <p>Prueba con otra palabra o quita el filtro. ¿Echas en falta algo?
        <a href="sugerir-habilidad.html">Sugiere una habilidad</a>.</p>
      `;
      contenedor.insertBefore(vacio, suggestCard);
      return;
    }

    visibles.forEach((item, i) => {
      const personas = Array.from(item.personas.values());
      const tarjeta = document.createElement("div");
      tarjeta.className = "card ex-card" + (item.clave === seleccionada ? " selected" : "");
      tarjeta.style.setProperty("--i", Math.min(i, 14));
      tarjeta.setAttribute("role", "button");
      tarjeta.tabIndex = 0;
      tarjeta.style.cursor = "pointer";
      tarjeta.innerHTML = `<span class="card-icon">✨</span>${esc(item.nombre)}` +
        (personas.length > 1 ? `<span class="card-count">${personas.length}</span>` : "");

      tarjeta.addEventListener("click", () => abrirPanel(item, personas, tarjeta));
      tarjeta.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          abrirPanel(item, personas, tarjeta);
        }
      });

      contenedor.insertBefore(tarjeta, suggestCard);
    });
  }

  /* ---------- Chips ---------- */
  function pintarChips() {
    if (!chipsBox) return;
    const total = habilidades.length;
    const varias = habilidades.filter((h) => h.personas.size > 1).length;
    const conResenas = habilidades.filter((h) => Array.from(h.personas.values()).some((p) => p.total > 0)).length;
    const defs = [
      ["todas", "Todas", total],
      ["varias", "Con varias personas", varias],
      ["resenas", "Con reseñas", conResenas]
    ];
    chipsBox.innerHTML = defs.map(([id, texto, n]) =>
      `<button type="button" class="ex-chip${id === filtro ? " is-on" : ""}" data-f="${id}" aria-pressed="${id === filtro}">${texto} <span>${n}</span></button>`
    ).join("");
    chipsBox.querySelectorAll(".ex-chip").forEach((b) => b.addEventListener("click", () => {
      filtro = b.dataset.f;
      pintarChips();
      pintar();
    }));
  }

  if (inputBusqueda) inputBusqueda.addEventListener("input", pintar);

  /* ---------- Carga de datos ---------- */
  mostrarEsqueletos();
  try {
    const [perfilesSnap, resenasSnap] = await Promise.all([
      getDocs(collection(db, "perfiles")),
      getDocs(collection(db, "resenas")).catch(() => null)
    ]);

    const valoraciones = {};
    if (resenasSnap) {
      resenasSnap.forEach((d) => {
        const r = d.data();
        if (!valoraciones[r.profesorId]) valoraciones[r.profesorId] = { suma: 0, total: 0 };
        valoraciones[r.profesorId].suma += Number(r.estrellas) || 0;
        valoraciones[r.profesorId].total += 1;
      });
    }

    const mapa = {};
    perfilesSnap.forEach((docSnap) => {
      const datos = docSnap.data();
      const uid = docSnap.id;
      (datos.habilidadesOfrezco || []).forEach((h) => {
        const k = clave(h);
        if (!k) return;
        if (!mapa[k]) mapa[k] = { clave: k, nombre: String(h).trim(), personas: new Map() };
        if (!mapa[k].personas.has(uid)) {
          const v = valoraciones[uid];
          mapa[k].personas.set(uid, {
            uid: uid,
            nombre: datos.nombre || "Usuario",
            foto: datos.foto || "",
            bio: String(datos.bio || ""),
            media: v ? v.suma / v.total : 0,
            total: v ? v.total : 0
          });
        }
      });
    });

    habilidades = Object.values(mapa).sort((a, b) =>
      (b.personas.size - a.personas.size) || a.nombre.localeCompare(b.nombre, "es")
    );

    quitarEsqueletos();

    if (habilidades.length === 0) {
      if (contador) contador.textContent = "";
      const vacio = document.createElement("p");
      vacio.className = "empty-msg";
      vacio.textContent = "Todavía no hay habilidades añadidas por usuarios. ¡Sé el primero desde tu perfil!";
      contenedor.insertBefore(vacio, suggestCard);
      return;
    }

    pintarChips();
    pintar();
  } catch (error) {
    console.error("Error cargando habilidades:", error);
    quitarEsqueletos();
    if (contador) contador.textContent = "";
    const fallo = document.createElement("p");
    fallo.className = "empty-msg";
    fallo.textContent = "No se han podido cargar las habilidades. Revisa tu conexión y recarga la página.";
    contenedor.insertBefore(fallo, suggestCard);
  }
});