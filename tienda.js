// Tienda: tarjetas, búsqueda, filtros, orden, enlaces y bolsa. Los productos viven en productos.js
(() => {
  const PRODUCTOS = window.PRODUCTOS;
  const $ = (s, r = document) => r.querySelector(s);
  const limpio = (t) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

  const SNACKS = ["Pretzel", "Almendra", "Arándano", "Avellana", "Fresa", "Granos de café", "Mango", "Nuez", "Nuez de la india", "Nuez macadamia", "Pasita", "Piña", "Tamarindo"];
  const COBERTURAS = ["Yogurt", "Chocolate", "Semi amargo", "Amargo", "Lácteo", "Chocolate blanco", "Blanco y café", "Blanco y matcha", "Sin azúcar", "Tipo trufa", "Enchilado"];
  const MOVIMIENTO = {
    "Arándano": "brincar", "Pasita": "brincar", "Granos de café": "brincar",
    "Fresa": "mecer", "Mango": "mecer", "Piña": "mecer", "Tamarindo": "deslizar",
    "Avellana": "rodar", "Nuez macadamia": "rodar",
  };
  const SECCIONES = ["Pretzel", "Yogurt griego", "Chocolate sin azúcar", "Chocolate", "Chocolate blanco", "Tipo trufa", "Matcha", "Enchilado"];
  let seccion = SECCIONES[0];
  const elegido = { snack: new Set(), cobertura: new Set() };
  let texto = "";

  // --- tarjetas ------------------------------------------------------------
  const rejilla = $("#rejilla");
  const tarjetas = PRODUCTOS.map((p, orden) => {
    const li = document.createElement("li");
    li.className = "producto";
    li.id = p.id;
    li.innerHTML = `
      <button type="button" class="arte" data-mov="${MOVIMIENTO[p.snack] || "agitar"}" aria-label="Ver de cerca: ${p.nombre}"></button>
      <p class="etiqueta-precio"><b class="precio">$${p.precio}</b> <span class="contenido">${p.contenido || ""}</span></p>
      <h2>${p.nombre}</h2>
      <button type="button" class="boton agregar" aria-label="Agregar ${p.nombre} a mi ticket">+ Agregar</button>`;
    return { p, li, orden, busca: limpio(`${p.nombre} ${p.snack} ${p.cobertura}`) };
  });
  const porId = new Map(tarjetas.map((t) => [t.p.id, t]));
  rejilla.append(...tarjetas.map((t) => t.li));

  // --- dibujos: se cargan al acercarse y se mueven poco a poco -------------
  const quieto = matchMedia("(prefers-reduced-motion: reduce)");
  const cargas = new Map();
  const cargar = (li) => {
    if (!cargas.has(li)) {
      cargas.set(li, fetch(`assets/dibujos/${li.id}.svg`)
        .then((r) => { if (!r.ok) throw new Error(r.status); return r.text(); })
        .then((svg) => {
          const arte = $(".arte", li);
          arte.innerHTML = svg;
          arte.firstElementChild.setAttribute("aria-hidden", "true");
        })
        .catch(() => cargas.delete(li)));   // sin dibujo se puede comprar igual
    }
    return cargas.get(li);
  };
  const fila = [];
  let activos = 0;
  const mover = (li) => {
    if (quieto.matches || li.classList.contains("vivo")) return false;
    li.classList.add("vivo");
    setTimeout(() => li.classList.remove("vivo"), 1400);
    return true;
  };
  const turno = () => {
    while (activos < 2 && fila.length) {
      const li = fila.shift();
      activos++;
      cargar(li).then(() => { mover(li); setTimeout(() => { activos--; turno(); }, 1400); });
    }
  };
  const cerca = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { cargar(e.target); cerca.unobserve(e.target); }
  }), { rootMargin: "600px" });
  const aLaVista = new IntersectionObserver((es) => es.forEach((e) => {
    const i = fila.indexOf(e.target);
    if (e.isIntersecting) { fila.push(e.target); aLaVista.unobserve(e.target); turno(); }
    else if (i >= 0) fila.splice(i, 1);
  }), { threshold: 0.7 });
  tarjetas.forEach((t) => { cerca.observe(t.li); aLaVista.observe(t.li); });
  rejilla.addEventListener("pointerover", (e) => {
    const arte = e.target.closest(".arte");
    if (arte && e.pointerType === "mouse" && !arte.contains(e.relatedTarget)) mover(arte.parentElement);
  });

  // --- búsqueda, filtros y orden -------------------------------------------
  const coincide = (t, filtros) => {
    if (texto && !texto.split(/\s+/).every((w) => t.busca.includes(w))) return false;
    return Object.entries(filtros).every(([k, v]) => !v.size || v.has(t.p[k]));
  };
  const crearFiltros = (clave, lista, caja) => lista.map((valor) => {
    const b = document.createElement("button");
    b.type = "button"; b.className = "filtro"; b.textContent = valor;
    b.setAttribute("aria-pressed", "false");
    b.onclick = () => {
      elegido[clave].has(valor) ? elegido[clave].delete(valor) : elegido[clave].add(valor);
      b.setAttribute("aria-pressed", elegido[clave].has(valor));
      aplicar();
    };
    $(caja).append(b);
    return { b, clave, valor };
  });
  const filtros = [...crearFiltros("snack", SNACKS, "#f-snack"), ...crearFiltros("cobertura", COBERTURAS, "#f-cobertura")];

  // Se ve una sección a la vez; al buscar o filtrar se revisa toda la tienda.
  const botones = SECCIONES.map((nombre) => {
    const b = document.createElement("button");
    b.type = "button"; b.className = "seccion"; b.textContent = nombre;
    b.onclick = () => irA(nombre);
    $("#secciones").append(b);
    return b;
  });
  const irA = (nombre) => {
    seccion = nombre;
    limpiar();
    if (rejilla.getBoundingClientRect().top < 0) $("#titulo-seccion").scrollIntoView();
  };

  function aplicar() {
    const buscando = Boolean(texto || elegido.snack.size || elegido.cobertura.size);
    let n = 0;
    tarjetas.forEach((t) => {
      const si = buscando ? coincide(t, elegido) : t.p.seccion === seccion;
      t.li.hidden = !si; if (si) n++;
    });
    botones.forEach((b) => b.setAttribute("aria-pressed", !buscando && b.textContent === seccion));
    $("#titulo-seccion").textContent = buscando ? "Resultados" : seccion;
    // se apaga lo que no daría ningún resultado junto con lo ya elegido
    filtros.forEach(({ b, clave, valor }) => {
      const prueba = { ...elegido, [clave]: new Set([valor]) };
      b.disabled = !elegido[clave].has(valor) && !tarjetas.some((t) => coincide(t, prueba));
    });
    const cuantos = elegido.snack.size + elegido.cobertura.size;
    $("#cuenta").textContent = `${n} ${n === 1 ? "producto" : "productos"}`;
    $("#abrir-filtros").textContent = cuantos ? `Filtros (${cuantos})` : "Filtros";
    $("#limpiar").hidden = !cuantos && !texto;
    $("#vacio").hidden = n > 0;
    $("#mostrador").hidden = !n;
  }
  const limpiar = () => {
    elegido.snack.clear(); elegido.cobertura.clear(); texto = ""; $("#buscar").value = "";
    filtros.forEach(({ b }) => b.setAttribute("aria-pressed", "false"));
    aplicar();
  };
  const subir = () => { if (rejilla.getBoundingClientRect().top < 0) $("#productos .barra").scrollIntoView(); };
  $("#buscar").addEventListener("input", (e) => { texto = limpio(e.target.value); aplicar(); subir(); });
  $("#limpiar").onclick = limpiar;
  $("#abrir-filtros").onclick = (e) => {
    const panel = $("#panel");
    panel.hidden = !panel.hidden;
    e.currentTarget.setAttribute("aria-expanded", !panel.hidden);
  };
  addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !$("#panel").hidden) { $("#abrir-filtros").click(); $("#abrir-filtros").focus(); }
  });
  $("#orden").onchange = (e) => {
    const signo = { menor: 1, mayor: -1 }[e.target.value] || 0;
    rejilla.append(...[...tarjetas].sort((a, b) => signo * (a.p.precio - b.p.precio) || a.orden - b.orden).map((t) => t.li));
  };

  // --- bolsa (se guarda al recargar) ---------------------------------------
  const CLAVE = "lfb-bolsa";
  const leer = () => {
    try {
      const b = JSON.parse(localStorage.getItem(CLAVE)) || {};
      return Object.fromEntries(Object.entries(b).filter(([id, n]) => porId.has(id) && Number.isInteger(n) && n > 0));
    } catch { return {}; }
  };
  let bolsa = leer();
  const pintarBolsa = () => dispatchEvent(new CustomEvent("bolsa"));
  addEventListener("storage", () => { bolsa = leer(); pintarBolsa(); });
  const poner = (id, n) => {
    if (n > 0) bolsa[id] = Math.min(99, n); else delete bolsa[id];
    try { localStorage.setItem(CLAVE, JSON.stringify(bolsa)); } catch { /* sigue en memoria */ }
    pintarBolsa();
  };

  let reloj;
  const avisar = (t) => {
    const a = $("#aviso");
    a.textContent = t; a.hidden = false;
    clearTimeout(reloj);
    reloj = setTimeout(() => { a.hidden = true; }, 2600);
  };

  const cantidad = (input) => Math.min(99, Math.max(1, parseInt(input.value, 10) || 1));

  const agregar = ({ p, li }, n) => {
    poner(p.id, (bolsa[p.id] || 0) + n);
    mover(li);
    dispatchEvent(new CustomEvent("agregado", { detail: li }));
    avisar(`Agregado: ${n} × ${p.nombre}`);
  };

  // --- ficha: el empaque de cerca ------------------------------------------
  const ficha = $("#ficha"), fichaArte = $("#ficha-arte"), fichaCantidad = $("#ficha-cantidad");
  let enFicha = null;
  const abrirFicha = (t) => {
    enFicha = t;
    const { p, li } = t;
    $("#ficha-nombre").textContent = p.nombre;
    $("#ficha-precio").textContent = `$${p.precio}`;
    $("#ficha-contenido").textContent = p.contenido || "";
    fichaCantidad.value = 1;
    fichaArte.textContent = "";
    fichaArte.dataset.mov = $(".arte", li).dataset.mov;
    ficha.classList.remove("vivo");
    ficha.showModal();
    ficha.append($("#aviso")); $("#aviso").hidden = true;
    cargar(li).then(() => {
      const svg = $(".arte svg", li);
      if (enFicha !== t || !svg) return;
      fichaArte.replaceChildren(svg.cloneNode(true));
      setTimeout(() => mover(ficha), 350);
    });
  };
  ficha.addEventListener("close", () => document.body.append($("#aviso")));
  $("#ficha-cerrar").onclick = () => ficha.close();
  ficha.addEventListener("click", (e) => {
    if (e.target === ficha) return ficha.close();   // toque fuera de la ficha
    const paso = e.target.closest("[data-paso]");
    if (paso) fichaCantidad.value = Math.min(99, Math.max(1, cantidad(fichaCantidad) + Number(paso.dataset.paso)));
    else if (e.target.closest("#ficha-arte")) mover(ficha);
  });
  fichaCantidad.onchange = () => { fichaCantidad.value = cantidad(fichaCantidad); };
  $("#ficha-agregar").onclick = () => {
    const n = cantidad(fichaCantidad);
    ficha.close();
    agregar(enFicha, n);
  };
  $("#ficha-compartir").onclick = async () => {
    const { p } = enFicha, url = `${location.origin}${location.pathname}?p=${p.id}`;
    try {
      if (navigator.share) await navigator.share({ title: `Love For Bites · ${p.nombre}`, url });
      else { await navigator.clipboard.writeText(url); avisar("Enlace copiado"); }
    } catch (err) {
      if (err.name !== "AbortError") prompt("Copia el enlace:", url);
    }
  };

  rejilla.addEventListener("click", (e) => {
    const boton = e.target.closest("button");
    if (!boton) return;
    const t = porId.get(boton.closest(".producto").id);
    boton.matches(".agregar") ? agregar(t, 1) : abrirFicha(t);
  });

  window.LFB = {
    bolsa: () => ({ ...bolsa }),
    producto: (id) => porId.get(id)?.p,
    orden: () => tarjetas.map((t) => t.p.id),
    poner, avisar, quieto,
  };
  aplicar();

  // enlace directo a un producto: ?p=id
  const directo = porId.get(new URLSearchParams(location.search).get("p"));
  if (directo) {
    seccion = directo.p.seccion;
    aplicar();
    directo.li.classList.add("marcado");
    const ir = () => directo.li.scrollIntoView({ block: "center", behavior: "instant" });
    ir();
    addEventListener("load", () => setTimeout(ir, 200));
  }
})();
