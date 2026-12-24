// Montador de pizza. Funciona sozinho (index.html desta pasta) ou dentro de um site, com montador: true no config.js.
// Preços e ingredientes ficam em opcoes.js; aqui não precisa mexer.
(() => {
  const { cfg, $, el, fmt, adicionar, abrirPedido, janela, fechar } = Casa, M = MONTADOR;
  const PASTA = new URL("itens/", document.currentScript.src).href;
  const calmo = matchMedia("(prefers-reduced-motion: reduce)");
  const ing = (id) => M.ingredientes.find((i) => i.id === id), inclusos = M.ingredientes.filter((i) => i.incluso).map((i) => i.id);
  const figuras = {};
  const carrega = (n) => figuras[n] ||= new Promise((ok, erro) => { const i = new Image(); i.onload = () => ok(i); i.onerror = erro; i.src = `${PASTA}${n}.webp`; });
  const massaDe = (id) => M.massas.find((m) => m.id === id) || M.massas[0];
  // receita = { tam, massa, itens: [[ids]] ou [[ids],[ids]] }. O preço sai sempre daqui
  const precoReceita = (r) => { const t = M.tamanhos.find((x) => x.id === r.tam) || M.tamanhos[0]; return Math.round((t.base + (massaDe(r.massa).preco + r.itens.flat().reduce((s, id) => s + (ing(id)?.preco || 0), 0) / r.itens.length) * t.fator) * 10) / 10; };
  Casa.precoReceita = precoReceita;
  // receitas favoritas ficam guardadas no aparelho do cliente
  const CHAVE = "receitas:" + cfg.nome, ig = (a, b) => a.massa === b.massa && a.tam === b.tam && JSON.stringify(a.itens) === JSON.stringify(b.itens);
  const favoritas = () => { try { return (JSON.parse(localStorage.getItem(CHAVE)) || []).filter((r) => r.itens.flat().every(ing)); } catch { return []; } };
  const guarda = (l) => { try { localStorage.setItem(CHAVE, JSON.stringify(l.slice(0, 12))); return true; } catch { return false; } };
  const suave = (t) => 1 - (1 - t) ** 3, limita = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const RAIO = 0.8; // onde termina o recheio, com a massa indo até 1

  function monta(raiz, { aoVerPedido = () => {}, titulo = "h2" } = {}) {
    let tam = M.tamanhos.find((t) => t.id === M.tamanhoInicial) || M.tamanhos[0], massa = massaDe(M.massaInicial), aba = "massa", evita = new Set(), meio = false, lado = 0, fase = "monta";
    let itens = [[], []];      // ids por metade; na inteira vale só a primeira
    let pecas = [];            // pedaços desenhados: { id, lado, x, y, giro, fig, t0 }
    let molho = 0, forno = 0, cortes = 0, escala = tam.escala, brilho = -1, tMolho = null, tForno = null, imagens = null, quadro = 0;
    const lados = () => (meio ? [0, 1] : [0]);
    const pagos = (l) => itens[l].filter((id) => !ing(id).incluso);
    const cheio = (l) => (M.limitePor === "pizza" && meio ? pagos(0).length + pagos(1).length : pagos(l).length) >= M.limite;
    const receita = () => ({ tam: tam.id, massa: massa.id, itens: lados().map((l) => [...itens[l]]) });
    const preco = () => precoReceita(receita());

    // ---------- desenho ----------
    const tela = el("canvas", { classe: "mt-tela", role: "img" }), ctx = tela.getContext("2d");
    const camadaMolho = document.createElement("canvas"), cm = camadaMolho.getContext("2d"), mascara = document.createElement("canvas"), cmask = mascara.getContext("2d");
    camadaMolho.width = camadaMolho.height = mascara.width = mascara.height = 640;
    const concha = (t) => { const g = t * Math.PI * 2 * 6.2, r = 0.7 * Math.sqrt(t); return [r * Math.cos(g), r * Math.sin(g)]; }; // espiral do centro para fora
    let pintado = 0;
    function espalha(ate) {
      if (ate < pintado) { cmask.clearRect(0, 0, 640, 640); pintado = 0; }
      cmask.lineCap = cmask.lineJoin = "round"; cmask.beginPath();
      for (let i = Math.floor(pintado * 420); i <= Math.ceil(ate * 420); i++) { const [x, y] = concha(i / 420); cmask.lineWidth = 640 * (0.1 + 0.1 * Math.min(1, ate * 6)); cmask.lineTo(320 + x * 385, 320 + y * 385); }
      cmask.stroke(); pintado = ate;
      cm.globalCompositeOperation = "copy"; cm.drawImage(ate >= 1 ? imagens.molho : mascara, 0, 0, 640, 640);
      if (ate < 1) { cm.globalCompositeOperation = "source-in"; cm.drawImage(imagens.molho, 0, 0, 640, 640); }
    }
    function pinta(agora) {
      quadro = 0; if (!imagens || !raiz.isConnected) return;
      let vivo = false; const W = tela.width, R = W / 2 * 0.97;
      if (tMolho !== null) { const t = limita((agora - tMolho) / 2600); molho = t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2; espalha(molho); vivo = true; if (t >= 1) { molho = 1; espalha(1); tMolho = null; depoisDoMolho(); } }
      if (tForno !== null) { const t = (agora - tForno) / 2300; if (t >= 0 && fase === "fecha") { fase = "forno"; atualiza(); } forno = suave(limita(t)); cortes = limita((t - 1) / .35); vivo = true; if (t >= 1.35) { tForno = null; pronta(); } }
      if (Math.abs(escala - tam.escala) > .001) { escala = calmo.matches ? tam.escala : escala + (tam.escala - escala) * .2; vivo = true; } else escala = tam.escala;
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, W); ctx.translate(W / 2, W / 2); ctx.scale(R * escala, R * escala);
      const L = massa.aba === "fina" ? .925 : massa.aba === "recheada" ? .93 : 1; // massa fina: menos borda em volta do recheio
      ctx.drawImage(imagens["massa-crua"], -L, -L, 2 * L, 2 * L);
      if (forno) { ctx.globalAlpha = forno; ctx.drawImage(imagens["massa-assada"], -L, -L, 2 * L, 2 * L); ctx.globalAlpha = 1; }
      if (massa.aba === "recheada") { ctx.drawImage(bordaRecheada(false), -1, -1, 2, 2); if (forno) { ctx.globalAlpha = forno; ctx.drawImage(bordaRecheada(true), -1, -1, 2, 2); ctx.globalAlpha = 1; } }
      if (molho) ctx.drawImage(camadaMolho, -.84, -.84, 1.68, 1.68);
      if (tMolho !== null) desenhaConcha(...concha(molho).map((v) => v * 1.01));
      // queijo derretido aparece por baixo dos fios enquanto assa
      if (forno) for (const p of pecas) if (ing(p.id).derrete) {
        const r = ing(p.id).tam * .62, g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r); g.addColorStop(0, `rgba(255,224,150,${.8 * forno})`); g.addColorStop(.6, `rgba(250,206,120,${.62 * forno})`); g.addColorStop(1, "rgba(240,180,90,0)");
        ctx.save(); if (meio) { ctx.beginPath(); ctx.rect(p.lado ? 0 : -1, -1, 1, 2); ctx.clip(); } ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 7); ctx.fill(); ctx.restore();
      }
      for (const p of pecas) {
        const t = limita((agora - p.t0) / 430); if (t < 1) vivo = true; if (agora < p.t0) continue;
        const e = suave(t), s = ing(p.id).tam * (1 + (1 - e) * .9) * (1 - .06 * forno), q = figura(p.fig, W);
        ctx.save(); ctx.globalAlpha = limita(t * 4) * (ing(p.id).derrete ? 1 - .5 * forno : 1); ctx.translate(p.x, p.y - (1 - e) * .22); ctx.rotate(p.giro + (1 - e) * .7);
        ctx.drawImage(q, -s * .7, -s * .7, s * 1.4, s * 1.4); ctx.restore();
      }
      if (forno) { ctx.globalAlpha = .13 * forno; ctx.fillStyle = "#6b2a00"; ctx.beginPath(); ctx.arc(0, 0, .83, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
      if (meio && !forno && molho >= 1) { ctx.setLineDash([.035, .03]); ctx.lineWidth = .009; ctx.strokeStyle = "#fffd"; ctx.beginPath(); ctx.moveTo(0, -.93); ctx.lineTo(0, .93); ctx.stroke(); ctx.setLineDash([]); }
      if (brilho >= 0) { ctx.fillStyle = "#fff3"; ctx.beginPath(); if (meio) ctx.arc(0, 0, .82, brilho ? -Math.PI / 2 : Math.PI / 2, brilho ? Math.PI / 2 : Math.PI * 1.5); else ctx.arc(0, 0, .82, 0, 7); ctx.fill(); }
      if (cortes) for (let i = 0; i < tam.pedacos / 2; i++) {
        const a = Math.PI / 2 + i * Math.PI * 2 / tam.pedacos, k = .9 * limita(cortes * tam.pedacos / 2 - i);
        for (const [d, c, w] of [[.006, "#ffe9c080", .008], [0, "#3a1206d0", .009]]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(-Math.cos(a) * .9 + d, -Math.sin(a) * .9); ctx.lineTo(Math.cos(a) * (2 * k - .9) + d, Math.sin(a) * (2 * k - .9)); if (k) ctx.stroke(); }
      }
      if (vivo) pede();
    }
    const pede = () => { quadro ||= requestAnimationFrame(pinta); };
    function desenhaConcha(x, y) {
      ctx.save(); ctx.translate(x, y); ctx.shadowColor = "#1008"; ctx.shadowBlur = 18; ctx.shadowOffsetY = 12;
      ctx.lineCap = "round"; ctx.strokeStyle = "#aeb6ba"; ctx.lineWidth = .05; ctx.beginPath(); ctx.moveTo(.1, -.1); ctx.lineTo(.95, -.95); ctx.stroke(); ctx.shadowColor = "transparent";
      ctx.strokeStyle = "#eef2f3"; ctx.lineWidth = .014; ctx.beginPath(); ctx.moveTo(.1, -.11); ctx.lineTo(.94, -.95); ctx.stroke();
      let g = ctx.createRadialGradient(-.05, -.06, .02, 0, 0, .17); g.addColorStop(0, "#fff"); g.addColorStop(.7, "#b9c2c6"); g.addColorStop(1, "#7f8a8f"); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, .17, 0, 7); ctx.fill();
      g = ctx.createRadialGradient(-.03, -.04, .01, 0, 0, .14); g.addColorStop(0, "#ec4a26"); g.addColorStop(1, "#a81a0c"); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, .135, 0, 7); ctx.fill(); ctx.restore();
    }
    // cada recorte ganha a sombra uma vez só, para a animação ficar leve no celular
    const prontas = {};
    function figura(n) {
      if (prontas[n]) return prontas[n];
      const c = document.createElement("canvas"), g = c.getContext("2d"), im = imagens[n], k = 150 / Math.max(im.width, im.height); c.width = c.height = 210;
      g.shadowColor = "rgba(40,8,0,.6)"; g.shadowBlur = 11; g.shadowOffsetX = 3; g.shadowOffsetY = 6; g.drawImage(im, 105 - im.width * k / 2, 105 - im.height * k / 2, im.width * k, im.height * k);
      return (prontas[n] = c);
    }
    // borda recheada: gomos de massa em volta da pizza, com o recheio aparecendo em cada dobra
    function bordaRecheada(assada) {
      const n = `${massa.id}${assada}`; if (prontas[n]) return prontas[n];
      const c = document.createElement("canvas"), g = c.getContext("2d"), G = 22; c.width = c.height = 800; g.translate(400, 400); g.scale(396, 396);
      for (let i = 0; i < G; i++) {
        g.save(); g.rotate(i * Math.PI * 2 / G); g.translate(.9, 0);
        g.shadowColor = "rgba(60,25,0,.5)"; g.shadowBlur = 14; g.shadowOffsetX = 2; g.shadowOffsetY = 5;
        const q = g.createRadialGradient(-.02, -.02, .01, 0, 0, .15), [a, b, d] = assada ? ["#f3c680", "#d8944a", "#9c5522"] : ["#fff3d6", "#f4dcae", "#d2b27c"];
        q.addColorStop(0, a); q.addColorStop(.6, b); q.addColorStop(1, d); g.fillStyle = q; g.beginPath(); g.ellipse(0, 0, .095, .142, 0, 0, 7); g.fill(); g.shadowColor = "transparent";
        if (assada && i % 3 === 0) { g.fillStyle = "rgba(94,42,10,.35)"; g.beginPath(); g.ellipse(.035, .03, .03, .05, .3, 0, 7); g.fill(); }
        g.restore();
      }
      for (let i = 0; i < G; i++) { // recheio por cima, na dobra entre um gomo e outro
        g.save(); g.rotate((i + .5) * Math.PI * 2 / G); g.translate(.885, 0); g.fillStyle = massa.cor; g.shadowColor = "rgba(90,40,0,.55)"; g.shadowBlur = 5; g.shadowOffsetX = 1; g.shadowOffsetY = 2; g.beginPath(); g.ellipse(0, 0, .07 + (i % 3) * .008, .03, 0, 0, 7); g.fill(); g.shadowColor = "transparent"; g.fillStyle = "rgba(255,255,255,.4)"; g.beginPath(); g.ellipse(-.02, -.009, .026, .007, 0, 0, 7); g.fill(); g.restore();
      }
      return (prontas[n] = c);
    }
    function mede() { const w = Math.round(Math.min(1000, tela.clientWidth * Math.min(2, devicePixelRatio || 1))); if (w && w !== tela.width) { tela.width = tela.height = w; pede(); } }

    // ---------- ingredientes na pizza ----------
    function espalhaPecas(id, l, de) {
      if (ing(id).incluso && fase === "monta") return; // a azeitona só cai na confirmação do pedido
      const i = ing(id), n = meio ? Math.ceil(i.n / 2) : i.n, r = RAIO - i.tam * .42, novas = [];
      for (let k = 0; k < n; k++) {
        let melhor = null, nota = -1;
        for (let c = 0; c < 26; c++) { // entre 26 lugares sorteados fica o mais longe dos vizinhos
          const a = Math.random() * 6.283, q = r * Math.sqrt(Math.random()); let x = q * Math.cos(a); const y = q * Math.sin(a);
          if (meio) { x = Math.abs(x) * (l ? 1 : -1); if (Math.abs(x) < i.tam * .4) continue; }
          let d = 9; for (const p of novas) d = Math.min(d, Math.hypot(p.x - x, p.y - y)); for (const p of pecas) if (ing(p.id).camada > 3 && i.camada > 3) d = Math.min(d, Math.hypot(p.x - x, p.y - y) * 1.15);
          if (d > nota) { nota = d; melhor = [x, y]; }
        }
        if (melhor) novas.push({ id, lado: l, x: melhor[0], y: melhor[1], giro: Math.random() * 6.283, fig: i.img[k % i.img.length] });
      }
      const [ox, oy] = de || [0, 0], agora = performance.now(), passo = calmo.matches ? 0 : 620 / n;
      novas.sort((a, b) => Math.hypot(a.x - ox, a.y - oy) - Math.hypot(b.x - ox, b.y - oy)).forEach((p, k) => { p.t0 = calmo.matches ? -1e4 : agora + k * passo; });
      pecas = [...pecas, ...novas].sort((a, b) => ing(a.id).camada - ing(b.id).camada); pede();
    }
    function terminaMolho() { if (tMolho === null && molho === 1) return; tMolho = null; molho = 1; espalha(1); depoisDoMolho(); }
    function depoisDoMolho() { if (!itens[0].length && !itens[1].length) inclusos.forEach((id) => { [0, 1].forEach((l) => itens[l].push(id)); lados().forEach((l) => espalhaPecas(id, l)); }); atualiza(); pede(); }
    function poe(id, l = lado, de) {
      if (fase !== "monta" || !imagens) return false;
      terminaMolho(); const i = ing(id);
      if (i.incluso) { if (!itens[l].includes(id)) itens[l].push(id); atualiza(); dica(`${i.nome} entra por último, quando você confirmar.`); return true; }
      if (itens[l].includes(id)) { dica(`${i.nome} já está ${meio ? "nessa metade" : "na pizza"}.`); return false; }
      if (!i.incluso && cheio(l)) { dica(`${meio && M.limitePor === "metade" ? "Cada metade leva" : "A pizza leva"} até ${M.limite} ingredientes. Tire um para trocar.`, true); return false; }
      itens[l].push(id); espalhaPecas(id, l, de); atualiza(); const ruim = evitados(i); if (ruim) dica(`Atenção: ${i.nome.toLowerCase()} ${ruim}.`, true); return true;
    }
    function tira(id, l = lado) { if (fase !== "monta") return; itens[l] = itens[l].filter((x) => x !== id); pecas = pecas.filter((p) => !(p.id === id && p.lado === l)); atualiza(); pede(); if (ing(id).incluso) dica(`Combinado: ${meio ? "essa metade vai" : "a pizza vai"} sem ${ing(id).nome.toLowerCase()}.`); }
    function divide(v) {
      if (v === meio) return; terminaMolho(); let sobra = false;
      if (v) { itens[1] = inclusos.filter((id) => itens[0].includes(id)); }
      else { const soma = [...new Set([...itens[0], ...itens[1]])], pg = soma.filter((id) => !ing(id).incluso); sobra = pg.length > M.limite; itens[0] = [...soma.filter((id) => ing(id).incluso), ...pg.slice(0, M.limite)]; itens[1] = []; }
      meio = v; lado = v && pagos(0).length ? 1 : 0; pecas = []; lados().forEach((l) => itens[l].forEach((id) => espalhaPecas(id, l))); atualiza();
      if (sobra) dica(`Ficaram os ${M.limite} primeiros ingredientes, que é o limite.`);
    }

    // troca tudo por uma receita pronta ou favorita
    function aplica(r) {
      if (fase === "forno" || fase === "fecha" || !imagens) return; terminaMolho(); fase = "monta"; forno = cortes = 0;
      meio = r.itens.length > 1; lado = 0; tam = M.tamanhos.find((t) => t.id === r.tam) || tam; massa = r.massa ? massaDe(r.massa) : massa;
      const casa = !r.tam; itens = [0, 1].map((l) => [...(casa && r.itens[l] ? inclusos : []), ...(r.itens[l] || [])]);
      pecas = []; lados().forEach((l) => itens[l].forEach((id) => espalhaPecas(id, l))); atualiza(); dica(`${r.nome || "Receita"} montada. Mude o que quiser.`);
    }
    // ---------- alérgenos ----------
    const daPizza = (campo) => [...new Set([...(campo === "contem" ? [...M.contemSempre, ...(massa.contem || [])] : []), ...lados().flatMap((l) => itens[l].flatMap((id) => ing(id)[campo] || []))])];
    const evitados = (i) => { const a = (i.contem || []).filter((x) => evita.has(x)), b = (i.podeConter || []).filter((x) => evita.has(x)); return a.length ? `contém ${a.join(" e ")}` : b.length ? `pode conter ${b.join(" e ")}` : ""; };
    const textoAlergia = () => { const c = daPizza("contem"), p = daPizza("podeConter").filter((x) => !c.includes(x)); return `Contém ${c.join(" e ")}${p.length ? `. Pode conter ${p.join(" e ")}` : ""}`; };

    // ---------- controles ----------
    const aviso = el("p", { classe: "mt-dica", role: "status" }); let tDica;
    const convite = () => { const n = pagos(lado).length; return tMolho !== null || molho < 1 ? "Espalhando o molho" : aba === "massa" && !n ? "Escolha a massa e o tamanho, depois os ingredientes" : meio ? "Arraste para um dos lados, ou toque" : n ? `${n} de ${M.limite} ingredientes` : "Arraste os ingredientes para a pizza, ou toque neles"; };
    function dica(t, treme) { aviso.textContent = t; clearTimeout(tDica); tDica = setTimeout(() => { aviso.textContent = convite(); }, 3200); if (treme && !calmo.matches) aviso.animate([{ translate: "0" }, { translate: "-7px" }, { translate: "7px" }, { translate: "0" }], { duration: 260 }); }
    const grupo = (nome, legenda, lista, atual, muda) => el("fieldset", { classe: "mt-grupo" }, el("legend", {}, legenda), lista.map(([id, t, s]) => el("label", {}, el("input", { type: "radio", name: nome, checked: id === atual, onchange: () => muda(id) }), el("span", {}, el("b", {}, t), s && el("small", {}, s)))));
    const gTam = grupo("mt-tam", "Tamanho", M.tamanhos.map((t) => [t.id, t.nome, t.info]), tam.id, (id) => { tam = M.tamanhos.find((t) => t.id === id); atualiza(); pede(); });
    const gMassa = grupo("mt-massa", "Massa", M.massas.map((m) => [m.id, m.nome, m.preco ? `+ ${fmt(m.preco)}` : m.info]), massa.id, (id) => { massa = massaDe(id); atualiza(); pede(); });
    const gMeio = grupo("mt-meio", "Divisão", [[false, "Inteira"], [true, "Meio a meio"]], false, divide);
    const metades = [0, 1].map((l) => el("button", { type: "button", onclick: () => { lado = l; atualiza(); } }));
    const gLado = el("div", { classe: "mt-metades", role: "group", "aria-label": "Metade que você está montando" }, metades);
    const cubas = M.ingredientes.map((i) => {
      const b = el("button", { type: "button", classe: "mt-cuba", onclick: () => { if (arrastou) return; itens[lado].includes(i.id) ? tira(i.id) : poe(i.id); } },
        el("span", { classe: "mt-foto" }, [0, 1, 2].map((k) => el("img", { src: `${PASTA}${i.img[k % i.img.length]}.webp`, alt: "", draggable: false }))), el("b", {}, i.nome), el("small", {}));
      b.addEventListener("pointerdown", (e) => pega(e, i, b)); b.addEventListener("dragstart", (e) => e.preventDefault()); return { i, b, txt: $("small", b) };
    });
    const ABAS = [["massa", "Massa"], ...M.grupos, ["receitas", "Receitas"], ["alergias", "Alergias"]];
    const abas = ABAS.map(([id, n]) => el("button", { type: "button", onclick: () => { abreAba(id); } }, n)), gAbas = el("div", { classe: "mt-abas", role: "group", "aria-label": "O que você quer escolher" }, abas);
    const pCubas = el("div", { classe: "mt-cubas", role: "group", "aria-label": "Ingredientes" }, cubas.map((c) => c.b)), pMassa = el("div", { classe: "mt-base" }, gMassa, gTam), pReceitas = el("div", { classe: "mt-receitas" });
    const ALERG = [...new Set([...M.massas, ...M.ingredientes].flatMap((i) => [...(i.contem || []), ...(i.podeConter || [])]))];
    const pAlergias = el("div", { classe: "mt-alergias" }, el("p", {}, "Marque o que você não pode comer e a gente avisa em cada ingrediente:"), el("div", {}, ALERG.map((a) => el("label", {}, el("input", { type: "checkbox", onchange: (e) => { e.target.checked ? evita.add(a) : evita.delete(a); atualiza(); } }), a))),
      el("p", { classe: "mt-nota" }, `Toda pizza contém ${M.contemSempre.join(" e ")}. Se a alergia for grave, confirme com a pizzaria: a cozinha usa os mesmos utensílios.`));
    const painel = el("div", { classe: "mt-painel" }, pMassa, pCubas, pReceitas, pAlergias);
    function abreAba(id) { aba = id; atualiza(); const b = abas[ABAS.findIndex((x) => x[0] === id)]; gAbas.scrollTo({ left: b.offsetLeft - (gAbas.clientWidth - b.offsetWidth) / 2, behavior: calmo.matches ? "auto" : "smooth" }); painel.scrollTo(0, 0); pCubas.scrollTo(0, 0); }
    function cartaoReceita(r, minha) {
      const ids = [...new Set(r.itens.flat())].filter((id) => !ing(id).incluso);
      return el("div", { classe: "mt-receita" }, el("button", { type: "button", onclick: () => aplica(r) }, el("span", { classe: "mt-foto" }, ids.slice(0, 3).map((id) => el("img", { src: `${PASTA}${ing(id).img[0]}.webp`, alt: "" }))), el("b", {}, r.nome), el("small", {}, minha ? `${M.tamanhos.find((t) => t.id === r.tam)?.nome || ""}, ${fmt(precoReceita(r))}` : "receita da casa")),
        minha && el("button", { type: "button", classe: "mt-x", "aria-label": `Apagar ${r.nome}`, onclick: () => { guarda(favoritas().filter((x) => !ig(x, r))); atualiza(); } }, "×"));
    }
    function salvaReceita() {
      const r = receita(), l = favoritas(); if (!lados().some((l) => pagos(l).length)) return dica("Escolha os ingredientes antes de salvar.", true);
      if (l.some((x) => ig(x, r))) { guarda(l.filter((x) => !ig(x, r))); atualiza(); return dica("Receita tirada das favoritas."); }
      r.nome = [...new Set(lados().flatMap((x) => pagos(x)))].slice(0, 2).map((id) => ing(id).nome).join(" e "); const mais = new Set(lados().flatMap((x) => pagos(x))).size - 2; if (mais > 0) r.nome += ` + ${mais}`;
      const ok = guarda([r, ...l]); atualiza(); dica(ok ? "Receita salva. Ela fica na aba Receitas." : "Este navegador não deixou salvar.");
    }
    const linha = el("div", { classe: "mt-linha" }), alerta = el("p", { classe: "mt-alerta", role: "status" }), favorita = el("button", { type: "button", classe: "mt-fav", onclick: salvaReceita });
    const resumo = el("p", { classe: "mt-resumo" }), botao = el("button", { type: "button", classe: "botao mt-ok", onclick: assa }), outra = el("button", { type: "button", classe: "botao vazado", onclick: recomeca }, "Montar outra"), limpa = el("button", { type: "button", classe: "mt-limpa", onclick: recomeca }, "Recomeçar");
    const palco = el("div", { classe: "mt-palco" }, el("div", { classe: "mt-disco" }, tela, el("i", { classe: "mt-fogo", "aria-hidden": "true" })), aviso);
    const cx = el("div", { classe: "mt" }, el(titulo, { classe: "mt-titulo" }, "Monte a sua pizza"), palco, gMeio, gLado, gAbas, painel, el("div", { classe: "mt-fim" }, linha, resumo, alerta, el("div", { classe: "mt-botoes" }, outra, limpa, favorita, botao)));
    raiz.append(cx);
    tela.addEventListener("click", (e) => { if (meio && fase === "monta") { lado = naPizza(e.clientX, e.clientY)?.[0] > 0 ? 1 : 0; atualiza(); } });

    const nomes = (l) => itens[l].filter((id) => !ing(id).incluso).map((id) => ing(id).nome.toLowerCase()).join(", ");
    function atualiza() {
      const feito = fase === "feita", assando = fase === "forno" || fase === "fecha", faltam = lados().filter((l) => !pagos(l).length);
      cx.dataset.fase = fase; cx.toggleAttribute("data-meio", meio); palco.style.setProperty("--escala", tam.escala); gLado.hidden = !meio; $$inputs(gMeio)[meio ? 1 : 0].checked = true;
      metades.forEach((b, l) => { b.setAttribute("aria-pressed", l === lado); b.replaceChildren(el("b", {}, l ? "Metade direita" : "Metade esquerda"), el("small", {}, M.limitePor === "pizza" ? `${pagos(l).length} escolhidos` : `${pagos(l).length} de ${M.limite}`)); });
      cubas.forEach(({ i, b, txt }) => { const on = itens[lado].includes(i.id); b.setAttribute("aria-pressed", on); b.classList.toggle("cheia", !on && !i.incluso && cheio(lado)); const ruim = evitados(i); b.hidden = i.grupo !== aba; b.classList.toggle("ruim", !!ruim); txt.textContent = ruim ? ruim : i.incluso ? (on ? "entra no final" : `sem ${i.nome.toLowerCase()}`) : `+ ${fmt(Math.round(i.preco * tam.fator / (meio ? 2 : 1) * 10) / 10)}`; b.disabled = fase !== "monta"; });
      [gTam, gMassa, gMeio].forEach((g) => { g.disabled = fase !== "monta"; }); metades.forEach((b) => { b.disabled = fase !== "monta"; });
      $$inputs(gTam)[M.tamanhos.indexOf(tam)].checked = true; $$inputs(gMassa)[M.massas.indexOf(massa)].checked = true;
      abas.forEach((b, k) => { const id = ABAS[k][0], n = lados().reduce((s, l) => s + pagos(l).filter((x) => ing(x).grupo === id).length, 0); b.setAttribute("aria-pressed", id === aba); b.replaceChildren(ABAS[k][1], n ? el("i", {}, String(n)) : ""); });
      pMassa.hidden = aba !== "massa"; pReceitas.hidden = aba !== "receitas"; pAlergias.hidden = aba !== "alergias"; pCubas.hidden = !M.grupos.some(([g]) => g === aba);
      if (aba === "receitas") pReceitas.replaceChildren(...favoritas().map((r) => cartaoReceita(r, true)), ...M.receitas.map((r) => cartaoReceita(r)));
      const monta = fase === "monta", postos = pagos(lado), base = ing(postos[postos.length - 1]), ideias = monta && base && !cheio(lado) ? (base.combina || []).filter((id) => !itens[lado].includes(id) && !evitados(ing(id))).slice(0, 2) : [];
      linha.replaceChildren(...(monta ? postos.map((id) => el("button", { type: "button", "aria-label": `Tirar ${ing(id).nome}`, onclick: () => tira(id) }, ing(id).nome, el("i", { "aria-hidden": "true" }, "×"))) : []), ...(ideias.length ? [el("span", {}, "Combina com"), ...ideias.map((id) => el("button", { type: "button", classe: "ideia", onclick: () => poe(id) }, `+ ${ing(id).nome}`))] : !postos.length && monta && aba !== "receitas" ? [el("span", {}, "Sem ideia?"), el("button", { type: "button", classe: "ideia", onclick: () => abreAba("receitas") }, "Ver receitas prontas")] : []));
      const perigo = [...daPizza("contem"), ...daPizza("podeConter")].filter((x) => evita.has(x)); alerta.textContent = `${perigo.length ? "Atenção! " : ""}${textoAlergia()}.`; alerta.classList.toggle("perigo", perigo.length > 0);
      const salva = favoritas().some((r) => ig(r, receita())); favorita.textContent = salva ? "♥" : "♡"; favorita.setAttribute("aria-label", salva ? "Tirar das receitas favoritas" : "Salvar nas receitas favoritas"); favorita.title = favorita.getAttribute("aria-label"); favorita.setAttribute("aria-pressed", salva); favorita.hidden = assando;
      resumo.textContent = meio ? lados().map((l) => `Metade ${l ? "direita" : "esquerda"}: ${nomes(l) || "falta escolher"}`).join(". ") : nomes(0) ? `Molho de tomate, ${nomes(0)}` : "Massa e molho de tomate já estão prontos";
      tela.setAttribute("aria-label", `Pizza ${tam.nome.toLowerCase()}, ${massa.aba === "recheada" ? `borda recheada com ${massa.info}` : `massa ${massa.nome.toLowerCase()}`}. ${resumo.textContent}. ${alerta.textContent}`);
      outra.hidden = !feito; limpa.hidden = fase !== "monta" || !lados().some((l) => pagos(l).length); botao.disabled = assando;
      botao.setAttribute("aria-disabled", faltam.length > 0); botao.textContent = feito ? "Ver pedido" : fase === "fecha" ? "Fechando a pizza" : assando ? "No forno" : `Assar e pedir, ${fmt(preco())}`;
      clearTimeout(tDica); aviso.textContent = feito ? "Pronta! Já está no seu pedido." : fase === "fecha" ? "Azeitona por cima, para fechar" : assando ? "Assando no forno" : convite();
    }
    function $$inputs(g) { return g.querySelectorAll("input"); }
    function assa() {
      if (fase === "feita") return aoVerPedido();
      const faltam = lados().filter((l) => !pagos(l).length);
      if (faltam.length) { lado = faltam[0]; atualiza(); dica(meio ? `Escolha pelo menos um ingrediente para a metade ${lado ? "direita" : "esquerda"}.` : "Escolha pelo menos um ingrediente.", true); return; }
      terminaMolho(); fase = "forno"; const fim = lados().flatMap((l) => itens[l].filter((id) => ing(id).incluso).map((id) => [id, l])); if (fim.length) fase = "fecha"; fim.forEach(([id, l]) => espalhaPecas(id, l)); atualiza();
      palco.scrollIntoView({ block: "nearest", behavior: calmo.matches ? "auto" : "smooth" });
      if (calmo.matches) { forno = cortes = 1; pronta(); pede(); } else { tForno = performance.now() + (fim.length ? 1300 : 0); pede(); } // o forno espera a azeitona cair
    }
    function pronta() {
      forno = cortes = 1; fase = "feita";
      const inc = (l) => inclusos.map((id) => (itens[l].includes(id) ? "" : `, sem ${ing(id).nome.toLowerCase()}`)).join("");
      const linhas = meio ? [0, 1].map((l) => `Metade ${l + 1}: ${nomes(l)}${inc(l)}`) : [`Inteira: ${nomes(0)}${inc(0)}`];
      adicionar({ montada: true, nome: `Pizza montada ${tam.nome.toLowerCase()}`, receita: receita(), info: [tam.info, massa.aba === "recheada" ? `Borda recheada com ${massa.info}` : `Massa ${massa.nome.toLowerCase()}`, ...linhas, textoAlergia()].join("\n"), preco: preco(), quando: Date.now(), q: 1 });
      atualiza();
    }
    function recomeca() { itens = [[], []]; pecas = []; forno = cortes = molho = 0; tForno = null; fase = "monta"; lado = 0; meio = false; aba = "massa"; comeca(); atualiza(); }
    function comeca() { if (!imagens || molho === 1) return; if (calmo.matches) { molho = 1; espalha(1); depoisDoMolho(); } else { espalha(0); tMolho = performance.now(); pede(); } atualiza(); }

    // ---------- arrastar ----------
    let arrastou = false;
    const naPizza = (px, py) => { const r = tela.getBoundingClientRect(), k = r.width / 2 * .97 * escala, x = (px - r.left - r.width / 2) / k, y = (py - r.top - r.height / 2) / k; return Math.hypot(x, y) <= 1.04 ? [x, y] : null; };
    function pega(e, i, b) {
      arrastou = false; if (fase !== "monta" || e.button) return;
      const x0 = e.clientX, y0 = e.clientY; let mao = null;
      const anda = (ev) => {
        if (ev.pointerId !== e.pointerId) return;
        if (!mao) { if (Math.hypot(ev.clientX - x0, ev.clientY - y0) < 8) return; arrastou = true; mao = el("div", { classe: "mt-mao", "aria-hidden": "true" }, $(".mt-foto", b).cloneNode(true)); cx.append(mao); b.classList.add("vazia"); try { b.setPointerCapture(e.pointerId); } catch { /* ponteiro já solto */ } terminaMolho(); }
        ev.preventDefault(); mao.style.transform = `translate(${ev.clientX}px,${ev.clientY}px)`;
        const p = naPizza(ev.clientX, ev.clientY), novo = p ? (meio && p[0] > 0 ? 1 : 0) : -1; if (novo !== brilho) { brilho = novo; pede(); }
      };
      const solta = (ev) => {
        if (ev.pointerId !== e.pointerId) return;
        removeEventListener("pointermove", anda); removeEventListener("pointerup", solta); removeEventListener("pointercancel", solta);
        if (!mao) return; mao.remove(); b.classList.remove("vazia"); brilho = -1; pede(); setTimeout(() => { arrastou = false; });
        const p = ev.type === "pointerup" && naPizza(ev.clientX, ev.clientY);
        if (p) { if (meio) lado = p[0] > 0 ? 1 : 0; if (!poe(i.id, lado, p)) { const t = aviso.textContent; atualiza(); dica(t, true); } }
      };
      addEventListener("pointermove", anda, { passive: false }); addEventListener("pointerup", solta); addEventListener("pointercancel", solta);
    }

    atualiza(); new ResizeObserver(mede).observe(tela); mede();
    const lista = ["massa-crua", "massa-assada", "molho", ...new Set(M.ingredientes.flatMap((i) => i.img))];
    Promise.all(lista.map(carrega)).then((r) => { imagens = Object.fromEntries(lista.map((n, k) => [n, r[k]])); mede(); pede();
      // o molho só começa quando a pizza aparece na tela
      const o = new IntersectionObserver(([v]) => { if (v.isIntersecting) { o.disconnect(); comeca(); } }, { threshold: .3 }); o.observe(tela);
    }).catch(() => { aviso.textContent = "As imagens não carregaram. Atualize a página para tentar de novo."; });
    return { recomeca, fase: () => fase, aba: abreAba };
  }

  // ---------- sozinho na página ou dentro do site ----------
  const pagina = $("#montador");
  if (pagina) { monta(pagina, { titulo: "h1", aoVerPedido: abrirPedido }); return; }
  let d, m;
  const abre = (aba) => {
    if (!d) { d = janela("j-montar", "Monte a sua pizza"); d.append(fechar(d)); }
    d.showModal();
    if (!m) m = monta(d, { aoVerPedido: () => { d.close(); abrirPedido(); } }); else if (m.fase() === "feita") m.recomeca();
    if (typeof aba === "string") m.aba(aba);
  };
  const foto = (n, c) => el("img", { src: `${PASTA}${n}.webp`, alt: "", loading: "lazy", classe: c });
  const chamada = el("section", { classe: "mt-chamada", id: "montar" }, el("div", {}, el("h2", {}, "Hoje o pizzaiolo é você"),
    el("p", {}, `Escolha a massa, arraste até ${M.limite} ingredientes e veja a pizza ficar pronta, com o preço na hora. Pode ser inteira ou meio a meio.`), el("div", { classe: "pares" }, el("button", { classe: "botao", type: "button", onclick: abre }, "Montar minha pizza"), el("button", { classe: "botao vazado", type: "button", onclick: () => abre("receitas") }, "Ver receitas"))),
    el("div", { classe: "mt-vitrine", "aria-hidden": "true" }, foto("massa-crua", "a"), foto("molho", "b"), foto("peperoni-1", "c"), foto("manjericao-1", "d"), foto("tomate-1", "e"), foto("cogumelo-1", "f"), foto("azeitona-1", "g")));
  const vaga = $("[data-montador]"); if (vaga) vaga.replaceWith(chamada); else ($("#cardapio") || document.body.lastElementChild).before(chamada);
})();
