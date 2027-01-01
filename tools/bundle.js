// Puts the game together from what the Blood compiler built:
//   web/game.js             the WebAssembly module as text, so that web/index.html opens straight from disk
//   web/models.js           the drones' module and their shader, likewise
//   dist/garbagetron.html   everything in one file, for sharing or updating the Claude artifact
// Usage: node tools/bundle.js [game.wasm drones.wasm]. Without the modules it uses what is already there.
const fs = require('fs'),
  path = require('path');
const web = path.join(__dirname, '../web'),
  dist = path.join(__dirname, '../dist'),
  read = f => fs.readFileSync(path.join(web, f), 'utf8');
if (process.argv[2]) {
  const note = "// Built from blood/ by blood/build.sh. Don't edit.\n",
    text = f => `'${fs.readFileSync(f).toString('base64')}'`,
    aura = fs.readFileSync(path.join(__dirname, '../blood/drones/aura.glsl'), 'utf8');
  fs.writeFileSync(path.join(web, 'game.js'), `${note}const GAME =\n  ${text(process.argv[2])};\n`);
  fs.writeFileSync(
    path.join(web, 'models.js'),
    `${note}const MODELS =\n  ${text(process.argv[3])};\nconst AURA = ${JSON.stringify(aura.trim())};\n`,
  );
}
const css = read('style.css').replace(
  /url\(["']?((?:fonts|art)\/[^"')]+)["']?\)/g,
  (_, f) =>
    `url(data:${f.endsWith('webp') ? 'image/webp' : 'font/woff2'};base64,${fs.readFileSync(path.join(web, f)).toString('base64')})`,
);
const html = read('index.html')
  .replace('<link rel="stylesheet" href="style.css">', () => `<style>\n${css}</style>`)
  .replace(/<script src="([^"]+)"><\/script>/g, (_, f) => `<script>\n${read(f)}</script>`);
fs.mkdirSync(dist, { recursive: true });
fs.writeFileSync(path.join(dist, 'garbagetron.html'), html);
console.log('dist/garbagetron.html', Math.round(html.length / 1024) + ' KB');
