import { COLORS, drawKart } from '/shared/look.js';
import { createTrack } from '/game/track.js';
import { LOOKS } from '/shared/maps.js';
import { CUPS, PER_CUP, TRACKS } from '/game/trackData.js';
import { lapOf } from '/game/kart.js';
import { KARTS } from '/game/karts.js';
import { Race, fillGrid } from '/game/race.js';
import { Championship } from '/game/championship.js';
import { Players } from './players.js';
import { createStage } from './stage.js';
import { REVEAL } from './ceremony.js';
import { SUFFIX, createHud } from './hud.js';
import { drawMap } from './mapCard.js';
import { createSound } from './sound.js';
import { createTv } from './tv.js';
import { createLinks } from './links.js';

const STEP = 1 / 120;
const AWAY_MS = 60_000; // how long a place in the lobby is kept for an absent phone
const $ = (id) => document.getElementById(id);

const tracks = TRACKS.map(createTrack);
const players = new Players({ onGap: (p, ms, own) => gap(p, ms, own) });
const stage = createStage($('screen'), $('hud'));
const hud = createHud($('hud'));
const sound = createSound();

// lobby | race | results | ranking | ceremony. Ranking and ceremony belong to a championship.
let phase = 'lobby';
// kart: the same one for everyone, or null if each player picks their own
const choice = { mode: 'single', map: 0, kart: 0 };
const cupOf = (map) => Math.floor(map / PER_CUP);
const mapsOf = (n) => tracks.slice(n * PER_CUP, (n + 1) * PER_CUP);
const kartFor = (p) => choice.kart ?? p.kart;
let cup = null; // the running Championship; cup.maps are its tracks
let race;
let since = 0; // when this phase began
let time = 0;
const sentStates = new Map(); // player id -> last state sent, as text

// --- Server ---
let ws;
const send = (m) => { if (ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify(m)); };
const tv = createTv({ send, sound, changed: () => showTv() });
const tell = (id, m) => { if (id !== 'kb') send({ t: 'to', id, m }); };
const note = (id, text) => send({ t: 'log', id, text });
const links = createLinks({
  answer: (id, m) => tell(id, m), input: (m) => players.apply(m), alive: (ids) => send({ t: 'seen', ids }), log: note,
});
// Every moment without steering goes to the log, with its cause.
function gap(p, ms, own) {
  if (phase !== 'race' || ms < 400) return;
  const now = performance.now();
  const why = now - Math.min(last, busyAt) < ms + 100 && now - last > 250 || now - busyAt < ms ? 'this PC was busy' : own > ms * 0.7 ? 'the phone stood still' : `Wi-Fi gap${links.open(p.id) ? '' : ', no direct link'}`;
  note(p.id, `no steering for ${(ms / 1000).toFixed(1)} s: ${why}`);
}
function reserve() {
  send({ t: 'reserve', colors: players.list().filter((p) => p.id === 'kb').map((p) => p.color) });
}
function connect() {
  ws = new WebSocket(`ws://${location.host}/ws/host${location.search}`);
  ws.onopen = () => { $('lost').hidden = true; reserve(); };
  ws.onmessage = (e) => receive(JSON.parse(e.data));
  ws.onclose = () => { $('lost').hidden = false; setTimeout(connect, 1000); };
}
function receive(m) {
  if (m.t === 'tv' || m.t === 'tvmsg') {
    tv.receive(m).catch((err) => console.warn('TV:', err.message));
    return;
  }
  if (m.t === 'start') {
    if (m.id === players.leader()) next();
    return;
  }
  if (m.t === 'lobby') {
    if (m.id === players.leader() && exitText() && !menu.open) openLobby();
    return;
  }
  if (m.t === 'set') {
    if (m.id === players.leader()) choose(m);
    return;
  }
  if (m.t === 'rtc') { links.receive(m).catch((err) => console.warn('Direct link:', err.message)); return; }
  players.apply(m);
  if (m.t === 'i') return;
  if (m.t === 'left') links.drop(m.id);
  sentStates.delete(m.id);
  if (phase === 'race') {
    if (m.t === 'gone' || m.t === 'left') race.setHuman(m.id, false);
    if (m.t === 'back') race.setHuman(m.id, true);
  }
  if (m.t === 'join') sound.play('join');
  drawCards();
}

// --- Lobby ---
function drawCards() {
  const list = players.list();
  $('cards').replaceChildren(...Array.from({ length: 4 }, (_, i) => {
    const p = list[i];
    const li = document.createElement('li');
    const name = document.createElement('b');
    const note = document.createElement('span');
    name.textContent = p ? p.name : 'Free place';
    note.textContent = !p ? 'Scan the code to join' : !p.on ? 'Reconnecting…' : `${KARTS[kartFor(p)].name} kart, ${p.id === 'kb' ? 'keyboard' : p.id === players.leader() ? 'starts the race' : 'ready'}`;
    if (p) {
      li.className = p.on ? 'in' : 'in off';
      li.style.setProperty('--c', COLORS[p.color].hex);
    }
    li.append(name, note);
    return li;
  }));
  $('start').disabled = !list.some((p) => p.on);
}
let address = '';
function showTv() {
  $('tv').hidden = !address;
  $('tv').textContent = tv.count ? `Streaming to ${tv.count} TV${tv.count > 1 ? 's' : ''}` : `Show it on a TV: open ${address}/tv in the TV’s browser`;
}
async function showAddresses() {
  const { joins } = await (await fetch('/api/info')).json();
  const pick = (j) => {
    $('url').textContent = j ? j.url.replace('http://', '') : 'No network found. Connect this PC to your Wi-Fi.';
    $('qr').innerHTML = j?.svg ?? '';
    address = j ? j.url.replace('http://', '') : '';
    showTv();
    const rest = joins.filter((o) => o !== j);
    $('others').replaceChildren(...(rest.length ? ['Phone cannot open it? Try', ...rest.map((o) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = o.url.replace('http://', '');
      b.onclick = () => { b.blur(); pick(o); };
      return b;
    })] : []));
  };
  const key = JSON.stringify(joins.map((j) => j.url));
  if (key !== showAddresses.key) { showAddresses.key = key; pick(joins[0]); }
}

// --- What to play ---
const choosing = () => phase === 'lobby' || (phase === 'results' && !cup);
const cards = tracks.map((t, i) => {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'map';
  b.style.background = LOOKS[t.theme];
  const c = document.createElement('canvas');
  drawMap(c, t);
  const name = document.createElement('b');
  name.textContent = t.name;
  b.append(c, name);
  b.onclick = () => { b.blur(); choose({ map: i }); };
  $('maps').append(b);
  return b;
});
const cupButtons = CUPS.map((name, n) => {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = name;
  b.onclick = () => { b.blur(); choose({ map: n * PER_CUP + (choice.map % PER_CUP) }); };
  $('cups').append(b);
  return b;
});
for (const b of $('modes').children) b.onclick = () => { b.blur(); choose({ mode: b.dataset.mode }); };
const kartButtons = [...KARTS.keys(), null].map((kart) => {
  const b = document.createElement('button');
  b.type = 'button';
  const name = document.createElement('b');
  name.textContent = kart === null ? 'Each picks their own' : KARTS[kart].name;
  if (kart !== null) { const c = document.createElement('canvas'); drawKart(c, kart, COLORS[kart * 2 % 8].hex); b.append(c); }
  b.append(name);
  b.onclick = () => { b.blur(); chooseKart(kart); };
  $('karts').append(b);
  return { b, kart };
});
// Can also be changed between the races of a championship.
function chooseKart(kart) {
  if (phase === 'race' || phase === 'ceremony') return;
  choice.kart = kart;
  showChoice();
  drawCards();
  if (kart !== null) rev(kart);
}
function choose({ mode = choice.mode, map = choice.map, kart }) {
  if (kart !== undefined) chooseKart(kart);
  if (!choosing() || !tracks[map]) return;
  Object.assign(choice, { mode, map });
  showChoice();
  if (phase === 'lobby' && shown() !== race?.track) { load(shown(), fillGrid([])); prepare(); }
}
// The track behind the lobby: the chosen one, or the first of the championship.
const shown = () => (choice.mode === 'cup' ? mapsOf(cupOf(choice.map))[0] : tracks[choice.map]);
function showChoice() {
  const all = choice.mode === 'cup';
  for (const b of $('modes').children) b.setAttribute('aria-pressed', b.dataset.mode === choice.mode);
  $('maps').classList.toggle('all', all);
  const n = cupOf(choice.map);
  cupButtons.forEach((b, i) => b.setAttribute('aria-pressed', i === n));
  cards.forEach((b, i) => { b.hidden = cupOf(i) !== n; b.setAttribute('aria-pressed', all || i === choice.map); });
  for (const { b, kart } of kartButtons) b.setAttribute('aria-pressed', kart === choice.kart);
  $('modeNote').textContent = all ? `The 4 maps of the ${CUPS[n]} in a row, 3 laps each. Points after every race, then the winner ceremony.` : 'One race, 3 laps.';
  $('start').textContent = all ? 'Start championship' : 'Start race';
}

// The other worlds of the chosen cup are built while everyone is in the lobby, one
// at a time; those of the other cups are given up, because each takes much memory.
let preparing = 0;
function prepare() {
  clearTimeout(preparing);
  const maps = mapsOf(cupOf(choice.map));
  const step = (i) => {
    if (i >= maps.length || phase !== 'lobby') return;
    if (i === 0) stage.keep(maps);
    stage.prepare(maps[i]);
    preparing = setTimeout(step, 700, i + 1);
  };
  preparing = setTimeout(step, 900, 0);
}

function setPhase(next) {
  phase = next;
  since = time;
  document.body.dataset.phase = next;
}
function load(track, entrants) {
  race = new Race({ track, entrants });
  hud.clear();
  stage.load(race);
  sound.map(track.theme);
}
function openLobby() {
  cup = null;
  setPhase('lobby');
  load(shown(), fillGrid([])); // computer drivers race in the background
  sound.music(true);
  drawCards();
  showChoice();
  prepare();
}

const people = (all) => players.list().filter((p) => all || p.on).map((p) => ({ id: p.id, name: p.name, color: p.color, kart: kartFor(p), human: true }));
function startRace() {
  const humans = people(!!cup);
  if (!humans.length) return;
  document.activeElement?.blur();
  players.clearPresses();
  if (cup) {
    cup.update(humans);
    load(cup.maps[cup.round], cup.entrants());
    // Someone whose phone is away keeps the seat; the computer drives until it is back.
    for (const p of players.list()) if (!p.on) race.setHuman(p.id, false);
  } else load(tracks[choice.map], fillGrid(humans));
  setPhase('race');
  sound.music(false);
}

// The big button of the first player and Enter: whatever comes next.
const WAIT = { lobby: 0, results: 3.6, ranking: 3, ceremony: REVEAL[0] + 4 };
// Everyone in the race has lost the phone, but someone else is there: do not make them wait.
const abandoned = () => phase === 'race' && !race.karts.some((k) => k.human);
function next() {
  if (abandoned() && !menu.open) return openLobby();
  if (menu.open || phase === 'race' || time - since < WAIT[phase]) return;
  if (phase === 'lobby') {
    if (!people().length) return;
    if (choice.mode === 'cup') { const maps = mapsOf(cupOf(choice.map)); cup = Object.assign(new Championship(people(), maps.length), { maps }); }
    startRace();
  } else if (phase === 'ceremony') openLobby();
  else if (!cup) startRace();
  else if (phase === 'results') {
    setPhase('ranking');
    points = -1;
  } else if (cup.over) {
    setPhase('ceremony');
    hud.clear();
    stage.startCeremony(cup.ranking(), time);
    sound.music(false);
    sound.ambience(false);
  } else startRace();
}
let points = -1; // last tick of the points being counted
const buttonText = () => {
  if (phase === 'race') return cup ? 'End championship' : 'Stop this race';
  if (phase === 'lobby') return choice.mode === 'cup' ? 'Start championship' : 'Start race';
  if (phase === 'ceremony') return 'Back to lobby';
  if (!cup) return 'Race again';
  if (phase === 'results') return 'Show ranking';
  return cup.over ? 'Winner ceremony' : `Race ${cup.round + 1}: ${cup.maps[cup.round].name}`;
};

// The second button of the first player: out of here, between two races.
const exitText = () => {
  if (!['results', 'ranking'].includes(phase) || time - since < WAIT[phase]) return '';
  return cup && !cup.over ? 'End championship' : 'Back to lobby';
};

// --- What the phones show ---
const place = (i) => `${i + 1}${SUFFIX[i]}`;
function phoneText(k, order, leader) {
  if (phase === 'race') {
    if (!k) return 'You are in the next race';
    if (race.phase === 'countdown') return cup ? `Race ${cup.round + 1} of ${cup.rounds}: get ready` : 'Get ready';
    const at = order.indexOf(k);
    return k.finished ? `Finished ${place(at)}` : `${place(at)} place, lap ${Math.max(1, Math.min(race.laps, lapOf(k, race.track)))}/${race.laps}`;
  }
  return leader ? `Waiting for ${leader}` : 'Waiting for the start';
}
function updatePhones() {
  const leader = players.leader();
  const leaderName = players.list().find((p) => p.id === leader)?.name;
  const order = race.standings();
  const table = cup && (phase === 'ranking' || phase === 'ceremony') ? cup.ranking() : null;
  const ready = abandoned() || (phase !== 'race' && time - since >= WAIT[phase]);
  const between = phase === 'lobby' || phase === 'results' || phase === 'ranking';
  for (const p of players.list()) {
    if (!p.on || p.id === 'kb') continue;
    const k = phase === 'race' || phase === 'results' ? race.kart(p.id) : null;
    const lead = p.id === leader;
    const m = { t: 's', racing: phase === 'race' && !!k && !k.finished, info: phoneText(k, order, lead ? '' : leaderName) };
    if (table) {
      const at = table.findIndex((d) => d.id === p.id);
      if (at >= 0) m.info = phase === 'ceremony' && time - since > REVEAL[0] + 1 && at === 0 ? 'You are the champion!' : `${place(at)} in the championship, ${table[at].points} points`;
      if (phase === 'ceremony' && time - since <= REVEAL[0] + 1) m.info = 'Watch the winner ceremony';
    } else if (phase === 'results' && k) m.info = `You finished ${place(order.indexOf(k))}`;
    else if (phase === 'lobby' && lead) m.info = 'You choose and start';
    if (lead && ready) m.go = buttonText();
    if (lead && exitText()) { m.exit = exitText(); m.sure = !!cup && !cup.over; }
    // The main player sets the kart; the others only see it, unless each picks their own.
    if (between && (lead || choice.kart === null)) m.kart = kartFor(p);
    if (between && lead) m.forAll = choice.kart !== null;
    if (between && !lead && choice.kart !== null && phase === 'lobby') m.info += ` · ${KARTS[choice.kart].name} karts`;
    if (!lead && (phase !== 'race' || abandoned())) m.take = true;
    if (lead && choosing()) m.set = { ...choice };
    if (m.racing) Object.assign(m, { item: k.item, roll: k.roulette > 0 });
    const text = JSON.stringify(m);
    if (sentStates.get(p.id) === text) continue;
    sentStates.set(p.id, text);
    tell(p.id, m);
  }
}

// --- Race events: sound, sparks, vibration ---
const TURBO_TEXT = { start: 'ROCKET START!', mini: 'MINI-TURBO!', jump: 'JUMP BOOST!', pad: 'BOOST!', bounce: 'BOING!', lift: 'WHOOSH!', gap: 'RIGHT THROUGH!', cannon: 'KABOOM!', warp: 'WARP!', gold: 'GOLDEN BALE!' };
const MODE_TEXT = { ram: 'RAMMING MODE!', monster: 'MONSTER TRUCK!', ride: 'ROCKET RIDE!' };
const BUZZ = { hit: [180, 60, 180], turbo: [40], block: [60], bump: [35], boing: [60], smash: [40], pickup: [25], go: [90], finish: [80, 60, 80, 60, 200] };
function react(events) {
  const quiet = phase !== 'race'; // karts keep driving behind the other pages
  for (const e of events) {
    const k = e.id && race.kart(e.id);
    if (k && (e.type === 'hit' || e.type === 'block')) {
      stage.effects.burst(k.x, k.y + 1, k.z, { n: 26, colors: e.type === 'hit' ? ['#ffd83a', '#ffffff', '#ff8a1f'] : ['#8fd6ff', '#ffffff'], size: 0.5, spread: 8, up: 7, life: 0.7 });
    }
    if (k && e.type === 'pickup') stage.effects.burst(k.x, k.y + 1.4, k.z, { n: 16, colors: ['#ff5a5a', '#ffd83a', '#5fe07a', '#4aa8ff'], size: 0.45, spread: 6, up: 5, life: 0.5 });
    if (e.type === 'burnout' && k?.isPlayer && (phase === 'race' || phase === 'results')) sound.play('burnout');
    if (e.type === 'warp') {
      for (const p of [e.from, e.to]) stage.effects.burst(p.x, p.y + 1.5, p.z, { n: 30, colors: ['#8affff', '#c05aff', '#ffffff'], size: 0.5, spread: 8, up: 6, life: 0.7, gravity: 0 });
      continue;
    }
    if (e.type === 'smash') stage.effects.burst(e.x, e.y + 1, e.z, { n: 34, colors: ['#f4d068', '#c8983a', '#ffe9a0'], size: 0.4, spread: 7, up: 6, life: 0.9 });
    if (e.type === 'turbo' && e.kind === 'cannon') stage.effects.burst(k.x, k.y + 3, k.z, { n: 40, colors: ['#ffffff', '#d8d8e4', '#ffb03a'], size: 1, spread: 9, up: 4, life: 1, gravity: -1, grow: 1 });
    if (e.type === 'thud' || e.type === 'horn') {
      if (e.type === 'thud') stage.effects.burst(e.x, e.y + 0.3, e.z, { n: 24, colors: ['#ffffff', ...stage.dust], size: 0.7, spread: 8, up: 2.5, life: 0.6, gravity: 2 });
      // Heard by players who are close
      if (!quiet && race.karts.some((o) => o.isPlayer && Math.hypot(o.x - e.x, o.z - e.z) < (e.type === 'horn' ? 90 : 55))) sound.play(e.type === 'horn' ? (e.m.look === 'dragon' ? 'gong' : 'horn') : e.m.look === 'thunder' ? 'thunder' : 'thud');
      continue;
    }
    if (quiet || e.type === 'burnout') continue;
    if (e.type === 'done') {
      if (cup) cup.score(race.standings());
      setPhase('results');
      sound.music(true);
      continue;
    }
    if (e.type === 'count' || e.type === 'go') {
      sound.play(e.type);
      if (e.type === 'go') {
        sound.music(true);
        for (const p of race.karts.filter((o) => o.human)) { hud.say(p.id, 'GO!', time, undefined, 0.8, true); tell(p.id, { t: 'buzz', p: BUZZ.go }); }
      }
      continue;
    }
    if (!k?.isPlayer) continue;
    if (k.human && BUZZ[e.type]) tell(k.id, { t: 'buzz', p: BUZZ[e.type] });
    if (e.type === 'lap') {
      const last = e.lap === race.laps;
      hud.say(k.id, last ? 'FINAL LAP!' : `LAP ${e.lap}`, time);
      sound.play(last ? 'final' : 'lap');
      if (last) sound.music(true, true);
    } else if (e.type === 'finish') {
      stage.effects.burst(k.x, k.y + 4, k.z, { n: 90, colors: COLORS.map((c) => c.hex), size: 0.4, spread: 12, up: 9, life: 2, gravity: 7 });
      sound.play('finish');
    } else if (e.type === 'turbo') {
      // Every boost says where it came from
      hud.say(k.id, TURBO_TEXT[e.kind], time, ['#d8f6ff', '#4fb4ff'], ['pad', 'bounce'].includes(e.kind) ? 0.55 : 0.9);
      sound.play({ pad: 'pad', bounce: 'boing', lift: 'lift', gap: 'gap', cannon: 'cannon', warp: 'warp', gold: 'gap' }[e.kind] ?? 'turbo');
    } else if (e.type === 'use') {
      if (MODE_TEXT[e.item]) hud.say(k.id, MODE_TEXT[e.item], time, undefined, 1.1);
      sound.play(e.item);
    } else if (e.type === 'hit') {
      if (e.how === 'crush') hud.say(k.id, 'SQUASHED!', time, ['#ffd0c8', '#ff5a4a'], 1.1);
      sound.play(e.how === 'crush' ? 'crush' : 'hit');
    } else sound.play(e.type);
  }
}

// --- Menu and keyboard ---
const menu = $('menu');
function openMenu() {
  menu.querySelector('h2').textContent = phase === 'race' ? 'Paused' : 'Menu';
  $('toLobby').textContent = cup ? 'End championship' : 'Back to lobby';
  $('toLobby').hidden = phase === 'lobby';
  showSound();
  document.body.classList.add('menu');
  menu.showModal();
}
menu.addEventListener('close', () => document.body.classList.remove('menu'));
$('resume').onclick = () => menu.close();
$('toLobby').onclick = () => { menu.close(); openLobby(); };
function showSound() {
  for (const e of document.querySelectorAll('[data-sound]')) e.textContent = soundText(e.dataset.sound);
}
const soundText = (what) => `${what === 'music' ? 'Music' : 'Engine sound'}: ${sound.setting(what)}`;
let toastTimer = 0;
function changeSound(what) {
  sound.cycle(what);
  showSound();
  $('toast').textContent = soundText(what);
  $('toast').classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('toast').classList.remove('on'), 1800);
  if (what === 'engine') rev(choice.kart ?? 0);
}
for (const what of ['music', 'engine']) $(what).onclick = () => changeSound(what);
showSound();
// Lets everyone hear an engine while no race is running.
let revving = null;
function rev(kart) { revving = { kart, from: performance.now() }; }
function revved() {
  const t = revving ? (performance.now() - revving.from) / 1000 : 9;
  if (t > 1.7) return null;
  return [{ kart: revving.kart, speed: 40 * Math.sin(Math.min(1, t / 1.6) * Math.PI) ** 0.7, boost: 0, ride: 0, monster: 0 }];
}
$('quit').onclick = () => window.close();
$('start').onclick = next;

const DRIVE = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'KeyX'];
addEventListener('keydown', (e) => {
  if (menu.open) {
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.code];
    if (step) {
      const all = [...menu.querySelectorAll('button:not([hidden])')];
      all[(all.indexOf(document.activeElement) + step + all.length) % all.length].focus();
    }
    return;
  }
  if (phase === 'lobby' && e.code.startsWith('Arrow')) {
    const n = tracks.length; const far = choice.mode === 'cup' ? PER_CUP : 1; // cups or maps
    if (e.code === 'ArrowUp' || e.code === 'ArrowDown') choose({ mode: choice.mode === 'cup' ? 'single' : 'cup' });
    else choose({ map: (choice.map + (e.code === 'ArrowRight' ? far : n - far)) % n });
    e.preventDefault();
    return;
  }
  if (DRIVE.includes(e.code)) { players.key(e.code, true); e.preventDefault(); return; }
  if (e.repeat) return;
  if (e.code === 'Escape') { openMenu(); e.preventDefault(); }
  else if (e.code === 'Enter' && document.activeElement?.tagName !== 'BUTTON') next();
  else if (e.code === 'KeyM') changeSound('music');
  else if (e.code === 'KeyN') changeSound('engine');
  else if (/^Digit[1-4]$/.test(e.code) && phase !== 'race') {
    const n = Number(e.code.at(-1)) - 1;
    // While each picks their own, 1 to 3 are the keyboard player's kart.
    if (choice.kart === null && n < 3 && players.list().some((p) => p.id === 'kb')) { players.apply({ t: 'kart', id: 'kb', kart: n }); drawCards(); rev(n); } else chooseKart(n < 3 ? n : null);
  }
  else if (e.code === 'KeyK' && phase !== 'race') {
    players.setKeyboard(!players.list().some((p) => p.id === 'kb'));
    reserve();
    drawCards();
  }
});
addEventListener('keyup', (e) => players.key(e.code, false));
addEventListener('blur', () => players.keys.clear());

// --- Main loop ---
let last = performance.now();
let owed = 0;
let busyAt = -1e9; // the last time a frame took very long
const drifting = new Map();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.max(0, Math.min(0.1, (now - last) / 1000)); // the first frame can lie before the start
  if (now - last > 250) busyAt = now;
  last = now;
  const paused = menu.open && phase === 'race';
  if (!paused) {
    time += dt;
    owed += dt;
  }
  if (phase === 'ceremony') owed = 0;
  if (owed >= STEP) {
    for (const k of race.karts) k.lost = k.isPlayer && phase !== 'lobby' && players.silent(k.id);
    const inputs = new Map(phase === 'lobby' ? [] : players.list().map((p) => [p.id, players.input(p.id)]));
    const none = { steer: 0, gas: false, brake: false, drift: false, use: false };
    while (owed >= STEP) {
      race.step(STEP, (id) => inputs.get(id) ?? none);
      for (const i of inputs.values()) i.use = false; // one press, one item
      owed -= STEP;
    }
    react(race.drainEvents());
  }

  const first = players.list().find((p) => p.id === players.leader());
  const hint = first ? `${first.name}: TAP THE YELLOW BUTTON` : 'PRESS ENTER';
  let watched = [];
  if (phase === 'ceremony') {
    stage.renderCeremony(dt, time, (name) => {
      sound.play(name);
      if (name === 'fanfare') { ceremonyMusicAt = time + 2.4; tell(cup.ranking()[0].id, { t: 'buzz', p: BUZZ.finish }); }
    });
    if (time > ceremonyMusicAt) { ceremonyMusicAt = Infinity; sound.music(true); }
    hud.draw({ race, views: [], time, hint, page: { kind: 'ceremony', rows: cup.ranking(), since: time - since, reveal: REVEAL } });
  } else {
    watched = phase === 'lobby' ? [] : race.karts.filter((k) => k.isPlayer);
    for (const k of watched) {
      if (k.drift && !drifting.get(k.id)) sound.play('hop');
      drifting.set(k.id, k.drift);
    }
    const views = stage.render(race, watched, owed / STEP, paused ? 0 : dt, time, !paused);
    if (phase === 'lobby') {
      if (race.phase === 'done') load(race.track, fillGrid([]));
    } else hud.draw({ race, views, time, hint, page: page(), title: cup ? [race.track.name.toUpperCase(), `RACE ${cup.round + 1} OF ${cup.rounds}`] : [race.track.name.toUpperCase()] });
  }
  const running = phase === 'race' && !paused;
  const demo = running ? null : revved();
  sound.engines(demo ?? watched, !running && !demo);
  updatePhones();
}
let ceremonyMusicAt = Infinity;
function page() {
  const shown = time - since;
  if (phase === 'results' && shown > 3.6) return { kind: 'results' };
  if (phase !== 'ranking') return { kind: 'race' };
  const tick = Math.floor((shown - 0.7) * 14);
  if (shown > 0.7 && shown < 1.8 && tick !== points) { points = tick; sound.play('points'); }
  const title = cup.over ? 'FINAL RANKING' : `AFTER RACE ${cup.round} OF ${cup.rounds}`;
  return { kind: 'ranking', rows: cup.ranking(), since: shown, title };
}

setInterval(() => {
  if (phase === 'race' || cup) return; // nobody loses a seat during a championship
  for (const id of players.expired(AWAY_MS)) { send({ t: 'drop', id }); players.apply({ t: 'left', id }); drawCards(); }
  showAddresses().catch(() => {});
}, 5000);

showAddresses().catch(() => {});
openLobby();
connect();
requestAnimationFrame(frame);


// For automated tests of the app.
window.game = {
  get race() { return race; }, get phase() { return phase; }, get cup() { return cup; }, choice, players, stage, sound, tv, next, choose, openLobby, tracks,
};
