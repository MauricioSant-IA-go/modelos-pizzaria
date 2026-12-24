// MONTADOR DE PIZZA: edite aqui tamanhos, preços e ingredientes.
window.MONTADOR = {
  limite: 4,               // ingredientes que o cliente escolhe (massa, molho e azeitona não contam)
  limitePor: "metade",     // no meio a meio: "metade" = até 4 em cada lado; "pizza" = até 4 somando os dois
  // base = preço com massa, molho e azeitona. fator = quanto do preço de cada ingrediente é cobrado neste tamanho
  tamanhos: [
    { id: "pequena", nome: "Pequena", info: "brotinho, 4 pedaços", pedacos: 4, base: 24.9, fator: 0.6, escala: 0.76 },
    { id: "media", nome: "Média", info: "8 pedaços", pedacos: 8, base: 34.9, fator: 0.85, escala: 0.88 },
    { id: "grande", nome: "Grande", info: "8 pedaços", pedacos: 8, base: 42.9, fator: 1, escala: 1 }
  ],
  tamanhoInicial: "grande",
  // preco = na pizza grande inteira (em meia pizza, metade). n = quantos pedaços aparecem. tam = tamanho de cada um. camada = quem fica por cima
  ingredientes: [
    { id: "azeitona", nome: "Azeitona", incluso: true, preco: 0, img: ["azeitona-1", "azeitona-2"], n: 14, tam: 0.13, camada: 6 },
    { id: "mucarela", nome: "Muçarela", preco: 7, leite: true, derrete: true, img: ["mucarela-1", "mucarela-2", "mucarela-3"], n: 34, tam: 0.38, camada: 1 },
    { id: "catupiry", nome: "Catupiry", preco: 8, leite: true, img: ["catupiry-1", "catupiry-2"], n: 12, tam: 0.24, camada: 3 },
    { id: "calabresa", nome: "Calabresa", preco: 7, img: ["calabresa-1", "calabresa-2"], n: 15, tam: 0.29, camada: 4 },
    { id: "peperoni", nome: "Peperoni", preco: 9, img: ["peperoni-1", "peperoni-2", "peperoni-3"], n: 17, tam: 0.25, camada: 4 },
    { id: "frango", nome: "Frango", preco: 8, img: ["frango-1", "frango-2", "frango-3"], n: 20, tam: 0.33, camada: 2 },
    { id: "bacon", nome: "Bacon", preco: 9, img: ["bacon-1", "bacon-2"], n: 15, tam: 0.33, camada: 5 },
    { id: "cogumelo", nome: "Cogumelo", preco: 9, img: ["cogumelo-1", "cogumelo-2"], n: 14, tam: 0.24, camada: 5 },
    { id: "cebola", nome: "Cebola roxa", preco: 4, img: ["cebola"], n: 14, tam: 0.3, camada: 5 },
    { id: "tomate", nome: "Tomate", preco: 4, img: ["tomate-1", "tomate-2"], n: 14, tam: 0.22, camada: 5 },
    { id: "pimentao", nome: "Pimentão", preco: 4, img: ["pimentao-1", "pimentao-2", "pimentao-3"], n: 15, tam: 0.27, camada: 5 },
    { id: "milho", nome: "Milho", preco: 4, img: ["milho-1", "milho-2", "milho-3"], n: 18, tam: 0.19, camada: 5 },
    { id: "manjericao", nome: "Manjericão", preco: 4, img: ["manjericao-1", "manjericao-2", "manjericao-3", "manjericao-4"], n: 11, tam: 0.27, camada: 7 }
  ]
};
