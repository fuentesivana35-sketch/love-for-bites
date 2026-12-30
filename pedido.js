// Ticket, datos de entrega y mensaje de WhatsApp.
// Nombre, código postal y fecha viven solo en el formulario: nunca se guardan.
(() => {
  const { bolsa, producto, orden, poner, avisar, quieto } = window.LFB;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const TELEFONO = "524441066659";
  const dinero = (n) => `$${n}`;
  const renglones = () => {
    const b = bolsa();
    return orden().filter((id) => b[id]).map((id) => {
      const p = producto(id);
      return { p, n: b[id], subtotal: b[id] * p.precio };
    });
  };
  const suma = (r) => r.reduce((a, x) => a + x.subtotal, 0);
  const piezas = (r) => r.reduce((a, x) => a + x.n, 0);

  // --- el empaque vuela hasta "Mi ticket" ----------------------------------
  const boton = $("#mibolsa");
  const saltar = () => {
    if (quieto.matches) return;
    boton.classList.remove("salta"); void boton.offsetWidth; boton.classList.add("salta");
  };
  addEventListener("agregado", ({ detail: li }) => {
    const arte = $(".arte", li), origen = arte.querySelector("svg");
    if (quieto.matches || !origen || !arte.animate) return saltar();
    if (li.matches(".producto")) return caer(arte, origen);
    const a = arte.getBoundingClientRect(), b = boton.getBoundingClientRect();
    const ancho = Math.min(a.width, 120), alto = ancho / 0.6;
    const v = document.createElement("div");
    v.className = "viajero";
    Object.assign(v.style, { left: `${a.left + (a.width - ancho) / 2}px`, top: `${a.top + (a.height - alto) / 2}px`, width: `${ancho}px`, height: `${alto}px` });
    v.append(origen.cloneNode(true));
    document.body.append(v);
    const r = v.getBoundingClientRect();
    const dx = b.left + b.width / 2 - (r.left + r.width / 2), dy = b.top + b.height / 2 - (r.top + r.height / 2);
    v.animate([
      { transform: "none" },
      { transform: `translate(${dx * .35}px,${Math.min(dy * .5, 0) - 110}px) rotate(-14deg) scale(.85)`, offset: .4 },
      { transform: `translate(${dx}px,${dy}px) rotate(20deg) scale(.1)`, opacity: .4 },
    ], { duration: 800, easing: "ease-in-out" }).onfinish = () => { v.remove(); saltar(); };
  });

  // En la vitrina el empaque se inclina, cae a la charola y de ahí sale al ticket.
  function caer(arte, origen) {
    const a = arte.getBoundingClientRect(), boca = $("#charola .boca").getBoundingClientRect();
    const alto = a.height, ancho = Math.min(a.width, alto * 0.6);
    const x = a.left + (a.width - ancho) / 2;
    const volador = () => {
      const v = document.createElement("div");
      v.className = "viajero";
      Object.assign(v.style, { left: `${x}px`, top: `${a.top}px`, width: `${ancho}px`, height: `${alto}px` });
      v.append(origen.cloneNode(true));
      document.body.append(v);
      return v;
    };
    const dx = boca.left + boca.width / 2 - (x + ancho / 2), dy = boca.top + boca.height / 2 - (a.top + alto / 2);
    const chico = 64 / alto, v = volador();
    // en la repisa queda el hueco y enseguida se surte otro
    arte.classList.remove("repone"); void arte.offsetWidth; arte.classList.add("repone");
    v.animate([
      { transform: "none" },
      { transform: "translateY(10px) scale(1.06) rotate(9deg)", offset: .18, easing: "cubic-bezier(.5,0,1,.6)" },
      { transform: `translate(${dx}px,${dy}px) scale(${chico}) rotate(75deg)`, offset: .68, easing: "ease-out" },
      { transform: `translate(${dx}px,${dy - 26}px) scale(${chico}) rotate(100deg)`, offset: .84, easing: "ease-in" },
      { transform: `translate(${dx}px,${dy}px) scale(${chico}) rotate(90deg)` },
    ], { duration: 850, fill: "forwards" }).onfinish = () => {
      const charola = $("#charola");
      charola.classList.remove("recibe"); void charola.offsetWidth; charola.classList.add("recibe");
      const b = boton.getBoundingClientRect();
      const bx = b.left + b.width / 2 - (x + ancho / 2), by = b.top + b.height / 2 - (a.top + alto / 2);
      v.animate([
        { transform: `translate(${dx}px,${dy}px) scale(${chico}) rotate(90deg)` },
        { transform: `translate(${(dx + bx) / 2}px,${(dy + by) / 2 - 60}px) scale(${chico * 1.3}) rotate(230deg)`, offset: .5 },
        { transform: `translate(${bx}px,${by}px) scale(${chico * .35}) rotate(360deg)`, opacity: .5 },
      ], { duration: 520, delay: 220, easing: "ease-in-out", fill: "forwards" }).onfinish = () => { v.remove(); saltar(); };
    };
  }

  // --- el ticket ------------------------------------------------------------
  const dialogo = $("#pedido");
  let vista = "bolsa", enviado = false;
  const TITULOS = { bolsa: "Tu ticket", datos: "Tus datos", etiqueta: "Tu ticket" };
  const ir = (v) => {
    vista = v;
    Object.keys(TITULOS).forEach((k) => { $(`#v-${k}`).hidden = k !== v; });
    $("#pedido-titulo").textContent = TITULOS[v];
    dialogo.scrollTop = 0;
    if (v === "bolsa") pintarBolsa();
  };
  const escapar = (t) => t.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
  const fila = (a, b, c = "") => `<p class="tk-dato ${c}"><span>${a}</span><strong>${b}</strong></p>`;

  // d = datos de entrega; sin ellos el ticket se puede editar
  const armarTicket = (r, d) => `
    <header class="tk-cabeza"><i role="img" aria-label="Love For Bites"></i>
      <p>Something sweet, something lovely.<br>@loveforbites_ · 444 106 6659</p></header>
    <img class="tk-sticker" src="assets/dibujos/s-amigas.svg" alt="">
    ${d ? `<p class="tk-para" id="para">¡para ${escapar(d.nombre)}!</p>` : ""}
    ${r.length ? `<ul class="tk-lista" id="${d ? "lista-final" : "lista"}">${r.map(({ p, n, subtotal }) => d
      ? `<li><span>${n} × ${p.nombre} <small>${p.contenido || ""}</small></span><strong>${dinero(subtotal)}</strong></li>`
      : `<li data-id="${p.id}"><span>${p.nombre} <small>${p.contenido || ""}</small></span><strong>${dinero(subtotal)}</strong>
          <span class="tk-cantidad">
            <button type="button" data-d="-1" aria-label="Uno menos de ${p.nombre}">−</button><b>${n}</b>
            <button type="button" data-d="1" aria-label="Uno más de ${p.nombre}">+</button>
          </span>
          <button type="button" class="tk-quitar" data-quitar aria-label="Eliminar ${p.nombre}">Eliminar</button></li>`).join("")}</ul>`
      : '<p class="tk-vacio">Tu ticket está vacío.<br>Agrega tu primer antojo.</p>'}
    <div class="tk-total"><span>Here’s a sweet surprise.</span>
      <strong>${d && d.cp ? "Total de productos" : "Total"}: <em id="${d ? "total-final" : "total"}">${dinero(suma(r))}</em></strong></div>
    ${d ? `<div class="tk-entrega">${d.cp ? fila("Envío", "por cotizar") : ""}${fila("Entrega", d.lugar)}${d.cp ? fila("Código postal", d.cp) : ""}${fila("Fecha", d.fecha)}</div>` : ""}`;

  const imprimir = (el) => {
    if (quieto.matches) return;
    el.classList.remove("imprime"); void el.offsetWidth; el.classList.add("imprime");
  };
  function pintarBolsa() {
    const r = renglones(), n = piezas(r);
    $("#piezas").textContent = n;
    boton.setAttribute("aria-label", `Abrir mi ticket: ${n} ${n === 1 ? "pieza" : "piezas"}`);
    if (!dialogo.open) return;
    $("#preparar").disabled = !n;
    $("#ticket").innerHTML = armarTicket(r);
  }
  addEventListener("bolsa", () => {
    pintarBolsa();
    if (vista === "etiqueta" && dialogo.open) renglones().length ? pintarEtiqueta() : ir("bolsa");
  });

  $("#ticket").addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    const id = b.closest("li").dataset.id, d = b.dataset.d;
    poner(id, b.hasAttribute("data-quitar") ? 0 : bolsa()[id] + Number(d));
    // el foco no se pierde al redibujar
    ($(`#lista li[data-id="${id}"] [data-d="${d}"]`) || $("#lista button") || $("#cerrar")).focus();
  });
  const avisarDentro = (t) => { dialogo.append($("#aviso")); avisar(t); };

  boton.onclick = () => { dialogo.showModal(); dialogo.append($("#aviso")); $("#aviso").hidden = true; ir("bolsa"); imprimir($("#ticket")); };
  $("#cerrar").onclick = () => dialogo.close();
  dialogo.addEventListener("close", () => {
    document.body.append($("#aviso"));
    if (enviado) { formulario.reset(); revisarEnvio(); enviado = false; $("#listo").hidden = true; }
  });
  dialogo.addEventListener("click", (e) => { const b = e.target.closest("[data-ir]"); if (b) ir(b.dataset.ir); });
  $("#preparar").onclick = () => { ir("datos"); $("#d-nombre").focus(); };

  // --- datos ----------------------------------------------------------------
  const formulario = $("#v-datos"), nombre = $("#d-nombre"), cp = $("#d-cp"), fecha = $("#d-fecha");
  const lugar = () => $('input[name="lugar"]:checked', formulario)?.value || "";
  const conEnvio = () => lugar() === "Envío personalizado";
  const hoy = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
  const revisarEnvio = () => { $("#campo-cp").hidden = !conEnvio(); };
  const marcar = (campo, id, mensaje) => {
    $(id).textContent = mensaje;
    campo?.setAttribute("aria-invalid", Boolean(mensaje));
    return !mensaje;
  };
  const revisar = {
    nombre: () => marcar(nombre, "#e-nombre", nombre.value.trim() ? "" : "Escribe a nombre de quién queda."),
    lugar: () => marcar(null, "#e-lugar", lugar() ? "" : "Elige dónde lo recoges."),
    cp: () => marcar(cp, "#e-cp", !conEnvio() || /^\d{5}$/.test(cp.value.trim()) ? "" : "El código postal son 5 números."),
    fecha: () => marcar(fecha, "#e-fecha", !fecha.value ? "Elige una fecha." : fecha.value < hoy() ? "Esa fecha ya pasó, elige otra." : ""),
  };
  formulario.addEventListener("input", (e) => {
    revisarEnvio();
    const k = e.target.name === "lugar" ? "lugar" : e.target.id.slice(2);
    if ($(`#e-${k}`)?.textContent) revisar[k]();
  });
  fecha.addEventListener("focus", () => { fecha.min = hoy(); });
  formulario.addEventListener("submit", (e) => {
    e.preventDefault();
    fecha.min = hoy();
    const bien = Object.values(revisar).map((f) => f()).every(Boolean);
    if (!bien) {
      const primero = $('[aria-invalid="true"]', formulario) || $('input[name="lugar"]', formulario);
      primero.focus();
      return;
    }
    enviado = false; $("#listo").hidden = true;
    ir("etiqueta");
    pintarEtiqueta();
    imprimir($("#ticket-final"));
  });

  // --- ticket con los datos ------------------------------------------------
  const datos = () => ({
    nombre: nombre.value.trim().replace(/\s+/g, " "),
    lugar: lugar(),
    cp: conEnvio() ? cp.value.trim() : "",
    fecha: new Date(`${fecha.value}T12:00:00`).toLocaleDateString("es-MX", { day: "numeric", month: "long", year: "numeric" }),
  });
  function pintarEtiqueta() {
    $("#ticket-final").innerHTML = armarTicket(renglones(), datos());
    $("#abrir-wa").href = enlace();
  }

  // --- mensaje y envío ------------------------------------------------------
  const mensaje = () => {
    const d = datos(), r = renglones();
    return [
      "¡Hola, Love For Bites! Quiero hacer este pedido:",
      `A nombre de: ${d.nombre}`,
      ...r.map(({ p, n, subtotal }) => `${n} × ${p.nombre}${p.contenido ? ` (${p.contenido})` : ""} - ${dinero(subtotal)}`),
      `Total de productos: ${dinero(suma(r))}`,
      `Entrega: ${d.lugar}`,
      ...(d.cp ? [`Código postal: ${d.cp}`, "Envío: por cotizar"] : []),
      `Fecha que lo necesito: ${d.fecha}`,
    ].join("\n");
  };
  const enlace = () => `https://wa.me/${TELEFONO}?text=${encodeURIComponent(mensaje())}`;
  let enviando = false;
  const enviar = () => {
    if (enviando) return;
    if (!revisar.fecha()) { ir("datos"); fecha.focus(); return; }
    enviando = true;
    const url = enlace(), escena = $("#despedida");
    const abrir = () => {
      const w = window.open(url, "_blank");   // si el navegador lo bloquea quedan los botones de abajo
      if (w) w.opener = null;
      $("#abrir-wa").href = url;
      $("#listo").hidden = false;
      $("#listo").scrollIntoView({ block: "nearest" });
      enviado = true; enviando = false;
    };
    if (quieto.matches) return abrir();
    escena.hidden = false;
    escena.classList.remove("sale"); void escena.offsetWidth; escena.classList.add("sale");
    escena.scrollIntoView({ block: "nearest" });
    setTimeout(() => { escena.hidden = true; abrir(); }, 1200);
  };
  $("#enviar").onclick = enviar;

  $("#copiar").onclick = async () => {
    try { await navigator.clipboard.writeText(mensaje()); avisarDentro("Pedido copiado"); }
    catch { prompt("Copia tu pedido:", mensaje()); }
  };

  // --- ticket como imagen ---------------------------------------------------
  const imagen = (src) => new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = mal; i.src = src; });
  $("#guardar").onclick = async () => {
    const d = datos(), r = renglones();
    await Promise.all(["400 40px Caprasimo", "600 22px Mali", "700 22px Nunito"].map((f) => document.fonts.load(f)));
    const [logo, amigas] = await Promise.all([imagen("assets/dibujos/logo-horizontal.svg"), imagen("assets/dibujos/s-amigas.svg")]);
    const c = document.createElement("canvas"), x = c.getContext("2d");
    const partir = (t, ancho) => t.split(" ").reduce((l, w) => {
      const prueba = l.length ? `${l.at(-1)} ${w}` : w;
      if (l.length && x.measureText(prueba).width <= ancho) l[l.length - 1] = prueba; else l.push(w);
      return l;
    }, []);
    x.font = "400 44px Caprasimo";
    const titulo = partir(`¡para ${d.nombre}!`, 600);
    x.font = "600 23px Mali";
    const filas = r.map((q) => partir(`${q.n} × ${q.p.nombre}${q.p.contenido ? ` (${q.p.contenido})` : ""}`, 450));
    const altos = filas.map((f) => f.length * 30 + 14);
    const altoLogo = logo.height * 280 / logo.width, altoDibujo = amigas.height * 350 / amigas.width;
    c.width = 720;
    c.height = Math.ceil(altoLogo + altoDibujo + titulo.length * 52 + altos.reduce((a, b) => a + b, 0) + (d.cp ? 3 : 1) * 36 + 510);
    x.fillStyle = "#F297A0"; x.fillRect(0, 0, c.width, c.height);
    // orilla mordida
    x.fillStyle = "#F3EBD8";
    const mordida = (a, b) => { x.beginPath(); x.arc(a, b, 24, 0, 7); x.fill(); };
    for (let a = 36; a < c.width; a += 72) { mordida(a, 0); mordida(a, c.height); }
    for (let b = 36; b < c.height; b += 72) { mordida(0, b); mordida(c.width, b); }
    const tinta = (img, color, a, b, w) => {
      const h = img.height * w / img.width, o = document.createElement("canvas"), y = o.getContext("2d");
      o.width = w; o.height = h; y.drawImage(img, 0, 0, w, h);
      y.globalCompositeOperation = "source-in"; y.fillStyle = color; y.fillRect(0, 0, w, h);
      x.drawImage(o, a, b); return h;
    };
    tinta(logo, "#F3EBD8", 220, 60, 280);
    x.fillStyle = "#3f421b"; x.textAlign = "center"; x.font = "700 21px Nunito";
    let y = 60 + altoLogo + 40;
    ["Something sweet, something lovely.", "@loveforbites_ · 444 106 6659"].forEach((t) => { x.fillText(t, 360, y); y += 30; });
    const guiones = () => { x.strokeStyle = "#F3EBD8"; x.lineWidth = 3; x.setLineDash([14, 10]); x.beginPath(); x.moveTo(60, y); x.lineTo(660, y); x.stroke(); };
    guiones(); y += 20;
    const aw = 350, ah = amigas.height * aw / amigas.width;
    x.drawImage(amigas, 360 - aw / 2, y, aw, ah); y += ah + 56;
    x.fillStyle = "#F3EBD8"; x.font = "400 44px Caprasimo";
    titulo.forEach((t) => { x.fillText(t, 360, y); y += 52; });
    x.fillStyle = "#3f421b"; x.font = "600 23px Mali"; x.textAlign = "left";
    filas.forEach((f, i) => {
      f.forEach((t, j) => x.fillText(t, 60, y + 20 + j * 30));
      x.textAlign = "right"; x.fillText(dinero(r[i].subtotal), 660, y + 20); x.textAlign = "left";
      y += altos[i];
    });
    y += 14; guiones(); y += 46;
    const dato = (a, b) => { x.textAlign = "left"; x.fillText(a, 60, y); x.textAlign = "right"; x.fillText(b, 660, y); y += 36; };
    x.font = "400 32px Caprasimo"; dato(d.cp ? "Total de productos" : "Total", dinero(suma(r)));
    x.font = "600 22px Mali"; y += 6;
    if (d.cp) dato("Envío", "por cotizar");
    dato("Entrega", d.lugar);
    if (d.cp) dato("Código postal", d.cp);
    dato("Fecha", d.fecha);
    y += 8; guiones(); y += 40;
    x.textAlign = "center"; x.fillText("Here’s a sweet surprise.", 360, y);
    const blob = await new Promise((ok) => c.toBlob(ok, "image/png"));
    const archivo = new File([blob], "mi-ticket-love-for-bites.png", { type: "image/png" });
    if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [archivo] })) {
      try { await navigator.share({ files: [archivo] }); return; } catch (e) { if (e.name === "AbortError") return; }
    }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = archivo.name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  pintarBolsa();
})();
