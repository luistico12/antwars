/* Hüte, Kronen, Muster und Schiffe.
   Alle Skins liegen als eigene, detaillierte SVG-Dateien in img/skins/ (Hüte, Kronen, Schiffe),
   werden einmal geladen und über Canvas gezeichnet. COSM wird aus dem Profil gesetzt. */
const COSM={hat:null,flag:null,crown:null,pattern:null,ship:null,wship:null,tship:null,bskin:null,tskin:null,rskin:null};

/* Gültige Schlüssel (Whitelist für Profil und Mehrspieler) */
const HAT_IDS=HATS.map(h=>h[0]);
const CROWN_IDS=['gold'].concat(CROWNS.map(c=>c[0]));
const SHIP_IDS=SHIPS.map(s=>s[0]);
const WSHIP_IDS=SHIP_IDS.slice(),TSHIP_IDS=SHIP_IDS.slice();

const SKIN_URL={
  hat:id=>`img/skins/hats/${id}.svg`,
  crown:id=>`img/skins/crowns/${id}.svg`,
  ship:id=>`img/skins/ships/${id}.svg`,
  wship:id=>`img/skins/wships/${id}.svg`,
  tship:id=>`img/skins/tships/${id}.svg`
};
const _skinImg=Object.create(null);
/* Bild zu einem Skin (einmal je Datei). Kronen fallen auf die Standardkrone zurück. */
function skinImg(kind,id){
  if(!id&&kind!=='crown')return null;
  if(!id)id='gold';
  const url=SKIN_URL[kind]&&SKIN_URL[kind](id);if(!url)return null;
  let im=_skinImg[url];
  if(!im){im=new Image();im.decoding='async';
    /* Nach dem Laden neu zeichnen, damit Krone, Hut und Schiff sofort auf der Karte stehen */
    im.onload=()=>{if(typeof ownDirty!=='undefined')ownDirty=true};
    im.src=url;_skinImg[url]=im}
  return im;
}
/* Zeichnet einen Skin mit Unterkante by und Breite w. false, solange er noch lädt. */
function drawSkin(g,kind,id,cx,by,w,h){
  const im=skinImg(kind,id);
  /* Bild noch nicht geladen: die Vorschau merkt es sich und zeichnet gleich noch einmal */
  if(!im||!im.complete||!im.naturalWidth){if(g&&g.canvas)g.canvas.dataset.pending='1';return false}
  const sm=g.imageSmoothingEnabled,sq=g.imageSmoothingQuality;
  g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
  g.drawImage(im,cx-w/2,by-h,w,h);
  g.imageSmoothingEnabled=sm;g.imageSmoothingQuality=sq;
  return true;
}
function drawHat(g,id,cx,by,px){return drawSkin(g,'hat',id,cx,by,9*(px||1.5),6.75*(px||1.5))}
function drawCrown(g,id,cx,by,px){return drawSkin(g,'crown',id,cx,by,13*(px||2),7.3*(px||2))}
/* Größen im Spiel: Kriegsschiff deutlich größer, Boot normal, Handelsschiff klein */
function drawShip(g,id,hx,hy){return drawSkin(g,'ship',id,hx,hy+7,28,21)}
function drawWarShip(g,id,hx,hy){return drawSkin(g,'wship',id,hx,hy+7,36,27)}
function drawTradeShip(g,id,hx,hy){return drawSkin(g,'tship',id,hx,hy+5,21,15.75)}
function crownURL(id){return CROWN_IDS.includes(id)?SKIN_URL.crown(id):SKIN_URL.crown('gold')}

function preloadCosm(){
  for(const k of['hat','crown','ship','wship','tship'])if(COSM[k])skinImg(k,COSM[k]);
  skinImg('crown','gold');
}
function syncCosmetics(){const p=AW.profile;COSM.hat=p&&p.hat?p.hat:null;COSM.flag=p&&p.flag?p.flag:null;COSM.crown=p&&p.crown?p.crown:null;COSM.pattern=p&&p.pattern?p.pattern:null;COSM.ship=p&&p.ship?p.ship:null;COSM.wship=p&&p.wship?p.wship:null;COSM.tship=p&&p.tship?p.tship:null;COSM.bskin=p&&p.bskin?p.bskin:null;COSM.tskin=p&&p.tskin?p.tskin:null;COSM.rskin=p&&p.rskin?p.rskin:null;
  preloadCosm();
  if(typeof ownDirty!=='undefined')ownDirty=true}

const _flagImgs={};
function flagImg(id){if(!_flagImgs[id]){const im=new Image();const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 30 20" width="90" height="60">${FL[id]||''}</svg>`;im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);_flagImgs[id]=im}return _flagImgs[id]}
function drawHillFlag(g,C,tm){
  const im=flagImg(COSM.flag);if(!im.complete||!im.naturalWidth)return;
  const top=GY-hillH(C)+6,w=44,h=29,wave=Math.sin(tm*3)*1.5;
  g.fillStyle='#d9d0b8';g.fillRect(ENT_X-1,top-h-12,3,h+14);
  const sm=g.imageSmoothingEnabled;g.imageSmoothingEnabled=true;g.drawImage(im,ENT_X+2,top-h-12+wave*0.3,w,h);g.imageSmoothingEnabled=sm;
}

/* ===== Muster: Funktion (x,y) -> 0 nichts, 1 hell, 2 dunkel ===== */
const _H=['........','.#.#....','#####...','#####...','.###....','..#.....','........','........'];
const _S=['...#....','..###...','.#####..','#######.','.#####..','..###...','...#....','........'];
const _A=['........','..#.....','.#.#....','#...#...','.#.#....','..#.....','........','........'];
const PATTERN_FN={
  stripes:(x,y)=>((x+y)%4<2)?1:0,
  diagonal:(x,y)=>((x+2*y)%6<2)?1:0,
  checker:(x,y)=>(((x>>1)+(y>>1))%2)?1:0,
  dots:(x,y)=>(x%3===1&&y%3===1)?1:0,
  bricks:(x,y)=>(y%4===0)?2:(((y>>2)%2?x%6===0:x%6===3)?2:0),
  hearts:(x,y)=>_H[y&7][x&7]==='#'?1:0,
  stars:(x,y)=>_S[y&7][x&7]==='#'?1:0,
  arrows:(x,y)=>_A[y&7][x&7]==='#'?1:0,
  waves:(x,y)=>{const w=((x+((y>>2)*2))%8)<4;return (y%4===1&&w)||(y%4===2&&!w)?1:0},
  grid:(x,y)=>(x%6===2||y%6===3)?((x%6===2&&y%6===3)?1:2):0,
  hexes:(x,y)=>{const px=(x+(((y>>1)&1)*3))%6,py=y%4;return ((py===0&&px!==0&&px!==5)||(py===2&&(px===0||px===5)))?1:0},
  scales:(x,y)=>{const px=x%4,py=y%4;return ((py===0&&(px===1||px===2))||(py===1&&(px===0||px===3)))?1:0},
  rakes:(x,y)=>((x*2+y*3)%9<2)?1:0,
  /* AntWars + */
  plus:(x,y)=>((y%7===3&&x%7>=1&&x%7<=5)||(x%7===3&&y%7>=1&&y%7<=5))?1:0,
  aurora:(x,y)=>{const w=Math.sin(x*0.55+y*0.35)+Math.sin(y*0.6-x*0.2)*0.6;return w>0.85?1:w<-0.85?2:0}
};
function drawPatternCell(g,id,x,y,cs){const f=PATTERN_FN[id];if(!f)return;const v=f(x,y);if(!v)return;
  g.fillStyle=v===1?'rgba(255,255,255,.38)':'rgba(0,0,0,.26)';g.fillRect(x*cs,y*cs,cs,cs)}
/* Szene für die Vorschau: 2× Auflösung, damit nichts verwaschen aussieht */
function pvCanvas(w,h,draw){
  const c=document.createElement('canvas');c.width=w*2;c.height=h*2;c.className='cos';c.setAttribute('aria-hidden','true');
  const paint=()=>{const g=c.getContext('2d');g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,c.width,c.height);g.scale(2,2);delete c.dataset.pending;draw(g,w,h)};
  paint();
  /* Skins sind SVG-Dateien und kommen asynchron: nachzeichnen, sobald sie da sind – kein Neuladen der Seite nötig */
  if(c.dataset.pending){let tries=0;const iv=setInterval(()=>{
    tries++;
    if(!c.isConnected){if(tries>8)clearInterval(iv);return}
    paint();if(!c.dataset.pending)clearInterval(iv)
  },250)}
  return c;
}
/* Wasser unter Booten */
function pvWater(g,w,h){
  const sky=g.createLinearGradient(0,0,0,h*0.55);sky.addColorStop(0,'#9fd4ec');sky.addColorStop(1,'#d8eef8');
  g.fillStyle=sky;g.fillRect(0,0,w,h*0.56);
  const sea=g.createLinearGradient(0,h*0.5,0,h);sea.addColorStop(0,'#3f8dbd');sea.addColorStop(1,'#1d4a72');
  g.fillStyle=sea;g.fillRect(0,h*0.52,w,h*0.48);
  g.fillStyle='rgba(255,255,255,.55)';for(let i=0;i<7;i++)g.fillRect(((i*23)%(w-10))+2,h*0.6+((i*13)%(h*0.32)),7,1);
  g.fillStyle='rgba(255,255,255,.28)';for(let i=0;i<5;i++)g.fillRect(((i*31)%(w-14))+4,h*0.56+((i*7)%(h*0.1)),11,1);
  g.fillStyle='rgba(8,30,50,.22)';g.beginPath();g.ellipse(w*0.52,h-9,w*0.32,3.4,0,0,6.283);g.fill();
}
/* Land unter Mustern und Gebäuden */
function pvLand(g,w,h){
  g.fillStyle='#3f8f4a';g.fillRect(0,0,w,h);
  for(let i=0;i<70;i++){const x=(i*37)%w,y=(i*53)%h;g.fillStyle=i%3?'rgba(255,255,255,.05)':'rgba(0,0,0,.06)';g.fillRect(x,y,3,2)}
  g.fillStyle='rgba(0,0,0,.12)';g.fillRect(0,h*0.74,w,h*0.26);
}
/* Abendhimmel hinter Hüten und Kronen */
function pvSky(g,w,h){
  const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#243356');gr.addColorStop(.55,'#5c5a86');gr.addColorStop(1,'#c88a72');
  g.fillStyle=gr;g.fillRect(0,0,w,h);
  g.fillStyle='rgba(6,10,20,.55)';g.beginPath();g.moveTo(0,h);g.lineTo(0,h*0.78);g.quadraticCurveTo(w*0.3,h*0.6,w*0.55,h*0.8);g.quadraticCurveTo(w*0.8,h*0.98,w,h*0.76);g.lineTo(w,h);g.closePath();g.fill();
  g.fillStyle='rgba(255,240,200,.5)';for(let i=0;i<9;i++)g.fillRect(((i*29)%(w-4))+2,4+((i*17)%(h*0.4)),1,1);
}
function cosPreview(kind,key){
  if(kind==='pattern')return pvCanvas(96,72,(g,w,h)=>{pvLand(g,w,h);for(let y=0;y<12;y++)for(let x=0;x<16;x++)drawPatternCell(g,key,x,y,w/16)});
  if(kind==='ship'||kind==='wship'||kind==='tship'){
    const k=kind==='wship'?1.02:kind==='tship'?0.66:0.86;
    return pvCanvas(96,72,(g,w,h)=>{pvWater(g,w,h);drawSkin(g,kind,key,w/2,h-10,w*0.8*k,w*0.6*k)})}
  if(kind==='hat')return pvCanvas(96,72,(g,w,h)=>{pvSky(g,w,h);g.fillStyle='rgba(0,0,0,.35)';g.beginPath();g.ellipse(w/2,h-16,20,7,0,0,6.283);g.fill();drawSkin(g,'hat',key,w/2,h-10,w*0.62,h*0.46)});
  if(kind==='crown')return pvCanvas(96,72,(g,w,h)=>{pvSky(g,w,h);g.fillStyle='rgba(0,0,0,.3)';g.beginPath();g.ellipse(w/2,h-14,26,6,0,0,6.283);g.fill();drawSkin(g,'crown',key,w/2,h-8,w*0.76,h*0.42)});
  return svPreview(kind,key);
}
/* ===== Große In-Game-Vorschau für die Shop-Detailansicht =====
   Jede Kosmetik wird an ihrem Platz im Spiel gezeigt: Schiffe auf See, Hüte auf einer Ameise,
   Kronen über der Hauptstadt, Muster auf eigenem Land, Gebäude/Händler/Wege auf der Karte,
   Flaggen an der Stadt bzw. auf dem Koloniehügel. */
const SCW=720,SCH=440;
const scRnd=(x,y)=>{const s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s)};
function scCanvas(draw){
  const c=document.createElement('canvas');c.width=SCW*2;c.height=SCH*2;c.className='cosbig';
  const g=c.getContext('2d');
  const paint=()=>{g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,c.width,c.height);g.scale(2,2);
    try{return draw(g,SCW,SCH)!==false}catch(e){return true}};
  if(!paint()){let n=0;const iv=setInterval(()=>{
    if(!c.isConnected||n++>16){clearInterval(iv);return}
    if(paint())clearInterval(iv)
  },140)}
  return c;
}
/* Sonne, Meer, Küste oben rechts und Insel unten links */
function scSea(g,w,h){
  const sky=g.createLinearGradient(0,0,0,h*.52);
  sky.addColorStop(0,'#54bfe9');sky.addColorStop(.6,'#a9e6f8');sky.addColorStop(1,'#e7f9fd');
  g.fillStyle=sky;g.fillRect(0,0,w,h*.5);
  const sun=g.createRadialGradient(w*.68,h*.1,2,w*.68,h*.1,h*.36);
  sun.addColorStop(0,'rgba(255,252,215,.95)');sun.addColorStop(1,'rgba(255,252,215,0)');
  g.fillStyle=sun;g.fillRect(0,0,w,h*.5);
  const sea=g.createLinearGradient(0,h*.44,0,h);
  sea.addColorStop(0,'#43b0e6');sea.addColorStop(.45,'#2279b8');sea.addColorStop(1,'#0d4a76');
  g.fillStyle=sea;g.fillRect(0,h*.44,w,h*.56);
  g.fillStyle='rgba(255,255,255,.5)';g.fillRect(0,h*.44,w,2);
  /* Küste oben rechts */
  const cp=()=>{g.beginPath();g.moveTo(w*.4,-6);g.bezierCurveTo(w*.54,h*.05,w*.62,h*.12,w*.76,h*.135);g.bezierCurveTo(w*.88,h*.148,w*.95,h*.075,w+8,h*.085)};
  cp();g.lineTo(w+8,-6);g.closePath();g.fillStyle='#e8d29b';g.fill();
  g.beginPath();g.moveTo(w*.4,-24);g.bezierCurveTo(w*.54,h*.02,w*.62,h*.085,w*.76,h*.1);g.bezierCurveTo(w*.88,h*.11,w*.95,h*.04,w+8,h*.05);g.lineTo(w+8,-24);g.closePath();g.fillStyle='#57ac58';g.fill();
  for(let i=0;i<9;i++){const x=w*.55+i*w*.055,y=h*.02+scRnd(i,9)*h*.05;
    g.fillStyle='#2f7a3a';g.beginPath();g.arc(x,y,5+scRnd(i,4)*4,0,6.283);g.fill();
    g.fillStyle='#43a04c';g.beginPath();g.arc(x-2,y-2,3,0,6.283);g.fill()}
  /* Insel unten links */
  g.save();g.beginPath();g.ellipse(w*.075,h*.86,w*.15,h*.13,-.12,0,6.283);g.fillStyle='#e8d29b';g.fill();
  g.beginPath();g.ellipse(w*.07,h*.845,w*.13,h*.105,-.12,0,6.283);g.fillStyle='#57ac58';g.fill();
  g.fillStyle='#2f7a3a';for(let i=0;i<6;i++){const x=w*.03+scRnd(i,12)*w*.12,y=h*.79+scRnd(i,13)*h*.09;
    g.beginPath();g.arc(x,y,4+scRnd(i,14)*3,0,6.283);g.fill()}
  g.restore();
  /* Wellen */
  for(let i=0;i<80;i++){const x=scRnd(i,21)*w,y=h*.47+scRnd(i,22)*h*.5;
    g.fillStyle=`rgba(255,255,255,${.05+scRnd(i,23)*.13})`;
    g.fillRect(x,y,9+scRnd(i,24)*26,1.6)}
  const vg=g.createRadialGradient(w*.5,h*.5,h*.3,w*.5,h*.5,w*.75);
  vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(3,22,38,.3)');g.fillStyle=vg;g.fillRect(0,0,w,h);
}
/* Land mit Textur */
function scGrass(g,w,h){
  const gr=g.createLinearGradient(0,0,0,h);
  gr.addColorStop(0,'#65c95f');gr.addColorStop(.5,'#46a94d');gr.addColorStop(1,'#2d803c');
  g.fillStyle=gr;g.fillRect(0,0,w,h);
  for(let i=0;i<260;i++){const x=scRnd(i,1)*w,y=scRnd(i,2)*h,r=6+scRnd(i,3)*24;
    g.fillStyle=scRnd(i,4)>.5?'rgba(255,255,255,.05)':'rgba(0,45,12,.08)';
    g.beginPath();g.ellipse(x,y,r,r*.6,0,0,6.283);g.fill()}
  for(let i=0;i<30;i++){const x=scRnd(i,5)*w,y=scRnd(i,6)*h;
    g.fillStyle=scRnd(i,7)>.55?'#ffe27a':'#f6f2ff';g.fillRect(x,y,3,3)}
  for(let i=0;i<16;i++){const x=scRnd(i,31)*w,y=scRnd(i,32)*h;
    g.fillStyle='#377d33';g.beginPath();g.ellipse(x,y,4,3,0,0,6.283);g.fill();
    g.fillStyle='#8fd28a';g.fillRect(x-1,y-1,1.5,1.5)}
  const vg=g.createRadialGradient(w*.5,h*.45,h*.26,w*.5,h*.5,w*.74);
  vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(4,26,14,.36)');g.fillStyle=vg;g.fillRect(0,0,w,h);
}
/* Ameise im Seitenprofil (Blick nach rechts) */
function scAnt(g,x,y,s){
  g.save();g.translate(x,y);g.scale(s,s);
  g.fillStyle='rgba(0,0,0,.3)';g.beginPath();g.ellipse(0,0,44,9,0,0,6.283);g.fill();
  const col='#8a4f28',dk='#33190a',hi='#c4814a';
  g.strokeStyle=dk;g.lineWidth=3.4;g.lineCap='round';
  const leg=(a,b,c,d,e,f)=>{g.beginPath();g.moveTo(a,b);g.lineTo(c,d);g.lineTo(e,f);g.stroke()};
  leg(-6,-24,-26,-14,-34,-2);leg(-2,-22,-22,-22,-30,-13);leg(2,-26,-14,-34,-20,-41);
  leg(14,-24,34,-14,42,-2);leg(12,-22,32,-22,40,-13);leg(10,-26,26,-34,32,-41);
  g.fillStyle=col;g.beginPath();g.ellipse(-20,-30,22,17,-.18,0,6.283);g.fill();
  g.fillStyle=hi;g.beginPath();g.ellipse(-24,-34,9,6,-.4,0,6.283);g.fill();
  g.fillStyle=dk;g.beginPath();g.ellipse(-4,-30,6,5,0,0,6.283);g.fill();
  g.fillStyle=col;g.beginPath();g.ellipse(4,-32,12,10,0,0,6.283);g.fill();
  g.fillStyle=hi;g.beginPath();g.ellipse(4,-36,5,4,0,0,6.283);g.fill();
  g.fillStyle=col;g.beginPath();g.ellipse(22,-36,13,11,.12,0,6.283);g.fill();
  g.strokeStyle=dk;g.lineWidth=2.4;g.beginPath();g.moveTo(30,-44);g.quadraticCurveTo(42,-52,48,-44);g.moveTo(28,-46);g.quadraticCurveTo(37,-58,47,-55);g.stroke();
  g.fillStyle='#0d0703';g.beginPath();g.arc(27,-40,2.6,0,6.283);g.fill();
  g.fillStyle='rgba(255,255,255,.7)';g.beginPath();g.arc(28,-41,1,0,6.283);g.fill();
  g.restore();
}
/* Burg/Hauptstadt für Kronen- und Flaggenvorschau */
function scCastle(g,x,y,s){
  g.save();g.translate(x,y);g.scale(s,s);
  g.fillStyle='rgba(0,0,0,.24)';g.beginPath();g.ellipse(0,0,88,14,0,0,6.283);g.fill();
  const b='#937049',hi='#c49a68',d='#4a3320',roof='#ff5757';
  g.fillStyle=b;g.fillRect(-62,-44,124,44);
  g.fillStyle=hi;g.fillRect(-62,-44,124,7);
  g.fillStyle=b;for(let i=-62;i<62;i+=22)g.fillRect(i,-54,12,12);
  [-56,56].forEach(tx=>{
    g.fillStyle=b;g.fillRect(tx-16,-92,32,92);
    g.fillStyle=hi;g.fillRect(tx-16,-92,8,92);
    g.fillStyle=roof;g.beginPath();g.moveTo(tx-21,-92);g.lineTo(tx,-124);g.lineTo(tx+21,-92);g.closePath();g.fill();
    g.fillStyle='#ffd66e';g.fillRect(tx-5,-76,10,14);
  });
  g.fillStyle=d;g.beginPath();g.moveTo(-15,0);g.lineTo(-15,-22);g.arc(0,-22,15,Math.PI,0);g.lineTo(15,0);g.closePath();g.fill();
  g.fillStyle='#ffd66e';[-36,36].forEach(wx=>g.fillRect(wx-4,-34,8,11));
  g.restore();
}
/* Schiffe: die gewählte Klasse groß auf See, ein zweites Schiff im Hintergrund */
function scShipScene(g,w,h,key,k){
  scSea(g,w,h);
  const dim={ship:[118,89],wship:[158,119],tship:[100,75]}[k]||[118,89];
  const [sw,sh]=dim,x=w*.52,y=h*.82;
  g.fillStyle='rgba(5,30,52,.32)';g.beginPath();g.ellipse(x,y+4,sw*.5,sh*.14,0,0,6.283);g.fill();
  g.strokeStyle='rgba(255,255,255,.55)';g.lineWidth=3;g.lineCap='round';
  for(let i=0;i<3;i++){g.globalAlpha=.5-i*.12;g.beginPath();g.moveTo(x-sw*.7-i*14,y-16+i*10);g.quadraticCurveTo(x-sw*.95-i*16,y+2,x-sw*.78-i*18,y+16+i*4);g.stroke()}
  g.globalAlpha=1;
  drawSkin(g,'wship',key,w*.22,h*.68,66,50);
  return drawSkin(g,k,key,x,y+6,sw,sh);
}
/* Hut: Ameise im Koloniehügel */
function scHatScene(g,w,h,key){
  scGrass(g,w,h);
  g.fillStyle='#7a4e2c';g.beginPath();g.ellipse(w*.5,h*.9,w*.34,h*.15,0,0,6.283);g.fill();
  g.fillStyle='#94603a';g.beginPath();g.ellipse(w*.5,h*.87,w*.3,h*.12,0,0,6.283);g.fill();
  g.fillStyle='rgba(0,0,0,.22)';g.beginPath();g.ellipse(w*.5,h*.87,w*.11,h*.035,0,0,6.283);g.fill();
  const ax=w*.5,ay=h*.84,as=2.5;
  scAnt(g,ax,ay,as);
  return drawSkin(g,'hat',key,ax+22*as,ay-45*as+9,104,78);
}
/* Krone: über der Hauptstadt */
function scCrownScene(g,w,h,key){
  scGrass(g,w,h);
  scCastle(g,w*.5,h*.86,2.1);
  g.save();g.shadowColor='rgba(255,216,120,.8)';g.shadowBlur=28;
  const ok=drawSkin(g,'crown',key,w*.5,h*.86-124*2.1-14,208,118);
  g.restore();
  g.fillStyle='rgba(255,246,190,.85)';
  for(let i=0;i<7;i++){const x=w*.24+scRnd(i,3)*w*.5,y=h*.14+scRnd(i,4)*h*.16;g.fillRect(x,y,3,3)}
  return ok;
}
/* Muster: auf eigenem Gebiet mit Grenze */
function scPatternScene(g,w,h,key){
  scGrass(g,w,h);
  const blob=()=>{g.beginPath();g.moveTo(w*.05,h*.74);g.bezierCurveTo(w*.03,h*.42,w*.19,h*.15,w*.45,h*.19);
    g.bezierCurveTo(w*.67,h*.22,w*.9,h*.32,w*.95,h*.57);g.bezierCurveTo(w*.98,h*.8,w*.74,h*.93,w*.47,h*.89);
    g.bezierCurveTo(w*.25,h*.86,w*.08,h*.87,w*.05,h*.74);g.closePath()};
  g.save();blob();g.clip();
  g.fillStyle='rgba(255,255,255,.07)';g.fillRect(0,0,w,h);
  const cs=26;
  for(let y=0;y<h;y+=cs)for(let x=0;x<w;x+=cs)drawPatternCell(g,key,Math.round(x/cs),Math.round(y/cs),cs);
  g.restore();
  g.save();g.shadowColor='rgba(255,87,87,.8)';g.shadowBlur=18;g.strokeStyle='#ff6b6b';g.lineWidth=6;blob();g.stroke();g.restore();
  g.strokeStyle='rgba(255,255,255,.6)';g.lineWidth=2;blob();g.stroke();
  return svDraw(g,'city','default','#ff5757',w*.5,h*.65,2.4);
}
/* Gebäude-Stil: Stadt und Außenposten auf der Karte */
function scBuildScene(g,w,h,key){
  scGrass(g,w,h);
  const a=svDraw(g,'city',key,'#ff5757',w*.42,h*.88,4.2);
  const b=svDraw(g,'tower',key,'#ff5757',w*.76,h*.9,2.6,1);
  return a&&b;
}
/* Händler-Stil: auf dem Weg mit Karawane */
function scTradeScene(g,w,h,key){
  scGrass(g,w,h);
  roadStroke(g,[[-20,h*.7],[w*.3,h*.62],[w*.62,h*.7],[w+20,h*.58]],RSKINS.default,'#ff5757',1,3.2);
  return svDraw(g,'trader',key,'#ff5757',w*.52,h*.66,6,1,0,true);
}
/* Wege-Stil: zwei Städte, dazwischen die Straße */
function scRoadScene(g,w,h,key){
  scGrass(g,w,h);
  const sk=RSKINS[key]||RSKINS.default;
  roadStroke(g,[[w*.1,h*.9],[w*.28,h*.68],[w*.5,h*.58],[w*.7,h*.4],[w*.9,h*.16]],sk,'#ff5757',1,2.6);
  const a=svDraw(g,'city','default','#ff5757',w*.13,h*.92,1.9);
  const b=svDraw(g,'city','stone','#ff5757',w*.9,h*.2,1.9);
  return a&&b;
}
/* Flaggen: Weltflagge an der Stadt, Ameisenflagge auf dem Koloniehügel */
function scFlagScene(g,w,h,key){
  const custom=ANT_FLAGS.some(a=>a[0]===key);
  scGrass(g,w,h);
  const im=flagImg(key),ready=!!(im&&im.complete&&im.naturalWidth);
  if(custom){
    g.fillStyle='#7a4e2c';g.beginPath();g.ellipse(w*.44,h*.9,w*.3,h*.14,0,0,6.283);g.fill();
    g.fillStyle='#94603a';g.beginPath();g.ellipse(w*.44,h*.87,w*.26,h*.11,0,0,6.283);g.fill();
    g.fillStyle='rgba(0,0,0,.26)';g.beginPath();g.ellipse(w*.44,h*.87,w*.07,h*.025,0,0,6.283);g.fill();
    scAnt(g,w*.3,h*.82,1.7);scAnt(g,w*.62,h*.85,1.5);
    const px=w*.44,py=h*.75;
    g.strokeStyle='#e9e2cf';g.lineWidth=4;g.beginPath();g.moveTo(px,py+20);g.lineTo(px,py-84);g.stroke();
    if(ready){g.save();g.translate(px+2,py-84);g.transform(1,0,-.05,1,0,0);g.drawImage(im,0,0,132,88);g.restore()}
    return ready;
  }
  const town=svDraw(g,'city','default','#ff5757',w*.3,h*.88,4.4);
  const px=w*.64,py=h*.56;
  g.strokeStyle='#e9e2cf';g.lineWidth=5;g.beginPath();g.moveTo(px,py+96);g.lineTo(px,py-104);g.stroke();
  if(ready){g.save();g.translate(px+3,py-104);g.transform(1,0,-.05,1,0,0);g.drawImage(im,0,0,150,100);g.restore()}
  return town&&ready;
}
function cosScene(kind,key,varKind){
  return scCanvas((g,w,h)=>{
    if(kind==='ship')return scShipScene(g,w,h,key,varKind||'ship');
    if(kind==='hat')return scHatScene(g,w,h,key);
    if(kind==='crown')return scCrownScene(g,w,h,key);
    if(kind==='pattern')return scPatternScene(g,w,h,key);
    if(kind==='bskin')return scBuildScene(g,w,h,key);
    if(kind==='tskin')return scTradeScene(g,w,h,key);
    if(kind==='rskin')return scRoadScene(g,w,h,key);
    if(kind==='flag')return scFlagScene(g,w,h,key);
    scGrass(g,w,h);return true;
  });
}

/* Spielführer: Spieler mit den meisten Zellen (alle 0,5 s neu berechnet) */
let _lead={t:0,f:-1};
function leaderFid(now){if(now-_lead.t<500)return _lead.f;_lead.t=now;const a={};let best=-1,bn=0;
  for(const t of T)if(t.owner>=0){a[t.owner]=(a[t.owner]||0)+t.cells.length}
  for(const k in a)if(a[k]>bn){bn=a[k];best=+k}
  return _lead.f=best}

/* Mehrspieler: Kosmetik der Spieler wird beim Start gemeldet und vom Host verteilt (nur Whitelist-Schlüssel) */
const cosmPack=()=>({crown:COSM.crown,pattern:COSM.pattern,ship:COSM.ship,wship:COSM.wship,tship:COSM.tship,flag:COSM.flag,bskin:COSM.bskin});
function cosmClean(c){const o={};const A={crown:CROWN_IDS,pattern:Object.keys(PATTERN_FN),ship:SHIP_IDS,wship:WSHIP_IDS,tship:TSHIP_IDS,flag:Object.keys(FL),bskin:Object.keys(BSKINS)};
  if(c&&typeof c==='object'){for(const k in A)if(typeof c[k]==='string'&&A[k].includes(c[k]))o[k]=c[k]}return o}
/* Gegner tragen immer die Standard-Optik (goldene Krone, Standard-Gebäude, keine Muster) – nie Ultimativ-Stücke */
const BOT_COSM={crown:null,pattern:null,ship:null,wship:null,tship:null,flag:null,bskin:null};
function cosmOf(fid){if(fid===0)return COSM;if(typeof ST!=='undefined'&&ST.hideCosm)return{};const f=typeof F!=='undefined'&&F[fid];if(!f||!f.human)return BOT_COSM;return f.cosm||{}}
