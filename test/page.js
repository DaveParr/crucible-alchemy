// Plays the built game in a browser at phone size, by touch: taps, drags, holds, the back button, reloads and
// old saves. The rules and screens have their own tests in blood/, so this checks the page around them.
// Needs Playwright and Chromium. Usage: node test/page.js [folder for pictures]
const path = require('path'),
  assert = require('assert');
const { chromium } = require('playwright');
const FILE = 'file://' + path.join(__dirname, '../web/index.html'),
  shots = process.argv[2];
(async () => {
  const browser = await chromium.launch(),
    context = await browser.newContext({
      viewport: { width: 412, height: 860 },
      deviceScaleFactor: 2,
      hasTouch: true,
      isMobile: true,
      offline: true,
    }),
    page = await context.newPage(),
    errors = [];
  // Keeps hold of the drones' graphics, so that they can be taken away
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (kind, ...more) {
      if (kind !== 'webgl2') return get.call(this, kind, ...more);
      return sessionStorage.plain ? null : (window.graphics = get.call(this, kind, ...more));
    };
  });
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => m.type() === 'error' && errors.push(m.text()));
  const load = async () => {
    await page.goto(FILE);
    await page.waitForSelector('#app > *');
  };
  const state = () => page.evaluate(() => JSON.parse(localStorage.packlab6));
  const shot = async name => {
    if (!shots) return;
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(shots, name + '.png') });
  };
  const middle = async q => {
    const b = await page.locator(q).first().boundingBox();
    return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
  };
  const cdp = await context.newCDPSession(page);
  const touch = (type, at) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: at ? [at] : [] });
  const drag = async (from, to, during) => {
    const a = await middle(from),
      b = await middle(to);
    await touch('touchStart', a);
    for (let i = 1; i <= 6; i++)
      await touch('touchMove', { x: a.x + ((b.x - a.x) * i) / 6, y: a.y + ((b.y - a.y) * i) / 6 });
    if (during) await during();
    await touch('touchEnd');
    await page.waitForTimeout(50);
  };
  const say = () => page.locator('.say').textContent();
  const step = name => console.log('ok', name);

  await load();
  let s = await state();
  assert.equal(s.r.packs.length, 3);
  await shot('hangar');
  step('a new run opens from disk');

  await drag('.onpad [data-p]', '.shelf .rack');
  s = await state();
  assert.equal(s.r.packs.filter(p => p.at === null).length, 1);
  await drag('.rack [data-p]', '.padzone', async () => assert.equal(await say(), 'Load into Drone 1'));
  assert.ok((await state()).r.packs.every(p => p.at === 0));
  step('dragging packs unloads and loads them');

  // How many pixels of a drone's picture are filled in
  const filled = spot =>
    page.evaluate(spot => {
      const c = document.querySelector(`[data-spot="${spot}"]`);
      return c.getContext('2d').getImageData(0, 0, c.width, c.height).data.filter((v, i) => i % 4 === 3 && v > 200).length;
    }, spot);
  await page.waitForTimeout(400);
  assert.ok((await filled('pad')) > 5000 && (await filled('bench')) > 500);
  step('the hangar shows a drone, and the plan of the next one');

  // The circle opens in round 2, and is explained once
  assert.equal(await page.locator('.cover').count(), 0);
  await page.evaluate(() => {
    const old = JSON.parse(localStorage.packlab6);
    old.r.round = 2;
    localStorage.packlab6 = JSON.stringify(old);
  });
  await load();
  assert.match(await page.locator('.lesson').textContent(), /alchemy circle/);
  await shot('lesson');
  await page.locator('[data-a="learn:1"]').tap();
  assert.equal(await page.locator('.lesson').count(), 0);
  step('the circle is explained when it opens');

  await page.waitForTimeout(300);
  await drag('.onpad [data-p]', '.cover.left', async () => {
    await page.waitForTimeout(450);
    assert.equal(await page.locator('.hangar').getAttribute('data-focus'), 'circle');
  });
  s = await state();
  assert.equal(s.h.focus, 'circle');
  assert.notEqual(s.h.alt, null);
  await shot('circle');
  assert.equal(await page.evaluate(() => onBack()), true);
  assert.equal((await state()).h.focus, 'home');
  assert.equal(await page.evaluate(() => onBack()), false);
  step('holding a pack over the circle goes there, and back returns');

  await page.waitForTimeout(600); // the camera is moving
  await touch('touchStart', await middle('.onpad [data-p]'));
  await page.waitForTimeout(550);
  assert.equal(await page.locator('.panel').count(), 1);
  await touch('touchEnd');
  await page.waitForTimeout(350);
  assert.equal(await page.locator('.panel').count(), 1);
  await shot('pack');
  await page.locator('[data-a="close"]').tap();
  assert.equal(await page.locator('.panel').count(), 0);
  step('holding a pack opens it, and lifting the finger leaves it open');

  await page.locator('[data-a="fight"]').tap();
  assert.equal((await state()).g.units[0].hand.length, 4);
  await page.waitForTimeout(500);
  await shot('tutorial-1');
  const glowing = await page.evaluate(() => [...document.querySelectorAll('.cd.could')].map(c => +c.dataset.c));
  const mate = await page.evaluate(async i => {
    const card = document.querySelector(`[data-c="${i}"]`);
    card.click();
    const other = +document.querySelector('.cd.could').dataset.c;
    onBack();
    return other;
  }, glowing[0]);
  await page.waitForTimeout(300);
  await drag(`[data-c="${glowing[0]}"]`, `[data-c="${mate}"]`, async () => {
    assert.match(await say(), /^Let go to fuse/);
    await shot('fusing');
  });
  s = await state();
  assert.deepEqual([s.coach, s.g.units[0].plays, s.g.units[0].hand.length], [2, 2, 3]);
  await shot('tutorial-2');
  await page.evaluate(() => document.querySelector('[data-a="end"]').click());
  s = await state();
  const kept = s.g.units[0].hand.findIndex(c => c.bits);
  assert.ok(kept >= 0 && s.g.units[0].hand.length === 5);
  await page.waitForTimeout(500);
  await shot('waiting');
  await drag(`[data-c="${kept}"]`, '.foerow');
  assert.equal((await state()).coach, 3);
  await shot('tutorial-3');
  await page.evaluate(() => document.querySelector('[data-a="skip"]').click());
  assert.equal(await page.locator('.coach').count(), 0);
  step('the tutorial: fuse by dragging, keep it a turn, then use it');

  await page.evaluate(() => {
    const old = JSON.parse(localStorage.packlab6);
    old.g = null;
    localStorage.packlab6 = JSON.stringify(old);
  });
  await load();
  await page.locator('[data-a="fight"]').tap();
  await page.waitForTimeout(500);
  await drag('[data-c="1"]', '.foerow', async () => assert.match(await say(), /^Let go to play it/));
  assert.equal((await state()).g.units[0].plays, 2);
  await shot('battle');
  // Chromium's emulated touch drops the first tap after a drag, as it did in the JavaScript version
  await page.locator('[data-c]').first().tap();
  if ((await state()).lift === null) await page.locator('[data-c]').first().tap();
  assert.equal((await state()).lift, 0);
  await page.locator('[data-a="playc"]').tap();
  assert.equal((await state()).g.units[0].plays, 1);
  step('cards can be dragged or tapped to play them');

  // A browser downloads the log, and the Android app is handed it
  s = await state();
  assert.equal(s.log.filter(l => / plays /.test(l)).length, 3);
  await page.evaluate(() => {
    const old = JSON.parse(localStorage.packlab6);
    localStorage.fight = JSON.stringify(old.g);
    old.g = null;
    localStorage.packlab6 = JSON.stringify(old);
  });
  await load();
  await page.locator('[data-a="menu"]').tap();
  await shot('menu');
  const [file] = await Promise.all([page.waitForEvent('download'), page.locator('[data-a="share:0"]').tap()]);
  assert.equal(file.suggestedFilename(), 'garbagetron-run.txt');
  const text = require('fs').readFileSync(await file.path(), 'utf8');
  assert.match(text, /^Garbagetron run log\n[^]*== Round 2: [^]* plays [^]*Shared from the hangar/);
  const shared = await page.evaluate(() => {
    let got;
    window.Phone = { share: t => (got = t) };
    document.querySelector('[data-a="share:0"]').click();
    delete window.Phone;
    return got;
  });
  assert.equal(shared, text);
  await page.evaluate(() => {
    const old = JSON.parse(localStorage.packlab6);
    old.g = JSON.parse(localStorage.fight);
    localStorage.removeItem('fight');
    old.panel = '';
    localStorage.packlab6 = JSON.stringify(old);
  });
  await load();
  step('the Share run button hands over the log');

  const words = () => page.locator('#app').textContent();
  const before = await words();
  await load();
  assert.equal(await words(), before);
  step('a reload carries the fight on');

  for (const key of ['packlab5', 'packlab5-blood']) {
    await page.evaluate(key => {
      const old = { ...JSON.parse(localStorage.packlab6), v: 5, best: key.length };
      old.r.rules = 9;
      old.r.o.hand = 4;
      old.r.o.plays = 2;
      localStorage.clear();
      localStorage[key] = JSON.stringify(old);
    }, key);
    await load();
    s = await state();
    assert.deepEqual([s.best, s.r.o.hand, s.r.o.plays, s.v], [key.length, 4, 0, 7]);
  }
  step('saves from the JavaScript version open');

  await page.evaluate(() => (localStorage.packlab6 = 'nonsense'));
  await load();
  assert.equal((await state()).r.round, 1);
  step('a broken save starts a new run');

  // Every affinity at once, in a fight
  await page.evaluate(() => {
    const old = JSON.parse(localStorage.packlab6),
      packs = old.r.packs.slice(0, 3);
    old.r.drones = ['fire', 'air', 'water', 'earth'].map(aff => ({ aff, charge: [] }));
    old.seen = ['fuse', 'drone'];
    old.r.packs = [0, 1, 2, 3].flatMap(at => packs.map((p, i) => ({ ...p, id: at * 3 + i, at })));
    localStorage.packlab6 = JSON.stringify(old);
  });
  await load();
  assert.equal((await state()).r.drones.length, 4);
  await page.locator('[data-a="fight"]').tap();
  await page.waitForTimeout(1500);
  for (const n of [0, 1, 2, 3]) assert.ok((await filled(`wing${n}`)) > 500, `drone ${n + 1} is missing`);
  await shot('wing');
  assert.equal(await page.evaluate(() => document.querySelectorAll('[data-drone="4"]').length), 1);
  for (const spot of ['foe', 'ours']) assert.ok((await filled(spot)) > 3000, `${spot} is missing`);
  step('each affinity has its drone in a fight, and both ships are there');


  // Android takes the graphics away in the background and gives them back later
  const lose = await page.evaluateHandle(() => graphics.getExtension('WEBGL_lose_context'));
  await lose.evaluate(l => l.loseContext());
  await page.waitForTimeout(300);
  assert.ok((await filled('wing0')) > 500);
  await lose.evaluate(l => l.restoreContext());
  await page.waitForTimeout(500);
  assert.equal(await page.evaluate(() => graphics.isContextLost()), false);
  assert.ok((await filled('wing0')) > 500);
  await page.evaluate(() => (sessionStorage.plain = 1));
  await load();
  await page.waitForTimeout(600);
  assert.ok((await filled('wing0')) > 500);
  await page.evaluate(() => sessionStorage.clear());
  step('drones survive losing the graphics, and are drawn without an aura where there are none');
  await page.evaluate(() => localStorage.clear());
  await load();

  let fights = 0;
  for (let n = 0; n < 250; n++)
    fights += await page.evaluate(() => {
      const all = [...document.querySelectorAll('#app [data-a]:not(:disabled)')].filter(b => !/^(ask|menu|share)/.test(b.dataset.a)),
        key = all.filter(b => /^(fight|playc|end|join|next|take|weld|mix|learn)/.test(b.dataset.a)),
        from = key.length && Math.random() < 0.5 ? key : all,
        b = from[Math.floor(Math.random() * from.length)];
      b.click();
      return b.dataset.a === 'fight' ? 1 : 0;
    });
  step(`250 random taps, ${fights} fights`);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'wider than the phone');
  assert.deepEqual(errors, []);
  await browser.close();
})().catch(e => {
  console.error(e);
  process.exit(1);
});
