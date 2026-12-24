(() => {
  const { $, el, fmt, foto, pizza, abrirPizza } = Casa;
  // Sabores da abertura e suas cores: fundo, piso, letra
  const DESTAQUES = [
    ["peperoni", "#ffb71b", "#e98e00", "#4a1206"], ["margherita", "#1d7443", "#115230", "#fff3d6"],
    ["calabresa", "#7a2a59", "#551a3c", "#ffe1ec"], ["frango-catupiry", "#ff8142", "#dd5b1c", "#3b1003"],
    ["parma-burrata", "#c3dc74", "#96b43f", "#2a3a08"], ["quatro-queijos", "#345fc4", "#24458f", "#fff4c4"]
  ].filter(([id]) => pizza(id));
  const n = DESTAQUES.length, palco = $("#palco"), pista = $("#inicio"), calmo = matchMedia("(prefers-reduced-motion: reduce)");
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const mistura = (a, b, t) => { const x = hex(a), y = hex(b); return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * t))})`; };
  const vai = (i) => scrollTo({ top: pista.offsetTop + i * innerHeight, behavior: calmo.matches ? "auto" : "smooth" });
  const cenas = DESTAQUES.map(([id], i) => {
    const p = pizza(id), img = el("img", { src: foto(id), alt: "" });
    const rola = el("div", { classe: "rola" }, el("button", { type: "button", tabindex: "-1", "aria-label": `Montar ${p.nome}`, onclick: () => abrirPizza(id) }, img));
    const texto = el("article", { classe: "sabor" }, el("h2", {}, p.nome), el("p", {}, p.desc), el("div", { classe: "compra" }, el("b", {}, fmt(p.preco)), el("button", { classe: "botao", type: "button", onclick: () => abrirPizza(id) }, "Quero essa")));
    const atalho = el("button", { type: "button", "aria-label": p.nome, onclick: () => vai(i) }, el("img", { src: foto(id, true), alt: "" }));
    $("#pizzas").append(rola); $("#textos").append(texto); $("#atalhos").append(atalho);
    return { rola, img, texto, atalho };
  });
  pista.style.height = `${n * 100}svh`;
  // pontos de encaixe da rolagem, por trás do palco fixo
  const trilho = el("div", { "aria-hidden": "true", style: "position:absolute;inset:0;z-index:-1" }, DESTAQUES.map(() => el("div", { classe: "parada" }))); pista.prepend(trilho);
  let atual = -1, pedido = false;
  function pinta() {
    pedido = false;
    const bruto = Math.min(n - 1, Math.max(0, (scrollY - pista.offsetTop) / innerHeight)), i = Math.floor(bruto), f = bruto - i;
    const t = f * f * (3 - 2 * f), p = i + t, j = Math.min(n - 1, i + 1), W = palco.clientWidth, D = cenas[0].rola.offsetWidth, vao = W + D * .15;
    ["--cor", "--piso", "--letra"].forEach((v, c) => palco.style.setProperty(v, c < 2 ? mistura(DESTAQUES[i][c + 1], DESTAQUES[j][c + 1], t) : DESTAQUES[Math.round(p)][3]));
    cenas.forEach((c, k) => {
      const x = (k - p) * vao; c.rola.style.visibility = Math.abs(k - p) < 1.05 ? "visible" : "hidden";
      c.rola.style.transform = `translate3d(${x}px,0,0)`;
      c.img.style.transform = calmo.matches ? "" : `rotate(${x / (D / 2) * 57.3}deg)`; // gira o mesmo tanto que anda
    });
    const a = Math.abs(p - Math.round(p)) < .16 ? Math.round(p) : -1; // no meio da troca o texto sai de cena
    if (a !== atual) { atual = a; cenas.forEach((c, k) => { c.texto.classList.toggle("on", k === a); c.atalho.setAttribute("aria-current", k === Math.round(p)); }); }
  }
  const pede = () => { if (!pedido) { pedido = true; requestAnimationFrame(pinta); } };
  addEventListener("scroll", pede, { passive: true }); addEventListener("resize", pede); pinta();
  // cartões do cardápio usam as cores dos destaques
  Casa.$$(".prato").forEach((b, i) => { const d = DESTAQUES[(i * 5) % n]; b.style.setProperty("--c", d[1]); b.style.setProperty("--t", d[3]); });
})();
