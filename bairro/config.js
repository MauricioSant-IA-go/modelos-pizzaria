// DADOS DA PIZZARIA: é só trocar aqui. O cardápio fica em ../comum/cardapio.js
window.CONFIG = {
  nome: "Pizzaria Dona Lurdes",
  titulo: "pizza meio a meio no seu bairro",
  cidade: "Sua cidade",
  endereco: "Rua do Exemplo, 123",
  whatsapp: "",          // só números, com 55 e DDD. Vazio = modo demonstração
  dias: [0, 2, 3, 4, 5, 6], // dias que abre: 0 domingo, 1 segunda ... 6 sábado
  diasTexto: "Terça a domingo",
  abre: "18:00",
  fecha: "23:30",
  // Entrega: uma linha por bairro. Lista vazia ([]) = taxa única para todos, a de "taxa"
  bairros: [
    { nome: "Centro", taxa: 5, tempo: "30 a 45 min" },
    { nome: "Jardim das Flores", taxa: 7, tempo: "40 a 55 min" },
    { nome: "Vila Nova", taxa: 9, tempo: "45 a 60 min" },
    { nome: "Parque do Lago", taxa: 12, tempo: "50 a 70 min" }
  ],
  taxa: 7,               // usada só quando a lista de bairros está vazia
  pedidoMinimo: 35,      // em reais, só para entrega. 0 = sem mínimo
  gratisAcima: 150,      // entrega grátis a partir deste valor. 0 = nunca
  tempo: "40 a 60 min",
  meioAMeio: "media",    // "media" das duas metades ou "maior" preço
  // Cupons: tipo "porcento", "valor" (reais) ou "entrega" (grátis). primeira = só na primeira compra; minimo = valor do pedido
  cupons: [
    { codigo: "PRIMEIRA10", tipo: "porcento", valor: 10, primeira: true, texto: "10% de desconto na primeira compra" },
    { codigo: "LEVAGRATIS", tipo: "entrega", minimo: 80, texto: "Entrega grátis neste pedido" }
  ],
  fidelidade: { selos: 10, premio: 50 }, // 10 pizzas entregues = R$ 50 de desconto. null = sem fidelidade
  sistema: true,         // pagamento pelo site, acompanhamento, selos e painel (no site real pedem servidor; veja o LEIA-ME)
  montador: false,       // true = inclui a área "Monte sua pizza" (opcional)
  demo: true             // false tira o aviso de demonstração
};
