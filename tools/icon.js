// Redraws the launcher icon from the ship in web/models.js. Usage: node tools/icon.js. Needs Playwright and Chromium.
const fs = require('fs'),
  path = require('path'),
  { chromium } = require('playwright');
const root = path.join(__dirname, '..'),
  SIZE = 864;
(async () => {
  const text = fs.readFileSync(path.join(root, 'web/models.js'), 'utf8').match(/MODELS =\s*'([^']+)'/)[1],
    x = (await WebAssembly.instantiate(Buffer.from(text, 'base64'), {})).instance.exports,
    room = bytes => x.blood_alloc(bytes, 16) >>> 0;
  x.__wasm_call_ctors?.();
  const n = SIZE * SIZE,
    [pose, out, depth, solid] = [room(32), room(n * 4), room(n * 4), room(n * 2)],
    ship = x.drone_open(8);
  while (x.drone_paint(ship, 1e6));
  // Turned to the right, seen from a little above, and with no shadow
  new Float32Array(x.memory.buffer, pose, 5).set([0.85, 0.16, 1, 1, 0]);
  x.drone_draw(ship, pose, 5, SIZE, SIZE, out, n, depth, n, solid, n, pose, 0, pose, 0);
  const dots = Buffer.from(x.memory.buffer, out, n * 4).toString('base64'),
    browser = await chromium.launch();
  for (const [name, size, back, wide] of [
    ['ic_fg', 432, 'transparent', 0.66],
    ['ic', 192, '#4b4944', 1],
  ]) {
    const page = await browser.newPage({ viewport: { width: size, height: size } });
    await page.setContent(
      `<body style="margin:0;height:100vh;display:grid;place-items:center;background:${back}"><canvas width=${SIZE} height=${SIZE} style="width:${size * wide}px">`,
    );
    await page.evaluate(
      ([dots, size]) => {
        const all = Uint8ClampedArray.from(atob(dots), c => c.charCodeAt(0));
        document
          .querySelector('canvas')
          .getContext('2d')
          .putImageData(new ImageData(all, size, size), 0, 0);
      },
      [dots, SIZE],
    );
    await page.screenshot({ path: path.join(root, `android/app/src/main/res/mipmap-xxxhdpi/${name}.png`), omitBackground: true });
  }
  await browser.close();
})();
