// Used by the front page and by all three mysteries: language, sounds, music, and moving between a page and what is behind it.
// Load it in the head. Each page then calls start({ words, moods, ... }) at the end of its body.
const $ = id => document.getElementById(id), root = document.documentElement;
const base = document.currentScript.src.replace(/shared\.js.*$/, "");
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const wait = ms => new Promise(r => setTimeout(r, calm.matches ? 0 : ms));
const recall = k => { try { return localStorage.getItem(k); } catch { return null; } };
const keep = (k, v) => { try { localStorage.setItem(k, v); } catch {} };

// Language: a ?lang=en or ?lang=ko link wins, then the visitor's earlier choice. With neither, the welcome screen asks.
{
  const asked = new URLSearchParams(location.search).get("lang"), l = /^(en|ko)$/.test(asked) ? asked : recall("acorn-lang");
  if (/^(en|ko)$/.test(l)) { root.lang = l; root.classList.add("chosen"); }
}
const common = {
  en: { all: "All mysteries", again: "Start again", sound: on => "Sound: " + (on ? "on" : "off"), look: n => "Look at: " + n, solved: "Mystery solved", credit: "Music: Schumann, Scenes from Childhood. Public domain recordings from Musopen." },
  ko: { all: "수수께끼 목록", again: "처음부터 다시", sound: on => "소리 " + (on ? "켜짐" : "꺼짐"), look: n => "살펴보기: " + n, solved: "수수께끼 해결", credit: "음악: 슈만 〈어린이 정경〉, Musopen의 퍼블릭 도메인 녹음" }
};
let words = common;
const t = () => words[root.lang] || words.en;

// Messages are kept as functions, so switching language rewrites the one on screen
const said = {}, labels = [], onSpeak = [];
const say = (n, get) => { said[n] = get; [$("t" + n).textContent, $("p" + n).textContent] = get(); };

// Like wait, but it still pauses for people who turned animation off: for text that needs time to be read
const beat = ms => new Promise(r => setTimeout(r, ms));

// Which mysteries this visitor has finished
const finished = () => (recall("little-solved") || "").split(" ").filter(Boolean);
const finish = name => keep("little-solved", [...new Set([...finished(), name])].join(" "));

// Sounds, made on the spot so there is nothing to download
let ac, out, hiss, sound = recall("acorn-sound") !== "off";
const play = make => {
  if (!sound) return;
  try {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      out = ac.createGain(); out.gain.value = .9;
      const press = ac.createDynamicsCompressor();
      out.connect(press).connect(ac.destination);
      hiss = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      const d = hiss.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    // Browsers keep sound asleep until a tap, so wait for it to wake before playing
    if (ac.state === "running") make(ac.currentTime + .01);
    else ac.resume().then(() => make(ac.currentTime + .03)).catch(e => console.warn("Sound is blocked:", e));
  } catch (e) { console.warn("Sound failed:", e); }
};
const fade = (at, len, vol, rise = .004) => { const g = ac.createGain(); g.gain.setValueAtTime(.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + rise); g.gain.exponentialRampToValueAtTime(.0001, at + len); g.connect(out); return g; };
const tone = (at, len, vol, from, to = from, type = "sine") => {
  const o = ac.createOscillator(); o.type = type;
  o.frequency.setValueAtTime(from, at); o.frequency.exponentialRampToValueAtTime(to, at + len);
  o.connect(fade(at, len, vol)); o.start(at); o.stop(at + len);
};
const puff = (at, len, vol, freq, q, rise) => {
  const n = ac.createBufferSource(), f = ac.createBiquadFilter();
  n.buffer = hiss; n.loop = true; f.type = "bandpass"; f.frequency.value = freq; f.Q.value = q;
  n.connect(f).connect(fade(at, len, vol, rise)); n.start(at, Math.random() * .5); n.stop(at + len);
};
const thud = (wait = 0) => play(s => { s += wait; tone(s, .2, .9, 330, 150, "triangle"); tone(s, .09, .5, 780, 520); puff(s, .06, 1, 1500, 1.2); });
const chime = () => play(s => [659, 988, 1319].forEach((f, i) => { tone(s + i * .11, 1.1, .42, f); tone(s + i * .11, .5, .12, f * 2); }));
const creak = () => play(s => { for (let i = 0; i < 22; i++) { const at = s + i * .055 + Math.random() * .02; tone(at, .05, .22, 300 + i * 13, 240 + i * 13, "sawtooth"); puff(at, .04, .5, 900 + i * 30, 5); } });
const gust = (len = .8, vol = .8) => play(s => { puff(s, len, vol, 700, 1.1, len * .35); puff(s, len * .8, vol * .5, 1500, 1.6, len * .3); });
const thunder = () => play(s => { puff(s, .12, 1, 1900, .7); puff(s + .05, 2.6, 1, 210, .7, .12); puff(s + .5, 2, .8, 130, .8, .4); tone(s, 1.6, .5, 120, 46, "triangle"); });

// Music: every page names a piece and a volume for each mood
const tracks = {};
let moods = {}, mood = "outside", ramp, touched = false;
const music = () => {
  if (!moods[mood]) return;
  const [want, level] = moods[mood], on = sound && touched && !document.hidden;
  if (on && !tracks[want]) { const a = tracks[want] = new Audio(`${base}music/${want}.mp3`); a.loop = true; a.volume = 0; }
  if (on) tracks[want].play().catch(e => console.warn("Music is blocked:", e));
  clearInterval(ramp);
  ramp = setInterval(() => {
    let busy = false;
    for (const [name, a] of Object.entries(tracks)) {
      const goal = on && name === want ? level : 0, gap = goal - a.volume;
      if (Math.abs(gap) > .012) { a.volume += Math.sign(gap) * .01; busy = true; } else { a.volume = goal; if (!goal) a.pause(); }
    }
    if (!busy) clearInterval(ramp);
  }, on ? 50 : 8);
};
const setMood = m => { mood = m; music(); };
addEventListener("click", () => { if (!touched) { touched = true; music(); } });
document.addEventListener("visibilitychange", music);

// Placing things. Boxes are left, top, width and height in pixels of the drawing (1024 x 1536) or of the room (1500 x 1000)
const place = (el, [x, y, w, h], W, H) => { for (const [k, v] of [["left", x / W], ["top", y / H], ["width", w / W], ["height", h / H]]) el.style[k] = v * 100 + "%"; };
const onPage = (box, name, fn, cls = "look") => {
  const b = document.createElement("button");
  b.className = cls; labels.push([b, name]); place(b, box, 1024, 1536);
  b.onclick = () => { b.classList.add("seen"); fn(b); };
  $("journal").append(b);
  return b;
};
const inRoom = (box, name, fn) => {
  const b = document.createElement("button");
  b.className = "spot"; labels.push([b, name]); place(b, box, 1500, 1000);
  b.onclick = fn; $("room").append(b);
  return b;
};
const centre = (x, smooth) => { const p = $("pan"); p.scrollTo({ left: $("room").clientWidth * x - p.clientWidth / 2, behavior: smooth && !calm.matches ? "smooth" : "auto" }); };

// Fly at one part of the page until it fills the screen, then show what is behind it
const flyInto = async (target, img, begin) => {
  const j = $("journal").getBoundingClientRect(), d = target.getBoundingClientRect(), W = innerWidth, H = innerHeight, x = d.left + d.width / 2, y = d.top + d.height / 2;
  $("journal").style.transformOrigin = `${(x - j.left) / j.width * 100}% ${(y - j.top) / j.height * 100}%`;
  $("journal").style.setProperty("--through", `translate(${W / 2 - x}px,${H / 2 - y}px) scale(${Math.max(W / d.width, H / d.height) * 1.25})`);
  document.body.classList.add("going"); $("outside").classList.add("enter");
  await wait(1200);
  await showInside(img, begin);
};
const showInside = async (img, begin) => {
  if (!img.complete) await Promise.race([new Promise(r => { img.onload = img.onerror = r; }), new Promise(r => setTimeout(r, 6000))]);
  $("inside").hidden = false;
  begin();
  await wait(500);
  $("outside").hidden = true;
  document.body.classList.add("going", "in"); scrollTo(0, 0);
};
const whenQuiet = fn => { if (document.readyState === "complete") setTimeout(fn, 1500); else addEventListener("load", () => setTimeout(fn, 1500)); };

const speak = l => {
  root.lang = l; document.title = t().title;
  for (const e of document.querySelectorAll("[data-t]")) e.textContent = t()[e.dataset.t];
  for (const e of document.querySelectorAll("[data-alt]")) e.alt = t()[e.dataset.alt];
  for (const e of document.querySelectorAll("[data-label]")) e.setAttribute("aria-label", t()[e.dataset.label]);
  // data-ko="images/x.webp" on an image: the version of it with Korean writing
  for (const e of document.querySelectorAll("img[data-ko]")) { const src = l === "ko" ? e.dataset.ko : e.dataset.en; if (e.getAttribute("src") !== src) e.src = src; }
  for (const [b, name] of labels) b.setAttribute("aria-label", t().look(name()));
  for (const n in said) say(n, said[n]);
  $("swap").textContent = l === "ko" ? "English" : "한국어"; $("swap").lang = l === "ko" ? "en" : "ko";
  $("sound").textContent = t().sound(sound); $("sound").setAttribute("aria-pressed", sound);
  for (const fn of onSpeak) fn();
};

const start = ({ words: own, moods: m, scraps, home = false }) => {
  words = {}; for (const l of ["en", "ko"]) words[l] = { ...common[l], ...own[l] };
  moods = m;
  document.body.insertAdjacentHTML("afterbegin", `
<section id="welcome" aria-labelledby="wt">
  <div class="scraps" aria-hidden="true">${scraps.map(([f, x, y, w, h]) => `<div class="scrap" style="--x:${x};--y:${y};--w:${w};--h:${h};background-image:url(${base}images/${f}.webp)"></div>`).join("")}</div>
  <h2 id="wt">Choose a language<br><span lang="ko">언어를 골라 주세요</span></h2>
  <div class="row"><button class="btn main" data-lang="en" lang="en">English</button><button class="btn main" data-lang="ko" lang="ko">한국어</button></div>
</section>
<nav id="top">${home ? "" : `<a class="btn" href="../" data-t="all"></a>`}<button class="btn" id="swap"></button><button class="btn" id="sound"></button></nav>`);
  const choose = l => { keep("acorn-lang", l); root.classList.add("chosen"); $("outside").inert = false; speak(l); };
  for (const b of document.querySelectorAll("[data-lang]")) b.onclick = () => choose(b.dataset.lang);
  $("swap").onclick = () => choose(root.lang === "ko" ? "en" : "ko");
  $("sound").onclick = () => { sound = !sound; touched = true; keep("acorn-sound", sound ? "on" : "off"); $("sound").textContent = t().sound(sound); $("sound").setAttribute("aria-pressed", sound); chime(); music(); };
  if (root.classList.contains("chosen")) choose(root.lang); else { $("outside").inert = true; speak("en"); }
};
