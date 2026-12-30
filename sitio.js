// Entrada, ruedas, secciones y formulario de contacto.
(() => {
  const { producto, orden, poner, bolsa, avisar, quieto } = window.LFB;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const pedirSvg = (id) => fetch(`assets/dibujos/${id}.svg`).then((r) => { if (!r.ok) throw new Error(r.status); return r.text(); });
  // empaque como imagen ligera, para los que solo se ven chicos
  const ligero = (id, caja) => Object.assign(new Image(360, 600), { src: `assets/dibujos/ligeros/${id}.webp`, alt: "", decoding: "async", onerror: () => caja.remove() });
  let copia = 0;
  const conIdsPropios = (s) => { const k = `s${++copia}-`; return s.replace(/\bid="/g, `id="${k}`).replace(/(url\(#|href="#)/g, `$1${k}`); };

  // antes de saltar a una sección se calcula toda la página, para caer en su lugar
  document.addEventListener("click", (e) => { if (e.target.closest('a[href^="#"]')) document.documentElement.classList.remove("lejos"); }, true);

  // --- menú ------------------------------------------------------------------
  const nav = $("#nav"), hamburguesa = $("#abrir-menu");
  const menu = (abrir) => {
    nav.classList.toggle("abierto", abrir);
    hamburguesa.setAttribute("aria-expanded", abrir);
    hamburguesa.textContent = abrir ? "Cerrar" : "Menú";
  };
  hamburguesa.onclick = () => menu(!nav.classList.contains("abierto"));
  $("#menu").addEventListener("click", (e) => { if (e.target.closest("a")) menu(false); });
  addEventListener("keydown", (e) => { if (e.key === "Escape" && nav.classList.contains("abierto")) { menu(false); hamburguesa.focus(); } });
  const enlaces = $$("#menu a");
  const activa = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    const id = e.target.id === "antojo" ? "productos" : e.target.id;
    enlaces.forEach((a) => a.toggleAttribute("aria-current", a.hash === `#${id}`));
    nav.classList.toggle("en-entrada", id === "inicio");
  }), { rootMargin: "-45% 0px -54% 0px" });
  $$("main > section").forEach((s) => activa.observe(s));

  // --- entrada ---------------------------------------------------------------
  const entrada = $("#inicio"), corazon = $("#corazon"), hueco = $("#hueco");
  const VISTA = { y: 380, ancho: 1918, alto: 1050 };
  pedirSvg("manos-corazon").then((s) => {
    $("#manos").innerHTML = s.replace(/viewBox="[^"]*"/, `viewBox="0 ${VISTA.y} ${VISTA.ancho} ${VISTA.alto}"`).replace(/<path /g, '<path pathLength="1" ')
      .replace('<g class="mano-izq" fill="#F3EBD8">', '$&<polygon class="manga" points="4,1062 4,1766 -1400,3050 -1400,1700"/>')
      .replace('<g class="mano-der" fill="#F3EBD8">', '$&<polygon class="manga" points="1914,1062 1914,1766 3318,3050 3318,1700"/>');
  }).catch(() => {});
  fetch("assets/dibujos/corazon.json").then((r) => r.json()).then((puntos) => {
    hueco.style.clipPath = `polygon(${puntos.map(([x, y]) => `${(x / VISTA.ancho * 100).toFixed(2)}% ${((y - VISTA.y) / VISTA.alto * 100).toFixed(2)}%`).join(",")})`;
  }).catch(() => { hueco.hidden = true; });
  const lluvia = [["nuez-con-chocolate-sin-azucar", 36, 45, -14], ["pretzel-con-yogurt-blanco", 45, 56, 5], ["fresa-enchilada", 55, 44, 15], ["almendra-con-chocolate-blanco-y-matcha", 39, 31, -6], ["pretzel-con-chocolate", 52, 29, 9], ["pina-enchilada", 46, 34, -3]];
  lluvia.forEach(([id, x, y, giro], i) => {
    const d = document.createElement("div");
    Object.assign(d.style, { left: `${x}%`, top: `${y}%`, rotate: `${giro}deg`, animationDelay: `${1.6 + i * .22}s` });
    hueco.append(d);
    d.append(ligero(id, d));
  });

  let pendiente = false;
  const crecer = () => {
    pendiente = false;
    if (quieto.matches) return;
    const curso = entrada.offsetHeight - innerHeight;
    const p = Math.min(1, Math.max(0, -entrada.getBoundingClientRect().top / (curso || 1)));
    const w = corazon.offsetWidth, h = corazon.offsetHeight;
    const tope = 1.5 * Math.max(innerWidth / (w * .3), innerHeight / (h * .4));
    const centro = corazon.offsetTop + h * .51;
    corazon.style.transform = `translateY(${p * (innerHeight / 2 - centro)}px) scale(${1 + p ** 2.2 * (tope - 1)})`;
    $$(".entrada-texto, .ver").forEach((el) => {
      const o = Math.max(0, 1 - p * 3);
      el.style.opacity = o;
      el.style.visibility = o ? "" : "hidden";
    });
    $(".palco").style.background = p > .97 ? "var(--crema)" : "";
  };
  addEventListener("scroll", () => { if (!pendiente) { pendiente = true; requestAnimationFrame(crecer); } }, { passive: true });
  addEventListener("resize", crecer);
  crecer();

  // --- arma tu antojo: snack, cobertura y listo ---------------------------------
  const PRODUCTOS = orden().map(producto);
  const snacks = [...new Set(PRODUCTOS.map((p) => p.snack))];
  const coberturas = [...new Set(PRODUCTOS.map((p) => p.cobertura))];
  const COLOR = { "Yogurt": "#fff6e6", "Chocolate": "#6b4226", "Semi amargo": "#543019", "Amargo": "#3b2112", "Lácteo": "#a06a43",
    "Chocolate blanco": "#f6e7c4", "Blanco y café": "#c9a46a", "Blanco y matcha": "#a3b565", "Sin azúcar": "#4a2a18", "Tipo trufa": "#7a4a30", "Enchilado": "#c8322b" };
  const buscar = (s, c) => PRODUCTOS.find((p) => p.snack === s && p.cobertura === c);
  // miniatura: lo que se ve por la ventana de su bolsa; el pretzel usa su dibujo
  const mini = (p) => `assets/dibujos/mini/${p.id}.${p.empaque === "vaso" ? "svg" : "webp"}`;
  const clara = (s) => (s === "Pretzel" ? buscar(s, "Lácteo") : null) || ["Yogurt", "Enchilado", "Chocolate blanco"].map((c) => buscar(s, c)).find(Boolean) || PRODUCTOS.find((p) => p.snack === s);
  let snack = null, actual = null;

  const resultado = $("#antojo-producto"), arte = $("#antojo-arte"), cantidad = $("#antojo-cantidad"), mezcla = $("#mezcla");
  const boton = (clase, html) => { const b = document.createElement("button"); b.type = "button"; b.className = clase; b.innerHTML = html; b.setAttribute("aria-pressed", "false"); return b; };
  const marcar = (grupo, valor) => $$("button", grupo).forEach((b) => b.setAttribute("aria-pressed", b.dataset.v === valor));

  const elegirCobertura = (c, animar = true) => {
    actual = buscar(snack, c);
    marcar($("#g-cob"), c);
    resultado.hidden = false;
    $("#antojo-nombre").textContent = actual.nombre;
    $("#antojo-precio").textContent = `$${actual.precio}`;
    $("#antojo-contenido").textContent = actual.contenido || "";
    cantidad.value = 1;
    // se sumerge el snack en el cuenco, sale cubierto y aparece su empaque
    mezcla.style.setProperty("--cob", COLOR[c]);
    $(".cae", mezcla).src = mini(clara(snack));
    $(".sale", mezcla).src = mini(actual);
    resultado.classList.remove("mezclando"); void resultado.offsetWidth;
    if (animar && !quieto.matches) resultado.classList.add("mezclando");
    const id = actual.id;
    arte.textContent = "";
    pedirSvg(id).then((s) => {
      if (actual.id !== id) return;
      arte.innerHTML = conIdsPropios(s);
      arte.firstElementChild.setAttribute("aria-hidden", "true");
      setTimeout(() => { arte.classList.add("vivo"); setTimeout(() => arte.classList.remove("vivo"), 1400); }, 1100);
    }).catch(() => {});
    if (animar) resultado.scrollIntoView({ block: "nearest", behavior: quieto.matches ? "auto" : "smooth" });
  };

  const elegirSnack = (s) => {
    snack = s;
    marcar($("#g-snack"), s);
    resultado.hidden = true;
    actual = null;
    const validas = coberturas.filter((c) => buscar(s, c));
    $("#pista-2").textContent = validas.length > 1 ? `${s}: ${validas.length} coberturas para elegir.` : `${s} viene así:`;
    $("#g-cob").replaceChildren(...validas.map((c) => {
      const b = boton("cuenco", `<i style="--cob:${COLOR[c]}"></i><span>${c}</span>`);
      b.dataset.v = c;
      b.onclick = () => elegirCobertura(c);
      return b;
    }));
  };

  $("#g-snack").append(...snacks.map((s) => {
    const b = boton("snack", `<img src="${mini(clara(s))}" alt="" loading="lazy" width="80" height="80"><span>${s}</span>`);
    b.dataset.v = s;
    b.onclick = () => { elegirSnack(s); $("#paso-2").scrollIntoView({ block: "nearest", behavior: quieto.matches ? "auto" : "smooth" }); };
    return b;
  }));

  const numero = () => Math.min(99, Math.max(1, parseInt(cantidad.value, 10) || 1));
  cantidad.onchange = () => { cantidad.value = numero(); };
  resultado.addEventListener("click", (e) => {
    const d = e.target.closest("[data-paso]");
    if (d) cantidad.value = Math.min(99, Math.max(1, numero() + Number(d.dataset.paso)));
  });
  $("#antojo-agregar").onclick = () => {
    if (!actual) return;
    const n = numero();
    poner(actual.id, (bolsa()[actual.id] || 0) + n);
    cantidad.value = 1;
    avisar(`Agregado: ${n} × ${actual.nombre}`);
    dispatchEvent(new CustomEvent("agregado", { detail: resultado }));
  };

  // --- secciones ---------------------------------------------------------------
  const alVerse = (els, hacer, umbral = .3) => {
    const o = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { hacer(e.target); o.unobserve(e.target); } }), { threshold: umbral });
    els.forEach((el) => o.observe(el));
  };
  // personajes entre secciones: entran caminando y al tocarlos brincan y dicen algo
  const FRASES = ["A little bite, a lot of love.", "Made for your cravings.", "Happiness comes in little bites.", "Your daily dose of something sweet.",
    "Good snacks, good moods.", "Life is better with a little treat.", "Sweet moments start here.", "Snack, smile, repeat."];
  let turno = 0;
  const decir = (caja) => { $(".globo", caja).textContent = FRASES[turno++ % FRASES.length]; };
  alVerse($$(".asoma"), (caja) => { caja.classList.add("llego"); decir(caja); }, .6);
  $$(".asoma .bicho").forEach((b) => {
    b.onclick = () => {
      const caja = b.parentElement;
      caja.classList.add("llego"); decir(caja);
      b.classList.remove("brinca"); void b.offsetWidth; b.classList.add("brinca");
    };
  });

  // la tienda física se surte cuando aparece
  const EN_REPISA = ["pretzel-con-chocolate", "nuez-con-chocolate", "fresa-enchilada", "almendra-con-chocolate-blanco-y-matcha", "pina-enchilada", "pretzel-con-yogurt-blanco"];
  alVerse([$("#vitrina")], (vitrina) => EN_REPISA.forEach((id, i) => {
    const b = document.createElement("span");
    b.style.animationDelay = `${i * .18}s`;
    b.addEventListener("pointerenter", () => { b.classList.remove("brinca"); void b.offsetWidth; b.classList.add("brinca"); });
    $$(".repisa", vitrina)[i < 3 ? 0 : 1].append(b);
    b.append(ligero(id, b));
  }), .3);
  alVerse($$(".puntos li"), (el) => el.classList.add("llego"), .7);

  // las frases corren solo si se puede mover; la copia es para que no se corte
  const pista = $(".pista");
  if (!quieto.matches) {
    $$("span", pista).forEach((s) => { const c = s.cloneNode(true); c.setAttribute("aria-hidden", "true"); pista.append(c); });
    pista.classList.add("corre");
  }
  // lo que está fuera de la pantalla no se anima
  const reposo = new IntersectionObserver((es) => es.forEach((e) => {
    $$(".paseo, .paseo i, .pista", e.target).forEach((a) => { a.style.animationPlayState = e.isIntersecting ? "" : "paused"; });
  }));
  [$("#sobre"), $(".franja")].forEach((el) => reposo.observe(el));

  // las cuatro manos vacían el bowl conforme se baja
  const bowl = $("#bowl");
  let piezas = [], esperando = false;
  const vaciar = () => {
    esperando = false;
    const r = bowl.getBoundingClientRect();
    const p = quieto.matches ? 0 : Math.min(1, Math.max(0, (innerHeight * .75 - r.top) / (innerHeight * .65)));
    piezas.forEach((el, i) => { el.style.opacity = i < Math.round(p * piezas.length) ? 0 : 1; });
  };
  alVerse([bowl], () => pedirSvg("bowl").then((s) => {
    bowl.innerHTML = s;
    const todas = $$(".pieza", bowl);
    piezas = todas.map((_, i) => todas[(i * 7) % todas.length]);   // se van salteadas
    addEventListener("scroll", () => { if (!esperando) { esperando = true; requestAnimationFrame(vaciar); } }, { passive: true });
    vaciar();
  }).catch(() => {}), 0);

  // --- formulario de contacto ----------------------------------------------------
  const S = window.SITE, form = $("#form"), estado = $("#f-estado"), campos = form.elements;
  $("#ano").textContent = new Date().getFullYear();
  const reglas = {
    nome: [(v) => v.length > 1, "tu nombre"],
    email: [(v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), "un correo válido"],
    telefone: [(v) => v.replace(/\D/g, "").length >= 10, "tu WhatsApp a 10 dígitos"],
    mensagem: [(v) => v.length > 1, "cómo podemos ayudar"],
  };
  const validar = (nombres) => {
    const faltan = nombres.filter((n) => {
      const mal = !reglas[n][0](campos[n].value.trim());
      campos[n].setAttribute("aria-invalid", mal);
      return mal;
    });
    estado.textContent = faltan.length ? `Falta: ${faltan.map((n) => reglas[n][1]).join(", ")}.` : "";
    if (faltan.length) campos[faltan[0]].focus();
    return !faltan.length;
  };
  $("#f-wa").onclick = () => {
    if (!validar(["nome", "mensagem"])) return;
    const v = (n) => campos[n].value.trim();
    const texto = ["¡Hola, Love For Bites!", `Soy ${v("nome")}.`, v("mensagem"),
      ...(v("email") ? [`Correo: ${v("email")}`] : []), ...(v("telefone") ? [`WhatsApp: ${v("telefone")}`] : [])].join("\n");
    const w = window.open(`https://wa.me/${S.whatsapp.numero}?text=${encodeURIComponent(texto)}`, "_blank");
    if (w) w.opener = null;
    else estado.textContent = "Tu navegador bloqueó la ventana. Escríbenos al 444 106 6659.";
  };
  form.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    if (campos._honey.value || !validar(["nome", "email", "telefone"])) return;
    const datos = Object.fromEntries(new FormData(form));
    delete datos._honey;
    const clave = S.contato.web3formsChave;
    const url = clave ? "https://api.web3forms.com/submit" : `https://formsubmit.co/ajax/${encodeURIComponent(S.contato.email)}`;
    const cuerpo = clave
      ? { access_key: clave, subject: S.contato.assunto, from_name: S.nome, ...datos }
      : { _subject: S.contato.assunto, _template: "table", _captcha: "false", ...datos };
    const boton = $('[type="submit"]', form);
    boton.disabled = true;
    estado.textContent = "Enviando…";
    try {
      const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(cuerpo) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || j.success === false || j.success === "false") throw new Error(j.message || r.status);
      form.reset();
      estado.textContent = "Recibimos su contacto. Pronto hablaremos con usted.";
    } catch (e) {
      console.warn("Fallo en el envío del formulario:", e);
      estado.textContent = "No fue posible enviar ahora. Contáctanos por WhatsApp.";
    } finally {
      boton.disabled = false;
    }
  });
})();
