// Sistema da pizzaria: Caixa (pedidos e salão), Pizzaiolo, Entregas e Gestão.
// Lê e muda os mesmos pedidos que o cliente acompanha no site (../comum/loja.js).
(() => {
  const url = new URLSearchParams(location.search), nome = (url.get("nome") || "Forno da Vila").replace(/\s+/g, " ").trim().slice(0, 40), $ = (s) => document.querySelector(s);
  Loja.abre(nome); $("#casa").textContent = nome; document.title = `Sistema | ${nome}`;
  const el = (tag, props = {}, ...filhos) => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) { if (v == null || v === false) continue; if (k.startsWith("on")) n.addEventListener(k.slice(2), v); else n.setAttribute(k === "classe" ? "class" : k, v === true ? "" : v); }
    n.append(...filhos.flat(3).filter((f) => f != null && f !== false && f !== "")); return n;
  };
  const MIN = 6e4, fmt = (v) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" }), num = (v) => v.toLocaleString("pt-BR", { maximumFractionDigits: 2 });
  const iso = (d) => new Date(d - d.getTimezoneOffset() * MIN).toISOString().slice(0, 10), dataBr = (s) => s.split("-").reverse().slice(0, 2).join("/");
  // o dia da pizzaria vira às 5 da manhã, para a noite não se dividir em duas
  const expediente = (t) => new Date(t - 300 * MIN).toDateString(), hoje = (t) => expediente(t) === expediente(Date.now()), soma = (l, f) => l.reduce((s, x) => s + f(x), 0);
  const bt = (txt, onclick, classe = "", extra = {}) => el("button", { type: "button", classe: `bt ${classe}`, onclick, ...extra }, txt);
  const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;

  // ---------- regras do pedido ----------
  const limite = (o) => { const m = (o.tempo || "").match(/\d+/g); return o.criado + (o.mesa ? 35 : m ? +(m[1] || m[0]) : 60) * MIN; };
  const atrasado = (o) => Loja.aberto(o) && o.status !== "pagar" && Date.now() > limite(o);
  const pago = (o) => o.status !== "cancelado" && (!!o.recebido || (o.online && o.status !== "pagar"));
  const pagoEm = (o) => o.recebido || o.hist.pago || o.criado;
  const tipo = (o) => (o.mesa ? `Mesa ${o.mesa}` : o.retirada ? "Retirada" : "Entrega");
  const troco = (o) => { const m = (o.pag || "").match(/troco para R\$ ?([\d.,]+)/); const v = m ? +m[1].replace(/\./g, "").replace(",", ".") - o.total : 0; return v > 0 ? v : 0; };
  const conta = (l, n) => l.filter((o) => o.mesa === n && o.status !== "cancelado" && !o.recebido);
  const quando = (o) => atrasado(o) ? el("span", { classe: "atraso" }, `Atrasado, era até ${Loja.hora(limite(o))}`) : el("small", {}, `Feito às ${Loja.hora(o.criado)}, até ${Loja.hora(limite(o))}`);
  const itens = (o) => el("ul", { classe: "itens" }, o.itens.map((i) => el("li", {}, el("b", {}, `${i.q}x ${i.nome}`), i.info && el("small", {}, i.info))));
  const dinheiro = (o) => o.status === "pagar" ? el("p", { classe: "dinheiro espera" }, el("b", {}, "Aguardando pagamento"), el("small", {}, o.pag))
    : pago(o) ? el("p", { classe: "dinheiro ok" }, el("b", {}, o.online ? "Pago pelo site" : "Pago"), el("small", {}, o.online ? o.pag.replace(" pelo site", "") : o.forma || o.pag))
    : o.mesa ? el("p", { classe: "dinheiro" }, el("b", {}, "Na conta da mesa"), el("small", {}, "Paga ao fechar"))
    : el("p", { classe: "dinheiro cobra" }, el("b", {}, `Receber ${o.retirada ? "no balcão" : "na entrega"}`), el("small", {}, o.pag.replace(/ na (entrega|retirada)/, "")), troco(o) > 0 && el("small", {}, `Levar ${fmt(troco(o))} de troco`));
  const zap = (o) => `https://wa.me/${o.tel.length <= 11 ? "55" + o.tel : o.tel}?text=${encodeURIComponent(`Olá, ${o.nome}! Seu pedido nº ${o.num} na ${nome}: ${Loja.nomeStatus(o).toLowerCase()}.`)}`;
  const muda = (o, s) => () => { if (s === "cancelado" && !confirm(`Cancelar o pedido nº ${o.num}? O cliente vai ver que foi cancelado.`)) return; Loja.mudar(o.num, s); };
  const receber = (o, forma) => Loja.editar(o.num, (x) => { x.recebido = Date.now(); x.forma = forma; });

  // ---------- cardápio e ficha técnica ----------
  const sabor = (id) => CARDAPIO.find((p) => p.id === id), bebida = (id) => BEBIDAS.find((b) => b.id === id), acha = (l, id) => l.find((x) => x.id === id) || l[0];
  function linha(c) {
    if (c.montada) return { q: c.q, nome: c.nome, info: c.info, grupo: "Montadas pelo cliente", valor: c.q * c.preco };
    if (c.bebida) { const b = bebida(c.bebida); return { q: c.q, nome: b.nome, info: "", grupo: "Bebidas", valor: c.q * b.preco }; }
    const a = sabor(c.a), b = c.b && sabor(c.b), bo = acha(BORDAS, c.borda), un = Math.round(((b ? (a.preco + b.preco) / 2 : a.preco) * acha(TAMANHOS, c.tamanho).fator + bo.preco) * 10) / 10;
    return { q: c.q, nome: b ? `Meia ${a.nome}, meia ${b.nome}` : a.nome, info: [acha(TAMANHOS, c.tamanho).nome, bo.id !== "sem" && `borda de ${bo.nome.toLowerCase()}`, c.obs].filter(Boolean).join(", "), grupo: "Pizzas", valor: Math.round(c.q * un * 100) / 100 };
  }
  // devolve cada parte da pizza com os ingredientes e o peso de cada um
  function ficha(c) {
    if (!c || c.bebida) return [];
    const t = FICHA.tamanhos[c.montada ? c.receita?.tam : c.tamanho] || 1, peso = (f, partes) => (f ? Math.max(1, Math.round(f[1] * t / partes)) : 0), porNome = (n) => FICHA.itens.find((f) => f[2].includes(n) || f[0] === n), partes = [];
    if (c.montada) {
      const lados = c.receita?.itens || []; if (!lados.length) return [];
      lados.forEach((ids, k) => partes.push({ nome: lados.length > 1 ? (k ? "Segunda metade" : "Primeira metade") : "Pizza inteira", itens: ["Molho de tomate", ...ids.filter((x) => x !== "azeitona"), "Azeitona preta"].map((x) => { const f = FICHA.itens.find((i) => i[3] === x) || porNome(x); return { nome: f ? f[0] : x, estoque: f?.[0], g: peso(f, lados.length) }; }) }));
    } else {
      const s = [sabor(c.a), c.b && sabor(c.b)].filter(Boolean);
      s.forEach((p) => partes.push({ nome: s.length > 1 ? `Meia ${p.nome}` : p.nome, itens: (p.ing || []).map((n) => { const f = porNome(n); return { nome: n, estoque: f?.[0], g: peso(f, s.length) }; }) }));
    }
    const b = c.montada ? (c.receita?.massa || "").replace("borda-", "") : c.borda, fb = FICHA.itens.find((f) => f[3] === b);
    if (fb && b !== "sem") partes.push({ nome: "Borda recheada", itens: [{ nome: fb[0], estoque: fb[0], g: Math.round(FICHA.borda * t) }] });
    return partes;
  }
  const grandeza = (g) => (g >= 1000 ? `${num(g / 1000)} kg` : `${num(g)} g`);
  // ao ir para o forno, a pizza sai do estoque; ao desfazer, volta
  function baixa(o, x, sinal) {
    Loja.casa((c) => { const tira = (n, v) => { const e = (c.estoque || []).find((i) => i.nome === n); if (e) e.qtd = Math.round((e.qtd - sinal * v) * 1000) / 1000; };
      ficha(x.c).forEach((p) => p.itens.forEach((i) => i.g && tira(i.estoque, x.i.q * i.g / 1000))); tira("Massa (bola)", x.i.q); if (!o.mesa) tira("Caixa de pizza", x.i.q); });
  }

  // ---------- janelas ----------
  const jan = $("#janela"); jan.addEventListener("click", (e) => { if (e.target === jan) jan.close(); });
  const abre = (titulo, ...corpo) => { jan.replaceChildren(el("div", { classe: "corpo" }, el("div", { classe: "topo" }, el("h2", {}, titulo), bt("Fechar", () => jan.close(), "leve")), ...corpo.filter(Boolean))); if (!jan.open) jan.showModal(); jan.scrollTop = 0; };
  const campo = (rot, name, props = {}, ops) => el("label", { classe: "campo" }, rot, ops ? el("select", { name, ...props }, ops.map(([v, t]) => el("option", { value: v, selected: String(props.value) === String(v) }, t))) : el("input", { name, required: true, maxlength: "60", autocomplete: "off", ...props }));
  const formulario = (titulo, campos, botao, fn) => abre(titulo, el("form", { onsubmit: (e) => { e.preventDefault(); const d = Object.fromEntries(new FormData(e.target)); jan.close(); fn(d); } }, campos, el("button", { classe: "bt vai", type: "submit" }, botao)));
  const FORMAS = [["Pix", "Pix"], ["Cartão", "Cartão"], ["Dinheiro", "Dinheiro"]];

  function novoPedido(mesa) {
    const car = [], est = { onde: mesa ? String(mesa) : "balcao", nome: "", a: CARDAPIO[0].id, b: "", tamanho: "grande", borda: "sem", obs: "" };
    const sel = (rot, k, ops) => campo(rot, k, { value: est[k], onchange: (e) => { est[k] = e.target.value; ver(); } }, ops);
    const ocupadas = () => (Loja.casa().mesas || []).filter((m) => m.pessoas);
    function ver() {
      const itensPed = car.map(linha), total = soma(itensPed, (i) => i.valor);
      abre(mesa ? `Pedido da mesa ${mesa}` : "Novo pedido",
        !mesa && el("div", { classe: "pares" }, sel("Para onde", "onde", [["balcao", "Balcão, cliente retira"], ...ocupadas().map((m) => [m.n, `Mesa ${m.n}, ${m.nome}`])]), est.onde === "balcao" && campo("Nome do cliente", "nome", { value: est.nome, oninput: (e) => { est.nome = e.target.value; } })),
        el("div", { classe: "pares" }, sel("Sabor", "a", CARDAPIO.map((p) => [p.id, p.nome])), sel("Outra metade", "b", [["", "Pizza inteira"], ...CARDAPIO.filter((p) => p.id !== est.a).map((p) => [p.id, p.nome])]), sel("Tamanho", "tamanho", TAMANHOS.map((t) => [t.id, t.nome])), sel("Borda", "borda", BORDAS.map((b) => [b.id, b.nome]))),
        campo("Observação", "obs", { required: false, value: est.obs, placeholder: "Ex.: sem cebola", oninput: (e) => { est.obs = e.target.value; } }),
        bt("Colocar esta pizza", () => { car.push({ a: est.a, b: est.b === est.a ? "" : est.b, tamanho: est.tamanho, borda: est.borda, obs: est.obs.trim(), q: 1 }); est.obs = ""; est.b = ""; ver(); }),
        el("div", { classe: "bts" }, BEBIDAS.map((b) => bt(`+ ${b.nome}`, () => { const ja = car.find((c) => c.bebida === b.id); if (ja) ja.q++; else car.push({ bebida: b.id, q: 1 }); ver(); }, "leve"))),
        el("ul", { classe: "lista" }, itensPed.map((i, k) => el("li", {}, el("span", {}, el("b", {}, `${i.q}x ${i.nome}`), i.info && el("small", {}, i.info)), el("span", {}, fmt(i.valor), " ", bt("Tirar", () => { car.splice(k, 1); ver(); }, "tira mini", { "aria-label": `Tirar ${i.nome}` }))))),
        bt(car.length ? `Enviar ao pizzaiolo, ${fmt(total)}` : "Escolha pelo menos um item", () => {
          const n = est.onde === "balcao" ? 0 : +est.onde, so = car.every((c) => c.bebida);
          const p = Loja.novo({ interno: true, mesa: n || undefined, nome: n ? `Mesa ${n}` : est.nome.trim() || "Cliente do balcão", tel: "", retirada: true, end: "", ref: "", tempo: "20 a 35 min", itens: itensPed, carrinho: car, pizzas: soma(car, (c) => (c.bebida ? 0 : c.q)), desconto: 0, motivo: "", textoTaxa: "", total: Math.round(total * 100) / 100, online: false, pag: n ? "Na mesa" : "Pagar na retirada" });
          jan.close(); Loja.mudar(p.num, "preparo"); if (so) Loja.mudar(p.num, n ? "entregue" : "saiu");
        }, "vai", { disabled: !car.length }));
    }
    ver();
  }
  const cobra = (o, depois) => formulario(`Receber do pedido nº ${o.num}`, [el("p", { classe: "grande" }, fmt(o.total)), campo("Como o cliente pagou", "forma", { value: (o.pag || "").split(" ")[0] }, FORMAS)], "Confirmar pagamento", (d) => { receber(o, d.forma); if (depois) Loja.mudar(o.num, depois); });

  // ---------- Caixa: pedidos ----------
  function cartaoCaixa(o) {
    const piz = Loja.pizzas(o), feitas = piz.filter((x) => x.p.pronta).length, pronto = o.status === "preparo" && Loja.pronto(o);
    const acoes = { pagar: () => [bt("Confirmar pagamento", muda(o, "pago"), "vai")], pago: () => [bt("Enviar ao pizzaiolo", muda(o, "preparo"), "vai")],
      preparo: () => [bt(o.mesa ? "Levado à mesa" : o.retirada ? "Pronto no balcão" : "Saiu para entrega", muda(o, o.mesa ? "entregue" : "saiu"), pronto ? "fim" : "")],
      saiu: () => [pago(o) || !o.retirada ? bt(o.retirada ? "Cliente retirou" : "Marcar entregue", muda(o, "entregue"), "fim") : bt("Receber e entregar", () => cobra(o, "entregue"), "fim")] }[o.status]();
    return el("li", { classe: `cartao${pronto ? " pronto" : ""}` }, el("div", { classe: "cab" }, el("b", {}, `Nº ${o.num}`), el("b", {}, fmt(o.total))),
      el("div", {}, el("span", { classe: "tipo" }, tipo(o)), !o.mesa && el("b", {}, o.nome), o.end && el("small", {}, o.end), o.entregador && el("small", {}, `Com ${o.entregador}`)), quando(o),
      o.status === "preparo" && piz.length > 0 && el("p", { classe: "forno" }, pronto ? "Tudo pronto, pode sair" : feitas ? `${feitas} de ${piz.length} prontas` : Loja.noForno(o) ? "No forno" : "Na fila do pizzaiolo"),
      itens(o), dinheiro(o), el("div", { classe: "bts" }, acoes, ["pagar", "pago"].includes(o.status) && bt("Cancelar", muda(o, "cancelado"), "tira")));
  }
  function caixaPedidos(l) {
    const FILAS = [["novos", "Pedidos novos", (o) => ["pagar", "pago"].includes(o.status)], ["andamento", "Em andamento", (o) => o.status === "preparo"], ["entrega", "Saiu para entrega", (o) => o.status === "saiu" && !o.retirada], ["balcao", "Esperando no balcão", (o) => o.status === "saiu" && o.retirada]];
    const fim = l.filter((o) => !Loja.aberto(o) && !o.mesa && hoje(o.criado)).reverse().slice(0, 8);
    return [el("div", { classe: "filas" }, FILAS.map(([s, t, f]) => { const x = l.filter(f).sort((a, b) => a.criado - b.criado); return el("section", { classe: "fila", "data-s": s }, el("h2", {}, t, el("span", {}, String(x.length))), el("ul", {}, x.length ? x.map(cartaoCaixa) : el("li", { classe: "vazio" }, "Nenhum agora"))); })),
      fim.length > 0 && el("section", { classe: "bloco" }, el("h2", {}, "Finalizados hoje"), tabela(["Pedido", "Cliente", "Como", "Pagamento", "Valor"], fim.map((o) => [`Nº ${o.num}`, o.nome, Loja.nomeStatus(o), o.status === "cancelado" ? "Cancelado" : o.forma || o.pag, fmt(o.total)])))];
  }

  // ---------- Caixa: salão e reservas ----------
  const mesaDe = (c, n) => c.mesas.find((m) => m.n === n), instante = (r) => new Date(`${r.dia}T${r.hora}`).getTime();
  const reservaDa = (c, n) => (c.reservas || []).filter((r) => r.mesa === n && !r.chegou && instante(r) < Date.now() + 12 * 60 * MIN && instante(r) > Date.now() - 120 * MIN).sort((a, b) => instante(a) - instante(b))[0];
  const senta = (n, quem, pessoas, reservada, id) => Loja.casa((c) => { Object.assign(mesaDe(c, n), { nome: quem, pessoas: +pessoas || 1, desde: Date.now(), reservada }); const r = id && c.reservas.find((x) => x.id === id); if (r) { r.chegou = true; r.mesa = n; } });
  function fecharConta(m) {
    const ped = conta(Loja.ler(), m.n), total = soma(ped, (o) => o.total), falta = ped.filter(Loja.aberto).length;
    if (!ped.length) { if (confirm(`Liberar a mesa ${m.n}? Ela não tem consumo.`)) libera(m.n); return; }
    formulario(`Conta da mesa ${m.n}`, [el("ul", { classe: "lista" }, ped.flatMap((o) => o.itens).map((i) => el("li", {}, el("span", {}, `${i.q}x ${i.nome}`), el("span", {}, fmt(i.valor))))), el("p", { classe: "grande" }, fmt(total)), el("p", {}, `${plural(m.pessoas, "pessoa", "pessoas")}, ${fmt(total / m.pessoas)} para cada`), falta > 0 && el("p", { classe: "obs" }, "Ainda há pedido desta mesa sendo preparado."), campo("Como pagaram", "forma", {}, FORMAS)], "Receber e liberar a mesa", (d) => {
      const nums = ped.map((o) => o.num); Loja.gravar(Loja.ler().map((o) => nums.includes(o.num) ? { ...o, recebido: Date.now(), forma: d.forma } : o)); libera(m.n);
    });
  }
  const libera = (n) => Loja.casa((c) => { Object.assign(mesaDe(c, n), { nome: "", pessoas: 0, desde: 0, reservada: false }); });
  function novaReserva() {
    const c = Loja.casa(), t = new Date(Math.ceil((Date.now() + 60 * MIN) / (30 * MIN)) * 30 * MIN);
    formulario("Nova reserva", [el("div", { classe: "pares" }, campo("Nome", "nome"), campo("Pessoas", "pessoas", { type: "number", min: "1", max: "40", value: "4" }), campo("Dia", "dia", { type: "date", value: iso(t), min: iso(new Date()) }), campo("Hora", "hora", { type: "time", value: Loja.hora(t) }), campo("Mesa", "mesa", { value: "0" }, [[0, "Escolher depois"], ...c.mesas.map((m) => [m.n, `Mesa ${m.n}, ${m.lugares} lugares`])]), campo("Pediu por", "origem", {}, [["telefone", "Telefone"], ["WhatsApp", "WhatsApp"], ["balcão", "Pessoalmente"]]))], "Guardar reserva", (d) => Loja.casa((x) => { x.reservas.push({ id: Date.now(), nome: d.nome.trim(), pessoas: +d.pessoas, dia: d.dia, hora: d.hora, mesa: +d.mesa, origem: d.origem, interno: true }); }));
  }
  function caixaSalao(l) {
    const c = Loja.casa(), mesas = c.mesas || [], prox = (c.reservas || []).filter((r) => !r.chegou && instante(r) > Date.now() - 120 * MIN).sort((a, b) => instante(a) - instante(b));
    const cartao = (m) => {
      const r = !m.pessoas && reservaDa(c, m.n), ped = conta(l, m.n), total = soma(ped, (o) => o.total), s = m.pessoas ? "ocupada" : r ? "reservada" : "livre", preparo = ped.filter(Loja.aberto).length;
      return el("li", { classe: `mesa ${s}` }, el("div", { classe: "cab" }, el("b", { classe: "n" }, String(m.n)), el("span", {}, el("b", {}, { ocupada: "Ocupada", reservada: `Reservada, ${r?.hora}`, livre: "Livre" }[s]), el("small", {}, m.pessoas ? `${m.pessoas} de ${m.lugares} lugares` : `${m.lugares} lugares`))),
        m.pessoas > 0 && el("div", {}, el("b", {}, m.nome), el("small", {}, `${m.reservada ? "Tinha reserva" : "Sem reserva"}, desde ${Loja.hora(m.desde)}`), preparo > 0 && el("small", {}, `${plural(preparo, "pedido", "pedidos")} no pizzaiolo`)),
        r && el("div", {}, el("b", {}, r.nome), el("small", {}, plural(r.pessoas, "pessoa", "pessoas"))), m.pessoas > 0 && el("p", { classe: "grande" }, fmt(total)),
        el("div", { classe: "bts" }, m.pessoas ? [bt("Pedir", () => novoPedido(m.n), "", { "aria-label": `Novo pedido da mesa ${m.n}` }), bt(ped.length ? "Fechar conta" : "Liberar", () => fecharConta(m), "vai")] : r ? bt("Cliente chegou", () => senta(m.n, r.nome, r.pessoas, true, r.id), "vai") : bt("Ocupar", () => formulario(`Ocupar a mesa ${m.n}`, [campo("Pessoas", "pessoas", { type: "number", min: "1", max: "40", value: "2" }), campo("Nome, se quiser", "nome", { required: false })], "Ocupar mesa", (d) => senta(m.n, d.nome.trim() || "Sem nome", d.pessoas, false)))));
    };
    const nomeDia = (d) => (d === iso(new Date()) ? "Hoje" : d === iso(new Date(Date.now() + 864e5)) ? "Amanhã" : dataBr(d));
    return [mesas.length ? el("ul", { classe: "mesas" }, mesas.map(cartao)) : el("p", { classe: "vazio" }, "Nenhuma mesa cadastrada."),
      el("section", { classe: "bloco" }, el("div", { classe: "topo" }, el("h2", {}, "Próximas reservas"), bt("Nova reserva", novaReserva)), prox.length ? tabela(["Quando", "Nome", "Pessoas", "Pediu por", "Mesa", ""], prox.map((r) => [`${nomeDia(r.dia)}, ${r.hora}`, r.nome, String(r.pessoas), r.origem,
        el("select", { "aria-label": `Mesa da reserva de ${r.nome}`, onchange: (e) => Loja.casa((x) => { x.reservas.find((y) => y.id === r.id).mesa = +e.target.value; }) }, [[0, "Escolher"], ...mesas.map((m) => [m.n, `Mesa ${m.n} (${m.lugares})`])].map(([v, t]) => el("option", { value: v, selected: v === r.mesa }, t))),
        bt("Desmarcar", () => { if (confirm(`Desmarcar a reserva de ${r.nome}?`)) Loja.casa((x) => { x.reservas = x.reservas.filter((y) => y.id !== r.id); }); }, "tira mini")])) : el("p", {}, "Nenhuma reserva marcada."))];
  }
  function caixa(l, aba) {
    const c = Loja.casa(), dia = l.filter((o) => pago(o) && hoje(pagoEm(o))), rua = l.filter((o) => Loja.aberto(o) && !o.mesa && !pago(o) && o.status !== "pagar"), salao = l.filter((o) => o.mesa && !o.recebido && o.status !== "cancelado"), site = l.filter((o) => o.status === "pagar");
    return [el("div", { classe: "topo" }, el("h1", {}, "Caixa"), bt("Novo pedido", () => novoPedido(), "vai")),
      numeros([["Recebido hoje", fmt(soma(dia, (o) => o.total))], ["Receber na entrega ou balcão", fmt(soma(rua, (o) => o.total))], ["Aberto nas mesas", fmt(soma(salao, (o) => o.total))], ["Falta pagar no site", fmt(soma(site, (o) => o.total))]]),
      abas("caixa", [["pedidos", `Pedidos (${l.filter(Loja.aberto).length})`], ["salao", `Salão e reservas (${(c.mesas || []).filter((m) => m.pessoas).length} de ${(c.mesas || []).length} mesas)`]], aba), ...(aba === "salao" ? caixaSalao(l) : caixaPedidos(l))];
  }

  // ---------- Pizzaiolo: só o que montar e assar, sem valores nem endereço ----------
  const marcaPizza = (o, x, k, v) => { if (k === "forno") baixa(o, x, v ? 1 : -1); Loja.editar(o.num, (p) => { p.prep = p.prep || {}; const s = { ...p.prep[x.k] }; if (v) s[k] = Date.now(); else delete s[k]; p.prep[x.k] = s; }); };
  function pizzaiolo(l) {
    const p = l.filter((o) => o.status === "preparo" && Loja.pizzas(o).length).sort((a, b) => a.criado - b.criado), fila = p.filter((o) => !Loja.pronto(o)), prontos = p.filter(Loja.pronto), tot = new Map();
    const todas = fila.flatMap((o) => Loja.pizzas(o).map((x) => ({ o, ...x }))), montar = todas.filter((x) => !x.p.forno && !x.p.pronta), forno = todas.filter((x) => x.p.forno && !x.p.pronta);
    montar.forEach((x) => ficha(x.c).forEach((f) => f.itens.forEach((i) => tot.set(i.estoque || i.nome, (tot.get(i.estoque || i.nome) || 0) + i.g * x.i.q))));
    const cartao = (o) => el("li", { classe: "cartao comanda" }, el("div", { classe: "cab" }, el("b", {}, `Nº ${o.num}`), el("span", { classe: "tipo" }, tipo(o))), quando(o), Loja.pizzas(o).map((x) => { const f = ficha(x.c), est = x.p.pronta ? "pronta" : x.p.forno ? "noforno" : "montar";
      return el("section", { classe: `piz ${est}` }, el("div", { classe: "nomep" }, el("img", { src: `${FOTOS}${x.c?.a || CARDAPIO[0].id}-p.webp`, alt: "", hidden: !x.c?.a }), el("h3", {}, `${x.i.q}x ${x.i.nome}`, el("small", {}, x.c?.montada ? x.i.info.split("\n")[0] : [acha(TAMANHOS, x.c?.tamanho).nome, x.c?.borda && x.c.borda !== "sem" && `borda de ${acha(BORDAS, x.c.borda).nome.toLowerCase()}`].filter(Boolean).join(", ")))),
        x.c?.obs && el("p", { classe: "obs" }, x.c.obs), est !== "pronta" && (f.length ? el("div", { classe: "partes" }, f.map((s) => el("div", {}, el("h4", {}, s.nome), el("ul", {}, s.itens.map((i) => el("li", {}, el("span", {}, i.nome), i.g > 0 && el("b", {}, grandeza(i.g)))))))) : el("p", {}, x.i.info)),
        est === "montar" ? bt("Colocar no forno", () => marcaPizza(o, x, "forno", true), "vai") : est === "noforno" ? el("div", { classe: "bts" }, bt(`Pronta, ${Math.max(0, Math.round((Date.now() - x.p.forno) / MIN))} min de forno`, () => marcaPizza(o, x, "pronta", true), "fim"), bt("Voltar", () => marcaPizza(o, x, "forno", false), "leve")) : el("div", { classe: "topo" }, el("b", {}, "Pronta"), bt("Desfazer", () => marcaPizza(o, x, "pronta", false), "leve mini"))); }));
    return [el("div", { classe: "topo" }, el("h1", {}, "Pizzaiolo"), el("p", { classe: "resumo" }, el("b", {}, String(soma(montar, (x) => x.i.q))), " para montar, ", el("b", {}, String(soma(forno, (x) => x.i.q))), " no forno")),
      el("div", { classe: "cozinha" }, fila.length ? el("ul", { classe: "comandas" }, fila.map(cartao)) : el("p", { classe: "vazio" }, "Nenhuma pizza na fila. Os pedidos aparecem aqui quando o caixa envia."),
        el("aside", {}, el("section", { classe: "bloco" }, el("h2", {}, "Separar agora"), el("p", {}, "Soma das pizzas que ainda vão ser montadas."), tot.size ? el("ul", { classe: "lista" }, [...tot].sort((a, b) => b[1] - a[1]).map(([n, g]) => el("li", {}, el("span", {}, n), el("b", {}, g ? grandeza(g) : "")))) : el("p", {}, "Nada para separar.")),
          el("section", { classe: "bloco" }, el("h2", {}, "Prontos para sair"), prontos.length ? el("ul", { classe: "lista" }, prontos.map((o) => el("li", {}, el("span", {}, `Nº ${o.num}, ${tipo(o)}`), bt("Reabrir", () => Loja.editar(o.num, (x) => { const k = Loja.pizzas(x).at(-1).k; delete x.prep[k].pronta; }), "leve mini")))) : el("p", {}, "O caixa vê aqui quando o pedido fica pronto."))))];
  }

  // ---------- Entregas ----------
  function imprime(o) { $("#etiqueta").replaceChildren(el("h1", {}, `Nº ${o.num}`), el("p", {}, el("b", {}, o.nome), el("br"), o.end, o.ref && [el("br"), o.ref]), itens(o), el("p", {}, `${fmt(o.total)}. ${pago(o) ? "Já está pago" : o.pag}`)); print(); }
  function entregas(l) {
    const gente = (Loja.casa().equipe || []).filter((e) => e.funcao === "Entregador").map((e) => e.nome), ped = l.filter((o) => !o.retirada && !o.mesa && (["preparo", "saiu"].includes(o.status) || (o.status === "entregue" && hoje(o.criado))));
    const cartao = (o) => el("li", { classe: `cartao${o.status === "entregue" ? " fechado" : ""}` }, el("div", { classe: "cab" }, el("b", {}, `Nº ${o.num}`), el("span", { classe: `sit ${o.status}` }, o.status === "preparo" && Loja.pronto(o) ? "Pronto para sair" : Loja.nomeStatus(o))), el("div", {}, el("b", {}, o.nome), o.end), o.ref && el("p", { classe: "obs" }, o.ref),
      o.status === "entregue" ? el("small", {}, `Entregue às ${Loja.hora(o.hist.entregue)}${o.entregador ? ` por ${o.entregador}` : ""}`) : [quando(o), dinheiro(o), !pago(o) && el("p", { classe: "grande" }, fmt(o.total)),
        el("label", { classe: "campo" }, "Entregador", el("select", { onchange: (e) => Loja.editar(o.num, (x) => { x.entregador = e.target.value; }) }, ["", ...gente].map((g) => el("option", { value: g, selected: g === (o.entregador || "") }, g || "Escolher")))),
        el("details", {}, el("summary", {}, `Ver ${plural(o.itens.length, "item", "itens")}`), itens(o)),
        el("div", { classe: "bts" }, el("a", { classe: "bt", target: "_blank", rel: "noopener", href: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(o.end)}` }, "Mapa"), o.tel && el("a", { classe: "bt", target: "_blank", rel: "noopener", href: zap(o) }, "WhatsApp"), bt("Etiqueta", () => imprime(o))),
        o.status === "preparo" ? bt("Saiu para entrega", muda(o, "saiu"), Loja.pronto(o) ? "vai" : "", { disabled: !Loja.pronto(o) }) : bt(pago(o) ? "Entregue" : "Recebi e entreguei", () => pago(o) ? Loja.mudar(o.num, "entregue") : cobra(o, "entregue"), "fim")]);
    const G = [["Na rua", ped.filter((o) => o.status === "saiu")], ["Esperando sair", ped.filter((o) => o.status === "preparo")], ["Entregues hoje", ped.filter((o) => o.status === "entregue").reverse()]].filter(([, x]) => x.length);
    return [el("div", { classe: "topo" }, el("h1", {}, "Entregas"), el("p", { classe: "resumo" }, `${ped.filter((o) => o.status === "entregue").length} de ${ped.length} entregues`)), ...(G.length ? G.map(([t, x]) => el("section", { classe: "grupo" }, el("h2", {}, `${t} (${x.length})`), el("ul", { classe: "entregas" }, x.map(cartao)))) : [el("p", { classe: "vazio" }, "Nenhuma entrega por enquanto.")])];
  }

  // ---------- Gestão: só dono e gerente ----------
  const nivel = (e) => (e.qtd < e.min ? ["comprar", "Comprar"] : e.qtd < e.min * 1.25 ? ["atencao", "Quase no mínimo"] : ["bom", "Bom"]);
  const venceu = (x) => (x.paga ? ["bom", "Paga"] : x.venc < iso(new Date()) ? ["comprar", "Vencida"] : x.venc <= iso(new Date(Date.now() + 2 * 864e5)) ? ["atencao", "Vence logo"] : ["neutro", "A vencer"]);
  const selo = ([k, t]) => el("span", { classe: `selo ${k}` }, t), paga = (lista, x) => Loja.casa((c) => { const n = c[lista].find((y) => y.id === x.id); n.paga = !n.paga; });
  const botaoPaga = (lista, x) => bt(x.paga ? "Desfazer" : "Marcar paga", () => paga(lista, x), x.paga ? "leve mini" : "mini");
  function resumo(l, c) {
    const bons = l.filter((o) => hoje(o.criado) && !["cancelado", "pagar"].includes(o.status)), venda = soma(bons, (o) => o.total), junta = (pares, f) => Object.entries(pares.reduce((m, [k, v]) => { m[k] = (m[k] || 0) + v; return m; }, {})).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, v]) => el("li", {}, el("span", {}, k), el("b", {}, f(v))));
    const compra = (c.estoque || []).filter((e) => e.qtd < e.min), abertas = [...(c.notas || []), ...(c.contas || [])].filter((x) => !x.paga), logo = abertas.filter((x) => x.venc <= iso(new Date(Date.now() + 2 * 864e5)));
    const dias = [...(c.vendas || []), { dia: Date.now(), valor: venda, hoje: true }], teto = Math.max(1, ...dias.map((d) => d.valor)), desc = soma(bons, (o) => o.desconto || 0);
    return [numeros([["Vendido hoje", fmt(venda)], ["Pedidos", String(bons.length)], ["Valor médio", fmt(bons.length ? venda / bons.length : 0)], ["Contas a pagar", fmt(soma(abertas, (x) => x.valor))]]),
      (compra.length > 0 || logo.length > 0) && el("div", { classe: "avisos" }, compra.length > 0 && el("button", { type: "button", onclick: () => vai("gestao", "estoque") }, el("b", {}, `${plural(compra.length, "item abaixo", "itens abaixo")} do mínimo`), el("span", {}, compra.map((e) => e.nome).join(", "))), logo.length > 0 && el("button", { type: "button", onclick: () => vai("gestao", (c.notas || []).some((n) => logo.includes(n)) ? "fornecedores" : "contas") }, el("b", {}, `${plural(logo.length, "conta vencida", "contas vencidas")} ou perto de vencer`), el("span", {}, logo.map((x) => x.forn || x.nome).join(", ")))),
      el("section", { classe: "bloco" }, el("h2", {}, "Vendas dos últimos dias"), el("ol", { classe: "grafico" }, dias.map((d) => el("li", { title: `${new Date(d.dia).toLocaleDateString("pt-BR")}: ${fmt(d.valor)}` }, el("b", {}, num(Math.round(d.valor))), el("span", { style: `height:${Math.max(2, d.valor / teto * 150)}px` }), el("small", {}, d.hoje ? "Hoje" : new Date(d.dia).toLocaleDateString("pt-BR", { weekday: "short" }).replace(".", "")))))),
      el("div", { classe: "tres" }, [["Mais pedidos hoje", junta(bons.flatMap((o) => o.itens.filter((i) => i.grupo !== "Bebidas").map((i) => [i.nome, i.q])), (q) => `${q}x`)], ["De onde veio a venda", junta(bons.map((o) => [o.mesa ? "Salão" : o.retirada ? "Retirada" : "Entrega", o.total]), fmt)], ["Como pagaram", junta(bons.filter(pago).map((o) => [o.online ? o.pag : o.forma || o.pag.split(/ na | pelo |,/)[0], o.total]), fmt)]].map(([t, x]) => el("section", { classe: "bloco" }, el("h2", {}, t), el("ul", { classe: "lista" }, x.length ? x : el("li", {}, "Aparece depois da primeira venda."))))),
      desc > 0 && el("p", {}, `Descontos de cupom e cartela hoje: ${fmt(desc)}.`)];
  }
  function estoque(l, c) {
    const e = [...(c.estoque || [])].sort((a, b) => a.qtd / a.min - b.qtd / b.min), falta = e.filter((x) => x.qtd < x.min), quanto = (x) => Math.ceil(x.min * 2 - x.qtd);
    const entrada = (x) => formulario(`Entrada de ${x.nome}`, [el("p", {}, `Agora há ${num(x.qtd)} ${x.un}.`), campo(`Quanto chegou, em ${x.un}`, "q", { type: "number", min: "0.01", step: "0.01", value: String(Math.max(1, quanto(x))) })], "Somar ao estoque", (d) => Loja.casa((k) => { const i = k.estoque.find((y) => y.id === x.id); i.qtd = Math.round((i.qtd + +d.q) * 1000) / 1000; }));
    const acerto = (x) => formulario(`Acertar ${x.nome}`, [campo(`Quantidade contada, em ${x.un}`, "q", { type: "number", min: "0", step: "0.01", value: String(Math.max(0, x.qtd)) }), campo("Mínimo para avisar", "m", { type: "number", min: "0.01", step: "0.01", value: String(x.min) })], "Salvar", (d) => Loja.casa((k) => { Object.assign(k.estoque.find((y) => y.id === x.id), { qtd: +d.q, min: +d.m }); }));
    return [numeros([["Valor em estoque", fmt(soma(e, (x) => Math.max(0, x.qtd) * x.custo))], ["Itens", String(e.length)], ["Para comprar", String(falta.length)], ["Custo da compra", fmt(soma(falta, (x) => quanto(x) * x.custo))]]),
      falta.length > 0 && el("section", { classe: "bloco" }, el("div", { classe: "topo" }, el("h2", {}, "Lista de compras"), bt("Copiar lista", async (ev) => { const b = ev.currentTarget; try { await navigator.clipboard.writeText(falta.map((x) => `${quanto(x)} ${x.un} de ${x.nome} (${x.forn})`).join("\n")); b.textContent = "Lista copiada"; } catch { b.textContent = "Não deu para copiar"; } })), el("ul", { classe: "lista" }, falta.map((x) => el("li", {}, el("span", {}, el("b", {}, x.nome), el("small", {}, x.forn)), el("b", {}, `${quanto(x)} ${x.un}`))))),
      el("section", { classe: "bloco" }, el("h2", {}, "Tudo o que há na casa"), el("p", {}, "Quando o pizzaiolo coloca a pizza no forno, os ingredientes saem daqui sozinhos."), tabela(["Item", "Tem", "Mínimo", "Situação", "Fornecedor", ""], e.map((x) => [el("b", {}, x.nome), `${num(x.qtd)} ${x.un}`, `${num(x.min)} ${x.un}`, selo(nivel(x)), x.forn, el("div", { classe: "bts juntos" }, bt("Entrada", () => entrada(x), "mini"), bt("Acertar", () => acerto(x), "leve mini"))])))];
  }
  function fornecedores(l, c) {
    const n = [...(c.notas || [])].sort((a, b) => !!a.paga - !!b.paga || a.venc.localeCompare(b.venc)), ab = n.filter((x) => !x.paga);
    const nova = () => formulario("Registrar nota de fornecedor", [el("div", { classe: "pares" }, campo("Fornecedor", "forn"), campo("Número da nota", "num", { inputmode: "numeric", maxlength: "12" }), campo("Valor em reais", "valor", { type: "number", min: "0.01", step: "0.01" }), campo("Vence em", "venc", { type: "date", value: iso(new Date(Date.now() + 7 * 864e5)) })), campo("O que veio", "itens", { maxlength: "120", placeholder: "Ex.: 20 kg de muçarela" }), el("div", { classe: "pares" }, campo("Somar ao estoque", "insumo", {}, [["", "Não somar agora"], ...(c.estoque || []).map((e) => [e.id, `${e.nome} (${e.un})`])]), campo("Quantidade", "q", { type: "number", min: "0", step: "0.01", required: false }))], "Registrar nota", (d) => Loja.casa((k) => { (k.notas = k.notas || []).push({ id: Date.now(), num: d.num, forn: d.forn.trim(), dia: iso(new Date()), venc: d.venc, valor: +d.valor, itens: d.itens.trim(), interno: true }); const i = d.insumo && k.estoque.find((e) => e.id === +d.insumo); if (i && +d.q) i.qtd = Math.round((i.qtd + +d.q) * 1000) / 1000; }));
    return [numeros([["A pagar", fmt(soma(ab, (x) => x.valor))], ["Notas em aberto", String(ab.length)], ["Vencidas", String(ab.filter((x) => x.venc < iso(new Date())).length)], ["Pagas", fmt(soma(n.filter((x) => x.paga), (x) => x.valor))]]),
      el("section", { classe: "bloco" }, el("div", { classe: "topo" }, el("h2", {}, "Notas de fornecedores"), bt("Registrar nota", nova, "vai")), n.length ? tabela(["Fornecedor", "Nota", "Chegou", "Vence", "Valor", "Situação", ""], n.map((x) => [el("span", {}, el("b", {}, x.forn), el("small", {}, x.itens)), x.num, dataBr(x.dia), dataBr(x.venc), fmt(x.valor), selo(venceu(x)), botaoPaga("notas", x)])) : el("p", {}, "Nenhuma nota registrada."))];
  }
  function emitidas(l, c) {
    const em = c.emitidas || [], tem = new Set(em.map((n) => n.ped)), falta = l.filter((o) => pago(o) && hoje(pagoEm(o)) && !tem.has(o.num)), emite = (os) => Loja.casa((k) => { k.emitidas = k.emitidas || []; os.forEach((o) => k.emitidas.push({ num: Math.max(1200, ...k.emitidas.map((n) => n.num)) + 1, ped: o.num, nome: o.nome, valor: o.total, quando: Date.now() })); });
    const mostra = (n) => { const o = Loja.achar(n.ped); abre(`Nota ${n.num}`, el("p", { classe: "obs" }, "Nota de demonstração, sem valor fiscal."), el("p", {}, `${nome}. Pedido nº ${n.ped}, ${n.nome}`), o && el("ul", { classe: "lista" }, o.itens.map((i) => el("li", {}, el("span", {}, `${i.q}x ${i.nome}`), el("span", {}, fmt(i.valor))))), el("p", { classe: "grande" }, fmt(n.valor))); };
    return [numeros([["Total em notas", fmt(soma(em, (n) => n.valor))], ["Notas emitidas", String(em.length)], ["Vendas sem nota", String(falta.length)], ["Valor sem nota", fmt(soma(falta, (o) => o.total))]]),
      el("p", { classe: "obs" }, "Aqui as notas são de demonstração, sem valor fiscal. Para emitir de verdade, a pizzaria liga o sistema a um emissor autorizado, com a ajuda do contador."),
      falta.length > 0 && el("section", { classe: "bloco" }, el("div", { classe: "topo" }, el("h2", {}, "Vendas pagas sem nota"), bt(`Emitir as ${falta.length}`, () => emite(falta), "vai")), tabela(["Pedido", "Cliente", "Valor", ""], falta.map((o) => [`Nº ${o.num}`, o.nome, fmt(o.total), bt("Emitir nota", () => emite([o]), "mini")]))),
      el("section", { classe: "bloco" }, el("h2", {}, "Notas emitidas"), em.length ? tabela(["Nota", "Pedido", "Cliente", "Hora", "Valor", ""], [...em].reverse().map((n) => [el("b", {}, String(n.num)), `Nº ${n.ped}`, n.nome, Loja.hora(n.quando), fmt(n.valor), bt("Ver nota", () => mostra(n), "leve mini")])) : el("p", {}, "Nenhuma nota emitida."))];
  }
  function contas(l, c) {
    const n = [...(c.contas || [])].sort((a, b) => !!a.paga - !!b.paga || a.venc.localeCompare(b.venc)), ab = n.filter((x) => !x.paga), nova = () => formulario("Nova conta", [campo("Conta", "nome"), el("div", { classe: "pares" }, campo("Valor em reais", "valor", { type: "number", min: "0.01", step: "0.01" }), campo("Vence em", "venc", { type: "date", value: iso(new Date()) }))], "Guardar conta", (d) => Loja.casa((k) => { (k.contas = k.contas || []).push({ id: Date.now(), nome: d.nome.trim(), valor: +d.valor, venc: d.venc, interno: true }); }));
    return [numeros([["Contas em aberto", fmt(soma(ab, (x) => x.valor))], ["Fornecedores em aberto", fmt(soma((c.notas || []).filter((x) => !x.paga), (x) => x.valor))], ["Vencidas", String(ab.filter((x) => x.venc < iso(new Date())).length)], ["Já pagas", fmt(soma(n.filter((x) => x.paga), (x) => x.valor))]]),
      el("section", { classe: "bloco" }, el("div", { classe: "topo" }, el("h2", {}, "Contas da casa"), bt("Nova conta", nova, "vai")), n.length ? tabela(["Conta", "Vence", "Valor", "Situação", ""], n.map((x) => [el("b", {}, x.nome), dataBr(x.venc), fmt(x.valor), selo(venceu(x)), botaoPaga("contas", x)])) : el("p", {}, "Nenhuma conta registrada."))];
  }
  function equipe(l, c) {
    const link = (a) => `${location.origin}${location.pathname}?${new URLSearchParams({ nome, area: a })}`;
    return [el("section", { classe: "bloco" }, el("h2", {}, "Quem trabalha na casa"), el("p", {}, "Cada pessoa abre só a área dela. No sistema da pizzaria, o acesso é com senha própria e só dono e gerente entram na Gestão."), (c.equipe || []).length ? tabela(["Nome", "Função", "Horário", "Área", ""], c.equipe.map((x) => [el("b", {}, x.nome), x.funcao, x.horario, AREAS[x.area][0], el("a", { classe: "bt leve mini", target: "_blank", href: link(x.area) }, "Abrir a tela")])) : el("p", {}, "Ninguém cadastrado."))];
  }
  const GESTAO = { resumo: ["Resumo", resumo], estoque: ["Estoque", estoque], fornecedores: ["Notas de fornecedores", fornecedores], emitidas: ["Notas emitidas", emitidas], contas: ["Contas a pagar", contas], equipe: ["Equipe", equipe] };
  const gestao = (l, aba) => [el("div", { classe: "topo" }, el("h1", {}, "Gestão"), el("p", { classe: "resumo" }, "Só para dono e gerente")), abas("gestao", Object.entries(GESTAO).map(([k, [t]]) => [k, t]), aba), ...GESTAO[aba][1](l, Loja.casa())];

  // ---------- peças ----------
  function numeros(l) { return el("div", { classe: "numeros" }, l.map(([t, v]) => el("div", {}, t, el("b", {}, v)))); }
  function abas(area, l, atual) { return el("div", { classe: "abas", role: "group", "aria-label": "Partes desta área" }, l.map(([k, t]) => el("button", { type: "button", "aria-current": k === atual && "true", onclick: () => vai(area, k) }, t))); }
  function tabela(cab, linhas) { return el("table", {}, el("thead", {}, el("tr", {}, cab.map((c) => el("th", { scope: "col" }, c || el("span", { classe: "so-leitor" }, "Ações"))))), el("tbody", {}, linhas.map((l) => el("tr", {}, l.map((v, i) => el("td", { "data-rot": cab[i] }, v)))))); }

  // ---------- exemplos fictícios ----------
  const FOTOS = $("link[rel=icon]").getAttribute("href").replace(/[^/]+$/, ""), EX = EXEMPLOS(linha, iso);
  const deFora = (x) => !x.exemplo && !x.interno;
  function enche() {
    const reais = Loja.ler().filter(deFora); let n = Math.max(100, ...reais.map((o) => o.num)); const novos = EX.pedidos.map((o) => ({ ...o, num: ++n })), pagos = novos.filter(pago);
    Loja.gravar([...reais, ...novos]);
    Loja.casa((c) => { const r = (c.reservas || []).filter(deFora); Object.keys(c).forEach((k) => delete c[k]); Object.assign(c, structuredClone(EX.casa), { feito: Date.now() }); c.reservas.push(...r); c.emitidas = pagos.slice(0, 5).map((o, i) => ({ num: 1201 + i, ped: o.num, nome: o.nome, valor: o.total, quando: pagoEm(o) + MIN })); });
  }
  function esvazia() { const mesas = EX.casa.mesas.map((m) => ({ n: m.n, lugares: m.lugares, pessoas: 0, nome: "", desde: 0, reservada: false })); Loja.gravar(Loja.ler().filter(deFora)); Loja.casa((c) => { const r = (c.reservas || []).filter(deFora); Object.keys(c).forEach((k) => delete c[k]); Object.assign(c, { feito: Date.now(), vazio: true, mesas, reservas: r, estoque: [], notas: [], contas: [], equipe: [], vendas: [], emitidas: [] }); }); }
  // na primeira visita, ou depois de algumas horas, os exemplos voltam com horários de agora
  const c0 = Loja.casa(); if (!c0.feito || (!c0.vazio && Date.now() - c0.feito > 5 * 60 * MIN)) enche();
  let chegadas = 0;
  $("#simula").onclick = () => { const l = Loja.ler(), o = { ...EX.chega(chegadas++), criado: Date.now(), hist: { pagar: Date.now(), pago: Date.now() }, num: Math.max(100, ...l.map((x) => x.num)) + 1 }; if (o.online) o.recebido = Date.now(); Loja.gravar([...l, o]); };
  $("#reinicia").onclick = () => location.reload(enche()); $("#esvazia").onclick = () => { if (confirm("Apagar os exemplos e começar vazio? Pedidos feitos pelo site continuam.")) esvazia(); };

  // ---------- troca de tela e atualização ----------
  const AREAS = { caixa: ["Caixa", caixa, ["pedidos", "salao"]], pizzaiolo: ["Pizzaiolo", pizzaiolo, [""]], entregas: ["Entregas", entregas, [""]], gestao: ["Gestão", gestao, Object.keys(GESTAO)] };
  const so = AREAS[url.get("area")] ? url.get("area") : "", le = () => { let [a, b] = location.hash.slice(1).split("/"); if (a === "cozinha") a = "pizzaiolo"; if (so) a = so; else if (!AREAS[a]) a = "caixa"; return [a, AREAS[a][2].includes(b) ? b : AREAS[a][2][0]]; };
  let [area, aba] = le(), ultimo = Math.max(0, ...Loja.ler().map((o) => o.num)), nRes = (Loja.casa().reservas || []).filter(deFora).length, t;
  const nav = $("nav"); nav.append(...Object.keys(AREAS).filter((k) => !so || k === so).map((k) => el("button", { type: "button", "data-area": k, onclick: () => vai(k) })));
  function vai(a, b) { area = a; aba = b || AREAS[a][2][0]; history.replaceState(null, "", `#${a}${b ? "/" + b : ""}`); desenha(); scrollTo(0, 0); }
  addEventListener("hashchange", () => { [area, aba] = le(); desenha(); });
  function avisa(txt) { $("#novo").textContent = txt; $("#novo").classList.add("on"); clearTimeout(t); t = setTimeout(() => $("#novo").classList.remove("on"), 6000); }
  const FOCO = "#tela button,#tela select,#tela summary,#tela a";
  function desenha() {
    const l = Loja.ler(), rol = [".filas", ".abas"].map((s) => $(s)?.scrollLeft || 0), foco = [...document.querySelectorAll(FOCO)].indexOf(document.activeElement), abertos = [...document.querySelectorAll("#tela details")].map((d) => d.open);
    const n = { caixa: l.filter((o) => ["pagar", "pago"].includes(o.status)).length, pizzaiolo: l.filter((o) => o.status === "preparo" && !Loja.pronto(o)).length, entregas: l.filter((o) => o.status === "saiu" && !o.retirada).length };
    $("#tela").replaceChildren(...AREAS[area][1](l, aba).filter(Boolean)); [".filas", ".abas"].forEach((s, i) => { if ($(s)) $(s).scrollLeft = rol[i]; }); $("#relogio").textContent = Loja.hora(Date.now());
    document.querySelectorAll("#tela details").forEach((d, i) => { d.open = !!abertos[i]; }); if (foco >= 0) document.querySelectorAll(FOCO)[foco]?.focus({ preventScroll: true });
    nav.querySelectorAll("button").forEach((b) => { const k = b.dataset.area; b.replaceChildren(AREAS[k][0], n[k] ? el("i", {}, String(n[k])) : ""); if (k === area) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); });
    const novo = l.filter((o) => o.num > ultimo && !o.interno && Date.now() - o.criado < MIN).pop(), res = (Loja.casa().reservas || []).filter(deFora); ultimo = Math.max(0, ...l.map((o) => o.num));
    if (novo) avisa(`Pedido novo: nº ${novo.num}, ${novo.nome}`); else if (res.length > nRes) avisa(`Reserva nova: ${res.at(-1).nome}, ${plural(res.at(-1).pessoas, "pessoa", "pessoas")}`); nRes = res.length;
  }
  addEventListener("loja", desenha); setInterval(() => { if (!document.activeElement?.matches("#tela select")) desenha(); }, 60000); desenha();
})();
