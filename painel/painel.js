// Painel da pizzaria. Lê e muda os mesmos pedidos que o cliente acompanha (../comum/loja.js).
(() => {
  const nome = (new URLSearchParams(location.search).get("nome") || "Forno da Vila").replace(/\s+/g, " ").trim().slice(0, 40), $ = (s) => document.querySelector(s);
  Loja.abre(nome); $("#casa").textContent = nome; document.title = `Painel de pedidos | ${nome}`;
  const el = (tag, props = {}, ...filhos) => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) { if (v == null || v === false) continue; if (k.startsWith("on")) n.addEventListener(k.slice(2), v); else n.setAttribute(k === "classe" ? "class" : k, v === true ? "" : v); }
    n.append(...filhos.flat(2).filter((f) => f != null && f !== false && f !== "")); return n;
  };
  const fmt = (v) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  const hoje = (t) => new Date(t).toDateString() === new Date().toDateString();
  const limite = (o) => { const m = (o.tempo || "").match(/\d+/g); return o.criado + (m ? (m[1] || m[0]) : 60) * 6e4; };
  const atrasado = (o) => Loja.aberto(o) && o.status !== "pagar" && Date.now() > limite(o);
  const mapa = (o) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(o.end)}`;
  const zap = (o) => { const t = o.tel.length <= 11 ? "55" + o.tel : o.tel; return `https://wa.me/${t}?text=${encodeURIComponent(`Olá, ${o.nome}! Seu pedido nº ${o.num} na ${nome}: ${Loja.nomeStatus(o).toLowerCase()}.`)}`; };
  // itens já prontos na cozinha: quantidade feita de cada um, por dia
  const CH = Loja.chave + ":prontos", feitos = () => { try { const f = JSON.parse(localStorage.getItem(CH)); return f && hoje(f.dia) ? f.q : {}; } catch { return {}; } };
  const PASSO = { pagar: ["pago", "Confirmar pagamento"], pago: ["preparo", "Aceitar pedido"], preparo: ["saiu", ""], saiu: ["entregue", ""] };
  const rotulo = (o) => PASSO[o.status][1] || (o.status === "preparo" ? (o.retirada ? "Pronto para retirar" : "Saiu para entrega") : o.retirada ? "Cliente retirou" : "Marcar entregue");
  const muda = (o, s) => () => { if (s === "entregue" && !confirm(`Confirmar que o pedido nº ${o.num} foi ${o.retirada ? "retirado" : "entregue"}?`)) return; if (s === "cancelado" && !confirm(`Cancelar o pedido nº ${o.num}? O cliente vai ver que foi cancelado.`)) return; Loja.mudar(o.num, s); };
  const itens = (o) => el("ul", { classe: "itens" }, o.itens.map((i) => el("li", {}, el("b", {}, `${i.q}x ${i.nome}`), i.info && el("small", {}, i.info))));
  const quando = (o) => atrasado(o) ? el("span", { classe: "atraso" }, `Atrasado, era até ${Loja.hora(limite(o))}`) : el("small", {}, `Feito às ${Loja.hora(o.criado)}, até ${Loja.hora(limite(o))}`);
  const vazio = (t) => el("div", { classe: "vazio" }, el("p", {}, t), el("button", { classe: "bt", type: "button", onclick: exemplos }, "Criar pedidos de exemplo"));

  function exemplos() {
    const p = (q, nome, info, valor, grupo = "Pizzas") => ({ q, nome, info, valor, grupo }), min = 6e4, agora = Date.now(), l = Loja.ler(); let n = Math.max(100, ...l.map((o) => o.num));
    const faz = (ha, status, d) => { const criado = agora - ha * min, hist = {}; Loja.ORDEM.slice(0, Loja.ORDEM.indexOf(status) + 1).forEach((s, i) => { hist[s] = criado + i * 3 * min; }); return { num: ++n, criado, status, hist, exemplo: true, ref: "", tel: "", desconto: 0, motivo: "", pizzas: 1, tempo: "40 a 60 min", ...d, total: d.itens.reduce((s, i) => s + i.valor, 0) + (d.retirada ? 0 : 7) }; };
    Loja.gravar([...l,
      faz(88, "entregue", { nome: "Rafael (exemplo)", end: "Rua das Flores, 120, Centro", pag: "Pix pelo site", online: true, itens: [p(1, "Peperoni", "Grande", 59.9), p(1, "Refrigerante 2 litros", "", 15, "Bebidas")] }),
      faz(41, "saiu", { nome: "Dona Célia (exemplo)", end: "Av. Brasil, 45, Vila Nova", ref: "portão azul", pag: "Dinheiro na entrega, troco para R$ 100", itens: [p(1, "Meia Calabresa, meia Margherita", "Família", 70.7)] }),
      faz(23, "preparo", { nome: "Bruno (exemplo)", end: "Rua do Lago, 8, Parque do Lago", ref: "apto 32", pag: "Cartão pelo site", online: true, itens: [p(2, "Calabresa", "Grande", 99.8), p(1, "Pizza montada média", "8 pedaços\nMassa fina\nInteira: frango, catupiry, milho\nContém glúten e leite", 51.9, "Montadas pelo cliente")] }),
      faz(9, "pago", { nome: "Aline (exemplo)", retirada: true, end: "", pag: "Pix na retirada", itens: [p(1, "Calabresa", "Grande", 49.9), p(2, "Refrigerante lata", "", 14, "Bebidas")] }),
      faz(3, "pagar", { nome: "Tiago (exemplo)", end: "Rua Sete, 77, Jardim das Flores", pag: "Pix pelo site", online: true, itens: [p(1, "Parma com burrata", "Grande, borda de catupiry", 89.9)] })]);
  }

  // ---------- Gestão ----------
  function gestao(l) {
    const dia = l.filter((o) => hoje(o.criado) && o.status !== "cancelado"), pagos = dia.filter((o) => o.status !== "pagar"), venda = pagos.reduce((s, o) => s + o.total, 0), abertos = l.filter(Loja.aberto);
    if (!l.length) return [el("h1", {}, "Pedidos de hoje"), vazio("Nenhum pedido ainda. Faça um pedido no site, ou crie alguns de exemplo.")];
    const soma = (lista, chave) => Object.entries(lista.reduce((m, [k, q]) => { m[k] = (m[k] || 0) + q; return m; }, {})).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, q]) => el("li", {}, el("span", {}, k), el("b", {}, chave(q))));
    const mais = soma(pagos.flatMap((o) => o.itens.map((i) => [i.nome, i.q])), (q) => `${q}x`), desc = soma(pagos.filter((o) => o.desconto > 0).map((o) => [o.motivo, o.desconto]), fmt), fim = l.filter((o) => !Loja.aberto(o)).reverse().slice(0, 8);
    return [el("div", { classe: "topo" }, el("h1", {}, "Pedidos de hoje"), !l.some((o) => o.exemplo) ? el("button", { classe: "bt", type: "button", onclick: exemplos }, "Criar pedidos de exemplo") : el("button", { classe: "bt", type: "button", onclick: () => Loja.gravar(Loja.ler().filter((o) => !o.exemplo)) }, "Apagar os exemplos")),
      el("div", { classe: "numeros" }, el("div", {}, "Vendido hoje", el("b", {}, fmt(venda))), el("div", {}, "Pedidos", el("b", {}, String(dia.length))), el("div", {}, "Em aberto", el("b", {}, String(abertos.length))), el("div", {}, "Valor médio", el("b", {}, fmt(pagos.length ? venda / pagos.length : 0)))),
      el("div", { classe: "filas" }, [["pagar", "Falta pagar"], ["pago", "Para aceitar"], ["preparo", "Em preparo"], ["saiu", "A caminho ou no balcão"]].map(([s, t]) => { const f = l.filter((o) => o.status === s);
        return el("section", { classe: "fila", "data-s": s }, el("h2", {}, t, el("span", {}, String(f.length))), el("ul", {}, f.length ? f.map((o) => el("li", { classe: "cartao" }, el("div", { classe: "cab" }, el("b", {}, `Nº ${o.num}`), el("b", {}, fmt(o.total))), el("div", {}, el("b", {}, o.nome), el("br"), el("small", {}, o.retirada ? "Retira no balcão" : o.end)), quando(o), itens(o), el("small", {}, o.pag, o.desconto > 0 && `. ${o.motivo}: − ${fmt(o.desconto)}`),
          el("div", { classe: "bts" }, el("button", { classe: "bt vai", type: "button", onclick: muda(o, PASSO[s][0]) }, rotulo(o)), s !== "saiu" && el("button", { classe: "bt tira", type: "button", onclick: muda(o, "cancelado") }, "Cancelar")))) : el("li", { classe: "vazio" }, "Nenhum"))); })),
      el("div", { classe: "duas" }, el("section", { classe: "bloco" }, el("h2", {}, "Mais pedidos hoje"), el("ul", {}, mais.length ? mais : el("li", {}, "Aparece depois do primeiro pedido pago."))),
        el("section", { classe: "bloco" }, el("h2", {}, "Descontos usados hoje"), el("ul", {}, desc.length ? desc : el("li", {}, "Nenhum cupom ou cartela usado.")))),
      fim.length > 0 && el("section", { classe: "bloco" }, el("h2", {}, "Encerrados"), el("ul", {}, fim.map((o) => el("li", {}, el("span", {}, `Nº ${o.num}, ${o.nome}`), el("span", {}, `${Loja.nomeStatus(o)}, ${fmt(o.total)}`)))))];
  }

  // ---------- Cozinha: só pedidos com pagamento resolvido, sem valores e sem endereço ----------
  function cozinha(l) {
    const p = l.filter((o) => ["pago", "preparo"].includes(o.status)), f = feitos(), tot = new Map();
    if (!p.length) return [el("h1", {}, "Cozinha"), vazio("Nada para preparar agora.")];
    p.forEach((o) => o.itens.forEach((i) => { const k = `${i.nome}|${i.info}`, t = tot.get(k) || { ...i, q: 0, peds: [] }; t.q += i.q; t.peds.push(o.num); tot.set(k, t); }));
    const chave = (k, t) => `${k}|${t.peds.join()}`;
    return [el("div", { classe: "topo" }, el("h1", {}, "Cozinha"), el("p", {}, `${p.length} ${p.length > 1 ? "pedidos" : "pedido"} para preparar`)), el("div", { classe: "duas" },
      el("div", { classe: "bloco pronta" }, el("h2", {}, "Tudo o que falta fazer"), el("p", {}, "Toque quando estiver pronto."), ["Pizzas", "Montadas pelo cliente", "Bebidas"].map((g) => { const x = [...tot].filter(([, t]) => t.grupo === g);
        return x.length > 0 && el("section", {}, el("h3", {}, g), el("ul", {}, x.map(([k, t]) => { const c = chave(k, t), on = !!f[c]; return el("li", {}, el("button", { type: "button", classe: "feito", "aria-pressed": String(on), "data-k": c, onclick: () => { const q = feitos(); if (on) delete q[c]; else q[c] = 1; try { localStorage.setItem(CH, JSON.stringify({ dia: Date.now(), q })); } catch { /* sem armazenamento */ } desenha(); [...document.querySelectorAll(".feito")].find((b) => b.dataset.k === c)?.focus(); } }, el("span", { classe: "q" }, String(t.q)), el("span", {}, el("b", {}, t.nome), t.info && el("small", {}, t.info), el("small", {}, `Pedido ${t.peds.join(", ")}`)), el("span", { classe: "m", "aria-hidden": "true" }, "✓"))); }))); })),
      el("ul", { classe: "itens" }, p.map((o) => el("li", { classe: "cartao" }, el("div", { classe: "cab" }, el("b", {}, `Nº ${o.num}, ${o.nome}`), el("span", {}, o.retirada ? "Retirada" : "Entrega")), quando(o), itens(o), el("div", { classe: "bts" }, el("button", { classe: "bt vai", type: "button", onclick: muda(o, PASSO[o.status][0]) }, o.status === "pago" ? "Aceitar pedido" : o.retirada ? "Pronto para retirar" : "Entregar ao motoboy"))))))];
  }

  // ---------- Entregas ----------
  function imprime(o) { $("#etiqueta").replaceChildren(el("h1", {}, `Nº ${o.num}`), el("p", {}, el("b", {}, o.nome), el("br"), o.retirada ? "Retirada no balcão" : o.end, o.ref && [el("br"), o.ref]), itens(o), el("p", {}, `${fmt(o.total)}. ${o.pag}`)); print(); }
  function entregas(l) {
    const ordem = { saiu: 0, preparo: 1, pago: 2, entregue: 3 }, p = l.filter((o) => o.status in ordem && (o.status !== "entregue" || hoje(o.criado))).sort((a, b) => ordem[a.status] - ordem[b.status] || a.criado - b.criado), ok = p.filter((o) => o.status === "entregue").length;
    if (!p.length) return [el("h1", {}, "Entregas"), vazio("Nenhuma entrega por enquanto.")];
    return [el("div", { classe: "topo" }, el("h1", {}, "Entregas"), el("p", {}, `${ok} de ${p.length} concluídos hoje`)), el("ul", { classe: "entregas" }, p.map((o) => el("li", { classe: `cartao${o.status === "entregue" ? " fechado" : ""}` },
      el("div", { classe: "cab" }, el("b", {}, `Nº ${o.num}`), el("span", { classe: `sit ${o.status}` }, Loja.nomeStatus(o))), el("div", {}, el("b", {}, o.nome), el("br"), o.retirada ? "Retira no balcão" : o.end), o.ref && el("p", { classe: "obs" }, o.ref), o.status !== "entregue" && quando(o),
      el("p", {}, el("b", {}, o.online ? "Já está pago" : `Receber ${fmt(o.total)}`), o.online ? "" : `, ${o.pag}`), el("details", {}, el("summary", {}, `Ver ${o.itens.length} ${o.itens.length > 1 ? "itens" : "item"}`), itens(o)),
      el("div", { classe: "bts" }, !o.retirada && el("a", { classe: "bt", target: "_blank", rel: "noopener", href: mapa(o) }, "Mapa"), o.tel && el("a", { classe: "bt", target: "_blank", rel: "noopener", href: zap(o) }, "WhatsApp"), el("button", { classe: "bt", type: "button", onclick: () => imprime(o) }, "Etiqueta")),
      ["preparo", "saiu"].includes(o.status) && el("button", { classe: `bt ${o.status === "saiu" ? "fim" : "vai"}`, type: "button", onclick: muda(o, PASSO[o.status][0]) }, rotulo(o)))))];
  }

  // ---------- troca de tela e atualização ----------
  const TELAS = { gestao, cozinha, entregas }; let tela = TELAS[location.hash.slice(1)] ? location.hash.slice(1) : "gestao", ultimo = Math.max(0, ...Loja.ler().map((o) => o.num)), t;
  function desenha() {
    const l = Loja.ler(), rol = $(".filas")?.scrollLeft || 0, n = { gestao: l.filter((o) => o.status === "pago").length, cozinha: 0, entregas: l.filter((o) => o.status === "saiu").length };
    $("#tela").replaceChildren(...TELAS[tela](l).filter(Boolean)); if ($(".filas")) $(".filas").scrollLeft = rol; $("#relogio").textContent = Loja.hora(Date.now());
    document.querySelectorAll("nav button").forEach((b) => { const k = b.dataset.tela; b.replaceChildren({ gestao: "Gestão", cozinha: "Cozinha", entregas: "Entregas" }[k], n[k] ? el("i", {}, String(n[k])) : ""); if (k === tela) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); });
    const novo = l.filter((o) => o.num > ultimo && !o.exemplo).pop(); ultimo = Math.max(ultimo, 0, ...l.map((o) => o.num));
    if (novo) { $("#novo").textContent = `Pedido novo: nº ${novo.num}, ${novo.nome}`; $("#novo").classList.add("on"); clearTimeout(t); t = setTimeout(() => $("#novo").classList.remove("on"), 6000); }
  }
  document.querySelectorAll("nav button").forEach((b) => b.addEventListener("click", () => { tela = b.dataset.tela; history.replaceState(null, "", "#" + tela); desenha(); scrollTo(0, 0); }));
  addEventListener("loja", desenha); setInterval(desenha, 60000); desenha();
})();
