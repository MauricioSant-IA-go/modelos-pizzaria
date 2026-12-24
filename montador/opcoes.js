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
  // preco = na pizza grande. aba = desenho da borda: "fina", "comum" ou "recheada" (cor = recheio)
  massas: [
    { id: "fina", nome: "Fina", info: "crocante", preco: 0, aba: "fina" },
    { id: "tradicional", nome: "Tradicional", info: "macia", preco: 0, aba: "comum" },
    { id: "borda-catupiry", nome: "Borda catupiry", info: "catupiry", preco: 12, aba: "recheada", cor: "#fff3d2", contem: ["leite"] },
    { id: "borda-cheddar", nome: "Borda cheddar", info: "cheddar", preco: 12, aba: "recheada", cor: "#ffae2b", contem: ["leite"] }
  ],
  massaInicial: "tradicional",
  contemSempre: ["glúten"],  // da massa e do molho
  grupos: [["queijos", "Queijos"], ["carnes", "Carnes"], ["vegetais", "Vegetais"], ["especiais", "Especiais"]],
  // Receitas prontas da casa. No meio a meio, itens tem duas listas
  receitas: [
    { nome: "Calabresa acebolada", itens: [["mucarela", "calabresa", "cebola"]] },
    { nome: "Caipira", itens: [["frango", "catupiry", "milho", "bacon"]] },
    { nome: "Três queijos com alho", itens: [["mucarela", "catupiry", "gorgonzola", "alho"]] },
    { nome: "Horta", itens: [["tomate", "pimentao", "cogumelo", "manjericao"]] },
    { nome: "Picante", itens: [["mucarela", "peperoni", "cebola", "pimenta"]], massa: "fina" },
    { nome: "Metade margherita, metade peperoni", itens: [["mucarela", "tomate", "manjericao"], ["mucarela", "peperoni"]] }
  ],
  // grupo = aba onde aparece. contem = alérgenos certos; podeConter = depende da marca que a pizzaria usa. combina = sugestões
  // preco = na pizza grande inteira (em meia pizza, metade). n = quantos pedaços aparecem. tam = tamanho de cada um. camada = quem fica por cima
  ingredientes: [
    { id: "azeitona", nome: "Azeitona", grupo: "vegetais", incluso: true, preco: 0, img: ["azeitona-1", "azeitona-2"], n: 14, tam: 0.13, camada: 9 },
    { id: "mucarela", nome: "Muçarela", grupo: "queijos", contem: ["leite"], combina: ["tomate", "manjericao", "calabresa"], preco: 7, derrete: true, img: ["mucarela-1", "mucarela-2", "mucarela-3"], n: 34, tam: 0.38, camada: 1 },
    { id: "catupiry", nome: "Catupiry", grupo: "queijos", contem: ["leite"], combina: ["frango", "milho", "bacon"], preco: 8, img: ["catupiry-1", "catupiry-2"], n: 12, tam: 0.24, camada: 3 },
    { id: "cheddar", nome: "Cheddar", grupo: "queijos", contem: ["leite"], podeConter: ["soja"], combina: ["bacon", "cebola"], preco: 8, img: ["cheddar-1", "cheddar-2"], n: 11, tam: 0.23, camada: 3 },
    { id: "gorgonzola", nome: "Gorgonzola", grupo: "queijos", contem: ["leite"], combina: ["cogumelo", "mucarela"], preco: 9, img: ["gorgonzola-1", "gorgonzola-2"], n: 15, tam: 0.21, camada: 4 },
    { id: "calabresa", nome: "Calabresa", grupo: "carnes", podeConter: ["soja"], combina: ["cebola", "mucarela", "pimenta"], preco: 7, img: ["calabresa-1", "calabresa-2"], n: 15, tam: 0.29, camada: 4 },
    { id: "peperoni", nome: "Peperoni", grupo: "carnes", podeConter: ["soja"], combina: ["mucarela", "pimenta", "cebola"], preco: 9, img: ["peperoni-1", "peperoni-2", "peperoni-3"], n: 17, tam: 0.25, camada: 4 },
    { id: "frango", nome: "Frango", grupo: "carnes", combina: ["catupiry", "milho", "bacon"], preco: 8, img: ["frango-1", "frango-2", "frango-3"], n: 20, tam: 0.33, camada: 2 },
    { id: "bacon", nome: "Bacon", grupo: "carnes", podeConter: ["soja"], combina: ["cheddar", "cebola", "milho"], preco: 9, img: ["bacon-1", "bacon-2"], n: 15, tam: 0.33, camada: 5 },
    { id: "cogumelo", nome: "Cogumelo", grupo: "vegetais", combina: ["alho", "mucarela", "gorgonzola"], preco: 9, img: ["cogumelo-1", "cogumelo-2"], n: 14, tam: 0.24, camada: 5 },
    { id: "cebola", nome: "Cebola roxa", grupo: "vegetais", combina: ["calabresa", "bacon"], preco: 4, img: ["cebola"], n: 14, tam: 0.3, camada: 5 },
    { id: "tomate", nome: "Tomate", grupo: "vegetais", combina: ["manjericao", "mucarela", "alho"], preco: 4, img: ["tomate-1", "tomate-2"], n: 14, tam: 0.22, camada: 5 },
    { id: "pimentao", nome: "Pimentão", grupo: "vegetais", combina: ["cebola", "calabresa"], preco: 4, img: ["pimentao-1", "pimentao-2", "pimentao-3"], n: 15, tam: 0.27, camada: 5 },
    { id: "milho", nome: "Milho", grupo: "vegetais", combina: ["frango", "bacon", "catupiry"], preco: 4, img: ["milho-1", "milho-2", "milho-3"], n: 18, tam: 0.19, camada: 5 },
    { id: "manjericao", nome: "Manjericão", grupo: "especiais", combina: ["tomate", "mucarela"], preco: 4, img: ["manjericao-1", "manjericao-2", "manjericao-3", "manjericao-4"], n: 11, tam: 0.27, camada: 7 },
    { id: "alho", nome: "Alho frito", grupo: "especiais", combina: ["cogumelo", "tomate"], preco: 4, img: ["alho-1", "alho-2"], n: 15, tam: 0.2, camada: 6 },
    { id: "pimenta", nome: "Pimenta calabresa", grupo: "especiais", combina: ["calabresa", "peperoni"], preco: 3, img: ["pimenta-1", "pimenta-2"], n: 18, tam: 0.24, camada: 6 }
  ]
};
