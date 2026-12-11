/* ===== Backend-Schicht =====
   Remote: Supabase (Auth, Postgres mit RLS, Realtime) – ausschließlich über das offizielle SDK.
   Lokal (Fallback, wenn keine config.js mit URL/Key vorhanden ist): Gastmodus mit localStorage, damit das Spiel offline spielbar bleibt.
   Passwörter werden nirgends von uns verarbeitet oder gespeichert – das macht ausschließlich Supabase Auth. */
const CFG=window.AW_CONFIG||{};
const REMOTE=!!(CFG.SUPABASE_URL&&CFG.SUPABASE_ANON_KEY);

/* ---- Katalog (Anzeige; maßgeblich sind die Preise in der DB-Tabelle shop_items bzw. im lokalen Fallback) ---- */
const HATS=[['cap','Kappe',20],['beanie','Wollmütze',22],['flower','Blume',24],['party','Partyhut',26],['helmet','Helm',30],['top','Zylinder',34],['pirate','Piratenhut',38],['mushroom','Pilzhut',42],['wizard','Zaubererhut',50],['cowboy','Cowboyhut',56],['chef','Kochmütze',62],['miner','Grubenhelm',70],['viking','Wikingerhelm',80],['headphones','Kopfhörer',92],['crown','Krone',105],['halo','Heiligenschein',120],['santa','Weihnachtsmütze',140],['astro','Astronautenhelm',170],['pharaoh','Pharaonenkrone',0],['nebula','Nebelkappe',0]];
const WORLD_FLAGS=['de','gb','us','fr','es','it','nl','pl','pt','br','ar','mx','ca','au','jp','kr','cn','in','tr','ru','ua','se','no','dk','fi','at','ch','ie','be','gr','cz','hu','ro','bg','rs','sk','si','il','sa','eg','za','bd','mk','cr'];
/* „Ultimative“ Weltflaggen: teuer, aber mit Rubys kaufbar – unabhängig von AntWars + */
const ULTRA_FLAGS={de:600,cr:600};
const FLAG_NAMES={de:'Deutschland',gb:'Vereinigtes Königreich',us:'USA',fr:'Frankreich',es:'Spanien',it:'Italien',nl:'Niederlande',pl:'Polen',pt:'Portugal',br:'Brasilien',ar:'Argentinien',mx:'Mexiko',ca:'Kanada',au:'Australien',jp:'Japan',kr:'Südkorea',cn:'China',in:'Indien',tr:'Türkei',ru:'Russland',ua:'Ukraine',se:'Schweden',no:'Norwegen',dk:'Dänemark',fi:'Finnland',at:'Österreich',ch:'Schweiz',ie:'Irland',be:'Belgien',gr:'Griechenland',cz:'Tschechien',hu:'Ungarn',ro:'Rumänien',bg:'Bulgarien',rs:'Serbien',sk:'Slowakei',si:'Slowenien',il:'Israel',sa:'Saudi-Arabien',eg:'Ägypten',za:'Südafrika',bd:'Bangladesch',mk:'Nordmazedonien',cr:'Costa Rica'};
const ANT_FLAGS=[['a_red','Rote Kolonie',30],['a_green','Blattschneider',30],['a_gold','Goldstern',32],['a_stripe','Streifen',34],['a_mound','Hügelwacht',40],['a_fungus','Pilzgarten',45],['a_swords','Kriegsbanner',52],['a_queen','Königin',60],['p_plus','AntWars +',0],['p_aurum','Goldene Kolonie',0]];
/* Profilbild: kleines Bild als Data-URL (nur png/jpeg/webp, höchstens 30 kB), wird nur per <img> angezeigt */
const safeAvatar=s=>typeof s==='string'&&s.length<=30000&&/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+\/=]+$/.test(s)?s:null;
const CROWNS=[['monarch','Königskrone',40],['ruby','Rubinkrone',55],['coral','Korallenkrone',70],['amethyst','Amethystturm',85],['toxic','Giftkrone',95],['laurel','Lorbeerkranz',110],['halo','Himmelsreif',125],['frost','Eiskrone',140],['inferno','Infernokrone',160],['prism','Prisma-Herrscher',185],['sun','Sonnenkrone',210],['obsidian','Obsidiankrone',240],['omega','Omega-Krone',0],['aurora','Polarlicht-Krone',0]];
const PATTERNS=[['stripes','Diagonalen',25],['diagonal','Streifen',25],['checker','Schachbrett',28],['dots','Punkte',30],['bricks','Mauerwerk',35],['hearts','Herzchen',38],['stars','Sterne',42],['waves','Wellen',48],['grid','Gitter',52],['arrows','Pfeile',58],['hexes','Waben',65],['scales','Schuppen',72],['plus','Plus-Muster',0],['aurora','Polarlicht',0]];
const SHIPS=[['leaf','Blattkahn',60],['paper','Papierboot',75],['duck','Entenboot',90],['turtle','Schildkrötenfloß',100],['viking','Wikingerboot',110],['ice','Eisbrecher',125],['steam','Dampfer',145],['pirate','Piratenschiff',170],['ghost','Geisterschiff',190],['golden','Goldgaleone',230],['leviathan','Leviathan',0],['nebula','Nebelgaleone',0]];
/* Eine Schiffs-Kosmetik gilt für normales Boot, Kriegs- und Handelsschiff (gleiche Schlüssel). */
/* Kosmetik in Stufen. Preis 0 = nur über AntWars + erhältlich (Stufe „Ultimativ“).
   ULTRA_FLAGS sind ebenfalls „Ultimativ“, aber ganz normal mit Rubys kaufbar. */
const TIERS={common:'Gewöhnlich',rare:'Selten',epic:'Episch',legendary:'Legendär',mythic:'Mythisch',ultimate:'Ultimativ'};
const TIER_ORDER=['common','rare','epic','legendary','mythic'];
const PLUS_COST=900,PLUS_DAYS=30;
/* AntWars + gibt 20 % Rabatt auf alle normalen Kosmetikstücke */
const PLUS_OFF=0.2;
/* Daily Streak: die Belohnung steigt mit der Tageszahl. Tag 7, 14, 30 und 100 sind
   Meilensteine mit deutlich mehr Rubys und AntWars +. Dieselben Zahlen stehen in
   public.streak_reward() (supabase/schema.sql) – beide Stellen gemeinsam ändern. */
const STREAK_MILESTONES=[{day:7,rubys:400,plus:3},{day:14,rubys:800,plus:5},{day:30,rubys:2000,plus:10},{day:100,rubys:8000,plus:30}];
const streakReward=n=>{
  const day=Math.max(1,Math.floor(n||1));
  const m=STREAK_MILESTONES.find(x=>x.day===day);
  return m?{rubys:m.rubys,plus:m.plus,day,milestone:true}
    :{rubys:Math.min(250,20+8*(day-1)),plus:0,day,milestone:false};
};
const streakPrevMile=day=>{let p=0;for(const m of STREAK_MILESTONES)if(m.day<day)p=m.day;return p};
const cosRows=(rows,kind)=>rows.map(([id,n,p])=>({id:kind+':'+id,kind,key:id,name:n,price:p||0,plus:!p}));
const SHOP=[
  ...cosRows(CROWNS,'crown'),
  ...cosRows(PATTERNS,'pattern'),
  ...cosRows(SHIPS,'ship'),
  ...Object.entries(BSKINS).filter(([id])=>id!=='default').map(([id,x])=>({id:'bskin:'+id,kind:'bskin',key:id,name:x.n,price:x.price||0,plus:!x.price})),
  ...Object.entries(TSKINS).filter(([id])=>id!=='default').map(([id,x])=>({id:'tskin:'+id,kind:'tskin',key:id,name:x.n,price:x.price||0,plus:!x.price})),
  ...Object.entries(RSKINS).filter(([id])=>id!=='default').map(([id,x])=>({id:'rskin:'+id,kind:'rskin',key:id,name:x.n,price:x.price||0,plus:!x.price})),
  ...cosRows(HATS,'hat'),
  ...WORLD_FLAGS.map(id=>{const u=ULTRA_FLAGS[id];return {id:'flag:'+id,kind:'flag',key:id,name:FLAG_NAMES[id],price:u||(['gb','us','fr','es','it','nl','pl'].includes(id)?1:2),plus:false,ultra:!!u}}),
  ...cosRows(ANT_FLAGS,'flag').map(i=>({...i,custom:true}))
];
/* Stufen aus der Preisspanne je Art (gleiche Art = gleiche Skala), Plus-Artikel sind „Ultimativ“ */
(function tiers(){
  const by={};for(const i of SHOP)if(!i.plus&&!i.ultra)(by[i.kind]=by[i.kind]||[]).push(i);
  for(const k in by){const l=by[k].slice().sort((a,b)=>a.price-b.price),n=l.length;
    l.forEach((it,i)=>{it.tier=TIER_ORDER[Math.min(4,Math.floor((n>1?i/(n-1):0)*5))]})}
  for(const i of SHOP)if(i.plus||i.ultra)i.tier='ultimate';
  /* „Am beliebtesten“: je Art der mittlere (epische) Artikel */
  for(const k of['crown','ship','pattern','bskin','hat']){const it=SHOP.find(i=>i.kind===k&&i.tier==='epic');if(it)it.pop=true}
})();
const PLUS_IDS=SHOP.filter(i=>i.plus).map(i=>i.id);
/* Besitz: eine Schiffs-Kosmetik deckt Boot, Kriegs- und Handelsschiff ab */
const ownsItem=(p,id)=>(p&&p.owned?p.owned:[]).includes(id);
/* Preis, den du jetzt bezahlst: Plus-Mitglieder sparen 20 % auf normale Kosmetik */
const itemPrice=i=>{if(!i)return 0;if(i.plus||i.shipOf)return i.price;return AW.plusActive?Math.max(1,Math.round(i.price*(1-PLUS_OFF))):i.price};
const plusItems=kind=>SHOP.filter(i=>i.plus&&(!kind||i.kind===kind));
var SHOP_BY_ID=Object.fromEntries(SHOP.map(i=>[i.id,i]));
/* Quests: [id, Art, Statistik, Ziel, Belohnung (Rubys), Titel] */
/*Q-BEGIN*/
/* Quest: [id, Art, Stat, Ziel, Belohnung, Titel, Beschreibung, Symbol, Kategorie, Extra]. Stat 'bonus' = alle anderen Quests der Art abgeholt */
const Q=(id,kind,stat,goal,reward,title,desc,ic,cat,extra)=>[id,kind,stat,goal,reward,title,desc||'',ic||'trophy',cat||'',extra||{}];
const CAREER=[
  ['games','Matches','Veteran','Spiele Partien','Jede gestartete Partie zählt, auch Solo.','gamepad','games',[5,15,40,100,250],[10,20,40,80,160]],
  ['games2','Matches','Vielspieler','Spiele viele Partien','Jede gestartete Partie zählt, auch Solo.','gamepad','games',[20,60,150,400],[15,35,80,180]],
  ['games3','Matches','Spielmarathon','Spiele ein Dauerprogramm','Jede gestartete Partie zählt, auch Solo.','gamepad','games',[50,200,500,1200],[40,90,200,420]],
  ['days','Matches','Stammgast','Spiele an verschiedenen Tagen','Jeder Tag mit mindestens einer Partie zählt.','calendar','days',[3,7,20,50],[10,25,60,130]],
  ['days2','Matches','Gewohnheit','Spiele regelmäßig','Jeder Tag mit mindestens einer Partie zählt.','calendar','days',[10,25,60,120],[20,50,110,230]],
  ['mins','Matches','Dienstzeit','Minuten in Partien','Zeit, die du in Partien verbringst.','clock','mins',[30,120,480,1500],[8,20,55,130]],
  ['mins2','Matches','Ausdauer','Verbringe viel Zeit im Spiel','Zeit, die du in Partien verbringst.','clock','mins',[60,240,900,3000],[15,40,95,210]],
  ['wins','Sieg','Sieger','Gewinne Partien','Jeder Sieg zählt.','trophy','wins',[1,5,15,40,100],[12,25,50,100,200]],
  ['wins2','Sieg','Feldherr','Gewinne viele Partien','Jeder Sieg zählt.','trophy','wins',[3,10,25,60],[20,45,100,220]],
  ['wins3','Sieg','Champion','Gewinne ein Dutzend Partien','Jeder Sieg zählt.','trophy','wins',[8,20,50,120],[35,80,180,380]],
  ['wins4','Sieg','Unbesiegbar','Gewinne am laufenden Band','Jeder Sieg zählt.','trophy','wins',[50,150,350,800],[120,260,520,900]],
  ['conq','Kriegsführung','Eroberer','Erobere Gebiete','Jede Eroberung zählt.','swords','conq',[10,50,150,400],[12,30,70,140]],
  ['conq2','Kriegsführung','Belagerer','Erobere viele Gebiete','Jede Eroberung zählt.','swords','conq',[25,100,250,600],[20,50,120,260]],
  ['conq3','Kriegsführung','Feldzug','Führe lange Feldzüge','Jede Eroberung zählt.','swords','conq',[60,200,500,1200],[40,95,210,430]],
  ['conq4','Kriegsführung','Imperium','Erobere ein Imperium','Jede Eroberung zählt.','swords','conq',[150,500,1200,3000],[90,200,420,800]],
  ['built','Bauen','Baumeister','Baue Gebäude','Außenposten, Häfen, Wälle und Schiffe zählen.','hammer','built',[10,50,150,400],[10,25,60,120]],
  ['built2','Bauen','Architekt','Baue viele Gebäude','Außenposten, Häfen, Wälle und Schiffe zählen.','hammer','built',[25,100,250,600],[18,45,110,240]],
  ['built3','Bauen','Stadtplaner','Plane große Kolonien','Außenposten, Häfen, Wälle und Schiffe zählen.','hammer','built',[60,200,500,1200],[38,90,200,410]],
  ['built4','Bauen','Metropole','Baue eine Metropole','Außenposten, Häfen, Wälle und Schiffe zählen.','hammer','built',[150,500,1200,3000],[85,190,400,780]],
  ['sunk','Seekrieg','Seewolf','Versenke gegnerische Schiffe','Deine Kriegsschiffe zählen.','anchor','sunk',[1,5,15,40],[15,35,80,160]],
  ['sunk2','Seekrieg','Korsar','Versenke viele Schiffe','Deine Kriegsschiffe zählen.','anchor','sunk',[3,8,20,50],[22,50,120,260]],
  ['sunk3','Seekrieg','Admiral','Beherrsche die See','Deine Kriegsschiffe zählen.','anchor','sunk',[6,15,35,80],[45,110,240,500]],
  ['sunk4','Seekrieg','Flottenherr','Versenke eine ganze Flotte','Deine Kriegsschiffe zählen.','anchor','sunk',[12,30,70,160],[90,200,420,820]],
  ['allied','Diplomatie','Diplomat','Schließe Bündnisse','Jedes neue Bündnis zählt.','handshake','allied',[1,5,15,30],[8,25,60,130]],
  ['allied2','Diplomatie','Unterhändler','Schließe viele Bündnisse','Jedes neue Bündnis zählt.','handshake','allied',[2,8,20,40],[16,45,110,230]],
  ['allied3','Diplomatie','Botschafter','Knüpfe ein Netzwerk','Jedes neue Bündnis zählt.','handshake','allied',[4,12,25,50],[30,75,170,350]],
  ['allied4','Diplomatie','Friedensstifter','Verbünde ganze Stämme','Jedes neue Bündnis zählt.','handshake','allied',[6,15,35,70],[55,130,280,560]],
  ['found','Sammlung','Schatzsucher','Grabe Funde aus','Vergrabene Funde in der Kolonie.','gem','found',[5,25,75,200],[8,20,50,110]],
  ['found2','Sammlung','Ausgräber','Grabe viele Funde aus','Vergrabene Funde in der Kolonie.','gem','found',[10,50,150,400],[14,40,95,210]],
  ['found3','Sammlung','Sammler','Trage eine Sammlung zusammen','Vergrabene Funde in der Kolonie.','gem','found',[20,80,250,600],[30,80,190,400]],
  ['found4','Sammlung','Archäologe','Durchsuche den ganzen Boden','Vergrabene Funde in der Kolonie.','gem','found',[40,150,450,1000],[60,150,340,700]],
  ['terr','Meisterleistungen','Reichsgründer','Besitze Gebiete gleichzeitig','Die höchste Zahl in einer Partie.','map','terr',[5,10,20,35],[8,20,50,110]],
  ['terr2','Meisterleistungen','Herrscher','Halte viele Gebiete','Die höchste Zahl in einer Partie.','map','terr',[12,25,45,70],[18,45,100,220]],
  ['terr3','Meisterleistungen','Kontinent','Beherrsche den Kontinent','Die höchste Zahl in einer Partie.','map','terr',[18,35,55,80],[35,90,190,380]],
  ['score','Meisterleistungen','Punktejäger','Erreiche Punkte','Dein höchster Punktestand in einer Partie.','star','score',[300,1000,3000,8000],[10,30,80,180]],
  ['score2','Meisterleistungen','Legende','Sammle viele Punkte','Dein höchster Punktestand in einer Partie.','star','score',[1500,5000,12000,25000],[25,65,150,340]],
  ['score3','Meisterleistungen','Mythos','Erreiche Rekordpunkte','Dein höchster Punktestand in einer Partie.','star','score',[2500,8000,20000,45000],[40,110,240,520]]
];
const QUESTS=[
  Q('d_games','daily','games',2,20,'Spiele Partien','Jede gestartete Partie zählt, auch Solo.','gamepad','daily'),
  Q('d_wins','daily','wins',1,25,'Gewinne eine Partie','Ein Sieg in beliebigem Modus.','trophy','daily'),
  Q('d_conq','daily','conq',5,30,'Erobere Gebiete','Jede Eroberung zählt.','swords','daily'),
  Q('d_build','daily','built',8,35,'Baue Gebäude','Außenposten, Häfen, Wälle und Schiffe zählen.','hammer','daily'),
  Q('d_mins','daily','mins',10,40,'Spiele 10 Minuten','Zeit in Partien, auch Solo.','clock','daily'),
  Q('b_daily','daily','bonus',5,100,'Bonus für alle erledigten Quests','Schließe alle Quests oben ab, um ihn freizuschalten.','chest','daily'),
  Q('w_games','weekly','games',5,50,'Spiele 5 Partien','Jede gestartete Partie zählt, auch Solo.','gamepad','weekly'),
  Q('w_conq','weekly','conq',10,65,'Erobere Gebiete','Jede Eroberung zählt.','swords','weekly'),
  Q('w_build','weekly','built',40,80,'Baue 40 Gebäude','Außenposten, Häfen, Wälle und Schiffe zählen.','hammer','weekly'),
  Q('w_mins','weekly','mins',120,100,'Spiele 2 Stunden','Zeit in Partien, auch Solo.','clock','weekly'),
  Q('b_weekly','weekly','bonus',4,250,'Bonus für alle erledigten Quests','Schließe alle Quests oben ab, um ihn freizuschalten.','chest','weekly')
];
for(const[key,cat,title,desc,sub,ic,stat,goals,rew]of CAREER)goals.forEach((g,i)=>QUESTS.push(Q(`c_${key}_${i+1}`,'career',stat,g,rew[i],title,desc,ic,cat,{key,tier:i+1,tiers:goals.length,sub})));
/*Q-END*/
const MAX_STATS=['terr','score'];
const REPORT_KEYS=['games','wins','found','allied','terr','score','built','conq','sunk','mins'];
const dayKey=()=>new Date().toISOString().slice(0,10);
/* Kalendertag in der Zeitzone des Spielers (nicht UTC): Serie zählt pro lokalem Tag */
const localDayKey=(d=new Date())=>{const p=n=>String(n).padStart(2,'0');return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}`};
const localDayAdd=(key,n)=>{const[a,b,c]=String(key).split('-').map(Number);const d=new Date(a,b-1,c,12);d.setDate(d.getDate()+n);return localDayKey(d)};
const tzName=()=>{try{return Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC'}catch(e){return'UTC'}};
const weekKey=()=>{const d=new Date(Date.UTC(...(()=>{const n=new Date();return[n.getUTCFullYear(),n.getUTCMonth(),n.getUTCDate()]})()));const day=d.getUTCDay()||7;d.setUTCDate(d.getUTCDate()+4-day);const y=d.getUTCFullYear();return y+'-W'+Math.ceil(((d-Date.UTC(y,0,1))/864e5+1)/7)};
const periodKey=k=>k==='daily'?dayKey():k==='weekly'?weekKey():'c';

const AW={remote:REMOTE,sb:null,user:null,profile:null,ready:false,subs:[],
  on(f){this.subs.push(f)},emit(){this.subs.forEach(f=>{try{f()}catch(e){console.error(e)}})},
  get loggedIn(){return !!this.user},
  get isAdmin(){return !!(this.profile&&this.profile.is_admin)},
  get plusActive(){const p=this.profile||{};return !!p.plus_life||(!!p.plus_until&&new Date(p.plus_until).getTime()>Date.now())},
  get name(){return(this.profile&&this.profile.username)||lsGet('ak_name','Gast')},
  get tag(){return(this.profile&&this.profile.tag)||'0000'},
  get fullName(){return this.name+'#'+this.tag},
  get isAnon(){return !!(this.user&&(this.user.is_anonymous||this.user.local))}
};
/* Kennung dieser Browser-Sitzung (Mehrspieler: identifiziert Absender auch bei lokalen Konten) */
const PID=Math.random().toString(36).slice(2,8);
/* Lobby-Codes aus der Krypto-Quelle, damit sie nicht erratbar sind */
const rid=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),b=>'0123456789abcdefghijklmnopqrstuvwxyz'[b%36]).join('');
const noServer=()=>new Error(REMOTE?'Server nicht erreichbar – du spielst im Gastmodus':'Kein Server konfiguriert – du spielst im Gastmodus');
const GENERIC_AUTH_ERR='Ungültige Zugangsdaten';
/* Namen: kein '#', keine Mehrfach-Leerzeichen, 2–20 Zeichen. Tag: vier Ziffern, Discord-Stil (Name#1234). */
/* Spalten, die ein Spieler selbst ändern darf (alles andere setzt nur der Server: Rubys, Siege, Besitz, Rollen …) */
const PROFILE_WRITABLE=['hat','flag','crown','pattern','ship','wship','tship','bskin','tskin','rskin','avatar'];
const cleanName=n=>String(n==null?'':n).replace(/[<>]/g,'').replace(/[#\s]+/g,' ').trim().slice(0,20);
const randTag=()=>String(1+Math.floor(Math.random()*9999)).padStart(4,'0');
/* 'Name#1234' → {name,tag} oder null */
const parseNameTag=s=>{const m=/^(.+)#(\d{4})$/.exec(String(s||'').trim());if(!m)return null;const name=cleanName(m[1]);return name.length>=2?{name,tag:m[2]}:null};
/* Zeilen von my_friends() → {list,incoming,outgoing}; jeweils {id,name,tag} */
const groupFriends=rows=>{const r={list:[],incoming:[],outgoing:[]};for(const x of rows){const e={id:x.id,other:x.other_id,name:x.username,tag:x.tag};(x.status==='accepted'?r.list:x.incoming?r.incoming:r.outgoing).push(e)}return r};
const isDefaultName=n=>!n||/^(gast|spieler)$/i.test(String(n).trim());
/* Fehler der Clan-RPCs: fehlt das Schema, verständlich hinweisen */
const clanErr=e=>{const m=String(e&&e.message||'');return new Error(/could not find the function|schema cache|function .* does not exist|relation .* does not exist/i.test(m)?'Server noch nicht aktualisiert: supabase/schema.sql im SQL-Editor ausführen':(m||'Clan-Aktion fehlgeschlagen'))};
/* Clan-Farben für den Tag (feste Palette, damit die Anzeige überall gleich aussieht) */
const CLAN_COLORS=['#ffd166','#ff5757','#4f8cff','#3cc878','#a855f7','#f97316','#2dd4bf','#ec4899','#94a3b8','#eab308'];

/* ===== REMOTE (Supabase) ===== */
function loadSupabaseSDK(){
  return new Promise((res,rej)=>{
    if(window.supabase)return res();
    const s=document.createElement('script');
    s.src='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js';
    s.onload=res;s.onerror=()=>rej(new Error('sdk'));document.head.appendChild(s);
  });
}
const Remote={
  async init(){
    await loadSupabaseSDK();
    /* Rückkehr vom Anbieter (GitHub/Discord) mit Fehler: vor dem SDK lesen und die Adresse säubern */
    let oerr=null;try{const q=new URLSearchParams(location.search),h=new URLSearchParams(location.hash.replace(/^#/,''));
      const code=q.get('error_code')||h.get('error_code'),desc=q.get('error_description')||h.get('error_description')||q.get('error')||h.get('error');
      if(code||desc){oerr={code:code||'',desc:desc||''};history.replaceState(null,'',location.pathname)}}catch(e){}
    AW.sb=window.supabase.createClient(CFG.SUPABASE_URL,CFG.SUPABASE_ANON_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
    const{data}=await AW.sb.auth.getSession();AW.user=data.session?data.session.user:null;
    /* Kein Anmeldezwang: ohne Session legt Supabase ein anonymes Konto an, das auf diesem Gerät bleibt. */
    /* Schlägt das fehl (z. B. „Allow anonymous sign-ins“ ist im Dashboard aus), bleibt der Server aktiv: Registrieren/Anmelden geht trotzdem. */
    if(!AW.user){try{await Remote.anon()}catch(e){Remote.anonFailed=true;console.warn('Anonyme Anmeldung nicht möglich (Supabase → Authentication → Sign In / Providers → Allow anonymous sign-ins):',e.message)}}
    if(oerr)Remote.oauthReturnError(oerr);
    if(AW.user)await Remote.loadProfile();
    /* Profil beim Zurückkehren in den Tab neu laden (z. B. frisch vergebenes AntWars +) */
    let _rf=0;document.addEventListener('visibilitychange',()=>{if(document.hidden||!AW.user||Date.now()-_rf<15000)return;_rf=Date.now();Remote.loadProfile().then(()=>AW.emit()).catch(()=>{})});
    /* Kein await auf Supabase-Aufrufe direkt im Callback (Deadlock im SDK) – Arbeit läuft danach in einem eigenen Tick. */
    AW.sb.auth.onAuthStateChange((ev,s)=>{AW.user=s?s.user:null;AW.profile=null;
      if(ev==='SIGNED_OUT'&&!Remote.userOut){console.warn('Unerwartet abgemeldet (SIGNED_OUT)');try{toast('Abgemeldet (Sitzung ungültig)','bad')}catch(e){}}
      Remote.userOut=false;
      setTimeout(async()=>{try{if(AW.user)await Remote.loadProfile()}catch(e){console.warn('loadProfile:',e)}AW.emit()},0)});
  },
  /* Das Konto beim Anbieter hängt schon an einem anderen Spielkonto: dann dort anmelden statt verknüpfen */
  oauthReturnError(e){
    let prov=null;try{prov=sessionStorage.getItem('aw_oauth');sessionStorage.removeItem('aw_oauth')}catch(_){}
    if(prov&&(e.code==='identity_already_exists'||/already (been )?linked|already exists/i.test(e.desc))){
      AW.sb.auth.signInWithOAuth({provider:prov,options:{redirectTo:location.origin+location.pathname}}).catch(()=>{});return}
    console.warn('oauth-Rückkehr:',e.code,e.desc);
    setTimeout(()=>{try{toast('Anmeldung fehlgeschlagen'+(e.desc?': '+e.desc:''),'bad')}catch(_){}},1500)},
  async anon(){const{data,error}=await AW.sb.auth.signInAnonymously();if(error)throw new Error('anon');AW.user=data.user},
  async secure(email,pw){const{error}=await AW.sb.auth.updateUser({email,password:pw},{emailRedirectTo:location.origin+location.pathname});if(error)throw new Error(/password/i.test(error.message)?'Passwort zu schwach (mind. 8 Zeichen)':'Konto konnte nicht gesichert werden')},
  async loadProfile(){
    const{data,error}=await AW.sb.from('profiles').select('*').eq('id',AW.user.id).maybeSingle();
    if(!error)AW.profile=data;return AW.profile;
  },
  async signIn(email,pw){const{error}=await AW.sb.auth.signInWithPassword({email,password:pw});if(error)throw new Error(GENERIC_AUTH_ERR)},
  async signUp(email,pw,name){
    const{error}=await AW.sb.auth.signUp({email,password:pw,options:{data:{username:name},emailRedirectTo:location.origin+location.pathname}});
    if(error&&/password/i.test(error.message))throw new Error('Passwort zu schwach (mind. 8 Zeichen)');
    /* Kein Hinweis, ob die E-Mail schon existiert → immer dieselbe Rückmeldung */
  },
  async oauth(provider){try{sessionStorage.setItem('aw_oauth',provider)}catch(_){}const o={provider,options:{redirectTo:location.origin+location.pathname}};const{error}=(AW.user&&AW.user.is_anonymous&&AW.sb.auth.linkIdentity)?await AW.sb.auth.linkIdentity(o):await AW.sb.auth.signInWithOAuth(o);if(error){console.warn('oauth:',error.message);const m=error.message||'';throw new Error(/not enabled|unsupported provider/i.test(m)?'Anbieter in Supabase nicht aktiviert (Authentication → Providers)':/manual linking/i.test(m)?'Supabase: „Allow manual linking“ aktivieren (Authentication → Sign In / Providers)':'Anmeldung fehlgeschlagen: '+m)}},
  async signOut(){Remote.userOut=true;await AW.sb.auth.signOut();try{await Remote.anon()}catch(e){AW.user=null}},
  async reset(email){await AW.sb.auth.resetPasswordForEmail(email,{redirectTo:location.origin+location.pathname})},
  async setPhone(phone){const{error}=await AW.sb.auth.updateUser({phone});if(error)throw new Error('Nummer konnte nicht gespeichert werden')},
  async verifyPhone(phone,token){const{error}=await AW.sb.auth.verifyOtp({phone,token,type:'phone_change'});if(error)throw new Error('Code ungültig');await Remote.loadProfile()},
  async update(p){
    p={...p};    if('avatar' in p)p.avatar=safeAvatar(p.avatar);
    if('ship' in p){p.wship=p.ship;p.tship=p.ship}
    if('username' in p){const nm=cleanName(p.username);if(nm.length<2)throw new Error('Name zu kurz');delete p.username;const{error}=await AW.sb.rpc('set_username',{n:nm});if(error)throw new Error('Name konnte nicht gespeichert werden')}
    for(const k of Object.keys(p))if(!PROFILE_WRITABLE.includes(k))delete p[k];
    if(Object.keys(p).length){const{error}=await AW.sb.from('profiles').update(p).eq('id',AW.user.id);if(error)throw new Error('Speichern nicht möglich')}
    await Remote.loadProfile()},
  async buy(id){if(SHOP_BY_ID[id]&&SHOP_BY_ID[id].plus)throw new Error('Nur mit AntWars + erhältlich');if(SHOP_BY_ID[id]&&SHOP_BY_ID[id].shipOf)throw new Error('Wird mit dem passenden Schiff freigeschaltet');const{error}=await AW.sb.rpc('buy_item',{item:id});if(error)throw new Error(error.message);await Remote.loadProfile()},
  async claimStreak(){return Remote.streakRpc('claim_streak')},
  async repairStreak(){return Remote.streakRpc('repair_streak')},
  async streakRpc(fn){
    let data,error;
    try{({data,error}=await AW.sb.rpc(fn,{p_tz:tzName()}))}
    catch(e){throw new Error('Kein Netz – bitte Verbindung prüfen')}
    if(error){try{await Remote.loadProfile()}catch(e){}
      throw new Error(/function|schema cache/i.test(error.message)?'Server noch nicht aktualisiert: supabase/schema.sql im SQL-Editor ausführen':error.message)}
    await Remote.loadProfile();return data||{};
  },
  async buyPlus(){const{error}=await AW.sb.rpc('buy_plus');if(error)throw new Error(/function|schema cache/i.test(error.message)?'Server noch nicht aktualisiert: supabase/schema.sql im SQL-Editor ausführen':error.message);await Remote.loadProfile()},
  async redeem(code){const{data,error}=await AW.sb.rpc('redeem_code',{c:String(code||'').trim()});if(error){console.warn('redeem_code:',error.message);throw new Error(/function|schema cache/i.test(error.message)?'Server noch nicht aktualisiert: supabase/schema.sql im SQL-Editor ausführen':error.message)}if(typeof data==='string'&&data.startsWith('err:'))throw new Error(data.slice(4));await Remote.loadProfile();return data},
  async adminCodes(){const{data,error}=await AW.sb.rpc('admin_codes');if(error)throw new Error(/function|schema/i.test(error.message)?'Server noch nicht aktualisiert':'Keine Berechtigung');return data||[]},
  async adminCodeMake(o){const{error}=await AW.sb.rpc('admin_code_make',{c:String(o.code||'').trim(),kind:o.kind,amount:+o.amount||0,item:o.item||null,days:o.days==null||o.days===''?null:+o.days,max_uses:+o.maxUses||1,note:o.note||''});if(error)throw new Error(error.message)},
  async adminCodeOff(code){const{error}=await AW.sb.rpc('admin_code_off',{c:code});if(error)throw new Error(error.message)},
  async adminGrantPlus(id,days){const{error}=await AW.sb.rpc('admin_grant_plus',{pid:id,days:days==null?null:+days});if(error)throw new Error(error.message)},
  async switchAccount(){try{await AW.sb.auth.signOut()}catch(e){AW.user=null;AW.profile=null}Remote.userOut=true;AW.emit()},
  async claim(id){const{error}=await AW.sb.rpc('claim_quest',{qid:id});if(error)throw new Error(error.message);await Remote.loadProfile()},
  async report(p){const{error}=await AW.sb.rpc('report_stats',{p:{...p,tz:tzName()}});if(error)console.warn('report_stats fehlgeschlagen (schema.sql ausgeführt?):',error.message);else await Remote.loadProfile()},
  async players(){const{data}=await AW.sb.from('leaderboard_players').select('*').order('wins',{ascending:false}).limit(100);return data||[]},
  /* Profil eines anderen Spielers ansehen (nur öffentliche Felder, per RPC) */
  async player(id,n,tg){const{data,error}=await AW.sb.rpc('player_public',{pid:id||null,n:n||null,tg:tg||null});if(error){console.warn('player_public:',error.message);throw new Error(/function|schema cache/i.test(error.message)?'Server noch nicht aktualisiert: supabase/schema.sql im SQL-Editor ausführen':'Profil konnte nicht geladen werden')}return data&&data[0]||null},
  async clans(){const{data}=await AW.sb.from('leaderboard_clans').select('*').order('wins',{ascending:false}).limit(100);return data||[]},
  async potd(){const{data}=await AW.sb.from('player_of_day').select('*').limit(1);const r=data&&data[0];return r&&r.wins>0?r:null},
  async news(){const{data}=await AW.sb.from('news').select('*').order('created_at',{ascending:false}).limit(30);return data||[]},
  async newsSave(n){const r=n.id?await AW.sb.from('news').update({version:n.version,title:n.title,body:n.body}).eq('id',n.id):await AW.sb.from('news').insert({version:n.version,title:n.title,body:n.body});if(r.error)throw new Error('Keine Berechtigung')},
  async newsDel(id){const{error}=await AW.sb.from('news').delete().eq('id',id);if(error)throw new Error('Keine Berechtigung')},
  async adminProfiles(q){let r=AW.sb.from('profiles').select('*').order('created_at',{ascending:false}).limit(50);if(q)r=r.ilike('username','%'+q.replace(/[%_]/g,'')+'%');const{data}=await r;return data||[]},
  async adminUpdate(id,p){const{error}=await AW.sb.from('profiles').update(p).eq('id',id);if(error)throw new Error('Keine Berechtigung')},
  async friends(){const{data,error}=await AW.sb.rpc('my_friends');if(error){console.warn('my_friends:',error.message);throw new Error(/function|schema cache/i.test(error.message)?'Server noch nicht aktualisiert: supabase/schema.sql im SQL-Editor ausführen':'Freunde konnten nicht geladen werden')}return groupFriends(data||[])},
  async friendRequest(nt){const m=parseNameTag(nt);if(!m)throw new Error('Format: Name#1234');const{error}=await AW.sb.rpc('friend_request',{n:m.name,tg:m.tag});if(error){console.warn('friend_request:',error.message);throw new Error(/function|schema cache/i.test(error.message)?'Server noch nicht aktualisiert: supabase/schema.sql im SQL-Editor ausführen':'Anfrage nicht möglich')}},
  async friendRespond(id,acc){const{error}=await AW.sb.rpc('friend_respond',{fid:id,acc:!!acc});if(error)throw new Error('Nicht möglich')},
  async friendRemove(id){const{error}=await AW.sb.rpc('friend_remove',{fid:id});if(error)throw new Error('Nicht möglich')},
  async lobbies(){const{data}=await AW.sb.from('lobbies').select('*').eq('is_public',true).eq('status','open').order('created_at',{ascending:false}).limit(30);return data||[]},
  async lobbyCreate(l){const{data,error}=await AW.sb.from('lobbies').insert({name:String(l.name||'Lobby').slice(0,40),is_public:!!l.is_public,diff:['easy','normal','hard'].includes(l.diff)?l.diff:'normal',max:Math.max(2,Math.min(8,parseInt(l.max,10)||8)),seed:parseInt(l.seed,10)||0,host:AW.user.id,host_name:String(AW.name||'').slice(0,40)}).select().single();if(error){console.warn('lobby insert:',error.message);throw new Error(/relation|schema cache|column/i.test(error.message)?'Server noch nicht aktualisiert: supabase/schema.sql im SQL-Editor ausführen':'Lobby konnte nicht erstellt werden')}return data},
  async lobbyFind(code){const{data,error}=await AW.sb.rpc('find_lobby',{c:String(code).trim().toLowerCase()});if(error){console.warn('find_lobby:',error.message);throw new Error(/function|schema cache|relation/i.test(error.message)?'Server noch nicht aktualisiert: supabase/schema.sql im SQL-Editor ausführen':'Lobby konnte nicht gesucht werden')}return data&&data[0]||null},
  async lobbyUpdate(code,p){await AW.sb.from('lobbies').update(p).eq('code',code)},
  async lobbyClose(code){await AW.sb.from('lobbies').delete().eq('code',code)},
  /* Forum: Meldungen (Bugs, Vorschläge, Spieler-Reports). Lesen darf nur das Team und der Verfasser. */
  async forumThreads(){const{data,error}=await AW.sb.rpc('forum_list');if(error){console.warn('forum_list:',error.message);throw new Error(/function|schema cache/i.test(error.message)?'Server noch nicht aktualisiert: supabase/schema.sql im SQL-Editor ausführen':'Forum konnte nicht geladen werden')}return data||[]},
  async forumOpen(id){const{data,error}=await AW.sb.rpc('forum_open',{tid:id});if(error){console.warn('forum_open:',error.message);throw new Error('Beitrag konnte nicht geladen werden')}return data||[]},
  async forumSend(k,t,b){const{data,error}=await AW.sb.rpc('forum_send',{k,t,b});if(error)throw new Error(error.message);return data},
  async forumReply(id,b){const{error}=await AW.sb.rpc('forum_reply',{tid:id,b});if(error)throw new Error(error.message)},
  async forumClose(id,c){const{error}=await AW.sb.rpc('forum_close',{tid:id,c:!!c});if(error)throw new Error('Keine Berechtigung')},
  async forumDel(id){const{error}=await AW.sb.rpc('forum_remove',{tid:id});if(error)throw new Error('Keine Berechtigung')},
  /* Clans: Mitglieder, Chat, Statistik, Suche, Einladungen. Tags vergibt nur noch clan_create. */
  async clanMy(){const{data,error}=await AW.sb.rpc('clan_my');if(error)throw clanErr(error);return data||null},
  async clanFind(q,mode){const{data,error}=await AW.sb.rpc('clan_find',{q:q||'',mode:mode||'all'});if(error)throw clanErr(error);return data||[]},
  async clanCreate(c){const{data,error}=await AW.sb.rpc('clan_create',{n:c.name,t:c.tag,color:c.color,d:c.descr,op:!!c.open,mw:+c.minWins||0,logo:c.logo||null});if(error)throw clanErr(error);await Remote.loadProfile();return data},
  async clanUpdate(c){const{error}=await AW.sb.rpc('clan_update',{n:c.name,d:c.descr,color:c.color,op:!!c.open,mw:+c.minWins||0,logo:c.logo||null});if(error)throw clanErr(error)},
  async clanMembers(){const{data,error}=await AW.sb.rpc('clan_members');if(error)throw clanErr(error);return data||[]},
  async clanChat(){const{data,error}=await AW.sb.rpc('clan_chat');if(error)throw clanErr(error);return (data||[]).slice().reverse()},
  async clanSay(b){const{error}=await AW.sb.rpc('clan_say',{b});if(error)throw clanErr(error)},
  async clanJoin(id){const{error}=await AW.sb.rpc('clan_join',{cid:id});if(error)throw clanErr(error);await Remote.loadProfile()},
  async clanApply(id){const{error}=await AW.sb.rpc('clan_apply',{cid:id});if(error)throw clanErr(error)},
  async clanInvite(n,tg){const{error}=await AW.sb.rpc('clan_invite',{n,tg});if(error)throw clanErr(error)},
  async clanInvites(){const{data,error}=await AW.sb.rpc('clan_invites');if(error)throw clanErr(error);return data||[]},
  async clanRespond(id,acc){const{error}=await AW.sb.rpc('clan_invite_respond',{iid:id,acc:!!acc});if(error)throw clanErr(error);await Remote.loadProfile()},
  async clanAct(uid,act){const{error}=await AW.sb.rpc('clan_member_act',{uid,act});if(error)throw clanErr(error);await Remote.loadProfile()},
  async clanLeave(){const{error}=await AW.sb.rpc('clan_leave');if(error)throw clanErr(error);await Remote.loadProfile()},
  async clanStats(){const{data,error}=await AW.sb.rpc('clan_stats');if(error)throw clanErr(error);return data||null},
  async clanTouch(){try{await AW.sb.rpc('clan_touch')}catch(e){}},
  channel(code,h){
    const ch=AW.sb.channel('lobby:'+code,{config:{presence:{key:AW.user.id},broadcast:{self:true}}});
    ch.on('presence',{event:'sync'},()=>h.presence(Object.values(ch.presenceState()).map(a=>a[0])))
      .on('broadcast',{event:'m'},e=>h.msg(e.payload));
    ch.subscribe(st=>{if(st==='SUBSCRIBED')ch.track({id:AW.user.id,pid:PID,name:AW.name,clan:(AW.profile&&AW.profile.clan_tag)||''})});
    return{send:m=>ch.send({type:'broadcast',event:'m',payload:m}),leave:()=>AW.sb.removeChannel(ch)};
  }
};

/* ===== LOKAL (Gastmodus, spiegelt die Server-Logik) ===== */
const LP='aw_local_';
const CLK=LP+'clan';
const clStore=()=>{const s=lsGet(CLK,null);return s&&s.clans?{clans:s.clans,members:s.members||[],chat:s.chat||[],invites:s.invites||[]}:{clans:[],members:[],chat:[],invites:[]}};
const clSave=s=>lsSet(CLK,s);
const clMine=s=>s.members.find(x=>x.user_id==='local');
const clName=()=>((AW.profile&&AW.profile.username)||'Gast')+'#'+((AW.profile&&AW.profile.tag)||'0000');
const Local={
  async init(){
    let p=lsGet(LP+'profile',null);
    if(!p){p={id:'local',username:lsGet('ak_name','Gast'),tag:randTag(),clan_tag:'',rubys:0,wins:0,games:0,avatar:null,hat:null,flag:null,crown:null,pattern:null,ship:null,bskin:null,tskin:null,rskin:null,plus_until:null,streak_n:0,streak_day:null,played_day:null,streak_repair_day:null,owned:[],quests:{},stats:{},is_admin:false,created_at:new Date().toISOString()};lsSet(LP+'profile',p)}
    if(!p.tag){p.tag=randTag();lsSet(LP+'profile',p)}
    if(p.streak_n==null)p.streak_n=0;if(p.streak_day===undefined)p.streak_day=null;if(p.played_day===undefined)p.played_day=null;if(p.streak_repair_day===undefined)p.streak_repair_day=null;
    AW.user={id:'local',email:null,phone:null,local:true};AW.profile=p;
  },
  save(){lsSet(LP+'profile',AW.profile);AW.emit()},
  async signIn(){throw noServer()},
  async signUp(){throw noServer()},
  async secure(){throw noServer()},
  async oauth(){throw noServer()},
  async signOut(){},async reset(){},async setPhone(){throw new Error('Nur mit Server-Konto möglich')},async verifyPhone(){},
  async update(p){const a=AW.profile;if('username' in p){const nm=cleanName(p.username);if(nm.length<2)throw new Error('Name zu kurz');if(nm.toLowerCase()!==String(a.username).toLowerCase())a.tag=randTag();a.username=nm}if('clan_tag' in p)a.clan_tag=String(p.clan_tag||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,5);
    if('avatar' in p)a.avatar=safeAvatar(p.avatar);
    if('hat' in p){if(p.hat&&!a.owned.includes('hat:'+p.hat))throw new Error('Nicht freigeschaltet');a.hat=p.hat}
    if('flag' in p){if(p.flag&&!a.owned.includes('flag:'+p.flag))throw new Error('Nicht freigeschaltet');a.flag=p.flag}
    if('ship' in p){if(p.ship&&!ownsItem(a,'ship:'+p.ship))throw new Error('Nicht freigeschaltet');a.ship=a.wship=a.tship=p.ship}
    for(const k of['crown','pattern','bskin','tskin','rskin'])if(k in p){if(p[k]&&!ownsItem(a,k+':'+p[k]))throw new Error('Nicht freigeschaltet');a[k]=p[k]}
    lsSet('ak_name',a.username);Local.save()},
  async buy(id){const it=SHOP_BY_ID[id],a=AW.profile;if(!it)throw new Error('Unbekannt');if(it.plus)throw new Error('Nur mit AntWars + erhältlich');if(it.shipOf)throw new Error('Wird mit dem passenden Schiff freigeschaltet');if(a.owned.includes(id))throw new Error('Schon gekauft');const pr=itemPrice(it);if(a.rubys<pr)throw new Error('Nicht genug Rubys');a.rubys-=pr;a.owned.push(id);Local.save()},
  /* Daily Streak abholen: einmal pro lokalem Kalendertag, Belohnung nach Tageszahl */
  async claimStreak(){const a=AW.profile,today=localDayKey(),y=localDayAdd(today,-1),last=String(a.streak_day||'').slice(0,10);
    if(last===today)throw new Error('Für heute schon abgeholt');
    if(String(a.played_day||'').slice(0,10)!==today)throw new Error('Spiele zuerst eine Partie');
    a.streak_n=(last===y?(a.streak_n||0)+1:1);a.streak_day=today;
    const r=streakReward(a.streak_n);a.rubys=(a.rubys||0)+r.rubys;
    if(r.plus){const base=Math.max(Date.now(),new Date(a.plus_until||0).getTime());a.plus_until=new Date(base+r.plus*864e5).toISOString();for(const id of PLUS_IDS)if(!a.owned.includes(id))a.owned.push(id)}
    Local.save();return{n:a.streak_n,rubys:r.rubys,plus_days:r.plus,milestone:r.milestone}},
  /* Streak-Schutz: einmal pro Monat genau einen verpassten Tag wiederherstellen */
  async repairStreak(){const a=AW.profile,today=localDayKey(),last=String(a.streak_day||'').slice(0,10);
    if(!last)throw new Error('Keine Serie zum Wiederherstellen');
    if(last!==localDayAdd(today,-2))throw new Error('Kein einzelner verpasster Tag');
    if(String(a.streak_repair_day||'').slice(0,7)===today.slice(0,7))throw new Error('Schutz diesen Monat schon genutzt');
    a.streak_day=localDayAdd(today,-1);a.streak_repair_day=today;Local.save();return{repaired:true,n:a.streak_n||0}},
  async player(id,n,tg){const p=AW.profile||{};if(!p.username)return null;
    if(id&&p.id===id)return p;
    if(n&&String(p.username).toLowerCase()===String(n).trim().toLowerCase()&&(!tg||p.tag===tg))return p;
    return null},
  async buyPlus(){const a=AW.profile;if(a.rubys<PLUS_COST)throw new Error('Nicht genug Rubys (900 nötig)');
    const base=Math.max(Date.now(),new Date(a.plus_until||0).getTime());
    a.rubys-=PLUS_COST;a.plus_until=new Date(base+PLUS_DAYS*864e5).toISOString();
    for(const id of PLUS_IDS)if(!a.owned.includes(id))a.owned.push(id);
    Local.save()},
  async switchAccount(){const nm=AW.profile&&AW.profile.username||'Gast';lsSet('ak_name',nm);AW.user=null;AW.profile=null;await Local.init();AW.emit()},
  bucket(kind){const a=AW.profile;a.stats=a.stats||{};const k=periodKey(kind);const b=a.stats[kind]=(a.stats[kind]&&a.stats[kind].k===k)?a.stats[kind]:{k,v:{}};return b},
  async claim(id){const q=QUESTS.find(x=>x[0]===id),a=AW.profile;if(!q)throw new Error('Unbekannt');const b=Local.bucket(q[1]);
    if((a.quests[id])===b.k)throw new Error('Schon abgeholt');
    if(q[2]==='bonus'){if(!QUESTS.filter(x=>x[1]===q[1]&&x[2]!=='bonus').every(x=>a.quests[x[0]]===b.k))throw new Error('Noch nicht geschafft')}
    else if((b.v[q[2]]||0)<q[3])throw new Error('Noch nicht geschafft');
    a.quests[id]=b.k;a.rubys+=q[4];Local.save()},
  async report(p){const a=AW.profile,today=dayKey();
    for(const kind of['daily','weekly','career']){const b=Local.bucket(kind);
      for(const k in p){if(!REPORT_KEYS.includes(k))continue;const v=Math.max(0,Math.min(500,+p[k]||0));b.v[k]=MAX_STATS.includes(k)?Math.max(b.v[k]||0,v):(b.v[k]||0)+Math.min(v,50)}
      if(p.games&&b.v.dl!==today){b.v.dl=today;b.v.days=(b.v.days||0)+1}}
    if(p.games)a.played_day=localDayKey();
    a.games+=Math.min(1,+p.games||0);a.wins+=Math.min(1,+p.wins||0);Local.save()},
  async players(){const a=AW.profile;return[{id:a.id,username:a.username,tag:a.tag,clan_tag:a.clan_tag,wins:a.wins,games:a.games}].concat(lsGet(LP+'fake',[]))},
  async clans(){const a=AW.profile;return a.clan_tag?[{clan_tag:a.clan_tag,wins:a.wins,games:a.games,members:1}]:[]},
  async potd(){const p=AW.profile,b=p&&p.stats&&p.stats.daily,w=b&&b.k===dayKey()?(b.v.wins||0):0;return w>0?{username:p.username,clan_tag:p.clan_tag,wins:w}:null},
  async news(){return lsGet(LP+'news',null)||DEFAULT_NEWS},
  async newsSave(n){const l=await Local.news();const c=l.map(x=>({...x}));if(n.id){const i=c.findIndex(x=>x.id===n.id);if(i>=0)c[i]={...c[i],...n}}else c.unshift({...n,id:'n'+Date.now(),created_at:new Date().toISOString()});lsSet(LP+'news',c)},
  async newsDel(id){lsSet(LP+'news',(await Local.news()).filter(x=>x.id!==id))},
  async adminProfiles(){return[AW.profile]},async adminUpdate(id,p){Object.assign(AW.profile,p);Local.save()},
  async redeem(){throw new Error('Einlöse-Codes brauchen ein Konto')},
  async adminCodes(){return[]},async adminCodeMake(){throw new Error('Nur mit Server-Konto möglich')},async adminCodeOff(){throw new Error('Nur mit Server-Konto möglich')},async adminGrantPlus(){throw new Error('Nur mit Server-Konto möglich')},
  async friends(){return{list:[],incoming:[],outgoing:[]}},
  async friendRequest(){throw new Error('Freunde brauchen einen Server – im Gastmodus nicht möglich')},
  async friendRespond(){throw new Error('Freunde brauchen einen Server – im Gastmodus nicht möglich')},
  async friendRemove(){throw new Error('Freunde brauchen einen Server – im Gastmodus nicht möglich')},
  async lobbies(){const t=Date.now();const l=lsGet(LP+'lobbies',[]).filter(x=>t-x.ts<20000&&x.is_public&&x.status==='open');return l},
  async lobbyCreate(l){const code=rid(6);const row={...l,code,host:'local',host_name:AW.name,status:'open',ts:Date.now(),created_at:new Date().toISOString()};const all=lsGet(LP+'lobbies',[]);all.push(row);lsSet(LP+'lobbies',all);row._hb=setInterval(()=>{const a=lsGet(LP+'lobbies',[]);const r=a.find(x=>x.code===code);if(r){r.ts=Date.now();lsSet(LP+'lobbies',a)}else clearInterval(row._hb)},5000);Local._hb=row._hb;return row},
  async lobbyFind(code){return lsGet(LP+'lobbies',[]).find(x=>x.code===code)||null},
  async lobbyUpdate(code,p){const a=lsGet(LP+'lobbies',[]);const r=a.find(x=>x.code===code);if(r){Object.assign(r,p);lsSet(LP+'lobbies',a)}},
  async lobbyClose(code){clearInterval(Local._hb);lsSet(LP+'lobbies',lsGet(LP+'lobbies',[]).filter(x=>x.code!==code))},
  /* Forum im Gastmodus: liegt nur lokal, damit das Formular trotzdem funktioniert. */
  async forumThreads(){const l=lsGet(LP+'forum',[]);const a=AW.profile||{};
    return l.map(x=>({id:x.id,kind:x.kind,title:x.title,body:x.body,status:x.status,created_at:x.created_at,last_at:(x.posts&&x.posts.length?x.posts[x.posts.length-1].created_at:x.created_at),author_name:a.username||'Gast',author_tag:a.tag||'0000',replies:(x.posts||[]).length,mine:true})).sort((x,y)=>String(y.last_at).localeCompare(String(x.last_at)))},
  async forumOpen(id){const x=lsGet(LP+'forum',[]).find(t=>t.id===id);return x?((x.posts||[]).map(p=>({...p,is_admin:!!p.admin,mine:!p.admin}))):[]},
  async forumSend(k,tt,bb){const l=lsGet(LP+'forum',[]);
    if(l.filter(x=>Date.now()-new Date(x.created_at).getTime()<864e5).length>=8)throw new Error('Zu viele Meldungen – bitte morgen wieder');
    const id='f'+Date.now().toString(36);
    l.unshift({id,kind:k,title:String(tt).slice(0,120),body:String(bb).slice(0,4000),status:'open',created_at:new Date().toISOString(),posts:[]});
    lsSet(LP+'forum',l);return id},
  async forumReply(id,b){const l=lsGet(LP+'forum',[]),x=l.find(t=>t.id===id);if(!x)throw new Error('Beitrag nicht gefunden');
    if(x.status==='closed')throw new Error('Beitrag ist geschlossen');const a=AW.profile||{};
    x.posts=x.posts||[];x.posts.push({id:'p'+Date.now().toString(36),body:String(b).slice(0,2000),created_at:new Date().toISOString(),author_name:a.username||'Gast',author_tag:a.tag||'0000',admin:false});lsSet(LP+'forum',l)},
  async forumClose(id,c){const l=lsGet(LP+'forum',[]),x=l.find(t=>t.id===id);if(!x)return;x.status=c?'closed':'open';lsSet(LP+'forum',l)},
  async forumDel(id){lsSet(LP+'forum',lsGet(LP+'forum',[]).filter(t=>t.id!==id))},
  /* Clans im Gastmodus: eine lokale Liste, damit Suche, Chat und Statistik funktionieren. */
  async clanMy(){const s=clStore(),m=clMine(s);if(!m)return null;const c=s.clans.find(x=>x.id===m.clan_id);if(!c)return null;
    const mem=s.members.filter(x=>x.clan_id===c.id),p=AW.profile||{};
    return{clan:{...c,members:mem.length,wins:p.wins||0,games:p.games||0,week_wins:(p.stats&&p.stats.weekly&&p.stats.weekly.v&&p.stats.weekly.v.wins)||0},role:m.role,muted:!!m.muted}},
  async clanFind(q,mode){const s=clStore(),p=AW.profile||{},Q=String(q||'').toLowerCase();
    return s.clans.filter(c=>(!Q||c.name.toLowerCase().includes(Q)||c.tag.toLowerCase().includes(Q))&&(mode!=='open'||c.is_open)&&(mode!=='closed'||!c.is_open))
      .map(c=>{const mem=s.members.filter(x=>x.clan_id===c.id);return{...c,members:mem.length,wins:p.wins||0,games:p.games||0,week_wins:0,mine:c.owner==='local',joined:mem.some(x=>x.user_id==='local'),pending:s.invites.some(i=>i.clan_id===c.id&&i.user_id==='local'&&i.status==='pending')}})
      .sort((a,b)=>b.wins-a.wins)},
  async clanCreate(c){const s=clStore();if(clMine(s))throw new Error('Du bist schon in einem Clan');
    if((AW.profile.rubys||0)<600)throw new Error('Nicht genug Rubys (600 nötig)');
    const id='c'+Date.now().toString(36);
    s.clans.push({id,name:c.name,tag:c.tag,tag_color:c.color,descr:c.descr||'',logo:c.logo||null,is_open:!!c.open,min_wins:+c.minWins||0,max_members:50,owner:'local',created_at:new Date().toISOString()});
    s.members.push({clan_id:id,user_id:'local',role:'owner',muted:false,joined_at:new Date().toISOString(),last_seen:new Date().toISOString()});
    clSave(s);AW.profile.rubys-=600;AW.profile.clan_id=id;AW.profile.clan_tag=c.tag;Local.save();return id},
  async clanUpdate(c){const s=clStore(),m=clMine(s);if(!m)throw new Error('Du bist in keinem Clan');const cl=s.clans.find(x=>x.id===m.clan_id);if(!cl)throw new Error('Clan nicht gefunden');
    Object.assign(cl,{name:c.name,tag_color:c.color,descr:c.descr||'',logo:c.logo||null,is_open:!!c.open,min_wins:+c.minWins||0});clSave(s)},
  async clanMembers(){const s=clStore(),m=clMine(s);if(!m)return[];const p=AW.profile||{};
    return s.members.filter(x=>x.clan_id===m.clan_id).map(x=>({user_id:x.user_id,username:p.username||'Gast',tag:p.tag||'0000',avatar:p.avatar||null,role:x.role,muted:!!x.muted,wins:p.wins||0,games:p.games||0,joined_at:x.joined_at,last_seen:new Date().toISOString()}))},
  async clanChat(){const s=clStore(),m=clMine(s);return m?s.chat.filter(x=>x.clan_id===m.clan_id):[]},
  async clanSay(b){const s=clStore(),m=clMine(s);if(!m)throw new Error('Du bist in keinem Clan');if(m.muted)throw new Error('Du bist stummgeschaltet');
    s.chat.push({id:'m'+Date.now().toString(36),clan_id:m.clan_id,user_id:'local',username:(AW.profile||{}).username||'Gast',tag:(AW.profile||{}).tag||'0000',body:String(b).slice(0,500),created_at:new Date().toISOString(),role:m.role});
    if(s.chat.length>300)s.chat=s.chat.slice(-300);clSave(s)},
  async clanJoin(id){const s=clStore();if(clMine(s))throw new Error('Du bist schon in einem Clan');const c=s.clans.find(x=>x.id===id);if(!c)throw new Error('Clan nicht gefunden');
    if(!c.is_open)throw new Error('Clan ist geschlossen – schick eine Anfrage');
    if((AW.profile.wins||0)<c.min_wins)throw new Error(`Noch ${c.min_wins-(AW.profile.wins||0)} Siege nötig`);
    s.members.push({clan_id:id,user_id:'local',role:'member',muted:false,joined_at:new Date().toISOString(),last_seen:new Date().toISOString()});
    s.invites=s.invites.filter(i=>!(i.clan_id===id&&i.user_id==='local'));clSave(s);AW.profile.clan_id=id;AW.profile.clan_tag=c.tag;Local.save()},
  async clanApply(id){const s=clStore();if(clMine(s))throw new Error('Du bist schon in einem Clan');const c=s.clans.find(x=>x.id===id);if(!c)throw new Error('Clan nicht gefunden');
    if(c.is_open)return Local.clanJoin(id);
    if(!s.invites.some(i=>i.clan_id===id&&i.user_id==='local'&&i.status==='pending'))s.invites.push({id:'i'+Date.now().toString(36),clan_id:id,user_id:'local',kind:'apply',status:'pending',by:'local',created_at:new Date().toISOString()});
    clSave(s)},
  async clanInvite(){throw new Error('Einladungen brauchen einen Server – im Gastmodus nicht möglich')},
  async clanInvites(){const s=clStore(),m=clMine(s);
    return s.invites.filter(i=>i.status==='pending'&&(i.user_id==='local'||(m&&i.clan_id===m.clan_id))).map(i=>{const c=s.clans.find(x=>x.id===i.clan_id)||{};return{id:i.id,kind:i.kind,clan_id:i.clan_id,clan_name:c.name||'',clan_tag:c.tag||'',tag_color:c.tag_color||'#ffd166',username:clName(),tag:(AW.profile||{}).tag||'0000',created_at:i.created_at,outgoing:i.user_id!=='local'}})},
  async clanRespond(id,acc){const s=clStore(),i=s.invites.find(x=>x.id===id&&x.status==='pending');if(!i)throw new Error('Einladung nicht gefunden');
    if(i.kind==='invite'&&acc)await Local.clanJoin(i.clan_id);
    i.status=acc?'accepted':'declined';clSave(s)},
  async clanAct(){throw new Error('Nur mit Server-Konto möglich')},
  async clanLeave(){const s=clStore(),m=clMine(s);if(!m)throw new Error('Du bist in keinem Clan');
    s.members=s.members.filter(x=>x.user_id!=='local');
    if(m.role==='owner'&&!s.members.some(x=>x.clan_id===m.clan_id))s.clans=s.clans.filter(x=>x.id!==m.clan_id);
    clSave(s);AW.profile.clan_id=null;AW.profile.clan_tag='';Local.save()},
  async clanStats(){const s=clStore(),m=clMine(s);if(!m)return null;const c=s.clans.find(x=>x.id===m.clan_id)||{},p=AW.profile||{};
    const mem=s.members.filter(x=>x.clan_id===m.clan_id);
    return{clan:{...c,members:mem.length,wins:p.wins||0,games:p.games||0,week_wins:0},rank:1,best:[{username:p.username||'Gast',tag:p.tag||'0000',wins:p.wins||0,week:(p.stats&&p.stats.weekly&&p.stats.weekly.v&&p.stats.weekly.v.wins)||0}]}},
  async clanTouch(){},
  channel(code,h){
    const bc=new BroadcastChannel('aw-lobby-'+code),me={id:AW.user.id+'-'+Math.random().toString(36).slice(2,6),pid:PID,name:AW.name,clan:AW.profile.clan_tag||''};
    const peers=new Map([[me.id,{...me,t:Date.now()}]]);
    const flush=()=>{const t=Date.now();for(const[k,v]of peers)if(t-v.t>6000)peers.delete(k);h.presence([...peers.values()])};
    const ann=()=>bc.postMessage({k:'p',p:me});
    bc.onmessage=e=>{const d=e.data;if(d.k==='p'){const isNew=!peers.has(d.p.id);peers.set(d.p.id,{...d.p,t:Date.now()});if(isNew)ann();flush()}else if(d.k==='m')h.msg(d.m)};
    ann();const iv=setInterval(()=>{peers.get(me.id).t=Date.now();ann();flush()},2000);setTimeout(flush,50);
    return{send:m=>{bc.postMessage({k:'m',m});setTimeout(()=>h.msg(m),0)},leave:()=>{clearInterval(iv);bc.close()}};
  }
};
const DEFAULT_NEWS=[
  {id:'d62',version:'v52',title:'Daily Streak: größere Belohnungen und ein Schutz pro Monat',body:'Die Daily Streak belohnt längere Serien jetzt deutlich mehr: Die Rubys steigen mit jedem Tag, und die Meilensteine Tag 7, 14, 30 und 100 geben große Belohnungen mit AntWars +. Neu ist die Fortschrittsleiste zum nächsten Meilenstein mit den restlichen Tagen. Ein Wochenband zeigt die ganze Woche: vergangene Tage mit Haken, heute hervorgehoben, kommende Tage blass. Einmal pro Monat kannst du einen einzelnen verpassten Tag wiederherstellen – der Knopf steht sichtbar im Streak-Fenster. Beim Abholen zählt die Belohnung sichtbar hoch, ein kurzer Ton spielt, erst danach kommt der nächste Tag. Wer schon abgeholt hat, sieht einen Countdown bis zum nächsten Tag. Alles passt ohne Scrollen aufs Handy, und doppeltes Abholen in zwei Tabs verhindert der Server.',created_at:'2026-12-11T12:00:00Z'},
  {id:'d61',version:'v51',title:'Daily Streak: erst spielen, dann abholen',body:'Die Daily Streak zählt jetzt nur noch, wenn du an dem Tag wirklich eine Partie gespielt hast: Erst nach einem Spiel lässt sich die Tagesbelohnung abholen, und ohne Partie bleibt die Flamme stehen. Der Bildschirm ist neu gestaltet – große Flamme, Tageszahl, Wochenleiste mit Haken und die sieben Belohnungen. Das Hauptmenü ist neu sortiert: Daily Streak, Shop, Inventar, Erfolge, Freunde, Clan, Ranking.',created_at:'2026-12-08T20:00:00Z'},
  {id:'d60',version:'v50',title:'Daily Streak klarer und aufgeräumt',body:'Die Daily Streak ist aufgeräumt: eine große Flamme, eine klare Orange-Farbe und eine ruhige Wochen- und Belohnungsreihe statt vieler Kästen. Der Abholknopf ist größer und sitzt fest im Panel, heute und erledigte Tage sind auf einen Blick zu unterscheiden. Sonst bleibt alles wie gewohnt.',created_at:'2026-12-08T19:00:00Z'},
  {id:'d59',version:'v49',title:'Daily Streak: jeden Tag eine Flamme mehr',body:'Neu ist die Daily Streak mit eigenem Knopf im Hauptmenü: eine Flamme zeigt deine Serie, ein kleiner Punkt meldet sich, wenn die Belohnung für heute offen ist. Jeden Tag abholen – Tag 1 beginnt mit 20 Rubys, Tag 7 bringt 200 Rubys und 3 Tage AntWars +. Die Wochenleiste zeigt Mo bis So: erledigte Tage leuchten grün, heute pulsiert orange. Ein verpasster Tag setzt die Serie auf 1 zurück, bereits abgeholte Belohnungen bleiben. Die Serie zählt pro Kalendertag in deiner Zeitzone und wird pro Konto gespeichert. Die alte Serie bei den Quests ist komplett entfernt – sie lebt jetzt nur noch im Daily-Streak-Bereich.',created_at:'2026-12-08T18:00:00Z'},
  {id:'d58',version:'v48',title:'AntWars + jetzt ohne Werbung',body:'AntWars + schaltet ab jetzt auch die Werbung ab. Mit Plus siehst du weder die Werbefläche am rechten Rand noch die Leiste am Handy – das Spiel und alle Menüs nutzen den ganzen Bildschirm. Der Vorteil steht jetzt auch bei den Plus-Vorteilen im Shop. Sonst ist nichts neu.',created_at:'2026-12-08T17:00:00Z'},
  {id:'d57',version:'v47',title:'Shop und Menüs im neuen Bild-Stil',body:'Der Shop sieht jetzt aus wie in der Vorlage: eine mittige, durchscheinende Glasfläche über der unscharfen Karte, oben Zurück-Pfeil, Titel, der Umschalter Kosmetik / AntWars + und dein Guthaben. Darunter liegen die Reiter für Hüte, Kronen, Muster, Schiffe, Gebäude, Händler, Wege und Flaggen, darunter die Stufen als Chips mit Farbpunkt. Die Karten haben kräftigere Stufenfarben, ein größeres Vorschaufenster und den Preis als farbige Taste; „Am beliebtesten“ sitzt als grünes Band auf der Karte. Alle Kosmetik-Arten zeigen beim Öffnen eine große Spielszene: Schiffe auf See mit Küste, Hüte auf einer Ameise im Hügel, Kronen über der Hauptstadt, Muster auf eigenem Gebiet mit Grenze, Gebäude an der Stadt, Händler und Wege auf der Straße sowie Flaggen an Stadt und Kolonie. Bei Schiffen schaltest du zwischen Boot, Kriegsschiff und Handelsschiff um, die Szene wechselt mit. Alle Menüflächen sind jetzt mittig zentriert und stärker durchsichtig, das Hauptmenü steht ebenfalls in der Mitte.',created_at:'2026-12-08T12:00:00Z'},
  {id:'d56',version:'v46',title:'Kolonie aufgeräumt: schönere Kammern und Ameisen',body:'Die Kolonie ist gründlich überarbeitet. Pilzgarten, Brutkammer und Wächterhalle sind weg – ihre Werte stecken jetzt in Kaserne, Eierkammer und Pilzfarm, und das Dock zeigt nur noch die Räume, die du wirklich baust. Die Tiefkammer kostet jetzt 36 Erde und 104 Blätter. Alle Kammern sind neu gezeichnet: warmes Deckenlicht, Erdsaum und echte Einrichtung – Pilzbeet, Blatthaufen, Vorratsregal, Schlafnest, Eiernest, Waffenständer, Lehmgrube mit Wasserbecken, Thron der Königin, Werkbank mit Amboss und Steinkammer mit Eisentür. Die Ameisen haben neue Körper mit glänzendem Panzer, sechs zweigliedrigen Beinen, tastenden Fühlern und Zangen; sie sind heller und dadurch auf dem dunklen Kammerboden deutlich besser zu erkennen. Boden und Gänge wirken mit Erdklümpchen, Lichtkanten, Adern und Kieseln lebendiger, und die Karten im Dock zeigen die echte Kammergrafik statt einer eigenen Mini-Zeichnung. Auf der Weltkarte aktualisieren sich Material, Blätter, Truppen und die Senden-Leiste jetzt laufend.',created_at:'2026-12-05T21:20:00Z'},
  {id:'d54',version:'v44',title:'Kolonie neu, Tages-Serie, Plus-Rabatt und ein leichteres Spiel',body:'Die Kolonie ist neu gestaltet: sechs zusätzliche Räume (Pilzgarten, Brutkammer, Wächterhalle, Werkstatt, Tiefkammer) mit eigener Pixelgrafik, acht Upgrades mit je fünf Stufen – auch für Pilzzucht, Bauzeit und Marschtempo. Die Ressourcensymbole für Blätter, Pilze, Erde und Wasser sind neu gezeichnet, die Ameisenkarten zeigen mehr Details. Wasserträgerinnen sind jetzt eine eigene Gruppe wie die Pilzzüchterinnen: zwei je Lehmgrube, mit Plus und Minus einstellbar, und sie stehen vor den Soldaten. Die Fahndungsstufe zeigt jede Stufe sofort an und sinkt deutlich langsamer. Auf der Weltkarte halten Gebäude Abstand zueinander (Außenposten höchstens fünf je Gebiet, Häfen höchstens zwei), Kriegsschiffe hängen am Gebiet statt am Hafen, Gebäude sind kleiner, und mit dem Land verbundene eigene Gebiete teilen sich ihre Truppen wie ein einziges Reich. AntWars + gibt 20 % Rabatt auf alle normalen Kosmetikstücke. Neu ist die Tages-Serie: jeden Tag abholen, der siebte Tag schenkt 3 Tage AntWars +. Dazu läuft das Spiel viel leichter – besuchte Kolonien geben ihre Grafik wieder frei, die Wegefläche wird wiederverwendet statt neu erzeugt.',created_at:'2026-12-01T16:00:00Z'},
  {id:'d53',version:'v43',title:'Erfolge: großer Abholen-Knopf über das ganze Feld',body:'Belohnungen holst du auf der Erfolge-Seite wieder mit einer großen orangen Taste ab, die das ganze Feld füllt – in den Tages- und Wochenquests genauso wie in den Karriere-Karten. Der Knopf glänzt wie in der Vorlage, poppt beim Drücken auf, und die Rubys fliegen danach zu deiner Anzeige.',created_at:'2026-12-01T12:00:00Z'},
  {id:'d52',version:'v42',title:'Rubys fliegen zur Anzeige, Löschen nur mit Halten',body:'Belohnungen aus Quests sind jetzt sichtbar: Beim Abholen poppt der Knopf mit einem goldenen Ring, und die Rubys gleiten von dort zu deiner Rubys-Anzeige – im Shop genauso beim Kauf. Löschen passiert nicht mehr aus Versehen: „Clan verlassen“, „Entfernen“ bei Mitgliedern und „Profilbild entfernen“ musst du kurz gedrückt halten, bis sich der Knopf rot füllt; beim Profilbild kannst du es danach noch rückgängig machen. Deutschland und Costa Rica bleiben ultimativ, sind aber wieder mit Rubys kaufbar und gehören nicht mehr zu AntWars +.',created_at:'2026-12-01T10:00:00Z'},
  {id:'d51',version:'v41',title:'Anmeldung mit GitHub und Discord repariert',body:'Wenn dein GitHub- oder Discord-Konto schon mit einem Spielkonto verknüpft war, kamst du nach dem Autorisieren zurück, ohne angemeldet zu sein. Jetzt wirst du in diesem Fall automatisch in dein bestehendes Konto eingeloggt, und bei anderen Fehlern erscheint eine Meldung statt Stille.',created_at:'2026-11-30T08:30:00Z'},
  {id:'d50',version:'v40',title:'Bauen per Touch zuverlässig',body:'Auf Tablet und Handy baust du in der Kolonie jetzt zuverlässig: Ein Tipp baut den gewählten Raum direkt beim Loslassen, auch wenn der Finger etwas wackelt oder du länger drückst. Vorher blieb der Tipp dann manchmal ohne Wirkung. Ziehen über mehrere Zellen baut weiter mehrere Räume.',created_at:'2026-11-30T08:00:00Z'},
  {id:'d49',version:'v39',title:'Gegner bauen Häfen – mehr Handelsschiffe',body:'Die Gegner bauen jetzt Häfen an ihren Küsten, bis zu zwei je Küstengebiet. Dadurch fahren Handelsschiffe nicht mehr nur zwischen deinen eigenen Häfen, sondern auch zwischen den Häfen der anderen Reiche – die See ist deutlich belebter. Deine eigenen Häfen, Schiffe und Handelswege funktionieren unverändert.',created_at:'2026-11-29T18:40:00Z'},
  {id:'d48',version:'v38',title:'Mehrere Räume mit Linksklick ziehen',body:'Im Reiter Räume der Kolonie baust du mehrere Räume jetzt mit der linken Maustaste: Klick halten, über die Zellen ziehen und loslassen – jeder passende Platz wird gebaut. Ein normaler Linksklick baut weiter nur einen Raum, Rechtsklick bricht den Baumodus ab. Auf dem Handy malt der Finger genauso, statt die Kamera zu verschieben.',created_at:'2026-11-29T18:00:00Z'},
  {id:'d47',version:'v37',title:'Außenposten stärken den Angriff, Handel mit allen Spielern',body:'Außenposten helfen jetzt auch beim Angriff: Jeder Außenposten im Startgebiet gibt deinen Soldaten 20 Prozent mehr Angriffskraft, bis zu drei zählen – so wie bei der Verteidigung. Händler und Handelsschiffe fahren jetzt auch zwischen den Gebieten und Häfen der anderen Spieler, ihre Wege sind also genauso belebt wie deine. Der Schwierigkeitsregler im Hauptmenü leuchtet in der Akzentfarbe, und die Stufe steht immer in weißer Schrift.',created_at:'2026-11-29T17:05:00Z'},
  {id:'d46',version:'v36',title:'Wege laufen ins Gegnerland weiter',body:'Die Wege zum Gegner brechen nicht mehr an der Grenze ab: Hinter der Grenze laufen sie im Standard-Weg des Gegners in dessen Farbe weiter – quer durch sein Land bis zu seiner Hauptstadt.',created_at:'2026-11-29T16:10:00Z'},
  {id:'d45',version:'v35',title:'Ranglisten und Lobby-Codes abgesichert',body:'Die Ranglisten lassen sich nur noch mit einem Konto lesen – wer ohne Konto spielt, merkt davon nichts. Lobby-Codes werden jetzt aus einer sicheren Zufallsquelle erzeugt und sind damit nicht mehr vorhersagbar.',created_at:'2026-11-29T15:05:00Z'},
  {id:'d44',version:'v34',title:'Gegner greifen wieder an, Wege bis zur Grenze, Händler mit Ware',body:'Die gegnerischen Kolonien erzeugen wieder Truppen: Ihre Hauptstädte füllen sich langsam, sie bauen Außenposten und Wälle und greifen neutrales Land und dich an. Deine Wege laufen jetzt auch zum nächsten Gegner – bis zur Grenze in deiner Weg-Textur, auf der anderen Seite als Feldweg. Händler bringen eine ganze Ladung Erde oder Blätter mit, und die Menge steht als Zahl über dem Gebäude, an dem sie abgeladen haben.',created_at:'2026-11-29T14:20:00Z'},
  {id:'d43',version:'v33',title:'Uhr und Schutzzeit laufen ständig weiter',body:'Spielzeit und Schutzzeit oben rechts tickten bisher nur, wenn du auf der Weltkarte etwas angeklickt hast – in der Kolonie standen sie still. Jetzt laufen beide in Kolonie und Weltkarte gleichmäßig im Sekundentakt mit, und die Schutz-Pille verschwindet pünktlich, wenn die Schutzzeit vorbei ist.',created_at:'2026-11-29T13:05:00Z'},
  {id:'d42',version:'v32',title:'Quest-Belohnungen holst du selbst ab',body:'Erledigte Quests werden nicht mehr automatisch gutgeschrieben: In der Erfolge-Liste steht bei jeder geschafften Tages-, Wochen- und Karriere-Quest ein Knopf „Abholen“. Erst wenn du ihn drückst, landen die Rubys auf deinem Konto – die Meldung dazu erscheint oben rechts in der Ecke statt in der Bildmitte und verschwindet nach fünf Sekunden oder per Klick.',created_at:'2026-11-29T12:10:00Z'},
  {id:'d41',version:'v31',title:'Neuer Schwierigkeits-Regler im Hauptmenü',body:'Der Schwierigkeitsregler im Hauptmenü ist neu: ein farbiger Verlauf von Grün über Türkis und Blau bis Violett, kleine Punkte als Marken und ein weißer Griff, der in der Farbe der aktuellen Stufe leuchtet. Der Griff rastet magnetisch ein – er zieht in die Nähe einer Stufe und springt beim Loslassen sauber hinein. Die Stufe steht im Regler selbst: links dunkel auf dem Verlauf, rechts hell auf der dunklen Fläche. Ziehen mit Maus oder Finger, Pfeiltasten und Pos1/Ende funktionieren.',created_at:'2026-11-29T11:20:00Z'},
  {id:'d40',version:'v30',title:'Hauptstädte erzeugen keine Ameisen mehr, Shop-Vorschauen sofort da',body:'Deine Hauptstadt erzeugt keine Ameisen mehr von selbst – sie ist jetzt Verteidigung und Verwaltung. Jedes andere eigene Gebiet legt genau eine Ameise pro Spielminute an; Außenposten heben weiterhin das Limit. Dazu ist der Shop-Fehler behoben: Hüte, Kronen, Schiffe und Gebäude erscheinen in der Vorschau, sobald ihr Bild geladen ist, ohne dass du die Seite neu laden musst.',created_at:'2026-11-29T10:30:00Z'},
  {id:'d39',version:'v29',title:'Deutschland und Costa Rica sind jetzt ultimativ, dazu mehr Sicherheit',body:'Die Flaggen Deutschland und Costa Rica sind jetzt ultimativ: Du bekommst sie mit AntWars +, im Shop kaufen kannst du sie nicht mehr. Wer sie schon besitzt, behält sie. Außerdem haben wir die Sicherheit verbessert: Spielernamen werden im Spiel überall sicher angezeigt, Eingaben und Einlöse-Codes sind besser gegen Missbrauch geschützt, und die Seite lädt nur noch Inhalte von vertrauenswürdigen Quellen.',created_at:'2026-11-29T09:30:00Z'},
  {id:'d38',version:'v28',title:'Neue Flagge Costa Rica und Suche bei den Flaggen',body:'Neu bei den Weltflaggen: Costa Rica. Außerdem gibt es bei den Reitern Weltflaggen und Ameisenflaggen im Shop und im Inventar ein Suchfeld: Tippe einen Teil des Namens, und nur die passenden Flaggen bleiben sichtbar.',created_at:'2026-11-28T18:20:00Z'},
  {id:'d37',version:'v27',title:'Gegner-Hauptstädte erzeugen keine Truppen mehr',body:'Die Truppen-Erzeugung der Gegner ist gedrosselt: Gegnerische Hauptstädte erzeugen keine neuen Soldaten mehr, und kleine Gegner-Städte erzeugen nur noch einen Bruchteil von dem, was deine Städte schaffen. Gegner wachsen dadurch vor allem durch Eroberungen und nicht mehr durch Nachschub. Die Schwierigkeit bestimmt weiter das Tempo: Leicht 70 Prozent, Normal 100 Prozent, Schwer 130 Prozent der (kleinen) Rate. Deine eigene Truppenerzeugung bleibt unverändert.',created_at:'2026-11-28T18:10:00Z'},
  {id:'d36',version:'v26',title:'Gegner-Städte erzeugen jetzt Truppen wie deine',body:'Gegner-Städte erzeugen jetzt Truppen nach derselben Formel wie deine: Je größer das Gebiet und je mehr Außenposten, desto schneller wachsen die Soldaten – nicht mehr nur ein fester Wert für Hauptstadt und Städte. Die Schwierigkeit bestimmt das Tempo: Leicht 70 Prozent, Normal genauso schnell wie du, Schwer 130 Prozent. Damit bist du auf Normal nicht mehr im Vorteil, wenn du viele Gebiete hältst, und Gegner mit großem Reich werden spürbar stärker.',created_at:'2026-11-28T17:00:00Z'},
  {id:'d35',version:'v24',title:'Profile anderer Spieler, Handelsschiffe und neue Schiffs-Kosmetik',body:'Du kannst jetzt die Profile anderer Spieler ansehen: In der Bestenliste öffnet ein Klick auf einen Namen sein Profil mit Siegen, Spielen, Siegquote, Statistik und Kosmetik – ohne Bearbeiten-Knöpfe. Spieler des Tages steht mittig in der Kopfzeile. Das Spiel friert beim schnellen Wechsel zwischen Kolonie und Weltkarte nicht mehr ein: Die Zeichenfläche wird nur noch bei echter Größenänderung neu vermessen. Die Vorschauen im Shop zeigen jedes Stück so, wie es im Spiel aussieht: Schiffe auf Wasser, Muster auf Land, Hüte und Kronen über der Kolonie. Neu sind Kriegsschiff- und Handelsschiff-Kosmetik: Wer ein Schiff kauft, bekommt dieselbe Optik auch für sein Kriegsschiff und seine Handelsschiffe dazu. Handelsschiffe fahren jetzt von Hafen zu Hafen und bringen dabei Erde und Blätter ein. Alle Gebäude auf der Weltkarte sind etwas kleiner, damit mehr aufs Bild passt. Die FPS-Anzeige leuchtet in der Akzentfarbe. Das Profil zeigt deutlich mehr Statistik: Eroberungen, Gebäude, versenkte Schiffe, Bündnisse, Funde, Spielzeit, Tage, Serie, größtes Reich und Bestpunkte. AntWars + verspricht keinen Clan-Tag mehr – der gehört zu den Clans, nicht zur Mitgliedschaft –, und die goldenen Plus-Stücke sind jetzt eigenständig gestaltet, damit sie nicht wie die normalen goldigen Kosmetikstücke aussehen.',created_at:'2026-11-28T16:00:00Z'},
  {id:'d34',version:'v23',title:'AntWars +, Stufen im Shop, freies Bauen und schnelle Kolonie',body:'AntWars + ist da: für 900 Rubys im Monat bekommst du 16 exklusive Kosmetikstücke (zwei je Art), ein + vor dem Namen und den Clan-Tag hinter dem Namen. Die Kosmetik liegt im Shop im neuen Reiter „AntWars +“. Alle Kosmetik ist jetzt in Stufen sortiert – Gewöhnlich, Selten, Episch, Legendär, Mythisch – und die beliebtesten Stücke tragen ein Band. Der Shop ist neu: große Karten mit Stufenfarbe, ein Filter über den Stufen und eine Detailansicht mit großem Vorschaufenster und Preis. Fehlen Rubys, führt ein Knopf direkt zu den Quests. Das Inventar hat zwei Reiter: eigene Kosmetik und AntWars +, dazu „Mehr im Shop“ und einen Shop-Knopf. Bauen ohne Limit: Außenposten, Verteidigungswälle und Häfen stehen jetzt so oft in einem Gebiet, wie du willst und bezahlen kannst. Auch kleine Städte erzeugen langsam Ameisen. Wege laufen eckig über das Raster und treffen sich an Kreuzungen – keine Bögen mehr. Die Ameisenflaggen sind neu gezeichnet, die Kolonie läuft mit vielen Bauten flüssig, und im Spiel sind die Ränder links und rechts weg.' ,created_at:'2026-11-28T09:00:00Z'},
  {id:'d33',version:'v22',title:'Kein Einfrieren, markierte Räume, Bestenliste an der Kopfzeile',body:'Das Spiel friert nicht mehr ein: Ein Fehler in einem einzelnen Bild wird abgefangen, Simulation und Anzeige laufen weiter. Beim Bauen ist der gewählte Raum im Dock jetzt deutlich markiert – goldener Rahmen, helle Fläche und ein Häkchen. Die Bestenliste klappt man über ihre eigene Kopfzeile ein und aus; der kleine Knopf darüber ist weg, und eingeklappt bleibt die Kopfzeile sichtbar.',created_at:'2026-11-27T19:30:00Z'},
  {id:'d32',version:'v21.20',title:'Kartenvorschau ohne Ränder',body:'Im Hauptmenü füllt die Kartenvorschau jetzt die ganze Fläche: Links und rechts läuft das Meer im gleichen Zellenraster weiter, statt unscharfer Balken. Es ist kein Rand und keine Kante mehr an der Karte zu sehen, egal wie breit das Fenster ist.',created_at:'2026-11-27T18:40:00Z'},
  {id:'d31',version:'v21.19',title:'Mehr Wasser: Karten sind jetzt Inseln',body:'Die Karten haben deutlich mehr Meer: Das Land nimmt nur noch etwa ein Drittel der Fläche ein (vorher gut 40 Prozent) und endet mit Abstand vor dem Kartenrand. Dadurch liegt der ganze Kontinent als Insel mit Küste ringsum im Wasser, Seen und Flüsse bleiben. Die Zahl der Gebiete bleibt bei rund 20, bei Unlimited bei rund 70.',created_at:'2026-11-27T18:00:00Z'},
  {id:'d30',version:'v21.18',title:'Ganze Karte im Menü, Chaos und Unlimited schneller',body:'Die Kartenvorschau im Hauptmenü zeigt jetzt die ganze Karte statt nur eines Ausschnitts: Das Bild ist höher, die ganze Karte ist vollständig zu sehen und die Ränder füllt dasselbe Kartenbild unscharf auf. Außerdem laufen Chaos mit Tempo 4x und Unlimited mit Tempo 3,5x.',created_at:'2026-11-27T17:00:00Z'},
  {id:'d29',version:'v21.17',title:'Menü wieder links, Profil bleibt in der Ecke',body:'Die Menüleiste mit Erfolge, Shop, Inventar, Freunde, Clan, Ranking und Einstellungen sitzt wieder links am Rand und reicht über die volle Höhe – mit Symbol und Beschriftung. Dadurch steht das Hauptmenü wieder mittig auf dem Bildschirm. Oben rechts in der Ecke bleiben News, Forum und Profil.',created_at:'2026-11-27T16:00:00Z'},
  {id:'d28',version:'v21.16',title:'Profil, News und Forum ganz in der Ecke',body:'Die Knöpfe für News, Forum und Profil sitzen jetzt wirklich in der rechten oberen Ecke des Fensters: Die Kopfzeile reicht bis zum rechten Rand, die Werbefläche bleibt darunter frei. Am Hauptmenü selbst ändert sich nichts – Karte, Modi und die vier Aktionsknöpfe bleiben, wo sie sind.',created_at:'2026-11-27T12:00:00Z'},
  {id:'d27',version:'v21.15',title:'Kompaktes Hauptmenü mit Kartenbild und neue Gegner-Stärke',body:'Das Hauptmenü ist aufgeräumt: Oben sitzt eine kleinere Karte mit unverwaschenem Kartenbild, darunter stehen die vier Modi in einer Reihe – in derselben Größe wie die vier Knöpfe darunter. Die Ameisenart wählst du nicht mehr im Menü, sondern direkt beim Startgebiet: Die Wahl erscheint oben in der Leiste „Wähle dein Startgebiet“. Das Menü liegt jetzt oben rechts in der Ecke, der doppelte Profil-Knopf ist weg (dein Profil erreichst du oben rechts). Der Hintergrund bleibt fest stehen, er wechselt nicht mehr mit jeder neuen Karte. Knöpfe leuchten beim Überfahren in der Akzentfarbe auf. Gegner starten mit nur einem Gebiet und deutlich weniger Truppen: Leicht 75 %, Normal 100 %, Schwer 135 % deiner Starttruppen. Die Angriffs-Leiste auf der Weltkarte trägt jetzt ein Schwert.',created_at:'2026-11-27T10:00:00Z'},
  {id:'d26',version:'v21.13',title:'Vollbild, neue Kolonie und freies Bauen',body:'Das Spiel nutzt jetzt den ganzen Bildschirm: Kopfzeile und Werbung verschwinden im Spiel, die Kolonie und die Weltkarte füllen die Fläche, und das Dock schwebt als Glasleiste über der Szene. Die Werbefläche rechts schwebt als Glasplatte über dem Hintergrund, ohne dunklen Rand dahinter, und die ganze Oberfläche ist durchgängig aus flüssigem Glas. Die Kolonie ist neu gezeichnet: Himmel mit Dithering und Wolken, Wald am Horizont, Erdrillen und Kiesel am Hügel, aufgewertete Tunnel und Kammern, größere Kartenbilder im Dock – und einzelne Ameisen sind deutlich kleiner. Ameisen drehen sich jetzt in jede Richtung mit, auch an Ecken. Außenposten baust du frei: bis zu drei je Gebiet, die Stelle wählst du per Klick, auch ohne vorher das Gebiet auszuwählen. Verteidigungslinien sind entfernt. Quests schreibst du nicht mehr ab – sie gelten automatisch als geschafft und zeigen nur noch eine Animation. Die Bestenliste sitzt oben links, unten links stehen FPS und die Schutzzeit. Clans können wieder Logos hochladen. Die Ameisenart wählst du über Karten mit Pixel-Vorschau und Werten, und der Menühintergrund zeigt keine schwarzen Linien mehr.',created_at:'2026-11-26T18:30:00Z'},
  {id:'d25',version:'v21.12',title:'Rubys fliegen zur Anzeige',body:'Beim Abholen einer Quest lösen sich die Rubys aus dem Abholen-Knopf und fliegen in einer kleinen Animation quer über den Bildschirm zur Rubys-Anzeige, die beim Ankommen kurz aufpoppt – bei Tages-, Wochen- und Karriere-Quests gleichermaßen. Im Shop funktioniert es genauso: Nach dem Kauf fliegt das gekaufte Symbol zur Anzeige. Die Karriere-Karten sind außerdem aufgeräumt: Die nummerierten Stufen 1 bis 5 sind weg, „Stufe 4 von 5“, der Prozentwert, der Fortschritt und der Abholen-Bereich bleiben.',created_at:'2026-11-26T13:00:00Z'},
  {id:'d24',version:'v21.11',title:'Polierte Oberfläche: 404-Seite, Ladeanimation und Handy-Menü',body:'Wer eine falsche Adresse aufruft, landet jetzt auf einer eigenen 404-Seite mit Ameisenrennen und einem Weg zurück ins Spiel. Beim Laden und beim Aufbau einer Kolonie läuft eine eigene Ladeanimation. Der Cookie-Hinweis ist auf das Nötigste geschrumpft – Akzeptieren, nur Nötiges oder Einstellungen – und lässt sich in den Einstellungen jederzeit wieder öffnen. Auf dem Handy klappt ein Menüknopf die Navigation als Schublade mit Beschriftungen auf, und eine neue Steuerleiste bietet Ansicht wechseln, Tunnelansicht und Zoom ohne Tastatur. Oben zeigt ein schmaler Balken den Scroll-Fortschritt, und im Anmeldeformular lässt sich das Passwort per Auge ein- und ausblenden.',created_at:'2026-11-26T10:00:00Z'},
  {id:'d23',version:'v21.10',title:'Mehr Platz für den neuesten Release',body:'Der neueste News-Eintrag nimmt sich jetzt deutlich mehr Raum: größere Überschrift, größerer Fließtext mit mehr Zeilenabstand, eine größere Initiale und großzügiger Innenabstand. Dadurch wirkt der aktuelle Release wie eine eigene Seite und läuft weiter nach unten aus, statt gedrängt über den älteren Einträgen zu stehen.',created_at:'2026-11-25T21:05:00Z'},
  {id:'d22',version:'v21.9',title:'News wieder ganz aufgeklappt',body:'Der neueste News-Eintrag wird jetzt vollständig angezeigt. Bisher stauchte der Menü-Bereich seinen Inhalt auf die Bildschirmhöhe zusammen, deshalb brach der Text am unteren Rand ab, ohne dass man weiterscrollen konnte. Jetzt behalten News, Panels und Listen ihre volle Höhe und der Bereich scrollt – es gibt kein Größenlimit mehr.',created_at:'2026-11-25T20:20:00Z'},
  {id:'d21',version:'v21.8',title:'Weniger Quests, Schwierigkeits-Regler und große News',body:'Die täglichen und wöchentlichen Quests sind aufgeräumt: fünf Aufgaben pro Tag und vier pro Woche, der Bonus zählt genau diese. Auf der Karriere-Karte ist der Abholen-Bereich jetzt immer groß, auch wenn die Stufe noch läuft. Im Hauptmenü regelt ein Schieberegler die Schwierigkeit von Leicht bis Schwer – wie viele Gegner mitspielen, gibt der Modus vor. Die Modus-Karten tragen nur noch Name und Tempo, und der neueste News-Eintrag öffnet sich groß mit eigener Schrift. Im Shop ist der lange Erklärungstext weg.',created_at:'2026-11-25T18:40:00Z'},
  {id:'d20',version:'v21.7',title:'Große Abholen-Taste, Clan-Logos und neues Menü',body:'Die Erfolge haben jetzt den großen Abholen-Knopf: Sobald eine Stufe geschafft ist, füllt die orange Taste die ganze Karte – wie im Vorbild. Clans bekommen ein eigenes Logo: Bild wählen (nur PNG, JPG oder WebP, höchstens 4 MB), es wird quadratisch zugeschnitten und erscheint als Wappen in Clan-Karte, Chat, Statistik, Suche und Einladungen. Im Hauptmenü gibt es einen Schieberegler für die Anzahl der Gegner (1 bis 12) und die Modi sind jetzt Karten mit Namen, Tempo und Beschreibung. Die Werbefläche ist an den Glas-Hintergrund angepasst, und die Menüknöpfe stehen etwas höher, näher zur Mitte – zentriert ist nichts.',created_at:'2026-11-25T16:30:00Z'},
  {id:'d19',version:'v21.6',title:'Clans neu, Erfolge als Karten und besseres Handy-Spiel',body:'Clans sind jetzt echte Teams: eigene Seite mit Mitgliederliste (Rollen, Siege, zuletzt online), Clan-Chat mit Beitritts-Verlauf, Statistik mit Rang, Siegquote und besten Spielern sowie eine Suche mit offenen und geschlossenen Clans. Ohne Clan gründest du für 600 Rubys einen eigenen – Name, Tag, Tagfarbe, Beschreibung mit Markdown und klickbaren Discord-Links, offen oder auf Anfrage, Mindest-Siege und Einladungen. Der Tag wird bei der Gründung vergeben und ist nicht mehr frei wählbar. Clan-Besitzer und Admins können Mitglieder befördern, stummschalten und entfernen. Außerdem: der Forum-Knopf sitzt jetzt oben neben den News (jeder darf schreiben, auch Admins), die Sprachwahl liegt in den Einstellungen, abholbereite Quests leuchten beim Abholen auf, die Karriere zeigt sich als Kartenraster mit Kategorien, Symbolen, Stufen und Fortschritt – und auf dem Handy sind Knöpfe, Leisten und das Kreismenü deutlich besser zu treffen. PC und Tablet bleiben unverändert.',created_at:'2026-11-25T10:00:00Z'},
  {id:'d18',version:'v21.5',title:'Forum für Bugs, Vorschläge und Spieler-Reports',body:'Im Menü gibt es jetzt ein Forum. Melde dort Fehler, schreibe Vorschläge oder erstatte einen Spieler-Report – mit Name#Tag, Zeit und Beschreibung. Nur das Team kann alle Meldungen lesen und Rückfragen stellen; deine eigene Meldung und die Antworten darauf siehst du weiterhin selbst, niemand sonst.',created_at:'2026-11-24T18:10:00Z'},
  {id:'d17',version:'v21.4',title:'Wege wieder auf dem kürzesten Weg',body:'Die automatischen Wege zwischen deinen Städten laufen wieder auf dem kürzesten Weg. Ein Fehler beim Glätten der Route hat jeden Weg pro Schritt um ein Drittel gestreckt, deshalb zogen sich die Verbindungen in riesigen Bögen über die Karte, statt Nachbargebiete direkt zu verbinden.',created_at:'2026-11-24T16:20:00Z'},
  {id:'d16',version:'v21.3',title:'37 Karriere-Quests',body:'Die Karriere ist noch einmal deutlich gewachsen: aus 20 sind 37 Quests geworden, jede mit vier bis fünf Stufen. Neue Linien wie Spielmarathon, Ausdauer, Champion, Feldzug, Imperium, Stadtplaner, Metropole, Admiral, Flottenherr, Botschafter, Friedensstifter, Sammler, Archäologe, Kontinent und Mythos geben auch langjährigen Spielern noch Ziele. Tages- und Wochenquests bleiben unverändert.',created_at:'2026-11-24T15:45:00Z'},
  {id:'d15',version:'v21.2',title:'Karriere mit 20 Quests',body:'Die Karriere ist neu aufgeteilt: statt einiger langer Linien gibt es jetzt zwanzig Karriere-Quests mit je vier bis fünf Stufen – vom Vielspieler über den Belagerer bis zur Legende. Jede Karte zeigt ihre Stufen als nummerierte Punkte, den aktuellen Stand und die Belohnung. Tages- und Wochenquests bleiben unverändert. Der GitHub-Pages-Build ist repariert, die Änderungen sind wieder online.',created_at:'2026-11-24T15:10:00Z'},
  {id:'d14',version:'v21.1',title:'Mehr Tages- und Wochenquests',body:'Die Erfolge sind jetzt deutlich voller: zwölf Tagesquests und siebzehn Wochenquests warten auf dich, jede mit eigenem Symbol, eigener Farbe und eigener Belohnung. Die Karriere bleibt bei 44 Stufen in elf Linien – dafür ist die Liste aufgeräumt: Symbol, Aufgabe und Abholen-Knopf stehen in einer Reihe, der Balken zeigt direkt darunter den Stand. Abholbereite Quests leuchten in ihrer Farbe, abgeholte sind klar als erledigt markiert.',created_at:'2026-11-24T14:20:00Z'},
  {id:'d13',version:'v21',title:'Liquid Glass, neue Skins und mehr Quests',body:'Die Oberfläche und das Hauptmenü sind jetzt aus flüssigem Glas: weiche Spiegelungen, tiefe Unschärfe und Farbverläufe, die sich über die Karten legen. Alle Kosmetik ist neu gezeichnet: 18 Hüte, 12 Kronen und 10 Schiffe als detaillierte SVG-Dateien, dazu neue Muster, Gebäude-, Händler- und Wege-Skins – die Preise passen zur neuen Qualität. Die Erfolge sind überarbeitet: Fortschrittsbalken in der Farbe der Quest, große Abholen-Knöpfe, klare Abgeholt-Markierung und ein Prozentwert, der den echten Stand zeigt. Die Karriere bleibt bei 44 Stufen, dafür gibt es jetzt 12 Tages- und 17 Wochenquests.',created_at:'2026-11-24T12:00:00Z'},
  {id:'d11',version:'v19',title:'Erfolge, Profil und Weltkarte neu',body:'Großes Update im Stil von FrontWars: Erfolge mit Täglich, Wöchentlich, Karriere und Events, dazu Tagesserie und Bonus-Belohnungen. Das Profil zeigt Statistiken, Modi und die letzten Spiele, dein Profilbild schneidest du selbst zu. Neu im Spiel: automatische Wege mit Händlern, Kriegsschiffe, feste Modi (Klassisch 2x, Schnell 3x, Chaos), keine Marionettenstaaten mehr, Skins für Gebäude, Händler und Wege sowie schärfere Grafik. Außerdem behoben: Tasten nach dem Benutzen der Regler und der VSync-Fehler.',created_at:'2026-11-22T12:00:00Z'},
  {id:'d10',version:'v18',title:'Flaggen im Mehrspieler',body:'Im Mehrspieler siehst du jetzt auch die Flaggen der anderen: Sie wehen auf der Hauptstadt des jeweiligen Spielers. Wer fremde Kosmetik nicht sehen mag, blendet sie in den Einstellungen unter Spiel aus.',created_at:'2026-11-21T22:30:00Z'},
  {id:'d9',version:'v17',title:'Profilbild hochladen',body:'Du kannst jetzt ein eigenes Profilbild hochladen. Öffne dein Profil, wähle ein Bild (PNG, JPG oder WebP), es wird mittig zugeschnitten und klein gespeichert. Es erscheint im Profil und oben im Header, mit dem Papierkorb-Knopf entfernst du es wieder.',created_at:'2026-11-21T21:00:00Z'},
  {id:'d8',version:'v16',title:'Kosmetik im Mehrspieler',body:'Im Mehrspieler siehst du jetzt die Kosmetik der anderen: ihre Krone, ihr Muster auf der Karte und ihr Schiff auf dem Wasser. Wer die Kosmetik anderer nicht sehen mag, schaltet sie in den Einstellungen unter Spiel aus.',created_at:'2026-11-21T20:00:00Z'},
  {id:'d7',version:'v15',title:'Kronen, Muster und Schiffe',body:'Neue Kosmetik im Shop: Kronen, Muster und Schiffe. Die Krone trägt, wer das meiste Land hat: Sie steht über dem Namen seiner Hauptstadt und in der Bestenliste, alle tragen standardmäßig die goldene Krone, im Shop gibt es sieben weitere. Muster färben deine Gebiete auf der Weltkarte (acht Stück), Schiffe ersetzen dein Floß auf dem Wasser (sechs Stück). Alles lässt sich im Inventar ausrüsten. Die Rubys sind jetzt Pixel-Kristalle.',created_at:'2026-11-21T19:00:00Z'},
  {id:'d6',version:'v14',title:'Neue Weltkarten-Oberfläche',body:'Die Weltkarte sieht jetzt aus wie bei FrontWars: Bestenliste links oben (Besitz, Gebiete, Truppen), unten die Bauleiste mit den Tasten 1 bis 6 (Wall, Außenposten, Linie, Hafen, Floß, Weg), Material und Truppen mit Anteilsleiste sowie Leisten zum Spenden von Truppen und Material. Unten rechts stehen Ereignisse und das Team. Das Seitenpanel rechts ist weg, Bauen geht über die Leiste oder per Rechtsklick. Die Flüsse winden sich jetzt natürlicher durchs Land, und die Rubys sind jetzt rote Kristalle in der Akzentfarbe.',created_at:'2026-11-21T14:00:00Z'},
  {id:'d5',version:'v13',title:'Modi, Unlimited, Flüsse und viele Neuerungen',body:'Neuer Modus-Knopf im Startmenü: FFA (7 Gegner) und Unlimited (3,5× große Karte, doppelt so große Kolonie, 5 Gegner, kein Ende). Das Startgebiet wählst du jetzt in 15 Sekunden direkt auf der Karte. Flüsse auf der Karte: baue Häfen und Flöße daran. Flöße fahren jetzt nur noch über Wasser. Spielzeit im Kopf, nach einem Sieg kannst du weiterspielen, Rechtsklick halten baut mehrere Räume. Tasten: Q/R scrollen, 1/2/3 Reiter, Tab wechselt Kolonie und Karte. Neu: Inventar für Kosmetik, Spieler des Tages, mehr Einstellungen (Tasten, VSync, FPS-Limit, Grafikqualität, Interface-Größe, Standard-Truppenanteil), roter Rahmen bei Angriffen und Quest-Anzeige im Spiel.',created_at:'2026-11-21T12:00:00Z'},
  {id:'d4',version:'v12',title:'Tunnelansicht und neue Weltkarte',body:'Taste T zeigt in der Kolonie grün Gegrabenes und rot Unbebaubares: Linksklick markiert, ziehen malt mehrere, Tunnel sind 2,5× schneller. Auf der Weltkarte verschmelzen eigene Gebiete, die Hauptstadt wird mit dem Reich größer. Rechtsklick aufs eigene Gebiet öffnet das Bauen-Menü: Verteidigungswall, Außenposten, Linien, Hafen, Floß, Wege. Marionettenstaaten geben einen Teil der Beute.',created_at:'2026-11-20T20:00:00Z'},
  {id:'d1',version:'v11',title:'Neues Design, Konten und Shop',body:'Komplett neues Glas-Interface, Anmeldung mit E-Mail, GitHub oder Discord, Rubys durch Quests, Hüte und Flaggen im Shop, Clans über freie Tags und Ranglisten.',created_at:'2026-11-17T09:00:00Z'},
  {id:'d2',version:'v10',title:'Schutzzeit am Start',body:'Zu Beginn kann niemand angreifen: Leicht 2:30, Normal 1:30, Schwer 1:00 Minuten.',created_at:'2026-11-10T09:00:00Z'},
  {id:'d3',version:'v9',title:'Powerups in der Kolonie',body:'Zufällig vergrabene Funde liegen im Boden. Grabe Tunnel dorthin, dann werden sie geborgen.',created_at:'2026-11-03T09:00:00Z'}
];

let API=REMOTE?Remote:Local;
Object.assign(AW,{
  signIn:(...a)=>API.signIn(...a),signUp:(...a)=>API.signUp(...a),secure:(...a)=>API.secure(...a),oauth:(...a)=>API.oauth(...a),signOut:async()=>{await API.signOut();AW.emit()},
  reset:(...a)=>API.reset(...a),setPhone:(...a)=>API.setPhone(...a),verifyPhone:(...a)=>API.verifyPhone(...a),
  update:async p=>{await API.update(p);AW.emit()},buy:async id=>{await API.buy(id);AW.emit()},claim:async id=>{await API.claim(id);AW.emit()},report:p=>API.report(p).then(()=>AW.emit()),
  buyPlus:async()=>{await API.buyPlus();AW.emit()},claimStreak:()=>API.claimStreak(),repairStreak:()=>API.repairStreak(),switchAccount:async()=>{await API.switchAccount();AW.emit()},
  players:()=>API.players(),player:(id,n,tg)=>API.player(id,n,tg),potd:()=>API.potd(),clans:()=>API.clans(),news:()=>API.news(),newsSave:n=>API.newsSave(n),newsDel:id=>API.newsDel(id),
  adminProfiles:q=>API.adminProfiles(q),adminUpdate:(i,p)=>API.adminUpdate(i,p),
  redeem:c=>API.redeem(c),adminCodes:()=>API.adminCodes(),adminCodeMake:o=>API.adminCodeMake(o),adminCodeOff:c=>API.adminCodeOff(c),adminGrantPlus:(i,d)=>API.adminGrantPlus(i,d),
  friends:()=>API.friends(),friendRequest:n=>API.friendRequest(n),friendRespond:(i,a)=>API.friendRespond(i,a),friendRemove:i=>API.friendRemove(i),
  lobbies:()=>API.lobbies(),lobbyCreate:l=>API.lobbyCreate(l),lobbyFind:c=>API.lobbyFind(c),lobbyUpdate:(c,p)=>API.lobbyUpdate(c,p),lobbyClose:c=>API.lobbyClose(c),channel:(c,h)=>API.channel(c,h),
  forumThreads:()=>API.forumThreads(),forumOpen:i=>API.forumOpen(i),forumSend:(k,t,b)=>API.forumSend(k,t,b),forumReply:(i,b)=>API.forumReply(i,b),forumClose:(i,c)=>API.forumClose(i,c),forumDel:i=>API.forumDel(i),
  clanMy:()=>API.clanMy(),clanFind:(q,m)=>API.clanFind(q,m),clanCreate:c=>API.clanCreate(c),clanUpdate:c=>API.clanUpdate(c),clanMembers:()=>API.clanMembers(),
  clanChat:()=>API.clanChat(),clanSay:b=>API.clanSay(b),clanJoin:i=>API.clanJoin(i),clanApply:i=>API.clanApply(i),clanInvite:(n,t)=>API.clanInvite(n,t),
  clanInvites:()=>API.clanInvites(),clanRespond:(i,a)=>API.clanRespond(i,a),clanAct:(u,a)=>API.clanAct(u,a),clanLeave:()=>API.clanLeave(),clanStats:()=>API.clanStats(),clanTouch:()=>API.clanTouch()
});
AW.init=async()=>{try{await API.init()}catch(e){console.warn('Backend nicht erreichbar, Gastmodus',e);AW.remote=false;API=Local;await Local.init();}AW.ready=true;AW.emit()};
