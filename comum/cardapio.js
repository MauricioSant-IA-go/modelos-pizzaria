// CARDÁPIO: edite aqui sabores, preços e fotos. Preço = pizza grande.
window.CARDAPIO = [
  { id: "margherita", nome: "Margherita", grupo: "Clássicas", preco: 54.9, desc: "Molho de tomate, muçarela, manjericão fresco e azeite.", contem: "glúten e leite", frase: "A primeira que a casa aprendeu a fazer, e a que mais volta para a mesa.", ing: ["Molho de tomate", "Muçarela", "Manjericão", "Azeite"] },
  { id: "calabresa", nome: "Calabresa", grupo: "Clássicas", preco: 49.9, desc: "Calabresa fatiada e cebola roxa sobre molho de tomate. Vai sem queijo, à moda antiga.", contem: "glúten", frase: "Sem queijo, à moda antiga: a calabresa e a cebola dão conta.", ing: ["Molho de tomate", "Calabresa", "Cebola roxa"] },
  { id: "peperoni", nome: "Peperoni", grupo: "Clássicas", preco: 59.9, desc: "Peperoni que encrespa no forno, sobre bastante muçarela.", contem: "glúten e leite", frase: "As bordas encrespam no forno e viram copinhos crocantes.", ing: ["Molho de tomate", "Muçarela", "Peperoni"] },
  { id: "frango-catupiry", nome: "Frango com catupiry", grupo: "Clássicas", preco: 58.9, desc: "Frango desfiado e temperado, catupiry em fios e salsinha.", contem: "glúten e leite", frase: "Frango bem temperado embaixo, catupiry em fios por cima.", ing: ["Frango desfiado", "Catupiry", "Salsinha"] },
  { id: "quatro-queijos", nome: "Quatro queijos", grupo: "Queijos e verdes", preco: 62.9, desc: "Muçarela, provolone, parmesão e gorgonzola.", contem: "glúten e leite", frase: "Do mais suave ao mais forte, em cada mordida.", ing: ["Muçarela", "Provolone", "Parmesão", "Gorgonzola"] },
  { id: "espinafre-ricota", nome: "Espinafre com ricota", grupo: "Queijos e verdes", preco: 57.9, desc: "Espinafre no alho, ricota fresca e lascas de parmesão.", contem: "glúten e leite", frase: "Leve de comer, difícil de dividir.", ing: ["Espinafre no alho", "Ricota fresca", "Parmesão"] },
  { id: "legumes", nome: "Horta", grupo: "Queijos e verdes", preco: 56.9, desc: "Pimentões, tomate-cereja, azeitona preta e pesto de manjericão.", contem: "glúten, leite e castanhas", frase: "Colorida, com pesto espalhado na hora de servir.", ing: ["Pimentões", "Tomate-cereja", "Azeitona preta", "Pesto"] },
  { id: "cogumelos", nome: "Cogumelos", grupo: "Da casa", preco: 66.9, desc: "Cogumelos dourados na manteiga, cebola caramelizada e tomilho.", contem: "glúten e leite", frase: "Dourados na manteiga, com a cebola no ponto de doce.", ing: ["Cogumelos", "Cebola caramelizada", "Tomilho"] },
  { id: "parma-burrata", nome: "Parma com burrata", grupo: "Da casa", preco: 79.9, desc: "Presunto cru, burrata, rúcula e redução de balsâmico.", contem: "glúten e leite", frase: "Sai do forno quente e recebe a burrata fria por cima.", ing: ["Presunto cru", "Burrata", "Rúcula", "Balsâmico"] }
];
window.BEBIDAS = [
  { id: "agua", nome: "Água 500 ml", preco: 5 },
  { id: "refri-lata", nome: "Refrigerante lata", preco: 7 },
  { id: "refri-2l", nome: "Refrigerante 2 litros", preco: 15 },
  { id: "suco", nome: "Suco de uva integral 1 litro", preco: 19 }
];
window.TAMANHOS = [
  { id: "broto", nome: "Broto", info: "4 fatias", fator: 0.65 },
  { id: "grande", nome: "Grande", info: "8 fatias", fator: 1 },
  { id: "familia", nome: "Família", info: "12 fatias", fator: 1.35 }
];
window.BORDAS = [
  { id: "sem", nome: "Tradicional", preco: 0 },
  { id: "catupiry", nome: "Catupiry", preco: 10 },
  { id: "cheddar", nome: "Cheddar", preco: 10 }
];
