const fs=require('fs');const h=fs.readFileSync('/home/claude/garbagetron.html','utf8');
const eng=h.match(/<script id="engine">([\s\S]*?)<\/script>/)[1];
new Function(h.match(/<\/script>\s*<script>([\s\S]*?)<\/script>\s*<\/body>/)[1]);
eval(eng+`;
const score=g=>{if(g.over==='win')return 1e4;const k=move(g);const a=k.a?Math.max(0,k.a+anger(g)-g.foe.jam):0;const lose=Math.max(0,a-g.me.sh);if(g.me.hp-lose<=0)return -500+g.me.hp-lose;
 return -g.foe.hp-g.foe.sh*.5+(g.me.hp-lose)*.9+Math.min(g.foe.cor*(g.foe.cor+1)/2,g.foe.hp)*.8+g.me.expose*.7+(a?g.me.spikes*.8:0)+(k.a?0:g.foe.jam*.6)};
function run(packs,dr,fi,o){const g=startFight(packs,dr,fi,o);while(!g.over&&g.turn<60){for(;;){let b=null,bs=score(g)-.01;g.hand.forEach((c,i)=>g.drones.forEach((d,j)=>{if(d.used)return;const x=copy(g);play(x,i,j);const s=score(x)+(matches(g,c,d)?.1:0);if(s>bs){bs=s;b=[i,j]}}));if(!b)break;play(g,...b);if(g.over)break}
 if(!g.over)endTurn(g);if(isNaN(g.me.hp+g.foe.hp))throw 'nan'}return g}
const o={size:5,hand:5,match:50,hull:45},N=400;
const avg=p=>p.cards.reduce((a,c)=>a+c.v,0)/p.cards.length;
for(const mode of ['raw','combined','mono fire','mono air','mono water','mono earth'])for(const fi of [0,1,2]){let w=0,t=0;for(let n=0;n<N;n++){let ps=deal(5),dr=['fire','water','earth'];
 if(mode==='raw')ps=shuffle(ps).slice(0,3);
 if(mode==='combined'){ps.sort((a,b)=>avg(b)-avg(a));const keep=ps.slice(0,4);ps.slice(4).forEach((s,i)=>combine(s.el,keep[i]));ps=keep.slice(0,3)}
 if(mode.startsWith('mono')){const e=mode.slice(5);ps=[0,1,2].map(i=>makePack(i,e,'x',5));dr=[e,e,e]}
 else{const c={};ps.forEach(p=>c[p.el]=1);const k=Object.keys(c);dr=[0,1,2].map(i=>k[i%k.length])}
 const g=run(ps,dr,fi,o);w+=g.over==='win';t+=g.turn}console.log(mode,FOES[fi].n,Math.round(w/N*100)+'%',(t/N).toFixed(1)+' turns')}
`);
