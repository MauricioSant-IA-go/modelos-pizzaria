// Dados usados só na página de apresentação do montador (index.html desta pasta).
window.CONFIG = {
  nome: "Sua pizzaria", titulo: "monte a sua pizza", cidade: "Sua cidade", endereco: "Rua do Exemplo, 123", whatsapp: "",
  dias: [0, 1, 2, 3, 4, 5, 6], diasTexto: "Todos os dias", abre: "18:00", fecha: "23:30",
  bairros: [{ nome: "Centro", taxa: 5, tempo: "30 a 45 min" }, { nome: "Vila Nova", taxa: 9, tempo: "45 a 60 min" }],
  // Cupons: tipo "porcento", "valor" (reais) ou "entrega" (grátis). primeira = só na primeira compra; minimo = valor do pedido
  cupons: [
    { codigo: "PRIMEIRA10", tipo: "porcento", valor: 10, primeira: true, texto: "10% de desconto na primeira compra" },
    { codigo: "LEVAGRATIS", tipo: "entrega", minimo: 80, texto: "Entrega grátis neste pedido" }
  ],
  fidelidade: { selos: 10, premio: 50 }, // 10 pizzas entregues = R$ 50 de desconto. null = sem fidelidade
  sistema: true,         // pagamento pelo site, acompanhamento, selos e painel (no site real pedem servidor; veja o LEIA-ME)
  taxa: 7, tempo: "40 a 60 min", pedidoMinimo: 0, gratisAcima: 0, meioAMeio: "media", montador: true, demo: true
};
