// Draws the drones and ships in 3D wherever a screen has a <canvas data-drone>. The models, paint and drawing are written in
// Blood and arrive as WebAssembly in models.js. A shader adds the aura and thrust. This file only passes pictures on.
const Drones = (() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)'),
    ELEMENT = [0, 1, 2, 3, 4, 1, 4, 2, 0], // each machine's aura: see drones/shapes.blood for which is which
    PUSH = [0, 1, 2, 3, 4, 1, 4, 2, 1], // and what drives it
    MARKS = ['#8a8390', '#d9562f', '#e3b22c', '#3f86c4', '#5f9c4e', '#d9562f', '#5f9c4e', '#e3b22c', '#5fae8e'].map(c =>
      [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255),
    ),
    JETS = 4,
    NUMBERS = 7 + JETS * 7,
    GAP = 1000 / 30, // cards are read, not raced, so 30 pictures a second saves the battery
    BUDGET = 8, // milliseconds a picture that painting may take
    kept = new Map(), // the canvases by spot, so that a new screen doesn't restart them
    drawn = new WeakMap(), // what each still picture shows
    models = []; // by kind: the handle, and whether there is more to paint
  let x, // what the module exports
    gl,
    shader, // where the shader's settings go
    sheet, // the canvas it draws on, shared by every drone
    at = 0, // memory lent by the module, enough for `room` pixels
    room = 0,
    small, // the pose and the jets
    here = [],
    last = 0,
    scale = 2,
    slow = 0,
    fresh = true; // something changed since the last picture

  // ---------- The shader ----------
  function start() {
    const part = (kind, text) => {
        const p = gl.createShader(kind);
        gl.shaderSource(p, text);
        gl.compileShader(p);
        gl.attachShader(program, p);
      },
      program = gl.createProgram();
    part(gl.VERTEX_SHADER, '#version 300 es\nvoid main(){gl_Position=vec4(vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.,0,1);}');
    part(gl.FRAGMENT_SHADER, AURA);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      const why = gl.getProgramInfoLog(program);
      if (!gl.isContextLost()) console.warn('No aura:', why);
      return;
    }
    gl.useProgram(program);
    shader = {};
    for (const n of 'body glow depth deep size mid T unit tilt element push jets jet jetr mark'.split(' '))
      shader[n] = gl.getUniformLocation(program, n);
    // The drone's own pixels stay sharp, and its glow is smoothed
    [gl.NEAREST, gl.LINEAR, gl.NEAREST].forEach((how, i) => {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, how);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, how);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    });
    gl.uniform1i(shader.body, 0);
    gl.uniform1i(shader.glow, 1);
    gl.uniform1i(shader.depth, 2);
  }
  function aura(kind, plain, w, h, places) {
    const image = (i, inside, w, h, kind, type, data) => {
        gl.activeTexture(gl.TEXTURE0 + i);
        gl.texImage2D(gl.TEXTURE_2D, 0, inside, w, h, 0, kind, type, data);
      },
      memory = x.memory.buffer,
      gw = w >> 3,
      gh = h >> 3,
      [count, tilt, mx, my, unit, clock, deep, ...j] = new Float32Array(memory, places.jets, NUMBERS),
      ends = [],
      wide = [];
    for (let i = 0; i < JETS; i++) {
      ends.push(...j.slice(i * 7, i * 7 + 4));
      wide.push(...j.slice(i * 7 + 4, i * 7 + 7));
    }
    if (sheet.width < w || sheet.height < h) {
      sheet.width = Math.max(sheet.width, w);
      sheet.height = Math.max(sheet.height, h);
    }
    gl.viewport(0, 0, w, h);
    image(0, gl.RGBA, w, h, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(memory, places.out, w * h * 4));
    image(1, gl.RGBA, gw, gh, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(memory, places.glow, gw * gh * 4));
    image(2, gl.R32F, w, h, gl.RED, gl.FLOAT, new Float32Array(memory, places.depth, w * h));
    gl.uniform2f(shader.size, w, h);
    gl.uniform2f(shader.mid, mx, my);
    gl.uniform1f(shader.T, clock);
    gl.uniform1f(shader.unit, unit);
    gl.uniform1f(shader.tilt, tilt);
    gl.uniform1f(shader.deep, deep);
    gl.uniform1i(shader.element, plain ? 0 : ELEMENT[kind & 15]);
    gl.uniform1i(shader.push, plain ? 0 : PUSH[kind & 15]);
    gl.uniform1i(shader.jets, Math.min(JETS, count));
    gl.uniform4fv(shader.jet, ends);
    gl.uniform3fv(shader.jetr, wide);
    gl.uniform3fv(shader.mark, MARKS[kind & 15]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  // ---------- Pictures ----------
  // How each place holds its drone, `t` seconds in
  function pose(spot, t) {
    if (spot === 'pad') return [0.5 + t * 0.35, 0.16, t, 0];
    if (spot === 'bench') return [0.45 + Math.sin(t * 0.4) * 0.5, 0.14, t, 0];
    if (spot === 'foe') return [-0.6 + Math.sin(t * 0.4) * 0.16, 0.1, t, 1];
    if (spot === 'ours') return [0.85 + Math.sin(t * 0.45 + 2) * 0.14, 0.14, t + 5, 1];
    if (spot.startsWith('icon')) return [-0.6, 0.1, 1, 0];
    const n = +spot.slice(4);
    return [0.7 + Math.sin(t * 0.5 + n * 1.7) * 0.28, 0.14, t + n * 2.3, 1];
  }
  function model(kind) {
    return (models[kind] ??= { handle: x.drone_open(kind), more: true });
  }
  function draw(c, t) {
    const box = c.getBoundingClientRect();
    if (box.width < 2 || box.bottom < 0 || box.top > innerHeight || box.right < 0 || box.left > innerWidth) return;
    // Whole steps, so that the memory isn't resized for every picture while the camera moves
    const k = Math.min(devicePixelRatio || 1, scale, 900 / Math.max(box.width, box.height)),
      w = Math.max(16, Math.round((box.width * k) / 16) * 16),
      h = Math.max(16, Math.round((box.height * k) / 16) * 16),
      size = w * h,
      cells = (w >> 3) * (h >> 3);
    const { spot, drone, built } = c.dataset,
      kind = +drone,
      m = model(kind);
    if (spot.startsWith('icon')) {
      const now = [drone, w, h, m.more, !!shader].join();
      if (drawn.get(c) === now) return;
      drawn.set(c, now);
    }
    if (size > room) {
      if (at) x.blood_free(at, room * 11);
      room = size;
      at = x.blood_alloc(room * 11, 16) >>> 0;
      if (!at) throw new Error('No memory for the drones');
    }
    const out = at,
      depth = out + size * 4,
      solid = depth + size * 4,
      glow = (solid + size * 2 + 15) & ~15,
      jets = small + 32,
      [yaw, tilt, clock, ground] = pose(spot, t);
    new Float32Array(x.memory.buffer, small, 5).set([yaw, tilt, clock % 600, built / 10, ground]);
    x.drone_draw(m.handle, small, 5, w, h, out, size, depth, size, solid, size, glow, cells, jets, NUMBERS);
    if (c.width !== w || c.height !== h) {
      c.width = w;
      c.height = h;
    }
    const ink = c.getContext('2d');
    if (shader) {
      aura(kind, spot.startsWith('icon'), w, h, { out, depth, glow, jets });
      ink.globalCompositeOperation = 'copy';
      ink.drawImage(sheet, 0, sheet.height - h, w, h, 0, 0, w, h);
    } else ink.putImageData(new ImageData(new Uint8ClampedArray(x.memory.buffer, out, size * 4), w, h), 0, 0);
  }
  function tick(now) {
    try {
      frame(now);
      requestAnimationFrame(tick);
    } catch (e) {
      console.warn('The drones stopped:', e); // the game plays on without them
    }
  }
  function frame(now) {
    const gap = now - last;
    if (!here.length || gap < GAP - 4) return;
    const next = here.map(c => model(+c.dataset.drone)).find(m => m.more);
    if (still.matches && !fresh && !next) return;
    // Draw smaller if this device can't keep up
    slow = gap > 48 && gap < 200 ? slow + 1 : Math.max(0, slow - 0.5);
    if (slow > 30 && scale > 1) {
      scale = Math.max(1, scale - 0.35);
      slow = 0;
    }
    last = now;
    fresh = false;
    // The wear is painted on over the first pictures
    if (next)
      for (const from = performance.now(); next.more && performance.now() - from < BUDGET;)
        next.more = !!x.drone_paint(next.handle, 2000);
    for (const c of here) draw(c, still.matches ? 0 : now / 1000);
  }

  // Finds the places for drones on a new screen
  function show(app) {
    here = [...app.querySelectorAll('canvas[data-drone]')].map(c => {
      const old = kept.get(c.dataset.spot);
      if (old) {
        Object.assign(old.dataset, c.dataset);
        c.replaceWith(old);
        return old;
      }
      kept.set(c.dataset.spot, c);
      return c;
    });
    fresh = true;
  }
  addEventListener('resize', () => (fresh = true));

  // The game plays on without its drones if this fails
  (async () => {
    const bytes = Uint8Array.from(atob(MODELS), c => c.charCodeAt(0));
    x = (await WebAssembly.instantiate(bytes, {})).instance.exports;
    x.__wasm_call_ctors?.();
    small = x.blood_alloc(32 + NUMBERS * 4, 16) >>> 0;
    sheet = document.createElement('canvas');
    gl = sheet.getContext('webgl2', { antialias: false });
    if (gl) {
      start();
      // Android takes the graphics away from a web view in the background
      sheet.addEventListener('webglcontextlost', e => {
        e.preventDefault();
        shader = null;
      });
      sheet.addEventListener('webglcontextrestored', () => {
        start();
        fresh = true;
      });
    }
    requestAnimationFrame(tick);
  })().catch(e => console.warn('No drones:', e));
  return { show };
})();
