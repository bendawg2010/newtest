// Tennessee Bird Tamer - engine
'use strict';

const TILE = 32;
const VIEW_W = 16;
const VIEW_H = 12;

const cvs = document.getElementById('game');
const ctx = cvs.getContext('2d');
ctx.imageSmoothingEnabled = false;
cvs.width = VIEW_W * TILE;
cvs.height = VIEW_H * TILE;

const ui = {
  title:      document.getElementById('title-screen'),
  starter:    document.getElementById('starter-screen'),
  starterBox: document.getElementById('starter-options'),
  dialog:     document.getElementById('dialog'),
  dialogText: document.getElementById('dialog-text'),
  battle:     document.getElementById('battle-screen'),
  bMenu:      document.getElementById('battle-menu'),
  bMoves:     document.getElementById('battle-moves'),
  bBag:       document.getElementById('battle-bag'),
  bParty:     document.getElementById('battle-party'),
  bLog:       document.getElementById('battle-log'),
  bPlayer:    document.getElementById('battle-player'),
  bEnemy:     document.getElementById('battle-enemy'),
  menu:       document.getElementById('menu'),
  menuParty:  document.getElementById('menu-party'),
  menuBag:    document.getElementById('menu-bag'),
  hud:        document.getElementById('hud'),
  hudMap:     document.getElementById('hud-map'),
};

// ============== GAME STATE ==============

const state = {
  mode: 'title',  // title | starter | overworld | dialog | battle | menu
  map: 'oakridge',
  player: { x: 7, y: 12, dir: 'up', name: 'Ash' },
  party: [],   // owned birds
  bag:   { 'birdnet': 8, 'biggernet': 2, 'berry': 5 },
  flags: { starterChosen: false },
  dialogQueue: [],
  dialogAfter: null,
  battle: null,
  steps: 0,
};

const ITEMS = {
  birdnet:   { name: 'Bird Net',     desc: 'A simple net to catch birds.',     catchBonus: 1.0, type: 'capture' },
  biggernet: { name: 'Big Net',      desc: 'A larger net for tougher birds.',  catchBonus: 1.8, type: 'capture' },
  berry:     { name: 'Sunflower',    desc: 'Restores 30 HP to one bird.',      heal: 30, type: 'heal' },
};

// ============== INPUT ==============

const keys = {};
const keyOnce = {};
window.addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if (!keys[k]) keyOnce[k] = true;
  keys[k] = true;
  if (['arrowup','arrowdown','arrowleft','arrowright',' '].includes(k)) e.preventDefault();
});
window.addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });

function consumeKey(k) {
  if (keyOnce[k]) { keyOnce[k] = false; return true; }
  return false;
}
function anyConsumeKey(...ks) {
  for (const k of ks) if (consumeKey(k)) return k;
  return null;
}

// ============== TOUCH CONTROLS ==============
const touchControls = document.getElementById('touch-controls');
const isTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0) || window.matchMedia('(pointer: coarse)').matches;
if (isTouch) touchControls.classList.add('visible');

function setKeyState(k, down) {
  const lower = k.toLowerCase();
  if (down) {
    if (!keys[lower]) keyOnce[lower] = true;
    keys[lower] = true;
  } else {
    keys[lower] = false;
  }
}

// pointer-tracking for buttons (supports finger sliding across the dpad)
const pointerState = new Map();  // pointerId -> key currently held

function btnFromTarget(t) {
  while (t && !t.dataset?.key) t = t.parentElement;
  return t;
}

function releaseAllForPointer(pid) {
  const k = pointerState.get(pid);
  if (k) { setKeyState(k, false); pointerState.delete(pid); }
}

document.querySelectorAll('#touch-controls [data-key]').forEach(btn => {
  btn.addEventListener('pointerdown', e => {
    e.preventDefault();
    const k = btn.dataset.key;
    pointerState.set(e.pointerId, k);
    setKeyState(k, true);
    btn.classList.add('pressed');
    btn.setPointerCapture?.(e.pointerId);
  });
  const release = e => {
    btn.classList.remove('pressed');
    releaseAllForPointer(e.pointerId);
  };
  btn.addEventListener('pointerup',    release);
  btn.addEventListener('pointercancel', release);
  btn.addEventListener('pointerleave',  release);
  // disable context menu on long press
  btn.addEventListener('contextmenu', e => e.preventDefault());
});

// tap-to-advance dialog (touch and click both)
document.getElementById('dialog').addEventListener('click', () => {
  if (state.mode === 'dialog') advanceDialog();
});

// prevent double-tap zoom on iOS
document.addEventListener('gesturestart', e => e.preventDefault());
document.addEventListener('touchmove', e => {
  // only prevent if the touch is inside the game (not inside scrollable overlays)
  if (e.target.closest('#game-wrap canvas') || e.target.closest('#touch-controls')) e.preventDefault();
}, { passive: false });

// ============== SAVE/LOAD ==============

function save() {
  try {
    localStorage.setItem('tnbird-save', JSON.stringify({
      map: state.map,
      player: state.player,
      party: state.party,
      bag: state.bag,
      flags: state.flags,
    }));
  } catch (e) {}
}

function load() {
  try {
    const s = localStorage.getItem('tnbird-save');
    if (!s) return false;
    const d = JSON.parse(s);
    state.map = d.map;
    state.player = d.player;
    state.party = d.party;
    state.bag = d.bag;
    state.flags = d.flags;
    return true;
  } catch (e) { return false; }
}

// ============== SPRITES ==============
// Draw a bird sprite onto a canvas context at (x,y) within `size` box, facing direction.

function drawBird(c, spriteId, x, y, size, face = 'right', flap = 0) {
  const sp = SPECIES[spriteId];
  if (!sp) return;
  const s = sp.sprite;
  c.save();
  c.translate(x + size/2, y + size/2);
  if (face === 'left') c.scale(-1, 1);

  const r = size * 0.32;
  const headR = size * 0.22;
  const bx = 0, by = size * 0.05;  // body center
  const hx = bx + r * 0.7, hy = by - r * 0.55;

  // tail
  c.fillStyle = s.tailcolor || s.body;
  c.beginPath();
  if (s.tail === 'fan') {
    c.moveTo(bx - r * 0.9, by);
    c.lineTo(bx - r * 1.7, by - r * 0.5);
    c.lineTo(bx - r * 1.8, by);
    c.lineTo(bx - r * 1.7, by + r * 0.5);
    c.closePath(); c.fill();
  } else if (s.tail === 'long') {
    c.moveTo(bx - r * 0.9, by);
    c.lineTo(bx - r * 2.0, by - r * 0.3);
    c.lineTo(bx - r * 2.1, by + r * 0.1);
    c.lineTo(bx - r * 0.9, by + r * 0.2);
    c.closePath(); c.fill();
  } else if (s.tail === 'fork') {
    c.moveTo(bx - r * 0.9, by);
    c.lineTo(bx - r * 1.6, by - r * 0.5);
    c.lineTo(bx - r * 1.2, by);
    c.lineTo(bx - r * 1.6, by + r * 0.5);
    c.closePath(); c.fill();
  }

  // body
  c.fillStyle = s.body;
  c.beginPath(); c.ellipse(bx, by, r * 1.2, r * 0.95, 0, 0, Math.PI * 2); c.fill();
  // belly
  if (s.belly) {
    c.fillStyle = s.belly;
    c.beginPath(); c.ellipse(bx + r * 0.1, by + r * 0.25, r * 0.85, r * 0.55, 0, 0, Math.PI * 2); c.fill();
  }
  if (s.flank) {
    c.fillStyle = s.flank;
    c.beginPath(); c.ellipse(bx + r * 0.2, by + r * 0.1, r * 0.55, r * 0.3, 0, 0, Math.PI * 2); c.fill();
  }
  // wing (flap)
  c.fillStyle = s.wing || s.body;
  c.save();
  c.translate(bx + r * 0.1, by - r * 0.05);
  c.rotate(flap * 0.4);
  c.beginPath(); c.ellipse(0, 0, r * 0.7, r * 0.4, -0.3, 0, Math.PI * 2); c.fill();
  c.restore();

  // head
  c.fillStyle = s.head;
  c.beginPath(); c.arc(hx, hy, headR, 0, Math.PI * 2); c.fill();

  // cap (goldfinch black crown)
  if (s.cap) {
    c.fillStyle = s.cap;
    c.beginPath();
    c.arc(hx, hy - headR * 0.2, headR * 0.85, Math.PI, 2 * Math.PI);
    c.fill();
  }
  // crest (cardinal/jay/titmouse/woodpecker)
  if (s.crest) {
    c.fillStyle = s.crestcolor || s.head;
    c.beginPath();
    c.moveTo(hx - headR * 0.3, hy - headR * 0.8);
    c.lineTo(hx + headR * 0.1, hy - headR * 1.7);
    c.lineTo(hx + headR * 0.5, hy - headR * 0.6);
    c.closePath(); c.fill();
  }
  // tufts (owl)
  if (s.tufts) {
    c.fillStyle = s.head;
    c.beginPath();
    c.moveTo(hx - headR * 0.7, hy - headR * 0.5);
    c.lineTo(hx - headR * 0.4, hy - headR * 1.4);
    c.lineTo(hx - headR * 0.1, hy - headR * 0.6);
    c.closePath(); c.fill();
    c.beginPath();
    c.moveTo(hx + headR * 0.1, hy - headR * 0.6);
    c.lineTo(hx + headR * 0.4, hy - headR * 1.4);
    c.lineTo(hx + headR * 0.7, hy - headR * 0.5);
    c.closePath(); c.fill();
  }
  // mask (cardinal)
  if (s.mask) {
    c.fillStyle = s.mask;
    c.beginPath(); c.ellipse(hx + headR * 0.3, hy + headR * 0.1, headR * 0.5, headR * 0.3, 0, 0, Math.PI * 2); c.fill();
  }
  // throat (hummingbird)
  if (s.throat) {
    c.fillStyle = s.throat;
    c.beginPath(); c.ellipse(hx + headR * 0.4, hy + headR * 0.5, headR * 0.4, headR * 0.25, 0, 0, Math.PI * 2); c.fill();
  }
  // eye
  c.fillStyle = s.eyes || '#fff';
  c.beginPath(); c.arc(hx + headR * 0.35, hy - headR * 0.15, headR * 0.22, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#111';
  c.beginPath(); c.arc(hx + headR * 0.42, hy - headR * 0.12, headR * 0.10, 0, Math.PI * 2); c.fill();
  // beak
  c.fillStyle = s.beak;
  c.beginPath();
  c.moveTo(hx + headR * 0.75, hy);
  c.lineTo(hx + headR * 1.5, hy + headR * 0.05);
  c.lineTo(hx + headR * 0.75, hy + headR * 0.25);
  c.closePath(); c.fill();
  // legs
  c.strokeStyle = '#3a2a14';
  c.lineWidth = Math.max(1.5, size * 0.04);
  c.beginPath();
  c.moveTo(bx - r * 0.2, by + r * 0.8); c.lineTo(bx - r * 0.2, by + r * 1.15);
  c.moveTo(bx + r * 0.3, by + r * 0.8); c.lineTo(bx + r * 0.3, by + r * 1.15);
  c.stroke();
  c.restore();
}

// ============== TILE RENDER ==============

function tileAt(map, x, y) {
  const layout = MAPS[map].layout;
  if (y < 0 || y >= layout.length) return 'T';
  const row = layout[y];
  if (x < 0 || x >= row.length) return 'T';
  return row[x];
}

function isWalkable(map, x, y) {
  // npcs are walls (you talk to them, can't walk through)
  const npcs = MAPS[map].npcs || {};
  if (npcs[`${y}_${x}`]) return false;
  return WALKABLE.has(tileAt(map, x, y));
}

function drawTile(c, t, px, py) {
  switch (t) {
    case '.':
      c.fillStyle = '#6db04a';
      c.fillRect(px, py, TILE, TILE);
      c.fillStyle = '#5ea03d';
      for (let i = 0; i < 3; i++) {
        const ox = (i * 13 + (px ^ py)) % TILE;
        const oy = (i * 7  + (px ^ py)) % TILE;
        c.fillRect(px + ox, py + oy, 2, 2);
      }
      break;
    case ',':
      c.fillStyle = '#4a8a35';
      c.fillRect(px, py, TILE, TILE);
      c.strokeStyle = '#357025';
      c.lineWidth = 2;
      for (let i = 0; i < 4; i++) {
        const ox = 4 + i * 7;
        c.beginPath();
        c.moveTo(px + ox, py + TILE - 4);
        c.lineTo(px + ox, py + TILE - 14);
        c.stroke();
      }
      break;
    case 'T':
      c.fillStyle = '#284018';
      c.fillRect(px, py, TILE, TILE);
      c.fillStyle = '#3d6624';
      c.beginPath(); c.arc(px + TILE/2, py + TILE/2 - 2, TILE/2 - 2, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#2d4a1a';
      c.beginPath(); c.arc(px + TILE/2 - 4, py + TILE/2, TILE/4, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#4a2818';
      c.fillRect(px + TILE/2 - 3, py + TILE - 8, 6, 8);
      break;
    case '#':
      c.fillStyle = '#7a655a';
      c.fillRect(px, py, TILE, TILE);
      c.fillStyle = '#5a4a40';
      c.fillRect(px, py + TILE - 4, TILE, 4);
      c.strokeStyle = '#5a4a40';
      c.strokeRect(px + 0.5, py + 0.5, TILE - 1, TILE - 1);
      break;
    case 'L':
      c.fillStyle = '#e8e0c8';
      c.fillRect(px, py, TILE, TILE);
      c.fillStyle = '#d8cdaa';
      c.fillRect(px, py + TILE - 2, TILE, 2);
      c.fillRect(px + TILE - 2, py, 2, TILE);
      break;
    case 'W':
      c.fillStyle = '#2b6fb5';
      c.fillRect(px, py, TILE, TILE);
      c.strokeStyle = '#88c0e8';
      c.lineWidth = 1.5;
      for (let i = 0; i < 3; i++) {
        c.beginPath();
        c.moveTo(px + 4, py + 8 + i * 8);
        c.bezierCurveTo(px + TILE/3, py + 4 + i * 8, px + TILE*2/3, py + 12 + i * 8, px + TILE - 4, py + 8 + i * 8);
        c.stroke();
      }
      break;
    case 'S':
      c.fillStyle = '#d8c285';
      c.fillRect(px, py, TILE, TILE);
      c.fillStyle = '#c8b075';
      c.fillRect(px + 3, py + 6, 2, 2);
      c.fillRect(px + TILE - 10, py + TILE - 12, 2, 2);
      break;
    case 'd':
      c.fillStyle = '#3a2a14';
      c.fillRect(px, py, TILE, TILE);
      c.fillStyle = '#7a5a32';
      c.fillRect(px + 4, py + 4, TILE - 8, TILE - 4);
      c.fillStyle = '#f0c000';
      c.fillRect(px + TILE - 10, py + TILE/2 - 1, 3, 3);
      break;
    default:
      c.fillStyle = '#222';
      c.fillRect(px, py, TILE, TILE);
  }
}

function drawNpc(c, npc, px, py) {
  if (npc.type === 'P') {
    // professor - white lab coat
    c.fillStyle = '#fafafa'; c.fillRect(px + 6, py + 12, 20, 18);
    c.fillStyle = '#f0c6a0'; c.beginPath(); c.arc(px + 16, py + 10, 7, 0, Math.PI*2); c.fill();
    c.fillStyle = '#aaa';    c.fillRect(px + 10, py + 4, 12, 5);
    c.fillStyle = '#111';    c.fillRect(px + 13, py + 11, 2, 2); c.fillRect(px + 17, py + 11, 2, 2);
  } else if (npc.type === 'H') {
    c.fillStyle = '#f55b6a'; c.fillRect(px + 6, py + 12, 20, 18);
    c.fillStyle = '#f0c6a0'; c.beginPath(); c.arc(px + 16, py + 10, 7, 0, Math.PI*2); c.fill();
    c.fillStyle = '#fff';    c.fillRect(px + 12, py + 4, 8, 6);
    c.fillStyle = '#f55b6a'; c.fillRect(px + 15, py + 5, 2, 4); c.fillRect(px + 13, py + 6, 6, 2);
    c.fillStyle = '#111';    c.fillRect(px + 13, py + 11, 2, 2); c.fillRect(px + 17, py + 11, 2, 2);
  } else {
    c.fillStyle = '#5a8a55'; c.fillRect(px + 6, py + 12, 20, 18);
    c.fillStyle = '#f0c6a0'; c.beginPath(); c.arc(px + 16, py + 10, 7, 0, Math.PI*2); c.fill();
    c.fillStyle = '#4a3a2a'; c.fillRect(px + 10, py + 3, 12, 6);
    c.fillStyle = '#111';    c.fillRect(px + 13, py + 11, 2, 2); c.fillRect(px + 17, py + 11, 2, 2);
  }
}

function drawPlayer(c, px, py, dir, walkPhase) {
  // shadow
  c.fillStyle = 'rgba(0,0,0,0.25)';
  c.beginPath(); c.ellipse(px + 16, py + 30, 10, 3, 0, 0, Math.PI*2); c.fill();
  // body
  c.fillStyle = '#c7322a'; c.fillRect(px + 8, py + 14, 16, 14);
  // head
  c.fillStyle = '#f0c6a0'; c.beginPath(); c.arc(px + 16, py + 10, 7, 0, Math.PI*2); c.fill();
  // cap
  c.fillStyle = '#1f3a8a'; c.fillRect(px + 9, py + 3, 14, 6);
  c.fillRect(px + 17, py + 7, 7, 2);
  // eyes/face per direction
  c.fillStyle = '#111';
  if (dir === 'down')  { c.fillRect(px + 13, py + 11, 2, 2); c.fillRect(px + 17, py + 11, 2, 2); }
  if (dir === 'up')    { /* back of head */ }
  if (dir === 'left')  { c.fillRect(px + 11, py + 11, 2, 2); }
  if (dir === 'right') { c.fillRect(px + 19, py + 11, 2, 2); }
  // legs (walk phase)
  c.fillStyle = '#1f3a8a';
  const off = walkPhase ? 2 : 0;
  c.fillRect(px + 10, py + 28, 5, 4 - off);
  c.fillRect(px + 17, py + 28, 5, 4 - (off ? 0 : 0));
  if (walkPhase) {
    c.fillRect(px + 10, py + 28, 5, 2);
    c.fillRect(px + 17, py + 28, 5, 4);
  }
}

// ============== RENDER ==============

let walkPhase = 0;
let walkAnim = 0;  // 0..1 between tiles

function render() {
  const map = MAPS[state.map];
  const layout = map.layout;
  const mapW = Math.max(...layout.map(r => r.length));
  const mapH = layout.length;

  const px = state.player.x;
  const py = state.player.y;
  // smooth offset during walk
  let ox = 0, oy = 0;
  if (walkAnim > 0 && walkAnim < 1) {
    const t = 1 - walkAnim;
    if (state.player.dir === 'left')  ox = +t;
    if (state.player.dir === 'right') ox = -t;
    if (state.player.dir === 'up')    oy = +t;
    if (state.player.dir === 'down')  oy = -t;
  }

  let camX = px + ox - Math.floor(VIEW_W / 2);
  let camY = py + oy - Math.floor(VIEW_H / 2);
  camX = Math.max(0, Math.min(camX, mapW - VIEW_W));
  camY = Math.max(0, Math.min(camY, mapH - VIEW_H));

  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, cvs.width, cvs.height);

  for (let y = 0; y < VIEW_H; y++) {
    for (let x = 0; x < VIEW_W; x++) {
      const mx = Math.floor(camX) + x;
      const my = Math.floor(camY) + y;
      const t = tileAt(state.map, mx, my);
      const sx = (x - (camX - Math.floor(camX))) * TILE;
      const sy = (y - (camY - Math.floor(camY))) * TILE;
      drawTile(ctx, t, sx, sy);
    }
  }
  // npcs
  const npcs = map.npcs || {};
  for (const key in npcs) {
    const [ny, nx] = key.split('_').map(Number);
    if (npcs[key].defeatedFlag && state.flags[npcs[key].defeatedFlag]) {
      // still draw the npc even after defeat
    }
    const sx = (nx - camX) * TILE;
    const sy = (ny - camY) * TILE;
    if (sx > -TILE && sx < cvs.width && sy > -TILE && sy < cvs.height) {
      drawNpc(ctx, npcs[key], sx, sy);
    }
  }
  // player
  const playerSx = (px + ox - camX) * TILE;
  const playerSy = (py + oy - camY) * TILE;
  drawPlayer(ctx, playerSx, playerSy, state.player.dir, walkPhase);

  // HUD
  ui.hudMap.textContent = MAPS[state.map].name;
}

// ============== DIALOG ==============

function showDialog(lines, after) {
  state.mode = 'dialog';
  state.dialogQueue = Array.isArray(lines) ? lines.slice() : [String(lines)];
  state.dialogAfter = after || null;
  advanceDialog();
}

function advanceDialog() {
  if (state.dialogQueue.length === 0) {
    hideDialog();
    const cb = state.dialogAfter; state.dialogAfter = null;
    state.mode = 'overworld';
    if (cb) cb();
    return;
  }
  const line = state.dialogQueue.shift();
  ui.dialogText.textContent = line;
  ui.dialog.classList.remove('hidden');
}

function hideDialog() { ui.dialog.classList.add('hidden'); }

// ============== INTERACTION ==============

function facingTile(p) {
  let dx = 0, dy = 0;
  if (p.dir === 'up') dy = -1;
  else if (p.dir === 'down') dy = 1;
  else if (p.dir === 'left') dx = -1;
  else if (p.dir === 'right') dx = 1;
  return { x: p.x + dx, y: p.y + dy };
}

function interact() {
  const t = facingTile(state.player);
  const map = MAPS[state.map];
  const npc = (map.npcs || {})[`${t.y}_${t.x}`];
  if (!npc) return;
  // starter scene
  if (npc.starter && !state.flags.starterChosen) {
    showDialog(npc.lines, () => openStarterPick());
    return;
  }
  // healer
  if (npc.type === 'H') {
    showDialog([...npc.lines, 'Your flock is fully healed!'], () => {
      for (const b of state.party) {
        b.hp = b.stats.hp;
        for (const m of b.moves) m.pp = m.maxPp;
      }
      save();
    });
    return;
  }
  // trainer
  if (npc.battle && !state.flags['def_' + npc.name]) {
    showDialog(npc.lines, () => startTrainerBattle(npc));
    return;
  }
  showDialog(npc.lines);
}

// ============== MOVEMENT ==============

function tryMove(dir) {
  state.player.dir = dir;
  const t = facingTile(state.player);
  // warp from current tile (before moving)
  const map = MAPS[state.map];
  // attempt step
  if (!isWalkable(state.map, t.x, t.y)) return;
  state.player.x = t.x;
  state.player.y = t.y;
  walkAnim = 1;
  walkPhase ^= 1;
  state.steps++;

  // warp on new tile
  const w = (map.warps || {})[`${t.y}_${t.x}`];
  if (w) {
    state.map = w.map;
    state.player.x = w.x;
    state.player.y = w.y;
    save();
    return;
  }
  // encounter check on tall grass
  if (tileAt(state.map, t.x, t.y) === ENCOUNTER_TILE) {
    if (Math.random() < 0.14 && state.party.length > 0) {
      const wild = rollEncounter(MAPS[state.map].encounters);
      if (wild) startWildBattle(wild);
    }
  }
}

// ============== STARTER PICK ==============

function openStarterPick() {
  state.mode = 'starter';
  ui.starter.classList.remove('hidden');
  ui.starterBox.innerHTML = '';
  const opts = [
    ['cardinal', 'A bold, fiery Sun-type. The pride of Oak Ridge.'],
    ['bluebird', 'A graceful Sky/Water dual-type. Calm and adaptive.'],
    ['goldfinch','A quick Forest/Storm starter. Small but electric.'],
  ];
  for (const [id, desc] of opts) {
    const sp = SPECIES[id];
    const el = document.createElement('div');
    el.className = 'starter-card';
    const c = document.createElement('canvas');
    c.width = 96; c.height = 96;
    const cc = c.getContext('2d');
    cc.imageSmoothingEnabled = false;
    drawBird(cc, id, 0, 0, 96, 'right', 0);
    el.appendChild(c);
    const nm = document.createElement('div');
    nm.className = 'starter-name';
    nm.innerHTML = `<b>${sp.full}</b><br>` + sp.types.map(t => typeBadge(t)).join(' ');
    el.appendChild(nm);
    const dx = document.createElement('div');
    dx.className = 'starter-desc';
    dx.textContent = desc;
    el.appendChild(dx);
    const btn = document.createElement('button');
    btn.textContent = 'Choose';
    btn.onclick = () => chooseStarter(id);
    el.appendChild(btn);
    ui.starterBox.appendChild(el);
  }
}

function typeBadge(t) {
  return `<span class="type-badge" style="background:${TYPE_COLORS[t]}">${t}</span>`;
}

function chooseStarter(id) {
  const bird = makeBird(id, 5);
  state.party.push(bird);
  state.flags.starterChosen = true;
  ui.starter.classList.add('hidden');
  save();
  showDialog([
    `You chose ${SPECIES[id].full}!`,
    'Prof. Cedar gave you 8 Bird Nets and a few Sunflower seeds.',
    'Head south to Route 1 to find more wild birds!',
  ]);
}

// ============== BATTLE ==============

function startWildBattle(enemy) {
  state.mode = 'battle';
  state.battle = {
    type: 'wild',
    enemy,
    active: firstHealthy(state.party),
    log: [],
    phase: 'menu', // menu | moves | bag | party | anim | end
    pendingPlayerMove: null,
    pendingEnemyMove: null,
    flashTimer: 0,
    captureMode: null,
    flashSide: null,
    end: null,
  };
  if (state.battle.active === null) {
    // shouldn't happen if started normally
    state.battle.active = 0;
  }
  pushLog(`A wild ${SPECIES[enemy.species].full} appeared!`);
  pushLog(`Go, ${state.party[state.battle.active].name}!`);
  showBattleUI();
}

function startTrainerBattle(npc) {
  state.mode = 'battle';
  const team = npc.battle.team.map(([sp, lv]) => makeBird(sp, lv));
  state.battle = {
    type: 'trainer',
    trainerName: npc.name,
    npcKey: npc.name,
    enemyTeam: team,
    enemyIdx: 0,
    enemy: team[0],
    active: firstHealthy(state.party),
    log: [],
    phase: 'menu',
    pendingPlayerMove: null,
    pendingEnemyMove: null,
    flashTimer: 0,
    flashSide: null,
    defeated: npc.defeated || ['You won!'],
    end: null,
  };
  if (state.battle.active === null) state.battle.active = 0;
  pushLog(`${npc.name} sent out ${SPECIES[team[0].species].full}!`);
  pushLog(`Go, ${state.party[state.battle.active].name}!`);
  showBattleUI();
}

function firstHealthy(party) {
  for (let i = 0; i < party.length; i++) if (party[i].hp > 0) return i;
  return null;
}

function pushLog(msg) { state.battle.log.push(msg); }

function showBattleUI() {
  ui.battle.classList.remove('hidden');
  renderBattle();
}

function hideBattleUI() {
  ui.battle.classList.add('hidden');
}

function renderBattle() {
  const b = state.battle;
  const player = state.party[b.active];
  const enemy = b.enemy;
  // boxes
  ui.bPlayer.innerHTML = battleBoxHTML(player, false);
  ui.bEnemy.innerHTML  = battleBoxHTML(enemy, true);
  // sprites
  const psp = document.getElementById('player-sprite-cv');
  const esp = document.getElementById('enemy-sprite-cv');
  const pc = psp.getContext('2d'), ec = esp.getContext('2d');
  pc.imageSmoothingEnabled = false; ec.imageSmoothingEnabled = false;
  pc.clearRect(0,0,psp.width,psp.height);
  ec.clearRect(0,0,esp.width,esp.height);
  if (b.flashSide !== 'player' || b.flashTimer % 6 < 3) drawBird(pc, player.species, 0, 0, 144, 'right');
  if (b.flashSide !== 'enemy'  || b.flashTimer % 6 < 3) drawBird(ec, enemy.species,  0, 0, 144, 'left');

  // log
  ui.bLog.innerHTML = b.log.slice(-3).map(l => `<div>${l}</div>`).join('');

  // menu
  ui.bMenu.classList.toggle('hidden', b.phase !== 'menu');
  ui.bMoves.classList.toggle('hidden', b.phase !== 'moves');
  ui.bBag.classList.toggle('hidden', b.phase !== 'bag');
  ui.bParty.classList.toggle('hidden', b.phase !== 'party');

  if (b.phase === 'moves') {
    ui.bMoves.innerHTML = '';
    for (let i = 0; i < 4; i++) {
      const m = player.moves[i];
      const div = document.createElement('div');
      div.className = 'move-btn';
      if (!m) { div.classList.add('empty'); div.textContent = '—'; }
      else {
        div.innerHTML = `<b>${m.name}</b><div class="small">${m.type} • ${m.pp}/${m.maxPp} PP</div>`;
        div.style.borderColor = TYPE_COLORS[m.type];
        if (m.pp <= 0) div.classList.add('disabled');
        else div.onclick = () => playerChooseMove(i);
      }
      ui.bMoves.appendChild(div);
    }
    const back = document.createElement('div');
    back.className = 'move-btn back';
    back.textContent = 'Back';
    back.onclick = () => { b.phase = 'menu'; renderBattle(); };
    ui.bMoves.appendChild(back);
  }
  if (b.phase === 'bag') {
    ui.bBag.innerHTML = '';
    for (const k in state.bag) {
      if (state.bag[k] <= 0) continue;
      const it = ITEMS[k];
      const div = document.createElement('div');
      div.className = 'bag-btn';
      div.innerHTML = `<b>${it.name}</b> ×${state.bag[k]}<div class="small">${it.desc}</div>`;
      div.onclick = () => playerUseItem(k);
      ui.bBag.appendChild(div);
    }
    const back = document.createElement('div');
    back.className = 'bag-btn back';
    back.textContent = 'Back';
    back.onclick = () => { b.phase = 'menu'; renderBattle(); };
    ui.bBag.appendChild(back);
  }
  if (b.phase === 'party') {
    ui.bParty.innerHTML = '';
    state.party.forEach((bird, i) => {
      const div = document.createElement('div');
      div.className = 'party-btn';
      const hpPct = Math.max(0, bird.hp / bird.stats.hp);
      div.innerHTML = `
        <b>${bird.name}</b> Lv${bird.level}
        <div class="hpbar"><div style="width:${hpPct*100}%; background:${hpPct>0.5?'#5cba3a':hpPct>0.2?'#f5b53a':'#d04030'}"></div></div>
        <div class="small">HP ${Math.max(0,bird.hp)}/${bird.stats.hp} • ${bird.types.join('/')}</div>`;
      if (i === b.active) div.classList.add('current');
      if (bird.hp <= 0) div.classList.add('fainted');
      else if (i !== b.active) div.onclick = () => playerSwap(i);
      ui.bParty.appendChild(div);
    });
    const back = document.createElement('div');
    back.className = 'party-btn back';
    back.textContent = 'Back';
    back.onclick = () => { b.phase = 'menu'; renderBattle(); };
    ui.bParty.appendChild(back);
  }
}

function battleBoxHTML(bird, isEnemy) {
  const sp = SPECIES[bird.species];
  const pct = Math.max(0, bird.hp / bird.stats.hp);
  const color = pct>0.5?'#5cba3a':pct>0.2?'#f5b53a':'#d04030';
  const hpText = isEnemy ? '' : `<div class="small">HP ${Math.max(0,bird.hp)}/${bird.stats.hp}</div>`;
  return `
    <div class="bbox-name"><b>${sp.full}</b> Lv${bird.level}</div>
    <div>${bird.types.map(t => typeBadge(t)).join(' ')}</div>
    <div class="hpbar"><div style="width:${pct*100}%; background:${color}"></div></div>
    ${hpText}
  `;
}

// --- battle actions ---

function playerChooseMove(i) {
  const b = state.battle;
  const player = state.party[b.active];
  const m = player.moves[i];
  if (!m || m.pp <= 0) return;
  b.pendingPlayerMove = i;
  resolveTurn();
}

function chooseEnemyMove() {
  const b = state.battle;
  const enemy = b.enemy;
  const avail = enemy.moves.filter(m => m.pp > 0);
  if (!avail.length) return -1;
  // simple: weighted toward higher power, biased toward STAB
  const weighted = avail.map(m => {
    let w = (m.power || 30) + 10;
    if (enemy.types.includes(m.type)) w *= 1.4;
    return w;
  });
  const total = weighted.reduce((a,b)=>a+b,0);
  let r = Math.random() * total;
  for (let i = 0; i < avail.length; i++) {
    r -= weighted[i];
    if (r <= 0) return enemy.moves.indexOf(avail[i]);
  }
  return enemy.moves.indexOf(avail[0]);
}

function calcDamage(attacker, defender, move) {
  if (move.cat === 'stat') return 0;
  const atk = move.cat === 'phys' ? attacker.stats.atk : attacker.stats.atk;
  const def = defender.stats.def;
  const stab = attacker.types.includes(move.type) ? 1.5 : 1.0;
  const eff = typeEffectiveness(move.type, defender.types);
  const rand = 0.85 + Math.random() * 0.15;
  const crit = Math.random() < 1/16 ? 1.5 : 1;
  const atkMod = Math.pow(1.5, attacker.statMods.atk || 0);
  const defMod = Math.pow(1.5, defender.statMods.def || 0);
  const base = ((((2 * attacker.level / 5) + 2) * (move.power) * (atk * atkMod) / (def * defMod)) / 50) + 2;
  return { dmg: Math.max(1, Math.floor(base * stab * eff * rand * crit)), eff, crit: crit > 1 };
}

function applyStatusEffect(attacker, effect) {
  if (effect === 'raiseAtk') {
    attacker.statMods.atk = Math.min(6, (attacker.statMods.atk||0) + 1);
    pushLog(`${attacker.name}'s Attack rose!`);
  } else if (effect === 'raiseDef') {
    attacker.statMods.def = Math.min(6, (attacker.statMods.def||0) + 1);
    pushLog(`${attacker.name}'s Defense rose!`);
  } else if (effect === 'raiseSpd') {
    attacker.statMods.spd = Math.min(6, (attacker.statMods.spd||0) + 1);
    pushLog(`${attacker.name}'s Speed rose!`);
  }
}

function speedOf(b) {
  return b.stats.spd * Math.pow(1.5, b.statMods.spd || 0);
}

async function resolveTurn() {
  const b = state.battle;
  const player = state.party[b.active];
  const enemy = b.enemy;
  const playerMoveIdx = b.pendingPlayerMove;
  const enemyMoveIdx = chooseEnemyMove();
  const playerMove = player.moves[playerMoveIdx];
  const enemyMove = enemy.moves[enemyMoveIdx];

  b.phase = 'anim';
  renderBattle();

  // order
  const playerFirst = speedOf(player) >= speedOf(enemy);
  const order = playerFirst ? ['player', 'enemy'] : ['enemy', 'player'];

  for (const who of order) {
    if (player.hp <= 0 || enemy.hp <= 0) continue;
    if (who === 'player') {
      await doMove(player, enemy, playerMove, 'player', 'enemy');
    } else {
      await doMove(enemy, player, enemyMove, 'enemy', 'player');
    }
  }

  // post-turn resolution
  if (enemy.hp <= 0) {
    pushLog(`Wild ${SPECIES[enemy.species].full} fainted!`);
    renderBattle();
    await sleep(700);
    const xp = Math.floor((SPECIES[enemy.species].xpYield || 50) * enemy.level / 7);
    grantXp(player, xp);
    renderBattle();
    await sleep(700);
    if (b.type === 'trainer') {
      b.enemyIdx++;
      if (b.enemyIdx < b.enemyTeam.length) {
        b.enemy = b.enemyTeam[b.enemyIdx];
        pushLog(`${b.trainerName} sent out ${SPECIES[b.enemy.species].full}!`);
        renderBattle();
        await sleep(700);
        b.phase = 'menu';
        b.pendingPlayerMove = null;
        renderBattle();
        return;
      } else {
        for (const ln of b.defeated) pushLog(ln);
        state.flags['def_' + b.npcKey] = true;
        renderBattle();
        await sleep(900);
      }
    }
    endBattle('win');
    return;
  }
  if (player.hp <= 0) {
    pushLog(`${player.name} fainted!`);
    renderBattle();
    await sleep(700);
    const next = firstHealthy(state.party);
    if (next !== null) {
      b.active = next;
      pushLog(`Go, ${state.party[next].name}!`);
      renderBattle();
      await sleep(700);
      b.phase = 'menu';
      b.pendingPlayerMove = null;
      renderBattle();
      return;
    } else {
      pushLog('All your birds have fainted!');
      renderBattle();
      await sleep(900);
      endBattle('lose');
      return;
    }
  }
  b.phase = 'menu';
  b.pendingPlayerMove = null;
  renderBattle();
}

async function doMove(attacker, defender, move, atkSide, defSide) {
  pushLog(`${attacker.name} used ${move.name}!`);
  move.pp = Math.max(0, move.pp - 1);
  renderBattle();
  await sleep(450);
  if (Math.random() * 100 > move.acc) {
    pushLog(`${attacker.name}'s attack missed!`);
    renderBattle();
    await sleep(500);
    return;
  }
  if (move.cat === 'stat') {
    applyStatusEffect(attacker, move.effect);
    renderBattle();
    await sleep(500);
    return;
  }
  const { dmg, eff, crit } = calcDamage(attacker, defender, move);
  defender.hp = Math.max(0, defender.hp - dmg);
  state.battle.flashSide = defSide;
  state.battle.flashTimer = 12;
  await flash();
  if (crit) pushLog('A critical hit!');
  if (eff > 1) pushLog("It's super effective!");
  else if (eff > 0 && eff < 1) pushLog("It's not very effective...");
  else if (eff === 0) pushLog('It had no effect...');
  renderBattle();
  await sleep(500);
}

function flash() {
  return new Promise(res => {
    const b = state.battle;
    const t = setInterval(() => {
      b.flashTimer--;
      renderBattle();
      if (b.flashTimer <= 0) { clearInterval(t); b.flashSide = null; res(); }
    }, 50);
  });
}

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

function grantXp(bird, amount) {
  bird.xp += amount;
  pushLog(`${bird.name} gained ${amount} XP!`);
  const newLv = levelFromXp(bird.xp);
  while (bird.level < newLv) {
    bird.level++;
    const sp = SPECIES[bird.species];
    // recompute stats
    const oldHp = bird.stats.hp;
    bird.stats = {
      hp:  calcStat(sp.base.hp,  bird.level, true),
      atk: calcStat(sp.base.atk, bird.level),
      def: calcStat(sp.base.def, bird.level),
      spd: calcStat(sp.base.spd, bird.level),
    };
    bird.hp += (bird.stats.hp - oldHp);
    pushLog(`${bird.name} reached Lv ${bird.level}!`);
    // learn moves
    for (const [lv, mv] of sp.learnset) {
      if (lv === bird.level) {
        const known = bird.moves.find(m => m.id === mv);
        if (!known) {
          const md = MOVES[mv];
          const newMove = { id: mv, name: md.name, type: md.type, power: md.power, acc: md.acc, pp: md.pp, maxPp: md.pp, cat: md.cat, effect: md.effect };
          if (bird.moves.length < 4) {
            bird.moves.push(newMove);
            pushLog(`${bird.name} learned ${md.name}!`);
          } else {
            bird.moves.shift();
            bird.moves.push(newMove);
            pushLog(`${bird.name} forgot a move and learned ${md.name}!`);
          }
        }
      }
    }
  }
}

function playerUseItem(key) {
  const b = state.battle;
  if (state.bag[key] <= 0) return;
  const it = ITEMS[key];
  if (it.type === 'capture') {
    if (b.type === 'trainer') {
      pushLog("You can't capture another tamer's bird!");
      b.phase = 'menu'; renderBattle();
      return;
    }
    state.bag[key]--;
    attemptCapture(it);
  } else if (it.type === 'heal') {
    // open party submenu for heal target
    b.phase = 'party';
    b.healWith = key;
    renderBattle();
    return;
  }
}

async function attemptCapture(item) {
  const b = state.battle;
  const enemy = b.enemy;
  const sp = SPECIES[enemy.species];
  pushLog(`You threw a ${item.name}!`);
  b.phase = 'anim';
  renderBattle();
  await sleep(700);
  // catch formula (simplified Gen 1): a = ((3 * maxHP - 2 * currentHP) * catchRate * bonus) / (3 * maxHP)
  const hpFactor = (3 * enemy.stats.hp - 2 * enemy.hp) / (3 * enemy.stats.hp);
  const a = hpFactor * sp.catchRate * item.catchBonus;
  // shake check
  let shakes = 0;
  for (let i = 0; i < 4; i++) {
    pushLog(shakes === 0 ? 'The net wobbles...' : '...wobbles again...');
    renderBattle();
    await sleep(550);
    if (Math.random() * 255 < a) shakes++;
    else break;
  }
  if (shakes >= 4) {
    pushLog(`Gotcha! ${sp.full} was caught!`);
    renderBattle();
    await sleep(900);
    if (state.party.length < 6) {
      state.party.push(enemy);
      pushLog(`${sp.full} was added to your flock!`);
    } else {
      pushLog('Your flock is full, but it was logged.');
    }
    renderBattle();
    await sleep(800);
    endBattle('caught');
  } else {
    pushLog(`The wild ${sp.full} broke free!`);
    renderBattle();
    await sleep(700);
    // enemy gets a free turn
    const enemyMoveIdx = chooseEnemyMove();
    const enemyMove = enemy.moves[enemyMoveIdx];
    const player = state.party[b.active];
    if (enemyMove) await doMove(enemy, player, enemyMove, 'enemy', 'player');
    if (player.hp <= 0) {
      pushLog(`${player.name} fainted!`);
      renderBattle();
      await sleep(700);
      const next = firstHealthy(state.party);
      if (next !== null) { b.active = next; pushLog(`Go, ${state.party[next].name}!`); }
      else { endBattle('lose'); return; }
    }
    b.phase = 'menu';
    renderBattle();
  }
}

function playerSwap(i) {
  const b = state.battle;
  if (b.healWith) {
    const key = b.healWith;
    const it = ITEMS[key];
    const target = state.party[i];
    if (target.hp <= 0 && it.heal) {
      pushLog("That bird is fainted - use a different item.");
      b.phase = 'menu'; b.healWith = null; renderBattle(); return;
    }
    if (target.hp >= target.stats.hp) {
      pushLog(`${target.name} is at full HP.`);
      b.phase = 'menu'; b.healWith = null; renderBattle(); return;
    }
    state.bag[key]--;
    target.hp = Math.min(target.stats.hp, target.hp + it.heal);
    pushLog(`${target.name} recovered ${it.heal} HP.`);
    b.healWith = null;
    b.phase = 'anim';
    renderBattle();
    // enemy gets a turn
    (async () => {
      await sleep(700);
      const enemyMoveIdx = chooseEnemyMove();
      const enemyMove = b.enemy.moves[enemyMoveIdx];
      const player = state.party[b.active];
      if (enemyMove) await doMove(b.enemy, player, enemyMove, 'enemy', 'player');
      if (player.hp <= 0) {
        pushLog(`${player.name} fainted!`);
        renderBattle();
        await sleep(700);
        const next = firstHealthy(state.party);
        if (next !== null) { b.active = next; pushLog(`Go, ${state.party[next].name}!`); }
        else { endBattle('lose'); return; }
      }
      b.phase = 'menu';
      renderBattle();
    })();
    return;
  }
  // swap active
  const old = b.active;
  b.active = i;
  pushLog(`Come back, ${state.party[old].name}!`);
  pushLog(`Go, ${state.party[i].name}!`);
  b.phase = 'anim';
  renderBattle();
  // enemy gets a free turn
  (async () => {
    await sleep(700);
    const enemyMoveIdx = chooseEnemyMove();
    const enemyMove = b.enemy.moves[enemyMoveIdx];
    const player = state.party[b.active];
    if (enemyMove) await doMove(b.enemy, player, enemyMove, 'enemy', 'player');
    if (player.hp <= 0) {
      pushLog(`${player.name} fainted!`);
      renderBattle();
      await sleep(700);
      const next = firstHealthy(state.party);
      if (next !== null) { b.active = next; pushLog(`Go, ${state.party[next].name}!`); }
      else { endBattle('lose'); return; }
    }
    b.phase = 'menu';
    renderBattle();
  })();
}

function playerRun() {
  const b = state.battle;
  if (b.type === 'trainer') {
    pushLog("You can't flee from a tamer battle!");
    return;
  }
  const player = state.party[b.active];
  const odds = (speedOf(player) * 32) / (speedOf(b.enemy) / 4) + 30;
  if (Math.random() * 256 < odds) {
    pushLog('Got away safely!');
    renderBattle();
    setTimeout(() => endBattle('flee'), 700);
  } else {
    pushLog("Couldn't escape!");
    b.phase = 'anim';
    renderBattle();
    (async () => {
      await sleep(500);
      const enemyMoveIdx = chooseEnemyMove();
      const enemyMove = b.enemy.moves[enemyMoveIdx];
      const p = state.party[b.active];
      if (enemyMove) await doMove(b.enemy, p, enemyMove, 'enemy', 'player');
      if (p.hp <= 0) {
        pushLog(`${p.name} fainted!`);
        renderBattle();
        await sleep(700);
        const next = firstHealthy(state.party);
        if (next !== null) { b.active = next; pushLog(`Go, ${state.party[next].name}!`); }
        else { endBattle('lose'); return; }
      }
      b.phase = 'menu';
      renderBattle();
    })();
  }
}

function endBattle(outcome) {
  hideBattleUI();
  state.battle = null;
  // reset stat mods on party
  for (const b of state.party) b.statMods = { atk: 0, def: 0, spd: 0 };
  state.mode = 'overworld';
  save();
  if (outcome === 'lose') {
    showDialog([
      'You blacked out!',
      'You scurried back to Oak Ridge.',
    ], () => {
      state.map = 'oakridge';
      state.player.x = 7; state.player.y = 9;
      for (const b of state.party) {
        b.hp = b.stats.hp;
        for (const m of b.moves) m.pp = m.maxPp;
      }
      save();
    });
  }
}

// ============== MENU ==============

function openMenu() {
  state.mode = 'menu';
  ui.menu.classList.remove('hidden');
  renderMenu();
}

function closeMenu() {
  ui.menu.classList.add('hidden');
  state.mode = 'overworld';
}

function renderMenu() {
  ui.menuParty.innerHTML = '<h3>Your Flock</h3>';
  if (state.party.length === 0) {
    ui.menuParty.innerHTML += '<div class="small">No birds yet — visit Prof. Cedar!</div>';
  }
  state.party.forEach((bird, i) => {
    const sp = SPECIES[bird.species];
    const pct = Math.max(0, bird.hp / bird.stats.hp);
    const color = pct>0.5?'#5cba3a':pct>0.2?'#f5b53a':'#d04030';
    const div = document.createElement('div');
    div.className = 'menu-bird';
    const next = xpForLevel(bird.level + 1);
    const cur = xpForLevel(bird.level);
    const xpPct = (bird.xp - cur) / Math.max(1, next - cur);
    div.innerHTML = `
      <canvas width="64" height="64" class="thumb"></canvas>
      <div class="grow">
        <b>${sp.full}</b> Lv${bird.level} ${bird.types.map(t => typeBadge(t)).join(' ')}
        <div class="hpbar"><div style="width:${pct*100}%; background:${color}"></div></div>
        <div class="small">HP ${Math.max(0,bird.hp)}/${bird.stats.hp} • ATK ${bird.stats.atk} DEF ${bird.stats.def} SPD ${bird.stats.spd}</div>
        <div class="xpbar"><div style="width:${xpPct*100}%"></div></div>
        <div class="small">Moves: ${bird.moves.map(m => `<span style="color:${TYPE_COLORS[m.type]}">${m.name}</span> (${m.pp}/${m.maxPp})`).join(', ')}</div>
      </div>
    `;
    ui.menuParty.appendChild(div);
    const thumb = div.querySelector('canvas');
    const tc = thumb.getContext('2d');
    tc.imageSmoothingEnabled = false;
    drawBird(tc, bird.species, 0, 0, 64, 'right');
  });
  ui.menuBag.innerHTML = '<h3>Bag</h3>';
  for (const k in state.bag) {
    if (state.bag[k] <= 0) continue;
    const it = ITEMS[k];
    const d = document.createElement('div');
    d.className = 'menu-item';
    d.innerHTML = `<b>${it.name}</b> ×${state.bag[k]} <div class="small">${it.desc}</div>`;
    ui.menuBag.appendChild(d);
  }
}

// ============== TITLE ==============

document.getElementById('btn-new').onclick = () => {
  localStorage.removeItem('tnbird-save');
  Object.assign(state, {
    mode: 'overworld',
    map: 'oakridge',
    player: { x: 7, y: 12, dir: 'up', name: 'Ash' },
    party: [],
    bag: { 'birdnet': 8, 'biggernet': 2, 'berry': 5 },
    flags: { starterChosen: false },
    dialogQueue: [], dialogAfter: null, battle: null, steps: 0,
  });
  ui.title.classList.add('hidden');
  showDialog([
    'Welcome to Tennessee Bird Tamer!',
    'You live in Oak Ridge — a quiet town in the foothills.',
    'Visit Prof. Cedar in her lab to choose your first bird!',
  ]);
};

document.getElementById('btn-load').onclick = () => {
  if (load()) {
    ui.title.classList.add('hidden');
    state.mode = 'overworld';
  } else {
    alert('No save found.');
  }
};

// ============== UPDATE LOOP ==============

let lastFrame = performance.now();
let walkCooldown = 0;

function update(dt) {
  if (state.mode === 'overworld') {
    if (walkAnim > 0) walkAnim = Math.max(0, walkAnim - dt * 8);
    if (walkAnim === 0 && walkCooldown <= 0) {
      const moveKeys = {
        up:    ['arrowup', 'w'],
        down:  ['arrowdown', 's'],
        left:  ['arrowleft', 'a'],
        right: ['arrowright', 'd'],
      };
      let dir = null;
      for (const d of ['up','down','left','right']) {
        if (moveKeys[d].some(k => keys[k] || keyOnce[k])) { dir = d; break; }
      }
      if (dir) {
        tryMove(dir);
        for (const k of moveKeys[dir]) keyOnce[k] = false;
        walkCooldown = 0.14;
      }
    }
    walkCooldown -= dt;
    if (consumeKey(' ') || consumeKey('enter') || consumeKey('z')) {
      interact();
    }
    if (consumeKey('escape') || consumeKey('m')) {
      openMenu();
    }
  } else if (state.mode === 'dialog') {
    if (consumeKey(' ') || consumeKey('enter') || consumeKey('z')) advanceDialog();
  } else if (state.mode === 'menu') {
    if (consumeKey('escape') || consumeKey('m')) closeMenu();
  } else if (state.mode === 'battle') {
    const b = state.battle;
    if (b && b.phase === 'menu') {
      if (consumeKey('1') || consumeKey('z') || consumeKey(' ')) { b.phase = 'moves'; renderBattle(); }
      if (consumeKey('2')) { b.phase = 'bag'; renderBattle(); }
      if (consumeKey('3')) { b.phase = 'party'; renderBattle(); }
      if (consumeKey('4') || consumeKey('escape')) { playerRun(); }
    } else if (b && (b.phase === 'moves' || b.phase === 'bag' || b.phase === 'party')) {
      if (consumeKey('escape')) { b.phase = 'menu'; renderBattle(); }
    }
  }
}

function loop(now) {
  const dt = Math.min(0.1, (now - lastFrame) / 1000);
  lastFrame = now;
  update(dt);
  render();
  requestAnimationFrame(loop);
}

// battle menu buttons
document.getElementById('btn-fight').onclick = () => { state.battle.phase = 'moves'; renderBattle(); };
document.getElementById('btn-bag').onclick   = () => { state.battle.phase = 'bag';   renderBattle(); };
document.getElementById('btn-party').onclick = () => { state.battle.phase = 'party'; renderBattle(); };
document.getElementById('btn-run').onclick   = () => { playerRun(); };

requestAnimationFrame(loop);
