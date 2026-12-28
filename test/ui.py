# Clicks through a run at phone size. Run from the project root: python3 test/ui.py (needs Playwright and Chrome)
import os, sys
from playwright.sync_api import sync_playwright
page_path = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else 'web/index.html')
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', args=['--no-sandbox'])
    g = b.new_context(viewport={'width': 412, 'height': 860}, offline=True).new_page()
    errors = []
    g.on('pageerror', lambda e: errors.append(str(e)))
    g.goto('file://' + page_path)
    click = lambda a: g.click(f'[data-a="{a}"]:visible')
    count = lambda q: g.locator(q).count()
    shot = lambda n: os.environ.get('SHOTS') and g.screenshot(path=f"{os.environ['SHOTS']}/{n}.png", full_page=True)
    state = lambda js: g.evaluate(f"(()=>{{const s=JSON.parse(localStorage.packlab5);return {js}}})()")
    def patch(js):
        g.evaluate(f"(()=>{{const s=JSON.parse(localStorage.packlab5);{js};localStorage.packlab5=JSON.stringify(s)}})()"); g.reload()
    tile = lambda i: f'.tile[data-p="{i}"]:visible'
    shelf = lambda: count('.rack .tile')
    focus = lambda: g.locator('.hangar').get_attribute('data-focus')
    say = lambda: g.locator('.say').inner_text()
    settle = lambda: g.wait_for_timeout(550)
    def mid(q):
        r = g.locator(q).first.bounding_box(); return r['x'] + r['width'] / 2, r['y'] + r['height'] / 2
    def drag(a, b, hold=0):
        g.mouse.move(*mid(a)); g.mouse.down(); x, y = mid(b); g.mouse.move(x, y, steps=6); g.wait_for_timeout(hold); g.mouse.up(); settle()
    home = lambda: (click('focus:0'), settle())
    enabled = lambda a: g.locator(f'[data-a="{a}"]').is_enabled()
    assert count('.onpad .tile') == 3 and shelf() == 0 and focus() == 'home'
    assert not count('.recipes') and 'iscover' not in g.locator('.hangar').inner_text(), 'fusions stay hidden before the boss'
    shot('1-start')
    # look inside a pack, and leave with the back button
    click('tap:0'); assert count('.panel .cd') == 5 and not count('.panel .cd .glyph'); assert g.evaluate('onBack()') and not count('.panel')
    # a run from an older version offers a fresh start, once
    patch('delete s.r.rules'); assert 'earlier version' in g.locator('.warn').inner_text()
    click('stay'); g.reload(); assert not count('.warn')
    patch('s.r.rules=1;s.r.packs.length=2'); click('fresh'); assert count('.onpad .tile') == 3 and not count('.warn')
    # drag packs off the drone and back on
    drag(tile(0), '.shelf .say'); assert shelf() == 1 and enabled('fight')
    drag(tile(1), '.shelf .say'); assert shelf() == 2 and not enabled('fight') and 'needs 5 more cards' in say(); shot('1b-short')
    patch('s.r.drones[0].aff=s.r.packs[2].el'); assert enabled('fight'), 'matching cards count double'
    patch('s.r.drones[0].aff=null'); drag(tile(0), '.big'); drag(tile(1), '.big'); assert shelf() == 0
    # holding a pack over the circle or bench zooms in before it is dropped
    drag(tile(0), '.cover.left', 900); assert focus() == 'circle' and state('s.h.alt') == 0; home()
    drag(tile(0), '.cover.right', 900); assert focus() == 'bench' and state('s.h.plug') == 0; home()
    assert state('s.h.plug') is None and count('.onpad .tile') == 3, 'packs go back when you leave'
    drag(tile(0), '.big', 900); assert focus() == 'core' and state('s.h.cor') == 0; home()
    # improvise, then reinforce
    click('fight'); assert not count('[data-a="im:0"]'), 'not discovered yet'
    patch('s.r.found=["improvise"];s.g.o.improvise=1;s.g.me.hp=45;s.g.foe.hp=s.g.foe.max=300;s.g.foe.m=[{a:1},{a:1},{a:1},{a:1}];const u=s.g.units[0];u.hand=[{v:4,fx:"blast",el:"fire",pid:0,mark:"circle",src:"0:0"},{v:3,fx:"jam",el:"air",pid:1,mark:"dart",src:"1:0"},{v:3,fx:"plate",el:"earth",pid:1,mark:"bar",src:"1:1"},{v:2,fx:"plate",el:"earth",pid:1,mark:"cross",src:"1:2"}];u.disc=[];u.draw=[]')
    click('im:0'); shot('2a-improvise'); click('pick:0:0'); assert g.locator('[data-a="pick:0:1"]').is_enabled()
    click('pick:0:1'); assert 'Iron Blast Jam' in g.locator('.endbar').inner_text(); shot('2b-confirm'); assert g.evaluate('onBack()'); assert not count('.recipes')
    click('im:0'); click('pick:0:0'); click('pick:0:1'); click('imdo')
    assert state('s.g.foe.hp') == 294 and state('s.g.foe.jam') == 5 and state('s.g.units[0].plays') == 1
    assert not count('[data-a="im:0"]'), 'once per turn'
    click('end'); assert count('.cd.spare') == 1 and count('.cd.fusion') == 1; shot('2c-reinforce')
    g.click('.stack .btn'); assert state('s.g.fusions[0].solid') and not count('.cd.spare')
    # win a fight
    click('play:0:0'); shot('2-fight')
    before = g.locator('.arena').inner_text(); g.reload(); assert g.locator('.arena').inner_text() == before, 'fight is saved'
    patch('s.g.foe.hp=1;s.g.foe.sh=0;s.g.units[0].plays=2;s.g.units[0].hand=[{v:9,fx:"pierce",el:"fire",pid:0,mark:"bar",src:"0:0"}]')
    click('play:0:0'); assert state('s.won.kept[0].name') == 'Iron Blast Jam' and 'You keep' in g.locator('.end').inner_text() and state('s.won.lost') == 0; assert count('.end .pack') == 2; shot('3-win')
    # a polished win offers a discovery
    patch('s.r.picks=1;s.r.offer=["jig","transplant"]'); assert not count('[data-a="next"]') and count('button.find') == 2; g.click('button.find >> nth=1'); assert state('s.r.found[1]') == 'transplant'; click('next'); assert count('.nums .fused') == 1; shot('3b-hangar')
    assert state('s.r.round') == 2 and shelf() == 2 and count('.new') == 2
    # drop one pack on another, then transmute
    drag(tile(3), tile(4)); assert focus() == 'circle' and state('[s.h.alt,s.h.stg]') == [4, 3]; shot('4-circle')
    assert count('.tile') and state('s.r.packs.length') == 5, 'nothing burns before the button'
    click('mix'); assert state('s.r.packs.length') == 4 and state('s.h.stg') is None; home()
    # transplant the fusion, then re-etch a pack
    src = state('s.r.packs.find(p=>p.cards.some(c=>c.fusion)).id'); to = state(f's.r.packs.find(p=>p.id!=={src}).id')
    click(f'tap:{src}'); shot('4b-open'); g.click('.panel .cd .btn'); click(f'tap:{to}'); assert state(f's.r.packs.find(p=>p.id==={to}).cards.some(c=>c.fusion)')
    patch('s.r.found.push("etch","jig","weld");s.r.packs.push({...s.r.packs[1],id:90,at:null})')
    click('menu'); assert count('.recipes') and count('.find') == 5; shot('4c-menu'); click('close')
    marks = f's.r.packs.find(p=>p.id==={src}).cards.map(c=>c.mark).join()'; old = state(marks)
    click('tap:90'); click('send:1'); click(f'tap:{src}'); click('etch'); assert state(marks) != old; home()
    # a repeat burn warns first, and can lose both packs
    patch('const c=s.r.packs[1];s.r.packs.push({...c,id:91,el:"earth",at:null,done:["earth"]},{...c,id:92,el:"earth",at:null,done:[]},{...c,id:93,at:null},{...c,id:94,at:null})')
    click('tap:91'); click('send:0'); click('tap:93'); g.wait_for_timeout(50)
    click('tap:92'); assert say() == '15% chance to lose both packs' and count('.corner.took') == 1; settle(); shot('4h-risk')
    g.evaluate('window.R=Math.random;Math.random=()=>0'); click('mix'); g.evaluate('Math.random=window.R')
    assert not count(tile(91)) and not count(tile(92)) and 'blew up' in say(); home()
    patch('s.r.packs.push({...s.r.packs[0],id:95,el:"earth",at:null})'); click('tap:93'); click('send:0'); click('tap:95'); assert 'to grow' in say(); home()
    patch('s.r.packs=s.r.packs.filter(p=>p.id<91)')
    # a burn that would ground the run is refused
    patch('s.keep=s.r.packs;s.r.packs=s.r.packs.slice(0,2)'); click('tap:' + str(state('s.r.packs[0].id'))); click('send:3'); assert not enabled('power') and 'too few cards' in say(); home()
    patch('s.r.packs=s.keep;delete s.keep')
    patch('delete s.r.o.risk'); assert state('s.r.o.risk') == 15, 'older saves get new settings'
    # choose a polished opponent
    patch('s.r.rare=(s.r.foe+1)%3'); click('scout'); click('foe:1'); shot('4f-polished'); assert count('.foe.shiny.on') == 1; click('close')
    # jig and field weld
    click('fight'); assert 'Polished' in g.locator('.foeside').inner_text()
    patch('const u=s.g.units[0],f=k=>({v:5,fx:"blast",el:"fire",pid:0,bits:[{v:2,fx:"blast",el:"fire",pid:0},{v:3,fx:"jam",el:"air",pid:0}],fusion:"iron",solid:false,key:k});u.hand=[];u.plays=2;u.draw=[f(0),{v:9,fx:"pierce",el:"fire",pid:0,mark:"bar",src:"0:0"}];u.disc=[{spare:true},f(1)];s.g.fusions=[0,1].map(k=>({card:f(k),src:[],solid:false}));s.g.foe.hp=1;s.g.foe.sh=0')
    click('jig:0'); assert count('.cd.spare') == 1 and count('.stack') >= 1; shot('4d-jig')
    g.click('.cd:not(.spare) >> nth=0'); assert count('[data-a="weld:0"]') == 1; shot('4e-weld'); click('weld:0')
    assert state('s.won.kept.length') == 1
    while count('button.find'): g.click('button.find >> nth=0')
    click('next')
    # affinity is confirmed before it burns, and says what the last pack will set
    patch('s.r.found=["improvise"];for(let i=0;i<14;i++)s.r.packs.push({...s.r.packs[3],id:100+i,el:"water",at:null})')
    g.click('.cover.mid'); settle()
    for i in range(3):
        click(f'tap:{100+i}'); assert state('s.r.drones[0].aff') is None
        if i == 2: assert say() == 'This pack sets it: Water'; shot('5a-core')
        click('attune')
    settle(); assert state('s.r.drones[0].aff') == 'water' and focus() == 'home'
    g.click('.cover.right'); settle()
    for i in range(3, 13): click(f'tap:{100+i}'); click('power')
    settle(); assert state('s.r.drones.length') == 2 and focus() == 'home' and state('s.h.pad') == 1 and 'Drone 2 is ready' in say()
    # swipe between drones
    x, y = mid('.big'); g.mouse.move(x, y + 95); g.mouse.down(); g.mouse.move(x - 120, y + 95, steps=4); g.mouse.up(); assert state('s.h.pad') == 0
    g.click('.swap'); assert state('s.h.pad') == 1
    patch('for(let i=0;i<8;i++){const p=s.r.packs[0];s.r.packs.push({...p,cards:[1,2,3,4,5].map(v=>({v,fx:"blast",mark:"bar"})),id:200+i,at:i%2})}')
    shot('5-two-drones'); click('fight'); assert count('.unit') == 2; shot('6-two-fight')
    # lose
    patch('s.g.me.hp=1;s.g.foe.m=[{a:99},{a:99},{a:99},{a:99}]'); click('end'); assert 'scrap' in g.locator('.end').inner_text(); shot('7-lose')
    click('fresh'); assert state('s.r.round') == 1 and state('s.best') == 2 and state('s.r.found.length') == 0
    for w in (360, 412, 1100):
        g.set_viewport_size({'width': w, 'height': 860}); assert g.evaluate('document.documentElement.scrollWidth') <= w, w
    # by touch: lifting a pack off a long shelf drags it, sliding along the shelf scrolls it
    patch('for(let i=0;i<9;i++)s.r.packs.push({...s.r.packs[0],id:300+i,at:null})')
    g.set_viewport_size({'width': 412, 'height': 860}); g.reload(); settle()
    t = g.context.new_cdp_session(g); g.evaluate("addEventListener('pointercancel',()=>window.C=1)")
    t.send('Emulation.setTouchEmulationEnabled', {'enabled': True})
    def touch(a, b, hold=0):
        ev = lambda k, pts: t.send('Input.dispatchTouchEvent', {'type': k, 'touchPoints': [{'x': x, 'y': y} for x, y in pts]})
        ev('touchStart', [a])
        for i in range(1, 11): ev('touchMove', [(a[0] + (b[0] - a[0]) * i / 10, a[1] + (b[1] - a[1]) * i / 10)]); g.wait_for_timeout(16)
        g.wait_for_timeout(hold); ev('touchEnd', []); settle()
    first = mid('.rack .tile'); n = shelf()
    touch(first, mid('.big')); assert shelf() == n - 1 and count('.onpad .tile') == 4, 'touch drag loads'
    touch(first, mid('.cover.left'), 700); assert focus() == 'circle' and state('s.h.alt') is not None, 'touch hold zooms'; home()
    touch((first[0] + 200, first[1]), (first[0], first[1])); assert g.evaluate("document.querySelector('.rack').scrollLeft") > 50 and shelf() == n - 1, 'shelf scrolls'
    assert not errors, errors
    print('ui ok')
