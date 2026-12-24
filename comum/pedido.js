// Motor comum dos modelos: dados da casa, carrinho, meio a meio, WhatsApp e reserva.
// Não precisa editar: tudo o que muda por cliente está em config.js e cardapio.js.
(() => {
  const base = window.CONFIG, q = new URLSearchParams(base.demo ? location.search : ""); // só a demonstração aceita dados pelo link
  const limpo = (v, n) => (v || "").replace(/\s+/g, " ").trim().slice(0, n);
  // Demonstração personalizada: ?nome=Pizzaria do João&cidade=Santos SP&zap=5513999998888
  const cfg = { ...base };
  if (limpo(q.get("nome"), 40)) cfg.nome = limpo(q.get("nome"), 40);
  if (limpo(q.get("cidade"), 40)) { cfg.cidade = limpo(q.get("cidade"), 40); cfg.endereco = "Seu endereço aqui"; }
  if (q.get("zap")) cfg.whatsapp = q.get("zap");
  cfg.whatsapp = (cfg.whatsapp || "").replace(/\D/g, "").slice(0, 15);

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const el = (tag, props = {}, ...filhos) => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) {
      if (v == null || v === false) continue;
      if (k.startsWith("on")) n.addEventListener(k.slice(2), v);
      else if (k in n && typeof v !== "string") n[k] = v;
      else n.setAttribute(k === "classe" ? "class" : k, v);
    }
    n.append(...filhos.flat().filter((f) => f != null && f !== false));
    return n;
  };
  const fmt = (v) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  const foto = (id, p) => `../comum/fotos/${id}${p ? "-p" : ""}.webp`;
  const pizza = (id) => CARDAPIO.find((p) => p.id === id);
  const tam = (id) => TAMANHOS.find((t) => t.id === id);
  const borda = (id) => BORDAS.find((b) => b.id === id);
  const arred = (v) => Math.round(v * 10) / 10;

  function precoPizza({ a, b, tamanho, borda: bd }) {
    const pa = pizza(a).preco, pb = b ? pizza(b).preco : pa;
    const cheio = cfg.meioAMeio === "maior" ? Math.max(pa, pb) : (pa + pb) / 2;
    return arred(cheio * tam(tamanho).fator) + borda(bd).preco;
  }

  // ---------- textos da casa ----------
  $$("[data-cfg]").forEach((n) => { n.textContent = cfg[n.dataset.cfg] ?? ""; });
  document.title = `${cfg.nome} | ${cfg.titulo}`;

  const minutos = (h) => { const [a, b] = h.split(":").map(Number); return a * 60 + (b || 0); };
  function aberto(d = new Date()) {
    const agora = d.getHours() * 60 + d.getMinutes(), ini = minutos(cfg.abre);
    let fim = minutos(cfg.fecha); if (fim <= ini) fim += 1440;
    const ontem = (d.getDay() + 6) % 7;
    return (cfg.dias.includes(d.getDay()) && agora >= ini && agora < fim) ||
      (cfg.dias.includes(ontem) && agora + 1440 < fim);
  }
  $$("[data-status]").forEach((n) => {
    const a = aberto(); n.dataset.status = a ? "aberto" : "fechado";
    n.textContent = a ? `Aberto até ${cfg.fecha}` : `Abre às ${cfg.abre}`;
  });

  // ---------- carrinho ----------
  const chave = "pedido:" + location.pathname + ":" + cfg.nome;
  let itens = [];
  try {
    const g = JSON.parse(localStorage.getItem(chave)) || [];
    itens = g.filter((i) => i.q > 0 && (i.bebida ? BEBIDAS.some((b) => b.id === i.bebida)
      : pizza(i.a) && (!i.b || pizza(i.b)) && tam(i.tamanho) && borda(i.borda)));
  } catch { itens = []; }
  let entrega = "entrega";
  const unit = (i) => (i.bebida ? BEBIDAS.find((b) => b.id === i.bebida).preco : precoPizza(i));
  const nomeItem = (i) => i.bebida ? BEBIDAS.find((b) => b.id === i.bebida).nome
    : i.b ? `Meia ${pizza(i.a).nome}, meia ${pizza(i.b).nome}` : pizza(i.a).nome;
  const infoItem = (i) => i.bebida ? "" :
    [tam(i.tamanho).nome, i.borda !== "sem" && `borda de ${borda(i.borda).nome.toLowerCase()}`, i.obs].filter(Boolean).join(", ");
  const qtd = () => itens.reduce((s, i) => s + i.q, 0);
  const sub = () => itens.reduce((s, i) => s + i.q * unit(i), 0);
  const taxa = () => (entrega === "entrega" ? cfg.taxa : 0);

  function salvar() {
    try { localStorage.setItem(chave, JSON.stringify(itens)); } catch { /* sem armazenamento */ }
    $$("[data-qtd]").forEach((n) => { n.textContent = qtd(); });
    $$("[data-total]").forEach((n) => { n.textContent = fmt(sub()); });
    barra.hidden = !qtd();
    document.body.classList.toggle("tem-pedido", !!qtd());
  }
  function adicionar(novo) {
    const id = (i) => [i.bebida, i.a, i.b, i.tamanho, i.borda, i.obs].join("|");
    const ja = itens.find((i) => id(i) === id(novo));
    if (ja) ja.q = Math.min(99, ja.q + novo.q); else itens.push(novo);
    salvar(); avisar(`${nomeItem(novo)} no pedido`);
  }

  // ---------- janelas ----------
  const janela = (classe, rotulo) => {
    const d = el("dialog", { classe: `janela ${classe}`, "aria-label": rotulo });
    d.addEventListener("click", (e) => { if (e.target === d) d.close(); });
    document.body.append(d); return d;
  };
  const fechar = (d) => el("button", { classe: "fechar", type: "button", "aria-label": "Fechar", onclick: () => d.close() }, "×");
  const dPizza = janela("j-pizza", "Montar a pizza"), dPedido = janela("j-pedido", "Seu pedido"), dZap = janela("j-zap", "Mensagem do pedido");
  const aviso = el("div", { classe: "aviso", role: "status" }); document.body.append(aviso);
  let tAviso;
  function avisar(t) { aviso.textContent = t; aviso.classList.add("on"); clearTimeout(tAviso); tAviso = setTimeout(() => aviso.classList.remove("on"), 2400); }
  const barra = el("button", { classe: "barra-pedido", type: "button", onclick: () => abrirPedido() },
    el("span", {}, "Ver pedido (", el("b", { "data-qtd": "" }), ")"), el("b", { "data-total": "" }));
  document.body.append(barra);

  const opcoes = (legenda, nome, lista, atual, extra, muda) => el("fieldset", { classe: "opcoes" }, el("legend", {}, legenda),
    lista.map((o) => el("label", {}, el("input", { type: "radio", name: nome, value: o.id, checked: o.id === atual, onchange: () => muda(o.id) }),
      el("span", {}, el("b", {}, o.nome), el("small", {}, extra(o))))));
  const contador = (v, muda, rot) => el("div", { classe: "contador" },
    el("button", { type: "button", "aria-label": `Diminuir ${rot}`, onclick: () => muda(-1) }, "−"),
    el("output", {}, String(v)),
    el("button", { type: "button", "aria-label": `Aumentar ${rot}`, onclick: () => muda(1) }, "+"));

  function abrirPizza(id) {
    const p = pizza(id), e = { a: id, b: "", tamanho: "grande", borda: "sem", obs: "", q: 1 };
    const botao = el("button", { classe: "botao", type: "button", onclick: () => { e.obs = limpo(e.obs, 120); adicionar({ ...e }); dPizza.close(); } });
    const conta = contador(1, (d) => { e.q = Math.min(20, Math.max(1, e.q + d)); $("output", conta).textContent = e.q; ver(); }, "quantidade");
    const metadeA = el("img", { src: foto(id), alt: "" }), metadeB = el("img", { classe: "dir", alt: "", hidden: true });
    const ver = () => {
      botao.textContent = `Adicionar ${fmt(precoPizza(e) * e.q)}`;
      metadeA.classList.toggle("esq", !!e.b); metadeB.hidden = !e.b; if (e.b) metadeB.src = foto(e.b);
    };
    dPizza.replaceChildren(fechar(dPizza), el("div", { classe: "foto-dupla" }, metadeA, metadeB), el("div", { classe: "corpo" },
      el("h2", {}, p.nome), el("p", {}, p.desc), el("p", { classe: "contem" }, `Contém ${p.contem}.`),
      opcoes("Tamanho", "tam", TAMANHOS, e.tamanho, (o) => o.info, (v) => { e.tamanho = v; ver(); }),
      opcoes("Borda", "borda", BORDAS, e.borda, (o) => (o.preco ? `+ ${fmt(o.preco)}` : "sem custo"), (v) => { e.borda = v; ver(); }),
      el("label", { classe: "campo" }, "Outra metade", el("select", { onchange: (ev) => { e.b = ev.target.value; ver(); } },
        el("option", { value: "" }, `Inteira de ${p.nome}`), CARDAPIO.filter((x) => x.id !== id).map((x) => el("option", { value: x.id }, `Meia ${x.nome}`)))),
      el("label", { classe: "campo" }, "Alguma observação?", el("input", { maxlength: "120", placeholder: "Ex.: sem cebola", oninput: (ev) => { e.obs = ev.target.value; } }))),
      el("div", { classe: "rodape-janela" }, conta, botao));
    ver(); dPizza.showModal(); dPizza.scrollTop = 0;
  }

  const ficha = { nome: "", end: "", pag: "Pix", troco: "" };
  function abrirPedido() { desenharPedido(); if (!dPedido.open) dPedido.showModal(); }
  function desenharPedido() {
    const muda = (i, d) => { i.q += d; if (i.q < 1) itens = itens.filter((x) => x !== i); salvar(); desenharPedido(); };
    const campo = (rot, k, props = {}) => el("label", { classe: "campo" }, rot, el("input", { value: ficha[k], oninput: (e) => { ficha[k] = e.target.value; }, ...props }));
    if (!itens.length) {
      dPedido.replaceChildren(fechar(dPedido), el("div", { classe: "corpo" }, el("h2", {}, "Seu pedido está vazio"),
        el("p", {}, "Escolha uma pizza no cardápio e ela aparece aqui."), el("button", { classe: "botao", type: "button", onclick: () => { dPedido.close(); $("#cardapio")?.scrollIntoView(); } }, "Ver cardápio")));
      return;
    }
    const f = el("form", { classe: "corpo", onsubmit: (e) => { e.preventDefault(); enviar(textoPedido()); } },
      el("h2", {}, "Seu pedido"),
      el("ul", { classe: "itens" }, itens.map((i) => el("li", {}, el("div", {}, el("b", {}, nomeItem(i)), el("small", {}, infoItem(i))),
        contador(i.q, (d) => muda(i, d), nomeItem(i)), el("span", {}, fmt(i.q * unit(i)))))),
      el("div", { classe: "bebidas" }, el("p", {}, "Leva uma bebida?"), BEBIDAS.map((b) => el("button", { type: "button", onclick: () => { adicionar({ bebida: b.id, q: 1 }); desenharPedido(); } }, `${b.nome}, ${fmt(b.preco)}`))),
      opcoes("Como você recebe", "entrega", [{ id: "entrega", nome: "Entrega", i: `${fmt(cfg.taxa)}, ${cfg.tempo}` }, { id: "retirada", nome: "Retirada", i: "sem taxa" }], entrega, (o) => o.i, (v) => { entrega = v; desenharPedido(); }),
      campo("Seu nome", "nome", { required: true, autocomplete: "name", maxlength: "60" }),
      entrega === "entrega" && campo("Endereço de entrega", "end", { required: true, autocomplete: "street-address", maxlength: "160", placeholder: "Rua, número, bairro" }),
      el("label", { classe: "campo" }, "Pagamento na entrega", el("select", { onchange: (e) => { ficha.pag = e.target.value; desenharPedido(); } },
        ["Pix", "Cartão", "Dinheiro"].map((p) => el("option", { value: p, selected: p === ficha.pag }, p)))),
      ficha.pag === "Dinheiro" && campo("Troco para quanto?", "troco", { inputmode: "numeric", maxlength: "10", placeholder: "Ex.: 100" }),
      el("dl", { classe: "contas" }, el("dt", {}, "Itens"), el("dd", {}, fmt(sub())), taxa() > 0 && [el("dt", {}, "Entrega"), el("dd", {}, fmt(taxa()))],
        el("dt", { classe: "tot" }, "Total"), el("dd", { classe: "tot" }, fmt(sub() + taxa()))),
      el("button", { classe: "botao", type: "submit" }, "Enviar pedido pelo WhatsApp"));
    dPedido.replaceChildren(fechar(dPedido), f);
  }
  function textoPedido() {
    const l = [`*Pedido para ${cfg.nome}*`, ""];
    itens.forEach((i) => { l.push(`${i.q}x ${nomeItem(i)}: ${fmt(i.q * unit(i))}`); if (infoItem(i)) l.push(`   ${infoItem(i)}`); });
    l.push("", `Itens: ${fmt(sub())}`); if (taxa()) l.push(`Entrega: ${fmt(taxa())}`);
    l.push(`*Total: ${fmt(sub() + taxa())}*`, "", `Nome: ${ficha.nome.trim()}`,
      entrega === "entrega" ? `Entregar em: ${ficha.end.trim()}` : "Vou retirar no balcão",
      `Pagamento: ${ficha.pag}${ficha.pag === "Dinheiro" && ficha.troco.trim() ? `, troco para R$ ${ficha.troco.trim()}` : ""}`);
    return l.join("\n");
  }
  // Com WhatsApp cadastrado abre a conversa; sem número, mostra como a mensagem chegaria.
  function enviar(texto) {
    if (cfg.whatsapp.length >= 12) { window.open(`https://wa.me/${cfg.whatsapp}?text=${encodeURIComponent(texto)}`, "_blank", "noopener"); return; }
    dZap.replaceChildren(fechar(dZap), el("div", { classe: "corpo" }, el("h2", {}, "É assim que chega no seu WhatsApp"),
      el("div", { classe: "conversa" }, el("p", {}, texto.replaceAll("*", ""))),
      el("p", {}, "Este site é uma demonstração, nenhum pedido foi enviado. Na versão da sua pizzaria, a conversa abre direto no número da casa."),
      el("button", { classe: "botao", type: "button", onclick: () => dZap.close() }, "Voltar ao site")));
    dZap.showModal();
  }

  // ---------- cardápio e reserva ----------
  $$("[data-cardapio]").forEach((alvo) => {
    [...new Set(CARDAPIO.map((p) => p.grupo))].forEach((g) => alvo.append(el("section", { classe: "grupo" }, el("h3", {}, g),
      el("ul", {}, CARDAPIO.filter((p) => p.grupo === g).map((p) => el("li", {}, el("button", { type: "button", classe: "prato", onclick: () => abrirPizza(p.id) },
        el("img", { src: foto(p.id, true), alt: "", loading: "lazy", width: "420", height: "420" }),
        el("span", { classe: "txt" }, el("b", {}, p.nome), el("span", {}, p.desc)), el("span", { classe: "preco" }, fmt(p.preco)))))))));
  });
  $$("form[data-reserva]").forEach((f) => {
    const hoje = new Date(), iso = new Date(hoje - hoje.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
    f.elements.data.min = iso; f.elements.data.value = iso;
    f.addEventListener("submit", (e) => {
      e.preventDefault(); const d = Object.fromEntries(new FormData(f));
      enviar([`*Reserva para ${cfg.nome}*`, "", `Nome: ${d.nome.trim()}`, `Pessoas: ${d.pessoas}`, `Dia: ${d.data.split("-").reverse().join("/")} às ${d.hora}`].join("\n"));
    });
  });
  $$("[data-abrir-pedido]").forEach((n) => n.addEventListener("click", abrirPedido));
  if (cfg.demo) document.body.append(el("p", { classe: "demo" }, "Site de demonstração. Fotos, preços e endereço são ilustrativos."));
  salvar();
  window.Casa = { cfg, $, $$, el, fmt, foto, pizza, precoPizza, adicionar, abrirPizza, abrirPedido };
})();
