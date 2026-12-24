// FICHA TÉCNICA: quanto vai de cada ingrediente na pizza GRANDE inteira, em gramas.
// Os valores são de exemplo: troque pelos da casa. O estoque baixa por esta lista quando a pizza vai ao forno.
window.FICHA = {
  tamanhos: { broto: 0.65, pequena: 0.6, media: 0.85, grande: 1, familia: 1.35 },
  borda: 150,
  // [nome no estoque, gramas, nomes usados no cardápio, código no "Monte sua pizza"]
  itens: [
    ["Molho de tomate", 120, ["Molho de tomate"]], ["Muçarela", 220, ["Muçarela"], "mucarela"], ["Calabresa", 180, ["Calabresa"], "calabresa"],
    ["Peperoni", 130, ["Peperoni"], "peperoni"], ["Frango desfiado", 200, ["Frango desfiado"], "frango"], ["Catupiry", 130, ["Catupiry"], "catupiry"],
    ["Provolone", 80, ["Provolone"]], ["Parmesão", 50, ["Parmesão"]], ["Gorgonzola", 70, ["Gorgonzola"], "gorgonzola"], ["Ricota fresca", 150, ["Ricota fresca"]],
    ["Burrata", 120, ["Burrata"]], ["Presunto cru", 90, ["Presunto cru"]], ["Cheddar", 120, [], "cheddar"], ["Bacon", 90, [], "bacon"],
    ["Cebola roxa", 60, ["Cebola roxa", "Cebola caramelizada"], "cebola"], ["Tomate", 110, ["Tomate-cereja"], "tomate"], ["Pimentão", 70, ["Pimentões"], "pimentao"],
    ["Cogumelos", 150, ["Cogumelos"], "cogumelo"], ["Espinafre", 140, ["Espinafre no alho"]], ["Rúcula", 30, ["Rúcula"]], ["Milho", 80, [], "milho"],
    ["Azeitona preta", 40, ["Azeitona preta"], "azeitona"], ["Manjericão", 8, ["Manjericão"], "manjericao"], ["Alho frito", 15, [], "alho"],
    ["Pimenta calabresa", 3, [], "pimenta"], ["Salsinha", 5, ["Salsinha"]], ["Tomilho", 3, ["Tomilho"]], ["Pesto", 40, ["Pesto"]], ["Azeite", 15, ["Azeite"]], ["Balsâmico", 15, ["Balsâmico"]]
  ]
};
