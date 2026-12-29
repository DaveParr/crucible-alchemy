// Plays whole runs with different spending plans. Usage: npm run sim [-- runs [option=value ...]]
// e.g. npm run sim -- 300 drone=6 foe=120. Add noimprovise to play without fusing.
// ENGINE=blood runs the same checks on the Blood rules
const E = require(process.env.ENGINE === 'blood' ? '../blood/node.js' : '../web/engine.js');
const [n, ...opts] = process.argv.slice(2).filter(x => !['noimprovise', 'nopolish'].includes(x));
const N = +n || 200,
  OPTS = Object.fromEntries(opts.map(x => x.split('=')).map(([k, v]) => [k, +v]));

// Greedy pilot: always makes the single play that improves this score most.
function score(g) {
  if (g.over === 'win') return 1e4;
  const k = E.move(g),
    attack = k.a ? Math.max(0, k.a + E.anger(g) - g.foe.jam) : 0;
  const hp = g.me.hp - Math.max(0, attack - g.me.sh);
  if (hp <= 0) return -500 + hp;
  const cor = Math.min((g.foe.cor * (g.foe.cor + 1)) / 2, g.foe.hp);
  return (
    -g.foe.hp -
    g.foe.sh * 0.5 +
    hp * 0.9 +
    cor * 0.8 +
    g.me.expose * 0.7 +
    (attack ? g.me.spikes * 0.8 : 0) +
    (k.a ? 0 : g.foe.jam * 0.6)
  );
}
// Copies only what a play can change, which is much faster than a deep copy
const clone = g => ({
  ...g,
  foe: { ...g.foe },
  me: { ...g.me },
  by: { ...g.by },
  fusions: g.fusions.map(f => ({ ...f })),
  units: g.units.map(u => ({
    ...u,
    hand: u.hand.map(c => (c.bits ? { ...c } : c)),
    disc: u.disc.slice(),
    draw: u.draw.slice(),
  })),
});
const stats = { made: 0, kept: 0, fights: 0 };
const POLISH = !process.argv.includes('nopolish');
const IMPROVISE = !process.argv.includes('noimprovise');
function fight(r) {
  const g = E.startFight(r);
  while (!g.over && g.turn < 60) {
    g.units.forEach((u, i) => E.useJig(g, i));
    for (;;) {
      let best = null,
        top = score(g) - 0.01;
      const consider = (fn, extra) => {
        const x = clone(g);
        if (!fn(x)) return;
        const s = score(x) + (x.over ? 0 : extra);
        if (s > top) {
          top = s;
          best = fn;
        }
      };
      g.units.forEach(
        (u, i) =>
          u.plays &&
          u.hand.forEach((c, j) => {
            if (c.spare) return;
            consider(x => E.play(x, i, j), 0);
            if (!IMPROVISE) return;
            if (c.bits) consider(x => E.reinforce(x, i, j), 12);
            else
              for (let k = j + 1; k < u.hand.length; k++)
                if (E.canFuse(c, u.hand[k])) consider(x => E.improvise(x, i, j, k), 0);
          }),
      );
      if (!best) break;
      best(g);
      if (g.over) break;
    }
    if (!g.over) E.endTurn(g);
  }
  stats.fights++;
  stats.made += g.fusions.length;
  if (g.over === 'win') stats.kept += g.fusions.filter(f => f.solid).length;
  return g;
}
const quality = (p, aff) =>
  (p.cards.reduce((a, c) => a + c.v, 0) / p.cards.length) * (p.el === aff ? 1.5 : 1);
// Loads each drone with exactly its minimum, best packs first.
function load(r) {
  r.packs.forEach(p => (p.at = null));
  r.drones.forEach((d, i) => {
    const free = r.packs.filter(p => p.at === null).sort((a, b) => quality(b, d.aff) - quality(a, d.aff));
    if (E.power(free, d.aff) < r.o.minCards) return;
    for (const p of free) if (!E.ready(r, i)) p.at = i;
  });
}
const spares = r => r.packs.filter(p => p.at === null).sort((a, b) => quality(a) - quality(b));
const MAX_RISK = 0.26; // the most this player will gamble on a repeat burn
const upgrade = r => {
  for (const s of spares(r)) {
    if (!r.packs.includes(s) || s.at !== null) continue;
    const t = r.packs
      .filter(p => p.at !== null && E.riskOf(r, s.id, p.id) <= MAX_RISK)
      .sort((a, b) => quality(a) - quality(b))[0];
    if (!t) continue;
    // Rerolling a good pack is a bad bet, so only use air and water on weak ones
    if (
      (s.el === 'fire' && t.cards.length > 2) ||
      (s.el === 'earth' && t.max <= 9) ||
      (s.el === 'air' && quality(t) < 3)
    ) {
      if (E.burnOnPack(r, s.id, t.id) === 'lost') stats.lost++;
      load(r);
    }
  }
};
const affinity = r => {
  if (!r.drones[0].aff) for (const s of spares(r)) if (!r.drones[0].aff) E.burnOnDrone(r, s.id, 0);
};
const drone = (r, max) => {
  for (const s of spares(r)) if (r.drones.length < max) E.burnForDrone(r, s.id);
};
const PLANS = {
  'affinity, then load all': r => {
    load(r);
    affinity(r);
    r.packs.forEach(p => (p.at = 0));
  },
  'drones, then share out all': r => {
    load(r);
    drone(r, 4);
    load(r);
    // Spare packs go to the drone with the fewest
    for (const p of spares(r)) {
      const n = r.drones.map((d, i) => E.loaded(r, i).length);
      p.at = n.indexOf(Math.min(...n));
    }
  },
  'load everything': r => r.packs.forEach(p => (p.at = 0)),
  'load best, spend nothing': load,
  'upgrade packs': r => {
    load(r);
    upgrade(r);
    load(r);
  },
  'affinity, then upgrades': r => {
    load(r);
    affinity(r);
    load(r);
    upgrade(r);
    load(r);
  },
  'save for a drone': r => {
    load(r);
    drone(r, 2);
    load(r);
    if (r.drones.length > 1) upgrade(r);
    load(r);
  },
};
const table = {};
for (const [name, plan] of Object.entries(PLANS)) {
  const cleared = [],
    turns = [];
  let second = 0;
  Object.assign(stats, { lost: 0, hard: 0, gate: 0, found: 0, made: 0, kept: 0, fights: 0 });
  for (let i = 0; i < N; i++) {
    const r = E.newRun(OPTS);
    while (r.round < 40) {
      plan(r);
      E.choosePolished(r, POLISH);
      if (r.hard) stats.hard++;
      if (!E.canFly(r)) throw new Error('plan left nothing flying');
      const g = fight(r);
      turns.push(g.turn);
      if (g.over !== 'win') break;
      const weld = E.weldable(r, g).sort((a, b) => b.card.v - a.card.v)[0];
      if (weld) weld.solid = true;
      E.winRound(r, g);
      while (r.offer.length) E.discover(r, r.offer[0]);
      if (r.round === r.o.boss + 1) stats.gate++;
    }
    cleared.push(r.round - 1);
    second += r.drones.length > 1;
    if (r.round > r.o.boss) stats.found += r.found.length;
  }
  const past = k => Math.round((cleared.filter(c => c >= k).length / N) * 100) + '%';
  table[name] = {
    'avg rounds won': +(cleared.reduce((a, b) => a + b) / N).toFixed(1),
    'win 1': past(1),
    'beat boss 1': Math.round((stats.gate / N) * 100) + '%',
    'wins after it': +(
      cleared.filter(c => c >= (OPTS.boss || 4)).reduce((a, c) => a + c - (OPTS.boss || 4), 0) / stats.gate
    ).toFixed(1),
    'discoveries then': +(stats.found / stats.gate).toFixed(1),
    'win 8': past(8),
    'win 12': past(12),
    turns: +(turns.reduce((a, b) => a + b) / turns.length).toFixed(1),
    'fused/fight': +(stats.made / stats.fights).toFixed(1),
    'kept/run': +(stats.kept / N).toFixed(1),
    'blew up/run': +(stats.lost / N).toFixed(2),
    'got drone 2': Math.round((second / N) * 100) + '%',
  };
}
console.table(table);
