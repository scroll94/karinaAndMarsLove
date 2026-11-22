(() => {
"use strict";
const T = window.TICKETS, TOP = window.TOPICS, N = T.length;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

/* ================= сохранение ================= */
const KEY = "karina-bilety-v1";
const today = () => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
let S;
function load() {
  try { S = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { S = {}; }
  S.t = S.t || {}; S.days = S.days || {}; S.passes = S.passes || 0; S.cases = S.cases || 0; S.spins = S.spins || 0;
  S.answers = S.answers || 0; S.decks = S.decks || {}; if (S.sound === undefined) S.sound = true;
  if (!Array.isArray(S.bag)) S.bag = [];
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
load();
const st = i => (S.t[i] && S.t[i].s) || null;

function rateTicket(i, r) {
  const o = S.t[i] || (S.t[i] = { k: 0, a: 0, d: 0 });
  o.s = r; o.last = Date.now();
  if (r === "know") o.k++; else if (r === "almost") o.a++; else o.d++;
  S.answers++; S.days[today()] = (S.days[today()] || 0) + 1;
  save();
}

/* ================= звук (WebAudio) ================= */
let AC = null, master = null;
function ac() {
  if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); master = AC.createGain(); master.gain.value = .6; master.connect(AC.destination); } catch (e) { return null; } }
  if (AC.state === "suspended") AC.resume();
  return AC;
}
function tone(f, dur, { type = "sine", vol = .2, at = 0, f2 = null, attack = .005 } = {}) {
  if (!S.sound || !ac()) return;
  const t = AC.currentTime + at, o = AC.createOscillator(), g = AC.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + .05);
}
let noiseBuf = null;
function noise(dur, { vol = .2, at = 0, from = 400, to = 4000, q = 1 } = {}) {
  if (!S.sound || !ac()) return;
  if (!noiseBuf) { noiseBuf = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const t = AC.currentTime + at, s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
  s.buffer = noiseBuf; f.type = "bandpass"; f.Q.value = q;
  f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(master); s.start(t); s.stop(t + dur + .05);
}
const SFX = {
  tick() { tone(2200 + Math.random() * 300, .035, { type: "square", vol: .07, f2: 900 }); noise(.03, { vol: .12, from: 3000, to: 5000, q: 4 }); },
  flip() { tone(520, .16, { type: "sine", vol: .12, f2: 880 }); noise(.12, { vol: .05, from: 800, to: 3000 }); },
  pop() { tone(700, .09, { type: "triangle", vol: .12, f2: 1300 }); },
  whoosh() { noise(.7, { vol: .25, from: 200, to: 3500, q: .8 }); tone(180, .6, { type: "sawtooth", vol: .04, f2: 600 }); },
  know() { [880, 1108, 1318].forEach((f, i) => tone(f, .25, { type: "triangle", vol: .13, at: i * .07 })); },
  almost() { [660, 830].forEach((f, i) => tone(f, .22, { type: "triangle", vol: .12, at: i * .08 })); },
  dont() { tone(420, .3, { type: "sine", vol: .14, f2: 260 }); },
  reveal(level) {
    const scales = [[523, 659, 784], [587, 740, 880, 1175], [659, 830, 988, 1318], [698, 880, 1046, 1397, 1760], [784, 988, 1175, 1568, 1976, 2349]];
    const sc = scales[level] || scales[0];
    sc.forEach((f, i) => { tone(f, .5, { type: "triangle", vol: .14, at: i * .09 }); tone(f * 2, .4, { type: "sine", vol: .04, at: i * .09 + .02 }); });
    if (level >= 3) noise(1.2, { vol: .08, at: .1, from: 6000, to: 9000, q: 2 });
  },
  fanfare() {
    const seq = [[523, 0], [659, .12], [784, .24], [1046, .4], [784, .58], [1046, .7], [1318, .9]];
    seq.forEach(([f, t]) => { tone(f, .45, { type: "triangle", vol: .16, at: t }); tone(f / 2, .45, { type: "sine", vol: .08, at: t }); });
  },
  word(i) { tone(600 + i * 90, .25, { type: "triangle", vol: .14, f2: 900 + i * 110 }); tone(1200 + i * 180, .2, { type: "sine", vol: .05, at: .03 }); }
};
const soundBtn = $("#soundBtn");
function paintSound() { soundBtn.textContent = S.sound ? "🔊" : "🔇"; }
soundBtn.onclick = () => { S.sound = !S.sound; save(); paintSound(); if (S.sound) SFX.pop(); };
paintSound();

/* ================= милые сообщения ================= */
const LOVE = [
  "Ты самая умная девочка на свете 💗", "Я в тебя верю больше, чем в анатомию 🐾", "Каждый билет — шаг к пятёрке, зайка",
  "Ты справишься, котёнок, я рядом 🫶", "Учись, принцесса, а я буду гордиться тобой", "Моя клубничка выучит всё 🍓",
  "Красотка, ещё чуть-чуть и экзамен твой", "Даже рубец, сетка и книжка тебя боятся 😼", "Ты моя самая любимая отличница",
  "Сделай перерыв и выпей чаю, малыш ☕", "Сердце у коровы весит 2 кг, а моё — всё твоё 💞", "Умничка! Я тебя очень люблю",
  "Ты сияешь ярче, чем тапетум у кошки ✨", "Милашка, ты уже так много знаешь!", "Обнимаю тебя крепко-крепко 🤗",
  "Ни один билет не устоит перед тобой", "Ты мой самый любимый человечек", "Молодчинка! Горжусь тобой каждый день"
];
const PRAISE = ["Умничка! 💖", "Молодчинка! ✨", "Принцесса знает всё 👑", "Красотка и отличница 💅", "Вот это да, зайка! 🐰", "Клубничка моя 🍓", "Котёнок, ты супер! 🐱", "Милашка! Так держать 💗"];
const rnd = a => a[Math.floor(Math.random() * a.length)];
let toastT;
function toast(msg) { const t = $("#toast"); t.textContent = msg; t.classList.add("show"); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("show"), 2600); }

/* ================= фон: сердечки ================= */
const FL = ["💗", "💕", "💖", "🤍", "🌸", "💞", "♡", "🍓", "✨"];
function spawnFloater() {
  if (document.hidden) return;
  const e = document.createElement("span");
  e.className = "floater"; e.textContent = rnd(FL);
  const size = 14 + Math.random() * 26;
  e.style.cssText = `left:${Math.random() * 100}vw;font-size:${size}px;--dx:${(Math.random() * 120 - 60).toFixed(0)}px;--rot:${(Math.random() * 60 - 30).toFixed(0)}deg;--o:${(.25 + Math.random() * .45).toFixed(2)};animation-duration:${(10 + Math.random() * 10).toFixed(1)}s`;
  $("#floaters").appendChild(e);
  setTimeout(() => e.remove(), 21000);
}
for (let i = 0; i < 8; i++) setTimeout(spawnFloater, i * 400);
setInterval(spawnFloater, 900);
document.addEventListener("pointerdown", ev => {
  if (ev.target.closest(".fcard")) return;
  for (let i = 0; i < 6; i++) {
    const s = document.createElement("span"); s.className = "spark"; s.textContent = rnd(["💗", "💕", "✨", "💖"]);
    const a = Math.random() * Math.PI * 2, d = 30 + Math.random() * 40;
    s.style.cssText = `left:${ev.clientX}px;top:${ev.clientY}px;--x:${Math.cos(a) * d}px;--y:${Math.sin(a) * d}px;--r:${Math.random() * 90 - 45}deg;font-size:${10 + Math.random() * 10}px`;
    document.body.appendChild(s); setTimeout(() => s.remove(), 900);
  }
});

/* ================= разметка ответа ================= */
const esc = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const inl = s => esc(s).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/\*(.+?)\*/g, "<em>$1</em>");
function md(src) {
  let h = "", depth = 0;
  const close = to => { while (depth > to) { h += "</li></ul>"; depth--; } };
  src.trim().split("\n").forEach(raw => {
    if (!raw.trim()) return;
    const m = raw.match(/^(\s*)- (.*)$/);
    if (m) {
      const lvl = m[1].length >= 2 ? 2 : 1;
      if (lvl > depth) { while (depth < lvl) { h += "<ul><li>"; depth++; } }
      else { close(lvl); h += "</li><li>"; }
      h += inl(m[2]);
    } else {
      close(0);
      if (raw.startsWith("## ")) h += "<h4>" + inl(raw.slice(3)) + "</h4>";
      else h += "<p>" + inl(raw.trim()) + "</p>";
    }
  });
  close(0);
  return h;
}
const ansCache = {};
const ans = i => ansCache[i] || (ansCache[i] = md(T[i][2]));
const STL = { know: ["💖 знаю", "var(--know)"], almost: ["🤔 почти", "var(--almost)"], dont: ["😿 не знаю", "var(--dont)"] };

function cardEl(i) {
  const [tp, q] = T[i], s = st(i), d = document.createElement("div");
  d.className = "fcard enter";
  d.innerHTML = `<div class="flip">
    <div class="face front">
      ${s ? `<span class="f-status" style="background:${STL[s][1]}">${STL[s][0]}</span>` : ""}
      <div class="f-num">билет</div><div class="f-big">№${i + 1}</div>
      <div class="f-topic">${TOP[tp].emoji} ${TOP[tp].name}</div>
      <div class="f-q">${esc(q)}</div>
      <div class="f-hint">👆 нажми, чтобы увидеть ответ</div>
    </div>
    <div class="face back">
      <div class="b-head"><small>Билет №${i + 1} · ответ</small><p>${esc(q)}</p></div>
      <div class="b-body ans">${ans(i)}</div>
    </div></div>`;
  return d;
}

/* ================= навигация ================= */
let view = "home";
function go(v) {
  view = v;
  $$(".view").forEach(e => e.classList.toggle("active", e.id === "view-" + v));
  $$(".nav-btn").forEach(b => b.classList.toggle("active", b.dataset.go === v));
  window.scrollTo({ top: 0, behavior: "instant" in window ? "instant" : "auto" });
  if (v === "home") renderHome();
  if (v === "stats") renderStats();
  if (v === "list") renderList();
  if (v === "casino") { renderCasino(); }
  if (v === "cards" && !deck) startDeck("seq");
  if (location.hash !== "#" + v) history.replaceState(null, "", "#" + v);
}
document.addEventListener("click", e => {
  const g = e.target.closest("[data-go]"); if (g) { e.preventDefault(); SFX.pop(); go(g.dataset.go); }
  const s = e.target.closest("[data-start]"); if (s) { SFX.pop(); startDeck(s.dataset.start, true); go("cards"); }
});

/* ================= главная ================= */
let noteI = Math.floor(Math.random() * LOVE.length);
function setNote() { const el = $(".ln-text"); el.style.opacity = 0; setTimeout(() => { el.textContent = LOVE[noteI++ % LOVE.length]; el.style.opacity = 1; }, 400); }
setNote(); setInterval(() => { if (view === "home") setNote(); }, 6000);
function counts() { const c = { know: 0, almost: 0, dont: 0, new: 0 }; for (let i = 0; i < N; i++) c[st(i) || "new"]++; return c; }
const hardIds = () => T.map((_, i) => i).filter(i => st(i) === "dont" || st(i) === "almost");
function renderHome() {
  const c = counts();
  $("#hpKnown").textContent = c.know + " из " + N;
  $("#hpBar").style.width = (c.know / N * 100) + "%";
  const h = hardIds().length;
  $("#hardCount").textContent = h ? h + " билетов ждут тебя" : "пока нет — сначала пройди карточки";
  $$("[data-resume]").forEach(e => { const d = S.decks[e.dataset.resume]; e.textContent = d && d.idx > 0 && d.idx < d.order.length ? `продолжить с ${d.idx + 1}-й карточки →` : ""; });
}

/* ================= карточки ================= */
let deck = null, deckMode = null, curCard = null, busy = false;
const DECK_NAMES = { seq: ["🃏", "По порядку"], shuf: ["🔀", "Вперемешку"], hard: ["🥺", "Только сложные"] };
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function newDeck(mode) {
  let order = T.map((_, i) => i);
  if (mode === "hard") { order = shuffle(hardIds()); }
  if (mode === "shuf") shuffle(order);
  return { order, idx: 0, res: { know: 0, almost: 0, dont: 0 }, hist: [] };
}
function startDeck(mode, fromUser) {
  deckMode = mode;
  let d = S.decks[mode];
  if (!d || d.idx >= d.order.length || (mode === "hard" && fromUser && d.idx === 0)) d = newDeck(mode);
  if (mode === "hard" && d.order.length === 0) { deck = d; S.decks[mode] = d; renderDeck(); return; }
  deck = d; S.decks[mode] = d; save(); renderDeck();
}
function renderDeck() {
  $("#deckEmoji").textContent = DECK_NAMES[deckMode][0]; $("#deckName").textContent = DECK_NAMES[deckMode][1];
  $$(".deck-switch button").forEach(b => b.classList.toggle("active", b.dataset.start === deckMode));
  const tot = deck.order.length, pos = Math.min(deck.idx + 1, tot);
  $("#deckPos").textContent = tot ? pos : 0; $("#deckTotal").textContent = tot;
  const pct = tot ? deck.idx / tot * 100 : 0;
  $("#deckBar").style.width = pct + "%"; $("#deckHeart").style.left = pct + "%";
  $("#pKnow").textContent = deck.res.know; $("#pAlmost").textContent = deck.res.almost; $("#pDont").textContent = deck.res.dont;
  const stage = $("#stage"); stage.innerHTML = "";
  if (!tot) {
    stage.innerHTML = `<div class="face front" style="position:absolute;inset:0"><div class="f-big">🌷</div><div class="f-q">Сложных билетов пока нет!</div><p style="margin-top:10px;color:var(--ink2)">Пройди карточки и отмечай «Не знаю» или «Почти» — они появятся здесь.</p></div>`;
    curCard = null; return;
  }
  curCard = cardEl(deck.order[deck.idx]); stage.appendChild(curCard); bindCard(curCard);
}
function bindCard(c) {
  let sx = 0, sy = 0, dx = 0, drag = false, moved = false;
  c.addEventListener("pointerdown", e => { if (e.target.closest(".b-body") && c.classList.contains("flipped")) { sx = e.clientX; sy = e.clientY; drag = "maybe"; } else { sx = e.clientX; sy = e.clientY; drag = true; } moved = false; dx = 0; });
  c.addEventListener("pointermove", e => {
    if (!drag) return;
    dx = e.clientX - sx; const dy = e.clientY - sy;
    if (drag === "maybe") { if (Math.abs(dx) > 14 && Math.abs(dx) > Math.abs(dy) * 1.4) drag = true; else return; }
    if (Math.abs(dx) > 8) moved = true;
    if (moved) { c.style.transition = "none"; c.style.transform = `translateX(${dx}px) rotate(${dx / 18}deg)`; }
  });
  const end = () => {
    if (!drag) return; drag = false; c.style.transition = ""; c.style.transform = "";
    if (moved && Math.abs(dx) > 110) rate(dx > 0 ? "know" : "dont");
  };
  c.addEventListener("pointerup", end); c.addEventListener("pointercancel", end); c.addEventListener("pointerleave", end);
  c.addEventListener("click", e => { if (moved) return; if (e.target.closest(".b-body")) return; flip(c); });
}
function flip(c) { if (!c) return; c.classList.toggle("flipped"); SFX.flip(); }
function rate(r) {
  if (busy || !curCard || !deck || deck.idx >= deck.order.length) return;
  busy = true;
  const id = deck.order[deck.idx];
  rateTicket(id, r); SFX[r]();
  deck.res[r]++; deck.hist.push(r); deck.idx++; save();
  curCard.classList.add(r === "know" ? "out-r" : r === "dont" ? "out-l" : "out-u");
  if (r === "know" && deck.res.know % 4 === 0) toast(rnd(PRAISE));
  else if (deck.idx % 9 === 0) toast(rnd(LOVE));
  setTimeout(() => {
    busy = false;
    if (deck.idx >= deck.order.length) { finishDeck(); return; }
    renderDeck();
  }, 380);
}
function back() {
  if (busy || !deck || deck.idx === 0) return;
  deck.idx--; const r = deck.hist.pop(); if (r) deck.res[r] = Math.max(0, deck.res[r] - 1); save(); SFX.pop(); renderDeck();
}
function finishDeck() {
  const full = deck.order.length === N, res = { ...deck.res };
  if (full) S.passes++;
  S.decks[deckMode] = newDeck(deckMode); deck = S.decks[deckMode]; save();
  celebrate(full ? "Ты прошла все 76 билетов!" : "Ты прошла все сложные билеты!", res, () => { renderDeck(); });
}
$$("[data-rate]").forEach(b => b.onclick = () => rate(b.dataset.rate));
$("#btnBack").onclick = back;
document.addEventListener("keydown", e => {
  if (e.target.matches("input")) return;
  if (!$("#modal").classList.contains("hidden")) {
    if (e.key === "Escape") closeModal();
    else if (e.key === " ") { e.preventDefault(); flip($("#modalStage .fcard")); }
    else if (["1", "2", "3"].includes(e.key)) mrate(["dont", "almost", "know"][+e.key - 1]);
    return;
  }
  if (view !== "cards") return;
  if (e.key === " " || e.key === "Enter") { e.preventDefault(); flip(curCard); }
  else if (e.key === "1") rate("dont"); else if (e.key === "2") rate("almost"); else if (e.key === "3" || e.key === "ArrowRight") rate("know");
  else if (e.key === "ArrowLeft") back();
});

/* ================= финал ================= */
const WORDS = ["Умничка 💖", "Молодчинка ✨", "Принцесса 👑", "Красотка 💅", "Милашка 🥰", "Котёнок 🐱", "Зайка 🐰", "Клубничка 🍓"];
let celAfter = null, confRAF = null;
function celebrate(title, res, after) {
  celAfter = after;
  const el = $("#celebrate"); el.classList.remove("hidden");
  $("#celFinal").classList.add("hidden"); $("#celWords").innerHTML = ""; $("#celWords").classList.remove("hidden");
  SFX.fanfare(); confetti();
  WORDS.forEach((w, i) => setTimeout(() => {
    const s = document.createElement("div"); s.className = "cw"; s.textContent = w; $("#celWords").appendChild(s); SFX.word(i);
    setTimeout(() => s.remove(), 1200);
  }, 600 + i * 950));
  setTimeout(() => {
    $("#celWords").classList.add("hidden");
    $("#celTitle").textContent = title;
    $("#celText").innerHTML = `<div class="cel-words-list">${WORDS.map((w, i) => `<span style="animation-delay:${i * .08}s">${w}</span>`).join("")}</div>Марсель тобой очень-очень гордится. Ты лучшая на свете!`;
    $("#celStats").innerHTML = res ? `<span>💖 знаю: ${res.know}</span><span>🤔 почти: ${res.almost}</span><span>😿 не знаю: ${res.dont}</span>` : "";
    $("#celFinal").classList.remove("hidden"); SFX.reveal(4);
  }, 600 + WORDS.length * 950 + 300);
}
function closeCel() { $("#celebrate").classList.add("hidden"); cancelAnimationFrame(confRAF); if (celAfter) celAfter(); celAfter = null; }
$("#celClose").onclick = closeCel;
$("#celAgain").onclick = () => { closeCel(); if (view === "cards") renderDeck(); };
function confetti() {
  const cv = $("#confetti"), cx = cv.getContext("2d"), dpr = Math.min(2, window.devicePixelRatio || 1);
  const W = cv.width = innerWidth * dpr, H = cv.height = innerHeight * dpr;
  const E = ["💗", "💖", "🍓", "🌸", "✨", "💕", "🎀", "👑"];
  const P = Array.from({ length: 140 }, () => ({ x: Math.random() * W, y: -Math.random() * H, vx: (Math.random() - .5) * 2 * dpr, vy: (1.5 + Math.random() * 3) * dpr, r: Math.random() * 6, vr: (Math.random() - .5) * .1, s: (14 + Math.random() * 20) * dpr, e: rnd(E), c: Math.random() < .5 }));
  cancelAnimationFrame(confRAF);
  const step = () => {
    cx.clearRect(0, 0, W, H);
    P.forEach(p => {
      p.x += p.vx + Math.sin(p.y / 60) * .6; p.y += p.vy; p.r += p.vr;
      if (p.y > H + 40) { p.y = -40; p.x = Math.random() * W; }
      cx.save(); cx.translate(p.x, p.y); cx.rotate(p.r);
      if (p.c) { cx.font = p.s + "px serif"; cx.fillText(p.e, 0, 0); }
      else { cx.fillStyle = rnd(["#fff", "#ffd1e3", "#ffcc33", "#ff7aac"]); cx.fillRect(-p.s / 6, -p.s / 3, p.s / 3, p.s / 1.6); }
      cx.restore();
    });
    if (!$("#celebrate").classList.contains("hidden")) confRAF = requestAnimationFrame(step);
  };
  step();
}

/* ================= казино: выбор билета ================= */
const RAR = [
  { n: "Обычный", c: "#4b69ff", w: 52 }, { n: "Редкий", c: "#8847ff", w: 26 }, { n: "Засекреченный", c: "#d32ce6", w: 13 },
  { n: "Тайный", c: "#eb4b4b", w: 7 }, { n: "★ Любовный", c: "#ffcc33", w: 2 }
];
function pickRar() { let r = Math.random() * 100; for (let i = 0; i < RAR.length; i++) { if ((r -= RAR[i].w) < 0) return i; } return 0; }
function fillBag() { S.bag = shuffle(T.map((_, i) => i)); save(); }
if (!S.bag.length) fillBag();
let bagJustEmptied = false;
function pickTicket() {
  if (!S.bag.length) fillBag();
  const last = S.lastPick, lastTopic = last != null ? T[last][0] : null;
  let cand = S.bag.filter(i => last == null || (Math.abs(i - last) > 3 && T[i][0] !== lastTopic));
  if (!cand.length) cand = S.bag.filter(i => last == null || Math.abs(i - last) > 1);
  if (!cand.length) cand = S.bag.slice();
  const w = i => ({ dont: 3, almost: 2, know: 1 }[st(i)] || 2);
  let sum = cand.reduce((a, i) => a + w(i), 0), r = Math.random() * sum, pick = cand[0];
  for (const i of cand) { if ((r -= w(i)) < 0) { pick = i; break; } }
  S.bag.splice(S.bag.indexOf(pick), 1); S.lastPick = pick;
  bagJustEmptied = S.bag.length === 0;
  save();
  return pick;
}
function renderBag() { const left = S.bag.length || N; $("#bagLeft").textContent = left; $("#bagBar").style.width = ((N - left) / N * 100) + "%"; }

/* ---- стол с билетиками ---- */
(function pile() {
  const p = $("#paperPile"); let h = "";
  for (let i = 0; i < 26; i++) {
    const n = 1 + Math.floor(Math.random() * N), side = i % 2 ? 1 : -1;
    const x = side < 0 ? Math.random() * 22 - 4 : 78 + Math.random() * 22, y = Math.random() * 92;
    h += `<div class="paper ${Math.random() < .4 ? "pink" : ""}" style="left:${x}%;top:${y}%;--r:${(Math.random() * 70 - 35).toFixed(0)}deg">Билет <b>№${n}</b></div>`;
  }
  p.innerHTML = h;
})();

let ctab = "case";
$$(".ct").forEach(b => b.onclick = () => { if (spinning) return; ctab = b.dataset.ctab; SFX.pop(); $$(".ct").forEach(x => x.classList.toggle("active", x === b)); $("#cp-case").classList.toggle("hidden", ctab !== "case"); $("#cp-wheel").classList.toggle("hidden", ctab !== "wheel"); if (ctab === "wheel") drawWheel(); });
function renderCasino() { renderBag(); if (!$("#strip").children.length) buildStrip(null); if (ctab === "wheel") drawWheel(); }

/* ---- кейс ---- */
const ITEMS = 64, WIN_AT = 54;
function itemHTML(i, rar) { const [tp, q] = T[i]; return `<div class="item" style="--rc:${RAR[rar].c}"><span class="ie">${TOP[tp].emoji}</span><span class="in">№${i + 1}</span><span class="iq">${esc(q.split(" ").slice(0, 5).join(" "))}…</span></div>`; }
function buildStrip(win, winRar) {
  let h = "";
  for (let k = 0; k < ITEMS; k++) {
    if (win != null && k === WIN_AT) { h += itemHTML(win, winRar); continue; }
    let i; do { i = Math.floor(Math.random() * N); } while (win != null && i === win);
    let r = pickRar(); if (k > WIN_AT - 3 && k < WIN_AT + 3 && Math.random() < .5) r = Math.min(4, r + 1); // «чуть-чуть не хватило»
    h += itemHTML(i, r);
  }
  const s = $("#strip"); s.innerHTML = h; s.style.transform = "translate3d(0,0,0)";
}
let spinning = false;
const easeCase = t => 1 - Math.pow(1 - t, 4.2);
$("#openCase").onclick = () => {
  if (spinning) return; spinning = true; ac();
  const btn = $("#openCase"); btn.disabled = true;
  const box = $("#caseBox"); box.classList.add("shake"); SFX.whoosh();
  setTimeout(() => box.classList.add("open"), 350);
  const win = pickTicket(), rar = pickRar();
  buildStrip(win, rar);
  $("#rollerWrap").classList.add("on");
  const strip = $("#strip"), items = strip.children, step = items[1].offsetLeft - items[0].offsetLeft, iw = items[0].offsetWidth;
  const W = $("#roller").offsetWidth;
  const jitter = (Math.random() - .5) * (iw * .8);
  const target = items[WIN_AT].offsetLeft + iw / 2 - W / 2 + jitter;
  const dur = 6800, t0 = performance.now() + 450;
  let lastIdx = -1;
  const frame = now => {
    const t = Math.min(1, Math.max(0, (now - t0) / dur)), x = target * easeCase(t);
    strip.style.transform = `translate3d(${-x}px,0,0)`;
    const idx = Math.floor((x + W / 2 - items[0].offsetLeft + (step - iw) / 2) / step);
    if (idx !== lastIdx) { if (lastIdx !== -1) SFX.tick(); lastIdx = idx; }
    if (t < 1) requestAnimationFrame(frame);
    else {
      items[WIN_AT].classList.add("win"); SFX.reveal(rar); S.cases++; save();
      setTimeout(() => { box.classList.remove("shake", "open"); btn.disabled = false; spinning = false; showDrop(win, rar); renderBag(); }, 900);
    }
  };
  requestAnimationFrame(frame);
};

/* ---- рулетка ---- */
const wheel = $("#wheel"), wctx = wheel.getContext("2d");
let wRot = 0;
const SEG = Math.PI * 2 / N;
function drawWheel() {
  const dpr = Math.min(2, window.devicePixelRatio || 1), size = 560 * dpr;
  if (wheel.width !== size) { wheel.width = wheel.height = size; }
  const c = wctx, R = size / 2;
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, size, size); c.translate(R, R);
  const pal = ["#ff7aac", "#fff5f9", "#ffb3cf", "#fff5f9"];
  for (let i = 0; i < N; i++) {
    const a0 = -Math.PI / 2 + i * SEG, a1 = a0 + SEG;
    c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, R - 2, a0, a1); c.closePath();
    c.fillStyle = i === N - 1 ? "#ffcc33" : pal[i % 4]; c.fill();
    c.strokeStyle = "rgba(224,48,122,.25)"; c.lineWidth = 1 * dpr; c.stroke();
    const s = st(i); c.beginPath(); c.arc(0, 0, R - 8 * dpr, a0 + .01, a1 - .01);
    c.strokeStyle = s === "know" ? "#2fc28b" : s === "almost" ? "#ffb13b" : s === "dont" ? "#ff5a6e" : "rgba(255,255,255,.9)"; c.lineWidth = 9 * dpr; c.stroke();
    c.save(); c.rotate(a0 + SEG / 2); c.translate(R - 22 * dpr, 0); c.rotate(Math.PI / 2);
    c.fillStyle = i % 4 === 0 ? "#fff" : "#b81d5f"; c.font = `800 ${11 * dpr}px Nunito, sans-serif`; c.textAlign = "center"; c.textBaseline = "middle";
    c.fillText(String(i + 1), 0, 0); c.restore();
  }
  const g = c.createRadialGradient(0, 0, R * .1, 0, 0, R);
  g.addColorStop(0, "rgba(255,255,255,.0)"); g.addColorStop(.85, "rgba(255,255,255,0)"); g.addColorStop(1, "rgba(120,0,50,.25)");
  c.beginPath(); c.arc(0, 0, R, 0, Math.PI * 2); c.fillStyle = g; c.fill();
  wheel.style.transform = `rotate(${wRot}rad)`;
}
const easeWheel = t => 1 - Math.pow(1 - t, 3.6);
$("#spinWheel").onclick = () => {
  if (spinning) return; spinning = true; ac();
  const hub = $("#spinWheel"); hub.disabled = true; SFX.whoosh();
  const win = pickTicket();
  const TAU = Math.PI * 2, jitter = (Math.random() - .5) * SEG * .7;
  const desired = ((TAU - (win + .5) * SEG + jitter) % TAU + TAU) % TAU;
  const base = wRot - (((wRot % TAU) + TAU) % TAU);
  let target = base + 7 * TAU + desired; if (target - wRot < 6 * TAU) target += TAU;
  const from = wRot, dur = 6200, t0 = performance.now();
  let lastSeg = -1; const ptr = $("#wheelPointer");
  const frame = now => {
    const t = Math.min(1, (now - t0) / dur); wRot = from + (target - from) * easeWheel(t);
    wheel.style.transform = `rotate(${wRot}rad)`;
    const seg = Math.floor((((TAU - (wRot % TAU)) % TAU) + TAU) % TAU / SEG);
    if (seg !== lastSeg) { if (lastSeg !== -1) { SFX.tick(); ptr.classList.remove("tick"); void ptr.offsetWidth; ptr.classList.add("tick"); } lastSeg = seg; }
    if (t < 1) requestAnimationFrame(frame);
    else { const rar = pickRar(); SFX.reveal(rar); S.spins++; save(); setTimeout(() => { hub.disabled = false; spinning = false; showDrop(win, rar); renderBag(); }, 600); }
  };
  requestAnimationFrame(frame);
};

/* ================= модалка ================= */
let modalId = null, modalFromCasino = false;
function openModal(i, bannerHTML, fromCasino) {
  modalId = i; modalFromCasino = !!fromCasino;
  $("#dropBanner").innerHTML = bannerHTML || "";
  const stg = $("#modalStage"); stg.innerHTML = ""; const c = cardEl(i); stg.appendChild(c);
  c.addEventListener("click", e => { if (e.target.closest(".b-body")) return; flip(c); });
  $("#modal").classList.remove("hidden");
}
const GOLD = ["Это любовный билет! Марсель целует тебя в щёчку 😘", "★ Редчайший дроп: бесконечная любовь Марселя", "Золотой билет! Тебе положены обнимашки вне очереди 🤗"];
function showDrop(i, rar) {
  const r = RAR[rar];
  openModal(i, `Тебе выпал билет №${i + 1}<br><span class="rar" style="--rc:${r.c}">${r.n}</span>${rar === 4 ? `<span class="gold-msg">${rnd(GOLD)}</span>` : ""}`, true);
}
function closeModal() {
  $("#modal").classList.add("hidden"); $("#modalStage").innerHTML = "";
  if (modalFromCasino) { $("#rollerWrap").classList.remove("on"); if (ctab === "wheel") drawWheel(); }
  if (view === "stats") renderStats();
  if (modalFromCasino && bagJustEmptied) { bagJustEmptied = false; S.passes++; save(); celebrate("Казино выдало тебе все 76 билетов!", null, () => renderBag()); }
}
function mrate(r) { if (modalId == null) return; rateTicket(modalId, r); SFX[r](); if (r === "know") toast(rnd(PRAISE)); closeModal(); }
$$("[data-mrate]").forEach(b => b.onclick = () => mrate(b.dataset.mrate));
$$("#modal [data-close]").forEach(b => b.onclick = closeModal);

/* ================= список ================= */
let topicF = "all", listBuilt = false;
function renderList() {
  if (!listBuilt) {
    listBuilt = true;
    $("#topicChips").innerHTML = `<button class="tchip active" data-t="all">Все</button>` + Object.entries(TOP).map(([k, v]) => `<button class="tchip" data-t="${k}">${v.emoji} ${v.name}</button>`).join("");
    $$(".tchip").forEach(b => b.onclick = () => { topicF = b.dataset.t; $$(".tchip").forEach(x => x.classList.toggle("active", x === b)); filterList(); });
    $("#tlist").innerHTML = T.map(([tp, q], i) => `<div class="titem" data-i="${i}" data-t="${tp}"><button class="thead"><span class="tnum">${i + 1}</span><span class="tq">${esc(q)}</span><span class="tdot"></span><span class="tarrow">▾</span></button><div class="tbody ans"></div></div>`).join("") + `<div class="empty hidden" id="listEmpty">Ничего не нашлось 🥺</div>`;
    $$(".titem").forEach(it => {
      it.querySelector(".thead").onclick = () => {
        const i = +it.dataset.i, b = it.querySelector(".tbody");
        if (!b.innerHTML) b.innerHTML = ans(i) + `<div class="t-actions"><button style="background:var(--dont)" data-lr="dont">😿 не знаю</button><button style="background:var(--almost)" data-lr="almost">🤔 почти</button><button style="background:var(--know)" data-lr="know">💖 знаю</button></div>`;
        b.querySelectorAll("[data-lr]").forEach(x => x.onclick = () => { rateTicket(i, x.dataset.lr); SFX[x.dataset.lr](); paintDots(); toast(x.dataset.lr === "know" ? rnd(PRAISE) : "Записала 💗"); });
        it.classList.toggle("open"); SFX.pop();
      };
    });
    $("#search").addEventListener("input", filterList);
  }
  paintDots(); filterList();
}
function paintDots() { $$(".titem").forEach(it => { const s = st(+it.dataset.i); it.querySelector(".tdot").style.background = s ? `var(--${s})` : ""; }); }
function filterList() {
  const q = $("#search").value.trim().toLowerCase(); let shown = 0;
  $$(".titem").forEach(it => {
    const i = +it.dataset.i, ok = (topicF === "all" || it.dataset.t === topicF) && (!q || (T[i][1] + " " + T[i][2]).toLowerCase().includes(q) || String(i + 1) === q);
    it.classList.toggle("hidden", !ok); if (ok) shown++;
  });
  $("#listEmpty").classList.toggle("hidden", shown > 0);
}

/* ================= статистика ================= */
function streak() { let n = 0; const d = new Date(); if (!S.days[today()]) d.setDate(d.getDate() - 1); for (;;) { const k = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); if (S.days[k]) { n++; d.setDate(d.getDate() - 1); } else break; } return n; }
function renderStats() {
  const c = counts();
  $("#sKnow").textContent = c.know; $("#sAlmost").textContent = c.almost; $("#sDont").textContent = c.dont; $("#sNew").textContent = c.new;
  $("#ringPct").textContent = Math.round(c.know / N * 100) + "%";
  const R = 50, L = 2 * Math.PI * R; let off = 0, svg = `<circle cx="60" cy="60" r="${R}" stroke="#f6e3ec"/>`;
  [["know", "#2fc28b"], ["almost", "#ffb13b"], ["dont", "#ff5a6e"]].forEach(([k, col]) => {
    const len = c[k] / N * L; if (len > 0) svg += `<circle cx="60" cy="60" r="${R}" stroke="${col}" stroke-dasharray="0 ${L}" data-d="${Math.max(0, len - 2)} ${L}" stroke-dashoffset="${-off}" style="stroke-linecap:butt"/>`; off += len;
  });
  const ring = $("#ring"); ring.innerHTML = svg; requestAnimationFrame(() => requestAnimationFrame(() => $$("circle[data-d]", ring).forEach(e => e.setAttribute("stroke-dasharray", e.dataset.d))));
  $("#sStreak").textContent = streak(); $("#sAnswers").textContent = S.answers; $("#sPasses").textContent = S.passes; $("#sCases").textContent = S.cases; $("#sSpins").textContent = S.spins; $("#sToday").textContent = S.days[today()] || 0;
  const days = [], names = ["вс", "пн", "вт", "ср", "чт", "пт", "сб"];
  for (let k = 6; k >= 0; k--) { const d = new Date(); d.setDate(d.getDate() - k); const key = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); days.push({ n: S.days[key] || 0, l: k === 0 ? "сегодня" : names[d.getDay()], t: k === 0 }); }
  const mx = Math.max(5, ...days.map(d => d.n));
  $("#week").innerHTML = days.map(d => `<div class="wd ${d.t ? "today" : ""}"><b>${d.n || ""}</b><i style="height:0"></i><small>${d.l}</small></div>`).join("");
  requestAnimationFrame(() => $$(".wd i").forEach((e, k) => e.style.height = (days[k].n / mx * 100) + "px"));
  $("#topicsProg").innerHTML = Object.entries(TOP).map(([k, v]) => {
    const ids = T.map((t, i) => t[0] === k ? i : -1).filter(i => i >= 0), n = ids.length, cc = { know: 0, almost: 0, dont: 0 };
    ids.forEach(i => { const s = st(i); if (s) cc[s]++; });
    return `<div><div class="tp-row"><span>${v.emoji} ${v.name}</span><span>${cc.know}/${n}</span></div><div class="tp-bar"><i style="width:${cc.know / n * 100}%;background:var(--know)"></i><i style="width:${cc.almost / n * 100}%;background:var(--almost)"></i><i style="width:${cc.dont / n * 100}%;background:var(--dont)"></i></div></div>`;
  }).join("");
  $("#grid76").innerHTML = T.map((_, i) => `<button class="g ${st(i) || ""}" data-g="${i}" title="${esc(T[i][1])}">${i + 1}</button>`).join("");
  $$("[data-g]").forEach(b => b.onclick = () => { SFX.pop(); openModal(+b.dataset.g, "", false); });
}
$("#resetBtn").onclick = () => {
  if (!confirm("Точно сбросить всю статистику и прогресс? Это нельзя отменить.")) return;
  const snd = S.sound; localStorage.removeItem(KEY); load(); S.sound = snd; fillBag(); deck = null; save(); renderStats(); toast("Статистика сброшена. Начнём заново, зайка 💗");
};

/* ================= старт ================= */
const start = (location.hash || "#home").slice(1);
go(["home", "cards", "casino", "list", "stats"].includes(start) ? start : "home");
window.addEventListener("hashchange", () => { const h = location.hash.slice(1); if (h !== view && ["home", "cards", "casino", "list", "stats"].includes(h)) go(h); });
window.addEventListener("resize", () => { if (view === "casino" && ctab === "wheel") drawWheel(); });
})();
