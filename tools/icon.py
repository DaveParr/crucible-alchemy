# Redraws the launcher icon from the ship art. Run from the project root; needs Playwright and Chrome.
import re
from playwright.sync_api import sync_playwright as P
s=open('blood/screens/art.blood').read();ship=re.search(r'const SHIP: str = "(.*?)"',s,re.S)[1]
with P() as p:
  b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
  for name,size,bg,w in [('ic_fg',432,'transparent',.58),('ic',192,'#241a2e',.86)]:
    g=b.new_page(viewport={'width':size,'height':size});g.set_content(f'<body style="margin:0;height:100vh;display:grid;place-items:center;background:{bg}"><svg width="{int(size*w)}" viewBox="-24 14 236 104">{ship}</svg>')
    g.screenshot(path=f'android/app/src/main/res/mipmap-xxxhdpi/{name}.png',omit_background=True)
