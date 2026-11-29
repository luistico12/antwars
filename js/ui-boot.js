/* ===== Hauptmenü, Spiel-Hooks (Quests/Statistik), Start ===== */
const CUR={seed:0},MATCH={seed:null};
(function(){const nm=newMap;newMap=function(s){CUR.seed=s;return nm(s)}})();
const mapTitle=()=>t('Karte')+' '+String(CUR.seed||0).padStart(6,'0');
const DFN={easy:'Leicht',normal:'Normal',hard:'Schwer'};
const DIFF_ORDER=['easy','normal','hard'];
const spdTxt=v=>String(v).replace('.',LANG==='de'?',':'.')+'x';

/* ---------- Hauptmenü (Seitenleiste, Karte, vier große Aktionen) ---------- */
function homeBuild(){
  const el=document.createElement('div');el.id='home';el.hidden=true;
  el.innerHTML=`<canvas id="homeBg" width="480" height="300"></canvas>
  <nav id="rail" aria-label="Menü">
    <button type="button" data-s="achievements">${ico('trophy')}<span>${t('Erfolge')}</span></button>
    <button type="button" data-s="shop">${ico('shop')}<span>${t('Shop')}</span></button>
    <button type="button" data-s="inventory">${ico('box')}<span>${t('Inventar')}</span></button>
    <button type="button" data-s="friends">${ico('heart')}<span>${t('Freunde')}</span></button>
    <button type="button" data-s="clan">${ico('users')}<span>${t('Clan')}</span></button>
    <button type="button" data-s="leaderboard">${ico('board')}<span>Ranking</span></button>
    <div class="sp"></div>
    <button type="button" data-s="admin" id="railAdmin" hidden>${ico('admin')}<span>${t('Admin')}</span></button>
    <button type="button" data-s="settings">${ico('gear')}<span>${t('Einstellungen')}</span></button>
  </nav>
  <div class="hmain">
    <div class="hhero glass"><div class="hmap"><canvas id="hMap" width="900" height="300"></canvas></div><div class="hbody"><div class="lbl">${t('Nächste Karte')}</div><h2 id="hMapName"></h2><div class="hmeta" id="hTags"></div>
      <div class="hrow">
      <div class="field"><span class="lbl">${t('Schwierigkeit')}</span>
        <div class="dsl" id="hDiff" role="slider" tabindex="0" aria-label="${t('Schwierigkeit')}" aria-valuemin="1" aria-valuemax="3" aria-valuenow="2">
          <div class="dsl-in">
            <div class="dsl-fill">
              <i class="dsl-dot" style="left:10%;width:4px;height:4px;opacity:.9"></i>
              <i class="dsl-dot" style="left:18%;width:3px;height:3px;opacity:.5"></i>
              <i class="dsl-dot" style="left:30%;width:3.5px;height:3.5px;opacity:.75"></i>
              <i class="dsl-dot" style="left:44%;width:5px;height:5px;opacity:.95"></i>
              <i class="dsl-dot" style="left:58%;width:3px;height:3px;opacity:.5"></i>
              <i class="dsl-dot" style="left:72%;width:3px;height:3px;opacity:.45"></i>
              <i class="dsl-dot" style="left:86%;width:3px;height:3px;opacity:.4"></i>
            </div>
            <span class="dsl-lbl"><i></i><b id="hDiffV">${t('Normal')}</b></span>
          </div>
          <div class="dsl-thumb"></div>
        </div></div>
      <button class="btn" id="hReroll" type="button">${ico('refresh')} ${t('Neue Karte')}</button></div>
      </div></div>
    <div class="modes" id="hMode"></div>
    <div class="hacts">
      <button class="hact pri" id="hSolo" type="button">${ico('play')}<span>${t('Spielen')}</span></button>
      <button class="hact" id="hCreate" type="button">${ico('plus')}<span>${t('Lobby erstellen')}</span></button>
      <button class="hact" id="hJoin" type="button">${ico('enter')}<span>${t('Lobby beitreten')}</span></button>
      <button class="hact" id="hTut" type="button">${ico('map')}<span>${t('Tutorial')}</span></button>
    </div></div>`;
  document.body.appendChild(el);
  const sc=document.createElement('div');sc.id='scr';sc.hidden=true;sc.innerHTML='<div id="scrP"></div>';document.body.appendChild(sc);
  const lg=document.createElement('div');lg.id='login';lg.hidden=true;document.body.appendChild(lg);
  renderHomeOpts();
  $('#rail').addEventListener('click',e=>{
    const b=e.target.closest('[data-s]');if(!b)return;document.body.classList.remove('navopen');const s=b.dataset.s;
    if(s==='settings'){openSet();return}
    if(REMOTE&&!AW.loggedIn){loginShow();return}
    openScreen(s,undefined,false);
  });
  $('#hReroll').onclick=()=>{newMap((Math.random()*1e6)|0);renderSetup();homeFill()};
  $('#hSolo').onclick=()=>{if(requireSession()){homeHide();setView('map');pickStart()}};
  $('#hCreate').onclick=()=>lobCreate();
  $('#hJoin').onclick=()=>{if(requireSession())openScreen('lobbyJoin',undefined,false)};
  $('#hTut').onclick=()=>openScreen('tutorial',undefined,false);
}
function renderHomeOpts(){
  $('#hMode').innerHTML=Object.keys(MODES).map(m=>{const x=MODES[m];return `<button data-m="${m}" type="button" class="mode-card"><span class="mc-t"><b>${x.n}</b><em>${spdTxt(x.spd)}</em></span></button>`}).join('');
  bindDiffSlider();
  $('#hMode').onclick=e=>{const b=e.target.closest('[data-m]');if(!b||modeKey===b.dataset.m)return;modeKey=b.dataset.m;newMap((Math.random()*1e6)|0);renderSetup();homeFill()};
}
/* ---------- Schwierigkeit: Schiebregler mit magnetischem Einrasten ---------- */
const DSL_N=DIFF_ORDER.length,DSL_MAG=15;
/* Farbstützpunkte für das Leuchten des Griffs (gleiche Skala wie der Verlauf) */
const DSL_COL=[[0,[99,154,103]],[.3,[53,162,140]],[.5,[32,138,174]],[.72,[45,125,210]],[1,[123,97,255]]];
let dslWantAnim=false;
function dslGlow(p){
  let a=DSL_COL[0],b=DSL_COL[DSL_COL.length-1];
  for(let i=0;i<DSL_COL.length-1;i++)if(p>=DSL_COL[i][0]&&p<=DSL_COL[i+1][0]){a=DSL_COL[i];b=DSL_COL[i+1];break}
  const k=b[0]===a[0]?0:(p-a[0])/(b[0]-a[0]),m=(x,y)=>Math.round(x+(y-x)*k);
  return `rgb(${m(a[1][0],b[1][0])},${m(a[1][1],b[1][1])},${m(a[1][2],b[1][2])})`}
function dslEls(){const s=$('#hDiff');return s?{s,tr:s.querySelector('.dsl-in'),fill:s.querySelector('.dsl-fill'),th:s.querySelector('.dsl-thumb'),lbl:s.querySelector('.dsl-lbl')}:null}
const DSL_PAD=3;
function dslPos(i,W,tw){const use=Math.max(0,W-tw-2*DSL_PAD);return DSL_PAD+use*(i/Math.max(1,DSL_N-1))}
/* Zeichnet Füllung, Punkte, Textseite und Griff an eine Position (0 … W-tw) */
function dslPaint(left){
  const e=dslEls();if(!e||!e.tr||!e.th)return;
  const W=e.tr.clientWidth||1,tw=e.th.offsetWidth||28;
  const p=Math.max(0,Math.min(1,(left+tw/2)/W));
  e.th.style.transform=`translateX(${left}px)`;
  e.fill.style.clipPath=`inset(0 ${((1-p)*100).toFixed(2)}% 0 0)`;
  e.lbl.classList.toggle('right',p<0.55);
  e.th.style.setProperty('--glow',dslGlow(p));
}
function dslSync(animate){
  const e=dslEls();if(!e||!e.tr)return;
  const W=e.tr.clientWidth;if(!W)return;
  const i=Math.max(0,DIFF_ORDER.indexOf(diffKey)),anim=!!animate||dslWantAnim;
  e.th.classList.toggle('anim',anim);e.fill.classList.toggle('anim',anim);
  dslPaint(dslPos(i,W,e.th.offsetWidth||28));
  e.s.setAttribute('aria-valuenow',i+1);e.s.setAttribute('aria-valuetext',t(DFN[DIFF_ORDER[i]]));
  const dv=$('#hDiffV');if(dv)dv.textContent=t(DFN[DIFF_ORDER[i]]);
}
function dslSet(i){
  diffKey=DIFF_ORDER[Math.max(0,Math.min(DSL_N-1,i))];
  dslWantAnim=true;homeFill();dslWantAnim=false;
}
function bindDiffSlider(){
  const e=dslEls();if(!e||!e.s||e.s.dataset.bound)return;e.s.dataset.bound='1';
  let drag=false;
  const leftAt=x=>{
    const r=e.s.getBoundingClientRect(),W=e.tr.clientWidth||1,tw=e.th.offsetWidth||28;
    return Math.max(DSL_PAD,Math.min(W-tw-DSL_PAD,x-(r.left+4)-tw/2));
  };
  e.s.addEventListener('pointerdown',ev=>{
    if(ev.button>0)return;
    drag=true;
    try{e.s.setPointerCapture(ev.pointerId)}catch(_){}
    e.th.classList.remove('anim');e.fill.classList.remove('anim');
    dslPaint(leftAt(ev.clientX));ev.preventDefault();
  });
  e.s.addEventListener('pointermove',ev=>{
    if(!drag)return;
    const W=e.tr.clientWidth||1,tw=e.th.offsetWidth||28;let left=leftAt(ev.clientX);
    /* Magnet: kommt der Griff einer Stufe nahe, zieht er hinein und klebt kurz daran */
    for(let i=0;i<DSL_N;i++){const dp=dslPos(i,W,tw);if(Math.abs(left-dp)<=DSL_MAG){left=dp;break}}
    dslPaint(left);
  });
  const endDrag=()=>{
    if(!drag)return;drag=false;
    const W=e.tr.clientWidth||1,tw=e.th.offsetWidth||28;
    const m=/([\d.]+)px/.exec(e.th.style.transform||''),cur=m?parseFloat(m[1]):dslPos(Math.max(0,DIFF_ORDER.indexOf(diffKey)),W,tw);
    let best=0,bd=Infinity;
    for(let i=0;i<DSL_N;i++){const d=Math.abs(cur-dslPos(i,W,tw));if(d<bd){bd=d;best=i}}
    dslSet(best);
  };
  e.s.addEventListener('pointerup',endDrag);
  e.s.addEventListener('pointercancel',endDrag);
  e.s.addEventListener('keydown',ev=>{
    let i=Math.max(0,DIFF_ORDER.indexOf(diffKey));
    if(ev.key==='ArrowLeft'||ev.key==='ArrowDown')i--;
    else if(ev.key==='ArrowRight'||ev.key==='ArrowUp')i++;
    else if(ev.key==='Home')i=0;
    else if(ev.key==='End')i=DSL_N-1;
    else return;
    ev.preventDefault();dslSet(Math.max(0,Math.min(DSL_N-1,i)));
  });
  addEventListener('resize',()=>{if(!$('#home').hidden)dslSync(false)});
  requestAnimationFrame(()=>dslSync(false));
}
function homeShow(){closeScreens();document.body.classList.remove('navopen','picking');$('#home').hidden=false;homeDraw();homeFill();renderHeader()}
function homeHide(){$('#home').hidden=true;renderHeader()}
/* Hintergrund des Hauptmenüs: statisch, einmal aus der ersten Karte gezeichnet (nur die Landschaft, keine Gebietsgrenzen) */
let homeBgDrawn=false,mapRO=null;
function homeDraw(){const c=$('#homeBg'),g=c&&c.getContext('2d');if(!g||homeBgDrawn||!baseCanvas)return;
  g.imageSmoothingEnabled=false;g.clearRect(0,0,c.width,c.height);
  const k=Math.max(c.width/baseCanvas.width,c.height/baseCanvas.height),w=baseCanvas.width*k,h=baseCanvas.height*k;
  g.drawImage(baseCanvas,(c.width-w)/2,(c.height-h)/2,w,h);
  g.fillStyle='rgba(8,12,20,.25)';g.fillRect(0,0,c.width,c.height);homeBgDrawn=true}
/* Kartenvorschau im Menü: die Karte füllt die ganze Fläche, außerhalb läuft das Meer im selben Zellenraster weiter (keine Ränder) */
function homePreview(){const c=$('#hMap');if(!c||!baseCanvas)return;
  const r=c.getBoundingClientRect();if(!r.width||!r.height)return;
  const dp=Math.min(2,window.devicePixelRatio||1),W=Math.round(r.width*dp),H=Math.round(r.height*dp);
  if(c.width!==W||c.height!==H){c.width=W;c.height=H}
  const g=c.getContext('2d');if(!g)return;
  g.imageSmoothingEnabled=false;g.clearRect(0,0,W,H);
  const bw=baseCanvas.width,bh=baseCanvas.height,k=Math.min(W/bw,H/bh),mw=bw*k,mh=bh*k;
  const x0=(W-mw)/2,y0=(H-mh)/2;
  g.fillStyle='#2b6690';g.fillRect(0,0,W,H);
  /* Wasser links/rechts/oben/unten als echte Meerzellen, damit kein Rand zu sehen ist */
  const s=M.seed&0xffff,cs=Math.max(CS*k,1),pad=Math.ceil(cs)+1;
  const gx0=Math.floor((-x0-pad)/cs),gx1=Math.ceil((W-x0+pad)/cs);
  const gy0=Math.floor((-y0-pad)/cs),gy1=Math.ceil((H-y0+pad)/cs);
  for(let gy=gy0;gy<=gy1;gy++)for(let gx=gx0;gx<=gx1;gx++){
    if(gx>=0&&gy>=0&&gx<GW&&gy<GH)continue;
    const px=x0+gx*cs,py=y0+gy*cs,cw=Math.ceil(cs)+1;
    g.fillStyle=hash2(gx,gy,s)<0.5?'#2c6a93':'#2a6390';g.fillRect(px,py,cw,cw);
    if(hash2(gx,gy,s+5)<0.05){g.fillStyle='rgba(255,255,255,.14)';g.fillRect(px+cs*.2,py+cs*.4,Math.max(1,cs*.5),Math.max(1,cs*.1))}
  }
  g.drawImage(baseCanvas,Math.round(x0),Math.round(y0),Math.round(mw),Math.round(mh));
  if(!mapRO&&window.ResizeObserver){mapRO=new ResizeObserver(()=>{if(!$('#home').hidden)homePreview()});mapRO.observe(c)}}
addEventListener('resize',()=>requestAnimationFrame(homePreview));
function homeFill(){
  $('#hMapName').textContent=mapTitle();
  const bots=MODES[modeKey].bots;
  dslSync(false);
  $('#hTags').innerHTML=`<span class="tag">${t(DFN[diffKey])}</span><span class="tag">${T.length} ${LANG==='de'?'Gebiete':'areas'}</span><span class="tag ac">${bots} ${t('Gegner')}</span><span class="tag">${MODES[modeKey].n} · ${spdTxt(MODES[modeKey].spd)}</span><span class="tag">${LANG==='de'?'Schutz':'Protection'} ${mmss(PROT[diffKey])}</span>`;
  homePreview();
  $$('#hMode [data-m]').forEach(b=>b.classList.toggle('on',b.dataset.m===modeKey));
  $('#railAdmin').hidden=!AW.isAdmin;
}

/* ---------- Spiel-Hooks: Schutz/Session, Quests-Statistik, Ergebnis ---------- */
let rep={terr:0,score:0,found:0,allied:false};
(function(){
  const sg=startGame;
  startGame=function(){
    if(!requireSession())return;
    document.body.classList.remove('navopen');
    loadShow(LANG==='de'?'Die Kolonie wird aufgebaut …':'Building your colony …');
    setTimeout(loadHide,700);
    if(MATCH.seed!=null&&MATCH.seed===CUR.seed){const o=Math.random;Math.random=seededRandom(CUR.seed+7);try{sg()}finally{Math.random=o}}else sg();
    rep={terr:0,score:0,found:0,allied:false};AW.report({games:1});Hist.begin();syncCosmetics();renderHeader();
    setTimeout(()=>toast(LANG==='de'?`Schutzzeit: ${mmss(PROT[diffKey])} lang kann niemand angreifen`:`Protection: nobody can attack for ${mmss(PROT[diffKey])}`,'good'),400);
  };
  const eg=endGame;
  endGame=function(win){eg(win);Hist.end(win);AW.report({wins:win?1:0,score:myScore()});lbReset();renderHeader();setTimeout(potdRefresh,1500)};
})();
function seededRandom(seed){let a=seed>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
let qSec=0;
setInterval(()=>{
  if(!started||!G||over)return;const p={};
  const own=T.filter(x=>x.owner===0).length,sc=myScore(),f=G.items.length,al=F.some(x=>!x.isPlayer&&x.allied);
  if(own>rep.terr){rep.terr=own;p.terr=own}
  if(sc>rep.score+20){rep.score=sc;p.score=sc}
  if(f>rep.found){p.found=f-rep.found;rep.found=f}
  if(al&&!rep.allied){rep.allied=true;p.allied=1}
  Object.assign(p,qTake());
  if(speed>0){qSec+=3;if(qSec>=60){qSec-=60;p.mins=1}}
  if(Object.keys(p).length){AW.report(p);Hist.add(p)}else Hist.tick();
},3000);
$('#endBtn').addEventListener('click',()=>setTimeout(()=>{MATCH.seed=null;pickStop();homeShow()},0));

/* ---------- Startgebiet wählen: 15 Sekunden, danach wird zufällig gewählt ---------- */
const PICK_SECS=15;let pick15=null;
document.body.insertAdjacentHTML('beforeend','<div id="pickBar" hidden><div class="picksp" id="pickSp"></div><b id="pickTxt"></b><i><u id="pickFill"></u></i></div>');
/* Art direkt in der Startgebiets-Auswahl wählen */
function pickTitle(){const sp=SP[setupSp];$('#pickTxt').textContent=`${t('Ameisenart wählen')} · ${t('Startgebiet')}: ${TERR[sp.terr].name} · ${Math.max(0,Math.ceil(pick15?pick15.t:0))}s`}
function pickStart(){
  pickStop();setupStart!=null&&(T[setupStart].owner=-1);setupStart=null;ownDirty=true;
  $('#setupPanel').hidden=true;document.body.classList.add('picking');
  pick15={t:PICK_SECS,iv:setInterval(()=>{
    if(!pick15)return;pick15.t-=0.1;
    const sp=SP[setupSp];pickTitle();
    $('#pickFill').style.width=Math.max(0,pick15.t/PICK_SECS*100)+'%';
    if(pick15.t<=0){const opts=T.filter(x=>x.terrain===sp.terr);const x=opts[Math.floor(Math.random()*opts.length)]||T[0];mapClick(x.id)}
  },100)};
  $('#pickSp').innerHTML=spSeg(setupSp);
  $('#pickSp').onclick=e=>{const b=e.target.closest('[data-sp]');if(!b)return;
    pickSpecies(b.dataset.sp);$('#pickSp').innerHTML=spSeg(setupSp);pickTitle()};
  pickTitle();
  $('#pickBar').hidden=false;
  if(MODES[modeKey].rnd){const sp=SP[setupSp],opts=T.filter(x=>x.terrain===sp.terr);mapClick((opts[Math.floor(Math.random()*opts.length)]||T[0]).id)}
}
function pickStop(){if(pick15){clearInterval(pick15.iv);pick15=null}$('#pickBar').hidden=true;document.body.classList.remove('picking')}
(function(){const mc=mapClick;mapClick=function(id){const before=setupStart;mc(id);if(!started&&pick15&&setupStart!=null&&setupStart!==before){pickStop();$('#btnStart').onclick()}}})();

/* ---------- Erfolge: kein Knopf im Spiel, nur die Meldung ---------- */
let qSeen=new Set();
function qCheck(){
  if(!started||!AW.profile)return;
  let ready=false;
  for(const q of activeQuests()){const g=qProg(q);
    if(g.done&&!g.claimed&&!qSeen.has(q[0])){qSeen.add(q[0]);ready=true}}
  /* Erreichte Stufen werden automatisch gutgeschrieben und kurz eingeblendet */
  if(ready&&typeof autoClaim==='function')autoClaim();
}
AW.on(qCheck);
setInterval(qCheck,3000);
(function(){const sg=startGame;startGame=function(){sg();applyPct();qSeen=new Set();qCheck()}})();

/* ---------- Start ---------- */
AW.on(()=>{syncCosmetics();if(!$('#home').hidden)homeFill()});
(async()=>{
  document.documentElement.lang=LANG;
  newMap((Math.random()*1e6)|0);renderSetup();
  homeBuild();
  $('#setupPanel').insertAdjacentHTML('afterbegin',`<button class="btn sm" id="backHome" type="button" style="align-self:flex-start">${ico('back')} ${t('Hauptmenü')}</button>`);
  $('#backHome').onclick=homeShow;
  renderHeader();adRender();if(!CONSENT.set)cookieShow(false);
  await AW.init();
  syncCosmetics();renderHeader();homeShow();loadHide();potdRefresh();setInterval(potdRefresh,300000);
  AW.news().then(l=>{UI.news=l;UI.newsTop=l[0]?String(l[0].id):'';renderHeader()}).catch(()=>{});
  if(AW.loggedIn&&isDefaultName(AW.profile&&AW.profile.username))nameShow();
  else if(REMOTE&&!AW.loggedIn&&AW.remote)loginShow();
})();
