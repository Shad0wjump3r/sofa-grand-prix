import { COLORS, ITEM_NAMES, drawKart, itemIcon } from '/shared/look.js';
import { LOOKS } from '/shared/maps.js';
import { KARTS, kartOf } from '/game/karts.js';
import { CUPS, PER_CUP, TRACKS } from '/game/trackData.js';
import { ITEMS } from '/game/items.js';
import { createLink } from './link.js';
import { pedals, stickTravel, stickValue, zoneAt } from './controls.js';

const $ = (id) => document.getElementById(id);
const body = document.body;

// --- Remembered on this phone ---
const saved = {
  get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } },
};
let token = saved.get('token');
if (!token) {
  // crypto.randomUUID does not exist on plain http pages.
  token = [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('');
  saved.set('token', token);
}
$('name').value = saved.get('name') ?? '';
let color = Number(saved.get('color') ?? Math.floor(Math.random() * COLORS.length));
let kart = kartOf(Number(saved.get('kart') ?? 0));

// --- Connection ---
let ws = null;
let joined = false; // the player pressed Join and has not left
let hostOn = false;
let replaced = false;
let retry = 0;
let heardAt = 0; // last message from the PC, either way
let wordAt = 0; // the same over the normal connection

const send = (m) => { if (ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify(m)); };

const link = createLink({ say: send, heard: () => { heardAt = performance.now(); } });

function connect() {
  clearTimeout(retry);
  if (replaced || document.hidden || (ws && ws.readyState <= WebSocket.OPEN)) return;
  const sock = new WebSocket(`ws://${location.host}/ws/pad`);
  ws = sock;
  const slow = setTimeout(() => sock.close(), 4000);
  sock.onopen = () => { clearTimeout(slow); heardAt = wordAt = performance.now(); send({ t: 'hello', token }); };
  sock.onmessage = (e) => { if (ws !== sock) return; heardAt = wordAt = performance.now(); receive(JSON.parse(e.data)); };
  sock.onclose = (e) => {
    clearTimeout(slow);
    if (ws !== sock) return;
    ws = null;
    if (e.code === 4001) {
      replaced = true;
      showLost('The controller was opened in another tab. Tap here to use this one.');
      return;
    }
    lost(500);
  };
}

// Thumbs stay registered while reconnecting, so a kart drives on straight after.
function lost(delay) {
  showLost('Connecting…');
  clearTimeout(retry);
  retry = setTimeout(connect, delay);
}
$('lost').onclick = () => {
  if (!replaced) return;
  replaced = false;
  lost(0);
};

function showLost(text) {
  $('lostText').textContent = text;
  body.classList.add('offline');
}

function refreshLost() {
  if (hostOn) body.classList.remove('offline');
  else showLost('Waiting for the game on the PC…');
}

const join = () => send({ t: 'join', name: $('name').value, color, kart });

function receive(m) {
  if (m.t === 'host') {
    hostOn = m.on;
    if (joined) { if (hostOn) link.start(); else link.stop(); } // the game page was reloaded
    if (body.dataset.view !== 'connecting') refreshLost();
  } else if (m.t === 'new') {
    // After a longer break the place may be gone, so ask for a new one.
    if (joined) join();
    else show('join');
  } else if (m.t === 'lobby') showTaken(m.taken);
  else if (m.t === 'full') {
    joined = false;
    show('join');
    $('note').textContent = 'All 4 places are taken. Try again when someone leaves.';
  } else if (m.t === 'welcome') {
    joined = true;
    ({ color, kart } = m);
    markColor();
    $('who').textContent = m.name;
    body.style.setProperty('--kart', COLORS[m.color].hex);
    $('note').textContent = '';
    show('pad');
    flush();
    if (!link.open) link.start();
  } else if (m.t === 's') showState(m);
  else if (m.t === 'rtc') link.receive(m);
  else if (m.t === 'buzz') navigator.vibrate?.(m.p);
}

function show(view) {
  body.dataset.view = view;
  refreshLost();
  showFullButton();
}

// --- Join form ---
const swatches = COLORS.map((c, i) => {
  const b = document.createElement('button');
  b.type = 'button';
  b.style.setProperty('--c', c.hex);
  b.setAttribute('aria-label', c.name);
  b.onclick = () => { color = i; markColor(); };
  $('colors').append(b);
  return b;
});
function markColor() {
  swatches.forEach((b, i) => b.setAttribute('aria-pressed', i === color));
  showKarts();
}
// Karts between races. The main player sets them for everyone, or switches
// "For all" off, and then each phone shows this row for its own kart.
let forAll = false;
const all = document.createElement('button');
all.type = 'button';
all.id = 'forAll';
all.textContent = 'Same for all';
all.onclick = () => send({ t: 'set', kart: forAll ? null : kart });
const kartButtons = KARTS.map((k, i) => {
  const b = document.createElement('button');
  b.type = 'button';
  const name = document.createElement('b'); name.textContent = k.name;
  b.append(document.createElement('canvas'), name);
  b.onclick = () => {
    kart = i;
    saved.set('kart', i);
    showKarts();
    send({ t: 'kart', kart });
    if (forAll) send({ t: 'set', kart });
  };
  $('kartRow').append(b);
  return { b, i };
});
$('kartRow').append(all);
function showKarts() {
  for (const { b, i } of kartButtons) {
    b.setAttribute('aria-pressed', i === kart);
    if (b.dataset.color !== String(color)) drawKart(b.firstChild, i, COLORS[color].hex);
    b.dataset.color = color;
  }
}
function showTaken(taken) {
  swatches.forEach((b, i) => { b.disabled = taken.includes(i); });
  if (taken.includes(color)) color = COLORS.findIndex((_, i) => !taken.includes(i));
  markColor();
}
markColor();

$('form').onsubmit = (e) => {
  e.preventDefault();
  $('name').blur();
  saved.set('name', $('name').value);
  saved.set('color', color);
  enterGame();
  join();
};

// --- Staying on this page, in full screen, with the screen on ---
// All three need a tap, so they are renewed whenever a thumb is lifted.
let guarded = false;
function enterGame() {
  goFull();
  keepAwake();
  // Android's back swipe starts right next to the joystick. This entry catches it.
  if (!guarded) history.pushState(null, '');
  guarded = true;
}
addEventListener('popstate', () => { guarded = false; });

// Browsers keep the screen on while a video stream plays. The proper wake lock
// needs https, which a game on the home network does not have.
let video = null;
function keepAwake() {
  if (!video) {
    const c = document.createElement('canvas');
    if (!c.captureStream) return;
    c.width = c.height = 2;
    const g = c.getContext('2d');
    setInterval(() => { g.fillStyle = `rgb(${Date.now() % 9},0,0)`; g.fillRect(0, 0, 2, 2); }, 500);
    video = document.createElement('video');
    video.id = 'awake';
    video.muted = video.playsInline = true;
    video.srcObject = c.captureStream(2);
    document.body.append(video);
  }
  if (video.paused) video.play().catch(() => {});
}

async function goFull() {
  try {
    if (document.fullscreenElement) return;
    await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
    await screen.orientation.lock('landscape');
  } catch { /* not supported here: the page works without it */ }
}
function showFullButton() {
  $('full').hidden = !!document.fullscreenElement || !document.documentElement.requestFullscreen;
}
document.addEventListener('fullscreenchange', showFullButton);
$('full').onclick = goFull;
$('leave').onclick = () => {
  joined = false;
  link.stop();
  releaseAll();
  video?.pause();
  send({ t: 'leave' });
  if (document.fullscreenElement) document.exitFullscreen();
};
$('start').onclick = () => send({ t: 'start' });
$('take').onclick = () => send({ t: 'take' });
// Ending a championship takes a second tap, because all points are gone then.
let exit = { text: '', sure: false, armed: 0 };
function showExit() {
  $('exit').textContent = exit.armed ? 'Tap again to end it' : exit.text;
  $('exit').classList.toggle('armed', !!exit.armed);
}
function disarm() { clearTimeout(exit.armed); exit.armed = 0; showExit(); }
$('exit').onclick = () => {
  if (exit.sure && !exit.armed) { exit.armed = setTimeout(disarm, 3000); showExit(); return; }
  disarm();
  send({ t: 'lobby' });
};

// --- Race information ---
// The PC sends finished texts: info, go (label of the big button), exit (label of the way back
// to the lobby), set (what can be chosen).
let iconTimer = 0;
let chosen = { map: 0 };
function choose(m) { send({ t: 'set', ...m }); }
const button = (parent, press) => {
  const b = document.createElement('button');
  b.type = 'button'; b.onclick = press;
  $(parent).append(b);
  return b;
};
const cups = CUPS.map((name, c) => { const b = button('cups', () => choose({ map: c * PER_CUP + (chosen.map % PER_CUP) })); b.textContent = name.replace(' Cup', ''); return b; });
const maps = Array.from({ length: PER_CUP }, (_, i) => button('maps', () => choose({ mode: 'single', map: chosen.map - (chosen.map % PER_CUP) + i })));
for (const b of $('modes').children) b.onclick = () => choose({ mode: b.dataset.mode });
function showChoice(set) {
  $('choice').hidden = !set;
  if (!set) return;
  chosen = set;
  const cup = Math.floor(set.map / PER_CUP);
  cups.forEach((b, i) => b.setAttribute('aria-pressed', i === cup));
  const all = set.mode === 'cup';
  for (const b of $('modes').children) b.setAttribute('aria-pressed', b.dataset.mode === set.mode);
  maps.forEach((b, i) => {
    const track = TRACKS[cup * PER_CUP + i];
    b.textContent = track.name;
    b.style.background = LOOKS[track.theme];
    b.setAttribute('aria-pressed', all || i === set.map % PER_CUP);
  });
}
function showState(m) {
  $('info').textContent = m.info;
  $('start').hidden = !m.go;
  $('start').textContent = m.go ?? '';
  $('exit').hidden = !m.exit;
  if ((m.exit ?? '') !== exit.text) { exit.text = m.exit ?? ''; exit.sure = !!m.sure; disarm(); }
  showChoice(m.set);
  $('kartRow').hidden = m.kart === undefined;
  if (m.kart !== undefined && m.kart !== kart) { kart = m.kart; showKarts(); }
  forAll = !!m.forAll;
  all.hidden = m.forAll === undefined;
  all.setAttribute('aria-pressed', forAll);
  $('take').hidden = !m.take;
  $('setup').hidden = !m.go && !m.set && !m.take && m.kart === undefined;
  $('leave').hidden = m.racing;
  $('item').classList.toggle('ready', !!m.item && !m.roll);
  $('item').classList.toggle('spin', !!m.roll);
  $('itemName').textContent = (!m.roll && ITEM_NAMES[m.item]) || 'Item';
  clearInterval(iconTimer);
  if (m.roll) {
    let i = 0;
    const next = () => drawIcon(ITEMS[i++ % ITEMS.length]);
    next();
    iconTimer = setInterval(next, 110);
  } else drawIcon(m.item);
}
function drawIcon(item) {
  const g = $('icon').getContext('2d');
  g.clearRect(0, 0, 256, 256);
  if (item) g.drawImage(itemIcon(item), 0, 0);
}

// --- Controls ---
const fingers = new Map(); // pointerId -> { kind: 'stick', value } or { kind: 'button', zone }
let input = { s: 0, g: 0, b: 0, d: 0 };
let sentAt = 0;
let pending = 0;
let uses = 0; // presses of the item button so far, so that a lost message loses none
let stamp = 0;
const START = Date.now() - performance.now();

function flush() {
  clearTimeout(pending);
  pending = 0;
  sentAt = performance.now();
  if (!joined) return;
  // The time orders messages that arrive over two ways, and shows a phone that stood still.
  stamp = Math.max(stamp + 1, Math.round(START + sentAt));
  const m = { t: 'i', ...input, u: uses, n: stamp };
  link.send(m);
  send(m);
}
const buttons = ['gas', 'drift', 'item', 'brake'];
function update() {
  const all = [...fingers.values()];
  const next = { s: Math.round((all.find((f) => f.kind === 'stick')?.value ?? 0) * 100) / 100, ...pedals(all) };
  for (const b of buttons) $(b).classList.toggle('down', all.some((f) => f.zone === b));
  const pressed = next.g !== input.g || next.b !== input.b || next.d !== input.d;
  if (!pressed && next.s === input.s) return;
  input = next;
  // Buttons go out at once; steering at most every 16 ms.
  const wait = 16 - (performance.now() - sentAt);
  if (pressed || wait <= 0) flush();
  else if (!pending) pending = setTimeout(flush, wait);
}
function releaseAll() {
  fingers.clear();
  centreStick();
  update();
}

const base = $('base');
const knob = $('knob');
function centreStick() {
  base.style.left = base.style.top = knob.style.transform = '';
}
const rects = () => Object.fromEntries(buttons.map((b) => [b, $(b).getBoundingClientRect()]));

function moveButton(f, x, y) {
  const zone = zoneAt(x, y, rects(), f.zone);
  if (zone === f.zone) return;
  if (zone === 'item') {
    uses++;
    flush();
    f.drifting = f.zone === 'drift'; // sliding on to the item does not end a drift
  }
  f.zone = zone;
}
// Share of the ring the thumb moves for full steering, the same to both sides.
const FULL = 0.57;
function moveStick(f, x, y) {
  const radius = base.offsetWidth / 2;
  const travel = stickTravel(x - f.x, f.x, radius * FULL);
  f.value = stickValue(x - f.x, travel);
  const dx = Math.max(-1, Math.min(1, (x - f.x) / travel)) * radius * 0.6; // at the rim: full steering
  const dy = Math.max(-1, Math.min(1, (y - f.y) / radius)) * radius * 0.25;
  knob.style.transform = `translate(${dx}px, ${dy}px)`;
}

function touch(e) {
  const { clientX: x, clientY: y } = e;
  if (x < innerWidth * 0.45) {
    // Phones sometimes swallow the end of a touch. The newest thumb steers, or the
    // lost one would block the stick.
    for (const [id, f] of fingers) if (f.kind === 'stick') fingers.delete(id);
    // The stick appears under the thumb, so nobody has to look for it.
    fingers.set(e.pointerId, { kind: 'stick', x, y, value: 0 });
    base.style.left = `${x}px`;
    base.style.top = `${y}px`;
    $('stick').classList.add('used');
  } else {
    const f = { kind: 'button', zone: null, drifting: false };
    fingers.set(e.pointerId, f);
    moveButton(f, x, y);
  }
  update();
}
$('pad').addEventListener('pointerdown', (e) => { if (!e.target.closest('button, #setup')) touch(e); });
addEventListener('pointermove', (e) => {
  const f = fingers.get(e.pointerId);
  if (!f) return;
  if (f.kind === 'stick') moveStick(f, e.clientX, e.clientY);
  else moveButton(f, e.clientX, e.clientY);
  update();
});
function lift(e) {
  if (e.type === 'pointerup' && joined && body.dataset.view === 'pad' && !e.target.closest?.('button')) enterGame();
  const f = fingers.get(e.pointerId);
  if (!f) return;
  if (e.type === 'pointercancel') send({ t: 'note', what: 'touch' });
  fingers.delete(e.pointerId);
  if (f.kind === 'stick') centreStick();
  update();
}
addEventListener('pointerup', lift);
addEventListener('pointercancel', lift);
addEventListener('contextmenu', (e) => e.preventDefault());

// Repeating the input keeps the connection alive and repairs any lost change.
setInterval(() => {
  if (joined) flush();
  else send({ t: 'hb' });
  // The PC reports every second. After 3 s without a word a new connection is
  // quicker than waiting for the old one to recover.
  const now = performance.now();
  if (ws?.readyState === WebSocket.OPEN && (now - heardAt > 3000 || now - wordAt > 8000)) {
    const dead = ws;
    ws = null;
    dead.close();
    lost(0);
  }
}, 250);

// A hidden page cannot steer: let a computer driver take over until it is back.
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    releaseAll();
    send({ t: 'bye', why: 'page hidden' });
    link.stop();
    ws?.close();
  } else {
    connect();
    if (joined && video) keepAwake();
  }
});
addEventListener('pagehide', () => send({ t: 'bye', why: 'page closed' }));

connect();
