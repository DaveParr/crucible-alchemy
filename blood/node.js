// Loads the built Blood rules in Node, for the tests and the simulator.
const fs = require('fs'),
  path = require('path');
const wasm = fs.readFileSync(path.join(__dirname, '../dist/garbagetron.wasm'));
module.exports = require('./host.js')(new WebAssembly.Module(wasm));
