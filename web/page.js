// Connects the page to the game, which is written in Blood and arrives as WebAssembly in game.js.
// This file knows no rules and draws no screens. It passes on taps, drags and keys, puts the HTML it gets
// back on the page, moves what is being dragged, and keeps the save. See CLAUDE.md.
(async () => {
  const app = document.getElementById('app');
  const KEY = 'packlab6';
  const OLDER = ['packlab5-blood', 'packlab5']; // saves from before the whole game was in Blood
  const find = q => app.querySelector(q);
  const quiet = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- Talking to the game ----------
  const ROOM = 1 << 22,
    write = new TextEncoder(),
    read = new TextDecoder(),
    module = await WebAssembly.compile(Uint8Array.from(atob(GAME), c => c.charCodeAt(0)));
  let x, // what the module exports
    game, // the handle to the game inside it
    out, // where it writes replies
    save = '',
    now = {}; // the last reply that drew a screen
  // Lends the module some bytes for one call
  function lend(text, use) {
    const bytes = write.encode(text),
      at = x.blood_alloc(bytes.length || 1, 16) >>> 0;
    if (!at) throw new Error('The game ran out of memory');
    new Uint8Array(x.memory.buffer, at, bytes.length).set(bytes);
    const r = use(at, bytes.length);
    x.blood_free(at, bytes.length || 1);
    return r;
  }
  async function open(text) {
    x = (await WebAssembly.instantiate(module, { env: { garbagetron_random: () => Math.random() } })).exports;
    x.__wasm_call_ctors?.();
    out = x.blood_alloc(ROOM, 16) >>> 0;
    game = lend(text, (at, n) => x.garbagetron_open(at, n));
    send({ op: 'start', yes: matchMedia('(hover: hover)').matches });
  }
  function ask(event) {
    const n = lend(JSON.stringify(event), (at, n) => x.garbagetron_event(game, at, n, out, ROOM)) >>> 0;
    if (!n || n > ROOM) throw new Error(`No answer to ${event.op}`);
    const r = JSON.parse(read.decode(new Uint8Array(x.memory.buffer, out, n)));
    if (r.error) throw new Error(`${event.op}: ${r.error}`);
    return r;
  }
  // Tells the game what happened and shows the next screen. False if it changed nothing.
  function send(event) {
    let r;
    try {
      r = ask(event);
    } catch (e) {
      // The module can't be used after a crash, so go back to the last save
      if (e instanceof WebAssembly.RuntimeError && save && event.op !== 'start') open(save);
      throw e;
    }
    if (r.share) handOver(r.share);
    if (!r.html) return false;
    now = r;
    show(r);
    return true;
  }

  // Gives the player a run's log as a text file, to send wherever they like. Android's web view can't share or
  // download by itself, so there the app does it: see Main.java.
  function handOver(text) {
    if (window.Phone) return Phone.share(text);
    const file = new File([text], 'garbagetron-run.txt', { type: 'text/plain' });
    const download = () => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(file);
      a.download = file.name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    };
    if (!matchMedia('(pointer: coarse)').matches || !navigator.canShare?.({ files: [file] })) return download();
    navigator.share({ files: [file] }).catch(e => e.name === 'AbortError' || download());
  }

  // ---------- Showing a screen ----------
  let shown = null, // the place the camera is on, so that a change can be animated
    lastOpen = null;
  function show(r) {
    const a = document.activeElement?.dataset?.a,
      scroll = find('.rack')?.scrollLeft || 0,
      was = cardsAt();
    app.innerHTML = r.html;
    Drones.show(app);
    settleCards(was);
    // Keep the keyboard's place. Closing a pack goes back to that pack
    if (r.open !== null) lastOpen = r.open;
    else if (a !== 'close') lastOpen = null;
    const back = a === 'close' && lastOpen !== null ? `tap:${lastOpen}` : a;
    if (back) find(`[data-a="${back}"]`)?.focus({ preventScroll: true });
    const hangar = find('.hangar');
    if (hangar) {
      const focus = hangar.dataset.focus,
        rack = hangar.querySelector('.rack');
      hangar.dataset.focus = shown || focus;
      fit();
      rack.scrollLeft = scroll;
      rack.classList.toggle('long', rack.scrollWidth > rack.clientWidth + 1);
      void hangar.offsetWidth; // start the camera from where it was
      hangar.dataset.focus = shown = focus;
    } else shown = 'home';
    if (r.top) scrollTo(0, 0);
    save = r.save;
    try {
      localStorage.setItem(KEY, save);
    } catch (e) {}
  }
  // Scales the hangar scene to the space between the enemy and the shelf
  function fit() {
    const stage = find('.stage');
    if (stage) stage.style.setProperty('--k', Math.min(stage.clientWidth / 390, stage.clientHeight / 430));
  }
  addEventListener('resize', fit);
  // Cards only move for a reason: a new one slides in from the side, and the rest shuffle up if the hand grows
  function cardsAt() {
    const fan = find('.fan');
    if (!fan) return null;
    const cards = [...fan.querySelectorAll('[data-key]')].map(c => [c.dataset.key, c.offsetLeft]);
    return { unit: fan.dataset.unit, turn: fan.dataset.turn, at: new Map(cards) };
  }
  function settleCards(was) {
    const fan = find('.fan');
    if (!fan || quiet() || (was && was.unit !== fan.dataset.unit)) return;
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

  // ---------- Dragging ----------
  // The page isn't redrawn until the finger lifts, since removing the touched element would end the touch.
  // t: what was touched. id: its pack, or i: its card. ghost: the copy that follows the finger.
  let drag = null,
    dragged = false,
    pressed = false;
  const say = text => (find('.say').textContent = text);
  const home = () => find('.hangar')?.dataset.focus === 'home';
  // What a pack is over. Zoomed in, anywhere in the scene counts as the thing in focus
  function under(e) {
    const el = document.elementFromPoint(e.clientX, e.clientY);
    if (drag.i !== undefined) return el?.closest('[data-c], .scene') || null;
    return el?.closest('[data-drop]') || (!home() && el?.closest('.stage')) || null;
  }
  const placeOf = el => (el && (el.dataset.drop || find('.hangar').dataset.focus)) || '';
  const cardOf = el => (el?.dataset.c === undefined ? null : +el.dataset.c);
  function endDrag() {
    if (!drag) return;
    clearTimeout(drag.hold);
    clearTimeout(drag.peek);
    drag.ghost?.remove();
    find('.hangar')?.classList.remove('carrying');
    drag = null;
  }
  // Look inside a pack: hold it, right-click it, or press I or the Menu key
  function peek(id) {
    const held = drag;
    if (!send({ op: 'peek', id })) return;
    if (held) dragged = pressed = true; // lifting the finger must not press what opened under it
    endDrag();
    find('.panel .btn').focus({ preventScroll: true });
  }
  app.addEventListener('pointerdown', e => {
    if (e.button > 0 || drag) return;
    dragged = false;
    const at = { x: e.clientX, y: e.clientY, pid: e.pointerId },
      card = now.fight && e.target.closest('[data-c]'),
      pack = now.packs && e.target.closest('[data-p]');
    if (card) drag = { ...at, t: card, i: +card.dataset.c };
    else if (pack) {
      drag = { ...at, t: pack, id: +pack.dataset.p };
      if (e.pointerType !== 'mouse') drag.peek = setTimeout(peek, 450, drag.id);
    } else if (now.swipe && !e.target.closest('[data-p]') && e.target.closest('.stage')) drag = { ...at, swipe: true };
  });
  function lift() {
    const { t } = drag,
      card = drag.i !== undefined,
      { width, height } = getComputedStyle(t);
    dragged = true;
    const ghost = (drag.ghost = t.cloneNode(true));
    ghost.removeAttribute('data-drop');
    ghost.classList.remove('small', 'mini', 'lift', 'onto', 'could');
    ghost.classList.add('ghost');
    ghost.style.cssText = card ? `width:${width};height:${height}` : '';
    document.body.append(ghost);
    if (!card) {
      t.classList.add('lifted');
      find('.hangar').classList.add('carrying');
      return;
    }
    const { mates } = ask({ op: 'mates', id: drag.i });
    for (const c of app.querySelectorAll('[data-c]')) {
      c.classList.remove('lift', 'onto', 'could');
      c.classList.add(c === t ? 'lifted' : mates.includes(+c.dataset.c) ? 'could' : 'dim');
    }
  }
  addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.pid || drag.swipe) return;
    if (!drag.ghost) {
      const dx = Math.abs(e.clientX - drag.x),
        dy = Math.abs(e.clientY - drag.y);
      if (Math.hypot(dx, dy) < 8) return;
      clearTimeout(drag.peek);
      // On a long shelf a sideways slide scrolls it, and lifting picks the pack up
      if (e.pointerType === 'touch' && dx > dy && drag.t.closest('.rack.long')) return;
      lift();
    }
    drag.ghost.style.left = e.clientX + 'px';
    drag.ghost.style.top = e.clientY + 'px';
    const el = under(e);
    if (el === drag.el) return;
    drag.el?.classList.remove('over');
    el?.classList.add('over');
    drag.el = el;
    if (drag.i !== undefined) {
      say(ask({ op: 'aim', id: drag.i, on: cardOf(el), yes: !!el?.matches('.scene') }).text);
      return;
    }
    const to = placeOf(el);
    clearTimeout(drag.hold);
    // Holding a pack over a place brings it into focus, still holding the pack
    if (home() && ['circle', 'bench', 'core'].includes(to))
      drag.hold = setTimeout(() => {
        if (!drag) return;
        const { text } = ask({ op: 'hold', id: drag.id, to });
        find('.hangar').dataset.focus = shown = to;
        say(text);
      }, 350);
    say(ask({ op: 'tell', id: drag.id, to }).text);
  });
  addEventListener('pointerup', e => {
    setTimeout(() => (dragged = pressed = false), pressed ? 300 : 0);
    if (!drag || e.pointerId !== drag.pid) return;
    const { id, i, ghost, swipe, x: from } = drag,
      el = swipe ? null : under(e),
      far = e.clientX - from;
    endDrag();
    if (swipe) {
      if (Math.abs(far) <= 50) return;
      dragged = true;
      send({ op: 'swipe', yes: far < 0 });
    } else if (!ghost) return;
    else if (i !== undefined) send({ op: 'throw', id: i, on: cardOf(el), yes: !!el?.matches('.scene') });
    else send({ op: 'drop', id, to: placeOf(el) });
  });
  addEventListener('pointercancel', e => {
    if (!drag || e.pointerId !== drag.pid) return;
    const redraw = !!drag.ghost;
    endDrag();
    dragged = false;
    if (redraw) send({ op: 'redraw' });
  });

  // ---------- Taps and keys ----------
  app.addEventListener('click', e => {
    if (dragged) return;
    const b = e.target.closest('[data-a]');
    if (!b) send({ op: 'blank', to: e.target.closest('[data-drop]')?.dataset.drop || '', yes: !!e.target.closest('.scene') });
    else if (!b.disabled) send({ op: 'press', name: b.dataset.a });
  });
  app.addEventListener('contextmenu', e => {
    const t = e.target.closest('[data-p]');
    if (!t) return;
    e.preventDefault();
    if (!drag?.ghost) peek(+t.dataset.p);
  });
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.target.matches?.('select, input')) return;
    if (e.key === 'Escape') onBack();
    else if (e.key.toLowerCase() === 'i') {
      const id = document.activeElement?.dataset?.p;
      peek(id === undefined ? null : +id);
    }
  });
  app.addEventListener('change', e => {
    const name = e.target.dataset.o;
    if (name) send({ op: 'set', name, v: +e.target.value });
  });
  // Android's back button. False lets the app close, and the save brings a fight back.
  window.onBack = () => send({ op: 'back' });

  // ---------- Starting ----------
  // claude.hot carries the game across updates when the page runs as a Claude artifact
  const load = () => {
    try {
      for (const k of [KEY, ...OLDER]) if (localStorage.getItem(k)) return localStorage.getItem(k);
    } catch (e) {}
    return '';
  };
  const hot = window.claude?.hot;
  hot?.snapshot?.(() => save && JSON.parse(save));
  if (hot?.ready) hot.ready(d => open(d && d.r ? JSON.stringify(d) : load()));
  else await open(load());
})();
