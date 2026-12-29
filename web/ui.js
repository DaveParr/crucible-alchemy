{
  const app = document.getElementById('app');
  // Change this if the shape of S changes. The Blood version has its own, because its rules differ
  const KEY = window.SAVE_KEY || 'packlab5';
  // r: the run, g: the fight, h: the hangar, sel: the pack opened to look inside, panel: menu or scout
  let S;
  const fresh = o => ({
    v: 5,
    halved: true,
    r: newRun(o),
    g: null,
    h: HOME(),
    sel: null,
    held: null,
    panel: '',
    notice: '',
    news: [],
    won: null,
    best: S?.best || 0,
  });
  const P = id => packOf(S.r, id);
  const sym = el =>
    `<svg class="sym" viewBox="0 0 24 24" role="img" aria-label="${EL[el].name}"><path d="${el === 'fire' || el === 'air' ? 'M12 3 22 21H2Z' : 'M12 21 22 3H2Z'}${el === 'air' ? 'M3 14H21' : el === 'earth' ? 'M3 10H21' : ''}"/></svg>`;
  // Marks and the fused symbols are drawn as strokes in a 24 by 24 box
  const GLYPH = {
    circle: '<circle cx="12" cy="12" r="8"/>',
    crescent: '<path d="M3 7A9 9 0 0 0 21 7"/>',
    cross: '<path d="M12 3V21M3 12H21"/>',
    dart: '<path d="M4 20 19 5M10 5H19V14"/>',
    bar: '<path d="M3 12H21"/>',
    copper: '<circle cx="12" cy="7.5" r="5.5"/><path d="M12 13V22.5M7.5 18H16.5"/>',
    iron: '<circle cx="9" cy="15" r="6"/><path d="M13.5 10.5 21 3M15 3H21V9"/>',
    salt: '<circle cx="12" cy="12" r="9"/><path d="M3 12H21"/>',
    congelation: '<circle cx="12" cy="15.5" r="6.5"/><path d="M4 2A8 7 0 0 0 20 2"/>',
    lead: '<path d="M8 2V17M4 6H12M8 12C11 6 19 8 17 14 16 18 13 18 15 22"/>',
  };
  const glyph = (k, c = '') =>
    `<svg class="glyph ${c}" viewBox="0 0 24 24" role="img" aria-label="${FUSIONS[k]?.n || k}">${GLYPH[k]}</svg>`;
  // Marks stay out of sight until Improvise is discovered
  const markOf = c => (c.fusion ? glyph(c.fusion, 'fused') : has(S.r, 'improvise') ? glyph(c.mark) : '');
  const chips = p =>
    `<span class="vals">${p.cards.map(c => `<b class="${c.fusion ? 'fused' : ''}">${c.v}${markOf(c)}</b>`).join('')}</span>`;
  const recipes = () =>
    `<div class="recipes">${Object.entries(FUSIONS)
      .map(
        ([k, f]) =>
          `<span>${f.of.map(m => glyph(m)).join('<i>+</i>')}<i>=</i>${glyph(k, 'fused')}<b>${f.n}</b></span>`,
      )
      .join('')}</div>`;
  const full = p =>
    [...new Set(p.done)].map(e => EL[e].past).join(' ') +
    (p.done.length ? ' ' + p.name.toLowerCase() : p.name);
  const curve = p => {
    const w = weights(p),
      m = Math.max(...w);
    return `<div class="curve" aria-hidden="true">${w.map(x => `<i style="height:${(x / m) * 100}%"></i>`).join('')}</div>`;
  };
  const droneArt = el =>
    `<svg class="d ${el}" viewBox="0 0 120 72" aria-hidden="true"><path d="M20 20H100M28 20V34M92 20V34" stroke="#a58fb3" stroke-width="5"/><ellipse cx="22" cy="17" rx="20" ry="4" fill="#d3c4dc"/><ellipse cx="98" cy="17" rx="20" ry="4" fill="#d3c4dc"/><path d="M26 32Q60 14 94 32L86 58Q60 68 34 58Z" fill="var(--c)"/><path d="M60 23Q82 24 94 32L86 58Q74 64 60 65Z" fill="#0003"/><rect x="38" y="34" width="44" height="17" rx="8" fill="#251a2f"/><circle cx="51" cy="42" r="5" fill="#8ff0c4"/><circle cx="69" cy="42" r="5" fill="#8ff0c4"/><path d="M30 36 24 50M92 38 99 52" stroke="#d3c4dc" stroke-width="4"/></svg>`;
  const shipArt = `<path d="M22 92Q40 48 104 42L168 56Q202 68 208 92L190 112H46Z" fill="#c9b6d4"/><path d="M46 112 22 92H208L190 112Z" fill="#7d6590"/><path d="M104 42 118 22H146L160 54Z" fill="#8ff0c4"/><path d="M132 22H146L160 54 140 50Z" fill="#55b991"/><path d="M58 66 98 58 102 88 56 90Z" fill="#ef5a3c"/><path d="M62 70 66 86M94 64 98 84" stroke="#fff8" stroke-width="2" stroke-dasharray="3 4"/><rect x="118" y="66" width="40" height="22" rx="3" fill="#f2c230"/><path d="M124 72H152M124 80H144" stroke="#251a2f" stroke-width="3"/><rect x="6" y="76" width="22" height="26" rx="4" fill="#554066"/><path d="M6 80-22 89 6 98Z" fill="#f2c230"/><path d="M178 66 200 40" stroke="#d3c4dc" stroke-width="4"/><circle cx="201" cy="38" r="5" fill="#ef5a3c"/>`;
  const foeArt = (i, boss, hard) =>
    `<svg viewBox="0 -12 160 142" aria-hidden="true">${
      [
        `<path d="M80 6Q108 40 96 60 124 54 132 30 152 80 116 118H44Q8 80 28 30 38 56 62 58 52 34 80 6Z" fill="#ef5a3c"/><path d="M80 6Q108 40 96 60 124 54 132 30 152 80 116 118H80Z" fill="#b93426"/><path d="M80 50Q102 78 92 106H68Q58 78 80 50Z" fill="#f2c230"/><circle cx="80" cy="88" r="9" fill="#251a2f"/><path d="M40 118H120L110 128H50Z" fill="#251a2f"/>`,
        `<path d="M24 40 58 14H108L140 44 132 108 90 124H50L20 100Z" fill="#62b266"/><path d="M108 14 140 44 132 108 90 124 84 60Z" fill="#3c7a45"/><path d="M24 40 84 60 108 14M84 60 50 124" stroke="#251a2f" stroke-width="3" fill="none"/><rect x="38" y="66" width="34" height="12" fill="#251a2f"/><rect x="50" y="68" width="10" height="8" fill="#f2c230"/><path d="M4 66 22 56V88L4 94ZM156 60 138 56V88L156 92Z" fill="#a58fb3"/>`,
        `<path d="M80 10C132 10 142 58 128 74H32C18 58 28 10 80 10Z" fill="#f2c230"/><path d="M80 10C132 10 142 58 128 74H80Z" fill="#c69413"/><path d="M42 74Q30 98 46 122M66 74Q78 100 64 126M94 74Q82 98 98 124M118 74Q132 98 114 120" stroke="#f6e3a1" stroke-width="7" fill="none" stroke-linecap="round"/><circle cx="62" cy="48" r="9" fill="#251a2f"/><circle cx="96" cy="48" r="9" fill="#251a2f"/><path d="M26 74H134" stroke="#251a2f" stroke-width="6"/>`,
      ][i]
    }${boss ? '<path d="M2 74H26V84H2ZM134 74H158V84H134Z" fill="#d3c4dc"/><path d="M14 60H30V98H14ZM130 60H146V98H130Z" fill="#554066"/><path d="M62 10 66-6 74 4 80-10 86 4 94-6 98 10Z" fill="#8ff0c4"/>' : ''}${hard ? '<path d="M30 8 34 20 46 24 34 28 30 40 26 28 14 24 26 20ZM132 78 135 88 145 91 135 94 132 104 129 94 119 91 129 88Z" fill="#fff"/><path d="M52 96Q44 70 58 44" stroke="#fff" stroke-width="6" stroke-linecap="round" fill="none" opacity=".75"/>' : ''}</svg>`;
  const btn = (a, t, c = '', x = '') => `<button class="btn ${c}" data-a="${a}" ${x}>${t}</button>`;
  const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  const dName = i => `Drone ${i + 1}`;
  const pct = x => Math.round(x * 100) + '%';
  const ELSD = Object.keys(DISCOVERIES);
  const findHTML = k =>
    `<div class="find"><b class="n">${DISCOVERIES[k].n}</b><span class="small">${DISCOVERIES[k].d}</span></div>`;

  // ---------- The hangar: where packs are loaded, changed and spent ----------
  // S.h.focus: home, circle, bench or core. alt, stg, plug and cor are packs placed in a spot but not yet burned.
  const HOME = () => ({ focus: 'home', alt: null, stg: null, plug: null, cor: null, pad: 0 });
  const SPOTS = ['alt', 'stg', 'plug', 'cor'];
  const placed = id => SPOTS.find(k => S.h[k] === id);
  const spot = k => (S.h[k] === null ? undefined : P(S.h[k]));
  function putAway(id) {
    for (const k of SPOTS) if (id === undefined || S.h[k] === id) S.h[k] = null;
  }
  function put(id, k) {
    putAway(id);
    S.h[k] = id;
  }
  const CORNER = { fire: [69, 69], air: [303, 69], water: [69, 303], earth: [303, 303] };
  // The new drone's ten pieces, in the order they are built
  const PARTS = [
    ['M20 18H100V22H20Z', '#a58fb3'],
    ['M26 32Q42 24 60 23V65Q46 64 34 58Z', '#a58fb3'],
    ['M60 23Q82 24 94 32L86 58Q74 64 60 65Z', '#7d6590'],
    ['M26 22H31V34H26Z', '#a58fb3'],
    ['M89 22H94V34H89Z', '#a58fb3'],
    ['M2 17Q22 9 42 17 22 25 2 17Z', '#d3c4dc'],
    ['M78 17Q98 9 118 17 98 25 78 17Z', '#d3c4dc'],
    ['M28 36 32 38 26 51 22 49Z', '#d3c4dc'],
    ['M90 39 94 37 101 51 97 53Z', '#d3c4dc'],
    ['M46 34H74Q82 34 82 42.5 82 51 74 51H46Q38 51 38 42.5 38 34 46 34Z', '#8ff0c4'],
  ];
  // The shape of a pack's curve, drawn from the same formula that rolls its numbers
  const SHAPE = Object.fromEntries(
    Object.entries(DIST).map(([k, d]) => {
      const at = Array.from({ length: 17 }, (_, i) => d.f(k === 'power' ? 0.12 + i * 0.055 : i / 16)),
        top = Math.max(...at);
      return [k, at.map((v, i) => `L${1 + i * 2} ${(15 - (v / top) * 13).toFixed(1)}`).join('')];
    }),
  );
  const shape = k =>
    `<svg class="shape" viewBox="0 0 34 18" aria-hidden="true"><path d="M1 17${SHAPE[k]}L33 17Z"/></svg>`;
  // A pack as a thing you can pick up. burn marks how many of its lowest cards are about to go.
  function tile(p, o = {}) {
    const loadedIn =
      p.at !== null && !o.pad
        ? `<i class="in">${S.r.drones.length > 1 ? 'Drone ' + (p.at + 1) : 'Loaded'}</i>`
        : '';
    return `<button class="tile ${p.el} ${o.c || ''} ${S.held === p.id ? 'held' : ''}" data-a="tap:${p.id}" data-p="${p.id}" data-drop="${o.drop || 'pack:' + p.id}" style="${o.s || ''}" aria-pressed="${S.held === p.id}" aria-label="${full(p)}, ${EL[p.el].name}, ${DIST[p.dist].n} curve, cards ${p.cards.map(c => c.v).join(', ')}${p.at === null ? '' : ', loaded'}"><span class="kind">${sym(p.el)}${shape(p.dist)}</span>${o.pad ? '' : `<b class="n">${p.name}</b>`}<span class="nums">${p.cards.map((c, i) => `<b class="${i < (o.burn || 0) ? 'cut' : ''} ${c.fusion ? 'fused' : ''}">${c.v}</b>`).join('')}</span>${S.news.includes(p.id) && p.at === null ? '<i class="new">New</i>' : loadedIn}</button>`;
  }

  // What the circle would do with the packs in it
  function mix() {
    const a = spot('alt'),
      b = spot('stg');
    if (!a || !b) return null;
    const risk = riskOf(S.r, b.id, a.id);
    return { a, b, risk, ok: canBurn(S.r, b.id, a.id), etch: has(S.r, 'etch') && canBurn(S.r, b.id) };
  }
  function say() {
    const r = S.r,
      { focus, pad } = S.h,
      grounded = 'That would leave you too few cards to fly';
    if (S.moving) return `Tap the pack to move ${cardName(P(S.moving.id).cards[S.moving.i])} to`;
    if (S.notice) return S.notice;
    if (focus === 'circle') {
      const m = mix();
      if (!m)
        return spot('alt')
          ? 'Now add a pack to burn into it'
          : spot('stg')
            ? 'Now add the pack to change'
            : 'Add the pack you want to change';
      if (!m.ok) return m.risk ? 'If it blew up, you would have too few cards to fly' : grounded;
      if (m.risk) return `${pct(m.risk)} chance to lose both packs`;
      if (m.b.el === 'earth') {
        const o = earthOdds(m.a);
        return `Safe. Maximum is ${m.a.max}: ${pct(o.up)} to grow, ${pct(o.down)} to shrink`;
      }
      return `Safe. ${EL[m.b.el].name} ${EL[m.b.el].does.split(',')[0]}`;
    }
    if (focus === 'bench') {
      if (r.drones.length >= MAX_DRONES) return 'You have every drone you can fly';
      const p = spot('plug');
      return p
        ? canBurn(r, p.id)
          ? `${p.name} will be used up`
          : grounded
        : `${dName(r.drones.length)} takes ${droneCost(r)} packs. Each drone puts more load on the command network`;
    }
    if (focus === 'core') {
      const p = spot('cor'),
        d = r.drones[pad];
      if (!p)
        return d.burned.length
          ? `${d.burned.length} of ${r.o.affinity} burned. Add another pack`
          : `Burn ${plural(r.o.affinity, 'pack')} to set an affinity`;
      if (!canBurn(r, p.id, undefined, pad)) return grounded;
      const after = [...d.burned, p.el];
      if (after.length < r.o.affinity)
        return `That makes ${after.length} of ${r.o.affinity}. The most burned element wins`;
      const el = affinityFrom(after);
      return `This pack sets it: ${EL[el].name}${d.aff && d.aff !== el ? `, replacing ${EL[d.aff].name}` : ''}`;
    }
    if (S.held !== null)
      return P(S.held).at === pad
        ? `Put ${P(S.held).name} where? Tap the circle, workbench, core or shelf`
        : `Put ${P(S.held).name} where? Tap the drone, circle or workbench`;
    const short = r.o.minCards - power(loaded(r, pad), r.drones[pad].aff);
    if (short > 0) return `${dName(pad)} needs ${plural(short, 'more card')} to fly`;
    return `Drag a pack to use it. ${matchMedia('(hover: hover)').matches ? 'Right-click or press I' : 'Hold it'} to look inside`;
  }

  function worldHTML() {
    const r = S.r,
      { pad } = S.h,
      cost = droneCost(r),
      d = r.drones[pad],
      ps = loaded(r, pad).filter(p => !placed(p.id)),
      alt = spot('alt'),
      stg = spot('stg'),
      plug = spot('plug'),
      cor = spot('cor'),
      m = mix(),
      built = Math.min(9, Math.floor((r.fund / cost) * 10)),
      most = r.drones.length >= MAX_DRONES,
      have = power(loaded(r, pad), d.aff),
      next = (pad + 1) % r.drones.length;
    const body = d.aff ? `var(--${d.aff})` : '#a58fb3';
    return `<svg class="set" width="1240" height="1100" viewBox="-400 -400 1240 1100" aria-hidden="true"><path d="M-400-400H840V700H-400Z" fill="#3a2a48"/><path d="M-400-250H840M-400-160H840M-400-70H840M-400 44H840M-400 100H840M-400 156H840M-400 212H840M60-6V44M200-6V44M340-6V44M130 44V100M270 44V100M410 44V100M60 100V156M200 100V156M340 100V156M130 156V212M270 156V212M410 156V212M-80 44V100M-150 100V156M480 100V156" stroke="#46345a" stroke-width="2"/><path d="M-400 232H840V700H-400Z" fill="#241a2e"/><path d="M-400 232H840V244H-400Z" fill="#6b5280"/><path d="M206-400V232M218-400V232" stroke="#2a1f35" stroke-width="5"/><path d="M212-400V44" stroke="#f2c230" stroke-width="3"/><ellipse cx="195" cy="400" rx="146" ry="23" fill="#130d1a"/><ellipse cx="195" cy="393" rx="146" ry="23" fill="#6b5280"/><ellipse cx="195" cy="393" rx="122" ry="16" fill="none" stroke="#f2c230" stroke-width="4" stroke-dasharray="14 10"/></svg>
    <div class="circle ${S.fx || ''}" data-drop="circle"><svg width="372" height="372" viewBox="0 0 372 372" aria-hidden="true"><circle cx="186" cy="186" r="184" fill="#241a2e"/><g class="lines" fill="none"><circle cx="186" cy="186" r="180" stroke-width="5"/><circle cx="186" cy="186" r="166" stroke-width="2"/><path d="M69 69H303V303H69Z" stroke-width="3"/><path d="M186 20 330 269H42Z" stroke-width="2"/><path d="M186 352 42 103H330Z" stroke-width="2"/></g><circle class="lines" cx="186" cy="186" r="76" fill="#33263f" stroke-width="5"/>${stg ? `<path d="M${CORNER[stg.el].join(' ')}L186 186" stroke="var(--${stg.el})" stroke-width="12" stroke-linecap="round"/>` : ''}</svg>
      ${ELS.map(e => {
        const n = alt ? alt.done.filter(x => x === e).length : 0;
        return `<span class="corner ${e} ${n ? 'took' : ''}" style="left:${CORNER[e][0]}px;top:${CORNER[e][1]}px" role="img" aria-label="${EL[e].name}${n ? ', already taken, so repeating it is risky' : ''}">${sym(e)}</span>`;
      }).join('')}
      ${alt ? tile(alt, { drop: 'circle', s: 'left:142px;top:129px', burn: m && m.b.el === 'fire' ? burnable(alt) : 0 }) : '<p class="hintin">The pack to change goes here</p>'}
      ${stg ? tile(stg, { drop: 'circle', c: 'small', s: `left:${CORNER[stg.el][0] - 38}px;top:${CORNER[stg.el][1] - 43}px` }) : ''}</div>
    <div class="bench" data-drop="bench"><svg width="340" height="450" viewBox="0 0 340 450" aria-hidden="true"><path d="M170 0V34" stroke="#a58fb3" stroke-width="6"/><path d="M118 62 144 30H196L222 62Z" fill="#a58fb3"/><path d="M118 62H222L286 222H54Z" fill="#5a4269"/><ellipse cx="170" cy="64" rx="44" ry="7" fill="#f2c230"/><path d="M18 222H322V246H18Z" fill="#a58fb3"/><path d="M18 246H322V256H18Z" fill="#7d6590"/><path d="M32 256H308V404H32Z" fill="#554066"/><path d="M32 404H62V450H32ZM278 404H308V450H278Z" fill="#7d6590"/><path d="M84 222V194H106V222M234 222V194H256V222" fill="#7d6590"/><path d="M24 222 30 170H40V222Z" fill="#ef5a3c"/><path d="M30 170V136H40V170" fill="#d3c4dc"/><path d="M296 222V176H314V222Z" fill="#62b266"/><path d="M300 176V150M308 176V142" stroke="#d3c4dc" stroke-width="5"/><path d="M244 276V262Q244 250 230 250H186Q170 250 170 236V186" fill="none" stroke="${plug ? '#f2c230' : '#241a2e'}" stroke-width="7" stroke-linecap="round"/><g transform="translate(62 66) scale(1.8)">${PARTS.map(([q, f], i) => (i < built ? `<path d="${q}" fill="${f}"/>` : `<path d="${q}" fill="#241a2e" stroke="#d3c4dc" stroke-width="1.2" stroke-dasharray="3 2"/>`)).join('')}</g><rect class="lines" x="196" y="276" width="96" height="112" rx="10" fill="#241a2e" stroke-width="5"/><path class="lines" d="M228 318V338M260 318V338" stroke-width="8" stroke-linecap="round"/></svg>
      <div class="cells ${cost > 10 ? 'many' : ''}" role="img" aria-label="${r.fund} of ${cost} power">${Array.from({ length: cost }, (_, i) => `<i class="${i < r.fund ? 'on' : i === r.fund && plug ? 'soon' : ''}"></i>`).join('')}</div><b class="n power">${most ? 'All built' : `${r.fund} of ${cost} power`}</b>
      ${plug ? tile(plug, { drop: 'bench', c: 'small', s: 'left:206px;top:289px' }) : ''}</div>
    <div class="padzone" data-drop="bay"></div>
    <svg class="big" width="190" height="114" viewBox="0 0 120 72" aria-hidden="true"><path d="M20 20H100M28 20V34M92 20V34" stroke="#a58fb3" stroke-width="5"/><ellipse cx="22" cy="17" rx="20" ry="4" fill="#d3c4dc"/><ellipse cx="98" cy="17" rx="20" ry="4" fill="#d3c4dc"/><path d="M26 32Q60 14 94 32L86 58Q60 68 34 58Z" fill="${body}"/><path d="M60 23Q82 24 94 32L86 58Q74 64 60 65Z" fill="#0003"/><path d="M30 36 24 50M92 38 99 52" stroke="#d3c4dc" stroke-width="4"/></svg>
    <div class="core" data-drop="core" role="img" aria-label="${dName(pad)} core, ${d.burned.length} of ${r.o.affinity} packs burned">${Array.from({ length: r.o.affinity }, (_, i) => `<i class="${d.burned[i] || ''}">${d.burned[i] ? sym(d.burned[i]) : ''}</i>`).join('')}</div>
    <div class="coreslot">${cor ? tile(cor, { drop: 'core', c: 'small', s: 'position:static' }) : ''}</div>
    <div class="onpad" data-drop="bay">${ps.map(p => tile(p, { pad: 1, drop: 'bay', c: 'mini' })).join('')}</div>
    <div class="tag"><b class="n">${dName(pad)}</b><span>${d.aff ? EL[d.aff].name : 'No affinity'}</span><span class="${have >= r.o.minCards ? 'good' : 'bad'}">${have} cards<br>needs ${r.o.minCards}</span>${r.o.hand ? '' : `<span>Draws ${loaded(r, pad).length}</span>`}</div>
    ${r.drones.length > 1 ? `<button class="swap" data-a="pad:${next}">${dName(next)}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4 17 12 8 20" fill="none" stroke="currentColor" stroke-width="3"/></svg></button>` : ''}
    <button class="cover left" data-a="focus:1" data-drop="circle"><b class="n">Change a pack</b></button>
    <button class="cover right" data-a="focus:2" data-drop="bench"><b class="n">Build a drone</b></button>
    <button class="cover mid" data-a="focus:3" data-drop="core" aria-label="Open the affinity core"></button>`;
  }

  function hudHTML() {
    const r = S.r,
      foe = makeFoe(r),
      per = r.o.boss,
      at = (r.round - 1) % per,
      top = Math.max(...foe.m.map(k => k.a || 0));
    const stops = Array.from({ length: per }, (_, i) =>
      i === per - 1
        ? `<svg class="boss ${i === at ? 'here' : ''}" viewBox="0 0 38 34" aria-hidden="true"><path d="M5 30 2 8 12 16 19 3 26 16 36 8 33 30Z"/><circle cx="13" cy="23" r="3" fill="#241a2e"/><circle cx="25" cy="23" r="3" fill="#241a2e"/></svg>`
        : `<i class="${i < at ? 'past' : i === at ? 'here' : ''}">${i === at ? r.round : ''}</i>`,
    );
    return `<div class="hud"><div class="top"><div class="route" role="img" aria-label="Round ${r.round}, act ${actOf(r)}. ${foe.boss ? 'This is the boss.' : `The boss is in round ${actOf(r) * per}.`}">${stops.join('<s></s>')}</div>${btn('menu', 'Menu')}</div>
    <button class="scout ${r.rare === null ? '' : 'pickme'}" data-a="scout">${foeArt(foe.fi, foe.boss, foe.hard)}<span><b class="n">${foe.n}</b><br>${r.rare === null ? `${foe.hp} hull, hits up to ${top}` : 'Two opponents here. Tap to choose'}</span></button></div>`;
  }
  function footHTML() {
    const r = S.r,
      { focus, pad } = S.h;
    if (S.moving) return btn('unmove', 'Cancel', 'wide');
    if (focus === 'home') return btn('fight', 'Launch', 'go wide', canFly(r) ? '' : 'disabled');
    const home = btn('focus:0', 'Hangar');
    if (focus === 'circle') {
      const m = mix();
      return (
        home +
        (has(r, 'etch') ? btn('etch', 'Re-etch', '', m && m.etch ? '' : 'disabled') : '') +
        btn('mix', m && m.risk ? 'Risk it' : 'Transmute', 'go wide', m && m.ok ? '' : 'disabled')
      );
    }
    if (focus === 'bench') {
      const p = spot('plug');
      return (
        home +
        btn(
          'power',
          'Power up',
          'go wide',
          p && r.drones.length < MAX_DRONES && canBurn(r, p.id) ? '' : 'disabled',
        )
      );
    }
    const p = spot('cor');
    return (
      home + btn('attune', 'Burn it', 'go wide', p && canBurn(r, p.id, undefined, pad) ? '' : 'disabled')
    );
  }

  // A pack opened up to show its cards
  function openHTML(p) {
    const r = S.r,
      many = r.drones.length > 1;
    return `<div class="panel" role="dialog" aria-label="${full(p)}"><div class="row head"><h2>${full(p)}</h2>${btn('close', 'Close')}</div>
    <p>${plural(p.cards.length, 'card')}. ${shape(p.dist)} ${DIST[p.dist].n} curve, ${p.min} to ${p.max}.${p.done.length ? ` Has taken ${[...new Set(p.done)].map(e => EL[e].name).join(', ')}.` : ''}</p>${curve(p).replace('class="curve"', `class="curve ${p.el}"`)}
    <div class="hand">${p.cards.map((c, i) => `<div class="cd ${p.el} ${c.fusion ? 'fusion' : ''}"><span class="top">${sym(p.el)}${markOf(c)}<b class="n">${c.v}</b></span><b>${cardName(c)}</b><span>${(c.bits || [c]).map(b => FX[b.fx].t(b.v)).join('.<br>')}</span>${canMove(r, p, i) ? btn('move:' + i, 'Move') : ''}</div>`).join('')}</div>
    <div class="row acts">${r.drones.map((d, i) => (p.at === i ? btn('unload', many ? `Unload from ${dName(i)}` : 'Unload', 'go') : btn('load:' + i, many ? `Load into ${dName(i)}` : 'Load into drone', 'go'))).join('')}${btn('send:0', 'Change this pack')}${btn('send:1', 'Burn into another')}${btn('send:2', 'Use for affinity')}${r.drones.length < MAX_DRONES ? btn('send:3', 'Use at the workbench') : ''}</div></div>`;
  }
  const OPTS = {
    drone: ['Packs for the first new drone', [3, 5, 7, 10, 12]],
    network: ['Extra packs for each one after', [0, 5, 10, 15, 20]],
    affinity: ['Packs to set affinity', [1, 2, 3, 4]],
    reward: ['Packs per win', [1, 2, 3, 4]],
    match: ['Affinity bonus %', [25, 50, 75, 100]],
    plays: ['Cards played per drone', [1, 2, 3]],
    hand: ['Cards drawn per drone', DEFAULTS.hand ? [3, 4, 5, 6] : [0, 3, 4, 5, 6]], // 0 is one per loaded pack
    boss: ['Rounds per act', [2, 3, 4, 5, 6]],
    improvise: ['Fusions per turn', [1, 2, 3]],
    risk: ['Risk per repeat burn %', [0, 10, 15, 25, 35]],
    minCards: ['Cards a drone needs', [5, 8, 10, 12, 15]],
    polished: ['Polished enemies per act', [0, 1, 2, 3]],
    hull: ['Your hull', [30, 45, 60]],
    foe: ['Enemy strength %', [70, 85, 100, 115, 130]],
  };
  const moves = m =>
    m
      .map(k =>
        [k.a && `attack ${k.a}`, k.s && `shield ${k.s}`, k.l && `leak ${k.l}`, k.charge && 'charge']
          .filter(Boolean)
          .join(' + '),
      )
      .join(', then ');
  function foeHTML(r, hard, choice) {
    const foe = makeFoe({ ...r, hard }),
      f = FOES[foe.fi],
      on = choice && r.hard === hard,
      tag = choice ? 'button' : 'div';
    return `<${tag} class="foe ${on ? 'on' : ''} ${hard ? 'shiny' : ''}" ${choice ? `data-a="foe:${hard ? 1 : 0}" aria-pressed="${on}"` : ''}>${foeArt(foe.fi, foe.boss, hard)}<span><b class="n">${foe.n}</b><br><span class="small">${foe.hp} hull. ${f.d} Turns go ${moves(foe.m)}. ${EL[f.el].name} affinity gives no bonus here.</span></span></${tag}>`;
  }
  function scoutHTML() {
    const r = S.r;
    return `<div class="panel" role="dialog" aria-label="Next battle"><div class="row head"><h2>Round ${r.round}</h2>${btn('close', 'Close')}</div>${
      r.rare === null
        ? foeHTML(r, r.hard)
        : `<p>Choose your opponent. The polished one is harder, but it carries ${hidden(r, 'common').length ? 'a discovery' : '2 extra packs'}.</p>${foeHTML(r, false, true)}${foeHTML(r, true, true)}`
    }</div>`;
  }
  function menuHTML() {
    const r = S.r;
    return `<div class="panel" role="dialog" aria-label="Menu"><div class="row head"><h2>Round ${r.round}, act ${actOf(r)}</h2>${btn('close', 'Close')}</div>
    <p>${S.best ? `Best run: ${plural(S.best, 'win')}.` : 'No wins yet.'}</p>
    ${r.found.length ? `<h3 class="gap">Discoveries</h3><div class="finds">${r.found.map(findHTML).join('')}</div>` : ''}
    ${has(r, 'improvise') ? `<h3 class="gap">Fusion symbols</h3>${recipes()}` : ''}
    <h3 class="gap">Pack curves</h3><div class="shapes">${Object.keys(DIST)
      .map(k => `<span>${shape(k)}${DIST[k].n}</span>`)
      .join(
        '',
      )}</div><p class="small">Low cards on the left, high on the right. The taller the shape, the more likely those numbers are.</p>
    <h3 class="gap">Run</h3><div class="row acts">${S.ask ? `<span>End this run?</span>${btn('fresh', 'Start again', 'go')}${btn('keep', 'Keep playing')}` : btn('ask', 'New run')}</div>
    <details ${S.tune ? 'open' : ''}><summary>Tuning</summary><div class="opts">${Object.entries(OPTS)
      .map(
        ([k, [t, v]]) =>
          `<label>${t}<select id="opt-${k}" data-o="${k}">${v.map(x => `<option value="${x}" ${r.o[k] === x ? 'selected' : ''}>${k === 'hand' && !x ? 'One per pack' : x}</option>`).join('')}</select></label>`,
      )
      .join('')}</div></details></div>`;
  }
  function lab() {
    const r = S.r,
      { focus } = S.h,
      open = S.sel !== null && P(S.sel);
    const rack = r.packs
      .filter(p => !placed(p.id) && (p.at === null || focus !== 'home' || S.moving))
      .sort((a, b) => ELS.indexOf(a.el) - ELS.indexOf(b.el) || a.id - b.id);
    const m = focus === 'circle' ? mix() : null;
    return `<div class="hangar" data-focus="${focus}">${hudHTML()}
    <div class="stage"><div class="fit"><div class="world">${worldHTML()}</div></div>${r.rules === RULES ? '' : `<div class="warn old" role="status"><b>This run began in an earlier version.</b> The rules have changed since, so its packs may not match a new run.<div class="row acts">${btn('fresh', 'Start again', 'go')}${btn('stay', 'Keep playing')}</div></div>`}</div>
    <div class="shelf" data-drop="shelf"><p class="say ${m && m.risk ? 'danger' : ''}" role="status">${say()}</p><div class="rack">${rack.map(p => tile(p)).join('') || '<p class="soft">Every pack is loaded</p>'}</div><div class="foot">${footHTML()}</div></div>
    ${open ? openHTML(open) : S.panel === 'menu' ? menuHTML() : S.panel === 'scout' ? scoutHTML() : ''}</div>`;
  }

  function intent(g) {
    const k = move(g),
      a = [];
    if (k.a) a.push(`Attack for ${Math.max(0, k.a + anger(g) - g.foe.jam)}`);
    if (k.s) a.push(`Gain ${k.s} shield`);
    if (k.l) a.push(`Add ${k.l} leak`);
    if (k.charge) a.push('Charging a big attack');
    return a.join(', ');
  }
  const stat = a =>
    a
      .filter(x => x[0])
      .map(x => `${x[1]} ${x[0]}`)
      .join(', ');
  const nut = `<svg class="nut" viewBox="0 0 48 48" aria-hidden="true"><path d="M24 4 41 14V34L24 44 7 34V14Z" fill="#a58fb3"/><path d="M24 4 41 14V34L24 44Z" fill="#7d6590"/><circle cx="24" cy="24" r="9" fill="#33263f"/></svg>`;
  // ---------- The battle: a fanned hand under the fight ----------
  // S.unit: the drone whose hand is shown. S.lift: the raised card. S.onto: the card it was put on, awaiting a yes.
  const calm = () => Object.assign(S, { lift: null, onto: null });
  // What putting card a on card b would do: fuse them, or reinforce a fusion with Spare Parts
  function joins(g, u, a, b) {
    if (!a || !b || a === b) return null;
    const f = a.spare ? b : a;
    if (a.spare || b.spare)
      return !(a.spare && b.spare) && canReinforce(g, u, f) ? { fix: u.hand.indexOf(f) } : null;
    return canImprovise(g, u) && canFuse(a, b) ? { fuse: fuse(a, b) } : null;
  }
  const says = (g, u, c) =>
    c.spare
      ? "Spare Parts. Can't be played. Put it on a fusion to keep that fusion."
      : `${cardName(c)}. ${describe(g, c, u).join('. ')}.${c.bits && !c.solid && c.key !== undefined ? ' Lost after this battle unless reinforced.' : ''}`;
  function joinSays(g, u, a, b, ask) {
    const j = joins(g, u, a, b);
    if (!j) return '';
    if (j.fuse)
      return `${ask ? 'Fuse' : 'Let go to fuse'} ${cardName(j.fuse)}${ask ? '?' : '.'} You lose both cards after the battle unless you reinforce it.`;
    return `${ask ? 'Reinforce' : 'Let go to reinforce'} ${cardName(u.hand[j.fix])}${ask ? '?' : '.'} You keep it after the battle.`;
  }
  // Each card keeps its place until the turn ends. A played card leaves a gap, and a drawn card fills the first gap.
  const keyOf = c => (c.spare ? 'spare' : c.key !== undefined ? 'fusion' + c.key : c.src || 'card');
  function places(g, ui) {
    if (S.slots?.turn !== g.turn) S.slots = { turn: g.turn, of: [] };
    const keys = (S.slots.of[ui] ||= []),
      at = keys.map(() => null),
      late = [];
    g.units[ui].hand.forEach((c, i) => {
      const s = keys.findIndex((k, n) => k === keyOf(c) && at[n] === null);
      if (s < 0) late.push(i);
      else at[s] = i;
    });
    for (const i of late) {
      const gap = at.indexOf(null),
        s = gap < 0 ? at.length : gap;
      at[s] = i;
      keys[s] = keyOf(g.units[ui].hand[i]);
    }
    return at;
  }
  function cardHTML(g, u, i, s, n) {
    const mid = (n - 1) / 2,
      o = s - mid,
      t = mid ? o / mid : 0,
      where = `--o:${o};--n:${Math.max(n - 1, 1)};--y:${Math.round(t * t * 16)}px;--r:${(t * 6).toFixed(1)}deg`;
    if (i === null) return `<span class="gapcard" style="${where}"></span>`;
    const c = u.hand[i],
      lift = u.hand[S.lift],
      cls = S.lift === i ? 'lift' : S.onto === i ? 'onto' : lift && joins(g, u, lift, c) ? 'could' : '';
    const attrs = `class="cd ${c.spare ? 'spare' : c.el} ${c.fusion ? 'fusion' : ''} ${cls} ${u.plays ? '' : 'spent'}" data-a="card:${i}" data-c="${i}" data-key="${s}:${keyOf(c)}" aria-pressed="${S.lift === i}" style="${where}"`;
    if (c.spare)
      return `<button ${attrs}><span class="top"><b class="n">Spare Parts</b></span>${nut}<span>Put on a fusion to keep it</span></button>`;
    const bits = c.bits || [c],
      m = bits.some(b => matches(g, b, u)),
      v = bits.reduce((a, b) => a + valueOn(g, b, u), 0);
    return `<button ${attrs}><span class="top"><b class="n">${v}</b>${markOf(c)}${sym(c.el)}</span><b>${cardName(c)}</b><span>${describe(g, c, u).join('.<br>')}</span>${m || c.solid ? `<span class="keep">${[m && 'Match', c.solid && 'Reinforced'].filter(Boolean).join(', ')}</span>` : ''}</button>`;
  }
  const busy = u => u.plays && u.hand.some(c => !c.spare);
  function battleFoot(g, u) {
    const lift = u.hand[S.lift],
      j = joins(g, u, lift, u.hand[S.onto]);
    if (j) return btn('calm', 'Cancel') + btn('join', j.fuse ? 'Fuse and play' : 'Reinforce', 'go wide');
    if (lift)
      return (
        btn('calm', 'Put back') + btn('playc', 'Play', 'go wide', u.plays && !lift.spare ? '' : 'disabled')
      );
    const other = busy(u) ? -1 : g.units.findIndex(busy);
    return (
      (canJig(g, u) ? btn('jig', 'Jig') : '') +
      btn('end', 'End turn', `wide ${g.units.some(busy) ? '' : 'go'}`) +
      (other < 0 ? '' : btn('unit:' + other, dName(g.units[other].di), 'go wide'))
    );
  }
  function battleSay(g, u) {
    const lift = u.hand[S.lift];
    return (
      joinSays(g, u, lift, u.hand[S.onto], true) ||
      (lift && says(g, u, lift)) ||
      g.log ||
      `Drag a card up to play it. Each drone has ${plural(g.o.plays, 'action')} a turn.`
    );
  }
  function battleHTML(g) {
    if (!g.units[S.unit]) S.unit = 0;
    const u = g.units[S.unit],
      m = g.me,
      at = places(g, S.unit);
    return `<div class="battle">
    <div class="scene" data-drop="field"><svg class="ground" viewBox="0 0 390 400" preserveAspectRatio="none" aria-hidden="true"><path d="M0 250Q195 170 390 250V400H0Z" fill="#7a5070"/><path d="M0 300Q195 222 390 300V400H0Z" fill="#5d4270"/></svg>
      <div class="foerow"><div class="who"><b class="n">${g.foe.n}</b><div class="bar theirs"><i style="width:${(g.foe.hp / g.foe.max) * 100}%"></i></div><div class="st">${g.foe.hp} of ${g.foe.max} hull<br>${stat(
        [
          [g.foe.sh, 'Shield'],
          [g.foe.cor, 'Corrosion'],
          [g.foe.jam, 'Jam'],
        ],
      )}</div><div class="intent">${intent(g)}</div></div><div class="art ${S.hf ? 'hit' : ''}">${foeArt(g.fi, g.foe.boss, g.foe.hard)}</div></div>
      <div class="ourrow"><div class="who"><div class="art ${S.hm ? 'hit' : ''}"><svg viewBox="-24 14 236 106" aria-hidden="true">${shipArt}</svg></div><div class="bar"><i style="width:${(m.hp / m.max) * 100}%"></i></div><div class="st">${m.hp} of ${m.max} hull<br>${stat(
        [
          [m.sh, 'Shield'],
          [m.spikes, 'Spikes'],
          [m.expose, 'Expose'],
          [m.leak, 'Leak'],
        ],
      )}</div></div>
      <div class="wing n${g.units.length}">${g.units
        .map(
          (x, i) =>
            `<button class="unit ${i === S.unit ? 'on' : ''}" data-a="unit:${i}" aria-pressed="${i === S.unit}" aria-label="${dName(x.di)}, ${plural(x.plays, 'action')} left">${droneArt(x.aff || 'none')}<b class="n">${dName(x.di)}</b><span class="pips">${Array.from({ length: Math.max(g.o.plays, x.plays) }, (_, k) => `<i class="${k < x.plays ? 'on' : ''}"></i>`).join('')}</span></button>`,
        )
        .join('')}</div></div></div>
    <div class="tray"><p class="say" role="status">${battleSay(g, u)}</p><div class="fan" data-unit="${S.unit}" data-turn="${g.turn}">${at.map((i, s) => cardHTML(g, u, i, s, at.length)).join('')}</div>
    <div class="foot">${battleFoot(g, u)}</div><p class="count">Round ${S.r.round}, turn ${g.turn}. ${plural(u.draw.length, 'card')} left to draw</p></div></div>`;
  }
  function overHTML(g) {
    const w = S.won,
      r = S.r,
      top = Math.max(1, ...Object.values(g.by));
    const used = [...new Set(g.units.flatMap(u => [...u.draw, ...u.disc, ...u.hand].map(c => c.pid)))].filter(
      x => x !== undefined,
    );
    const bars = used
      .map(id => P(id))
      .filter(Boolean)
      .sort((a, b) => (g.by[b.id] || 0) - (g.by[a.id] || 0))
      .map(
        p =>
          `<div class="cb ${p.el}"><span>${full(p)}</span><div><i style="width:${((g.by[p.id] || 0) / top) * 100}%"></i></div><b>${g.by[p.id] || 0}</b></div>`,
      )
      .join('');
    if (g.over === 'win' && !w)
      return `<div class="end"><h2>${g.foe.n} is scrap</h2><p>Field weld: pick one fusion to keep. The others are lost with their cards.</p><div class="finds">${weldable(
        r,
        g,
      )
        .map(
          f =>
            `<button class="find" data-a="weld:${f.card.key}"><b class="n">${glyph(f.card.fusion, 'fused')} ${cardName(f.card)}</b><span class="small">${f.card.bits.map(b => FX[b.fx].t(b.v)).join('. ')}</span></button>`,
        )
        .join('')}</div></div>`;
    return `<div class="end"><h2>${w ? `${g.foe.n} is scrap` : 'Your ship is scrap'}</h2>
    ${
      w
        ? `${w.kept.length || w.lost ? `<p>${w.kept.length ? `You keep ${w.kept.map(k => glyph(k.fusion || k, 'fused') + ' ' + (k.name || FUSIONS[k].n)).join(', ')}. ` : ''}${w.lost ? `${plural(w.lost, 'card')} used in fusions you didn't reinforce ${w.lost === 1 ? 'is' : 'are'} gone.` : ''}</p>` : ''}<p>You salvage ${plural(w.packs.length, 'pack')}.</p><div class="packs">${w.packs
            .map(P)
            .map(
              p =>
                `<div class="pack ${p.el}"><span class="top">${sym(p.el)}<b class="n">${p.name}</b>${shape(p.dist)}</span><span class="in">${curve(p)}${chips(p)}</span></div>`,
            )
            .join('')}</div>`
        : `<p>The run ends in round ${r.round}, with ${plural(r.round - 1, 'win')}. Best run: ${plural(S.best, 'win')}.</p>`
    }
    ${w && w.prize ? `<h3>Boss discovery</h3><div class="finds">${findHTML(w.prize)}</div>` : ''}
    ${w && w.extra ? `<p>There is nothing left to discover, so you salvage ${w.extra} extra.</p>` : ''}
    ${w && r.offer.length ? `<h3>${r.offer.length > 1 ? 'Choose a discovery' : 'Take your discovery'}</h3><div class="finds">${r.offer.map(k => `<button class="find" data-a="take:${ELSD.indexOf(k)}"><b class="n">${DISCOVERIES[k].n}</b><span class="small">${DISCOVERIES[k].d}</span></button>`).join('')}</div>` : `<div>${w ? btn('next', `Prepare for round ${r.round}`, 'go') : btn('fresh', 'New run', 'go')}</div>`}
    <h3>What each pack did</h3><p class="small soft">Damage, shield, repair and status added together, over ${plural(g.turn, 'turn')}.</p>${bars}</div>`;
  }
  function fight() {
    const g = S.g;
    if (!g.over) return battleHTML(g);
    return `<div class="arena"><div class="wrap sides"><svg class="${S.hm ? 'hit' : ''}" viewBox="-24 0 250 128" aria-hidden="true">${shipArt}</svg><div class="${S.hf ? 'hit' : ''}">${foeArt(g.fi, g.foe.boss, g.foe.hard)}</div></div></div><div class="wrap">${overHTML(g)}</div>`;
  }
  let shown = 'home'; // the focus now on screen, so that a change can be animated
  let lastPeek = null;
  // Cards only move for a reason: a new one slides in from the side, and the rest shuffle up if the hand grows
  function cardsAt() {
    const fan = app.querySelector('.fan');
    if (!fan) return null;
    const cards = [...fan.querySelectorAll('[data-key]')].map(c => [c.dataset.key, c.offsetLeft]);
    return { unit: fan.dataset.unit, turn: fan.dataset.turn, at: new Map(cards) };
  }
  function settleCards(was) {
    const fan = app.querySelector('.fan');
    if (!fan || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (was && was.unit !== fan.dataset.unit) return;
    const same = was && was.turn === fan.dataset.turn;
    let n = 0;
    for (const c of fan.querySelectorAll('[data-key]')) {
      const old = same ? was.at.get(c.dataset.key) : undefined,
        dx = old === undefined ? fan.clientWidth - c.offsetLeft : old - c.offsetLeft;
      if (dx)
        c.animate(
          { translate: [`${dx}px 0`, '0 0'] },
          { duration: 220, easing: 'ease-out', delay: old === undefined ? 45 * n++ : 0, fill: 'backwards' },
        );
    }
  }
  function render() {
    const a = document.activeElement?.dataset?.a,
      scroll = app.querySelector('.rack')?.scrollLeft || 0;
    const was = cardsAt();
    app.innerHTML = S.g ? fight() : lab();
    settleCards(was);
    if (S.sel !== null) lastPeek = S.sel;
    else if (a !== 'close') lastPeek = null;
    const back = a === 'close' && lastPeek !== null ? `tap:${lastPeek}` : a;
    if (back) app.querySelector(`[data-a="${back}"]`)?.focus({ preventScroll: true });
    const hangar = app.querySelector('.hangar');
    if (hangar) {
      hangar.dataset.focus = shown;
      fit();
      const rack = hangar.querySelector('.rack');
      rack.scrollLeft = scroll;
      rack.classList.toggle('long', rack.scrollWidth > rack.clientWidth + 1);
      void hangar.offsetWidth; // start the camera from where it was
    }
    shown = S.h.focus;
    if (hangar) hangar.dataset.focus = shown;
    S.hm = S.hf = false;
    S.fx = '';
    try {
      localStorage.setItem(KEY, JSON.stringify(S));
    } catch (e) {}
  }
  // Scales the hangar scene to the space between the enemy and the shelf
  function fit() {
    const stage = app.querySelector('.stage');
    if (stage) stage.style.setProperty('--k', Math.min(stage.clientWidth / 390, stage.clientHeight / 430));
  }
  addEventListener('resize', fit);

  const clear = () =>
    Object.assign(S, { sel: null, held: null, panel: '', moving: null, notice: '', ask: false });
  const FOCI = ['home', 'circle', 'bench', 'core'];
  function go(focus) {
    clear();
    putAway();
    S.h.focus = focus;
  }

  // Runs a fight action, then flags hits and settles the result
  function during(fn) {
    const g = S.g,
      h = g.foe.hp,
      m = g.me.hp;
    fn(g);
    calm();
    S.hf = g.foe.hp < h;
    S.hm = g.me.hp < m;
    if (!g.over || S.won) return;
    const loose = weldable(S.r, g);
    if (loose.length === 1) loose[0].solid = true;
    if (loose.length < 2) settle();
    scrollTo(0, 0);
  }
  function settle() {
    if (S.g.over === 'win') {
      S.won = winRound(S.r, S.g);
      S.news = S.won.packs;
    }
    S.best = Math.max(S.best, S.r.round - 1);
  }
  function joinCards(a, b) {
    during(g => {
      const u = g.units[S.unit],
        j = joins(g, u, u.hand[a], u.hand[b]);
      if (j?.fuse) improvise(g, S.unit, a, b);
      else if (j) reinforce(g, S.unit, j.fix);
    });
  }
  const act = {
    // Tapping does everything dragging does: at home it opens a pack, elsewhere it places it
    tap(id) {
      const { focus } = S.h;
      if (S.moving) {
        const { id: from, i } = S.moving,
          name = cardName(P(from).cards[i]);
        S.moving = null;
        if (moveFusion(S.r, from, i, id)) S.notice = `${name} is now in ${full(P(id))}`;
      } else if (placed(id)) putAway(id);
      else if (focus === 'home') {
        const h = S.held;
        if (h !== null && h !== id && P(id).at === S.h.pad && P(h).at !== S.h.pad) drop(h, 'bay');
        else Object.assign(S, { held: h === id ? null : id, notice: '' });
      } else drop(id, focus);
    },
    close: clear,
    focus(i) {
      const id = S.held;
      if (id === null || !i) go(FOCI[i]);
      else if (i === 3 && P(id).at !== S.h.pad) drop(id, 'bay');
      else {
        go(FOCI[i]);
        drop(id, FOCI[i]);
      }
    },
    pad(i) {
      S.h.pad = i;
      S.notice = '';
    },
    menu() {
      clear();
      S.panel = 'menu';
    },
    scout() {
      clear();
      S.panel = 'scout';
    },
    load(i) {
      P(S.sel).at = i;
      clear();
      S.h.pad = i;
    },
    unload() {
      P(S.sel).at = null;
      clear();
    },
    send(i) {
      const id = S.sel;
      go(['circle', 'circle', 'core', 'bench'][i]);
      if (i === 2 && P(id).at !== null) S.h.pad = P(id).at;
      put(id, ['alt', 'stg', 'cor', 'plug'][i]);
    },
    move(i) {
      const id = S.sel;
      go('home');
      S.moving = { id, i };
    },
    unmove() {
      S.moving = null;
    },
    mix() {
      const { a, b } = mix(),
        max = a.max,
        lost = [full(b), full(a)],
        result = burnOnPack(S.r, b.id, a.id);
      if (!result) return;
      S.h.stg = null;
      if (result === 'lost') {
        S.h.alt = null;
        S.fx = 'boom';
        S.notice = `It blew up. You lost ${lost[0]} and ${lost[1]}`;
        return;
      }
      S.fx = 'glow';
      S.notice = {
        fire: 'The 2 lowest cards are gone',
        air: `New numbers from a ${DIST[a.dist].n.toLowerCase()} curve`,
        water: 'New effects. Tap the pack in the hangar to see them',
        earth: a.max === max ? `The maximum stayed at ${max}` : `The maximum went from ${max} to ${a.max}`,
      }[b.el];
    },
    etch() {
      const { a, b } = mix();
      if (!burnForMarks(S.r, b.id, a.id)) return;
      S.h.stg = null;
      S.fx = 'glow';
      S.notice = 'New marks. Tap the pack in the hangar to see them';
    },
    power() {
      const n = S.r.drones.length;
      if (!burnForDrone(S.r, S.h.plug)) return;
      S.h.plug = null;
      S.notice = 'Another piece built';
      if (S.r.drones.length > n) {
        go('home');
        S.h.pad = n;
        S.notice = `${dName(n)} is ready. Load it with ${S.r.o.minCards} cards`;
      }
    },
    attune() {
      const d = S.r.drones[S.h.pad];
      if (!burnOnDrone(S.r, S.h.cor, S.h.pad)) return;
      S.h.cor = null;
      if (!d.burned.length) {
        go('home');
        S.notice = `${dName(S.h.pad)} now has ${EL[d.aff].name} affinity`;
      }
    },
    foe(n) {
      choosePolished(S.r, n);
    },
    jig() {
      during(g => useJig(g, S.unit));
    },
    weld(key) {
      S.g.fusions[key].solid = true;
      settle();
    },
    take(i) {
      discover(S.r, ELSD[i]);
    },
    fight() {
      go('home');
      Object.assign(S, { won: null, news: [], unit: 0, slots: null, g: startFight(S.r) });
      calm();
      scrollTo(0, 0);
    },
    unit(i) {
      calm();
      S.unit = i;
    },
    calm,
    // Tapping a card raises it. Then tap the fight to play it, or a glowing card to join them
    card(i) {
      const u = S.g.units[S.unit];
      if (S.onto !== null) S.onto = null;
      else if (S.lift === i) calm();
      else if (S.lift !== null && joins(S.g, u, u.hand[S.lift], u.hand[i])) S.onto = i;
      else S.lift = i;
    },
    playc() {
      during(g => play(g, S.unit, S.lift));
    },
    join() {
      joinCards(S.lift, S.onto);
    },
    end() {
      during(endTurn);
    },
    next() {
      S.g = S.won = null;
      S.h = HOME();
      scrollTo(0, 0);
    },
    ask() {
      S.ask = S.tune = true;
    },
    keep() {
      S.ask = false;
    },
    stay() {
      S.notice = '';
      S.r.rules = RULES;
    },
    fresh() {
      S = fresh(S.r.o);
      scrollTo(0, 0);
    },
  };
  // Puts a pack somewhere. Nothing is burned until the button for that place is pressed.
  function drop(id, to) {
    const { h } = S,
      other = to && to.startsWith('pack:') ? +to.slice(5) : null;
    S.notice = '';
    S.held = null;
    if (to === 'core' && h.focus === 'home') to = 'bay'; // a quick drop loads, holding opens the core
    if (other !== null && other !== id) {
      go('circle');
      put(other, 'alt');
      put(id, 'stg');
    } else if (to === 'circle') {
      h.focus = 'circle';
      put(id, h.alt === null || h.alt === id ? 'alt' : 'stg');
    } else if (to === 'bench') {
      h.focus = 'bench';
      put(id, 'plug');
    } else if (to === 'core') {
      h.focus = 'core';
      put(id, 'cor');
    } else if (to === 'bay') {
      P(id).at = h.pad;
    } else if (to === 'shelf') {
      if (placed(id)) putAway(id);
      else if (h.focus === 'home') P(id).at = null;
    }
  }
  // Dragging. The page isn't redrawn until the pack is let go, since that would end a touch.
  let drag = null,
    dragged = false,
    pressed = false;
  // Zoomed in, anywhere in the scene counts as the thing in focus
  const under = e => {
    const el = document.elementFromPoint(e.clientX, e.clientY);
    return el?.closest('[data-drop]') || (S.h.focus !== 'home' && el?.closest('.stage')) || null;
  };
  const dropOf = el => el && (el.dataset.drop || S.h.focus);
  function tell(id, to) {
    const p = P(id),
      home = S.h.focus === 'home';
    if (to === 'bay') return `Load into ${dName(S.h.pad)}`;
    if (to === 'circle')
      return home
        ? 'Hold to go to the circle'
        : S.h.alt === null || S.h.alt === id
          ? 'Change this pack'
          : `Burn ${EL[p.el].name} into ${P(S.h.alt).name}`;
    if (to === 'bench') return home ? 'Hold to go to the workbench' : 'Plug it in as power';
    if (to === 'core') return home ? 'Drop to load, or hold for affinity' : 'Burn for affinity';
    if (to && to.startsWith('pack:') && +to.slice(5) !== id)
      return `Burn ${EL[p.el].name} into ${P(+to.slice(5)).name}`;
    return `${full(p)}, ${EL[p.el].name}`;
  }
  // Look inside a pack: hold it, right-click it, or press I or the Menu key
  function peek(id) {
    if (S.g || S.moving || S.panel || S.sel !== null) return;
    if (drag) dragged = pressed = true; // lifting the finger must not press what opened under it
    endDrag();
    Object.assign(S, { sel: id, held: null, notice: '' });
    render();
    app.querySelector('.panel .btn').focus({ preventScroll: true });
  }
  function endDrag() {
    if (!drag) return;
    clearTimeout(drag.hold);
    clearTimeout(drag.peek);
    drag.ghost?.remove();
    app.querySelector('.hangar')?.classList.remove('carrying');
    drag = null;
  }
  app.addEventListener('pointerdown', e => {
    if (S.g || e.button > 0 || drag) return;
    const t = e.target.closest('[data-p]'),
      swipe = !t && S.h.focus === 'home' && S.r.drones.length > 1 && e.target.closest('.stage');
    dragged = false;
    if ((t && !S.moving) || swipe)
      drag = { t, id: t ? +t.dataset.p : null, x: e.clientX, y: e.clientY, pid: e.pointerId, swipe };
    if (drag?.t && e.pointerType !== 'mouse') drag.peek = setTimeout(peek, 450, drag.id);
  });
  addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.pid || drag.swipe) return;
    if (!drag.ghost) {
      const dx = Math.abs(e.clientX - drag.x),
        dy = Math.abs(e.clientY - drag.y);
      if (Math.hypot(dx, dy) < 8) return;
      clearTimeout(drag.peek);
      // On a long shelf a sideways slide scrolls it, and lifting picks the pack up
      if (e.pointerType === 'touch' && dx > dy && drag.t.closest('.rack.long')) return;
      dragged = true;
      drag.ghost = drag.t.cloneNode(true);
      drag.ghost.removeAttribute('data-drop');
      drag.ghost.className = drag.t.className.replace(/small|mini/g, '') + ' ghost';
      drag.ghost.style.cssText = '';
      document.body.append(drag.ghost);
      drag.t.classList.add('lifted');
      app.querySelector('.hangar').classList.add('carrying');
    }
    drag.ghost.style.left = e.clientX + 'px';
    drag.ghost.style.top = e.clientY + 'px';
    const el = under(e),
      to = dropOf(el);
    if (el !== drag.el) {
      drag.el?.classList.remove('over');
      el?.classList.add('over');
      drag.el = el;
      clearTimeout(drag.hold);
      // Holding a pack over a place brings it into focus, still holding the pack
      if (S.h.focus === 'home' && ['circle', 'bench', 'core'].includes(to))
        drag.hold = setTimeout(() => {
          if (!drag) return;
          S.h.focus = shown = to;
          app.querySelector('.hangar').dataset.focus = to;
          app.querySelector('.say').textContent = tell(drag.id, to);
        }, 350);
      app.querySelector('.say').textContent = tell(drag.id, to);
    }
  });
  addEventListener('pointerup', e => {
    setTimeout(() => (dragged = pressed = false), pressed ? 300 : 0);
    if (!drag || e.pointerId !== drag.pid) return;
    const { id, ghost, swipe, x } = drag,
      to = dropOf(under(e)),
      far = e.clientX - x;
    endDrag();
    if (swipe && Math.abs(far) > 50) {
      const n = S.r.drones.length;
      dragged = true;
      act.pad((S.h.pad + (far < 0 ? 1 : n - 1)) % n);
      render();
    } else if (ghost) {
      drop(id, to);
      render();
    }
  });
  addEventListener('pointercancel', e => {
    if (!drag || e.pointerId !== drag.pid) return;
    const redraw = !!drag.ghost;
    endDrag();
    dragged = false;
    if (redraw) render();
  });
  // In a fight: drag a card up to play it, or onto a glowing card to join them
  let pull = null;
  const cardUnder = e => document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-c], .scene');
  function endPull() {
    pull?.ghost?.remove();
    pull = null;
  }
  app.addEventListener('pointerdown', e => {
    const t = S.g && !S.g.over && e.button <= 0 && !pull && e.target.closest('[data-c]');
    dragged = false;
    if (t) pull = { t, i: +t.dataset.c, x: e.clientX, y: e.clientY, pid: e.pointerId };
  });
  addEventListener('pointermove', e => {
    if (!pull || e.pointerId !== pull.pid) return;
    const g = S.g,
      u = g.units[S.unit],
      c = u.hand[pull.i],
      say = app.querySelector('.say');
    if (!pull.ghost) {
      if (Math.hypot(e.clientX - pull.x, e.clientY - pull.y) < 8) return;
      dragged = true;
      const { width, height } = getComputedStyle(pull.t);
      pull.ghost = pull.t.cloneNode(true);
      pull.ghost.className = pull.t.className.replace(/lift|onto|could/g, '') + ' ghost';
      pull.ghost.style.cssText = `width:${width};height:${height}`;
      document.body.append(pull.ghost);
      for (const x of app.querySelectorAll('[data-c]')) {
        x.classList.remove('lift', 'onto', 'could');
        x.classList.add(x === pull.t ? 'lifted' : joins(g, u, c, u.hand[x.dataset.c]) ? 'could' : 'dim');
      }
    }
    pull.ghost.style.left = e.clientX + 'px';
    pull.ghost.style.top = e.clientY + 'px';
    const el = cardUnder(e);
    if (el === pull.el) return;
    pull.el?.classList.remove('over');
    el?.classList.add('over');
    pull.el = el;
    say.textContent = el?.matches('.scene')
      ? c.spare
        ? says(g, u, c)
        : u.plays
          ? `Let go to play it. ${describe(g, c, u).join('. ')}.`
          : `${dName(u.di)} has no actions left`
      : (el && joinSays(g, u, c, u.hand[el.dataset.c])) || says(g, u, c);
  });
  addEventListener('pointerup', e => {
    if (!pull || e.pointerId !== pull.pid) return;
    const { i, ghost } = pull,
      el = cardUnder(e);
    endPull();
    if (!ghost) return;
    calm();
    if (el?.matches('.scene')) during(g => play(g, S.unit, i));
    else if (el) joinCards(i, +el.dataset.c);
    render();
  });
  addEventListener('pointercancel', e => {
    if (!pull || e.pointerId !== pull.pid) return;
    const redraw = !!pull.ghost;
    endPull();
    dragged = false;
    if (redraw) render();
  });
  app.addEventListener('click', e => {
    if (dragged) return;
    const b = e.target.closest('[data-a]');
    // With a pack picked up, the drone and the shelf are places to put it
    if (!b && !S.g && S.held !== null) {
      const to = e.target.closest('[data-drop]')?.dataset.drop;
      if (to) drop(S.held, to);
      else clear();
      render();
      return;
    }
    if (!b && S.g && !S.g.over && S.lift !== null) {
      if (!e.target.closest('.scene')) calm();
      else if (S.g.units[S.unit].plays && !S.g.units[S.unit].hand[S.lift].spare) act.playc();
      render();
      return;
    }
    if (!b || b.disabled) return;
    const [k, ...n] = b.dataset.a.split(':');
    act[k](...n.map(Number));
    render();
  });
  app.addEventListener('contextmenu', e => {
    const t = !S.g && e.target.closest('[data-p]');
    if (!t) return;
    e.preventDefault();
    if (!drag?.ghost) peek(+t.dataset.p);
  });
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.target.matches?.('select, input')) return;
    if (e.key === 'Escape') onBack();
    else if (e.key.toLowerCase() === 'i' && !S.g) {
      const id = document.activeElement?.dataset?.p ?? S.held;
      if (id !== null) peek(+id);
    }
  });
  app.addEventListener('change', e => {
    const k = e.target.dataset.o;
    if (!k) return;
    S.r.o[k] = +e.target.value;
    S.tune = true;
    render();
  });
  // Android back button: close a panel first. false lets the app close, and the save brings a fight back.
  window.onBack = () => {
    if (S.g && !S.g.over && S.lift !== null) calm();
    else if (S.g) {
      if (!S.won || S.r.offer.length) return false;
      act.next();
    } else if (S.sel !== null || S.held !== null || S.panel || S.moving) clear();
    else if (S.h.focus !== 'home') go('home');
    else return false;
    render();
    return true;
  };
  const start = d => {
    S = d && d.v === 5 && d.r ? d : fresh();
    S.r.o = { ...DEFAULTS, ...S.r.o }; // older saves lack newer settings
    // v0.12 halved the cost of drones. Saves keep their settings, so move the old default over once
    if (!S.halved && S.r.o.drone === 10) {
      S.r.o.drone = S.r.o.network = DEFAULTS.drone;
      if (!S.g) finishDrones(S.r);
    }
    S.halved = true;
    S.h = { ...HOME(), ...S.h };
    S.held = null;
    calm();
    for (const k of SPOTS) if (!spot(k)) S.h[k] = null;
    if (S.h.pad >= S.r.drones.length) S.h.pad = 0;
    if (S.sel === undefined || (S.sel !== null && !P(S.sel))) S.sel = null;
    shown = S.h.focus;
    render();
  };
  // claude.hot carries state across updates when the page runs as a Claude artifact; elsewhere use localStorage
  const load = () => {
    try {
      return JSON.parse(localStorage.getItem(KEY));
    } catch (e) {
      return null;
    }
  };
  const hot = window.claude?.hot;
  hot?.snapshot?.(() => S);
  if (hot?.ready) hot.ready(d => start(d && d.v === 5 ? d : load()));
  else start(load());
}
