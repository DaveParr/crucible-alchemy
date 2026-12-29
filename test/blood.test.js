// Plays the same random runs on the JavaScript rules and the Blood rules, with the same dice, and
// both set to draw 4 cards, and
// expects the same run, fight, answers and dice rolls after every step.
// RUNS=2000 node --test test/blood.test.js plays more. SEED=7 starts somewhere else.
const test = require('node:test'),
  assert = require('node:assert');
const JS = require('../web/engine.js'),
  BLOOD = require('../blood/node.js');
const RUNS = +process.env.RUNS || 20,
  SEED = +process.env.SEED || 1;

// mulberry32, counting how often it is asked
function dice(seed) {
  let a = seed >>> 0;
  const roll = () => {
    roll.count++;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  roll.count = 0;
  return roll;
}
function withDice(roll, fn) {
  const old = Math.random;
  Math.random = roll;
  try {
    return fn();
  } finally {
    Math.random = old;
  }
}
// JavaScript leaves out what is false, zero or missing. Blood writes it. The game reads both the same.
// A Spare Parts card has no number.
const ONLY_BLOOD = ['rules', 'draws'];
function plain(x) {
  if (Array.isArray(x)) return x.map(plain);
  if (!x || typeof x !== 'object') return x;
  if (x.spare) return { spare: true };
  const o = {};
  for (const k of Object.keys(x).sort())
    if (!ONLY_BLOOD.includes(k) && (x[k] || typeof x[k] === 'string')) o[k] = plain(x[k]);
  return o;
}
function same(js, blood, what) {
  const a = plain(js),
    b = plain(blood);
  // Comparing text is much quicker. The slow way only runs to explain a difference
  if (JSON.stringify(a) !== JSON.stringify(b)) assert.deepStrictEqual(b, a, what);
}
// These change the run or the fight. The rest only answer, so the states needn't be compared again
const CHANGES = /^(burnOn|burnFor|moveFusion|gainPack|choosePolished|winRound|discover|play|improvise|reinforce|useJig|endTurn)/;

const SETTINGS = {
  drone: [3, 5, 7],
  network: [0, 5],
  affinity: [1, 2, 3, 4],
  reward: [2, 3, 4],
  match: [25, 50, 75, 100],
  plays: [2, 3],
  hand: [3, 4, 5, 6],
  boss: [2, 3, 4],
  improvise: [1, 2, 3],
  risk: [0, 10, 15, 25, 35],
  minCards: [5, 8, 10],
  polished: [0, 1, 2],
  hull: [45, 60, 400],
  foe: [70, 85, 100, 115],
};
const reached = { rounds: 0, wins: 0, losses: 0 };
const calls = {};

function playRun(seed) {
  const choose = dice(seed * 7919),
    R = n => Math.floor(choose() * n),
    pick = a => a[R(a.length)];
  const a = dice(seed),
    b = dice(seed);
  // Runs a function on both, and compares what it returned, the states and the dice
  let r, g;
  const both = (name, ...args) => {
    const js = withDice(a, () => JS[name](...args.map(x => (x?.pair ? x.js : x)))),
      blood = withDice(b, () => BLOOD[name](...args.map(x => (x?.pair ? x.blood : x))));
    const what = `seed ${seed}, ${name}(${args.map(x => (x?.pair ? x.pair : typeof x === 'object' ? 'settings' : x)).join(', ')})`;
    same(js, blood, what);
    if (CHANGES.test(name)) {
      same(r.js, r.blood, what + ' run');
      if (g) same(g.js, g.blood, what + ' fight');
    }
    assert.equal(b.count, a.count, what + ' dice');
    if (js) calls[name] = (calls[name] || 0) + 1;
    return { pair: name, js, blood };
  };
  const of = (pair, get, name) => ({ pair: name, js: get(pair.js), blood: get(pair.blood) });
  const each = fn => (fn(r.js), fn(r.blood));

  const o = seed % 4 ? Object.fromEntries(Object.entries(SETTINGS).map(([k, v]) => [k, pick(v)])) : { hand: 4 };
  r = both('newRun', o);
  // Half the runs start with everything found, so that late rules get played too
  if (seed % 2) each(r => r.found.push('improvise', 'jig', 'etch', 'transplant', ...(seed % 3 ? ['weld'] : [])));

  for (let round = 0; round < 12; round++) {
    reached.rounds++;
    for (let n = R(14); n--; ) {
      const ids = r.js.packs.map(p => p.id),
        id = pick(ids),
        to = pick(ids),
        d = R(r.js.drones.length);
      const p = of(r, r => r.packs.find(p => p.id === id), 'pack'),
        i = R(p.js.cards.length);
      both('riskOf', r, id, to);
      both('canBurn', r, id);
      if (id !== to) both('canBurn', r, id, to);
      both('canBurn', r, id, undefined, d);
      both('canMove', r, p, i);
      both('cardName', of(p, p => p.cards[i], 'card'));
      both('earthOdds', p);
      both('burnable', p);
      both('power', of(r, r => r.packs, 'packs'), pick([null, ...JS.ELS]));
      both('droneCost', r);
      const w = [JS, BLOOD].map((E, k) => E.weights(k ? p.blood : p.js));
      w[0].forEach((x, k) => assert.ok(Math.abs(x - w[1][k]) <= 1e-12 * Math.max(1, x), 'weights'));
      const k = R(8);
      if (k < 3) both('burnOnPack', r, id, to);
      if (k === 3) both('burnOnDrone', r, id, d);
      if (k === 4) both('burnForDrone', r, id);
      if (k === 5) both('burnForMarks', r, id, to);
      if (k === 6) both('moveFusion', r, id, i, to);
      if (k === 7) both('gainPack', r);
    }
    // Load what can fly, then sometimes something at random
    each(r => r.packs.forEach((p, i) => (p.at = i % r.drones.length)));
    if (R(2)) {
      const at = R(r.js.packs.length);
      each(r => (r.packs[at].at = null));
    }
    if (!both('canFly', r).js) {
      each(r => r.packs.forEach(p => (p.at = 0)));
      if (!both('canFly', r).js) return;
    }
    both('makeFoe', r);
    both('choosePolished', r, R(3) > 0);
    both('makeFoe', r);
    both('isBoss', r);
    both('actOf', r);
    for (const t of ['gate', 'boss', 'common']) both('hidden', r, t);
    r.js.drones.forEach((_, i) => both('ready', r, i));

    g = both('startFight', r);
    while (!g.js.over && g.js.turn < 40) {
      for (let n = 3 + R(8); n-- && !g.js.over; ) {
        const ui = R(g.js.units.length),
          u = of(g, g => g.units[ui], 'unit'),
          i = R(u.js.hand.length + 1),
          j = R(u.js.hand.length + 1);
        const c = of(u, u => u.hand[i], 'card'),
          d = of(u, u => u.hand[j], 'other card');
        both('canImprovise', g, u);
        both('canJig', g, u);
        both('canReinforce', g, u, c);
        if (both('canFuse', c, d).js) both('fuse', c, d);
        if (c.js && !c.js.spare) {
          both('cardName', c);
          both('valueOn', g, c, u);
          both('matches', g, c, u);
        }
        const k = R(10);
        if (k < 3) both('play', g, ui, i);
        else if (k < 7) both('improvise', g, ui, i, j);
        else if (k < 9) both('reinforce', g, ui, i);
        else both('useJig', g, ui);
      }
      both('move', g);
      both('anger', g);
      both('endTurn', g);
    }
    if (g.js.over !== 'win') {
      reached.losses++;
      // Play on as if it had been won, to reach later rounds
      g.js.over = g.blood.over = 'win';
    } else reached.wins++;
    const weld = both('weldable', r, g);
    if (weld.js.length) weld.js[0].solid = weld.blood[0].solid = true;
    both('winRound', r, g);
    g = null;
    while (r.js.offer.length) both('discover', r, pick(r.js.offer));
  }
}

test('the tables match', () => {
  for (const k of ['EL', 'ELS', 'MARKS', 'FUSIONS', 'DISCOVERIES', 'MAX_DRONES', 'EARTH_MAX'])
    assert.deepStrictEqual(BLOOD[k], JS[k], k);
  // The one rule that differs: drones draw one card per loaded pack in Blood, and 4 in JavaScript
  assert.deepStrictEqual({ ...BLOOD.DEFAULTS, hand: 4 }, JS.DEFAULTS);
  assert.equal(BLOOD.DEFAULTS.hand, 0);
  same(JS.FOES, BLOOD.FOES, 'FOES');
  assert.deepStrictEqual(Object.keys(BLOOD.FX), Object.keys(JS.FX));
  for (const k in JS.FX) {
    assert.deepStrictEqual([BLOOD.FX[k].n, BLOOD.FX[k].el], [JS.FX[k].n, JS.FX[k].el]);
    for (let v = 0; v < 40; v++) assert.equal(BLOOD.FX[k].t(v), JS.FX[k].t(v));
  }
  assert.deepStrictEqual(Object.keys(BLOOD.DIST), Object.keys(JS.DIST));
  for (const k in JS.DIST) {
    assert.deepStrictEqual([BLOOD.DIST[k].n, BLOOD.DIST[k].max], [JS.DIST[k].n, JS.DIST[k].max]);
    for (let t = 0.01; t <= 1; t += 0.01) assert.ok(Math.abs(BLOOD.DIST[k].f(t) - JS.DIST[k].f(t)) < 1e-9);
  }
});
test(`${RUNS} random runs play out the same`, () => {
  for (let i = 0; i < RUNS; i++) playRun(SEED + i);
  console.log(reached, 'calls that did something:', calls);
  for (const k of ['burnOnPack', 'burnOnDrone', 'burnForDrone', 'burnForMarks', 'moveFusion', 'play', 'improvise', 'reinforce', 'useJig', 'discover'])
    assert.ok(calls[k], `${k} never did anything`);
});
