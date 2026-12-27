(() => {
  const { cfg, $, el, fmt, foto, abrirPizza } = Casa;
  // Ingredientes que flutuam em volta de cada pizza: [arquivo, posição em graus (0 = direita, 90 = baixo), tamanho em % da pizza, giro]
  const SOLTOS = {
    "margherita": [["manjericao-1", 205, 30, 20], ["manjericao-3", -32, 30, -10], ["tomate-1", 150, 17, 0], ["manjericao-4", 48, 26, 30]],
    "calabresa": [["cebola", 212, 26, 0], ["calabresa-1", -34, 23, 0], ["cebola", 50, 19, 40], ["calabresa-2", 146, 19, 160]],
    "peperoni": [["peperoni-1", 208, 21, 0], ["peperoni-2", -30, 24, 40], ["peperoni-3", 48, 18, 0], ["peperoni-1", 148, 16, 90]],
    "frango-catupiry": [["salsinha-1", 210, 25, -30], ["salsinha-2", -34, 22, 40], ["salsinha-1", 50, 19, 100], ["salsinha-2", 148, 17, 200]],
    "quatro-queijos": [["parmesao-1", 208, 23, 0], ["parmesao-2", -32, 16, 30], ["parmesao-1", 48, 17, 120], ["parmesao-2", 150, 13, 200]],
    "espinafre-ricota": [["espinafre", 210, 15, -40], ["parmesao-1", -32, 18, 40], ["espinafre", 48, 13, 80], ["parmesao-2", 148, 13, 10]],
    "legumes": [["tomate-1", 210, 18, 0], ["ramo", -34, 27, 10], ["tomate-2", 50, 16, 0], ["manjericao-2", 146, 17, 60]],
    "cogumelos": [["cogumelo-1", 208, 23, -20], ["cogumelo-2", -32, 21, 20], ["cogumelo-1", 50, 17, 130], ["cogumelo-2", 148, 15, 200]],
    "parma-burrata": [["presunto-1", 208, 26, -10], ["burrata", -34, 22, 0], ["presunto-2", 48, 23, 20], ["manjericao-1", 148, 18, 120]]
  };
  const N = CARDAPIO.length, passo = 360 / N;
  const palco = $("#palco"), cena = $("#cena"), roda = $("#roda"), pista = $("#inicio"), ficha = $("#ficha"), convite = $("#convite");
  const calmo = matchMedia("(prefers-reduced-motion: reduce)").matches, mouse = matchMedia("(hover:hover) and (pointer:fine)").matches;
  const limita = (v, a, b) => Math.min(b, Math.max(a, v)), POR_PIZZA = .55; // quanto da altura da tela se rola por pizza
  pista.style.height = `${100 + (N - 1) * POR_PIZZA * 100}svh`;

  const NS = "http://www.w3.org/2000/svg", svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", "0 0 1000 1000"); svg.setAttribute("class", "escrita"); svg.setAttribute("aria-hidden", "true");
  svg.innerHTML = '<path id="arco" fill="none" d="M500 981A481 481 0 0 1 500 19A481 481 0 0 1 500 981"/><text font-size="17" letter-spacing="3"><textPath href="#arco"></textPath></text>';
  const vezes = Math.max(3, Math.round(3000 / ((cfg.nome.length + 5) * 15)));
  const tp = svg.querySelector("textPath"); tp.textContent = Array(vezes).fill(cfg.nome).join("  ✻  ") + "  ✻"; tp.setAttribute("textLength", "2985");
  roda.append(svg);

  let arrastou = false;
  const lugares = CARDAPIO.map((p, i) => {
    const pz = el("img", { classe: "pz", src: foto(p.id), alt: "", draggable: "false" });
    const b = el("button", { type: "button", tabindex: "-1", "aria-label": `Ver ${p.nome}`, onclick: () => { if (arrastou) return; i === atual ? abrirPizza(p.id) : ir(i); } }, pz);
    const soltos = (SOLTOS[p.id] || []).map(([arq, graus, tam, giro], k) => {
      const img = el("img", { src: `ingredientes/${arq}.webp`, alt: "", draggable: "false", style: `animation-delay:${-k * 1.3}s` });
      const n = el("span", { classe: "solto", style: `width:${tam}%` }, img), r = graus * Math.PI / 180;
      return { n, x: Math.cos(r), y: Math.sin(r), giro, tam };
    });
    const n = el("div", { classe: "lugar" }, b, soltos.map((s) => s.n)); $("#pizzas").append(n);
    return { n, pz, soltos };
  });

  let atual = -1, pos = 0, P = 0, R = 0, quadro = 0, girando = false;
  const topo = () => pista.offsetTop, porPizza = () => (pista.offsetHeight - palco.offsetHeight) / (N - 1);
  const alvo = () => {
    const v = limita((scrollY - topo()) / porPizza(), 0, N - 1), i = Math.floor(v), f = v - i;
    return i + f * f * f * (f * (f * 6 - 15) + 10); // cada pizza "encaixa" antes de a roda seguir
  };
  function mede() { P = lugares[0].n.offsetWidth; R = P * (parseFloat(getComputedStyle(palco).getPropertyValue("--R").match(/\*\s*([\d.]+)/)?.[1]) || 1.72); pede(); }
  function desenhaPos() {
    roda.style.transform = `rotate(${-pos * passo}deg)`;
    lugares.forEach((l, i) => {
      let d = i - pos; if (d > N / 2) d -= N; if (d < -N / 2) d += N;
      const longe = Math.abs(d), visivel = longe < 2.2; l.n.style.visibility = visivel ? "visible" : "hidden"; if (!visivel) return;
      const foco = limita(1 - longe * 1.15, 0, 1), s = foco * foco * (3 - 2 * foco);
      l.n.style.transform = `rotate(${d * passo}deg) translateY(${-R}px) scale(${.62 + .38 * s})`;
      l.pz.style.filter = s > .99 ? "none" : `brightness(${.55 + .45 * s})`;
      const v = limita((foco - .35) / .6, 0, 1);
      l.soltos.forEach((o, k) => {
        const dist = P * (.3 + .24 * v + (k % 2 ? .02 : 0)) , m = P * o.tam / 200;
        o.n.style.opacity = v;
        o.n.style.transform = `translate(${o.x * dist - m}px,${o.y * dist - m}px) rotate(${o.giro + (1 - v) * 90}deg)`;
      });
    });
    const a = limita(Math.round(((pos % N) + N) % N), 0, N - 1); if (a !== atual) mostra(a);
  }
  function pinta() {
    quadro = 0; if (girando) return;
    const t = alvo(), falta = t - pos;
    pos = calmo || Math.abs(falta) < .0008 ? t : pos + falta * .16;
    desenhaPos();
    if (pos !== t) pede();
  }
  const pede = () => { if (!quadro) quadro = requestAnimationFrame(pinta); };

  // gira de ponta a ponta sem travar: ao passar da última pizza, a roda completa o giro até a primeira (e vice-versa)
  function girarAte(destinoIndex, destinoPos) {
    girando = true;
    const partida = pos, delta = destinoPos - partida, inicio = performance.now(), dur = calmo ? 1 : 650;
    const passoAnim = (agora) => {
      const t = calmo ? 1 : limita((agora - inicio) / dur, 0, 1), suave = t * t * (3 - 2 * t);
      pos = partida + delta * suave;
      desenhaPos();
      if (t < 1) { requestAnimationFrame(passoAnim); return; }
      girando = false; pos = destinoIndex;
      scrollTo({ top: topo() + destinoIndex * porPizza(), behavior: "instant" });
      desenhaPos();
    };
    requestAnimationFrame(passoAnim);
  }

  function mostra(i) {
    const antes = atual < 0 ? "" : CARDAPIO[atual].nome, sobe = i > atual ? 1 : -1, p = CARDAPIO[i]; atual = i;
    lugares.forEach((l, j) => l.n.classList.toggle("on", j === i));
    const entra = el("span", {}, p.nome), nome = el("h2", { classe: "nome" }, entra);
    ficha.replaceChildren(nome, el("p", {}, p.frase || p.desc), p.ing && el("ul", { classe: "ing", "aria-label": "Ingredientes" }, p.ing.map((x) => el("li", {}, x))) || "",
      el("div", { classe: "linha-preco" }, el("b", {}, fmt(p.preco)), el("button", { classe: "botao", type: "button", onclick: () => abrirPizza(p.id) }, "Montar e pedir")));
    $("#conta").textContent = `${i + 1} de ${N}`;
    if (!antes || calmo) return;
    // o nome antigo sai por trás da máscara enquanto o novo entra
    const sai = el("span", { classe: "sai", "aria-hidden": "true" }, antes), op = { duration: 480, easing: "cubic-bezier(.3,.8,.2,1)" }; nome.append(sai);
    entra.animate([{ transform: `translateY(${sobe * 110}%)` }, { transform: "none" }], op);
    sai.animate([{ transform: "none" }, { transform: `translateY(${sobe * -110}%)` }], { ...op, fill: "forwards" }).onfinish = () => sai.remove();
  }
  const ir = (i, jeito) => scrollTo({ top: topo() + limita(i, 0, N - 1) * porPizza(), behavior: jeito || (calmo ? "instant" : "smooth") });
  function virar(delta) {
    if (girando) return;
    const i = atual + delta;
    if (i >= 0 && i <= N - 1) { ir(i); return; }
    girarAte(delta > 0 ? 0 : N - 1, delta > 0 ? N : -1);
  }
  $("#vai").onclick = () => virar(1); $("#volta").onclick = () => virar(-1);
  const emCena = () => scrollY > topo() - innerHeight * .5 && scrollY < topo() + pista.offsetHeight - innerHeight * .5;
  addEventListener("keydown", (e) => {
    if (document.querySelector("dialog[open]") || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName) || scrollY > topo() + pista.offsetHeight - innerHeight * .5) return;
    if (e.key === "ArrowRight") virar(1); if (e.key === "ArrowLeft") virar(-1);
  });

  // a roda nunca "trava": rolando com o mouse ou o dedo até a última (ou a primeira) pizza, o giro continua sem sair da seção
  addEventListener("wheel", (e) => {
    if (girando || document.querySelector("dialog[open]") || !emCena()) return;
    if (e.deltaY > 0 && pos >= N - 1 - .02) { e.preventDefault(); virar(1); }
    else if (e.deltaY < 0 && pos <= .02) { e.preventDefault(); virar(-1); }
  }, { passive: false });
  let toqueY = null;
  addEventListener("touchstart", (e) => { toqueY = e.touches[0] ? e.touches[0].clientY : null; }, { passive: true });
  addEventListener("touchmove", (e) => {
    if (toqueY == null || girando || document.querySelector("dialog[open]") || !emCena()) return;
    const y = e.touches[0].clientY, dy = toqueY - y; // dy > 0: dedo sobe (equivale a rolar pra baixo)
    if (dy > 6 && pos >= N - 1 - .02) { e.preventDefault(); virar(1); toqueY = y; }
    else if (dy < -6 && pos <= .02) { e.preventDefault(); virar(-1); toqueY = y; }
  }, { passive: false });

  // arrastar para os lados gira a roda; para cima e para baixo continua sendo a rolagem normal
  let ini = null;
  cena.addEventListener("pointerdown", (e) => { if (e.button) return; ini = { x: e.clientX, v: (scrollY - topo()) / porPizza(), i: atual }; arrastou = false; });
  addEventListener("pointermove", (e) => {
    if (ini) {
      const dx = e.clientX - ini.x; if (!arrastou && Math.abs(dx) < 8) return;
      arrastou = true; scrollTo({ top: topo() + limita(ini.v - dx / (R * .64), 0, N - 1) * porPizza(), behavior: "instant" });
    } else if (mouse && e.target.closest) {
      const l = e.target.closest(".lugar.on"), on = !!l && !document.querySelector("dialog[open]"); convite.classList.toggle("on", on);
      if (!on) { lugares[atual]?.pz.style.setProperty("--ix", "0deg"); lugares[atual]?.pz.style.setProperty("--iy", "0deg"); return; }
      const r = l.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5, q = palco.getBoundingClientRect();
      convite.style.transform = `translate(${e.clientX - q.left + 18}px,${e.clientY - q.top + 18}px)`;
      if (!calmo) { lugares[atual].pz.style.setProperty("--iy", `${x * 14}deg`); lugares[atual].pz.style.setProperty("--ix", `${-y * 14}deg`); }
    }
  });
  const solta = (e) => {
    if (!ini) return; const { x, i } = ini; ini = null; if (!arrastou) return;
    const dx = e.clientX - x; let n = Math.round((scrollY - topo()) / porPizza()); if (n === i && Math.abs(dx) > 45) n = i - Math.sign(dx);
    ir(n); setTimeout(() => { arrastou = false; }, 60);
  };
  addEventListener("pointerup", solta); addEventListener("pointercancel", solta);

  // a roda dá licença quando a gaveta da pizza abre
  const gaveta = document.querySelector(".j-pizza");
  new MutationObserver(() => { palco.classList.toggle("aberta", gaveta.open); convite.classList.remove("on"); }).observe(gaveta, { attributes: true, attributeFilter: ["open"] });

  addEventListener("scroll", pede, { passive: true }); addEventListener("resize", mede);
  P = lugares[0].n.offsetWidth; pos = alvo(); mede(); pinta();
})();
