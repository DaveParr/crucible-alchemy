// Builds dist/garbagetron.html: one self-contained file, for sharing or updating the Claude artifact.
// With "blood" it builds dist/garbagetron-blood.html instead, the same screens on the Blood rules.
const fs = require('fs'),
  path = require('path');
const web = path.join(__dirname, '../web'),
  dist = path.join(__dirname, '../dist'),
  read = f => fs.readFileSync(path.join(web, f), 'utf8');
const blood = process.argv[2] === 'blood';
// The rules load in the background, so the screens wait for them
const bloodScript = () => `${read('../blood/host.js')}
const screens = () => {
${read('ui.js')}
};
const bytes = Uint8Array.from(atob('${fs.readFileSync(path.join(dist, 'garbagetron.wasm')).toString('base64')}'), c => c.charCodeAt(0));
WebAssembly.compile(bytes).then(module => {
  Object.assign(globalThis, garbagetronBlood(module), { SAVE_KEY: 'packlab5-blood' });
  screens();
});`;
const css = read('style.css').replace(
  /url\(["']?(fonts\/[^"')]+)["']?\)/g,
  (_, f) => `url(data:font/woff2;base64,${fs.readFileSync(path.join(web, f)).toString('base64')})`,
);
let html = read('index.html').replace('<link rel="stylesheet" href="style.css">', () => `<style>\n${css}</style>`);
if (blood)
  html = html
    .replace('<script src="engine.js"></script>\n', '')
    .replace('<script src="ui.js"></script>', () => `<script>\n${bloodScript()}\n</script>`);
else html = html.replace(/<script src="([^"]+)"><\/script>/g, (_, f) => `<script>\n${read(f)}</script>`);
const out = blood ? 'garbagetron-blood.html' : 'garbagetron.html';
fs.mkdirSync(dist, { recursive: true });
fs.writeFileSync(path.join(dist, out), html);
console.log('dist/' + out, Math.round(html.length / 1024) + ' KB');
