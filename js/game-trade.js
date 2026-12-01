/* ===== Automatische Wege, kosmetische Händler, Kriegsschiffe und Seeüberfälle der Bots =====
   Wege entstehen von selbst: Stadt zu Stadt (benachbarte eigene Gebiete), Hafen zu Stadt und Außenposten zu Stadt.
   Auf jedem Weg läuft ein Ameisenhändler. Betritt er ein Gebäude, lässt er einen kleinen Teil Material da. */
/* Jeder Händler bringt eine ganze Menge entweder Erde oder Blätter mit, damit man die Zahl über dem Gebäude sieht */
const TRADE={amt:2,spd:38,stay:1.2};
/* Kriegsschiffe hängen am Gebiet, nicht am Hafen: mehr Häfen erlauben keine weiteren Schiffe auf demselben Fleck */
const WAR_COST={mat:70,food:35},WAR_RANGE=90,WAR_MAX=2,WAR_PLACE=300;
/* Handelsschiffe: fahren von Hafen zu Hafen und bringen Erde und Blätter ein */
const SHIP_TRADE={mat:2.6,food:1.6,spd:46,stay:2.2,max:4};
let links=[],failedL=new Set(),traders=[],warships=[],tradeShips=[],shipTimer=5,syncT=0,roadCanvas=null,roadDirty=true,roadSig='',roadConn=new Map(),linkSig='';
function tradeReset(){links=[];failedL=new Set();traders=[];warships=[];tradeShips=[];shipTimer=5;syncT=0;roadCanvas=null;roadDirty=true;roadSig='';roadConn=new Map();linkSig=''}
const roadsChanged=()=>{roadDirty=true;syncT=0};
const myCosm=()=>(typeof COSM!=='undefined'?COSM:{});

/* ----- Orte ----- */
const cityPt=t=>[t.lx*CS+5,t.ly*CS+5+30];
const cityCell=t=>t.ly*GW+t.lx;
/* Außenposten stehen an der Grenze, in Richtung des nächsten Nachbarn, der nicht dir gehört */
function outpostCell(t){
  if(t.outs&&t.outs.length){const i=cellOf(t.outs[0].x,t.outs[0].y);if(i>=0&&M.tid[i]===t.id){t.outp=i;return i}}
  if(t.outp!=null&&M.tid[t.outp]===t.id)return t.outp;
  let tx=1,ty=0,bd=1e9;
  for(const j of t.adj){const u=T[j];if(u.owner===0)continue;const d=Math.hypot(u.cx-t.cx,u.cy-t.cy);if(d<bd){bd=d;tx=(u.cx-t.cx)/d;ty=(u.cy-t.cy)/d}}
  const px=t.lx+tx*Math.min(8,bd*0.35),py=t.ly+ty*Math.min(8,bd*0.35);
  let best=cityCell(t),b=1e9;
  for(const i of t.cells){if(!M.land[i])continue;const d=Math.hypot((i%GW)-px,((i/GW)|0)-py);if(d<b){b=d;best=i}}
  return t.outp=best;
}
const nodeCell=n=>n.kind==='port'?(n.port?n.port.idx:n.t.port.idx):n.kind==='out'?outpostCell(n.t):cityCell(n.t);
const nodePt=n=>n.kind==='city'?cityPt(n.t):(()=>{const[x,y]=cellPos(nodeCell(n));return[x,y+(n.kind==='out'?3:2)]})();

function wantLinks(){
  const L=[];
  for(const t of T){
    if(t.owner<0)continue;
    const own=t.owner;
    if(typeof portsOf==='function')for(const p of portsOf(t))L.push({k:'p'+t.id+'-'+p.idx,a:{t,kind:'port',port:p},b:{t,kind:'city'}});
    if(t.str.out>0)L.push({k:'o'+t.id,a:{t,kind:'out'},b:{t,kind:'city'}});
    else if(own===0)t.outp=null;
    for(const j of t.adj){const u=T[j];if(u.owner===own&&u.id>t.id)L.push({k:`c${t.id}-${u.id}`,a:{t,kind:'city'},b:{t:u,kind:'city'}})}
    /* Nur deine Gebiete bekommen einen Weg zum nächsten Gegner */
    if(own!==0)continue;
    const foes=t.adj.map(j=>T[j]).filter(u=>u.owner>0).sort((p,q)=>Math.hypot(p.cx-t.cx,p.cy-t.cy)-Math.hypot(q.cx-t.cx,q.cy-t.cy));
    if(foes.length)L.push({k:`x${t.id}-${foes[0].id}`,a:{t,kind:'city'},b:{t:foes[0],kind:'city'},foe:true});
  }
  return L;
}
/* Wegsuche über Landzellen, die zur Bedingung passen (eigenes Land oder Gegnerland) */
function routeCells(from,to,ok){
  if(!ok(from)||!ok(to))return null;
  const prev=new Int32Array(GW*GH).fill(-2),q=[from];prev[from]=-1;
  for(let h=0;h<q.length;h++){
    const i=q[h];if(i===to)break;const x=i%GW,y=(i/GW)|0;
    for(const[dx,dy]of N4){const nx=x+dx,ny=y+dy;if(nx<0||ny<0||nx>=GW||ny>=GH)continue;const j=ny*GW+nx;if(prev[j]!==-2||!ok(j))continue;prev[j]=i;q.push(j)}
  }
  if(prev[to]===-2)return null;
  const cells=[];for(let k=to;k>=0;k=prev[k])cells.push(k);cells.reverse();return cells;
}
function landRoute(from,to,own){const o=own||0;return routeCells(from,to,i=>M.land[i]&&M.tid[i]>=0&&T[M.tid[i]].owner===o)}
/* Kein durchgehender Weg zur Hauptstadt (z. B. geteiltes Gebiet): trotzdem ein Stück ins Gegnerland */
function foeStub(from,ok){
  const prev=new Int32Array(GW*GH).fill(-2),dist=new Int32Array(GW*GH),q=[from];prev[from]=-1;
  let far=from;
  for(let h=0;h<q.length;h++){
    const i=q[h],x=i%GW,y=(i/GW)|0;
    for(const[dx,dy]of N4){const nx=x+dx,ny=y+dy;if(nx<0||ny<0||nx>=GW||ny>=GH)continue;const j=ny*GW+nx;if(prev[j]!==-2||!ok(j))continue;prev[j]=i;dist[j]=dist[i]+1;q.push(j);if(dist[j]<=12&&dist[j]>dist[far])far=j}
  }
  const cells=[];for(let k=far;k!==-1;k=prev[k])cells.push(k);cells.reverse();return cells;
}
/* Weg zum Gegner: eigener Teil über eigene Zellen, an der Grenze wechselt die Textur
   und der Weg läuft im Standard-Weg des Gegners weiter bis zu seiner Hauptstadt */
function buildFoeLink(w){
  /* M.bp speichert je Richtung die Grenzzellen: key t-u sind die Zellen von t, key u-t die von u */
  const t=w.a.t,u=w.b.t,bp=M.bp&&M.bp.get(t.id+'-'+u.id);
  if(!bp||!bp.length)return null;
  let best=null,bd=1e9;
  for(const q of bp){
    const oi=cellOf(q[0],q[1]);if(oi<0||M.tid[oi]!==t.id)continue;
    const x=oi%GW,y=(oi/GW)|0;
    for(const[dx,dy]of N4){const nx=x+dx,ny=y+dy;if(nx<0||ny<0||nx>=GW||ny>=GH)continue;const ni=ny*GW+nx;if(M.tid[ni]!==u.id)continue;
      const d=Math.hypot(x-t.lx,y-t.ly);if(d<bd){bd=d;best={mine:oi,foe:ni}}}
  }
  if(!best)return null;
  const c=landRoute(cityCell(t),best.mine);if(!c)return null;
  const own=[nodePt(w.a),...c.map(cellPos)],cross=own.length-1,ownL=pathLen(own);
  const okF=i=>M.land[i]&&M.tid[i]>=0&&T[M.tid[i]].owner===u.owner;
  const fr=routeCells(best.foe,cityCell(u),okF),foe=fr||foeStub(best.foe,okF);
  const pts=[...own,...foe.map(cellPos)];if(fr)pts.push(cityPt(u));
  return{k:w.k,a:w.a,b:w.b,pts,L:pathLen(pts),ownL,cross,p:0,tr:false,foe:true,eo:u.owner};
}
function buildLink(w){
  if(w.foe)return buildFoeLink(w);
  const c=landRoute(nodeCell(w.a),nodeCell(w.b),w.a.t.owner);if(!c)return null;
  /* Keine Glättung: der Weg läuft eckig über die Rasterzellen und trifft sich an Kreuzungen */
  const all=[nodePt(w.a),...c.map(cellPos),nodePt(w.b)];
  return{k:w.k,a:w.a,b:w.b,pts:all,L:pathLen(all),p:0,tr:false};
}
function syncRoads(){
  const want=wantLinks(),sig=want.map(w=>w.k).join(',');
  if(sig!==linkSig){linkSig=sig;failedL=new Set()}
  const keys=new Set(want.map(w=>w.k)),n0=links.length;
  links=links.filter(l=>keys.has(l.k));
  let made=0;
  for(const w of want){
    if(made>=6)break;if(failedL.has(w.k)||links.some(l=>l.k===w.k))continue;
    const l=buildLink(w);if(l){links.push(l);made++}else failedL.add(w.k);
  }
  if(made||links.length!==n0){roadDirty=true;roadConn=null}
}
function computeConn(){
  const par=new Map(),f=x=>{while(par.get(x)!==x){par.set(x,par.get(par.get(x)));x=par.get(x)}return x};
  for(const l of links){if(l.p<1||l.foe||l.a.kind!=='city'||l.b.kind!=='city')continue;for(const id of[l.a.t.id,l.b.t.id])if(!par.has(id))par.set(id,id);par.set(f(l.a.t.id),f(l.b.t.id))}
  roadConn=new Map();for(const id of par.keys())roadConn.set(id,f(id));
}
function roadLink(a,b){
  if(!roadConn)computeConn();
  const x=roadConn.get(a.id);return x!==undefined&&x===roadConn.get(b.id);
}

/* ----- Händler und Bauzeit ----- */
function enterNode(tr,n){
  tr.dir*=-1;tr.in=TRADE.stay;
  if(!G||typeof started==='undefined'||!started||n.t.owner!==0)return;
  /* Der Händler hat entweder Erde oder Blätter geladen und lässt sie am Gebäude */
  const mat=Math.random()<0.5,amt=TRADE.amt;
  if(mat)G.mat=Math.min(G.matCap,G.mat+amt);else G.food=Math.min(G.foodCap,G.food+amt);
  if(typeof addFloat==='function'){const[x,y]=nodePt(n);addFloat(x,y-24,`+${amt} ${mat?'Erde':'Blätter'}`,mat?'#c8a05a':'#8fdc6a')}
}
function updateTrade(dt){
  syncT-=dt;if(syncT<=0){syncT=1;syncRoads()}
  let act=0,done=false;
  for(const l of links){if(l.p>=1)continue;if(act>=6)break;act++;l.p=Math.min(1,l.p+dt/(1.5+l.L/CS*0.12));if(l.p>=1)done=true}
  if(done){roadDirty=true;roadConn=null}
  /* Händler fahren auf jedem Weg – auch zum Gegner, also mit anderen Spielern */
  for(const l of links)if(l.p>=1&&!l.tr){l.tr=true;traders.push({l,d:Math.random()*l.L,dir:Math.random()<0.5?1:-1,in:0})}
  traders=traders.filter(tr=>links.includes(tr.l));
  for(const tr of traders){
    if(tr.in>0){tr.in-=dt;continue}
    tr.d+=tr.dir*TRADE.spd*dt;
    if(tr.d>=tr.l.L){tr.d=tr.l.L;enterNode(tr,tr.l.b)}else if(tr.d<=0){tr.d=0;enterNode(tr,tr.l.a)}
  }
  updateWarships(dt);updateTradeShips(dt);updateBotRaids(dt);
}
/* ----- Handelsschiffe: zwischen den Häfen jedes Spielers ----- */
function shipRoute(a,b){
  if(!a||!b||a.p.idx===b.p.idx)return null;
  const path=waterPath(a.p.idx,b.p.idx);if(!path)return null;
  return{pts:path,L:pathLen(path),from:a,to:b};
}
function spawnTradeShip(){
  if(!M||!started||typeof portsOf!=='function')return false;
  /* Häfen aller Spieler – die Schiffe fahren auch zu fremden Häfen */
  const all=[];
  for(const t of T)if(t.owner>=0)for(const p of portsOf(t))all.push({t,p});
  if(all.length<2)return false;
  for(let k=0;k<6;k++){
    const a=all[Math.floor(Math.random()*all.length)];if(!a)continue;
    const o=a.t.owner,cap=o===0?SHIP_TRADE.max:2;
    if(tradeShips.filter(s=>s.owner===o).length>=cap)continue;
    const others=all.filter(b=>b.t.id!==a.t.id&&b.p.idx!==a.p.idx);
    if(!others.length)continue;
    const b=others[Math.floor(Math.random()*others.length)];
    const r=shipRoute(a,b);if(!r)continue;
    tradeShips.push({...r,owner:o,d:0,dir:1,in:0,seed:Math.random()*6});return true;
  }
  return false;
}
function deliverShip(s){
  if(s.owner!==0||!G)return;
  G.mat=Math.min(G.matCap,G.mat+SHIP_TRADE.mat);
  G.food=Math.min(G.foodCap,G.food+SHIP_TRADE.food);
  const[x,y]=pathAt(s.pts,s.d);
  if(typeof addFloat==='function')addFloat(x,y-30,`+${SHIP_TRADE.mat} Erde`,'#c8a05a');
}
function updateTradeShips(dt){
  shipTimer-=dt;if(shipTimer<=0){shipTimer=3;spawnTradeShip()}
  tradeShips=tradeShips.filter(s=>s.from.t.owner===s.owner&&s.to.t.owner>=0);
  for(const s of tradeShips){
    if(s.in>0){s.in-=dt;continue}
    s.d+=s.dir*SHIP_TRADE.spd*dt;
    if(s.d>=s.L){s.d=s.L;s.dir=-1;s.in=SHIP_TRADE.stay;if(s.to.t.owner===0)deliverShip(s)}
    else if(s.d<=0){s.d=0;s.dir=1;s.in=SHIP_TRADE.stay;if(s.from.t.owner===0)deliverShip(s)}
  }
}
/* ----- Kriegsschiffe ----- */
const warsOf=t=>warships.filter(w=>w.home===t.id).length;
function buildWar(t){
  if(!portsOf(t).length)return toast('Kriegsschiffe brauchen einen Hafen in diesem Gebiet','bad');
  if(warsOf(t)>=WAR_MAX)return toast(`In ${t.name} sind schon ${WAR_MAX} Kriegsschiffe – weitere Häfen ändern das nicht`,'bad');
  if(poorFor(WAR_COST))return toast(`Zu wenig Material (${costLbl(WAR_COST)} nötig)`,'bad');
  placing={kind:'war',tid:t.id};
  toast(`Kriegsschiff: Klicke aufs Wasser in der Nähe von ${t.name}. Es greift gegnerische Schiffe in Reichweite an. Esc bricht ab`,'good');
}
function placeWar(x,y){
  const t=T[placing.tid],i=cellOf(x,y);
  if(i<0||M.land[i])return toast('Ein Kriegsschiff braucht Wasser','bad'),false;
  const ports=portsOf(t);if(!ports.length)return toast('Kein Hafen in diesem Gebiet','bad'),false;
  /* Abstand zum nächsten Hafen des Gebiets zählt, nicht nur zum ersten */
  let bd=1e9;for(const p of ports){const[px,py]=cellPos(p.idx);bd=Math.min(bd,Math.hypot(x-px,y-py))}
  if(bd>WAR_PLACE)return toast('Zu weit vom Hafen entfernt','bad'),false;
  if(!spotFree(warships.filter(w=>w.home===t.id),x,y,WAR_GAP))return toast('Hier liegt schon ein Kriegsschiff – etwas Abstand bitte','bad'),false;
  if(!payCost(WAR_COST))return false;
  warships.push({x,y,home:t.id,owner:0,cd:1,seed:Math.random()*6});qStat('built');placing=null;
  fxs.push({k:'ripple',x,y,t:0,dur:1,c:[110,180,255]});toast(`Kriegsschiff bei ${t.name} stationiert (${costLbl(WAR_COST)})`,'good');return true;
}
function marchPos(m){const pp=m.path||[m.a,m.b],p=clamp(m.t/m.dur,0,1);return pathAt(pp,pathLen(pp)*p)}
function updateWarships(dt){
  warships=warships.filter(w=>T[w.home].owner===w.owner&&T[w.home].port);
  for(const w of warships){
    w.cd-=dt;if(w.cd>0)continue;
    for(const m of marches){
      if(!m.sea||m.phase!=='walk'||m.f===w.owner||isFriend(w.owner,m.f))continue;
      const[x,y]=marchPos(m);if(Math.hypot(x-w.x,y-w.y)>WAR_RANGE)continue;
      const dmg=Math.max(1,Math.ceil(m.n*0.35));m.n-=dmg;w.cd=2.2;
      fxs.push({k:'ripple',x,y,t:0,dur:.8,c:[255,190,110]});addFloat(x,y-26,'-'+dmg,'#ff8a70');
      if(m.n<=0){marches.splice(marches.indexOf(m),1);if(w.owner===0)qStat('sunk');toast('Dein Kriegsschiff hat ein gegnerisches Schiff versenkt','good')}
      break;
    }
  }
}
/* ----- Seeüberfälle der Bots (nur auf deine Küste, nach der Schutzzeit) ----- */
function updateBotRaids(dt){
  if(!G||protLeft()>0)return;
  for(const f of F){
    if(f.isPlayer||f.human||!f.alive||f.allied)continue;
    f.seaT=(f.seaT==null?70+Math.random()*80:f.seaT)-dt;if(f.seaT>0)continue;
    f.seaT=110+Math.random()*90;
    const srcs=T.filter(t=>t.owner===f.id&&t.coast.length&&t.troops>=22),tgts=T.filter(t=>t.owner===0&&t.coast.length&&!t.adj.some(j=>T[j].owner===f.id));
    if(!srcs.length||!tgts.length)continue;
    const src=srcs[Math.floor(Math.random()*srcs.length)],to=tgts[Math.floor(Math.random()*tgts.length)];
    const from=src.coast[Math.floor(Math.random()*src.coast.length)],cell=to.coast[Math.floor(Math.random()*to.coast.length)],path=waterPath(from,cell);
    if(!path)continue;
    const n=Math.floor(src.troops*0.45);src.troops-=n;
    const a=path[0],b=path[path.length-1],d=pathLen(path)/CS;
    marches.push({from:src,to,n,f:f.id,t:0,dur:3+d*0.22,phase:'walk',ft:0,fdur:2.4,seed:(Math.random()*1e6)|0,sea:true,a,b,path,land:{x:b[0],y:b[1]},home:null});
    toast(`${f.name} schickt ${n} Soldaten per Schiff nach ${to.name}`,'bad');if(typeof flashHit==='function')flashHit();
  }
}
/* Quellhafen für eine Überfahrt (nicht das Ziel selbst) */
const seaSourceFor=t=>T.filter(x=>x.owner===0&&x.id!==t.id&&portWithRaft(x)&&Math.floor(x.troops)>=2).sort((a,b)=>b.troops-a.troops)[0]||null;

/* ----- Zeichnen ----- */
/* Weg zeichnen: eigener Teil in deiner Textur, ab der Gegnergrenze im Standard-Weg des Gegners */
function roadDraw(g,l,p){
  const sk=skinOf('rskin',myCosm().rskin||'default'),pc=rgb(F[0].rgb);
  if(!l.foe)return roadStroke(g,l.pts,sk,pc,p,1);
  const len=l.L*p,foePts=l.pts.slice(l.cross),foeL=Math.max(0.01,l.L-l.ownL);
  if(len<=l.ownL)return roadStroke(g,l.pts,sk,pc,len/l.L,1);
  roadStroke(g,l.pts,sk,pc,l.ownL/l.L,1);
  const fsk=skinOf('rskin','default'),fpc=rgb((F[l.eo]||F[0]).rgb);
  roadStroke(g,foePts,fsk,fpc,Math.min(1,(len-l.ownL)/foeL),1);
}
function renderRoads(){
  /* Wegfläche in fester Größe wiederverwenden (bei Unlimited fraß jede Neuerzeugung zig Megabyte) */
  const rs=Math.min(2,Math.max(1,RD)),W=Math.round(MW*rs),H=Math.round(MH*rs);
  if(!roadCanvas||roadCanvas.width!==W||roadCanvas.height!==H)roadCanvas=makeCanvas(W,H);
  const c=roadCanvas,g=c.getContext('2d');
  g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,W,H);g.scale(rs,rs);
  for(const l of links)if(l.p>=1)roadDraw(g,l,1);
  return c;
}
function drawRoadLayer(g,now){
  if(!started||!F[0])return;
  const sk=skinOf('rskin',myCosm().rskin||'default'),pc=rgb(F[0].rgb),sig=(myCosm().rskin||'')+'|'+RD+'|'+links.filter(l=>l.p>=1).length;
  if(roadDirty||sig!==roadSig){roadCanvas=renderRoads();roadDirty=false;roadSig=sig}
  if(roadCanvas){const sm=g.imageSmoothingEnabled;g.imageSmoothingEnabled=true;g.drawImage(roadCanvas,0,0,MW,MH);g.imageSmoothingEnabled=sm}
  for(const l of links)if(l.p<1)roadDraw(g,l,l.p);
  const ts=myCosm().tskin||'default';
  for(const tr of traders){
    if(tr.in>0)continue;
    const[x,y,dx,dy]=pathAt(tr.l.pts,tr.d),left=(tr.dir>0?dx:-dx)<0,ddx=tr.dir>0?dx:-dx,ddy=tr.dir>0?dy:-dy;
    const ok=svDraw(g,'trader',ts,pc,x,y-2,0.8,1,Math.atan2(ddy,left?-ddx:ddx),left);
    if(!ok){g.fillStyle='#3a2418';g.fillRect(x-3,y-3,6,4)}
  }
  drawTradeShips(g,now);
}
function drawWarships(g,now){
  const showR=new Set();if(selT!=null)showR.add(selT);if(hovT!=null)showR.add(hovT);
  const wid=cosmOf(0).wship;
  for(const w of warships){
    const by=w.y+Math.sin(now/500+w.seed)*1.5;
    if(showR.has(w.home)){g.strokeStyle='rgba(255,190,110,.55)';g.setLineDash([5,4]);g.lineWidth=1.5;g.beginPath();g.arc(w.x,w.y,WAR_RANGE,0,6.283);g.stroke();g.setLineDash([])}
    if(!(wid&&typeof drawWarShip==='function'&&drawWarShip(g,wid,w.x,by+2)))svDraw(g,'war',cosmOf(0).bskin||'default',rgb(F[0].rgb),w.x,by+10,0.62,0);
    g.fillStyle='rgba(255,255,255,.45)';g.fillRect(w.x-13,by+6,26,1);
  }
}
/* Handelsschiffe zeichnen (Kosmetik-Schiff des Besitzers, sonst Standard) */
function drawTradeShips(g,now){
  if(!tradeShips.length)return;
  for(const s of tradeShips){
    const co=cosmOf(s.owner)||{},id=co.tship;
    const[x,y]=pathAt(s.pts,s.d),by=y+Math.sin(now/260+s.seed)*1.2;
    if(!(id&&typeof drawTradeShip==='function'&&drawTradeShip(g,id,x,by+1))){
      if(!svDraw(g,'ship',co.bskin||'default',rgb((F[s.owner]||F[0]).rgb),x,by+12,0.58,0)){g.fillStyle='#8a5a30';g.fillRect(x-9,by-1,18,6)}
    }
    g.fillStyle='rgba(255,255,255,.5)';g.fillRect(x-10,by+7,20,1);
  }
}
