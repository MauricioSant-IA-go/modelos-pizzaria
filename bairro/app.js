(() => {
  const { $, el, fmt, foto, pizza, precoPizza, adicionar } = Casa;
  // Promoção de cada dia, começando no domingo. Troque pelos combinados da casa.
  const SEMANA = [["Domingo", "Grande com suco de uva"], ["Segunda", "A gente descansa"], ["Terça", "Borda recheada por nossa conta"], ["Quarta", "Meio a meio pelo preço da menor"], ["Quinta", "Refri 2 litros na compra de duas grandes"], ["Sexta", "Família com preço de grande até as 19h"], ["Sábado", "Entrega grátis em pedidos de duas pizzas"]];
  const e = { a: "calabresa", b: "frango-catupiry", tamanho: "grande", borda: "sem" };
  const calmo = matchMedia("(prefers-reduced-motion: reduce)");
  function mostra(lado, inicio) {
    const alvo = $(lado === "a" ? "#metA" : "#metB"), nova = foto(e[lado]);
    if (alvo.getAttribute("src") !== nova) {
      alvo.src = nova;
      if (!calmo.matches && !inicio) alvo.animate([{ translate: lado === "a" ? "-26% 0" : "26% 0", opacity: 0 }, { translate: lado === "a" ? "-1% 0" : "1% 0", opacity: 1 }], { duration: 420, easing: "cubic-bezier(.2,.9,.2,1)" });
    }
    const igual = e.a === e.b;
    $("#resumo").textContent = igual ? `Inteira de ${pizza(e.a).nome}` : `Meia ${pizza(e.a).nome}, meia ${pizza(e.b).nome}`;
    $("#add").textContent = `Adicionar ${fmt(precoPizza(e))}`;
  }
  [["a", "#ladoA"], ["b", "#ladoB"]].forEach(([lado, onde]) => $(onde).append(...CARDAPIO.map((p) => el("label", {},
    el("input", { type: "radio", name: `lado-${lado}`, value: p.id, checked: e[lado] === p.id, onchange: () => { e[lado] = p.id; mostra(lado); } }),
    el("span", {}, el("img", { src: foto(p.id, true), alt: "" }), p.nome)))));
  $("#tamanhos").append(el("fieldset", { classe: "opcoes" }, el("legend", {}, "Tamanho"), TAMANHOS.map((t) => el("label", {},
    el("input", { type: "radio", name: "tamanho", checked: t.id === e.tamanho, onchange: () => { e.tamanho = t.id; mostra("a"); } }), el("span", {}, el("b", {}, t.nome), el("small", {}, t.info))))));
  $("#add").onclick = () => adicionar({ ...e, b: e.a === e.b ? "" : e.b, obs: "", q: 1 });
  $("#semana").append(...SEMANA.map(([d, t], i) => el("li", { classe: i === new Date().getDay() ? "hoje" : null }, el("b", {}, i === new Date().getDay() ? `Hoje, ${d.toLowerCase()}` : d), t)));
  mostra("a", true); mostra("b", true);
})();
