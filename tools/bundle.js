// Builds dist/garbagetron.html: one self-contained file, for sharing or updating the Claude artifact.
const fs = require('fs'),
  path = require('path');
const web = path.join(__dirname, '../web'),
  read = f => fs.readFileSync(path.join(web, f), 'utf8');
const css = read('style.css').replace(
  /url\(["']?(fonts\/[^"')]+)["']?\)/g,
  (_, f) => `url(data:font/woff2;base64,${fs.readFileSync(path.join(web, f)).toString('base64')})`,
);
const html = read('index.html')
  .replace('<link rel="stylesheet" href="style.css">', () => `<style>\n${css}</style>`)
  .replace(/<script src="([^"]+)"><\/script>/g, (_, f) => `<script>\n${read(f)}</script>`);
fs.mkdirSync(path.join(__dirname, '../dist'), { recursive: true });
fs.writeFileSync(path.join(__dirname, '../dist/garbagetron.html'), html);
console.log('dist/garbagetron.html', Math.round(html.length / 1024) + ' KB');
