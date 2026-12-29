// Puts the game together from what the Blood compiler built:
//   web/game.js             the WebAssembly module as text, so that web/index.html opens straight from disk
//   dist/garbagetron.html   everything in one file, for sharing or updating the Claude artifact
// Usage: node tools/bundle.js [module.wasm]. Without a module it uses the game.js that is already there.
const fs = require('fs'),
  path = require('path');
const web = path.join(__dirname, '../web'),
  dist = path.join(__dirname, '../dist'),
  read = f => fs.readFileSync(path.join(web, f), 'utf8');
if (process.argv[2])
  fs.writeFileSync(
    path.join(web, 'game.js'),
    `// Built from blood/ by blood/build.sh. Don't edit.\nconst GAME =\n  '${fs.readFileSync(process.argv[2]).toString('base64')}';\n`,
  );
const css = read('style.css').replace(
  /url\(["']?(fonts\/[^"')]+)["']?\)/g,
  (_, f) => `url(data:font/woff2;base64,${fs.readFileSync(path.join(web, f)).toString('base64')})`,
);
const html = read('index.html')
  .replace('<link rel="stylesheet" href="style.css">', () => `<style>\n${css}</style>`)
  .replace(/<script src="([^"]+)"><\/script>/g, (_, f) => `<script>\n${read(f)}</script>`);
fs.mkdirSync(dist, { recursive: true });
fs.writeFileSync(path.join(dist, 'garbagetron.html'), html);
console.log('dist/garbagetron.html', Math.round(html.length / 1024) + ' KB');
