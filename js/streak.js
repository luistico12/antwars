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
  const repairAvailable=missedOne&&!repairUsed;
  /* current = Serie, die zählt: lebendig oder per Schutz noch zu retten. Sonst 0. */
  return{today,n,last,alive,claimed,played,missedOne,repairUsed,repairAvailable,
    current:alive||repairAvailable?n:0,at:claimed?Math.max(1,n):alive?n+1:1};
}
/* Fortschritt bis zum nächsten Meilenstein */
function dlProgress(info){
  const base=info.current;
  const next=STREAK_MILESTONES.find(m=>m.day>base)||null;
  return{base,next,daysLeft:next?next.day-base:0};
}
/* Mo–So der laufenden Woche: Abholtage liegen vor dem letzten Abholtag zurück. */
function dlWeek(info){
  const now=new Date(),dow=(now.getDay()+6)%7,labels=['Mo','Di','Mi','Do','Fr','Sa','So'];
  const mon=localDayAdd(localDayKey(now),-dow),claimed=new Set();
  if(info.current>0&&info.last)for(let i=0;i<info.current;i++)claimed.add(localDayAdd(info.last,-i));
  return labels.map((label,i)=>{
    const date=localDayAdd(mon,i),done=claimed.has(date);
    return{label,date,done,today:date===info.today,future:date>info.today,missed:!done&&date<info.today};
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
/* Rubys fallen als kleine Splitter; bei „Bewegung reduzieren“ entfällt es */
function dlConfetti(panel,count){
  if(!panel||reduceMotion())return;
  const wrap=document.createElement('div');wrap.className='dl-conf';wrap.setAttribute('aria-hidden','true');
  const cols=['#ff5757','#f5b731','#2fd39a','#ffffff'],n=count||18;
  for(let i=0;i<n;i++){
    const s=document.createElement('i');
    s.style.left=(10+Math.random()*80)+'%';
    s.style.background=cols[i%cols.length];
    s.style.setProperty('--dx',(Math.random()*160-80).toFixed(0)+'px');
    s.style.animationDelay=(Math.random()*140).toFixed(0)+'ms';
    wrap.appendChild(s);
  }
  panel.appendChild(wrap);
  setTimeout(()=>wrap.remove(),1600);
}
/* Kurzer Dreiklang beim Abholen, bei Meilensteinen mit zwei Schlusstönen. Läuft nur nach einem Klick. */
let dlAudio=null;
function dlSound(milestone){
  try{
    const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
    dlAudio=dlAudio||new AC();
    if(dlAudio.state==='suspended')dlAudio.resume();
    const t0=dlAudio.currentTime;
    const notes=milestone?[523.25,659.25,783.99,1046.5,1318.51]:[523.25,659.25,783.99];
    notes.forEach((f,i)=>{
      const o=dlAudio.createOscillator(),g=dlAudio.createGain(),s=t0+i*0.09,tail=milestone&&i===notes.length-1;
      o.type='triangle';o.frequency.value=f;
      g.gain.setValueAtTime(0,s);
      g.gain.linearRampToValueAtTime(tail?.2:.14,s+.02);
      g.gain.exponentialRampToValueAtTime(.001,s+(tail?.5:.22));
      o.connect(g).connect(dlAudio.destination);o.start(s);o.stop(s+(tail?.52:.24));
    });
  }catch(e){}
}
/* Belohnung zählt sichtbar hoch, erst danach wird neu gezeichnet.
   Die Fläche ist rein visuell; der Toast mit dem Endbetrag wird vorgelesen. */
function dlGain(root,r){
  return new Promise(done=>{
    const el=document.createElement('div');el.className='dl-gain'+(r.milestone?' mile':'');
    el.setAttribute('aria-hidden','true');
    el.innerHTML=`${r.milestone?`<em class="dl-gain-k">${t('Meilenstein')}</em>`:''}<b data-dl-count>+0</b><span>${t('Rubys')}</span><i></i>
      <em>${t('Tag')} ${r.n||1}</em>
      ${r.plus_days?`<small>+${r.plus_days} ${t('Tage')} AntWars +</small>`:''}`;
    root.appendChild(el);
    const out=el.querySelector('[data-dl-count]'),total=Math.max(0,+(r.rubys||0)),start=performance.now();
    const step=now=>{
      const k=Math.min(1,(now-start)/900),e=1-Math.pow(1-k,3);
      out.textContent='+'+num(Math.round(total*e));
      if(k<1)requestAnimationFrame(step);
      else setTimeout(()=>{el.classList.add('out');setTimeout(()=>{el.remove();done()},180)},320);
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
const dlRewardTxt=r=>`${num(r.rubys)} ${t('Rubys')}${r.plus?` · ${r.plus} ${t('Tage')} AntWars +`:''}`;

S.streak=()=>{
  const p=AW.profile||{},info=dlInfo(),prog=dlProgress(info),rw=streakReward(info.at);
  const span=STREAK_MILESTONES[STREAK_MILESTONES.length-1].day;
  const base=Math.min(span,prog.base);
  const bar=(attr,label,chip,cls)=>`<button class="dl-claim${cls?' '+cls:''}" ${attr} type="button"><span class="dl-claim-in"><span>${label}</span>${chip?`<b>${chip}</b>`:''}</span></button>`;
  const week=dlWeek(info).map(d=>{
    const state=d.done?t('Erledigt'):d.today?t('Heute'):d.missed?t('Verpasst'):t('Kommt noch');
    return `<li class="dl-day${d.done?' done':''}${d.today?' today':''}${d.future?' future':''}${d.missed?' missed':''}"${d.today?' aria-current="date"':''}>
      <b>${t(d.label)}</b><i>${d.done?ico('check'):''}</i><span class="dl-sr">${state}</span></li>`;
  }).join('');
  const marks=STREAK_MILESTONES.map(m=>{
    const done=prog.base>=m.day,cur=!!prog.next&&prog.next.day===m.day;
    return `<li class="dl-mk${done?' done':''}${cur?' cur':''}" style="left:calc(10px + (100% - 20px)*${(m.day/span).toFixed(4)})"${cur?' aria-current="step"':''}>
      <b>${m.day}</b><i></i>${cur?`<span>+${num(m.rubys)}</span>`:''}</li>`;
  }).join('');
  const nextRw=info.claimed?streakReward(info.n+1):null;
  const lead=info.claimed
    ?`${t('Morgen')}: ${nextRw.milestone?t('Meilenstein')+' ':''}${t('Tag')} ${info.n+1} · +${dlRewardTxt(nextRw)}`
    :info.repairAvailable?t(info.played?'Ein Tag fehlt. Stelle ihn wieder her.':'Ein Tag fehlt. Stelle ihn wieder her, dann spiele eine Partie für die Belohnung.')
    :!info.played&&info.alive?t('Spiele eine Partie, um die Serie zu halten.')
    :!info.played?t('Spiele eine Partie, um die Serie zu starten.')
    :info.alive?t('Deine Serie läuft. Hol dir die Belohnung für heute.')
    :t('Deine Serie ist unterbrochen. Heute startet sie neu.');
  const action=info.claimed
    ?`<div class="dl-state ok" tabindex="-1"><span class="ic">${ico('check')}</span><div><b>${t('Für heute abgeholt')}</b><span>${t('Nächster Tag in')} <span class="dl-timer" data-dl-timer>--:--:--</span></span></div></div>`
    :info.repairAvailable
    ?bar('data-dl-repair',`${ico('shield')} ${t('Verpassten Tag wiederherstellen')}`,'','fix')
      +(info.played?`<button class="dl-alt" data-dl-claim type="button">${t('Neu starten')} · +${num(rw.rubys)} ${t('Rubys')}</button>`:'')
    :info.played
    ?bar('data-dl-claim',rw.plus?t('Meilenstein abholen'):info.alive?t('Heute abholen'):t('Neu starten'),
      `+${num(rw.rubys)} ${t('Rubys')}${rw.plus?`<small>${rw.plus} ${t('Tage')} AntWars +</small>`:''}`)
    :`<div class="dl-state" tabindex="-1"><span class="ic">${ico('lock')}</span><div><b>${t('Heute noch keine Partie')}</b><span>${t('Spiele eine Partie, dann kannst du die Belohnung abholen.')}</span></div></div>`;
  const protect=info.repairAvailable
    ?`<div class="dl-protrow avail"><span class="dl-proti">${ico('shield')}</span><div><b>${t('Streak-Schutz')}</b><span>${t('Einmal pro Monat. Der verpasste Tag zählt wieder zur Serie, ohne Belohnung.')}</span></div></div>`
    :`<div class="dl-protrow${info.repairUsed?' used':''}"><span class="dl-proti">${ico('shield')}</span><div><b>${t('Streak-Schutz')}</b><span>${info.repairUsed?t('Diesen Monat verbraucht. Ab dem 1. wieder verfügbar.'):t('Verfügbar – rettet einmal pro Monat einen verpassten Tag.')}</span></div></div>`;
  const note=info.repairAvailable?'':`<p class="dl-note">${ico('info')} ${t('Jeden Tag abholen hält die Serie am Laufen. Ein verpasster Tag startet wieder bei 1.')}</p>`;
  return shell(t('Daily Streak'),{narrow:true,right:`<span class="qx-ruby">${ico('ruby')} ${num(p.rubys||0)}</span>`},`
  <div class="dl">
    <header class="dl-head">
      <p class="dl-k">${t('Tage in Folge')}</p>
      <div class="dl-row">
        <p class="dl-n">${num(info.current)}</p>
        <span class="dl-flame" aria-hidden="true">${ico('flame')}</span>
      </div>
    </header>
    <p class="dl-lead">${lead}</p>
    <div class="dl-act">${action}</div>
    <section class="dl-sec">
      <div class="dl-sh"><h3>${t('Diese Woche')}</h3><span>${info.current?`${t('Tag')} ${info.current}`:t('Neue Serie')}</span></div>
      <ol class="dl-week">${week}</ol>
    </section>
    <section class="dl-sec">
      <div class="dl-sh"><h3>${t('Meilensteine')}</h3><span>${prog.next?`${t('Tag')} ${prog.next.day}`:t('Alle Meilensteine erreicht')}</span></div>
      <div class="dl-track" role="progressbar" aria-valuemin="0" aria-valuemax="${span}" aria-valuenow="${base}" aria-label="${t('Meilensteine')}">
        <div class="dl-rail"><i style="width:${(base/span*100).toFixed(1)}%"></i></div>
        <ol class="dl-marks">${marks}</ol>
      </div>
      <p class="dl-rest">${prog.next?`<b>${prog.daysLeft} ${t(prog.daysLeft===1?'Tag':'Tage')} ${t('übrig')}</b> · +${dlRewardTxt(prog.next)}`
        :t('Du hast alle Meilensteine erreicht. Jeder weitere Tag gibt weiter Rubys.')}</p>
    </section>
    <section class="dl-sec">${protect}</section>
    ${note}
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
  /* Nach dem Neuzeichnen den Fokus auf die neue Hauptsache setzen, nicht auf BODY verlieren. */
  const focusMain=()=>{
    const el=p.querySelector('[data-dl-claim]')||p.querySelector('[data-dl-repair]')||p.querySelector('.dl-state')||p.querySelector('[data-back]');
    if(el)el.focus({preventScroll:true});
  };
  const run=async(btn,work)=>{
    if(DL.busy)return;DL.busy=true;btn.disabled=true;UI.noRerender=true;
    try{await work()}
    catch(e){
      btn.disabled=false;
      const m=e.message||'';
      if(/schon abgeholt/i.test(m)){toast(t('Für heute abgeholt'),'good');rerender();focusMain()}
      else if(/schon genutzt|Kein einzelner|Keine Serie/i.test(m)){toast(t(m),'bad');rerender();focusMain()}
      else toastErr(e);
    }finally{UI.noRerender=false;DL.busy=false}
  };
  const b=p.querySelector('[data-dl-claim]');
  if(b)b.onclick=()=>run(b,async()=>{
    const rc=b.getBoundingClientRect();
    const r=await AW.claimStreak()||{};
    streakBadgeSync();dlSound(r.milestone);
    if(!reduceMotion())await dlGain(root,r);
    flyBits(rc,ico('ruby'),Math.max(3,Math.min(14,Math.round((r.rubys||20)/40))),26);
    dlConfetti(root,r.milestone?28:18);
    toast(`${t('Tag')} ${r.n||1}: +${dlRewardTxt({rubys:r.rubys||0,plus:r.plus_days||0})}`,'good');
    rerender();focusMain();
  });
  const fix=p.querySelector('[data-dl-repair]');
  if(fix)fix.onclick=()=>run(fix,async()=>{
    await AW.repairStreak();
    streakBadgeSync();dlSound();
    toast(t('Serie wiederhergestellt'),'good');
    rerender();focusMain();
  });
};
