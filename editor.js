/* =========================================================================
   POLDO HD — Editor di livelli
   Disegna con la stessa grafica del gioco (API esposta da game.js in modalità
   editor) e salva i livelli in livelli_custom.js, letto da index.html.
   ========================================================================= */
(() => {
'use strict';

const api = window.PoldoEditorAPI;
if (!api) { alert('game.js non ha caricato l\'API dell\'editor.'); return; }
const W = api.W, H = api.H;
const ctx = api.context;
const canvas = document.getElementById('game');
const $ = id => document.getElementById(id);

const STORE_KEY = 'poldo-editor-v1';
const PLAYER_W = 44, PLAYER_H = 56, ENEMY_W = 46, ENEMY_H = 34, ROCKET_W = 38;
const JUMP_RISE = 105;     // dislivello superabile con un salto (Poldo un po' appesantito)
const JUMP_GAP = 120;      // vuoto orizzontale superabile con un salto
const FALL_MAX = api.FALL_DAMAGE;

const FOOD_TYPES = [
  ['apple', 'Mela'], ['cake', 'Torta'], ['fish', 'Pesce'], ['cheese', 'Formaggio'],
  ['donut', 'Ciambella'], ['chicken', 'Pollo'], ['croissant', 'Cornetto'], ['carrot', 'Carota']
];
const ENEMY_TYPES = {
  rat:       { label: 'Topo',      float: false, speed: 1.3 },
  snail:     { label: 'Lumaca',    float: false, speed: .9 },
  ghost:     { label: 'Fantasma',  float: true,  speed: 1.1 },
  fire:      { label: 'Fuocherello', float: true, speed: 1.6 },
  bee:       { label: 'Ape',       float: true,  speed: 1.7 },
  butterfly: { label: 'Farfalla',  float: true,  speed: 1.5 }
};
const KIND_LABEL = {
  platform: 'Piattaforma', ladder: 'Scala', food: 'Cibo', enemy: 'Nemico',
  start: 'Partenza', door: 'Porta', scene: 'Vigile e maggiolone', wife: 'Moglie',
  spikes: 'Punte', flame: 'Fiamma', rocket: 'Razzo', stalactite: 'Stalattite'
};
const PALETTE_KEYS = [
  ['sky0', 'cielo alto'], ['sky1', 'cielo basso'], ['far', 'colline lontane'],
  ['mid', 'colline medie'], ['near', 'colline vicine'], ['top', 'ripiano sopra'],
  ['side', 'ripiano sotto'], ['line', 'righe ripiano'], ['ladder', 'scale']
];

/* ---------- Conversione tra formato del gioco e modello dell'editor ---------- */
const r1 = v => Math.round(v * 100) / 100;
const ri = v => Math.round(v);

function fromGame(src) {
  const lv = api.normalizeLevel(src);
  return {
    name: lv.name, tip: lv.tip, theme: lv.theme, after: lv.after,
    palette: JSON.parse(JSON.stringify(lv.palette)),
    platforms: lv.platforms.map(([x, y, w, h]) => ({ x, y, w, h })),
    ladders: lv.ladders.map(([x, y, w, h]) => ({ x, y, w, h })),
    foods: lv.foods.map(([x, y, type]) => ({ x, y, type })),
    enemies: lv.enemies.map(e => ({
      type: e.type, x: e.x, min: e.min, max: e.max, speed: e.speed,
      float: !!e.float, y: e.float ? (e.baseY ?? e.y) : e.y
    })),
    hazards: lv.hazards.map(h => {
      if (h[0] === 'rocket') return { type: 'rocket', x: h[1], y: h[2], min: h[3], max: h[4], speed: h[5] };
      if (h[0] === 'stalactite') return { type: 'stalactite', x: h[1], y: h[2], w: h[3] ?? 24, h: h[4] ?? 34 };
      return { type: h[0], x: h[1], y: h[2], w: h[3] ?? 40 };
    }),
    start: { x: lv.start[0], y: lv.start[1] },
    door: { x: lv.door[0], y: lv.door[1], w: lv.door[2], h: lv.door[3] },
    scene: lv.scene ? { ...lv.scene } : null,
    wife: lv.wife ? { ...lv.wife } : null,
    mirror: lv.mirror !== false,
    hardExtra: lv.hardExtra || []
  };
}

function toGame(m) {
  const out = {
    name: m.name, tip: m.tip, theme: m.theme, after: m.after,
    palette: m.palette,
    platforms: m.platforms.map(p => [ri(p.x), ri(p.y), ri(p.w), ri(p.h)]),
    ladders: m.ladders.map(l => [ri(l.x), ri(l.y), ri(l.w), ri(l.h)]),
    foods: m.foods.map(f => [ri(f.x), ri(f.y), f.type]),
    enemies: m.enemies.map(e => {
      const o = { x: ri(e.x), y: ri(e.y), min: ri(e.min), max: ri(e.max), type: e.type, speed: r1(e.speed) };
      if (e.float) { o.float = true; o.baseY = ri(e.y); }
      return o;
    }),
    hazards: m.hazards.map(h => {
      if (h.type === 'rocket') return ['rocket', ri(h.x), ri(h.y), ri(h.min), ri(h.max), r1(h.speed)];
      if (h.type === 'stalactite') return ['stalactite', ri(h.x), ri(h.y), ri(h.w), ri(h.h)];
      return [h.type, ri(h.x), ri(h.y), ri(h.w)];
    }),
    start: [ri(m.start.x), ri(m.start.y)],
    door: [ri(m.door.x), ri(m.door.y), ri(m.door.w), ri(m.door.h)],
    hardExtra: m.hardExtra || []
  };
  if (m.mirror === false) out.mirror = false;
  if (m.scene) out.scene = { signX: ri(m.scene.signX), carX: ri(m.scene.carX), vigileX: ri(m.scene.vigileX) };
  if (m.wife) out.wife = { x: ri(m.wife.x), y: ri(m.wife.y), w: ri(m.wife.w), h: ri(m.wife.h),
    min: ri(m.wife.min), max: ri(m.wife.max), speed: r1(m.wife.speed) };
  return out;
}

function blankLevel() {
  const garden = api.baseLevels.find(l => l.theme === 'garden');
  return fromGame({
    name: 'Nuovo livello', tip: 'Raccogli tutto e raggiungi la porta!', theme: 'garden', after: 3,
    palette: garden.palette,
    platforms: [[0, 660, 1280, 60], [420, 520, 260, 24]],
    ladders: [[450, 520, 24, 140]],
    foods: [[550, 480, 'apple'], [800, 620, 'cake']],
    enemies: [], hazards: [],
    start: [90, 604], door: [1195, 580, 62, 80]
  });
}

/* ---------- Stato ---------- */
let levels = [];
let cur = 0;
let tool = 'select';
let sel = null;            // { kind, obj }
let hover = null;
let drag = null;
let undoStack = [], redoStack = [];
let mouse = { x: 0, y: 0, inside: false };

const M = () => levels[cur];

function loadState() {
  let stored = null;
  try { stored = JSON.parse(localStorage.getItem(STORE_KEY) || 'null'); } catch (e) { stored = null; }
  if (stored && Array.isArray(stored.levels) && stored.levels.length) {
    levels = stored.levels.map(fromGame);
    cur = Math.min(stored.cur || 0, levels.length - 1);
    return;
  }
  const project = window.__POLDO_CUSTOM_LEVELS__;
  if (Array.isArray(project) && project.length) levels = project.map(fromGame);
  else levels = [blankLevel()];
  cur = 0;
}

let saveTimer = 0;
function saveState() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try { localStorage.setItem(STORE_KEY, JSON.stringify({ levels: levels.map(toGame), cur })); } catch (e) { /* spazio pieno o file:// bloccato */ }
  }, 250);
}

/* ---------- Annulla / ripeti (per il livello corrente) ---------- */
function snapshot() {
  undoStack.push(JSON.stringify(M()));
  if (undoStack.length > 150) undoStack.shift();
  redoStack = [];
  updateUndoButtons();
}
function restore(json) {
  levels[cur] = JSON.parse(json);
  sel = null;
  changed(true);
}
function undo() {
  if (!undoStack.length) return;
  redoStack.push(JSON.stringify(M()));
  restore(undoStack.pop());
}
function redo() {
  if (!redoStack.length) return;
  undoStack.push(JSON.stringify(M()));
  restore(redoStack.pop());
}
function updateUndoButtons() {
  $('undoBtn').disabled = !undoStack.length;
  $('redoBtn').disabled = !redoStack.length;
}

/* Ogni modifica: aggiorna l'anteprima del gioco, i controlli, il salvataggio. */
function changed(full = false) {
  api.setLevel(toGame(M()));
  runChecks();
  saveState();
  if (full) { refreshLevelPanel(); refreshLevelList(); }
  refreshSelPanel();
  updateUndoButtons();
}

/* ---------- Geometria degli oggetti ---------- */
function rectOf(kind, o) {
  switch (kind) {
    case 'platform': case 'ladder': case 'door': case 'wife': return { x: o.x, y: o.y, w: o.w, h: o.h };
    case 'food': return { x: o.x - 18, y: o.y - 18, w: 36, h: 36 };
    case 'enemy': return { x: o.x, y: o.y, w: ENEMY_W, h: ENEMY_H };
    case 'start': return { x: o.x, y: o.y, w: PLAYER_W, h: PLAYER_H };
    case 'scene': {
      const a = Math.min(o.signX, o.carX, o.vigileX), b = Math.max(o.signX + 30, o.carX + 140, o.vigileX + 105);
      return { x: a, y: 470, w: b - a, h: 190 };
    }
    case 'spikes': return { x: o.x, y: o.y - 18, w: o.w, h: 18 };
    case 'flame': return { x: o.x, y: o.y - 38, w: o.w, h: 38 };
    case 'stalactite': return { x: o.x, y: o.y, w: o.w, h: o.h };
    case 'rocket': return { x: o.x, y: o.y, w: ROCKET_W, h: 16 };
  }
  return { x: 0, y: 0, w: 0, h: 0 };
}
const kindOf = (group, o) => group === 'hazards' ? o.type : group;
const inRect = (px, py, r, pad = 0) => px >= r.x - pad && px <= r.x + r.w + pad && py >= r.y - pad && py <= r.y + r.h + pad;

/* Tutti gli oggetti selezionabili, dal più "in alto" al più "in basso". */
function allItems() {
  const m = M(), list = [];
  list.push({ kind: 'start', obj: m.start });
  list.push({ kind: 'door', obj: m.door });
  if (m.wife) list.push({ kind: 'wife', obj: m.wife });
  m.enemies.forEach(o => list.push({ kind: 'enemy', obj: o }));
  m.foods.forEach(o => list.push({ kind: 'food', obj: o }));
  m.hazards.forEach(o => list.push({ kind: o.type, obj: o }));
  if (m.scene) list.push({ kind: 'scene', obj: m.scene });
  m.ladders.forEach(o => list.push({ kind: 'ladder', obj: o }));
  // Piattaforme: prima le più piccole, così il pavimento non "copre" i ripiani.
  [...m.platforms].sort((a, b) => a.w * a.h - b.w * b.h).forEach(o => list.push({ kind: 'platform', obj: o }));
  return list;
}

function handlesOf(item) {
  const { kind, obj: o } = item, r = rectOf(kind, o), hs = [];
  const cy = r.y + r.h / 2;
  if (kind === 'platform') {
    hs.push({ name: 'l', x: r.x, y: cy }, { name: 'r', x: r.x + r.w, y: cy }, { name: 'b', x: r.x + r.w / 2, y: r.y + r.h });
  } else if (kind === 'ladder') {
    hs.push({ name: 't', x: r.x + r.w / 2, y: r.y }, { name: 'b', x: r.x + r.w / 2, y: r.y + r.h });
  } else if (kind === 'spikes' || kind === 'flame') {
    hs.push({ name: 'r', x: r.x + r.w, y: cy });
  } else if (kind === 'stalactite') {
    hs.push({ name: 'r', x: r.x + r.w, y: r.y + 4 }, { name: 'b', x: r.x + r.w / 2, y: r.y + r.h });
  } else if (kind === 'enemy') {
    hs.push({ name: 'min', x: o.min, y: cy }, { name: 'max', x: o.max + ENEMY_W, y: cy });
  } else if (kind === 'rocket') {
    hs.push({ name: 'min', x: o.min, y: cy }, { name: 'max', x: o.max + ROCKET_W, y: cy });
  } else if (kind === 'wife') {
    hs.push({ name: 'min', x: o.min, y: cy }, { name: 'max', x: o.max + o.w, y: cy });
  }
  return hs;
}

function hitTest(px, py) {
  if (sel) {
    for (const h of handlesOf(sel)) {
      if (Math.abs(px - h.x) <= 8 && Math.abs(py - h.y) <= 8) return { item: sel, handle: h.name };
    }
  }
  for (const it of allItems()) {
    const pad = it.kind === 'ladder' ? 6 : 2;
    if (inRect(px, py, rectOf(it.kind, it.obj), pad)) return { item: it, handle: null };
  }
  return null;
}

/* ---------- Aggancio a griglia e ripiani ---------- */
const gridStep = () => +$('gridSize').value || 1;
function snap(v, free) { if (free) return Math.round(v); const g = gridStep(); return Math.round(v / g) * g; }

/* Ripiano sotto (o vicino a) un punto: restituisce il ripiano col bordo superiore
   più vicino a "y" fra quelli che coprono la x data. */
function platformNear(cx, y, maxDist = 60, edge = 'top') {
  let best = null, bestD = Infinity;
  for (const p of M().platforms) {
    if (cx < p.x || cx > p.x + p.w) continue;
    const ey = edge === 'top' ? p.y : p.y + p.h;
    const d = Math.abs(ey - y);
    if (d < bestD && d <= maxDist) { bestD = d; best = p; }
  }
  return best;
}
function platformBelow(cx, y) {
  let best = null;
  for (const p of M().platforms) {
    if (cx < p.x || cx > p.x + p.w || p.y <= y + 8) continue;
    if (!best || p.y < best.y) best = p;
  }
  return best;
}

/* Appoggia l'oggetto sul ripiano più vicino, se "Aggancia" è attivo. */
function magnetize(kind, o) {
  if (!$('magnet').checked) return;
  const r = rectOf(kind, o), cx = r.x + r.w / 2;
  const feetOf = {
    food: [o.y + 40, v => { o.y = v - 40; }],
    enemy: o.float ? null : [o.y + 30, v => { o.y = v - 30; }],
    spikes: [o.y, v => { o.y = v; }],
    flame: [o.y, v => { o.y = v; }],
    start: [o.y + PLAYER_H, v => { o.y = v - PLAYER_H; }],
    door: [o.y + o.h, v => { o.y = v - o.h; }],
    wife: [o.y + o.h, v => { o.y = v - o.h; }]
  }[kind];
  if (feetOf) {
    const p = platformNear(cx, feetOf[0], 70);
    if (p) feetOf[1](p.y);
  } else if (kind === 'stalactite') {
    const p = platformNear(cx, o.y, 50, 'bottom');
    if (p) o.y = p.y + p.h;
  } else if (kind === 'ladder') {
    const top = platformNear(cx, o.y, 40);
    if (top) {
      o.y = top.y;
      const below = platformBelow(cx, top.y);
      if (below) o.h = below.y - top.y;
    }
  }
}

/* ---------- Spostamento e maniglie ---------- */
function applyMove(kind, o, orig, dx, dy, free) {
  const r0 = rectOf(kind, orig);
  const nx = snap(r0.x + dx, free) - r0.x;
  const ny = snap(r0.y + dy, free) - r0.y;
  switch (kind) {
    case 'scene':
      o.signX = orig.signX + nx; o.carX = orig.carX + nx; o.vigileX = orig.vigileX + nx;
      return;
    case 'enemy':
      o.x = orig.x + nx; o.min = orig.min + nx; o.max = orig.max + nx; o.y = orig.y + ny;
      break;
    case 'rocket':
      o.x = orig.x + nx; o.min = orig.min + nx; o.max = orig.max + nx; o.y = orig.y + ny;
      break;
    case 'wife':
      o.x = orig.x + nx; o.min = orig.min + nx; o.max = orig.max + nx; o.y = orig.y + ny;
      break;
    default:
      o.x = orig.x + nx; o.y = orig.y + ny;
  }
  if (kind === 'ladder') o.h = orig.h;
  if (!free) magnetize(kind, o);
}

function applyHandle(kind, o, orig, handle, px, py, free) {
  const sx = snap(px, free), sy = snap(py, free);
  if (kind === 'platform') {
    if (handle === 'r') o.w = Math.max(20, sx - o.x);
    if (handle === 'l') { const right = orig.x + orig.w; o.x = Math.min(sx, right - 20); o.w = right - o.x; }
    if (handle === 'b') o.h = Math.max(10, sy - o.y);
  } else if (kind === 'ladder') {
    const cx = o.x + o.w / 2;
    if (handle === 'b') {
      let by = sy;
      if (!free && $('magnet').checked) { const p = platformNear(cx, sy, 30); if (p) by = p.y; }
      o.h = Math.max(30, by - o.y);
    }
    if (handle === 't') {
      let ty = sy;
      if (!free && $('magnet').checked) { const p = platformNear(cx, sy, 30); if (p) ty = p.y; }
      const bottom = orig.y + orig.h;
      o.y = Math.min(ty, bottom - 30); o.h = bottom - o.y;
    }
  } else if (kind === 'spikes' || kind === 'flame' || kind === 'stalactite') {
    if (handle === 'r') o.w = Math.max(12, sx - o.x);
    if (handle === 'b') o.h = Math.max(12, sy - o.y);
  } else if (kind === 'enemy' || kind === 'rocket' || kind === 'wife') {
    const w = kind === 'enemy' ? ENEMY_W : kind === 'rocket' ? ROCKET_W : o.w;
    if (handle === 'min') { o.min = Math.max(0, Math.min(sx, o.x)); }
    if (handle === 'max') { o.max = Math.min(W - w, Math.max(sx - w, o.x)); }
  }
}

/* ---------- Creazione con gli strumenti ---------- */
function clampX(x, w) { return Math.max(0, Math.min(W - w, x)); }

function createAt(t, px, py) {
  const m = M();
  const free = false;
  let item = null;
  if (t === 'ladder') {
    const o = { x: snap(px - 12, free), y: snap(py, free), w: 24, h: 120 };
    const top = platformNear(px, py, 90);
    if (top) {
      o.y = top.y;
      const below = platformBelow(px, top.y);
      o.h = below ? below.y - top.y : 120;
    }
    m.ladders.push(o); item = { kind: 'ladder', obj: o };
  } else if (t === 'food') {
    const o = { x: snap(px, free), y: snap(py, free), type: $('foodType').value };
    magnetize('food', o); m.foods.push(o); item = { kind: 'food', obj: o };
  } else if (t === 'enemy') {
    const type = $('enemyType').value, def = ENEMY_TYPES[type];
    const x = clampX(snap(px - ENEMY_W / 2, free), ENEMY_W);
    const o = { type, x, y: snap(py - ENEMY_H / 2, free), min: 0, max: 0, speed: def.speed, float: def.float };
    magnetize('enemy', o);
    const p = def.float ? null : platformNear(px, o.y + 30, 4);
    if (p) { o.min = Math.max(p.x, x - 120); o.max = Math.min(p.x + p.w - ENEMY_W, x + 120); }
    else { o.min = Math.max(0, x - 110); o.max = Math.min(W - ENEMY_W, x + 110); }
    o.min = Math.min(o.min, x); o.max = Math.max(o.max, x);
    m.enemies.push(o); item = { kind: 'enemy', obj: o };
  } else if (t === 'spikes' || t === 'flame') {
    const w = t === 'spikes' ? 44 : 28;
    const o = { type: t, x: snap(px - w / 2, free), y: snap(py, free), w };
    magnetize(t, o); m.hazards.push(o); item = { kind: t, obj: o };
  } else if (t === 'stalactite') {
    const o = { type: t, x: snap(px - 12, free), y: snap(py - 10, free), w: 24, h: 34 };
    magnetize(t, o); m.hazards.push(o); item = { kind: t, obj: o };
  } else if (t === 'rocket') {
    const x = clampX(snap(px - ROCKET_W / 2, free), ROCKET_W);
    const o = { type: t, x, y: snap(py - 8, free), min: Math.max(0, x - 220), max: Math.min(W - ROCKET_W, x + 220), speed: 2.2 };
    m.hazards.push(o); item = { kind: t, obj: o };
  } else if (t === 'start') {
    m.start.x = snap(px - PLAYER_W / 2, free); m.start.y = snap(py - PLAYER_H / 2, free);
    magnetize('start', m.start); item = { kind: 'start', obj: m.start };
  } else if (t === 'door') {
    m.door.x = snap(px - m.door.w / 2, free); m.door.y = snap(py - m.door.h / 2, free);
    magnetize('door', m.door); item = { kind: 'door', obj: m.door };
  }
  return item;
}

function deleteSel() {
  if (!sel) return;
  const m = M(), { kind, obj } = sel;
  if (kind === 'start' || kind === 'door') { hint('Partenza e porta non si eliminano: spostale.'); return; }
  snapshot();
  if (kind === 'scene') m.scene = null;
  else if (kind === 'wife') m.wife = null;
  else {
    const group = kind === 'platform' ? m.platforms : kind === 'ladder' ? m.ladders :
      kind === 'food' ? m.foods : kind === 'enemy' ? m.enemies : m.hazards;
    const i = group.indexOf(obj);
    if (i >= 0) group.splice(i, 1);
  }
  sel = null;
  changed(true);
}

function duplicateSel() {
  if (!sel) return;
  const m = M(), { kind, obj } = sel;
  if (['start', 'door', 'scene', 'wife'].includes(kind)) { hint('Questo elemento è unico nel livello.'); return; }
  snapshot();
  const copy = JSON.parse(JSON.stringify(obj));
  const dx = kind === 'ladder' ? 40 : 30;
  copy.x += dx;
  if ('min' in copy) { copy.min += dx; copy.max += dx; }
  const group = kind === 'platform' ? m.platforms : kind === 'ladder' ? m.ladders :
    kind === 'food' ? m.foods : kind === 'enemy' ? m.enemies : m.hazards;
  group.push(copy);
  sel = { kind, obj: copy };
  changed();
}

/* ---------- Mouse ---------- */
function toWorld(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height };
}

canvas.addEventListener('pointerdown', e => {
  if (e.button !== 0) return;
  canvas.setPointerCapture(e.pointerId);
  const p = toWorld(e);
  const free = e.altKey;

  if (tool === 'select') {
    const hit = hitTest(p.x, p.y);
    if (!hit) { sel = null; refreshSelPanel(); return; }
    sel = hit.item;
    refreshSelPanel();
    drag = {
      mode: hit.handle ? 'handle' : 'move', handle: hit.handle, item: hit.item,
      start: p, orig: JSON.parse(JSON.stringify(hit.item.obj)), snap: false
    };
    return;
  }
  if (tool === 'platform') {
    drag = { mode: 'newPlatform', start: { x: snap(p.x, free), y: snap(p.y, free) }, cur: p };
    return;
  }
  snapshot();
  const item = createAt(tool, p.x, p.y);
  if (item) { sel = item; changed(true); }
});

canvas.addEventListener('pointermove', e => {
  const p = toWorld(e);
  mouse = { x: p.x, y: p.y, inside: true };
  $('stMouse').textContent = `x ${Math.round(p.x)}  y ${Math.round(p.y)}`;
  if (!drag) {
    const hit = tool === 'select' ? hitTest(p.x, p.y) : null;
    hover = hit ? hit.item : null;
    canvas.style.cursor = tool !== 'select' ? 'crosshair'
      : hit && hit.handle ? (['t', 'b'].includes(hit.handle) ? 'ns-resize' : 'ew-resize')
      : hit ? 'move' : 'default';
    return;
  }
  const free = e.altKey;
  if (drag.mode === 'newPlatform') { drag.cur = p; drag.free = free; return; }
  const dx = p.x - drag.start.x, dy = p.y - drag.start.y;
  if (!drag.snap) {
    if (Math.abs(dx) < 3 && Math.abs(dy) < 3) return;
    snapshot(); drag.snap = true;
  }
  const { kind, obj } = drag.item;
  // Si riparte sempre dall'originale, così griglia e aggancio non accumulano errori.
  Object.assign(obj, JSON.parse(JSON.stringify(drag.orig)));
  if (drag.mode === 'move') applyMove(kind, obj, drag.orig, dx, dy, free);
  else applyHandle(kind, obj, drag.orig, drag.handle, p.x, p.y, free);
  api.setLevel(toGame(M()));
  refreshSelPanel(true);
});

canvas.addEventListener('pointerleave', () => { mouse.inside = false; hover = null; });

function endDrag(e) {
  if (!drag) return;
  if (drag.mode === 'newPlatform') {
    const free = drag.free;
    const a = drag.start, b = { x: snap(drag.cur.x, free), y: snap(drag.cur.y, free) };
    let x = Math.min(a.x, b.x), y = Math.min(a.y, b.y), w = Math.abs(b.x - a.x), h = Math.abs(b.y - a.y);
    if (w < 16) { w = 200; x = snap(a.x - 100, free); }
    if (h < 16) h = 24;
    snapshot();
    const o = { x: clampX(x, w), y, w, h };
    M().platforms.push(o);
    sel = { kind: 'platform', obj: o };
    drag = null;
    changed(true);
    return;
  }
  const moved = drag.snap;
  drag = null;
  if (moved) changed();
}
canvas.addEventListener('pointerup', endDrag);
canvas.addEventListener('pointercancel', endDrag);

/* ---------- Tastiera ---------- */
const TOOL_KEYS = { Digit1: 'platform', Digit2: 'ladder', Digit3: 'food', Digit4: 'enemy',
  Digit5: 'spikes', Digit6: 'flame', Digit7: 'rocket', Digit8: 'stalactite', KeyS: 'start', KeyO: 'door', KeyV: 'select' };

addEventListener('keydown', e => {
  const tag = (e.target.tagName || '').toLowerCase();
  if (tag === 'input' || tag === 'select' || tag === 'textarea') return;
  const mod = e.ctrlKey || e.metaKey;
  if (mod && e.code === 'KeyZ' && !e.shiftKey) { e.preventDefault(); undo(); return; }
  if (mod && (e.code === 'KeyY' || (e.code === 'KeyZ' && e.shiftKey))) { e.preventDefault(); redo(); return; }
  if (mod && e.code === 'KeyD') { e.preventDefault(); duplicateSel(); return; }
  if (mod && e.code === 'KeyS') { e.preventDefault(); savePld(); return; }
  if (mod && e.code === 'KeyO') { e.preventDefault(); openPld(); return; }
  if (mod) return;
  if (e.code === 'Escape') { setTool('select'); sel = null; refreshSelPanel(); return; }
  if (e.code === 'Delete' || e.code === 'Backspace') { e.preventDefault(); deleteSel(); return; }
  if (TOOL_KEYS[e.code]) { setTool(TOOL_KEYS[e.code]); return; }
  const arrows = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  if (arrows[e.code] && sel) {
    e.preventDefault();
    const step = e.shiftKey ? 10 : 1;
    const [ax, ay] = arrows[e.code];
    if (!e.repeat || !nudgeSnap) { snapshot(); nudgeSnap = true; }
    const orig = JSON.parse(JSON.stringify(sel.obj));
    applyMove(sel.kind, sel.obj, orig, ax * step, ay * step, true);
    changed();
  }
});
let nudgeSnap = false;
addEventListener('keyup', e => { if (e.code.startsWith('Arrow')) nudgeSnap = false; });

/* ---------- Strumenti ---------- */
const TOOL_HINTS = {
  select: 'Clicca per selezionare, trascina per spostare. Alt mentre trascini: posizione libera.',
  platform: 'Trascina per disegnare una piattaforma (un clic crea un ripiano di 200 px).',
  ladder: 'Clicca sul ripiano da cui parte la scala: arriva da sola al ripiano sottostante.',
  food: 'Clicca per posare il cibo: si appoggia al ripiano più vicino.',
  enemy: 'Clicca per posare il nemico. Poi trascina i quadratini gialli per la ronda.',
  spikes: 'Clicca su un ripiano per posare le punte (non si schiacciano).',
  flame: 'Clicca su un ripiano per posare una fiamma.',
  rocket: 'Clicca per posare un razzo; i quadratini definiscono il tragitto.',
  stalactite: 'Clicca sotto un ripiano: la stalattite si appende al suo bordo inferiore.',
  start: 'Clicca dove Poldo deve partire.',
  door: 'Clicca dove mettere la porta d\'uscita.'
};
function setTool(t) {
  tool = t;
  document.querySelectorAll('[data-tool]').forEach(b => b.classList.toggle('on', b.dataset.tool === t));
  hint(TOOL_HINTS[t] || '');
  canvas.style.cursor = t === 'select' ? 'default' : 'crosshair';
}
function hint(text) { $('stHint').textContent = text; }
document.querySelectorAll('[data-tool]').forEach(b => b.addEventListener('click', () => setTool(b.dataset.tool)));

/* ---------- Pannello del livello ---------- */
function refreshLevelList() {
  const ul = $('levelList');
  ul.innerHTML = '';
  const afterName = ['', 'dopo la Cucina', 'dopo il Giardino', 'dopo la Panetteria'];
  levels.forEach((lv, i) => {
    const li = document.createElement('li');
    if (i === cur) li.className = 'cur';
    li.textContent = lv.name || 'Senza nome';
    const sm = document.createElement('small');
    sm.textContent = `${afterName[lv.after] || ''} · ${lv.foods.length} cibi · ${lv.enemies.length} nemici`;
    li.appendChild(sm);
    li.addEventListener('click', () => switchLevel(i));
    ul.appendChild(li);
  });
  $('delLevelBtn').disabled = levels.length <= 1;
}

function switchLevel(i) {
  if (i === cur) return;
  cur = i; sel = null; undoStack = []; redoStack = [];
  changed(true);
}

function refreshLevelPanel() {
  const m = M();
  $('lvName').value = m.name;
  $('lvTip').value = m.tip;
  $('lvTheme').value = ['kitchen', 'garden', 'bakery', 'banquet'].includes(m.theme) ? m.theme : 'plain';
  $('lvAfter').value = String(m.after);
  $('lvScene').checked = !!m.scene;
  $('lvWife').checked = !!m.wife;
  $('lvMirror').checked = m.mirror !== false;
  const pal = $('palette');
  pal.innerHTML = '';
  PALETTE_KEYS.forEach(([key, label]) => {
    const wrap = document.createElement('label');
    const inp = document.createElement('input');
    inp.type = 'color';
    inp.value = key === 'sky0' ? m.palette.sky[0] : key === 'sky1' ? m.palette.sky[1] : m.palette[key];
    inp.addEventListener('focus', () => { inp._snap = JSON.stringify(M()); });
    inp.addEventListener('input', () => {
      if (inp._snap) { undoStack.push(inp._snap); redoStack = []; inp._snap = null; }
      if (key === 'sky0') M().palette.sky[0] = inp.value;
      else if (key === 'sky1') M().palette.sky[1] = inp.value;
      else M().palette[key] = inp.value;
      changed();
    });
    wrap.appendChild(inp);
    wrap.appendChild(document.createTextNode(label));
    pal.appendChild(wrap);
  });
}

function bindLevelField(id, apply, event = 'input') {
  const el = $(id);
  el.addEventListener('focus', () => { el._snap = JSON.stringify(M()); });
  el.addEventListener(event, () => {
    if (el._snap) { undoStack.push(el._snap); redoStack = []; el._snap = null; }
    else snapshot();
    apply(el);
    changed();
    refreshLevelList();
  });
}
bindLevelField('lvName', el => { M().name = el.value; });
bindLevelField('lvTip', el => { M().tip = el.value; });
bindLevelField('lvTheme', el => { M().theme = el.value; }, 'change');
bindLevelField('lvAfter', el => { M().after = +el.value; }, 'change');

$('lvScene').addEventListener('change', e => {
  snapshot();
  M().scene = e.target.checked ? { signX: 945, carX: 975, vigileX: 1085 } : null;
  if (e.target.checked) { sel = { kind: 'scene', obj: M().scene }; hint('Il vigile sta sempre a terra: trascinalo solo in orizzontale. La multa scatta passando accanto al maggiolone.'); }
  else if (sel && sel.kind === 'scene') sel = null;
  changed(true);
});
$('lvWife').addEventListener('change', e => {
  snapshot();
  const d = M().door;
  M().wife = e.target.checked
    ? { x: Math.max(0, d.x - 115), y: d.y + d.h - 92, w: 52, h: 92, min: Math.max(0, d.x - 195), max: Math.min(W - 52, d.x - 5), speed: 2.4 }
    : null;
  if (e.target.checked) { sel = { kind: 'wife', obj: M().wife }; hint('La moglie si sposta solo quando il punteggio arriva a 5000.'); }
  else if (sel && sel.kind === 'wife') sel = null;
  changed(true);
});
$('lvMirror').addEventListener('change', e => {
  snapshot();
  M().mirror = e.target.checked;
  changed();
});
$('themeColorsBtn').addEventListener('click', () => {
  const theme = M().theme === 'plain' ? 'garden' : M().theme;
  const src = api.baseLevels.find(l => l.theme === theme);
  if (!src) return;
  snapshot();
  M().palette = JSON.parse(JSON.stringify(src.palette));
  changed(true);
});

/* Gestione elenco livelli */
$('newBtn').addEventListener('click', () => {
  levels.push(blankLevel());
  switchLevel(levels.length - 1);
});
$('dupLevelBtn').addEventListener('click', () => {
  const copy = JSON.parse(JSON.stringify(M()));
  copy.name += ' (copia)';
  levels.splice(cur + 1, 0, copy);
  switchLevel(cur + 1);
});
$('delLevelBtn').addEventListener('click', () => {
  if (levels.length <= 1) return;
  if (!confirm(`Eliminare "${M().name}"? L'operazione non si può annullare.`)) return;
  levels.splice(cur, 1);
  cur = Math.max(0, cur - 1); sel = null; undoStack = []; redoStack = [];
  changed(true);
});
api.baseLevels.forEach((lv, i) => {
  const o = document.createElement('option');
  o.value = i; o.textContent = `Modello: ${lv.name}`;
  $('templateSel').appendChild(o);
});
$('fromTemplateBtn').addEventListener('click', () => {
  const base = api.baseLevels[+$('templateSel').value];
  const copy = fromGame(base);
  copy.name = base.name + ' (variante)';
  copy.after = 3;
  copy.hardExtra = [];
  levels.push(copy);
  switchLevel(levels.length - 1);
});

/* ---------- Pannello della selezione ---------- */
function field(label, key, opts = {}) { return { label, key, ...opts }; }
function fieldsFor(kind, o) {
  const xy = [field('x', 'x'), field('y', 'y')];
  switch (kind) {
    case 'platform': case 'ladder': return [...xy, field('larghezza', 'w'), field('altezza', 'h')];
    case 'food': return [field('tipo', 'type', { select: FOOD_TYPES }), ...xy];
    case 'enemy': return [
      field('tipo', 'type', { select: Object.entries(ENEMY_TYPES).map(([k, v]) => [k, v.label]) }),
      ...xy, field('ronda da', 'min'), field('ronda a', 'max'),
      field('velocità', 'speed', { step: .05 }), field('fluttua', 'float', { bool: true })];
    case 'spikes': case 'flame': return [...xy, field('larghezza', 'w')];
    case 'stalactite': return [...xy, field('larghezza', 'w'), field('lunghezza', 'h')];
    case 'rocket': return [...xy, field('tragitto da', 'min'), field('tragitto a', 'max'), field('velocità', 'speed', { step: .1 })];
    case 'start': return xy;
    case 'door': return [...xy, field('larghezza', 'w'), field('altezza', 'h')];
    case 'scene': return [field('cartello x', 'signX'), field('auto x', 'carX'), field('vigile x', 'vigileX')];
    case 'wife': return [...xy, field('ronda da', 'min'), field('ronda a', 'max'), field('velocità', 'speed', { step: .1 })];
  }
  return [];
}

function refreshSelPanel(valuesOnly = false) {
  const box = $('selProps');
  $('selActions').classList.toggle('hidden', !sel);
  if (!sel) {
    $('selTitle').textContent = 'Selezione';
    box.innerHTML = '<p class="muted">Clicca un elemento per modificarlo.</p>';
    return;
  }
  const { kind, obj } = sel;
  if (valuesOnly && box._for === obj) {
    box.querySelectorAll('[data-key]').forEach(inp => {
      if (document.activeElement === inp) return;
      const v = obj[inp.dataset.key];
      if (inp.type === 'checkbox') inp.checked = !!v;
      else inp.value = typeof v === 'number' ? Math.round(v * 100) / 100 : v;
    });
    return;
  }
  $('selTitle').textContent = KIND_LABEL[kind] || 'Selezione';
  box._for = obj;
  box.innerHTML = '';
  const grid = document.createElement('div');
  grid.className = 'grid2';
  for (const f of fieldsFor(kind, obj)) {
    const lab = document.createElement('span');
    lab.textContent = f.label;
    let inp;
    if (f.select) {
      inp = document.createElement('select');
      f.select.forEach(([v, t]) => { const op = document.createElement('option'); op.value = v; op.textContent = t; inp.appendChild(op); });
      inp.value = obj[f.key];
    } else if (f.bool) {
      inp = document.createElement('input'); inp.type = 'checkbox'; inp.checked = !!obj[f.key];
    } else {
      inp = document.createElement('input'); inp.type = 'number'; inp.step = f.step || 1;
      inp.value = Math.round(obj[f.key] * 100) / 100;
    }
    inp.dataset.key = f.key;
    inp.addEventListener('focus', () => { inp._snap = JSON.stringify(M()); });
    const apply = () => {
      if (inp._snap) { undoStack.push(inp._snap); redoStack = []; inp._snap = null; }
      else snapshot();
      if (f.select) obj[f.key] = inp.value;
      else if (f.bool) obj[f.key] = inp.checked;
      else { const v = parseFloat(inp.value); if (!Number.isFinite(v)) return; obj[f.key] = v; }
      // Coerenza della ronda: la posizione iniziale sta fra gli estremi.
      if ('min' in obj && f.key !== 'speed') {
        if (obj.min > obj.max) [obj.min, obj.max] = [obj.max, obj.min];
        obj.x = Math.max(obj.min, Math.min(obj.max, obj.x));
      }
      if (kind === 'enemy' && f.key === 'type') obj.float = ENEMY_TYPES[obj.type].float;
      changed();
      if (kind === 'enemy' && f.key === 'type') refreshSelPanel(true);
    };
    inp.addEventListener(f.select || f.bool ? 'change' : 'input', apply);
    grid.appendChild(lab); grid.appendChild(inp);
  }
  box.appendChild(grid);
  const notes = {
    enemy: obj.type === 'fire' ? 'Il fuocherello non si può schiacciare saltandoci sopra.' : 'Si elimina saltandoci sopra (+75 punti).',
    spikes: 'Le punte non si possono schiacciare.',
    scene: 'La multa (−150) scatta solo camminando a terra vicino al maggiolone.',
    wife: 'Sbarra la porta finché il punteggio non arriva a 5000; si scavalca con un salto.',
    ladder: 'Una scala va dal bordo superiore del ripiano alto al bordo superiore di quello basso.',
    start: 'Ricorda: Poldo riparte da qui a ogni vita persa.'
  };
  if (notes[kind]) {
    const p = document.createElement('p'); p.className = 'muted'; p.textContent = notes[kind]; box.appendChild(p);
  }
}
$('delBtn').addEventListener('click', deleteSel);
$('dupBtn').addEventListener('click', duplicateSel);

/* ---------- Controlli sul livello ---------- */
let checks = [];
function runChecks() {
  const m = M(), out = [];
  const add = (msg, item, level = 'warn') => out.push({ msg, item, level });
  const P = m.platforms;
  const footPlatform = (cx, feet, tol = 6) => P.find(p => cx >= p.x - 2 && cx <= p.x + p.w + 2 && Math.abs(p.y - feet) <= tol);

  if (!m.foods.length) add('Nessun cibo: la porta sarà già aperta all\'inizio.', null);

  const startP = footPlatform(m.start.x + PLAYER_W / 2, m.start.y + PLAYER_H);
  if (!startP) add('La partenza non poggia su un ripiano: Poldo cadrà all\'inizio.', { kind: 'start', obj: m.start }, 'err');
  const doorP = footPlatform(m.door.x + m.door.w / 2, m.door.y + m.door.h);
  if (!doorP) add('La porta non poggia su un ripiano: si entra solo con i piedi a terra.', { kind: 'door', obj: m.door }, 'err');

  // Scale: in alto e in basso devono toccare un ripiano.
  const ladderEnds = [];
  m.ladders.forEach(l => {
    const cx = l.x + l.w / 2;
    const top = footPlatform(cx, l.y, 4), bot = footPlatform(cx, l.y + l.h, 4);
    if (!top) add('Scala che in cima non arriva a un ripiano.', { kind: 'ladder', obj: l });
    if (!bot) add('Scala che in fondo non arriva a un ripiano.', { kind: 'ladder', obj: l });
    ladderEnds.push([top, bot, l]);
  });

  // Fuori schermo
  for (const it of allItems()) {
    const r = rectOf(it.kind, it.obj);
    if (r.x < -1 || r.y < -1 || r.x + r.w > W + 1 || r.y + r.h > H + 1) add(`${KIND_LABEL[it.kind]} esce dallo schermo.`, it);
  }

  // Ronde dei nemici di terra: devono restare sul ripiano.
  m.enemies.forEach(e => {
    if (e.float) return;
    const p = footPlatform(e.x + ENEMY_W / 2, e.y + 30, 8);
    if (!p) add(`${ENEMY_TYPES[e.type]?.label || 'Nemico'} di terra sospeso nel vuoto.`, { kind: 'enemy', obj: e });
    else if (e.min < p.x - 4 || e.max + ENEMY_W > p.x + p.w + 4) add(`La ronda del ${(ENEMY_TYPES[e.type]?.label || 'nemico').toLowerCase()} esce dal ripiano.`, { kind: 'enemy', obj: e });
  });

  // Raggiungibilità (indicativa) dei ripiani a partire da quello di partenza.
  const reach = new Set();
  if (startP) {
    const adj = new Map(P.map(p => [p, new Set()]));
    for (const a of P) for (const b of P) {
      if (a === b) continue;
      const gap = Math.max(b.x - (a.x + a.w), a.x - (b.x + b.w));
      if (b.y <= a.y) {
        const rise = a.y - b.y;
        if (rise > JUMP_RISE) continue;
        if (gap > 0) { if (gap <= JUMP_GAP) adj.get(a).add(b); }
        else if (rise < 20) adj.get(a).add(b);
        else if (b.x - a.x >= PLAYER_W || (a.x + a.w) - (b.x + b.w) >= PLAYER_W) adj.get(a).add(b);
      } else {
        const drop = b.y - a.y;
        if (drop > FALL_MAX) continue;
        const left = b.x < a.x && b.x + b.w > a.x - JUMP_GAP;
        const right = b.x + b.w > a.x + a.w && b.x < a.x + a.w + JUMP_GAP;
        if (left || right) adj.get(a).add(b);
      }
    }
    ladderEnds.forEach(([t, b]) => { if (t && b) { adj.get(t).add(b); adj.get(b).add(t); } });
    const queue = [startP]; reach.add(startP);
    while (queue.length) {
      const a = queue.shift();
      for (const b of adj.get(a)) if (!reach.has(b)) { reach.add(b); queue.push(b); }
    }
    P.forEach(p => { if (!reach.has(p)) add('Ripiano forse irraggiungibile (troppo alto o lontano, senza scala).', { kind: 'platform', obj: p }); });
    if (doorP && !reach.has(doorP)) add('La porta sembra irraggiungibile.', { kind: 'door', obj: m.door }, 'err');

    m.foods.forEach(f => {
      const onLadder = m.ladders.some(l => f.x > l.x - 30 && f.x < l.x + l.w + 30 && f.y > l.y - 60 && f.y < l.y + l.h + 20);
      if (onLadder) return;
      let base = null;
      for (const p of P) {
        if (f.x < p.x - 20 || f.x > p.x + p.w + 20 || p.y < f.y) continue;
        if (!base || p.y < base.y) base = p;
      }
      if (!base) add('Cibo sospeso senza ripiano sotto.', { kind: 'food', obj: f });
      else if (!reach.has(base)) add('Cibo su un ripiano forse irraggiungibile.', { kind: 'food', obj: f });
      else if (base.y - f.y > 165) add('Cibo forse troppo in alto per prenderlo saltando.', { kind: 'food', obj: f });
    });
  }

  if (m.wife && m.foods.length * 100 < 5000) {
    add('Con la moglie servono 5000 punti: in questo livello il cibo da solo non basta, conta il punteggio accumulato prima.', { kind: 'wife', obj: m.wife });
  }

  checks = out;
  const ul = $('checks');
  ul.innerHTML = '';
  if (!out.length) {
    const li = document.createElement('li'); li.className = 'ok'; li.textContent = 'Nessun problema evidente.'; ul.appendChild(li);
    return;
  }
  out.forEach(c => {
    const li = document.createElement('li');
    li.className = c.level;
    li.textContent = c.msg;
    if (c.item) li.addEventListener('click', () => { setTool('select'); sel = c.item; refreshSelPanel(); });
    ul.appendChild(li);
  });
}

/* ---------- Disegno della sovrapposizione dell'editor ---------- */
function dashedLine(x1, y1, x2, y2, color, width = 2) {
  ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = width; ctx.setLineDash([7, 6]);
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); ctx.restore();
}
function outline(r, color, dash = []) {
  ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.setLineDash(dash);
  ctx.strokeRect(r.x - 3, r.y - 3, r.w + 6, r.h + 6); ctx.restore();
}
function label(text, x, y, color = '#fff') {
  ctx.save(); ctx.font = 'bold 12px Trebuchet MS, sans-serif'; ctx.textAlign = 'center';
  ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(20,10,35,.8)'; ctx.strokeText(text, x, y);
  ctx.fillStyle = color; ctx.fillText(text, x, y); ctx.restore();
}

function drawOverlay() {
  const m = M();
  ctx.save();
  if ($('showGrid').checked) {
    const g = Math.max(10, gridStep());
    ctx.strokeStyle = 'rgba(255,255,255,.08)'; ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 0; x <= W; x += g) { ctx.moveTo(x + .5, 0); ctx.lineTo(x + .5, H); }
    for (let y = 0; y <= H; y += g) { ctx.moveTo(0, y + .5); ctx.lineTo(W, y + .5); }
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.16)'; ctx.beginPath();
    for (let x = 0; x <= W; x += 100) { ctx.moveTo(x + .5, 0); ctx.lineTo(x + .5, H); }
    for (let y = 0; y <= H; y += 100) { ctx.moveTo(0, y + .5); ctx.lineTo(W, y + .5); }
    ctx.stroke();
  }

  // Ronde e tragitti
  const isSel = o => sel && sel.obj === o;
  m.enemies.forEach(e => {
    const cy = e.y + ENEMY_H / 2;
    dashedLine(e.min, cy, e.max + ENEMY_W, cy, isSel(e) ? 'rgba(255,215,110,.95)' : 'rgba(255,255,255,.35)');
  });
  m.hazards.filter(h => h.type === 'rocket').forEach(h => {
    dashedLine(h.min, h.y + 8, h.max + ROCKET_W, h.y + 8, isSel(h) ? 'rgba(255,215,110,.95)' : 'rgba(255,140,90,.45)');
  });
  if (m.wife) {
    const cy = m.wife.y + m.wife.h / 2;
    dashedLine(m.wife.min, cy, m.wife.max + m.wife.w, cy, isSel(m.wife) ? 'rgba(255,215,110,.95)' : 'rgba(255,160,200,.45)');
    outline(rectOf('wife', m.wife), 'rgba(255,160,200,.35)', [4, 4]);
  }

  // Partenza
  const s = rectOf('start', m.start);
  outline(s, 'rgba(120,230,140,.7)', [5, 4]);
  label('PARTENZA', s.x + s.w / 2, s.y - 10, '#9be7a0');

  // Controlli: segna gli oggetti con problemi
  checks.forEach(c => { if (c.item) outline(rectOf(c.item.kind, c.item.obj), c.level === 'err' ? 'rgba(255,90,90,.85)' : 'rgba(255,190,80,.7)', [3, 3]); });

  if (hover && (!sel || hover.obj !== sel.obj)) outline(rectOf(hover.kind, hover.obj), 'rgba(255,255,255,.55)');
  if (sel) {
    outline(rectOf(sel.kind, sel.obj), '#ffd76e', [6, 4]);
    for (const h of handlesOf(sel)) {
      ctx.fillStyle = '#ffd76e'; ctx.strokeStyle = '#2a1640'; ctx.lineWidth = 2; ctx.setLineDash([]);
      ctx.fillRect(h.x - 6, h.y - 6, 12, 12); ctx.strokeRect(h.x - 6, h.y - 6, 12, 12);
    }
  }

  // Piattaforma in costruzione
  if (drag && drag.mode === 'newPlatform') {
    const free = drag.free, a = drag.start, b = { x: snap(drag.cur.x, free), y: snap(drag.cur.y, free) };
    const r = { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(b.x - a.x), h: Math.max(24, Math.abs(b.y - a.y)) };
    ctx.fillStyle = 'rgba(255,215,110,.35)'; ctx.fillRect(r.x, r.y, r.w, r.h);
    outline(r, '#ffd76e');
    label(`${r.w} × ${r.h}`, r.x + r.w / 2, r.y - 8, '#ffd76e');
  }

  // Anteprima dello strumento sotto il mouse
  if (mouse.inside && tool !== 'select' && !drag) {
    ctx.strokeStyle = 'rgba(255,215,110,.8)'; ctx.lineWidth = 1; ctx.setLineDash([]);
    ctx.beginPath(); ctx.moveTo(mouse.x - 10, mouse.y); ctx.lineTo(mouse.x + 10, mouse.y);
    ctx.moveTo(mouse.x, mouse.y - 10); ctx.lineTo(mouse.x, mouse.y + 10); ctx.stroke();
  }
  ctx.restore();
}

function loop() {
  api.frame({ animate: $('animate').checked && !drag });
  drawOverlay();
  requestAnimationFrame(loop);
}
$('animate').addEventListener('change', () => api.setLevel(toGame(M())));

/* ---------- File: esporta, importa, prova ---------- */
function fileText() {
  const data = levels.map(toGame);
  return '/* Livelli aggiuntivi di Poldo HD, creati con editor.html.\n' +
    '   Ogni livello viene inserito nella partita dopo il livello base indicato da "after"\n' +
    '   (1 = Cucina, 2 = Giardino, 3 = Panetteria); il Banchetto resta sempre l\'ultimo.\n' +
    '   Per togliere tutti i livelli aggiuntivi basta lasciare l\'elenco vuoto: [] */\n' +
    'window.__POLDO_CUSTOM_LEVELS__ = ' + JSON.stringify(data, null, 1) + ';\n';
}

$('exportBtn').addEventListener('click', async () => {
  const text = fileText();
  if (window.showSaveFilePicker) {
    try {
      const handle = await window.showSaveFilePicker({
        suggestedName: 'livelli_custom.js',
        types: [{ description: 'JavaScript', accept: { 'text/javascript': ['.js'] } }]
      });
      const w = await handle.createWritable();
      await w.write(text); await w.close();
      hint('Salvato. Ricarica index.html per giocare i nuovi livelli.');
      return;
    } catch (e) {
      if (e && e.name === 'AbortError') return;
    }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'text/javascript' }));
  a.download = 'livelli_custom.js';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  hint('Scaricato livelli_custom.js: spostalo nella cartella del gioco, accanto a index.html.');
});

function importLevels(list, source) {
  if (!Array.isArray(list) || !list.length) { alert('Nessun livello trovato in ' + source + '.'); return; }
  const replace = confirm(`Trovati ${list.length} livelli in ${source}.\n\nOK = sostituisci l'elenco attuale\nAnnulla = aggiungili in coda`);
  const imported = list.map(fromGame);
  if (replace) { levels = imported; cur = 0; }
  else { levels.push(...imported); cur = levels.length - imported.length; }
  sel = null; undoStack = []; redoStack = [];
  changed(true);
}
$('importBtn').addEventListener('click', () => $('importFile').click());
$('importFile').addEventListener('change', async e => {
  const f = e.target.files[0];
  e.target.value = '';
  if (!f) return;
  const text = await f.text();
  let data = null;
  try {
    const mt = text.match(/=\s*(\[[\s\S]*\])\s*;?\s*$/);
    data = JSON.parse(mt ? mt[1] : text);
    if (!Array.isArray(data)) data = [data];
  } catch (err) { alert('Il file non contiene livelli leggibili.'); return; }
  importLevels(data, f.name);
});
$('reloadProjectBtn').addEventListener('click', () => {
  importLevels(window.__POLDO_CUSTOM_LEVELS__, 'livelli_custom.js del progetto');
});

/* ---------- File .pld: un livello per file ---------- */
async function savePld() {
  const res = await window.PoldoPLD.save(toGame(M()));
  if (res.ok) hint(res.picked ? `Salvato ${res.name}.` : `Scaricato ${res.name} (cartella Download).`);
}
function addPldLevels(list) {
  if (!list.length) return;
  const added = list.map(({ level }) => fromGame(level));
  levels.push(...added);
  cur = levels.length - added.length;
  sel = null; undoStack = []; redoStack = [];
  changed(true);
  hint(list.length === 1 ? `Aperto ${list[0].name}.` : `Aperti ${list.length} livelli.`);
}
function openPld() {
  window.PoldoPLD.pick(true).then(addPldLevels).catch(err => alert(err.message));
}
$('savePldBtn').addEventListener('click', savePld);
$('openPldBtn').addEventListener('click', openPld);

// Trascinare file sulla finestra: i .pld si aggiungono all'elenco, un .js viene importato.
addEventListener('dragover', e => { e.preventDefault(); });
addEventListener('drop', async e => {
  e.preventDefault();
  const files = [...(e.dataTransfer && e.dataTransfer.files || [])];
  const plds = files.filter(f => /\.pld$/i.test(f.name));
  const jsFile = files.find(f => /\.js$/i.test(f.name));
  try {
    if (plds.length) addPldLevels(await window.PoldoPLD.readFiles(plds));
    if (jsFile) {
      const mt = (await jsFile.text()).match(/=\s*(\[[\s\S]*\])\s*;?\s*$/);
      if (mt) importLevels(JSON.parse(mt[1]), jsFile.name);
    }
  } catch (err) { alert(err.message); }
});

$('copyCodeBtn').addEventListener('click', async () => {
  const code = JSON.stringify(toGame(M()), null, 2).replace(/"(\w+)":/g, '$1:') + ',';
  try { await navigator.clipboard.writeText(code); hint('Codice del livello copiato negli appunti.'); }
  catch (e) { prompt('Copia il codice:', code); }
});

$('testBtn').addEventListener('click', () => {
  const payload = encodeURIComponent(JSON.stringify({ level: toGame(M()), hardRun: $('hardRun').checked }));
  // Il parametro t forza il ricaricamento anche se la scheda di prova è già aperta.
  window.open(`prova.html?t=${Date.now()}#${payload}`, 'poldo-prova');
});

$('undoBtn').addEventListener('click', undo);
$('redoBtn').addEventListener('click', redo);

/* ---------- Avvio ---------- */
FOOD_TYPES.forEach(([v, t]) => { const o = document.createElement('option'); o.value = v; o.textContent = t; $('foodType').appendChild(o); });
Object.entries(ENEMY_TYPES).forEach(([v, d]) => { const o = document.createElement('option'); o.value = v; o.textContent = d.label; $('enemyType').appendChild(o); });
$('foodType').addEventListener('change', () => setTool('food'));
$('enemyType').addEventListener('change', () => setTool('enemy'));

loadState();
setTool('select');
changed(true);
requestAnimationFrame(loop);

// Per i test automatici.
window.__poldoEditor = { get levels() { return levels; }, get cur() { return cur; }, toGame, fileText, runChecks: () => checks };
})();
