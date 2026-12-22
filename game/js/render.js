// render.js — everything the player sees and touches: the HUD, the room's
// hotspots, the three lock modals, the decision box, the hint button and
// the end screen. It owns no puzzle answers: every action goes through
// state.js's applyAction, and the screen only shows what the state says.

import { GAME, ITEMS, LOCKS, LOGBOOK_TEXT, OBJECTS, PLAN } from "./data.js";
import { applyAction, freshState, itemList, planProgress } from "./state.js";
import { HINT_STALL_SEC, nextHint } from "./hint.js";
import { sounds, toggleMute } from "./audio.js";

const $ = (id) => document.getElementById(id);
const SYMBOLS = {
  anchor: '<svg viewBox="0 0 32 32"><circle cx="16" cy="6" r="3" fill="none" stroke="#ffd766" stroke-width="2"/><path d="M16 9 V26 M8 14 H24 M6 20 Q16 30 26 20" fill="none" stroke="#ffd766" stroke-width="2"/></svg>',
  gull: '<svg viewBox="0 0 32 32"><path d="M3 20 Q9 10 16 20 Q23 10 29 20" fill="none" stroke="#ffd766" stroke-width="2.5"/></svg>',
  wave: '<svg viewBox="0 0 32 32"><path d="M2 12 Q8 4 14 12 T26 12 M2 22 Q8 14 14 22 T26 22" fill="none" stroke="#ffd766" stroke-width="2.5"/></svg>',
  star: '<svg viewBox="0 0 32 32"><path d="M16 3 L19 12 L29 12 L21 18 L24 28 L16 22 L8 28 L11 18 L3 12 L13 12 Z" fill="#ffd766"/></svg>',
};
const SYMBOL_NAMES = { anchor: "ANCHOR", gull: "GULL", wave: "WAVE", star: "STAR" };
const ITEM_ICONS = { note: "N", logbook: "L", "brass-key": "K", "oil-can": "O", candle: "C", "torn-page": "T" };

let S = freshState();
let frozen = false; // shot mode: no ticking, fixed numbers
let toastTimer = null;
let decTimer = null;

export function getState() { return S; }
export function setState(next) { S = next; renderAll(); }
export function setFrozen(v) { frozen = v; }

function fmtTime(sec) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function renderAll() {
  $("score").textContent = S.score;
  $("time").textContent = fmtTime(Math.max(0, S.timeLeftSec));
  $("time-mini").textContent = fmtTime(Math.max(0, S.timeLeftSec));
  $("clues").textContent = `${S.clues.size}/9`;
  $("clue-num").textContent = `${S.clues.size}/9`;
  $("oil-num").textContent = `${Math.round(S.oil)}%`;
  $("oil-mini").textContent = `${Math.round(S.oil)}%`;
  const C = 214;
  $("clue-arc").style.strokeDashoffset = String(C * (1 - S.clues.size / 9));
  $("oil-arc").style.strokeDashoffset = String(C * (1 - S.oil / 100));
  const plan = $("plan");
  plan.innerHTML = "";
  for (const step of PLAN) {
    const li = document.createElement("li");
    li.textContent = step.text;
    if (S.planDone.has(step.id)) li.className = "done";
    plan.appendChild(li);
  }
  const inv = $("inventory");
  inv.innerHTML = "";
  for (const item of ITEMS) {
    const d = document.createElement("div");
    d.className = "inv-slot" + (S.items.has(item.id) ? " full" : "");
    d.title = item.name;
    d.innerHTML = `<span class="inv-ico">${S.items.has(item.id) ? ITEM_ICONS[item.id] : "·"}</span><span>${item.short}</span>`;
    inv.appendChild(d);
  }
  const hintBtn = $("hint-btn");
  if (S.stallSec >= HINT_STALL_SEC && !S.escaped) {
    hintBtn.disabled = false;
    hintBtn.className = "ready";
    hintBtn.textContent = "HINT — ask the room";
  } else {
    hintBtn.disabled = true;
    hintBtn.className = "";
    hintBtn.textContent = "HINT — the room must stall first";
  }
  document.querySelectorAll(".hotspot").forEach((el) => {
    const id = el.dataset.obj;
    if (id === "desk" && S.locks.keypad) el.classList.add("open");
    if (id === "cabinet" && S.locks.dial) el.classList.add("open");
    if (id === "door" && S.locks.wordlock) el.classList.add("open");
  });
}

export function toast(msg, ms = 3600) {
  const t = $("toast");
  t.textContent = msg;
  t.classList.remove("hidden");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.add("hidden"), ms);
}

function closeModal() { $("modal").classList.add("hidden"); $("modal-card").innerHTML = ""; }
function openModal(html) {
  const card = $("modal-card");
  card.innerHTML = html;
  $("modal").classList.remove("hidden");
  return card;
}
function modalButtons(card, buttons) {
  const wrap = document.createElement("div");
  wrap.className = "modal-btns";
  for (const [label, cls, fn] of buttons) {
    const b = document.createElement("button");
    b.className = `mbtn ${cls || ""}`;
    b.textContent = label;
    b.addEventListener("click", () => { sounds.click(); fn(); });
    wrap.appendChild(b);
  }
  card.appendChild(wrap);
}

function doAction(action, arg) {
  const res = applyAction(S, action, arg);
  S = res.state;
  renderAll();
  return res;
}

/* ---------------- the painting: the clue hidden in plain sight ---------------- */
function showPainting() {
  const res = doAction("look", "painting");
  const hasCandle = S.items.has("candle");
  const plate = hasCandle
    ? "The little brass plate, by candlelight: “Nora's Light, 1897.”"
    : "The little brass plate under the frame is lost in shadow. Something to light it would help.";
  const card = openModal(`
    <h3>The Painting — “Nora's Light”</h3>
    <svg viewBox="0 0 200 140" style="width:100%;border:3px solid #5a3d26">
      <rect width="200" height="140" fill="#2b4a5e"/>
      <rect y="96" width="200" height="44" fill="#1d3342"/>
      <rect x="92" y="18" width="16" height="82" fill="#e8ddc4"/>
      <rect x="92" y="34" width="16" height="8" fill="#a33d2e"/>
      <rect x="92" y="58" width="16" height="8" fill="#a33d2e"/>
      <rect x="88" y="8" width="24" height="12" fill="#f5b942"/>
      <rect x="95" y="26" width="4" height="5" fill="#ffd766"/>
      <rect x="95" y="44" width="4" height="5" fill="#ffd766"/>
      <rect x="95" y="66" width="4" height="5" fill="#ffd766"/>
      <path d="M30 108 h34 l-6 10 h-22 Z" fill="#5a3d26"/>
      <path d="M38 108 L48 88 L58 108 Z" fill="#e8ddc4"/>
      <path d="M40 52 q5 -6 10 0 M58 40 q5 -6 10 0 M120 34 q5 -6 10 0 M138 58 q5 -6 10 0" stroke="#e8ddc4" stroke-width="2" fill="none"/>
    </svg>
    <p style="margin-top:10px">A lighthouse over a grey sea. Count what it shows you: <b>3 lit windows</b>, <b>1 boat</b>, <b>4 gulls</b>.</p>
    <p>${plate}</p>
    <p style="color:#9db3a8">Clues found: ${S.clues.size}/9 · Score ${S.score}</p>`);
  modalButtons(card, [["Step back", "ghost", closeModal]]);
  if (hasCandle && !S.planDone.has("name")) {
    doAction("read", "title-plate");
    sounds.chime();
  }
  sounds.pick();
}

/* ---------------- the keypad drawer ---------------- */
function showKeypad() {
  if (S.locks.keypad) { showDrawerContents(); return; }
  let entry = "";
  const card = openModal(`
    <h3>Desk Drawer — Keypad</h3>
    <p>Four digits. The brass is worn smooth by thumbs. The painting knows more than it lets on.</p>
    <div class="keypad-display" id="kp-display">_ _ _ _</div>
    <div class="keypad-grid" id="kp-grid"></div>`);
  const grid = card.querySelector("#kp-grid");
  const disp = card.querySelector("#kp-display");
  const paint = () => { disp.textContent = (entry + "____").slice(0, 4).split("").join(" "); };
  for (const d of ["1","2","3","4","5","6","7","8","9","C","0","OK"]) {
    const b = document.createElement("button");
    b.textContent = d;
    b.addEventListener("click", () => {
      sounds.dial();
      if (d === "C") entry = "";
      else if (d === "OK") {
        const res = doAction("enter-keypad", entry);
        if (res.events.includes("fail")) {
          sounds.buzz();
          toast(res.events[1]);
          entry = "";
          paint();
          return;
        }
        sounds.chime();
        closeModal();
        toast("The drawer clicks open: a logbook, and a brass key.");
        showDrawerContents();
        return;
      } else if (entry.length < 4) entry += d;
      paint();
    });
    grid.appendChild(b);
  }
  modalButtons(card, [["Step back", "ghost", closeModal]]);
}

function showDrawerContents() {
  const card = openModal(`
    <h3>The Drawer — Open</h3>
    <p>Inside: the keeper's <b>logbook</b>, salt-stained and heavy, and a <b>brass key</b> on a frayed cord.</p>
    <p style="color:#9db3a8">The logbook and the key are in your inventory now.</p>`);
  modalButtons(card, [
    ["Read the logbook", "", () => { closeModal(); showLogbook(); }],
    ["Step back", "ghost", closeModal],
  ]);
}

function showLogbook() {
  const res = doAction("read", "logbook");
  if (res.events.includes("fail")) { toast(res.events[1]); return; }
  const card = openModal(`
    <h3>The Keeper's Logbook</h3>
    <div class="logbook">${LOGBOOK_TEXT.join("\n")}</div>`);
  modalButtons(card, [["Step back", "ghost", closeModal]]);
  sounds.pick();
}

/* ---------------- the cabinet dial ---------------- */
function showDial() {
  if (S.locks.dial) {
    const card = openModal(`
      <h3>The Cabinet — Open</h3>
      <p>Inside: a can of lamp oil, and a note in the keeper's hand: “The door answers to her name.”</p>
      <p style="color:#9db3a8">Oil can added. The lamp burns brighter.</p>`);
    modalButtons(card, [["Step back", "ghost", closeModal]]);
    return;
  }
  const picked = [];
  const card = openModal(`
    <h3>Brass Cabinet — Dial</h3>
    <p>A keyhole, and a dial of four symbols. The logbook gave their order.</p>
    <div class="dial-row" id="dial-row"></div>
    <div class="dial-picked-line" id="dial-line">—</div>`);
  const row = card.querySelector("#dial-row");
  const line = card.querySelector("#dial-line");
  for (const sym of LOCKS.dial.symbols) {
    const b = document.createElement("button");
    b.className = "dial-btn";
    b.innerHTML = `${SYMBOLS[sym]}${SYMBOL_NAMES[sym]}`;
    b.addEventListener("click", () => {
      sounds.dial();
      if (picked.length < 4) {
        picked.push(sym);
        b.classList.add("picked");
        line.textContent = picked.map((s) => SYMBOL_NAMES[s]).join(" → ");
      }
    });
    row.appendChild(b);
  }
  modalButtons(card, [
    ["Turn the dial", "", () => {
      const res = doAction("unlock-cabinet", picked);
      if (res.events.includes("fail")) {
        sounds.buzz();
        toast(res.events[1]);
        return;
      }
      sounds.chime();
      closeModal();
      toast("The cabinet swings open: lamp oil, and a note about the door.");
    }],
    ["Clear", "ghost", () => { picked.length = 0; row.querySelectorAll(".dial-btn").forEach((x) => x.classList.remove("picked")); line.textContent = "—"; }],
    ["Step back", "ghost", closeModal],
  ]);
}

/* ---------------- the door word lock ---------------- */
function showWordlock() {
  if (S.locks.wordlock) { escapeNow(); return; }
  const letters = ["A", "A", "A", "A"];
  const ALPHA = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const card = openModal(`
    <h3>The Door — Word Lock</h3>
    <p>Four letter-wheels and a brass plate. The door answers to her name.</p>
    <div class="wheel-row" id="wheel-row"></div>`);
  const rowEl = card.querySelector("#wheel-row");
  letters.forEach((_, i) => {
    const w = document.createElement("div");
    w.className = "wheel";
    w.innerHTML = `<button data-d="1">▲</button><div class="letter">A</div><button data-d="-1">▼</button>`;
    const letterEl = w.querySelector(".letter");
    w.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => {
      sounds.dial();
      let idx = ALPHA.indexOf(letters[i]) + Number(b.dataset.d);
      idx = (idx + 26) % 26;
      letters[i] = ALPHA[idx];
      letterEl.textContent = letters[i];
    }));
    rowEl.appendChild(w);
  });
  modalButtons(card, [
    ["Try the word", "", () => {
      const res = doAction("spell-word", letters.join(""));
      if (res.events.includes("fail")) {
        sounds.buzz();
        toast(res.events[1]);
        return;
      }
      sounds.chime();
      closeModal();
      escapeNow();
    }],
    ["Step back", "ghost", closeModal],
  ]);
}

function escapeNow() {
  const res = doAction("escape", null);
  if (res.events.includes("fail")) { toast(res.events[1]); return; }
  sounds.escape();
  showEndScreen(true);
}

export function showEndScreen(escaped) {
  const el = $("end-screen");
  const mins = Math.floor(S.timeLeftSec / 60);
  const secs = S.timeLeftSec % 60;
  el.innerHTML = escaped
    ? `<div class="end-card">
        <h2>ESCAPED!</h2>
        <p>The door swings open onto rain and sea air. The beam sweeps past one last time — and this time, it feels like a wave goodbye.</p>
        <div class="end-stats">TIME LEFT ${mins}:${String(secs).padStart(2, "0")} · CLUES ${S.clues.size}/9 · SCORE ${S.score}<br>3 LOCKS · 9 CLUES · 12 OBJECTS · 1 DOOR · PROVED ESCAPABLE</div>
        <p style="color:#9db3a8">The Keeper's Lantern — the light itself was the key.</p>
        <div class="modal-btns" style="justify-content:center"><button class="mbtn" onclick="location.reload()">Play again</button></div>
      </div>`
    : `<div class="end-card">
        <h2>THE LAMP DIES</h2>
        <p>The oil is gone and the room goes dark. The keeper's lantern will not light itself.</p>
        <div class="modal-btns" style="justify-content:center"><button class="mbtn" onclick="location.reload()">Try again</button></div>
      </div>`;
  el.classList.remove("hidden");
}

/* ---------------- the decision box ---------------- */
export function showDecision(frozenSecs) {
  const box = $("decision");
  box.classList.remove("hidden");
  let secs = frozenSecs ?? 8;
  $("dec-secs").textContent = secs;
  clearInterval(decTimer);
  if (!frozen) {
    decTimer = setInterval(() => {
      secs -= 1;
      $("dec-secs").textContent = Math.max(0, secs);
      if (secs <= 0) {
        clearInterval(decTimer);
        box.classList.add("hidden");
        toast("The beam sweeps on. You can still count it — click the window.");
      }
    }, 1000);
  }
  $("dec-count").onclick = () => {
    clearInterval(decTimer);
    box.classList.add("hidden");
    const res = doAction("count-beam", null);
    if (res.events.includes("beam-counted")) {
      sounds.chime();
      toast("You count the flashes: 3 — 1 — 4. The same numbers, twice. That is the drawer code.");
    }
  };
  $("dec-ignore").onclick = () => {
    clearInterval(decTimer);
    box.classList.add("hidden");
    sounds.click();
    toast("You let the beam sweep past. The window is still there.");
  };
}

/* ---------------- hotspot wiring ---------------- */
const FLAVOR = {
  clock: "Stopped at 4:17 — the night the light went dark.",
  bookshelf: "Salt-swollen books. One spine reads: The Gulls of Marrow Bay.",
  charts: "Tide tables and a hand-drawn coast. The east wing is crossed out.",
  telescope: "Pointed at the lamp. The beam sweeps every eight seconds.",
  cat: "Mackerel opens one eye, unimpressed, and goes back to sleep.",
};

export function initGame() {
  renderAll();
  document.querySelectorAll(".hotspot").forEach((el) => {
    el.addEventListener("click", () => {
      const id = el.dataset.obj;
      el.classList.add("visited");
      sounds.click();
      if (id === "painting") return showPainting();
      if (id === "desk") return showKeypad();
      if (id === "cabinet") return showDial();
      if (id === "door") return showWordlock();
      if (id === "window") {
        const res = doAction("look", "window");
        if (!S.decisionSeen || res.events.includes("decision")) showDecision();
        else toast("Rain hammers the glass. The beam sweeps past, again and again.");
        return;
      }
      if (id === "rug") {
        const had = S.items.has("candle");
        const res = doAction("look", "rug");
        if (!had && res.events.includes("ok")) { sounds.pick(); toast("Under the curled corner: a candle, and matches. Light for the dark."); }
        else toast("A worn rug. One corner curls up, as if lifted often.");
        return;
      }
      if (id === "coat") {
        const had = S.items.has("torn-page");
        doAction("look", "coat");
        if (!had) { sounds.pick(); toast("In the pocket: a torn page. “The east wing fell in '97.”"); }
        else toast("Heavy with rain. The pocket is empty now.");
        return;
      }
      if (id === "cat") { sounds.meow(); toast(FLAVOR.cat); return; }
      if (FLAVOR[id]) { toast(FLAVOR[id]); return; }
      toast(OBJECTS.find((o) => o.id === id)?.hint || "");
    });
  });
  $("hint-btn").addEventListener("click", () => {
    const h = nextHint(S);
    if (h) { $("hint-text").textContent = h; sounds.click(); }
  });
  $("mute-btn").addEventListener("click", (e) => {
    const m = toggleMute();
    e.target.textContent = m ? "SOUND OFF" : "SOUND ON";
  });
  // The storm: thunder rolls in from time to time, never on a screenshot's clock.
  if (!frozen) setInterval(() => { if (Math.random() < 0.4) sounds.thunder(); }, 25000);
}

export { GAME };
