const test = require('node:test'), assert = require('node:assert');
// ENGINE=blood runs the same checks on the Blood rules
const E = require(process.env.ENGINE === 'blood' ? '../blood/node.js' : '../web/engine.js');
const pack = (el, vals, fx = 'blast') => ({ id: 1, el, name: 'x', dist: 'normal', min: 0, max: 5, done: [], cards: vals.map(v => ({ v, fx })) });
const rich = (n, o) => { const r = E.newRun(o); for (let i = 0; i < n; i++) E.gainPack(r); return r; };
const spare = r => r.packs.find(p => p.at === null).id;

test('fire burns the two lowest cards but never empties a pack', () => {
  const p = pack('air', [0, 1, 4, 5]);
  E.combine('fire', p);
  assert.deepEqual(
    p.cards.map((c) => c.v),
    [4, 5],
  );
  E.combine('fire', p);
  E.combine('fire', p);
  assert.equal(p.cards.length, 1);
});
test('air changes the curve and keeps the range', () => {
  const p = pack('fire', [1, 2, 3]);
  E.combine('air', p);
  assert.notEqual(p.dist, 'normal');
  assert.equal(p.max, 5);
  for (const c of p.cards) assert.ok(c.v >= 0 && c.v <= 5);
});
test('water changes every effect and keeps values', () => {
  const p = pack('fire', [1, 2, 3]);
  E.combine('water', p);
  assert.deepEqual(
    p.cards.map((c) => c.v),
    [1, 2, 3],
  );
  assert.ok(p.cards.every((c) => c.fx !== 'blast'));
});
test('earth rolls a new maximum from 6 to 13 and scales values to fit', () => {
  const seen = new Set();
  for (let i = 0; i < 500; i++) {
    const p = pack('fire', [0, 3, 5]);
    E.combine('earth', p);
    seen.add(p.max);
    assert.deepEqual(p.cards.map(c => c.v), [0, Math.round((3 * p.max) / 5), p.max]);
  }
  assert.deepEqual([...seen].sort((a, b) => a - b), [6, 7, 8, 9, 10, 11, 12, 13]);
});
test('earth helps low packs, hurts high ones, and never climbs past 13', () => {
  assert.deepEqual(E.earthOdds({ max: 5 }), { up: 1, down: 0 });
  assert.deepEqual(E.earthOdds({ max: 8 }), { up: 5 / 8, down: 2 / 8 });
  assert.deepEqual(E.earthOdds({ max: 13 }), { up: 0, down: 7 / 8 });
  const p = pack('fire', [1, 3, 5]);
  for (let i = 0; i < 200; i++) { E.combine('earth', p); assert.ok(p.max <= 13 && p.cards.every(c => c.v <= 13)); }
});
test('a run starts with 3 packs in 1 neutral drone, and can spare only one of them', () => {
  const r = E.newRun(), ids = r.packs.map(p => p.id);
  assert.deepEqual([r.packs.length, r.drones.length, r.drones[0].aff], [3, 1, null]);
  assert.ok(E.canFly(r) && E.canBurn(r, ids[0]));
  r.packs[0].el = 'fire';
  assert.equal(E.canBurn(r, ids[0], ids[1]), false); // fire would also thin the target
  assert.ok(E.burnForDrone(r, ids[0]));
  assert.equal(E.burnForDrone(r, ids[1]), false);
});
test('a drone needs 10 cards, and matching cards count double', () => {
  const r = E.newRun(), d = r.drones[0];
  r.packs.forEach((p, i) => { p.el = 'fire'; p.at = i ? null : 0; });
  assert.equal(E.canFly(r), false);
  d.aff = 'fire';
  assert.ok(E.canFly(r));
  r.packs[0].cards.pop();
  assert.equal(E.canFly(r), false);
  d.aff = 'air';
  r.packs[1].at = 0;
  assert.equal(E.power(E.loaded(r, 0), d.aff), 9);
});
test('changing affinity is refused if it would ground the run', () => {
  const r = rich(1), d = r.drones[0];
  r.packs.forEach(p => (p.el = 'fire'));
  r.packs = r.packs.slice(0, 2);
  Object.assign(r.packs[1], { el: 'air' });
  Object.assign(d, { aff: 'fire', burned: ['air', 'air'] });
  assert.ok(E.canBurn(r, r.packs[1].id));
  assert.equal(E.burnOnDrone(r, r.packs[1].id, 0), false);
});
test('affinity is the most burned element, or the last if all differ', () => {
  assert.equal(E.affinityFrom(['fire', 'air', 'fire']), 'fire');
  assert.equal(E.affinityFrom(['fire', 'air', 'water']), 'water');
});
test('affinity takes 3 packs and can be changed by burning 3 more', () => {
  const r = rich(6), burn = el => { const id = spare(r); E.packOf(r, id).el = el; E.burnOnDrone(r, id, 0); };
  burn('fire'); burn('fire');
  assert.equal(r.drones[0].aff, null);
  burn('fire');
  assert.equal(r.drones[0].aff, 'fire');
  burn('air'); burn('air');
  assert.equal(r.drones[0].aff, 'fire');
  burn('air');
  assert.equal(r.drones[0].aff, 'air');
});
test('new drones cost 5, 10, then 15 packs', () => {
  const r = rich(40);
  for (const [i, cost] of [5, 10, 15].entries()) {
    assert.equal(E.droneCost(r), cost);
    const before = r.packs.length;
    for (let n = 1; n < cost; n++) E.burnForDrone(r, spare(r));
    assert.equal(r.drones.length, i + 1);
    E.burnForDrone(r, spare(r));
    assert.equal(r.drones.length, i + 2);
    assert.equal(before - r.packs.length, cost);
  }
});
test('a win gives 2 packs', () => {
  const r = E.newRun();
  E.winRound(r, E.startFight(r));
  assert.deepEqual([r.packs.length, r.round], [5, 2]);
});
test('affinity boosts matching cards, unless the opponent shares the element', () => {
  const c = { v: 4, el: 'fire' }, g = E.startFight(E.newRun());
  g.fi = 1;
  assert.equal(E.valueOn(g, c, { aff: 'fire' }), 6);
  assert.equal(E.valueOn(g, c, { aff: null }), 4);
  g.fi = 0;
  assert.equal(E.valueOn(g, c, { aff: 'fire' }), 4);
});
test('each drone draws 4 and plays 2 of its own cards', () => {
  const g = E.startFight(E.newRun({ hand: 4 })), u = g.units[0];
  g.foe.hp = 999;
  u.hand.forEach(c => (c.fx = 'plate'));
  assert.equal(u.hand.length, 4);
  assert.ok(E.play(g, 0, 0) && E.play(g, 0, 0));
  assert.equal(E.play(g, 0, 0), false);
});
const foeAt = (round, o) => { const r = E.newRun(o); Object.assign(r, { round, foe: 0 }); return E.makeFoe(r); };
test('opponents grow, bosses come every 4 rounds and stand out', () => {
  assert.equal(foeAt(1).hp, E.FOES[0].hp);
  assert.ok(foeAt(3).hp > foeAt(2).hp && foeAt(7).hp > foeAt(6).hp);
  assert.deepEqual([3, 4, 5, 8].map(n => foeAt(n).boss), [false, true, false, true]);
  assert.ok(foeAt(4).hp > foeAt(5).hp);
});

// ---- Fusions ----
const card = (mark, src, o) => ({ v: 4, fx: 'blast', el: 'fire', mark, src, pid: +src.split(':')[0], ...o });
function battle(hand) {
  const r = E.newRun();
  r.found.push('improvise');
  const g = E.startFight(r), u = g.units[0];
  g.foe.hp = g.foe.max = 999;
  Object.assign(u, { hand, draw: [], disc: [] });
  return { r, g, u };
}
test('only the five real symbols can be made, from two different marks', () => {
  const made = [];
  E.MARKS.forEach((a, i) => E.MARKS.slice(i).forEach(b => made.push(E.fusionOf(a, b))));
  assert.deepEqual(made.filter(Boolean).sort(), Object.keys(E.FUSIONS).sort());
  assert.equal(E.fusionOf('circle', 'circle'), undefined);
  assert.equal(E.fusionOf('dart', 'circle'), 'iron');
});
test('improvising plays both cards for one action, once per turn, and adds Spare Parts', () => {
  const { g, u } = battle([card('circle', '0:0'), card('dart', '0:1'), card('circle', '0:2'), card('bar', '0:3')]);
  assert.equal(E.improvise(g, 0, 0, 2), false);
  assert.ok(E.improvise(g, 0, 0, 1));
  assert.equal(g.foe.hp, 999 - 12);
  assert.equal(u.plays, 1);
  assert.equal(u.disc.filter(c => c.spare).length, 1);
  assert.equal(E.improvise(g, 0, 0, 1), false);
});
test('a fusion cannot be fused again', () => {
  const f = E.fuse(card('circle', '0:0'), card('dart', '0:1'));
  assert.equal(E.canFuse(f, card('circle', '0:2')), false);
});
test('unreinforced fusions cost both cards', () => {
  const { r, g } = battle([card('circle', '0:0'), card('dart', '1:0')]);
  E.improvise(g, 0, 0, 1);
  const w = E.winRound(r, g);
  assert.deepEqual([w.kept, w.lost], [[], 2]);
  assert.deepEqual([0, 1, 2].map(i => E.packOf(r, i).cards.length), [4, 4, 5]);
});
test('reinforcing needs Spare Parts and an action, and keeps the fusion', () => {
  const { r, g, u } = battle([card('circle', '0:0'), card('dart', '1:0')]);
  E.improvise(g, 0, 0, 1);
  u.hand = [u.disc[0]];
  assert.equal(E.reinforce(g, 0, 0), false);
  u.hand.push(u.disc[1]);
  assert.ok(E.reinforce(g, 0, 0));
  assert.equal(u.plays, 0);
  assert.equal(u.hand.length, 1);
  const w = E.winRound(r, g), kept = E.packOf(r, 0).cards.find(c => c.fusion);
  assert.deepEqual([w.kept, w.lost], [[{ fusion: 'iron', name: 'Iron Twin Blast' }], 0]);
  assert.equal(kept.v, 8);
  E.combine('earth', E.packOf(r, 0));
  assert.equal(kept.v, kept.bits[0].v + kept.bits[1].v);
});
test('a run can always continue after a win, even if every card was fused away', () => {
  const r = E.newRun(), g = E.startFight(r);
  g.fusions = r.packs.flatMap(p => p.cards.map((c, i) => ({ card: {}, src: [p.id + ':' + i], solid: false })));
  E.winRound(r, g);
  assert.ok(E.cardCount(r.packs) >= 10);
});

// ---- Discoveries ----
const fused = (key, v = 8) => ({ v, bits: [{ v: 4, fx: 'blast', el: 'fire' }, { v: 4, fx: 'jam', el: 'air' }], el: 'fire', pid: 0, fusion: 'iron', solid: false, key });
test('improvise is locked until the first boss is beaten, and a new run starts clean', () => {
  const r = E.newRun();
  let g = E.startFight(r);
  Object.assign(g.units[0], { hand: [card('circle', '0:0'), card('dart', '0:1')] });
  assert.equal(E.improvise(g, 0, 0, 1), false);
  for (let i = 0; i < 3; i++) assert.equal(E.winRound(r, E.startFight(r)).prize, null);
  assert.equal(E.winRound(r, E.startFight(r)).prize, 'improvise');
  for (let i = 0; i < 4; i++) E.winRound(r, E.startFight(r));
  assert.deepEqual(r.found, ['improvise', 'weld']);
  assert.deepEqual(E.newRun().found, []);
});
test('a polished opponent is offered once per act from act 2, and is optional', () => {
  const r = E.newRun(), offered = [];
  for (let i = 0; i < 16; i++) {
    if (r.rare !== null) {
      offered.push(Math.ceil(r.round / 4));
      const plain = E.makeFoe(r);
      E.choosePolished(r, true);
      assert.ok(E.makeFoe(r).hard && E.makeFoe(r).n.startsWith('Polished'));
      E.choosePolished(r, false);
      assert.deepEqual(E.makeFoe(r), plain);
    }
    E.winRound(r, E.startFight(r));
  }
  assert.deepEqual(offered, [2, 3, 4]);
});
test('beating a polished opponent gives one choice of two, and new symbols give nothing', () => {
  const { r, g } = battle([card('circle', '0:0'), card('dart', '1:0')]);
  E.improvise(g, 0, 0, 1);
  E.winRound(r, g);
  assert.deepEqual([r.offer.length, r.symbols], [0, ['iron']]);
  Object.assign(r, { rare: 0, hard: true });
  E.winRound(r, E.startFight(r));
  assert.equal(r.offer.length, 2);
  assert.equal(E.discover(r, 'weld'), false);
  assert.ok(E.discover(r, r.offer[0]));
  assert.equal(r.offer.length, 0);
});
test('with nothing left to discover, polished opponents pay 2 more packs', () => {
  const r = E.newRun();
  r.found.push('jig', 'etch', 'transplant');
  Object.assign(r, { rare: 0, hard: true });
  const w = E.winRound(r, E.startFight(r));
  assert.deepEqual([w.extra, w.packs.length, r.offer.length], [2, 4, 0]);
});
test('jig redraws a fusion and Spare Parts once per battle', () => {
  const r = E.newRun({ hand: 4 });
  r.found.push('improvise', 'jig');
  const g = E.startFight(r), u = g.units[0], total = () => u.hand.length + u.draw.length + u.disc.length;
  u.disc.push(fused(0), { spare: true });
  const n = total();
  assert.ok(E.useJig(g, 0));
  assert.ok(u.hand.some(c => c.spare) && u.hand.some(c => c.bits));
  assert.deepEqual([u.hand.length, total()], [4, n]);
  assert.equal(E.useJig(g, 0), false);
});
test('re-etch changes every mark and burns a pack', () => {
  const r = rich(1), t = r.packs[0], old = t.cards.map(c => c.mark), id = spare(r);
  assert.equal(E.burnForMarks(r, id, t.id), false);
  r.found.push('etch');
  assert.ok(E.burnForMarks(r, id, t.id));
  assert.ok(t.cards.every((c, i) => c.mark !== old[i]));
  assert.equal(r.packs.length, 3);
});
test('transplant moves only fusions, and never empties a pack', () => {
  const r = E.newRun(), [a, b] = r.packs;
  r.found.push('transplant');
  a.cards.push({ ...fused(0), solid: true });
  assert.equal(E.moveFusion(r, a.id, 0, b.id), false);
  assert.ok(E.moveFusion(r, a.id, a.cards.length - 1, b.id));
  assert.ok(b.cards.some(c => c.fusion));
  a.cards = [{ ...fused(1), solid: true }];
  assert.equal(E.moveFusion(r, a.id, 0, b.id), false);
});

test('starting packs are Fire and two other different elements, all on the normal curve', () => {
  const seen = new Set();
  for (let i = 0; i < 300; i++) {
    const r = E.newRun(), els = r.packs.map(p => p.el);
    assert.equal(new Set(els).size, 3);
    assert.ok(els.includes('fire'));
    assert.ok(r.packs.every(p => p.dist === 'normal'));
    els.forEach(e => seen.add(e));
  }
  assert.equal(seen.size, 4);
});

test('packs won later still use every curve', () => {
  const r = rich(200);
  assert.equal(new Set(r.packs.slice(3).map(p => p.dist)).size, 4);
});

// ---- Risky repeat burns ----
const withRandom = (x, fn) => { const old = Math.random; Math.random = () => x; try { return fn(); } finally { Math.random = old; } };
function twoPacks(done, el) {
  const r = rich(3), [t] = r.packs, s = r.packs.at(-1);
  t.done = done;
  s.el = el;
  return { r, t, s };
}
test('the first burn of each element is safe, repeats get riskier', () => {
  const risk = (done, el) => { const { r, t, s } = twoPacks(done, el); return +E.riskOf(r, s.id, t.id).toFixed(2); };
  assert.deepEqual([risk([], 'air'), risk(['air'], 'fire'), risk(['air', 'earth', 'water'], 'fire')], [0, 0, 0]);
  assert.deepEqual([risk(['air'], 'air'), risk(['air', 'air'], 'air'), risk(['air', 'air', 'earth'], 'earth')], [0.15, 0.3, 0.3]);
  assert.equal(risk(Array(20).fill('air'), 'air'), 0.9);
});
test('a safe burn never blows up, a failed repeat destroys both packs', () => {
  let { r, t, s } = twoPacks(['air'], 'earth');
  assert.equal(withRandom(0, () => E.burnOnPack(r, s.id, t.id)), 'done');
  ({ r, t, s } = twoPacks(['earth'], 'earth'));
  const n = r.packs.length;
  assert.equal(withRandom(0.1, () => E.burnOnPack(r, s.id, t.id)), 'lost');
  assert.equal(r.packs.length, n - 2);
  assert.equal(E.packOf(r, t.id), undefined);
  ({ r, t, s } = twoPacks(['earth'], 'earth'));
  assert.equal(withRandom(0.2, () => E.burnOnPack(r, s.id, t.id)), 'done');
  assert.deepEqual(t.done, ['earth', 'earth']);
});
test('a risky burn is refused if losing both packs would ground the run', () => {
  const r = E.newRun(), [t, s] = r.packs;
  s.el = 'earth';
  assert.ok(E.canBurn(r, s.id, t.id));
  t.done = ['earth'];
  assert.equal(E.canBurn(r, s.id, t.id), false);
});

test('fusions are named after the symbol and both effects, in order', () => {
  const f = (a, b, fx1, fx2) => E.cardName(E.fuse(card(a, '0:0', { fx: fx1 }), card(b, '0:1', { fx: fx2 })));
  assert.equal(f('circle', 'cross', 'pierce', 'ram'), 'Copper Pierce Ram');
  assert.equal(f('cross', 'circle', 'ram', 'pierce'), 'Copper Ram Pierce');
  assert.equal(f('circle', 'crescent', 'plate', 'spikes'), 'Crystal Plate Spikes');
  assert.equal(f('crescent', 'cross', 'corrode', 'corrode'), 'Lead Twin Corrode');
  assert.equal(E.cardName({ fx: 'jam' }), 'Jam');
});
