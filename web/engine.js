const EL = {
  fire: { name: 'Fire', op: 'Calcination', past: 'Calcined', does: 'burns away its 2 lowest cards' },
  air: {
    name: 'Air',
    op: 'Sublimation',
    past: 'Sublimed',
    does: 'rerolls its values on a different curve, keeping its range',
  },
  water: {
    name: 'Water',
    op: 'Dissolution',
    past: 'Dissolved',
    does: 'rerolls its effects, drawing from all four elements',
  },
  earth: {
    name: 'Earth',
    op: 'Coagulation',
    past: 'Coagulated',
    does: 'regenerates its range, with a new maximum from 6 to 13, and scales its values to fit',
  },
};
const ELS = Object.keys(EL),
  half = v => Math.ceil(v / 2);
const FX = {
  blast: { el: 'fire', n: 'Blast', t: v => `Deal ${v + 2} damage` },
  pierce: { el: 'fire', n: 'Pierce', t: v => `Deal ${v} damage, ignoring shield` },
  overload: { el: 'fire', n: 'Overload', t: v => `Deal ${2 * v} damage, lose 3 hull` },
  corrode: { el: 'air', n: 'Corrode', t: v => `Add ${half(v) + 1} corrosion` },
  jam: { el: 'air', n: 'Jam', t: v => `Next enemy attack is ${v + 2} weaker` },
  expose: { el: 'air', n: 'Expose', t: v => `Your next damage card deals ${v + 3} more` },
  repair: { el: 'water', n: 'Repair', t: v => `Restore ${v + 1} hull` },
  siphon: { el: 'water', n: 'Siphon', t: v => `Deal ${half(v) + 1} damage, restore ${half(v)} hull` },
  recycle: { el: 'water', n: 'Recycle', t: v => `Gain ${half(v) + 1} shield, draw 2` },
  plate: { el: 'earth', n: 'Plate', t: v => `Gain ${v + 3} shield` },
  ram: { el: 'earth', n: 'Ram', t: v => `Deal ${half(v)} damage plus your shield` },
  spikes: { el: 'earth', n: 'Spikes', t: v => `Gain ${half(v) + 1} shield. If attacked, deal ${v} back` },
};
const DIST = {
  power: { n: 'Power', f: t => t ** -1.3, max: [8, 11] },
  log: { n: 'Log', f: t => Math.log(1 + 9 * t), max: [4, 6] },
  normal: { n: 'Normal', f: t => Math.exp(-(((t - 0.5) / 0.18) ** 2) / 2), max: [5, 8] },
  bimodal: {
    n: 'Bimodal',
    f: t => Math.exp(-(((t - 0.1) / 0.13) ** 2) / 2) + Math.exp(-(((t - 0.9) / 0.13) ** 2) / 2),
    max: [6, 9],
  },
};
const FOES = [
  {
    n: 'Cinder Choir',
    el: 'fire',
    hp: 46,
    d: 'Charges up, then hits very hard.',
    m: [{ a: 6 }, { a: 7 }, { charge: 1 }, { a: 15 }],
  },
  {
    n: 'Basalt Synod',
    el: 'earth',
    hp: 40,
    d: 'Hides behind heavy shields.',
    m: [{ s: 5, a: 5 }, { a: 9 }, { s: 8, a: 3 }, { a: 9 }],
  },
  {
    n: 'Vapour Court',
    el: 'air',
    hp: 46,
    d: 'Makes your hull leak every turn.',
    m: [{ l: 2, a: 3 }, { a: 7 }, { l: 2, a: 5 }, { a: 8 }],
  },
];
const NAMES = {
  fire: ['Slag kit', 'Kiln scraps', 'Flare crate'],
  air: ['Vent tangle', 'Static bag', 'Bellows box'],
  water: ['Coolant jug', 'Sump tin', 'Drip feed'],
  earth: ['Hull offcuts', 'Ballast bin', 'Rivet tray'],
};
// Simple marks on cards. Two cards fuse only if their marks make one of these historical symbols.
const MARKS = ['circle', 'crescent', 'cross', 'dart', 'bar'];
const FUSIONS = {
  copper: { n: 'Copper', of: ['circle', 'cross'] },
  iron: { n: 'Iron', of: ['circle', 'dart'] },
  salt: { n: 'Salt', of: ['circle', 'bar'] },
  congelation: { n: 'Crystal', of: ['circle', 'crescent'] },
  lead: { n: 'Lead', of: ['crescent', 'cross'] },
};
// A fusion is named after its symbol and both effects, in the order they happen: Copper Pierce Ram, Iron Twin Blast
function cardName(c) {
  if (!c.bits) return FX[c.fx].n;
  const [a, b] = c.bits.map(x => FX[x.fx].n);
  return `${FUSIONS[c.fusion].n} ${a === b ? 'Twin ' + a : a + ' ' + b}`;
}
const fusionOf = (a, b) =>
  Object.keys(FUSIONS).find(k => a !== b && FUSIONS[k].of.includes(a) && FUSIONS[k].of.includes(b));

const R = n => Math.floor(Math.random() * n),
  pick = a => a[R(a.length)],
  copy = x => JSON.parse(JSON.stringify(x));
const shuffle = a => {
  for (let i = a.length - 1; i > 0; i--) {
    const j = R(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const weights = p => {
  const n = p.max - p.min + 1;
  return Array.from({ length: n }, (_, i) => DIST[p.dist].f((i + 0.5) / n));
};
const roll = p => {
  const w = weights(p);
  let u = Math.random() * w.reduce((a, b) => a + b);
  for (let i = 0; i < w.length; i++) if ((u -= w[i]) <= 0) return p.min + i;
  return p.max;
};
function makePack(id, el, name, size, dist = pick(Object.keys(DIST))) {
  const [a, b] = DIST[dist].max,
    p = { id, el, name, dist, min: R(2), max: a + R(b - a + 1), done: [] };
  const pool = Object.keys(FX).filter(k => FX[k].el === el);
  p.cards = Array.from({ length: size }, () => ({ v: roll(p), fx: pick(pool), mark: pick(MARKS) }));
  sort(p);
  return p;
}
const sort = p => p.cards.sort((a, b) => a.v - b.v);
const burnable = p => Math.min(2, p.cards.length - 1);
// A fused card has bits: the two effects it was made from. Its v is their total.
const total = c => c.bits.reduce((a, b) => a + b.v, 0);
const eachEffect = (p, fn) =>
  p.cards.forEach(c => {
    (c.bits || [c]).forEach(fn);
    if (c.bits) c.v = total(c);
  });
// Earth rolls a new maximum in this span: good for low packs, a gamble for high ones, and never endless
const EARTH_MAX = [6, 13];
function earthOdds(p) {
  const all = Array.from({ length: EARTH_MAX[1] - EARTH_MAX[0] + 1 }, (_, i) => EARTH_MAX[0] + i);
  return {
    up: all.filter(m => m > p.max).length / all.length,
    down: all.filter(m => m < p.max).length / all.length,
  };
}
function combine(el, p) {
  if (el === 'fire') p.cards.splice(0, burnable(p));
  if (el === 'air') {
    p.dist = pick(Object.keys(DIST).filter(d => d !== p.dist));
    eachEffect(p, c => (c.v = roll(p)));
  }
  if (el === 'water') eachEffect(p, c => (c.fx = pick(Object.keys(FX).filter(f => f !== c.fx))));
  if (el === 'earth') {
    const m = p.max;
    p.max = EARTH_MAX[0] + R(EARTH_MAX[1] - EARTH_MAX[0] + 1);
    eachEffect(p, c => (c.v = Math.round((c.v * p.max) / m)));
  }
  p.done.push(el);
  sort(p);
}

// ---- The run: packs are the only currency ----
// Raise this whenever a rule changes how a run starts or plays. Runs begun under a lower number offer a fresh start.
const RULES = 9;
const DEFAULTS = {
  size: 5, // cards per pack
  start: 3, // packs at the start of a run
  reward: 2, // packs per win
  affinity: 3, // packs burned to set a drone's affinity
  drone: 5, // packs burned to build the first extra drone
  network: 5, // packs added to that for every one built after it, as the command network gets harder to run
  hand: 4, // cards each drone draws per turn
  plays: 2, // cards each drone plays per turn
  match: 50, // affinity bonus, percent
  hull: 45,
  risk: 15, // percent added each time a pack takes an element it already has
  minCards: 10, // cards a drone needs to fly. Cards matching its affinity count double
  polished: 1, // polished opponents on offer per act, from act 2
  boss: 4, // a boss every this many rounds. The first one guards Improvise
  improvise: 1, // fusions per turn, across all drones
  foe: 100, // enemy strength, percent
};
// Found during a run and gone when it ends
const DISCOVERIES = {
  improvise: { n: 'Improvise', tier: 'gate', d: 'Fuse two cards in battle when their marks make a symbol.' },
  weld: { n: 'Field weld', tier: 'boss', d: 'After each win, reinforce one fusion for free.' },
  jig: { n: 'Jig', tier: 'common', d: 'Once per battle, redraw a hand that holds a fusion and Spare Parts.' },
  etch: { n: 'Re-etch', tier: 'common', d: 'Burn a pack to reroll the marks on another pack.' },
  transplant: {
    n: 'Transplant',
    tier: 'common',
    d: 'Move reinforced fusions between packs, between battles.',
  },
};
const has = (r, k) => r.found.includes(k);
const hidden = (r, tier) => Object.keys(DISCOVERIES).filter(k => DISCOVERIES[k].tier === tier && !has(r, k));
const isBoss = r => r.round % r.o.boss === 0;
const actOf = r => Math.ceil(r.round / r.o.boss);

const MAX_DRONES = 4;

const newDrone = () => ({ aff: null, burned: [] });
const loaded = (r, i) => r.packs.filter(p => p.at === i);
const cardCount = ps => ps.reduce((a, p) => a + p.cards.length, 0);
// What a set of packs is worth to a drone: one per card, or two if the pack matches its affinity
const power = (ps, aff) => ps.reduce((a, p) => a + p.cards.length * (aff && p.el === aff ? 2 : 1), 0);
const ready = (r, i) => power(loaded(r, i), r.drones[i].aff) >= r.o.minCards;
const canFly = r => r.drones.some((d, i) => ready(r, i));
// Chance that burning a pack on another destroys both. The first burn of each element is safe. Repeats cost
// 15%, then 30%, 45% and so on, counting every repeat that pack has already taken.
function riskOf(r, id, target) {
  const { done } = packOf(r, target);
  if (!done.includes(packOf(r, id).el)) return 0;
  return Math.min(0.9, (r.o.risk / 100) * (done.length - new Set(done).size + 1));
}
// A burn must leave enough cards to fly at least one drone, so a run can't get stuck.
// target: the pack being changed, if any. di: the drone whose affinity is being set, if any.
function canBurn(r, id, target, di) {
  const p = packOf(r, id),
    lost = target !== undefined && p.el === 'fire' ? burnable(packOf(r, target)) : 0;
  // A risky burn can cost both packs, so the run must survive that too
  const risky = target !== undefined && riskOf(r, id, target) > 0;
  const left = r.packs
    .filter(x => x !== p && !(risky && x.id === target))
    .map(x => (x.id === target ? { el: x.el, cards: x.cards.slice(lost) } : x));
  return r.drones.some((d, i) => {
    const sets = i === di && d.burned.length + 1 >= r.o.affinity;
    return power(left, sets ? affinityFrom([...d.burned, p.el]) : d.aff) >= r.o.minCards;
  });
}

function gainPack(r, el = pick(ELS), dist) {
  const used = r.packs.map(p => p.name);
  const free = NAMES[el].filter(n => !used.includes(n));
  const p = makePack(r.nextId++, el, pick(free.length ? free : NAMES[el]), r.o.size, dist);
  p.at = null;
  r.packs.push(p);
  return p;
}
// Picks the next opponent. One round per act, from act 2, also offers a polished one: harder, but it carries a discovery.
function nextFoe(r) {
  const last = r.hard ? r.rare : r.foe,
    per = r.o.boss;
  r.foe = pick([0, 1, 2].filter(i => i !== last));
  r.rare = null;
  r.hard = false;
  const step = (r.round - 1) % per;
  if (step === 0)
    r.shine =
      actOf(r) < 2 ? [] : shuffle(Array.from({ length: per - 1 }, (_, i) => i)).slice(0, r.o.polished);
  if (r.shine.includes(step)) r.rare = pick([0, 1, 2].filter(i => i !== r.foe));
}
function choosePolished(r, on) {
  r.hard = !!on && r.rare !== null;
}
function newRun(o) {
  const r = {
    o: { ...DEFAULTS, ...o },
    rules: RULES,
    round: 1,
    packs: [],
    drones: [newDrone()],
    fund: 0,
    found: [], // discoveries
    symbols: [], // symbols made so far
    picks: 0, // discoveries still to choose
    offer: [], // the choices on show
    shine: [], // which rounds of this act offer a polished opponent
    foe: null,
    rare: null, // the polished opponent on offer
    hard: false, // taking it on
    nextId: 0,
  };
  // Starting packs all differ, one is always Fire, and all use the normal curve
  const others = shuffle(ELS.filter(e => e !== 'fire'));
  for (const el of shuffle(['fire', ...others].slice(0, r.o.start))) gainPack(r, el, 'normal').at = 0;
  nextFoe(r);
  return r;
}
const packOf = (r, id) => r.packs.find(p => p.id === id);
const spend = (r, id) => {
  const p = packOf(r, id);
  r.packs = r.packs.filter(x => x !== p);
  return p;
};

// Returns 'done', 'lost' if both packs were destroyed, or false if it isn't allowed
function burnOnPack(r, id, target) {
  if (id === target || !canBurn(r, id, target)) return false;
  const risk = riskOf(r, id, target),
    { el } = spend(r, id);
  if (Math.random() < risk) {
    spend(r, target);
    return 'lost';
  }
  combine(el, packOf(r, target));
  return 'done';
}
// Re-etch: burn a pack to reroll another pack's marks. Fused cards keep their symbol.
function burnForMarks(r, id, target) {
  if (!has(r, 'etch') || id === target || !canBurn(r, id)) return false;
  spend(r, id);
  for (const c of packOf(r, target).cards) if (c.mark) c.mark = pick(MARKS.filter(m => m !== c.mark));
  return true;
}
// Transplant: move a fusion to another pack. A pack can't be emptied this way.
const canMove = (r, p, i) =>
  has(r, 'transplant') && r.packs.length > 1 && p.cards.length > 1 && !!p.cards[i]?.fusion;
function moveFusion(r, id, i, target) {
  const p = packOf(r, id),
    t = packOf(r, target);
  if (id === target || !canMove(r, p, i)) return false;
  t.cards.push(...p.cards.splice(i, 1));
  sort(t);
  return true;
}
// Puts up to two undiscovered choices on show
function makeOffer(r) {
  r.offer = r.picks ? shuffle(hidden(r, 'common')).slice(0, 2) : [];
}
function discover(r, k) {
  if (!r.offer.includes(k)) return false;
  r.found.push(k);
  r.picks--;
  makeOffer(r);
  return true;
}
// The element burned most often wins. If every pack was different, the last one decides.
function affinityFrom(burned) {
  const count = e => burned.filter(x => x === e).length,
    top = Math.max(...burned.map(count));
  return [...burned].reverse().find(e => count(e) === top);
}
function burnOnDrone(r, id, i) {
  if (!canBurn(r, id, undefined, i)) return false;
  const d = r.drones[i];
  d.burned.push(spend(r, id).el);
  if (d.burned.length >= r.o.affinity) {
    d.aff = affinityFrom(d.burned);
    d.burned = [];
  }
  return true;
}
const droneCost = r => r.o.drone + r.o.network * (r.drones.length - 1);
function burnForDrone(r, id) {
  if (!canBurn(r, id) || r.drones.length >= MAX_DRONES) return false;
  spend(r, id);
  r.fund++;
  finishDrones(r);
  return true;
}
function finishDrones(r) {
  while (r.drones.length < MAX_DRONES && r.fund >= droneCost(r)) {
    r.fund -= droneCost(r);
    r.drones.push(newDrone());
  }
}
// After a win, cards used to improvise are gone for good. Reinforced fusions take their place.
function settleFusions(r, g) {
  const gone = new Set(g.fusions.flatMap(f => f.src));
  for (const p of r.packs) p.cards = p.cards.filter((c, i) => !gone.has(p.id + ':' + i));
  for (const f of g.fusions.filter(f => f.solid)) {
    const { v, fx, bits, fusion } = f.card,
      p = packOf(r, f.card.pid);
    p.cards.push({ v, fx, bits: bits.map(({ v, fx, el }) => ({ v, fx, el })), fusion, solid: true });
    sort(p);
  }
  r.packs = r.packs.filter(p => p.cards.length); // a pack with no cards left is gone too
  return {
    kept: g.fusions.filter(f => f.solid).map(f => ({ fusion: f.card.fusion, name: cardName(f.card) })),
    lost: g.fusions.filter(f => !f.solid).length * 2,
  };
}
// Scores a won fight: fusions settle, discoveries and packs arrive. Returns what changed.
function winRound(r, g) {
  const fusions = settleFusions(r, g);
  r.symbols.push(...new Set(g.fusions.map(f => f.card.fusion).filter(k => !r.symbols.includes(k))));
  // Bosses and polished opponents carry discoveries
  const prize = isBoss(r) && (hidden(r, 'gate')[0] || hidden(r, 'boss')[0]),
    earned = r.hard || (isBoss(r) && !prize) ? 1 : 0;
  if (prize) r.found.push(prize);
  const room = Math.min(earned, hidden(r, 'common').length - r.picks),
    extra = (earned - room) * 2; // nothing left to find, so salvage packs instead
  r.picks += room;
  if (!r.offer.length) makeOffer(r);
  r.round++;
  nextFoe(r);
  const packs = Array.from({ length: r.o.reward + extra }, () => gainPack(r).id);
  // Improvising can eat a whole deck. Salvage extra packs until something can fly.
  while (!r.drones.some(d => power(r.packs, d.aff) >= r.o.minCards)) packs.push(gainPack(r).id);
  return { packs, prize: prize || null, extra, ...fusions };
}

// ---- One fight ----
// Opponents grow slowly at first, then faster, to keep up with extra drones
const growHull = x => 1 + 0.12 * x + 0.012 * x * x;
const growAttack = x => 1 + 0.08 * x + 0.005 * x * x;
const BOSS = 1.3; // bosses are this much stronger
const POLISHED = 1.2; // and polished opponents this much
const FUSED = 1.1; // after the first boss, offsets the power that fusions add
const EASE = 0.5; // growth also slows then, to leave time to use discoveries
function makeFoe(r) {
  const fi = r.hard ? r.rare : r.foe,
    f = FOES[fi],
    gate = r.o.boss - 1,
    past = r.round - 1 - gate,
    x = past > 0 ? gate + past * EASE : r.round - 1;
  const k = (r.o.foe / 100) * (past > 0 ? FUSED : 1) * (isBoss(r) ? BOSS : r.hard ? POLISHED : 1),
    hp = k * growHull(x),
    at = k * growAttack(x);
  return {
    fi,
    n: (r.hard ? 'Polished ' : '') + f.n + (isBoss(r) ? ' flagship' : ''),
    boss: isBoss(r),
    hard: r.hard,
    hp: Math.round(f.hp * hp),
    m: f.m.map(x => ({
      ...x,
      ...(x.a && { a: Math.round(x.a * at) }),
      ...(x.s && { s: Math.round(x.s * at) }),
      ...(x.l && { l: Math.round(x.l * at) }),
    })),
  };
}
function startFight(r) {
  const f = makeFoe(r);
  const units = r.drones.flatMap((d, i) =>
    !ready(r, i)
      ? []
      : [
          {
            di: i,
            aff: d.aff,
            plays: 0,
            hand: [],
            disc: [],
            draw: shuffle(
              loaded(r, i).flatMap(p =>
                p.cards.map((c, i) => ({ ...c, el: p.el, pid: p.id, src: p.id + ':' + i })),
              ),
            ),
          },
        ],
  );
  const g = {
    fi: f.fi,
    o: { ...r.o, improvise: has(r, 'improvise') ? r.o.improvise : 0 },
    jig: has(r, 'jig'), // still to use this fight
    units,
    turn: 0,
    log: '',
    by: {},
    over: '',
    fusions: [], // made this fight
    improvised: 0, // this turn
    foe: { n: f.n, boss: f.boss, hard: f.hard, hp: f.hp, max: f.hp, m: f.m, sh: 0, cor: 0, jam: 0 },
    me: { hp: r.o.hull, max: r.o.hull, sh: 0, leak: 0, spikes: 0, expose: 0 },
  };
  newTurn(g);
  return g;
}
function drawN(u, n) {
  while (n--) {
    if (!u.draw.length) {
      u.draw = shuffle(u.disc);
      u.disc = [];
    }
    if (!u.draw.length) return;
    u.hand.push(u.draw.pop());
  }
}
function newTurn(g) {
  g.turn++;
  g.improvised = 0;
  g.me.sh = g.me.spikes = 0;
  for (const u of g.units) {
    u.plays = g.o.plays;
    drawN(u, g.o.hand);
  }
}
const move = g => g.foe.m[(g.turn - 1) % 4];
const anger = g => 3 * Math.floor((g.turn - 1) / 4); // stops fights dragging on
const matches = (g, c, u) => c.el === u.aff && FOES[g.fi].el !== c.el;
const valueOn = (g, c, u) => (matches(g, c, u) ? Math.ceil(c.v * (1 + g.o.match / 100)) : c.v);
function hurt(g, n, pierce) {
  n += g.me.expose;
  g.me.expose = 0;
  return raw(g, n, pierce);
}
function raw(g, n, pierce) {
  if (!pierce) {
    const b = Math.min(n, g.foe.sh);
    g.foe.sh -= b;
    n -= b;
  }
  n = Math.min(n, g.foe.hp);
  g.foe.hp -= n;
  return n;
}
const heal = (g, n) => {
  n = Math.min(n, g.me.max - g.me.hp);
  g.me.hp += n;
  return n;
};
// Carries out one effect. Returns how much it did.
function effect(g, u, c) {
  const v = valueOn(g, c, u),
    m = g.me,
    f = g.foe;
  let s = 0;
  if (c.fx === 'blast') s = hurt(g, v + 2);
  if (c.fx === 'pierce') s = hurt(g, v, 1);
  if (c.fx === 'overload') {
    s = hurt(g, 2 * v);
    m.hp -= 3;
  }
  if (c.fx === 'corrode') f.cor += s = half(v) + 1;
  if (c.fx === 'jam') f.jam += s = v + 2;
  if (c.fx === 'expose') m.expose += s = v + 3;
  if (c.fx === 'repair') s = heal(g, v + 1);
  if (c.fx === 'siphon') s = hurt(g, half(v) + 1) + heal(g, half(v));
  if (c.fx === 'recycle') {
    m.sh += s = half(v) + 1;
    drawN(u, 2);
  }
  if (c.fx === 'plate') m.sh += s = v + 3;
  if (c.fx === 'ram') s = hurt(g, half(v) + m.sh);
  if (c.fx === 'spikes') {
    m.sh += s = half(v) + 1;
    m.spikes += v;
  }
  return s;
}
const describe = (g, c, u) => (c.bits || [c]).map(b => FX[b.fx].t(valueOn(g, b, u)));
function resolve(g, u, c) {
  g.log = `${cardName(c)}. ${describe(g, c, u).join('. ')}.`;
  for (const b of c.bits || [c]) {
    if (g.over) break;
    const pid = b.pid ?? c.pid;
    g.by[pid] = (g.by[pid] || 0) + effect(g, u, b);
    check(g);
  }
  u.disc.push(c);
}
function play(g, ui, ci) {
  const u = g.units[ui],
    c = u?.hand[ci];
  if (!c || c.spare || !u.plays || g.over) return false;
  u.hand.splice(ci, 1);
  u.plays--;
  resolve(g, u, c);
  return true;
}

// ---- Improvise and reinforce ----
const canFuse = (a, b) => !!(a && b && a !== b && a.mark && b.mark && fusionOf(a.mark, b.mark));
const canImprovise = (g, u) =>
  !g.over &&
  u.plays > 0 &&
  g.improvised < g.o.improvise &&
  u.hand.some((a, i) => u.hand.some((b, j) => j > i && canFuse(a, b)));
function fuse(a, b) {
  const bits = [a, b].map(({ v, fx, el, pid }) => ({ v, fx, el, pid }));
  return {
    v: a.v + b.v,
    fx: a.fx,
    el: a.el,
    pid: a.pid,
    bits,
    fusion: fusionOf(a.mark, b.mark),
    solid: false,
  };
}
// Merges two cards for one action and plays both effects. Shuffles in a Spare Parts card.
function improvise(g, ui, i, j) {
  const u = g.units[ui],
    a = u?.hand[i],
    b = u?.hand[j];
  if (g.over || !u?.plays || g.improvised >= g.o.improvise || !canFuse(a, b)) return false;
  const c = fuse(a, b);
  c.key = g.fusions.length;
  g.fusions.push({ card: c, src: [a.src, b.src], solid: false });
  u.hand = u.hand.filter(x => x !== a && x !== b);
  u.plays--;
  g.improvised++;
  resolve(g, u, c);
  u.disc.push({ spare: true });
  return true;
}
const canReinforce = (g, u, c) => !!(!g.over && u.plays && c?.bits && !c.solid && u.hand.some(x => x.spare));
// Uses up a Spare Parts card and an action to keep a fusion for good.
function reinforce(g, ui, i) {
  const u = g.units[ui],
    c = u?.hand[i];
  if (!u || !canReinforce(g, u, c)) return false;
  c.solid = g.fusions[c.key].solid = true;
  u.hand.splice(
    u.hand.findIndex(x => x.spare),
    1,
  );
  u.plays--;
  g.log = `${cardName(c)} is reinforced. You keep it after the battle.`;
  return true;
}
// Jig: swap the hand for a new one that holds the best loose fusion and Spare Parts
const loose = u =>
  [...u.draw, ...u.disc, ...u.hand].filter(c => c.bits && !c.solid).sort((a, b) => b.v - a.v);
const canJig = (g, u) => {
  const all = [...u.draw, ...u.disc, ...u.hand];
  const inHand = u.hand.some(c => c.spare) && u.hand.some(c => c.bits && !c.solid);
  return !g.over && g.jig && u.plays > 0 && !inHand && all.some(c => c.spare) && loose(u).length > 0;
};
function useJig(g, ui) {
  const u = g.units[ui];
  if (!u || !canJig(g, u)) return false;
  const want = [loose(u)[0], [...u.draw, ...u.disc, ...u.hand].find(c => c.spare)];
  u.disc = [...u.disc, ...u.hand].filter(c => !want.includes(c));
  u.draw = u.draw.filter(c => !want.includes(c));
  u.hand = want;
  drawN(u, g.o.hand - want.length);
  g.jig = false;
  g.log = 'The jig finds a fusion and Spare Parts.';
  return true;
}
// Field weld: after a win, one loose fusion is reinforced for free
const weldable = (r, g) => (g.over === 'win' && has(r, 'weld') ? g.fusions.filter(f => !f.solid) : []);
function check(g) {
  if (g.foe.hp <= 0) {
    g.foe.hp = 0;
    g.over = 'win';
  } else if (g.me.hp <= 0) {
    g.me.hp = 0;
    g.over = 'lose';
  }
}
function endTurn(g) {
  if (g.over) return;
  const f = g.foe,
    m = g.me,
    k = move(g),
    name = g.foe.n,
    L = [];
  for (const u of g.units) {
    u.disc.push(...u.hand);
    u.hand = [];
  }
  f.sh = 0;
  if (f.cor) {
    L.push(`Corrosion deals ${raw(g, f.cor, 1)}`);
    f.cor--;
  }
  check(g);
  if (!g.over) {
    if (k.s) {
      f.sh += k.s;
      L.push(`${name} gains ${k.s} shield`);
    }
    if (k.charge) L.push(`${name} charges its cannon`);
    if (k.a) {
      const a = Math.max(0, k.a + anger(g) - f.jam),
        b = Math.min(a, m.sh);
      f.jam = 0;
      m.sh -= b;
      m.hp -= a - b;
      L.push(`Attack for ${a}, ${b} blocked`);
      if (m.spikes) L.push(`spikes deal ${raw(g, m.spikes)} back`);
    }
    check(g);
    if (!g.over && m.leak) {
      m.hp -= m.leak;
      L.push(`you leak ${m.leak} hull`);
      m.leak--;
    }
    if (k.l) {
      m.leak += k.l;
      L.push(`${k.l} leak added`);
    }
    check(g);
  }
  g.log = L.join('. ') + '.';
  if (!g.over) newTurn(g);
}

// Lets Node (tests, simulator) load the same rules the browser uses
if (typeof module !== 'undefined')
  module.exports = {
    EL,
    ELS,
    FX,
    DIST,
    FOES,
    DEFAULTS,
    MAX_DRONES,
    droneCost,
    finishDrones,
    copy,
    shuffle,
    weights,
    makePack,
    burnable,
    combine,
    newRun,
    newDrone,
    loaded,
    ready,
    canFly,
    canBurn,
    cardName,
    RULES,
    EARTH_MAX,
    earthOdds,
    riskOf,
    cardCount,
    power,
    choosePolished,
    MARKS,
    FUSIONS,
    fusionOf,
    canFuse,
    fuse,
    canImprovise,
    improvise,
    canReinforce,
    DISCOVERIES,
    has,
    hidden,
    isBoss,
    actOf,
    discover,
    burnForMarks,
    canMove,
    moveFusion,
    canJig,
    useJig,
    weldable,
    reinforce,
    gainPack,
    packOf,
    affinityFrom,
    burnOnPack,
    burnOnDrone,
    burnForDrone,
    winRound,
    makeFoe,
    startFight,
    move,
    anger,
    matches,
    valueOn,
    play,
    endTurn,
  };
