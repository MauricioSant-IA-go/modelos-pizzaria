// EXEMPLOS FICTÍCIOS para apresentar o painel cheio. Nomes, fornecedores, notas e valores são inventados.
// No sistema da pizzaria este arquivo não entra: os dados vêm dos pedidos e dos cadastros de verdade.
window.EXEMPLOS = (linha, iso) => {
  const MIN = 6e4, DIA = 864e5, agora = Date.now(), S = (i) => CARDAPIO[i % CARDAPIO.length].id;
  const pz = (a, b, tamanho = "grande", borda = "sem", q = 1, obs = "") => ({ a: S(a), b: b == null ? "" : S(b), tamanho, borda, obs, q }), beb = (i, q = 1) => ({ bebida: BEBIDAS[i % BEBIDAS.length].id, q });
  const montada = { montada: true, q: 1, nome: "Pizza montada média", info: "8 pedaços, massa tradicional\nInteira: frango, catupiry, milho, bacon", preco: 59.5, receita: { tam: "media", massa: "tradicional", itens: [["frango", "catupiry", "milho", "bacon"]] } };
  const pedido = (ha, status, d, carrinho, prep = {}) => {
    const criado = agora - ha * MIN, hist = {}, passo = Math.max(1, ha / 6); Loja.ORDEM.slice(0, Loja.ORDEM.indexOf(status) + 1).forEach((s, i) => { hist[s] = criado + i * passo * MIN; });
    const itens = carrinho.map(linha), taxa = d.end ? d.taxa || 7 : 0, total = Math.round((itens.reduce((s, i) => s + i.valor, 0) + taxa - (d.desconto || 0)) * 100) / 100;
    const pago = (d.online && status !== "pagar") || d.pagou || (status === "entregue" && !d.mesa);
    return { exemplo: true, criado, status, hist, itens, carrinho, prep, tel: "", ref: "", end: "", retirada: !d.end, desconto: 0, motivo: "", tempo: "40 a 60 min", textoTaxa: taxa ? "R$ " + taxa : "", pizzas: carrinho.reduce((s, c) => s + (c.bebida ? 0 : c.q), 0), ...d, total, ...(pago ? { recebido: hist[status] } : {}) };
  };
  const F = { forno: agora - 2 * MIN }, P = { forno: agora - 9 * MIN, pronta: agora - 3 * MIN };
  const pedidos = [
    pedido(176, "entregue", { nome: "Patrícia Nunes", end: "Rua das Flores, 210, Centro", online: true, pag: "Pix pelo site", entregador: "Wesley" }, [pz(0), beb(2)], { 0: P }),
    pedido(158, "entregue", { nome: "Seu Osvaldo", pag: "Dinheiro na retirada" }, [pz(1, null, "familia")], { 0: P }),
    pedido(141, "entregue", { nome: "Família Prado", end: "Rua do Lago, 31, Parque do Lago", taxa: 12, online: true, pag: "Cartão pelo site", entregador: "Jonas", desconto: 12, motivo: "Cupom LEVAGRATIS" }, [pz(2, 3, "familia"), pz(4), beb(2)], { 0: P, 1: P }),
    pedido(124, "entregue", { nome: "Mesa 2", mesa: 2, pag: "Na mesa", pagou: true, forma: "Cartão" }, [pz(8), beb(3), beb(0, 2)], { 0: P }),
    pedido(103, "entregue", { nome: "Renata Alves", end: "Av. Brasil, 980, Vila Nova", taxa: 9, pag: "Cartão na entrega", entregador: "Wesley" }, [pz(3), pz(1, null, "broto")], { 0: P, 1: P }),
    pedido(74, "entregue", { nome: "Mesa 5", mesa: 5, pag: "Na mesa" }, [pz(0, 2, "familia"), beb(1, 4)], { 0: P }),
    pedido(58, "entregue", { nome: "Mesa 1", mesa: 1, pag: "Na mesa" }, [pz(4), beb(3)], { 0: P }),
    pedido(52, "saiu", { nome: "Dona Célia", end: "Av. Brasil, 45, Vila Nova", taxa: 9, ref: "Portão azul, tocar duas vezes", pag: "Dinheiro na entrega, troco para R$ 100", entregador: "Jonas" }, [pz(1, 0, "familia")], { 0: P }),
    pedido(47, "saiu", { nome: "Marcelo Dias", end: "Rua Sete, 12, Jardim das Flores", ref: "Apto 41, bloco B", online: true, pag: "Pix pelo site", entregador: "Wesley" }, [pz(2), pz(7, null, "broto"), beb(2)], { 0: P, 1: P }),
    pedido(39, "saiu", { nome: "Aline Costa", pag: "Pix na retirada" }, [pz(3, 1), beb(1, 2)], { 0: P }),
    pedido(33, "preparo", { nome: "Bruno Teixeira", end: "Rua do Lago, 8, Parque do Lago", taxa: 12, ref: "Apto 32", online: true, pag: "Cartão pelo site" }, [pz(1, null, "grande", "sem", 1, "Sem cebola, por favor"), montada], { 0: P, 1: P }),
    pedido(24, "preparo", { nome: "Mesa 5", mesa: 5, pag: "Na mesa" }, [pz(8), pz(6, null, "broto")], { 0: F }),
    pedido(18, "preparo", { nome: "Camila Rocha", end: "Rua das Flores, 77, Centro", pag: "Cartão na entrega" }, [pz(0, 4, "familia", "catupiry"), beb(2)]),
    pedido(13, "preparo", { nome: "Mesa 7", mesa: 7, pag: "Na mesa" }, [pz(3), pz(2, 5), beb(1, 3), beb(0)]),
    pedido(6, "pago", { nome: "Diego Martins", end: "Travessa Um, 19, Jardim das Flores", online: true, pag: "Pix pelo site" }, [pz(2, null, "grande", "cheddar"), beb(1, 2)]),
    pedido(4, "pago", { nome: "Lúcia Ferraz", pag: "Dinheiro na retirada" }, [pz(5)]),
    pedido(2, "pagar", { nome: "Tiago Lemos", end: "Rua Sete, 77, Jardim das Flores", online: true, pag: "Pix pelo site" }, [pz(8, 7)])
  ];
  // reservas sempre nas próximas horas, de meia em meia hora
  const cheia = Math.ceil(agora / (30 * MIN)) * 30 * MIN, reserva = (id, dias, meias, nome, pessoas, mesa, origem) => { const t = new Date(cheia + dias * DIA + meias * 30 * MIN); return { exemplo: true, id, nome, pessoas, mesa, origem, dia: iso(t), hora: Loja.hora(t) }; };
  const d = (n) => iso(new Date(agora + n * DIA)), marca = (l) => l.map((x, i) => ({ exemplo: true, id: 1000 + i, ...x }));
  const casa = {
    mesas: [[1, 2, 2, "Eduardo e Bia", 62, false], [2, 4], [3, 4], [4, 4], [5, 6, 6, "Família Moura", 80, true], [6, 6], [7, 4, 3, "Sem nome", 16, false], [8, 8], [9, 2], [10, 2]].map(([n, lugares, pessoas = 0, nome = "", ha = 0, reservada = false]) => ({ n, lugares, pessoas, nome, desde: ha ? agora - ha * MIN : 0, reservada })),
    reservas: [reserva(1, 0, 1, "Helena Souza", 4, 3, "site"), reserva(2, 0, 2, "Aniversário do Caio", 8, 8, "telefone"), reserva(3, 0, 3, "Roberto Pinto", 2, 0, "site"), reserva(4, 1, 0, "Turma do vôlei", 10, 0, "WhatsApp"), reserva(5, 2, 1, "Sônia Barros", 5, 6, "site")],
    // nome, unidade, quantidade, mínimo, custo por unidade, fornecedor
    estoque: marca([["Massa (bola)", "un", 46, 40, 2.4, "Produção da casa"], ["Molho de tomate", "kg", 9.5, 6, 11, "Produção da casa"], ["Muçarela", "kg", 7.2, 12, 38, "Laticínios Modelo"], ["Calabresa", "kg", 8.4, 5, 27, "Frios Exemplo"], ["Peperoni", "kg", 3.1, 3, 62, "Frios Exemplo"], ["Frango desfiado", "kg", 6.3, 4, 29, "Frios Exemplo"], ["Catupiry", "kg", 2.2, 4, 44, "Laticínios Modelo"], ["Provolone", "kg", 2.6, 1.5, 58, "Laticínios Modelo"], ["Parmesão", "kg", 2.1, 1.5, 79, "Laticínios Modelo"], ["Gorgonzola", "kg", 1.7, 1, 66, "Laticínios Modelo"], ["Ricota fresca", "kg", 2.4, 1.5, 24, "Laticínios Modelo"], ["Burrata", "kg", 0.8, 1.2, 96, "Laticínios Modelo"], ["Cheddar", "kg", 3, 2, 41, "Laticínios Modelo"], ["Presunto cru", "kg", 1.6, 1, 118, "Frios Exemplo"], ["Bacon", "kg", 2.9, 2, 36, "Frios Exemplo"], ["Cebola roxa", "kg", 6, 3, 7, "Hortifruti Fictício"], ["Tomate", "kg", 5.2, 4, 9, "Hortifruti Fictício"], ["Pimentão", "kg", 2.8, 2, 12, "Hortifruti Fictício"], ["Cogumelos", "kg", 2.3, 2, 39, "Hortifruti Fictício"], ["Espinafre", "kg", 1.9, 1.5, 16, "Hortifruti Fictício"], ["Rúcula", "kg", 0.4, 0.3, 22, "Hortifruti Fictício"], ["Milho", "kg", 4, 2, 13, "Hortifruti Fictício"], ["Azeitona preta", "kg", 3.3, 2, 31, "Hortifruti Fictício"], ["Manjericão", "kg", 0.3, 0.2, 45, "Hortifruti Fictício"], ["Caixa de pizza", "un", 85, 100, 1.9, "Embalagens Teste"], ["Lenha", "m³", 1.5, 1, 190, "Lenhas Imaginária"]].map(([nome, un, qtd, min, custo, forn]) => ({ nome, un, qtd, min, custo, forn }))),
    notas: marca([{ num: "004512", forn: "Laticínios Modelo", dia: d(-6), venc: d(1), valor: 1248.6, itens: "20 kg de muçarela, 6 kg de catupiry, 3 kg de provolone" }, { num: "018830", forn: "Frios Exemplo", dia: d(-4), venc: d(4), valor: 812.4, itens: "12 kg de calabresa, 8 kg de frango, 4 kg de peperoni" }, { num: "002207", forn: "Hortifruti Fictício", dia: d(-2), venc: d(-1), valor: 296.75, itens: "Tomate, cebola roxa, pimentão, cogumelos e folhas" }, { num: "009941", forn: "Embalagens Teste", dia: d(-12), venc: d(-3), valor: 380, paga: true, itens: "200 caixas de pizza" }, { num: "000318", forn: "Lenhas Imaginária", dia: d(-15), venc: d(-8), valor: 570, paga: true, itens: "3 m³ de lenha de eucalipto" }]),
    contas: marca([{ nome: "Aluguel", venc: d(5), valor: 4200 }, { nome: "Energia elétrica", venc: d(2), valor: 986.3 }, { nome: "Água", venc: d(8), valor: 214.9 }, { nome: "Internet e telefone", venc: d(-2), valor: 159.9, paga: true }, { nome: "Contador", venc: d(10), valor: 650 }]),
    equipe: marca([{ nome: "Regina", funcao: "Dona", horario: "Todos os dias", area: "gestao" }, { nome: "Carla", funcao: "Gerente", horario: "17h às 24h", area: "gestao" }, { nome: "Sabrina", funcao: "Caixa", horario: "18h às 23h30", area: "caixa" }, { nome: "Toninho", funcao: "Pizzaiolo", horario: "17h às 23h30", area: "pizzaiolo" }, { nome: "Jonas", funcao: "Entregador", horario: "18h às 23h30", area: "entregas" }, { nome: "Wesley", funcao: "Entregador", horario: "18h às 23h30", area: "entregas" }]),
    vendas: [1310, 1475, 1220, 2140, 2685, 2390].map((valor, i) => ({ dia: agora - (6 - i) * DIA, valor }))
  };
  const extras = [["Vanessa Lima", "Rua das Flores, 340, Centro", "Pix pelo site", true, () => [pz(0), beb(2)]], ["Igor Batista", "Av. Brasil, 610, Vila Nova", "Dinheiro na entrega, troco para R$ 100", false, () => [pz(1, 3)]], ["Marta Reis", "", "Cartão na retirada", false, () => [pz(7), beb(1, 2)]], ["Otávio Campos", "Rua do Lago, 90, Parque do Lago", "Cartão pelo site", true, () => [montada, beb(1)]]];
  return { pedidos, casa, chega(n) { const [nome, end, pag, online, c] = extras[n % extras.length]; return pedido(0, "pago", { nome, end, pag, online }, c()); } };
};
