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

  if (q.get("montador") === "1" && !cfg.montador) cfg.montador = true;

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
    // pizza montada guarda o próprio preço: vale por 12 horas, para nunca sair com preço antigo
    itens = g.filter((i) => i.q > 0 && (i.montada ? cfg.montador && Date.now() - i.quando < 432e5 && i.preco > 0 : i.bebida ? BEBIDAS.some((b) => b.id === i.bebida)
      : pizza(i.a) && (!i.b || pizza(i.b)) && tam(i.tamanho) && borda(i.borda)));
  } catch { itens = []; }
  let entrega = "entrega", local = "";
  const BAIRROS = cfg.bairros || [];
  try { local = sessionStorage.getItem(chave + ":bairro") || ""; } catch { /* sem armazenamento */ }
  if (local !== "outro" && !BAIRROS.some((b) => b.nome === local)) local = "";
  const unit = (i) => (i.montada ? i.preco : i.bebida ? BEBIDAS.find((b) => b.id === i.bebida).preco : precoPizza(i));
  const nomeItem = (i) => i.montada ? i.nome : i.bebida ? BEBIDAS.find((b) => b.id === i.bebida).nome
    : i.b ? `Meia ${pizza(i.a).nome}, meia ${pizza(i.b).nome}` : pizza(i.a).nome;
  const infoItem = (i) => i.montada ? i.info : i.bebida ? "" :
    [tam(i.tamanho).nome, i.borda !== "sem" && `borda de ${borda(i.borda).nome.toLowerCase()}`, i.obs].filter(Boolean).join(", ");
  const qtd = () => itens.reduce((s, i) => s + i.q, 0);
  const sub = () => itens.reduce((s, i) => s + i.q * unit(i), 0);
  // Entrega: taxa por bairro (ou única, se a lista estiver vazia), pedido mínimo e valor que libera a entrega grátis
  const noBairro = () => BAIRROS.find((b) => b.nome === local);
  const aCombinar = () => entrega === "entrega" && BAIRROS.length > 0 && !noBairro();
  const gratis = () => entrega === "entrega" && !aCombinar() && cfg.gratisAcima > 0 && sub() >= cfg.gratisAcima;
  const taxa = () => (entrega !== "entrega" || aCombinar() || gratis() ? 0 : noBairro() ? noBairro().taxa : cfg.taxa);
  const falta = () => (entrega === "entrega" ? Math.max(0, (cfg.pedidoMinimo || 0) - sub()) : 0);
  const mudaLocal = (v) => { local = v; try { sessionStorage.setItem(chave + ":bairro", v); } catch { /* sem armazenamento */ } $$("[data-entrega]").forEach((n) => n.dispatchEvent(new Event("mudou"))); };
  const opcoesBairro = () => [el("option", { value: "", selected: !local }, "Escolha o bairro"), ...BAIRROS.map((b) => el("option", { value: b.nome, selected: b.nome === local }, b.nome)), el("option", { value: "outro", selected: local === "outro" }, "Outro bairro")];

  function salvar() {
    try { localStorage.setItem(chave, JSON.stringify(itens)); } catch { /* sem armazenamento */ }
    $$("[data-qtd]").forEach((n) => { n.textContent = qtd(); });
    $$("[data-total]").forEach((n) => { n.textContent = fmt(sub()); });
    barra.hidden = !qtd();
    document.body.classList.toggle("tem-pedido", !!qtd());
  }
  function adicionar(novo) {
    const id = (i) => [i.nome, i.info, i.bebida, i.a, i.b, i.tamanho, i.borda, i.obs].join("|");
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

  function abrirPizza(id, meio) {
    const p = pizza(id), outras = CARDAPIO.filter((x) => x.id !== id), e = { a: id, b: meio ? outras[0].id : "", tamanho: "grande", borda: "sem", obs: "", q: 1 };
    const botao = el("button", { classe: "botao", type: "button", onclick: () => { e.obs = limpo(e.obs, 120); adicionar({ ...e }); dPizza.close(); } });
    const conta = contador(1, (d) => { e.q = Math.min(20, Math.max(1, e.q + d)); $("output", conta).textContent = e.q; ver(); }, "quantidade");
    const metadeA = el("img", { src: foto(id), alt: "" }), metadeB = el("img", { classe: "dir", alt: "", hidden: true });
    const ver = () => {
      botao.textContent = `Adicionar ${fmt(precoPizza(e) * e.q)}`;
      metadeA.classList.toggle("esq", !!e.b); metadeB.hidden = !e.b; if (e.b) metadeB.src = foto(e.b);
    };
    const metades = el("fieldset", { classe: "metades", hidden: !e.b }, el("legend", {}, "Qual é a outra metade?"), outras.map((x) => el("label", {},
      el("input", { type: "radio", name: "metade", value: x.id, checked: x.id === e.b, onchange: () => { e.b = x.id; ver(); } }), el("span", {}, el("img", { src: foto(x.id, true), alt: "" }), x.nome))));
    const divide = (v) => { metades.hidden = v === "inteira"; e.b = v === "inteira" ? "" : ($("input:checked", metades) || $("input", metades)).value; if (e.b) $(`input[value="${e.b}"]`, metades).checked = true; ver(); };
    dPizza.replaceChildren(fechar(dPizza), el("div", { classe: "foto-dupla" }, metadeA, metadeB), el("div", { classe: "corpo" },
      el("h2", {}, p.nome), el("p", {}, p.desc), el("p", { classe: "contem" }, `Contém ${p.contem}.`),
      opcoes("Como você quer", "divide", [{ id: "inteira", nome: "Inteira", i: `toda de ${p.nome}` }, { id: "meio", nome: "Meio a meio", i: "dois sabores" }], e.b ? "meio" : "inteira", (o) => o.i, divide), metades,
      opcoes("Tamanho", "tam", TAMANHOS, e.tamanho, (o) => o.info, (v) => { e.tamanho = v; ver(); }),
      opcoes("Borda", "borda", BORDAS, e.borda, (o) => (o.preco ? `+ ${fmt(o.preco)}` : "sem custo"), (v) => { e.borda = v; ver(); }),
      el("label", { classe: "campo" }, "Alguma observação?", el("input", { maxlength: "120", placeholder: "Ex.: sem cebola", oninput: (ev) => { e.obs = ev.target.value; } }))),
      el("div", { classe: "rodape-janela" }, conta, botao));
    ver(); dPizza.showModal(); dPizza.scrollTop = 0;
  }

  const ficha = { nome: "", end: "", ref: "", pag: "Pix", troco: "" };
  function abrirPedido() { desenharPedido(); if (!dPedido.open) dPedido.showModal(); }
  function desenharPedido() {
    const muda = (i, d) => { i.q += d; if (i.q < 1) itens = itens.filter((x) => x !== i); salvar(); desenharPedido(); };
    const campo = (rot, k, props = {}) => el("label", { classe: "campo" }, rot, el("input", { value: ficha[k], oninput: (e) => { ficha[k] = e.target.value; }, ...props }));
    if (!itens.length) {
      dPedido.replaceChildren(fechar(dPedido), el("div", { classe: "corpo" }, el("h2", {}, "Seu pedido está vazio"),
        el("p", {}, "Escolha uma pizza no cardápio e ela aparece aqui."), el("button", { classe: "botao", type: "button", onclick: () => { dPedido.close(); $("#cardapio")?.scrollIntoView(); } }, "Ver cardápio")));
      return;
    }
    const f = el("form", { classe: "corpo", onsubmit: (e) => { e.preventDefault(); if (!falta()) enviar(textoPedido()); } },
      el("h2", {}, "Seu pedido"),
      el("ul", { classe: "itens" }, itens.map((i) => el("li", {}, el("div", {}, el("b", {}, nomeItem(i)), el("small", {}, infoItem(i))),
        contador(i.q, (d) => muda(i, d), nomeItem(i)), el("span", {}, fmt(i.q * unit(i)))))),
      el("div", { classe: "bebidas" }, el("p", {}, "Leva uma bebida?"), BEBIDAS.map((b) => el("button", { type: "button", onclick: () => { adicionar({ bebida: b.id, q: 1 }); desenharPedido(); } }, `${b.nome}, ${fmt(b.preco)}`))),
      opcoes("Como você recebe", "entrega", [{ id: "entrega", nome: "Entrega", i: gratis() ? "grátis neste pedido" : BAIRROS.length ? "taxa pelo bairro" : `${fmt(cfg.taxa)}, ${cfg.tempo}` }, { id: "retirada", nome: "Retirada", i: "sem taxa" }], entrega, (o) => o.i, (v) => { entrega = v; desenharPedido(); }),
      campo("Seu nome", "nome", { required: true, autocomplete: "name", maxlength: "60" }),
      entrega === "entrega" && BAIRROS.length > 0 && el("label", { classe: "campo" }, "Bairro", el("select", { required: true, onchange: (e) => { mudaLocal(e.target.value); desenharPedido(); } }, opcoesBairro())),
      entrega === "entrega" && campo(BAIRROS.length ? "Rua e número" : "Endereço de entrega", "end", { required: true, autocomplete: "street-address", maxlength: "160", placeholder: local === "outro" ? "Rua, número e bairro" : BAIRROS.length ? "Ex.: Rua das Flores, 120" : "Rua, número, bairro" }),
      entrega === "entrega" && campo("Complemento ou referência", "ref", { maxlength: "100", placeholder: "Ex.: apto 32, portão azul" }),
      el("label", { classe: "campo" }, "Pagamento na entrega", el("select", { onchange: (e) => { ficha.pag = e.target.value; desenharPedido(); } },
        ["Pix", "Cartão", "Dinheiro"].map((p) => el("option", { value: p, selected: p === ficha.pag }, p)))),
      ficha.pag === "Dinheiro" && campo("Troco para quanto?", "troco", { inputmode: "numeric", maxlength: "10", placeholder: "Ex.: 100" }),
      el("dl", { classe: "contas" }, el("dt", {}, "Itens"), el("dd", {}, fmt(sub())), entrega === "entrega" && [el("dt", {}, "Entrega"), el("dd", {}, textoTaxa())],
        el("dt", { classe: "tot" }, "Total"), el("dd", { classe: "tot" }, fmt(sub() + taxa()))),
      falta() > 0 && el("p", { classe: "falta", role: "status" }, `Para entrega, o pedido mínimo é ${fmt(cfg.pedidoMinimo)}. Faltam ${fmt(falta())}.`),
      el("button", { classe: "botao", type: "submit", disabled: falta() > 0 }, "Enviar pedido pelo WhatsApp"));
    dPedido.replaceChildren(fechar(dPedido), f);
  }
  const textoTaxa = () => (gratis() ? "grátis" : !aCombinar() ? fmt(taxa()) : local ? "a combinar" : "escolha o bairro");
  function textoPedido() {
    const l = [`*Pedido para ${cfg.nome}*`, ""];
    itens.forEach((i) => { l.push(`${i.q}x ${nomeItem(i)}: ${fmt(i.q * unit(i))}`); if (infoItem(i)) infoItem(i).split("\n").forEach((x) => l.push(`   ${x}`)); });
    l.push("", `Itens: ${fmt(sub())}`); if (entrega === "entrega") l.push(`Entrega: ${textoTaxa()}`);
    l.push(`*Total: ${fmt(sub() + taxa())}*`, "", `Nome: ${ficha.nome.trim()}`,
      ...(entrega === "entrega" ? [`Entregar em: ${ficha.end.trim()}${noBairro() ? `, ${local}` : ""}`, ficha.ref.trim() && `Referência: ${ficha.ref.trim()}`].filter(Boolean) : ["Vou retirar no balcão"]),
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

  // ---------- áreas de entrega e de meio a meio: basta <div data-entrega></div> e <div data-meio></div> na página ----------
  $$("[data-entrega]").forEach((alvo) => {
    const ver = () => {
      const b = noBairro(), linhas = [cfg.pedidoMinimo > 0 && `Pedido mínimo de ${fmt(cfg.pedidoMinimo)}`, cfg.gratisAcima > 0 && `Entrega grátis a partir de ${fmt(cfg.gratisAcima)}`].filter(Boolean);
      const [valor, prazo] = b ? [fmt(b.taxa), b.tempo || cfg.tempo] : local ? ["A combinar", "A pizzaria confirma a taxa pelo WhatsApp"] : BAIRROS.length ? [`A partir de ${fmt(Math.min(...BAIRROS.map((x) => x.taxa)))}`, cfg.tempo] : [fmt(cfg.taxa), cfg.tempo];
      const pede = (como) => () => { entrega = como; if (qtd()) abrirPedido(); else { avisar(como === "entrega" ? "Escolha a pizza e a gente entrega" : "Escolha a pizza para retirar"); $("#cardapio")?.scrollIntoView(); } };
      alvo.replaceChildren(BAIRROS.length ? el("label", { classe: "campo" }, "Onde você está?", el("select", { onchange: (e) => { mudaLocal(e.target.value); } }, opcoesBairro())) : "",
        el("p", { classe: "valor", "aria-live": "polite" }, el("b", {}, valor), el("span", {}, prazo)),
        linhas.length ? el("ul", {}, linhas.map((x) => el("li", {}, x))) : "",
        el("div", { classe: "pares" }, el("button", { classe: "botao", type: "button", onclick: pede("entrega") }, "Pedir para entrega"), el("button", { classe: "botao vazado", type: "button", onclick: pede("retirada") }, "Vou retirar")));
    };
    alvo.classList.add("entregas"); alvo.addEventListener("mudou", () => { const foco = alvo.contains(document.activeElement); ver(); if (foco) $("select", alvo)?.focus(); }); ver();
  });
  $$("[data-meio]").forEach((alvo) => {
    const e = { a: CARDAPIO[1].id, b: CARDAPIO[3].id, tamanho: "grande", borda: "sem", obs: "" }, ima = el("img", { classe: "esq", alt: "" }), imb = el("img", { classe: "dir", alt: "" });
    const botao = el("button", { classe: "botao", type: "button", onclick: () => adicionar({ ...e, b: e.a === e.b ? "" : e.b, q: 1 }) });
    const ver = () => { ima.src = foto(e.a); imb.src = foto(e.b); botao.textContent = `Adicionar ${fmt(precoPizza(e))}`; };
    const lista = (rot, k) => el("label", { classe: "campo" }, rot, el("select", { onchange: (ev) => { e[k] = ev.target.value; ver(); } }, CARDAPIO.map((p) => el("option", { value: p.id, selected: p.id === e[k] }, `${p.nome}, ${fmt(p.preco)}`))));
    alvo.classList.add("meio"); alvo.append(el("div", { classe: "foto-dupla" }, ima, imb), el("div", { classe: "escolhe" }, el("div", { classe: "pares" }, lista("Primeira metade", "a"), lista("Segunda metade", "b")),
      opcoes("Tamanho", "tam-meio", TAMANHOS, e.tamanho, (o) => o.info, (v) => { e.tamanho = v; ver(); }),
      el("p", { classe: "contem" }, cfg.meioAMeio === "maior" ? "Vale o preço da metade mais cara." : "O preço é a média das duas metades."), botao)); ver();
  });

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
  window.Casa = { cfg, $, $$, el, fmt, foto, pizza, precoPizza, adicionar, abrirPizza, abrirPedido, janela, fechar };

  // Montador de pizza (opcional): só carrega quando config.js tem montador: true
  if (cfg.montador) {
    const pasta = "../montador/";
    document.head.append(el("link", { rel: "stylesheet", href: pasta + "montador.css" }));
    ["opcoes.js", "montador.js"].forEach((f) => { const s = el("script", { src: pasta + f }); s.async = false; document.body.append(s); });
  }
})();
