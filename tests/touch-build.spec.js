/* Touch-Test: Raum in der Kolonie per Finger bauen (Tablet), auch bei Drift und langem Druck ohne click. */
const {chromium}=require('playwright');const path=require('path');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));let fails=0;
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
(async()=>{
  const b=await chromium.launch();
  const ctx=await b.newContext({viewport:{width:1024,height:768},hasTouch:true,isMobile:true,deviceScaleFactor:2});
  const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
  await pg.route('**/config.js',r=>r.fulfill({body:'window.AW_CONFIG={}',contentType:'text/javascript'}));
  await pg.goto('file://'+path.resolve(__dirname,'../index.html'));
  await pg.waitForFunction(()=>typeof AW!=='undefined'&&AW.ready);await sleep(600);
  await pg.evaluate(()=>{const a=document.querySelector('#nmSkip');if(a)a.click();const c=document.querySelector('#ckAll');if(c)c.click()});await sleep(300);
  await pg.evaluate(()=>document.querySelector('#hSolo').click());
  await pg.evaluate(()=>{const sp=SP[setupSp];mapClick(T.find(t=>t.terrain===sp.terr).id)});
  await pg.waitForFunction(()=>document.querySelector('#loader').hidden,null,{timeout:20000});
  await pg.evaluate(()=>{openColony(T.find(t=>t.owner===0&&t.col).id);dockTab='rooms';renderDock();G.mat=9000;G.food=9000;G.matCap=9999;G.foodCap=9999});await sleep(300);
  const cdp=await ctx.newCDPSession(pg);const touch=(type,pts)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:pts});
  /* Mobile-Browser senden nach langem Druecken keinen click */
  await pg.evaluate(()=>{window.__d=0;cv.addEventListener('pointerdown',()=>{window.__d=performance.now()},true);
    window.addEventListener('click',e=>{if(performance.now()-window.__d>500){e.stopImmediatePropagation();e.preventDefault()}},true)});
  const n=()=>pg.evaluate(()=>col.grid.filter(k=>k.build).length);
  async function tap(name,fn){
    const cell=await pg.evaluate(()=>{for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++)if(canPlace('leaf',c,r)===null)return[c,r]});
    const p=await pg.evaluate(([c,r])=>{const rc=cv.getBoundingClientRect();return{x:rc.left+(c*CELLW+CELLW/2-ccam.x)*ccam.z*rc.width/VW,y:rc.top+(r*CELLH+CELLH/2-ccam.y)*ccam.z*rc.height/VH}},cell);
    await pg.evaluate(()=>{col.buildSel='leaf'});const a=await n();
    await fn(p.x,p.y);await sleep(500);ok((await n())-a===1,name);
  }
  await tap('ruhiger Tipp baut genau einen Raum',async(x,y)=>{await touch('touchStart',[{x,y,id:0}]);await touch('touchEnd',[])});
  await tap('Tipp mit 13 px Drift baut',async(x,y)=>{await touch('touchStart',[{x,y,id:0}]);await touch('touchMove',[{x:x+7,y:y+6,id:0}]);await touch('touchEnd',[])});
  await tap('langes Halten (700 ms, ohne click) baut',async(x,y)=>{await touch('touchStart',[{x,y,id:0}]);await sleep(700);await touch('touchEnd',[])});
  ok(errs.length===0,'keine pageerror '+errs.join('|'));
  await b.close();process.exit(fails?1:0);
})().catch(e=>{console.error(e);process.exit(1)});
