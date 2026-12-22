{
const C = window.CONFIG, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const SVG = "http://www.w3.org/2000/svg";

/* ---------- Remember what she has done ---------- */
const KEY = "pink-christmas";
let S = { orn: [], lit: false, gifts: [], best: 0, tree: false, game: false, presents: false };
try { S = { ...S, ...JSON.parse(localStorage.getItem(KEY) || "{}") }; } catch {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };

$$(".her").forEach(e => e.textContent = C.herName);
$$(".from").forEach(e => e.textContent = C.fromName);
C.letter.forEach(t => { const p = document.createElement("p"); p.textContent = t; $("#words").append(p); });

/* ---------- Music box and chimes (made in the browser, no audio files) ---------- */
let ac, out, musicOn = false, timer, bar = 0, nextT = 0;
const N = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const hz = n => 523.25 * 2 ** ((N[n[0]] + 12 * (n.length - 1)) / 12); // "C'" is one octave up
const CH = { C: ["C", "E", "G"], F: ["F", "A", "C"], G: ["G", "B", "D"] };
// One string per bar: note:beats. Both tunes are in the public domain.
const parse = (s, chords, beats, tempo) => s.split("|").map((b, i) => ({ beats, tempo, ch: chords[i], notes: b.trim().split(/\s+/).map(x => { const [n, d] = x.split(":"); return [n, +(d || 1)]; }) }));
const jingle = parse("E E E:2|E E E:2|E G C:1.5 D:.5|E:4|F F F:1.5 F:.5|F E E E:.5 E:.5|E D D E|D:2 G:2|E E E:2|E E E:2|E G C:1.5 D:.5|E:4|F F F:1.5 F:.5|F E E E:.5 E:.5|G G F D|C:4", "CCCCFCGGCCCCFCGC", 4, .36);
const silent = parse("G:1.5 A:.5 G|E:3|G:1.5 A:.5 G|E:3|D':2 D'|B:3|C':2 C'|G:3|A:2 A|C':1.5 B:.5 A|G:1.5 A:.5 G|E:3|A:2 A|C':1.5 B:.5 A|G:1.5 A:.5 G|E:3|D':2 D'|F':1.5 D':.5 B|C':3|E':3|C' G E|G:1.5 F:.5 D|C:3|-:3", "CCCCGGCCFFCCFFCCGGCCCGCC", 3, .56);
const song = [...jingle, ...silent];

const audio = () => {
  if (!ac) {
    const A = window.AudioContext || window.webkitAudioContext;
    if (!A) return false;
    ac = new A(); out = ac.createGain(); out.gain.value = .5; out.connect(ac.destination);
  }
  if (ac.state === "suspended") ac.resume();
  return true;
};
const tine = (f, t, vol, len = 1.6) => {
  for (const [m, v] of [[1, 1], [3.01, .18]]) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.frequency.value = f * m;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * v, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + len / m ** .5);
    o.connect(g).connect(out); o.start(t); o.stop(t + len);
  }
};
const tick = () => {
  while (nextT < ac.currentTime + .5) {
    const b = song[bar];
    let t = nextT;
    for (const [n, d] of b.notes) { if (n !== "-") tine(hz(n), t, .2); t += d * b.tempo; }
    for (let i = 0; i < b.beats; i++) tine(hz(CH[b.ch][i % 3]) / 2, nextT + i * b.tempo, .06, 1);
    nextT += b.beats * b.tempo; bar = (bar + 1) % song.length;
  }
};
const music = on => {
  if (on && !audio()) return;
  musicOn = on; clearInterval(timer);
  $("#sound").setAttribute("aria-pressed", on);
  if (on) { out.gain.value = .5; nextT = Math.max(nextT, ac.currentTime + .1); timer = setInterval(tick, 150); tick(); }
  else if (ac) { out.gain.value = 0; nextT = 0; }
};
$("#sound").onclick = () => music(!musicOn);
document.addEventListener("visibilitychange", () => { if (ac && musicOn) document.hidden ? ac.suspend() : ac.resume(); });
const chime = (...ns) => { if (musicOn) ns.forEach((n, i) => tine(hz(n) * 2, ac.currentTime + i * .08, .12, .8)); };
const thud = () => { if (musicOn) tine(130, ac.currentTime, .3, .3); };

/* ---------- Sparkles over the page ---------- */
const sized = c => {
  const d = Math.min(devicePixelRatio || 1, 2), w = c.clientWidth, h = c.clientHeight, g = c.getContext("2d");
  if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); }
  g.setTransform(d, 0, 0, d, 0, 0);
  return [g, w, h];
};
const heartPath = (g, x, y, s) => {
  g.beginPath(); g.moveTo(x, y + s * .9);
  g.bezierCurveTo(x - s * 1.5, y - s * .1, x - s * .8, y - s * 1.1, x, y - s * .35);
  g.bezierCurveTo(x + s * .8, y - s * 1.1, x + s * 1.5, y - s * .1, x, y + s * .9);
};
const PINKS = ["#ff5f8d", "#ffc4d6", "#fff", "#e0245e", "#ffd77a"];
let bits = [], fxOn = false, fxT = 0;
const fxLoop = now => {
  const k = clamp((now - fxT) / 16.7, .2, 4); fxT = now; // same speed on 60 and 120 Hz screens
  const [g, w, h] = sized($("#fx"));
  g.clearRect(0, 0, w, h);
  bits = bits.filter(p => (p.life -= .016 * k) > 0 && p.y < h + 30);
  for (const p of bits) {
    const d = p.drag ** k; p.vx *= d; p.vy = p.vy * d + p.g * k; p.x += p.vx * k; p.y += p.vy * k;
    g.globalAlpha = Math.min(1, p.life * 1.6); g.fillStyle = p.c;
    if (p.heart) { heartPath(g, p.x, p.y, p.s); g.fill(); } else { g.beginPath(); g.arc(p.x, p.y, p.s * .5, 0, 7); g.fill(); }
  }
  g.globalAlpha = 1;
  if (bits.length) requestAnimationFrame(fxLoop); else { fxOn = false; g.clearRect(0, 0, w, h); }
};
const wake = () => { if (!fxOn) { fxOn = true; fxT = performance.now(); requestAnimationFrame(fxLoop); } };
const burst = (x, y, n = 18, pow = 6) => {
  if (calm) return;
  for (let i = 0; i < n; i++) { const a = rnd(0, 6.28), v = rnd(.3, 1) * pow; bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - pow * .5, g: .16, drag: .98, s: rnd(5, 11), life: rnd(.8, 1.4), heart: i % 3 > 0, c: PINKS[i % 5] }); }
  wake();
};
const burstAt = (el, n, p) => { const r = el.getBoundingClientRect(); burst(r.left + r.width / 2, r.top + r.height / 2, n, p); };
const heartwork = (x, y) => { // a firework in the shape of a heart
  const c = PINKS[Math.floor(rnd(0, 5))], k = rnd(.2, .34);
  for (let i = 0; i < 64; i++) { const t = i / 64 * 6.283, j = i % 2 ? 1 : .62; bits.push({ x, y, vx: 16 * Math.sin(t) ** 3 * k * j, vy: -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * k * j, g: .02, drag: .968, s: 6, life: rnd(1.3, 1.9), heart: false, c: i % 2 ? c : "#fff" }); }
  wake(); chime("C", "G", "E'");
};
const wish = () => { if (calm) return; for (let i = 0; i < 6; i++) setTimeout(() => heartwork(rnd(.14, .86) * innerWidth, rnd(.14, .5) * innerHeight), i * 330); };

/* ---------- Falling snow ---------- */
let wind = 0;
addEventListener("pointermove", e => { wind = (e.clientX / innerWidth - .5) * 1.4; }, { passive: true });
$$("canvas.snow").forEach(c => {
  let on = false, flakes = [], was = 0;
  const draw = (now = performance.now()) => {
    const k = clamp((now - was) / 16.7, .2, 4); was = now;
    const [g, w, h] = sized(c);
    const want = Math.round(clamp(w * h / 9000, 40, 130));
    while (flakes.length < want) flakes.push({ x: rnd(0, 1), y: rnd(0, 1), r: rnd(1.2, 4.2), p: rnd(0, 6) });
    g.clearRect(0, 0, w, h); g.fillStyle = "#fff";
    for (const f of flakes) {
      if (!calm) { f.p += .012 * k; f.y += f.r * .3 * k / h; f.x += (Math.sin(f.p) * .35 + wind * f.r * .22) * k / w; if (f.y > 1.02) { f.y = -.02; f.x = rnd(0, 1); } f.x = (f.x + 1) % 1; }
      g.globalAlpha = .35 + f.r * .14; g.beginPath(); g.arc(f.x * w, f.y * h, f.r, 0, 7); g.fill();
    }
    if (on && !calm) requestAnimationFrame(draw);
  };
  const io = new IntersectionObserver(([e]) => { const before = on; on = e.isIntersecting; if (on && !before) draw(); });
  io.observe(c);
});
$("#stars").innerHTML = Array.from({ length: 70 }, (_, i) => `<circle cx="${(i * 197) % 1440}" cy="${(i * 83) % 470}" r="${1.2 + (i * 7 % 5) * .45}" opacity="${.4 + (i % 5) * .12}"/>`).join("");

/* ---------- Unwrapping ---------- */
const page = $("#page"), wrap = $("#wrap");
history.scrollRestoration = "manual"; // always start at the top, under the wrapping
page.inert = true; scrollTo(0, 0);
wrap.onclick = () => {
  if (wrap.classList.contains("open")) return;
  music(true); chime("C", "E", "G", "C'");
  scrollTo({ top: 0, behavior: "instant" }); wrap.classList.add("open"); page.inert = false; document.body.classList.remove("wrapped");
  burst(innerWidth / 2, innerHeight * .42, 60, 11);
  setTimeout(() => wrap.remove(), 1500);
};

/* ---------- Countdown ---------- */
const count = () => {
  const now = new Date(), y = now.getFullYear(), m = now.getMonth(), d = now.getDate(), el = $("#count");
  if (m === 11 && d === 25) return el.textContent = "It's Christmas Day. Finally!";
  if ((m === 11 && d > 25) || (m === 0 && d < 7)) return el.textContent = "It's still Christmas in here";
  const s = Math.floor((new Date(y, 11, 25) - now) / 1000);
  const parts = [[Math.floor(s / 86400), "day"], [Math.floor(s / 3600) % 24, "hour"], [Math.floor(s / 60) % 60, "minute"], [s % 60, "second"]];
  while (parts.length > 1 && !parts[0][0]) parts.shift();
  el.innerHTML = parts.slice(0, 3).map(([n, u]) => `<b>${n}</b> ${u}${n === 1 ? "" : "s"}`).join(" ") + " to go";
};
count(); setInterval(count, 1000);

$("#kiss").onclick = e => {
  const c = $("#couple"); c.classList.remove("hop"); c.getBoundingClientRect(); c.classList.add("hop");
  setTimeout(() => c.classList.remove("hop"), 1300);
  const r = e.currentTarget.getBoundingClientRect(); burst(r.left + r.width / 2, r.top + r.height * .3, 22, 6); chime("G", "C'");
};
$("#top").addEventListener("click", e => { if (!e.target.closest("button,a")) { burst(e.clientX, e.clientY, 10, 4); chime(["C", "D", "E", "G", "A"][Math.floor(rnd(0, 5))]); } });

/* ---------- Three hearts that unseal the letter ---------- */
const JOBS = [["tree", "dress the tree"], ["game", "catch 20 hearts"], ["presents", "open all six presents"]];
let opened = false;
const hearts = () => {
  const n = JOBS.filter(([k]) => S[k]).length, left = JOBS.filter(([k]) => !S[k]).map(j => j[1]);
  $$("#hearts svg").forEach((h, i) => h.classList.toggle("on", i < n));
  $$("#sealHearts use").forEach((h, i) => h.classList.toggle("on", i < n));
  $("#hearts").setAttribute("aria-label", `Hearts found: ${n} of 3. Go to the letter`);
  $("#env").classList.toggle("ready", n === 3);
  $("#peek").hidden = n === 3;
  if (!opened) $("#need").textContent = n === 3 ? "All three hearts found. It's yours, tap to open." : `Sealed with three hearts. Still to do: ${left.length > 1 ? left.slice(0, -1).join(", ") + " and " + left.at(-1) : left[0]}.`;
};
const earn = k => { if (S[k]) return; S[k] = true; save(); hearts(); burstAt($("#hearts"), 26, 6); chime("C", "E", "G", "C'", "E'"); };

/* ---------- Tree ---------- */
const TYPES = [["heart", "Heart"], ["bauble", "Bauble"], ["cane", "Candy cane"], ["bow", "Bow"], ["star", "Star"], ["ginger", "Gingerbread"], ["bell", "Bell"], ["mitten", "Mitten"]];
const stage = $("#stage"), hung = $("#hung"), art = t => `<svg viewBox="0 0 64 64" aria-hidden="true"><use href="#o-${t}"/></svg>`;
const TW = 600, TH = 740, half = y => { // how wide the tree is at height y
  const [top, h, w] = y <= 322 ? [92, 224, 132] : y <= 470 ? [250, 214, 172] : [370, 240, 210];
  return w * Math.min(1, (y - top) / h) ** 1.15;
};
$("#bulbs").innerHTML = [[196, 34, 3], [264, 78, 5], [364, 54, 4], [424, 102, 6], [510, 76, 5], [576, 146, 8]].map(([y, w, n], r) =>
  `<path d="M${300 - w} ${y}q${w} 32 ${2 * w} 0"/>` + Array.from({ length: n }, (_, i) => { const u = i / (n - 1) * 2 - 1; return `<circle cx="${300 + u * w}" cy="${y + (1 - u * u) * 16}" r="6.500" fill="${["#fff3c4", "#ffd77a", "#fff", "#ff5f8d"][(i + r) % 4]}"/>`; }).join("")).join("");

const treeState = () => {
  const n = S.orn.length;
  stage.classList.toggle("lit", S.lit); stage.classList.toggle("starry", n >= 6);
  $("#lights").textContent = S.lit ? "Turn the lights off" : "Turn the lights on"; $("#lights").setAttribute("aria-pressed", S.lit);
  $("#treeSay").textContent = !n ? "" : n < 6 ? `${6 - n} more to light the star` : "Look at that. It's perfect.";
  if (n >= 6) earn("tree");
};
const nice = () => { // the emptiest of a handful of random spots
  let best, far = -1;
  for (let i = 0; i < 30; i++) {
    const y = rnd(170, 585), x = 300 + rnd(-1, 1) * half(y) * .92;
    const d = Math.min(999, ...S.orn.map(o => Math.hypot(o.x - x, o.y - y)));
    if (d > far) { far = d; best = { x, y }; }
  }
  return best;
};
const hang = (t, x, y) => {
  if (S.orn.length >= 40) { $("#treeSay").textContent = "Any more and it will fall over!"; return; }
  const o = { t, x, y }; S.orn.push(o); save(); show(o); treeState(); chime(["C", "D", "E", "G", "A"][S.orn.length % 5]);
};
const drop = (o, el) => { S.orn.splice(S.orn.indexOf(o), 1); el.remove(); save(); treeState(); };
const place = (el, o) => { el.style.left = o.x / TW * 100 + "%"; el.style.top = o.y / TH * 100 + "%"; };
const spot = e => { // screen position to tree position, or null when off the picture
  const r = stage.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * TW, y = (e.clientY - r.top) / r.height * TH;
  if (x < 0 || x > TW || y < 0 || y > TH) return null;
  const yy = clamp(y, 150, 600); return { x: clamp(x, 300 - half(yy), 300 + half(yy)), y: yy };
};
const drag = (e, t, src, done) => {
  if (e.button) return;
  const x0 = e.clientX, y0 = e.clientY; let ghost;
  src.setPointerCapture(e.pointerId);
  const move = ev => {
    if (!ghost && Math.hypot(ev.clientX - x0, ev.clientY - y0) > 7) { ghost = document.createElement("div"); ghost.className = "ghost"; ghost.innerHTML = art(t); document.body.append(ghost); }
    if (ghost) { ghost.style.left = ev.clientX + "px"; ghost.style.top = ev.clientY + "px"; }
  };
  const stop = ev => {
    src.removeEventListener("pointermove", move); src.removeEventListener("pointerup", stop); src.removeEventListener("pointercancel", stop);
    const moved = !!ghost; ghost?.remove();
    if (ev.type === "pointerup") done(moved, ev); else done(null, ev);
  };
  src.addEventListener("pointermove", move); src.addEventListener("pointerup", stop); src.addEventListener("pointercancel", stop);
};
const show = o => {
  const el = document.createElement("button"), name = TYPES.find(t => t[0] === o.t)?.[1];
  if (!name) return;
  el.type = "button"; el.className = "orn"; el.innerHTML = art(o.t); el.setAttribute("aria-label", `${name}. Press Delete to take it off`); place(el, o);
  const ring = () => { el.classList.remove("ring"); el.getBoundingClientRect(); el.classList.add("ring"); chime(["C", "E", "G"][Math.floor(rnd(0, 3))]); };
  el.onpointerdown = e => { drag(e, o.t, el, (moved, ev) => {
    el.style.opacity = "";
    if (moved === false) return ring();
    if (!moved) return;
    const p = spot(ev); if (!p) return drop(o, el);
    Object.assign(o, p); place(el, o); save(); ring();
  }); };
  el.onclick = e => { if (!e.detail) ring(); };
  el.onkeydown = e => { if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); drop(o, el); } };
  hung.append(el);
};
TYPES.forEach(([t, name]) => {
  const b = document.createElement("button"); b.type = "button"; b.innerHTML = art(t); b.setAttribute("aria-label", `Hang a ${name.toLowerCase()}`);
  const auto = () => { const p = nice(); hang(t, p.x, p.y); };
  b.onpointerdown = e => drag(e, t, b, (moved, ev) => { if (moved === false) auto(); else if (moved) { const p = spot(ev); if (p) hang(t, p.x, p.y); } });
  b.onclick = e => { if (!e.detail) auto(); };
  $("#tray").append(b);
});
S.orn.forEach(show);
$("#lights").onclick = () => { S.lit = !S.lit; save(); treeState(); if (S.lit) chime("C", "E", "G", "C'"); };
$("#clear").onclick = () => { S.orn = []; hung.innerHTML = ""; save(); treeState(); };

/* ---------- Game ---------- */
const cv = $("#play"), cab = $(".cab"), GOAL = 20;
let G = { on: false, x: .5, to: .5, items: [], pops: [], pts: 0, left: 30, t: 0, next: 0, sad: 0 }, keys = {}, last = 0;
const cat = (g, x, y, t, sad) => {
  g.save(); g.translate(x, y + Math.sin(t * 7) * 1.5);
  const dot = (cx, cy, rx, ry, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, 7); g.fill(); };
  g.strokeStyle = "#ffd9e3"; g.lineWidth = 11; g.lineCap = "round"; g.beginPath(); g.moveTo(26, 26); g.quadraticCurveTo(62, 26, 56 + Math.sin(t * 4) * 5, -6); g.stroke();
  dot(0, 14, 33, 28, "#fff3f5"); dot(-12, 40, 12, 7, "#ffd9e3"); dot(12, 40, 12, 7, "#ffd9e3");
  g.fillStyle = "#fff3f5"; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 34, -30); g.lineTo(s * 31, -66); g.lineTo(s * 6, -50); g.fill(); }
  dot(0, -26, 37, 31, "#fff3f5");
  g.fillStyle = "#e0245e"; g.beginPath(); g.moveTo(-27, -49); g.quadraticCurveTo(-8, -88, 34, -80); g.quadraticCurveTo(18, -68, 25, -50); g.fill();
  g.strokeStyle = "#fff"; g.lineWidth = 11; g.beginPath(); g.moveTo(-27, -48); g.quadraticCurveTo(0, -58, 26, -48); g.stroke(); dot(36, -79, 8, 8, "#fff");
  g.strokeStyle = "#4a1230"; g.lineWidth = 3;
  for (const s of [-1, 1]) { if (sad) { g.beginPath(); g.moveTo(s * 9, -28); g.lineTo(s * 19, -22); g.stroke(); } else dot(s * 14, -25, 4, 5, "#4a1230"); dot(s * 24, -15, 6, 4, "#ffa9c4"); }
  dot(0, -18, 3.5, 2.5, "#e0245e"); g.beginPath(); g.moveTo(-7, -12); g.quadraticCurveTo(-3, sad ? -16 : -7, 0, -13); g.quadraticCurveTo(3, sad ? -16 : -7, 7, -12); g.stroke();
  g.fillStyle = "#c97a4a"; g.beginPath(); g.moveTo(-40, 6); g.lineTo(40, 6); g.lineTo(30, 38); g.lineTo(-30, 38); g.fill();
  g.strokeStyle = "#a55d33"; g.lineWidth = 3; g.beginPath(); for (let i = -24; i <= 24; i += 12) { g.moveTo(i * 1.2, 8); g.lineTo(i, 36); } g.moveTo(-36, 22); g.lineTo(36, 22); g.stroke();
  g.strokeStyle = "#ffc4d6"; g.lineWidth = 9; g.beginPath(); g.moveTo(-40, 6); g.lineTo(40, 6); g.stroke();
  g.restore();
};
const thing = (g, o, x) => {
  g.save(); g.translate(x, o.y); g.rotate(Math.sin(o.a) * .25);
  if (o.k === "heart") { g.fillStyle = o.c; heartPath(g, 0, 0, 17); g.fill(); g.strokeStyle = "#fff9"; g.lineWidth = 3; g.lineCap = "round"; g.beginPath(); g.arc(-7, -4, 5, 3.3, 4.7); g.stroke(); }
  else if (o.k === "gift") { g.fillStyle = "#ffd77a"; g.fillRect(-18, -12, 36, 30); g.fillStyle = "#f6b64b"; g.fillRect(-21, -18, 42, 10); g.fillStyle = "#e0245e"; g.fillRect(-4, -18, 8, 36); g.beginPath(); g.ellipse(-9, -23, 9, 5, .4, 0, 7); g.ellipse(9, -23, 9, 5, -.4, 0, 7); g.fill(); }
  else { g.fillStyle = "#cfe0f2"; g.beginPath(); g.arc(0, 0, 17, 0, 7); g.fill(); g.fillStyle = "#f4f9ff"; g.beginPath(); g.arc(4, -4, 12, 0, 7); g.fill(); }
  g.restore();
};
const paint = () => {
  const [g, w, h] = sized(cv), sky = g.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, "#6b1d48"); sky.addColorStop(.6, "#c94a7c"); sky.addColorStop(1, "#ffb0c2");
  g.fillStyle = sky; g.fillRect(0, 0, w, h);
  g.fillStyle = "#ffe9e4"; g.beginPath(); g.arc(w * .8, h * .28, 44, 0, 7); g.fill();
  g.fillStyle = "#fff8"; for (let i = 0; i < 34; i++) { g.beginPath(); g.arc((i * 137) % w, (i * 71 + G.t * 26) % h, 1.4 + i % 3, 0, 7); g.fill(); }
  g.fillStyle = "#e5709a"; g.beginPath(); g.moveTo(0, h * .8); g.quadraticCurveTo(w * .25, h * .62, w * .55, h * .78); g.quadraticCurveTo(w * .8, h * .66, w, h * .76); g.lineTo(w, h); g.lineTo(0, h); g.fill();
  g.fillStyle = "#fff3f5"; g.beginPath(); g.moveTo(0, h - 40); g.quadraticCurveTo(w * .5, h - 66, w, h - 38); g.lineTo(w, h); g.lineTo(0, h); g.fill();
  const pad = 46, X = u => pad + u * (w - 2 * pad);
  for (const o of G.items) thing(g, o, X(o.x));
  g.fillStyle = "#f3b2c5"; g.beginPath(); g.ellipse(X(G.x), h - 22, 44, 8, 0, 0, 7); g.fill();
  cat(g, X(G.x), h - 66, G.t, G.sad > 0);
  g.font = "24px 'Cherry Bomb One', sans-serif"; g.textAlign = "center";
  for (const p of G.pops) { g.globalAlpha = clamp(p.l, 0, 1); g.fillStyle = "#fff"; g.fillText(p.s, X(p.x), p.y); } g.globalAlpha = 1;
  return [w, h, w - 2 * pad];
};
const hud = () => { $("#pts").textContent = G.pts; $("#secs").textContent = Math.ceil(G.left); $("#best").textContent = S.best ? `Best ${S.best}` : ""; };
const finish = () => {
  G.on = false; G.items = []; cab.classList.remove("on"); $("#over").hidden = false; $("#go").textContent = "Play again";
  S.best = Math.max(S.best, G.pts); save(); hud(); paint();
  const won = G.pts >= GOAL;
  $("#overSay").textContent = won ? `${G.pts} hearts! You already had mine, though.` : G.pts > 12 ? `${G.pts}! So close. One more go?` : `${G.pts} so far. The cat believes in you.`;
  if (won) { burstAt(cab, 50, 10); earn("game"); chime("G", "C'", "E'"); }
};
const step = now => {
  if (!G.on) return;
  const dt = Math.min(.04, (now - last) / 1000); last = now;
  G.t += dt; G.left = Math.max(0, G.left - dt); G.sad -= dt;
  const [w, h, span] = paint();
  if (keys.ArrowLeft) G.to -= dt * 620 / span; if (keys.ArrowRight) G.to += dt * 620 / span;
  G.to = clamp(G.to, 0, 1); G.x += (G.to - G.x) * Math.min(1, dt * 16);
  const pace = 1 + G.t / 45;
  if ((G.next -= dt) < 0) { const r = Math.random(); G.next = rnd(.38, .66) / pace; G.items.push({ k: r < .7 ? "heart" : r < .8 ? "gift" : "ball", x: rnd(0, 1), y: -24, v: rnd(150, 230) * pace * h / 440, a: rnd(0, 6), c: Math.random() < .5 ? "#ff3d74" : "#ffc4d6" }); }
  G.items = G.items.filter(o => {
    o.y += o.v * dt; o.a += dt * 3;
    if (o.y > h - 88 && o.y < h - 34 && Math.abs(o.x - G.x) * span < 54) {
      const v = { heart: 1, gift: 3, ball: -2 }[o.k]; G.pts = Math.max(0, G.pts + v); G.pops.push({ s: v > 0 ? "+" + v : "-2", x: o.x, y: h - 150, l: 1 });
      if (v < 0) { G.sad = .8; thud(); } else chime(["C", "D", "E", "G", "A"][G.pts % 5]);
      return false;
    }
    return o.y < h + 30;
  });
  G.pops = G.pops.filter(p => { p.y -= 50 * dt; return (p.l -= dt * 1.4) > 0; });
  hud();
  if (G.left <= 0) return finish();
  requestAnimationFrame(step);
};
$("#go").onclick = () => {
  G = { on: true, x: .5, to: .5, items: [], pops: [], pts: 0, left: 30, t: 0, next: .3, sad: 0 }; keys = {};
  $("#over").hidden = true; cab.classList.add("on"); cv.focus({ preventScroll: true });
  const r = cab.getBoundingClientRect(); if (r.top < 0 || r.bottom > innerHeight) cab.scrollIntoView({ block: "center", behavior: calm ? "auto" : "smooth" });
  last = performance.now(); requestAnimationFrame(step);
};
const aim = e => { if (!G.on) return; const r = cv.getBoundingClientRect(); G.to = clamp((e.clientX - r.left - 46) / (r.width - 92), 0, 1); };
cv.addEventListener("pointermove", aim); cv.addEventListener("pointerdown", aim);
addEventListener("keydown", e => { if (G.on && e.key.startsWith("Arrow")) { keys[e.key] = true; e.preventDefault(); } });
addEventListener("keyup", e => { delete keys[e.key]; });
const ro = new ResizeObserver(() => { if (!G.on) paint(); }); ro.observe(cv);

/* ---------- Presents ---------- */
const WR = [["#e0245e", "#b3123f", "#ffd3df"], ["#fff", "#f7c3d2", "#e0245e"], ["#97305f", "#6b1d48", "#ff9dbb"], ["#ff8fb3", "#e8648f", "#fff"], ["#ffd77a", "#f0a93f", "#d01c55"], ["#c4457a", "#97305f", "#ffe3ea"]];
C.coupons.forEach((c, i) => {
  const [a, b, r] = WR[i % 6], el = document.createElement("button"); el.type = "button"; el.className = "gift";
  el.innerHTML = `<svg viewBox="0 0 220 206" aria-hidden="true"><g class="box"><ellipse cx="108" cy="194" rx="94" ry="9" fill="#f3a9bf"/><path d="M26 84h168v100q0 8-8 8H34q-8 0-8-8z" fill="${a}"/><path d="M26 84h44v108H34q-8 0-8-8z" fill="${b}"/>${i % 2 ? `<g fill="${r}" opacity=".45"><circle cx="56" cy="124" r="7"/><circle cx="66" cy="166" r="7"/><circle cx="154" cy="120" r="7"/><circle cx="172" cy="156" r="7"/><circle cx="144" cy="176" r="7"/></g>` : `<path d="M50 90v100M150 90v100M174 90v100" stroke="${r}" stroke-width="5" opacity=".45"/>`}<path d="M96 84h28v108H96z" fill="${r}"/></g>
  <g class="lid"><path d="M110 54C94 16 54 8 50 24c-4 14 0 32 10 36 14 4 40 0 50-6zM110 54c16-38 56-46 60-30 4 14 0 32-10 36-14 4-40 0-50-6z" fill="${r}"/><path d="M106 52C92 32 70 24 64 32c-2 8 0 16 4 20 12 4 28 2 38 0zM114 52c14-20 36-28 42-20 2 8 0 16-4 20-12 4-28 2-38 0z" fill="#4a1230" opacity=".22"/><rect x="16" y="56" width="188" height="36" rx="8" fill="${a}"/><path d="M24 56h42v36H24q-8 0-8-8V64q0-8 8-8z" fill="${b}"/><path d="M96 56h28v36H96z" fill="${r}"/><rect x="98" y="40" width="24" height="24" rx="8" fill="${r}"/></g></svg><span class="ticket"><b></b><span></span></span>`;
  el.querySelector("b").textContent = c.title; el.querySelector(".ticket span").textContent = c.note;
  const label = o => el.setAttribute("aria-label", o ? `${c.title}. ${c.note}` : `Open present ${i + 1}`);
  const isOpen = S.gifts.includes(i); el.classList.toggle("open", isOpen); label(isOpen);
  el.onclick = () => {
    if (el.classList.contains("open")) return;
    el.classList.add("open"); label(true); S.gifts.push(i); save(); burstAt(el, 26, 7); chime("E", "G", "C'");
    if ($$(".gift:not(.open)").length === 0) setTimeout(() => earn("presents"), 700);
  };
  $("#gifts").append(el);
});

/* ---------- Letter ---------- */
const read = () => {
  if (opened) return;
  opened = true; $("#env").classList.remove("ready"); $("#env").classList.add("open"); $("#peek").hidden = true; chime("C", "E", "G", "C'", "E'");
  setTimeout(() => { $("#envBox").hidden = true; $("#need").hidden = true; $("#letterHead").textContent = "This is for you"; $("#paper").hidden = false; $("#wish").hidden = calm; $("#paper").focus({ preventScroll: true }); wish(); }, calm ? 0 : 750);
};
$("#env").onclick = e => {
  if (JOBS.every(([k]) => S[k])) return read();
  const el = e.currentTarget; el.classList.remove("shake"); el.getBoundingClientRect(); el.classList.add("shake"); thud();
};
$("#peek").onclick = read;
$("#wish").onclick = wish;

hearts(); treeState(); hud();
document.fonts?.ready.then(() => { if (!G.on) paint(); });
}
