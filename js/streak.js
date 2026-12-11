/* ===== Daily Streak: Serie pro lokalem Kalendertag, steigende Belohnung, Monats-Schutz ===== */

/* Die Serie lebt weiter, solange der letzte Abholtag heute oder gestern ist.
   Ein genau einen Tag altes Loch lässt sich einmal pro Monat wiederherstellen. */
function dlInfo(){
  const p=AW.profile||{},today=localDayKey();
  const n=Math.max(0,+(p.streak_n||0)),last=String(p.streak_day||'').slice(0,10);
  const claimed=last===today;
  const alive=claimed||(!!last&&localDayAdd(last,1)===today);
  const missedOne=!claimed&&!!last&&localDayAdd(last,2)===today;
  const repairDay=String(p.streak_repair_day||'').slice(0,10);
  const repairUsed=!!repairDay&&repairDay.slice(0,7)===today.slice(0,7);
  const played=String(p.played_day||'').slice(0,10)===today;
  return{today,n,last,alive,claimed,played,missedOne,repairUsed,
    repairAvailable:missedOne&&!repairUsed,current:alive?n:0,
    at:claimed?Math.max(1,n):alive?n+1:1};
}
/* Belohnung und Fortschritt bis zum nächsten Meilenstein */
function dlProgress(info){
  const base=info.alive?info.n:0;
  const next=STREAK_MILESTONES.find(m=>m.day>base)||null;
  const prev=next?streakPrevMile(next.day):0;
  const pct=next?Math.round(100*Math.max(0,base-prev)/(next.day-prev)):100;
  return{base,next,prev,pct,daysLeft:next?next.day-base:0};
}
/* Mo–So der laufenden Woche: Abholtage liegen vor dem letzten Abholtag zurück. */
function dlWeek(info){
  const now=new Date(),dow=(now.getDay()+6)%7,labels=['Mo','Di','Mi','Do','Fr','Sa','So'];
  const mon=localDayAdd(localDayKey(now),-dow),claimed=new Set();
  if(info.last&&info.n>0)for(let i=0;i<info.n;i++)claimed.add(localDayAdd(info.last,-i));
  return labels.map((label,i)=>{
    const date=localDayAdd(mon,i);
    return{label,date,done:claimed.has(date),today:date===info.today,future:date>info.today};
  });
}
/* Punkt am Menü-Knopf, solange die Belohnung für heute offen ist */
function streakBadgeSync(){
  const b=document.getElementById('railStreak');if(!b)return;
  const i=dlInfo(),dot=b.querySelector('.rail-badge');
  b.classList.toggle('ready',i.played&&!i.claimed);
  b.title=i.claimed?`${t('Daily Streak')} · ${t('Für heute abgeholt')}`
    :i.played?`${t('Daily Streak')} · ${t('Heute abholen')}`
    :`${t('Daily Streak')} · ${t('Heute noch keine Partie')}`;
  if(dot)dot.hidden=!(i.played&&!i.claimed);
}
/* Konfetti beim Abholen; bei „Bewegung reduzieren“ entfällt es */
function dlConfetti(panel){
  if(!panel||reduceMotion())return;
  const wrap=document.createElement('div');wrap.className='dl-conf';wrap.setAttribute('aria-hidden','true');
  const cols=['#ff9f1a','#ffd23f','#58cc02','#ffffff'];
  for(let i=0;i<20;i++){
    const s=document.createElement('i');
    s.style.left=(14+Math.random()*72)+'%';
    s.style.background=cols[i%cols.length];
    s.style.setProperty('--dx',(Math.random()*220-110).toFixed(0)+'px');
    s.style.setProperty('--rot',(Math.random()*680-340).toFixed(0)+'deg');
    s.style.animationDelay=(Math.random()*120).toFixed(0)+'ms';
    wrap.appendChild(s);
  }
  panel.appendChild(wrap);
  setTimeout(()=>wrap.remove(),1600);
}
/* Kurzer Dreiklang beim Abholen. Läuft nur nach einem Klick (Autoplay-Regel). */
let dlAudio=null;
function dlSound(){
  try{
    const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
    dlAudio=dlAudio||new AC();
    if(dlAudio.state==='suspended')dlAudio.resume();
    const t0=dlAudio.currentTime;
    [523.25,659.25,783.99].forEach((f,i)=>{
      const o=dlAudio.createOscillator(),g=dlAudio.createGain(),s=t0+i*0.09;
      o.type='triangle';o.frequency.value=f;
      g.gain.setValueAtTime(0,s);
      g.gain.linearRampToValueAtTime(.14,s+.02);
      g.gain.exponentialRampToValueAtTime(.001,s+.22);
      o.connect(g).connect(dlAudio.destination);o.start(s);o.stop(s+.24);
    });
  }catch(e){}
}
/* Belohnung zählt sichtbar hoch, erst danach wird neu gezeichnet */
function dlGain(root,r){
  return new Promise(done=>{
    const el=document.createElement('div');el.className='dl-gain';el.setAttribute('aria-live','polite');
    el.innerHTML=`<b data-dl-count>+0</b><span>${t('Rubys')}</span><em>${t('Tag')} ${r.n||1}${r.milestone?` · ${t('Meilenstein')}`:''}</em>
      ${r.plus_days?`<small>+${r.plus_days} ${t('Tage')} AntWars +</small>`:''}`;
    root.appendChild(el);
    const out=el.querySelector('[data-dl-count]'),total=Math.max(0,+(r.rubys||0)),start=performance.now();
    const step=now=>{
      const k=Math.min(1,(now-start)/900),e=1-Math.pow(1-k,3);
      out.textContent='+'+num(Math.round(total*e));
      if(k<1)requestAnimationFrame(step);
      else setTimeout(()=>{el.classList.add('out');setTimeout(()=>{el.remove();done()},160)},300);
    };
    requestAnimationFrame(step);
  });
}
function dlCountdown(){
  const now=new Date(),end=new Date(now);end.setHours(24,0,0,0);
  let s=Math.max(0,Math.floor((end-now)/1000));
  const p=n=>String(n).padStart(2,'0');
  return p(Math.floor(s/3600))+':'+p(Math.floor(s/60)%60)+':'+p(s%60);
}
const DL={timer:0,busy:false};
const DL_ART=`<svg class="dl-art" viewBox="0 0 124 144" aria-hidden="true">
  <path class="dl-art-out" d="M62 8c5 17 31 29 31 63a31 31 0 0 1-62 0c0-14 7-22 14-28 0 13 6 20 12 20 0-20-7-33 5-55z"/>
  <path class="dl-art-in" d="M62 66c4 9 15 16 15 30a15 15 0 0 1-30 0c0-7 4-10 7-14 0 7 4 10 8 10 0-10-4-17 0-26z"/>
</svg>`;
const dlRewardTxt=r=>`${num(r.rubys)} ${t('Rubys')}${r.plus?` · ${r.plus} ${t('Tage')} AntWars +`:''}`;

S.streak=()=>{
  const p=AW.profile||{},info=dlInfo(),prog=dlProgress(info),rw=streakReward(info.at);
  const week=dlWeek(info).map(d=>`<li class="dl-day ${d.done?'done':''} ${d.today?'today':''} ${d.future?'future':''}">
      <b>${t(d.label)}</b><i>${d.done?ico('check'):d.today?ico('flame'):''}</i></li>`).join('');
  const miles=STREAK_MILESTONES.map(m=>{
    const done=prog.base>=m.day,cur=!!prog.next&&prog.next.day===m.day;
    return `<li class="dl-mile ${done?'done':''} ${cur?'cur':''}" ${cur?'aria-current="step"':''}>
      <b>${t('Tag')} ${m.day}</b><span>+${num(m.rubys)} ${ico('ruby')}</span>${m.plus?`<small>+${m.plus} ${t('Tage')} +</small>`:''}</li>`;
  }).join('');
  const lead=info.claimed?t('Für heute abgeholt. Morgen geht es weiter.')
    :info.repairAvailable?t('Ein Tag fehlt. Stelle ihn wieder her und hol dann die Belohnung.')
    :!info.played&&info.alive?t('Spiele eine Partie, um die Serie zu halten.')
    :!info.played?t('Spiele eine Partie, um die Serie zu starten.')
    :info.alive?t('Deine Serie läuft. Hol dir die Belohnung für heute.')
    :t('Deine Serie ist unterbrochen. Heute startet sie neu.');
  const action=info.claimed
    ?`<div class="dl-done"><span class="dl-ok">${ico('check')}</span><div><b>${t('Für heute abgeholt')}</b><span>${t('Nächster Tag in')} <span class="dl-timer" data-dl-timer>--:--:--</span></span></div></div>`
    :info.played
    ?`<button class="dl-claim" data-dl-claim type="button"><i class="dl-claim-in"><span>${info.alive?t('Heute abholen'):t('Neu starten')}</span><b>+${dlRewardTxt(rw)}</b></i></button>`
    :`<div class="dl-lock"><span class="dl-locki">${ico('lock')}</span><div><b>${t('Heute noch keine Partie')}</b><span>${t('Spiele eine Partie, dann kannst du die Belohnung abholen.')}</span></div></div>`;
  const protect=info.repairAvailable
    ?`<div class="dl-protrow"><span class="dl-proti">${ico('shield')}</span><div><b>${t('Streak-Schutz')}</b><span>${t('Einmal pro Monat. Der verpasste Tag zählt wieder zur Serie, ohne Belohnung.')}</span></div></div>
      <button class="dl-fix" data-dl-repair type="button">${ico('shield')} ${t('Verpassten Tag wiederherstellen')}</button>`
    :`<div class="dl-protrow"><span class="dl-proti">${ico('shield')}</span><div><b>${t('Streak-Schutz')}</b><span>${info.repairUsed?t('Diesen Monat verbraucht. Ab dem 1. wieder verfügbar.'):t('Verfügbar – rettet einmal pro Monat einen verpassten Tag.')}</span></div></div>`;
  return shell(t('Daily Streak'),{narrow:true,right:`<span class="qx-ruby">${ico('ruby')} ${num(p.rubys||0)}</span>`},`
  <div class="dl">
    <header class="dl-hero">
      <div class="dl-herotext"><b>${num(info.current)}</b><span>${t('Tage in Folge')}</span></div>
      ${DL_ART}
    </header>
    <p class="dl-lead">${lead}</p>
    <section class="dl-sec">
      <div class="dl-sh"><h3>${t('Nächster Meilenstein')}</h3><span>${prog.next?`${t('Tag')} ${prog.next.day}`:t('Alle Meilensteine erreicht')}</span></div>
      <div class="dl-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${prog.pct}"><i style="width:${prog.pct}%"></i></div>
      <p class="dl-rest">${prog.next?`${prog.daysLeft} ${t(prog.daysLeft===1?'Tag':'Tage')} ${t('übrig')} · +${dlRewardTxt(prog.next)}`
        :t('Du hast alle Meilensteine erreicht. Jeder weitere Tag gibt weiter Rubys.')}</p>
    </section>
    <section class="dl-sec">
      <div class="dl-sh"><h3>${t('Diese Woche')}</h3><span>${info.alive?`${t('Tag')} ${info.n}`:t('Neue Serie')}</span></div>
      <ol class="dl-days">${week}</ol>
    </section>
    <section class="dl-sec">
      <div class="dl-sh"><h3>${t('Meilensteine')}</h3><span>${t('Große Belohnungen')}</span></div>
      <ol class="dl-miles">${miles}</ol>
    </section>
    <section class="dl-sec">${protect}</section>
    <div class="dl-foot">
      ${action}
      <p class="dl-note">${ico('info')} ${t('Jeden Tag abholen hält die Serie am Laufen. Ein verpasster Tag startet wieder bei 1.')}</p>
    </div>
  </div>`);
};
S.streak.bind=p=>{
  clearInterval(DL.timer);DL.busy=false;
  const root=p.querySelector('.dl');
  const timerEl=p.querySelector('[data-dl-timer]');
  if(timerEl){
    const tick=()=>{if(!document.body.contains(timerEl)){clearInterval(DL.timer);return}timerEl.textContent=dlCountdown()};
    tick();DL.timer=setInterval(tick,1000);
  }
  const rerender=()=>{if(SCR.cur&&SCR.cur.name==='streak')render()};
  const b=p.querySelector('[data-dl-claim]');
  if(b)b.onclick=async()=>{
    if(DL.busy)return;DL.busy=true;b.disabled=true;UI.noRerender=true;
    const rc=b.getBoundingClientRect();
    try{
      const r=await AW.claimStreak()||{};
      streakBadgeSync();dlSound();
      if(!reduceMotion())await dlGain(root,r);
      flyBits(rc,ico('ruby'),Math.max(3,Math.min(10,Math.round((r.rubys||20)/40))),26);
      dlConfetti(root);
      toast(`${t('Tag')} ${r.n||1}: +${dlRewardTxt({rubys:r.rubys||0,plus:r.plus_days||0})}`,'good');
      rerender();
    }catch(e){
      b.disabled=false;
      if(/schon abgeholt/i.test(e.message||'')){toast(t('Für heute abgeholt'),'good');rerender()}
      else toastErr(e);
    }finally{UI.noRerender=false;DL.busy=false}
  };
  const fix=p.querySelector('[data-dl-repair]');
  if(fix)fix.onclick=async()=>{
    if(DL.busy)return;DL.busy=true;fix.disabled=true;UI.noRerender=true;
    try{
      await AW.repairStreak();
      UI.noRerender=false;streakBadgeSync();dlSound();
      toast(t('Serie wiederhergestellt'),'good');
      rerender();
    }catch(e){
      fix.disabled=false;
      if(/schon genutzt|Kein einzelner|Keine Serie/i.test(e.message||'')){toast(t(e.message),'bad');rerender()}
      else toastErr(e);
    }finally{UI.noRerender=false;DL.busy=false}
  };
};
