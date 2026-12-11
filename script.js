// ===== SALDO (compartilhado e salvo no navegador) =====
let saldo = Number(localStorage.getItem("fnk_saldo") ?? 1000);
const fmt = (v) => v.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function setSaldo(novo) {
  saldo = Math.max(0, Math.round(novo * 100) / 100);
  localStorage.setItem("fnk_saldo", saldo);
  document.getElementById("saldoNav").textContent = fmt(saldo);
  document.querySelectorAll(".saldo").forEach((el) => (el.textContent = fmt(saldo)));
  document.getElementById("recarga").classList.toggle("escondido", saldo >= 1);
}
document.getElementById("btnRecarga").onclick = () => setSaldo(saldo + 1000);

// ===== NAVEGAÇÃO =====
function irPara(pagina) {
  document.querySelectorAll(".pagina").forEach((p) => p.classList.toggle("ativa", p.id === pagina));
  document.querySelectorAll(".links button").forEach((b) => b.classList.toggle("ativo", b.dataset.page === pagina));
  window.scrollTo(0, 0);
}
document.querySelectorAll("[data-page]").forEach((el) => (el.onclick = () => irPara(el.dataset.page)));

// ===== FAVELA CRASH =====
const elAposta = document.getElementById("aposta");
const elAuto = document.getElementById("autoSaque");
const elMult = document.getElementById("mult");
const elMsg = document.getElementById("crashMsg");
const elLinha = document.getElementById("crashLinha");
const btnCrash = document.getElementById("btnCrash");
let crash = { estado: "parado", mult: 1, alvo: 0, timer: null, pontos: [1], aposta: 0, rodadas: [] };

document.querySelectorAll(".rapidos button").forEach((b) => (b.onclick = () => {
  if (crash.estado === "voando") return;
  const a = Number(elAposta.value) || 0;
  if (b.dataset.r === "meio") elAposta.value = Math.max(1, Math.floor(a / 2));
  if (b.dataset.r === "dobro") elAposta.value = a * 2;
  if (b.dataset.r === "cem") elAposta.value = 100;
  if (b.dataset.r === "max") elAposta.value = Math.floor(saldo);
}));

function desenharCrash() {
  const max = Math.max(2, ...crash.pontos);
  const n = Math.max(1, crash.pontos.length - 1);
  elLinha.setAttribute("points", crash.pontos.map((p, i) => `${(i / n) * 100},${100 - ((p - 1) / (max - 1)) * 90}`).join(" "));
  elMult.textContent = crash.mult.toFixed(2) + "x";
}

function fimCrash(ganhou) {
  clearInterval(crash.timer);
  const valor = ganhou ? Math.floor(crash.aposta * crash.mult * 100) / 100 : crash.aposta;
  if (ganhou) setSaldo(saldo + valor);
  crash.estado = ganhou ? "sacou" : "crash";
  elMult.classList.toggle("explodiu", !ganhou);
  elLinha.setAttribute("stroke", ganhou ? "var(--verde)" : "var(--vermelho)");
  elMsg.textContent = ganhou ? `🏆 Sacou em ${crash.mult.toFixed(2)}x e levou ${fmt(valor)} FNK` : "💥 CRASH! Perdeu a aposta";
  btnCrash.textContent = "APOSTAR";
  btnCrash.className = "btn-verde largo";
  elAposta.disabled = false;
  crash.rodadas.unshift({ m: crash.mult, ganhou, valor });
  crash.rodadas = crash.rodadas.slice(0, 12);
  document.getElementById("crashHist").innerHTML = crash.rodadas.map((r) => `<span class="pilula ${r.m >= 2 ? "bom" : "ruim"}">${r.m.toFixed(2)}x</span>`).join("");
  document.getElementById("crashTabela").innerHTML = crash.rodadas.map((r) =>
    `<tr><td>${r.m.toFixed(2)}x</td><td class="${r.ganhou ? "verde" : "vermelho"}">${r.ganhou ? "Sacou" : "Crash"}</td><td>${r.ganhou ? "+" : "-"}${fmt(r.valor)} FNK</td></tr>`).join("");
}

btnCrash.onclick = () => {
  if (crash.estado === "voando") return fimCrash(true); // sacar
  const aposta = Number(elAposta.value);
  if (!aposta || aposta <= 0 || aposta > saldo) { elMsg.textContent = "Saldo insuficiente para essa aposta"; return; }
  setSaldo(saldo - aposta);
  crash = { ...crash, estado: "voando", mult: 1, pontos: [1], aposta, alvo: Math.max(1, Math.floor((0.97 / (1 - Math.random())) * 100) / 100) };
  elMult.classList.remove("explodiu");
  elLinha.setAttribute("stroke", "var(--verde)");
  elMsg.textContent = "Subindo no grave... 🔊";
  btnCrash.textContent = "SACAR";
  btnCrash.className = "btn-dourado largo";
  elAposta.disabled = true;
  crash.timer = setInterval(() => {
    const m = +(crash.mult * 1.01).toFixed(2);
    if (m >= crash.alvo) { crash.mult = crash.alvo; desenharCrash(); return fimCrash(false); }
    crash.mult = m;
    crash.pontos = [...crash.pontos, m].slice(-120);
    desenharCrash();
    const auto = Number(elAuto.value);
    if (auto > 1 && m >= auto) fimCrash(true);
  }, 60);
};

// ===== CASSINO (ROLETA EUROPEIA) =====
const ORDEM = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26];
const VERMELHOS = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
const cor = (n) => (n === 0 ? "var(--rol-verde)" : VERMELHOS.has(n) ? "var(--rol-vermelho)" : "var(--rol-preto)");
const SEG = 360 / 37;
const EXTERNAS = [
  { id: "r", label: "Vermelho", paga: 1, ganha: (n) => VERMELHOS.has(n) },
  { id: "b", label: "Preto", paga: 1, ganha: (n) => n > 0 && !VERMELHOS.has(n) },
  { id: "p", label: "Par", paga: 1, ganha: (n) => n > 0 && n % 2 === 0 },
  { id: "i", label: "Ímpar", paga: 1, ganha: (n) => n % 2 === 1 },
  { id: "l", label: "1–18", paga: 1, ganha: (n) => n >= 1 && n <= 18 },
  { id: "h", label: "19–36", paga: 1, ganha: (n) => n >= 19 },
  { id: "d1", label: "1ª dúzia", paga: 2, ganha: (n) => n >= 1 && n <= 12 },
  { id: "d2", label: "2ª dúzia", paga: 2, ganha: (n) => n >= 13 && n <= 24 },
  { id: "d3", label: "3ª dúzia", paga: 2, ganha: (n) => n >= 25 },
];
const APOSTAS = new Map(EXTERNAS.map((a) => [a.id, a]));
for (let n = 0; n <= 36; n++) APOSTAS.set("n" + n, { id: "n" + n, paga: 35, ganha: (x) => x === n });

let ficha = 10, mesa = {}, rotacao = 0, girando = false, histRoleta = [];
const roda = document.getElementById("roda");
roda.style.background = `conic-gradient(${ORDEM.map((n, i) => `${cor(n)} ${i * SEG}deg ${(i + 1) * SEG}deg`).join(",")})`;
roda.insertAdjacentHTML("afterbegin", ORDEM.map((n, i) => `<div class="num" style="transform:translateX(-50%) rotate(${(i + 0.5) * SEG}deg)"><span>${n}</span></div>`).join(""));

const elFichas = document.getElementById("fichas");
elFichas.innerHTML = [1, 5, 10, 25, 100].map((v) => `<button data-v="${v}" class="${v === ficha ? "ativo" : ""}">${v}</button>`).join("");
elFichas.querySelectorAll("button").forEach((b) => (b.onclick = () => {
  ficha = Number(b.dataset.v);
  elFichas.querySelectorAll("button").forEach((x) => x.classList.toggle("ativo", x === b));
}));

const elNumeros = document.getElementById("mesaNumeros");
let htmlNum = `<button class="casa zero" data-a="n0" style="background:${cor(0)}">0</button>`;
for (const linha of [3, 2, 1]) for (let c = 0; c < 12; c++) { const n = c * 3 + linha; htmlNum += `<button class="casa" data-a="n${n}" style="background:${cor(n)}">${n}</button>`; }
elNumeros.innerHTML = htmlNum;
document.getElementById("mesaExternas").innerHTML = EXTERNAS.map((a) => `<button class="externa" data-a="${a.id}">${a.label}</button>`).join("");

const totalMesa = () => Object.values(mesa).reduce((a, b) => a + b, 0);
function atualizarMesa() {
  document.querySelectorAll("[data-a]").forEach((b) => {
    b.querySelector(".chip")?.remove();
    if (mesa[b.dataset.a]) b.insertAdjacentHTML("beforeend", `<span class="chip">${mesa[b.dataset.a]}</span>`);
  });
  document.getElementById("naMesa").textContent = fmt(totalMesa());
  document.getElementById("btnGirar").disabled = !totalMesa() || girando;
}
document.querySelectorAll("[data-a]").forEach((b) => (b.onclick = () => {
  if (girando || totalMesa() + ficha > saldo) return;
  mesa[b.dataset.a] = (mesa[b.dataset.a] || 0) + ficha;
  atualizarMesa();
}));
document.getElementById("btnLimpar").onclick = () => { if (!girando) { mesa = {}; atualizarMesa(); } };

document.getElementById("btnGirar").onclick = () => {
  const total = totalMesa();
  if (!total || girando) return;
  setSaldo(saldo - total);
  const n = Math.floor(Math.random() * 37);
  const alvo = 360 - (ORDEM.indexOf(n) + 0.5) * SEG;
  rotacao = rotacao - (rotacao % 360) + 360 * 6 + alvo;
  girando = true;
  const elRes = document.getElementById("resRoleta");
  elRes.classList.add("escondido");
  document.getElementById("numSorteado").textContent = "…";
  document.getElementById("btnGirar").textContent = "GIRANDO...";
  atualizarMesa();
  roda.style.transition = "transform 5s cubic-bezier(0.15,0.8,0.2,1)";
  roda.style.transform = `rotate(${rotacao}deg)`;
  setTimeout(() => {
    let ganho = 0;
    for (const [id, v] of Object.entries(mesa)) { const a = APOSTAS.get(id); if (a.ganha(n)) ganho += v * (a.paga + 1); }
    if (ganho) setSaldo(saldo + ganho);
    const lucro = ganho - total;
    document.getElementById("numSorteado").textContent = n;
    elRes.textContent = `Deu ${n}! ` + (lucro > 0 ? `Você ganhou ${fmt(lucro)} FNK` : lucro === 0 ? "Você recuperou sua aposta" : `Você perdeu ${fmt(-lucro)} FNK`);
    elRes.className = "resultado " + (lucro >= 0 ? "ganhou" : "perdeu");
    histRoleta = [n, ...histRoleta].slice(0, 15);
    document.getElementById("roletaHist").innerHTML = histRoleta.map((x) => `<span class="bola" style="background:${cor(x)}">${x}</span>`).join("");
    girando = false; mesa = {};
    document.getElementById("btnGirar").textContent = "GIRAR";
    atualizarMesa();
  }, 5200);
};

// ===== CRIPTOMOEDAS =====
const MOEDAS = [
  { s: "FNK", n: "FunkCoin", p: 12.4, vol: 0.03 },
  { s: "MDL", n: "Medalhão", p: 245.1, vol: 0.015 },
  { s: "BLE", n: "BaileToken", p: 0.87, vol: 0.06 },
  { s: "GRV", n: "GraveChain", p: 58.3, vol: 0.025 },
  { s: "PPZ", n: "Paredão", p: 3.21, vol: 0.045 },
];
let historico = MOEDAS.map((m) => Array(40).fill(m.p));
let carteira = JSON.parse(localStorage.getItem("fnk_carteira") || "{}");
let sel = 0;
const preco = (i) => historico[i][historico[i].length - 1];
const salvarCarteira = () => localStorage.setItem("fnk_carteira", JSON.stringify(carteira));

function spark(d, sobe) {
  const mn = Math.min(...d), mx = Math.max(...d);
  const pts = d.map((v, i) => `${(i / (d.length - 1)) * 100},${30 - ((v - mn) / (mx - mn || 1)) * 28}`).join(" ");
  return `<svg class="spark" viewBox="0 0 100 30" preserveAspectRatio="none"><polyline points="${pts}" fill="none" stroke="${sobe ? "var(--verde)" : "var(--vermelho)"}" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>`;
}

function desenharCripto() {
  document.getElementById("criptoTabela").innerHTML = MOEDAS.map((m, i) => {
    const p = preco(i), v = ((p - historico[i][0]) / historico[i][0]) * 100;
    return `<tr data-i="${i}" class="${i === sel ? "sel" : ""}"><td><b>${m.s}</b> <span class="muted">${m.n}</span></td><td>${fmt(p)}</td><td class="${v >= 0 ? "verde" : "vermelho"}">${v >= 0 ? "▲" : "▼"} ${v.toFixed(2)}%</td><td>${spark(historico[i], v >= 0)}</td></tr>`;
  }).join("");
  document.querySelectorAll("#criptoTabela tr").forEach((tr) => (tr.onclick = () => { sel = Number(tr.dataset.i); desenharCripto(); }));
  const m = MOEDAS[sel], pos = carteira[m.s];
  document.getElementById("moedaNome").textContent = `${m.s} · ${m.n}`;
  document.getElementById("moedaPreco").textContent = fmt(preco(sel)) + " FNK";
  document.getElementById("posicao").textContent = pos ? `Você tem ${pos.q.toFixed(4)} ${m.s} (vale ${fmt(pos.q * preco(sel))} FNK)` : "Você não tem essa moeda";
  const patrimonio = MOEDAS.reduce((a, x, i) => a + (carteira[x.s]?.q || 0) * preco(i), 0);
  const custo = Object.values(carteira).reduce((a, c) => a + c.custo, 0);
  const lucro = patrimonio - custo;
  document.getElementById("patrimonio").textContent = fmt(patrimonio) + " FNK";
  const elL = document.getElementById("lucro");
  elL.textContent = fmt(lucro) + " FNK";
  elL.className = "valor " + (lucro >= 0 ? "verde" : "vermelho");
}

document.getElementById("btnComprar").onclick = () => {
  const valor = Number(document.getElementById("valorCripto").value);
  if (!valor || valor <= 0 || valor > saldo) return;
  const m = MOEDAS[sel], atual = carteira[m.s] || { q: 0, custo: 0 };
  setSaldo(saldo - valor);
  carteira[m.s] = { q: atual.q + valor / preco(sel), custo: atual.custo + valor };
  salvarCarteira(); desenharCripto();
};
document.getElementById("btnVender").onclick = () => {
  const m = MOEDAS[sel], pos = carteira[m.s];
  if (!pos) return;
  setSaldo(saldo + pos.q * preco(sel));
  delete carteira[m.s];
  salvarCarteira(); desenharCripto();
};

setInterval(() => {
  historico = historico.map((serie, i) => {
    const novo = Math.max(0.01, serie[serie.length - 1] * (1 + (Math.random() - 0.49) * MOEDAS[i].vol));
    return [...serie.slice(1), novo];
  });
  desenharCripto();
}, 1500);

// ===== INÍCIO =====
setSaldo(saldo);
desenharCripto();
