// Opens both versions of the game at phone size, deals them the same dice, makes the same random taps in
// each, both set to
// draw 4 cards, and expects the same screen after every tap. Needs Playwright and Chromium. Run from anywhere:
//   node tools/compare-ui.js [seed [taps]]
// SHOTS=folder saves a picture of the Blood version now and then.
const path = require('path'),
  assert = require('assert');
const { chromium } = require('playwright');
const seed = +process.argv[2] || 1,
  taps = +process.argv[3] || 300;
function dice(a) {
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
(async () => {
  const browser = await chromium.launch(),
    errors = [];
  const open = async file => {
    const page = await (await browser.newContext({ viewport: { width: 412, height: 860 }, deviceScaleFactor: 2, reducedMotion: 'reduce', offline: true })).newPage();
    page.on('pageerror', e => errors.push(`${file}: ${e.message}`));
    await page.addInitScript(`Math.random = (${dice})(${seed})`);
    await page.goto('file://' + path.join(__dirname, '../dist', file));
    await page.waitForSelector('#app > *');
    return page;
  };
  const js = await open('garbagetron.html'),
    blood = await open('garbagetron-blood.html');
  // Curves are worked out by two different maths libraries, so only their last decimals may differ
  const look = page =>
    page.evaluate(() => document.getElementById('app').innerHTML.replace(/\d+\.\d{4,}/g, n => (+n).toFixed(3)));
  // Skips tuning drop-downs and starting again, which would throw the run away
  const buttons = page =>
    page.evaluate(() => [...new Set([...document.querySelectorAll('#app [data-a]:not(:disabled)')].map(b => b.dataset.a))].filter(a => !/^(fresh|ask|keep|menu)$/.test(a)));
  const tap = (page, a) => page.evaluate(a => document.querySelector(`#app [data-a="${a}"]:not(:disabled)`).click(), a);
  const saved = page => page.evaluate(() => JSON.parse(localStorage['packlab5-blood']));
  const choose = dice(seed * 7919),
    pick = a => a[Math.floor(choose() * a.length)];
  let most = 1,
    fights = 0,
    kinds = new Set();
  // Discoveries come late, so start some seeds with them
  for (const [page, key] of [
    [js, 'packlab5'],
    [blood, 'packlab5-blood'],
  ]) {
    await page.evaluate(
      ([key, late]) => {
        const s = JSON.parse(localStorage[key]);
        s.r.o.hand = 4;
        if (late) {
          s.r.found = ['improvise', 'weld', 'jig', 'etch', 'transplant'];
          s.r.o.hull = 400;
          s.r.o.foe = 40; // easy opponents, to reach later rounds
        }
        localStorage[key] = JSON.stringify(s);
      },
      [key, seed % 2],
    );
    await page.reload();
    await page.waitForSelector('#app > *');
  }
  for (let n = 0; n < taps; n++) {
    let all = await buttons(js);
    if (!all.length) all = ['fresh']; // the run is over
    // Lean towards finishing things, or taps go round in circles
    const useful = all.filter(a => /^(mix|etch|power|attune|playc|join|end|fight|jig|weld|take|next)/.test(a));
    const a = useful.length && choose() < 0.45 ? pick(useful) : pick(all);
    kinds.add(a.split(':')[0]);
    // Look inside a pack now and then, which taps can't do
    const peek = a.startsWith('tap:') && choose() < 0.3;
    if (a === 'fight') fights++;
    await tap(js, a);
    await tap(blood, a);
    if (peek) for (const page of [js, blood]) await page.keyboard.press('i');
    const [x, y] = await Promise.all([look(js), look(blood)]);
    assert.equal(y, x, `seed ${seed}, tap ${n}: ${a}`);
    assert.deepEqual(errors, []);
    most = Math.max(most, (await saved(blood)).r.round);
    if (process.env.SHOTS && n % 25 === 0) await blood.screenshot({ path: `${process.env.SHOTS}/${seed}-${n}.png` });
  }
  console.log(`seed ${seed}: ${taps} taps, ${fights} fights, reached round ${most}, same screens. Tapped: ${[...kinds].join(' ')}`);
  // The Blood version can carry on a JavaScript save
  const text = await js.evaluate(() => localStorage.packlab5);
  await blood.evaluate(t => (localStorage['packlab5-blood'] = t.replace(/"rules":\d+/, '"rules":' + RULES)), text);
  await blood.reload();
  await js.reload();
  await blood.waitForSelector('#app > *');
  assert.equal(await look(blood), await look(js), 'carrying on a save');
  assert.deepEqual(errors, []);
  await browser.close();
})().catch(e => {
  console.error(String(e.message).slice(0, 3000));
  process.exit(1);
});
