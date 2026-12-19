(() => {
  const reduzir = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const celular = matchMedia("(max-width: 760px)").matches;
  const frases = [
    "A little bite, a lot of love.",
    "Snack, smile, repeat.",
    "Good snacks, good moods.",
    "Sweet moments start here.",
    "Happiness comes in little bites.",
    "Your daily dose of something sweet.",
    "Made for your cravings.",
    "Life is better with a little treat.",
  ];
  let ultima = -1;
  const fraseNova = () => {
    let i;
    do { i = Math.floor(Math.random() * frases.length); } while (i === ultima);
    ultima = i;
    return frases[i];
  };

  /*  ── Sabores: cada botón cambia la foto del tazón ────────────────────────────  */
  const precargadas = new Set();
  const precargar = (src) => { if (!precargadas.has(src)) { precargadas.add(src); new Image().src = src; } };
  document.querySelectorAll(".aba-painel").forEach((painel) => {
    const foto = painel.querySelector(".tazon");
    const botones = [...painel.querySelectorAll(".sabor")];
    botones.forEach((b) => {
      b.addEventListener("pointerenter", () => precargar(b.dataset.img), { once: true });
      b.addEventListener("click", () => {
        botones.forEach((o) => o.setAttribute("aria-pressed", o === b));
        foto.classList.remove("entra");
        void foto.offsetWidth;
        foto.src = b.dataset.img;
        foto.alt = "Tazón de " + b.dataset.alt;
        foto.classList.add("entra");
      });
    });
  });
  document.querySelectorAll(".aba").forEach((aba) => aba.addEventListener("click", () => {
    const painel = document.getElementById(aba.getAttribute("aria-controls"));
    if (painel) painel.querySelectorAll(".sabor").forEach((b) => precargar(b.dataset.img));
  }));

  /*  ── Muñecas: al hacer clic saltan y dicen una frase de la marca ─────────────  */
  document.querySelectorAll(".muneca-btn").forEach((btn) => {
    const fala = btn.querySelector(".fala");
    let t;
    btn.addEventListener("click", () => {
      if (fala) fala.textContent = fraseNova();
      btn.classList.remove("salta");
      void btn.offsetWidth;
      btn.classList.add("salta", "falando");
      clearTimeout(t);
      t = setTimeout(() => btn.classList.remove("falando"), 2600);
    });
  });

  /*  ── Muñeca de la apertura: camina al ritmo del desplazamiento ───────────────  */
  const cine = document.querySelector(".cine");
  const caminante = document.querySelector(".muneca-hero");
  if (cine && caminante) {
    const palco = cine.querySelector(".cine-palco");
    const mover = () => {
      const r = cine.getBoundingClientRect();
      const curso = cine.offsetHeight - innerHeight;
      const p = Math.min(1, Math.max(0, -r.top / (curso || 1)));
      const ancho = palco.clientWidth - caminante.offsetWidth - 24;
      const x = 12 + p * ancho;
      const paso = reduzir ? 0 : Math.sin(p * 90);
      caminante.style.transform = `translate3d(${x.toFixed(1)}px, ${(-Math.abs(paso) * 12).toFixed(1)}px, 0) rotate(${(paso * 3).toFixed(2)}deg)`;
    };
    addEventListener("scroll", () => requestAnimationFrame(mover), { passive: true });
    addEventListener("resize", mover);
    mover();
  }

  /*  ── Lluvia de snacks ilustrados: se atrapan con un clic ─────────────────────  */
  if (reduzir) return;
  const iniciarLluvia = () => {
  const tipos = ["pretzel", "almendra", "bolita", "mango", "corazon"];
  const capa = document.createElement("div");
  capa.className = "chuva";
  capa.setAttribute("aria-hidden", "true");
  document.body.appendChild(capa);

  const placar = document.querySelector(".placar");
  const contador = placar && placar.querySelector("[data-cuenta]");
  const brinde = document.querySelector(".brinde");
  let pontos = 0;

  // Mientras dura la apertura, los snacks caen sobre la muñeca y su tazón los recibe
  const enHero = () => !!cine && cine.getBoundingClientRect().bottom > innerHeight * 0.4;
  const imgMuneca = caminante && caminante.querySelector("img");
  const tazon = () => {
    if (!imgMuneca) return null;
    const r = imgMuneca.getBoundingClientRect();
    const m = celular ? 0.02 : 0.18;               // en celular la muñeca es chica: el tazón "atrapa" en una zona más ancha
    return { l: r.left + r.width * m, r: r.left + r.width * (1 - m), t: r.top - 8, b: r.top + r.height * 0.26, cx: r.left + r.width / 2 };
  };

  const total = celular ? 6 : 13;
  const itens = [];
  const sortear = (it, arriba) => {
    it.tipo = tipos[Math.floor(Math.random() * tipos.length)];
    it.tam = 30 + Math.random() * 26;
    it.x = Math.random() * Math.max(1, innerWidth - it.tam);
    const bw = arriba && enHero() ? tazon() : null;
    if (bw && Math.random() < 0.7) {
      it.x = Math.min(Math.max(0, bw.cx - it.tam / 2 + (Math.random() - 0.5) * (celular ? 90 : 240)), innerWidth - it.tam);
    }
    it.y = arriba ? -it.tam - Math.random() * innerHeight * 0.5 : Math.random() * innerHeight;
    it.vy = 22 + Math.random() * 34;          // px por segundo
    it.rot = Math.random() * 360;
    it.vr = (Math.random() - 0.5) * 40;
    it.amp = 8 + Math.random() * 18;
    it.fase = Math.random() * 6.28;
    it.el.style.setProperty("--s", it.tam.toFixed(0) + "px");
    it.el.innerHTML = `<svg viewBox="0 0 64 64" aria-hidden="true"><use href="#s-${it.tipo}"/></svg>`;
    it.el.classList.remove("pop");
    it.vivo = true;
  };

  for (let i = 0; i < total; i++) {
    const el = document.createElement("button");
    el.type = "button";
    el.className = "snack";
    el.tabIndex = -1;
    el.setAttribute("aria-hidden", "true");
    const it = { el };
    sortear(it, false);
    el.addEventListener("click", () => {
      if (!it.vivo) return;
      it.vivo = false;
      el.classList.add("pop");
      pontos += 1;
      if (contador) contador.textContent = pontos;
      if (placar) placar.classList.add("visivel");
      if (brinde && pontos === 8) {
        brinde.classList.add("visivel");
        setTimeout(() => brinde.classList.remove("visivel"), 7000);
      }
      setTimeout(() => sortear(it, true), 420);
    });
    capa.appendChild(el);
    itens.push(it);
  }

  let antes = performance.now(), yScroll = scrollY, boost = 0;
  const quadro = (agora) => {
    const dt = Math.min(0.05, (agora - antes) / 1000);
    antes = agora;
    const dy = scrollY - yScroll;
    yScroll = scrollY;
    boost += (Math.min(Math.abs(dy), 80) * 4 - boost) * 0.1;

    capa.style.opacity = 1;
    const hero = enHero();
    const bowl = hero ? tazon() : null;
    const velocidad = hero ? 5 : 1;               // en la apertura caen más rápido, para que la muñeca los atrape

    for (const it of itens) {
      if (!it.vivo) continue;
      it.y += (it.vy * velocidad + boost) * dt;
      it.rot += it.vr * dt;
      if (it.y > innerHeight + 20) sortear(it, true);
      const sx = Math.sin(agora / 1400 + it.fase) * it.amp;
      it.el.style.transform = `translate3d(${(it.x + sx).toFixed(1)}px, ${it.y.toFixed(1)}px, 0) rotate(${it.rot.toFixed(1)}deg)`;

      // ¿cayó dentro del tazón de la muñeca?
      if (bowl) {
        const cx = it.x + sx + it.tam / 2, cy = it.y + it.tam / 2;
        if (cx > bowl.l && cx < bowl.r && cy > bowl.t && cy < bowl.b) {
          it.vivo = false;
          it.el.classList.add("dentro");
          const btn = caminante.querySelector(".muneca-btn");
          if (btn) { btn.classList.add("atrapo"); setTimeout(() => btn.classList.remove("atrapo"), 300); }
          setTimeout(() => sortear(it, true), 380);
        }
      }
    }
    requestAnimationFrame(quadro);
  };
  document.addEventListener("visibilitychange", () => { antes = performance.now(); });
  requestAnimationFrame(quadro);
  };

  // La lluvia no es crítica: arranca cuando la página ya cargó y el navegador está libre
  const arrancar = () => ("requestIdleCallback" in window ? requestIdleCallback(iniciarLluvia, { timeout: 3000 }) : setTimeout(iniciarLluvia, 1500));
  if (document.readyState === "complete") arrancar(); else addEventListener("load", arrancar, { once: true });
})();
