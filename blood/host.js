// Puts the Blood rules behind the same functions as web/engine.js, so ui.js, the tests and the
// simulator can use either. No rule lives here: each function asks the module, then copies the answer
// into the objects it was given, because callers keep hold of them.
function garbagetronBlood(module, random = () => Math.random()) {
  const { exports: x } = new WebAssembly.Instance(module, { env: { garbagetron_random: () => random() } });
  x.__wasm_call_ctors?.();
  const ROOM = 1 << 20,
    out = x.blood_alloc(ROOM, 16) >>> 0,
    write = new TextEncoder(),
    read = new TextDecoder();
  function ask(op, q) {
    const text = write.encode(JSON.stringify({ op, ...q })),
      at = x.blood_alloc(text.length, 16) >>> 0;
    if (!at) throw new Error('The rules ran out of memory');
    new Uint8Array(x.memory.buffer, at, text.length).set(text);
    const n = x.garbagetron_call(at, text.length, out, ROOM) >>> 0;
    x.blood_free(at, text.length);
    if (!n) throw new Error(`The answer to ${op} didn't fit`);
    const reply = JSON.parse(read.decode(new Uint8Array(x.memory.buffer, out, n)));
    if (reply.error) throw new Error(`${op}: ${reply.error}`);
    return reply;
  }

  // ---- Copying answers back ----
  // A pack, drone or unit stays the same object while it exists
  const refill = (old, now, same) =>
    now.map((x, i) => {
      const was = same ? old.find(o => o[same] === x[same]) : old[i];
      return was ? Object.assign(was, x) : x;
    });
  const into = (r, now) =>
    Object.assign(r, now, { packs: refill(r.packs, now.packs, 'id'), drones: refill(r.drones, now.drones), o: r.o });
  const onto = (g, now) =>
    Object.assign(g, now, {
      units: refill(g.units, now.units),
      fusions: refill(g.fusions, now.fusions),
      foe: Object.assign(g.foe, now.foe),
      me: Object.assign(g.me, now.me),
      o: g.o,
    });
  function run(op, r, q) {
    const a = ask(op, { r, ...q });
    if (a.r) into(r, a.r);
    return a;
  }
  function fight(op, g, q) {
    const a = ask(op, { g, ...q });
    if (a.g) onto(g, a.g);
    return !!a.yes;
  }
  // All a card's value depends on, which is much less than the whole fight
  const small = g => ({ fi: g.fi, o: g.o });
  const plays = g => ({ over: g.over, o: g.o, improvised: g.improvised, jig: g.jig });

  // ---- Fixed tables ----
  const T = ask('tables').tables;
  const each = (o, f) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, { ...v, ...f(k) }]));
  const ELS = Object.keys(T.elements);

  return {
    EL: T.elements,
    ELS,
    FX: each(T.effects, fx => ({ t: v => ask('text', { fx, v }).text[0] })),
    DIST: each(T.curves, dist => ({ f: x => ask('curve', { dist, x }).x })),
    FOES: T.factions,
    MARKS: T.marks,
    FUSIONS: T.symbols,
    DISCOVERIES: T.discoveries,
    DEFAULTS: T.defaults,
    RULES: T.rules,
    MAX_DRONES: T.max_drones,
    EARTH_MAX: T.earth_max,

    // Packs
    weights: p => ask('weights', { p }).xs,
    makePack: (id, el, name, i, dist) => ask('makePack', { id, el, name, i, dist }).p,
    burnable: p => ask('burnable', { p }).n,
    combine: (el, p) => void Object.assign(p, ask('combine', { el, p }).p),
    earthOdds(p) {
      const [up, down] = ask('earthOdds', { v: p.max }).xs;
      return { up, down };
    },
    cardCount: ps => ps.reduce((a, p) => a + p.cards.length, 0),
    power: (packs, el) => ask('power', { packs, el }).n,
    cardName: c => ask('cardName', { c }).text[0],
    fusionOf: (mark, mark2) => ask('fusionOf', { mark, mark2 }).symbol,

    // The run
    newRun: o => ask('newRun', { o: { ...T.defaults, ...o } }).r,
    newDrone: () => ({ aff: null, burned: [] }),
    gainPack(r, el, dist) {
      const { n } = run('gainPack', r, { el, dist });
      return r.packs.find(p => p.id === n);
    },
    packOf: (r, id) => r.packs.find(p => p.id === id),
    loaded: (r, i) => r.packs.filter(p => p.at === i),
    ready: (r, i) => ask('ready', { r, i }).yes,
    canFly: r => ask('canFly', { r }).yes,
    has: (r, k) => r.found.includes(k),
    hidden: (r, tier) => ask('hidden', { r, tier }).found || [],
    isBoss: r => ask('isBoss', { r }).yes,
    actOf: r => ask('actOf', { r }).n,
    droneCost: r => ask('droneCost', { r }).n,
    affinityFrom: els => ask('affinityFrom', { els }).el,
    riskOf: (r, id, to) => ask('riskOf', { r, id, to }).x,
    canBurn: (r, id, to, at) => ask('canBurn', { r, id, to, at }).yes,
    canMove: (r, p, i) => ask('canMove', { r, p, i }).yes,
    choosePolished: (r, on) => void (r.hard = !!on && r.rare !== null),
    makeFoe: r => ask('makeFoe', { r }).foe,
    finishDrones: r => void run('finishDrones', r),
    burnOnPack(r, id, to) {
      const { burn } = run('burnOnPack', r, { id, to });
      return burn !== 'refused' && burn;
    },
    burnForMarks: (r, id, to) => run('burnForMarks', r, { id, to }).yes,
    burnOnDrone: (r, id, i) => run('burnOnDrone', r, { id, i }).yes,
    burnForDrone: (r, id) => run('burnForDrone', r, { id }).yes,
    moveFusion: (r, id, i, to) => run('moveFusion', r, { id, i, to }).yes,
    discover: (r, found) => run('discover', r, { found }).yes,
    winRound: (r, g) => run('winRound', r, { g }).won,

    // The fight
    startFight: r => ask('startFight', { r }).g,
    move: g => g.foe.m[(g.turn - 1) % 4],
    anger: g => ask('anger', { g: { turn: g.turn } }).n,
    matches: (g, c, u) => ask('matches', { g: { fi: g.fi }, el: c.el, u: { aff: u.aff } }).yes,
    valueOn: (g, c, u) => ask('valueOn', { g: small(g), v: c.v, el: c.el, u: { aff: u.aff } }).n,
    describe: (g, c, u) => ask('describe', { g: small(g), c, u: { aff: u.aff } }).text,
    canFuse: (a, b) => !!(a && b && a !== b && a.mark && b.mark && ask('fusionOf', { mark: a.mark, mark2: b.mark }).symbol),
    fuse: (c, d) => ask('fuse', { c, d }).c,
    canImprovise: (g, u) => ask('canImprovise', { g: plays(g), u }).yes,
    canReinforce: (g, u, c) => !!c && ask('canReinforce', { g: plays(g), u, c }).yes,
    canJig: (g, u) => ask('canJig', { g: plays(g), u }).yes,
    weldable: (r, g) => (g.over === 'win' && r.found.includes('weld') ? g.fusions.filter(f => !f.solid) : []),
    play: (g, i, j) => fight('play', g, { i, j }),
    improvise: (g, i, j, at) => fight('improvise', g, { i, j, at }),
    reinforce: (g, i, j) => fight('reinforce', g, { i, j }),
    useJig: (g, i) => fight('useJig', g, { i }),
    endTurn: g => void fight('endTurn', g),
  };
}
if (typeof module !== 'undefined') module.exports = garbagetronBlood;
