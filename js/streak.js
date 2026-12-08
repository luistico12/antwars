/* ===== Daily Streak: Serie pro lokalem Kalendertag ===== */

/* Die Serie lebt weiter, solange der letzte Abholtag heute oder gestern ist.
   Erst nach einem ganzen Tag Pause beginnt sie wieder bei 1. */
function dlInfo(){
  const p=AW.profile||{},today=localDayKey();
  const n=Math.max(0,+(p.streak_n||0)),last=String(p.streak_day||'').slice(0,10);
  const claimed=last===today;
  const alive=claimed||(!!last&&localDayAdd(last,1)===today);
  const at=claimed?Math.max(1,n):alive?n+1:1;
  return{today,n:alive?n:0,last,alive,claimed,step:((at-1)%7)+1};
}
/* Mo–So der laufenden Woche: erledigte Tage liegen zwischen letztem Abholtag
   und (letzter Abholtag − Serienlänge + 1). */
function dlWeek(info){
  const now=new Date(),dow=(now.getDay()+6)%7,labels=['Mo','Di','Mi','Do','Fr','Sa','So'];
  const mon=localDayAdd(localDayKey(now),-dow);
  return labels.map((label,i)=>{
    const date=localDayAdd(mon,i);
    const done=info.alive&&!!info.last&&date<=info.last&&date>localDayAdd(info.last,-info.n);
    return{label,date,done,today:date===info.today,future:date>info.today};
  });
}
/* Punkt am Menü-Knopf, solange die Belohnung für heute offen ist */
function streakBadgeSync(){
  const b=document.getElementById('railStreak');if(!b)return;
  const i=dlInfo(),dot=b.querySelector('.rail-badge');
  b.classList.toggle('ready',!i.claimed);
  b.title=i.claimed?`${t('Daily Streak')} · ${t('Für heute abgeholt')}`:`${t('Daily Streak')} · ${t('Heute abholen')}`;
  if(dot)dot.hidden=i.claimed;
}
/* Konfetti beim Abholen; bei „Bewegung reduzieren“ entfällt es */
function dlConfetti(panel){
  if(!panel||reduceMotion())return;
  const wrap=document.createElement('div');wrap.className='dl-conf';wrap.setAttribute('aria-hidden','true');
  const cols=['#ff9f1a','#ffd08a','#58cc02','#cfd8e6'];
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

S.streak=()=>{
  const p=AW.profile||{},info=dlInfo(),rw=streakReward(info.step);
  const week=dlWeek(info).map(d=>`<li class="dl-day ${d.done?'done':''} ${d.today?'today':''} ${d.future?'future':''}">
      <b>${t(d.label)}</b><i>${d.done?ico('check'):d.today?ico('flame'):''}</i></li>`).join('');
  const rewards=[1,2,3,4,5,6,7].map(d=>{
    const r=streakReward(d),done=(info.claimed&&d<=info.step)||(info.alive&&!info.claimed&&d<info.step),cur=!info.claimed&&d===info.step;
    return `<li class="dl-rw ${done?'done':''} ${cur?'cur':''}" ${cur?'aria-current="step"':''}>
      <span>${t('Tag')} ${d}</span><b>+${r.rubys} ${ico('ruby')}</b>${r.plus?`<em>+${r.plus} ${t('Tage')} +</em>`:''}</li>`;
  }).join('');
  const claim=info.claimed
    ?`<div class="dl-done"><span class="dl-ok">${ico('check')}</span><div><b>${t('Für heute abgeholt')}</b><span>${t('Komm morgen wieder')}</span></div></div>`
    :`<button class="dl-claim" data-dl-claim type="button"><i class="dl-claim-in"><span>${info.alive?t('Heute abholen'):t('Serie starten')}</span><b>+${rw.rubys} ${ico('ruby')}${rw.plus?` · +${rw.plus} ${t('Tage')} +`:''}</b></i></button>`;
  const lead=info.claimed
    ?t('Komm morgen wieder und halte die Serie am Laufen.')
    :info.alive?t('Hol dir deine Belohnung für heute.')
    :t('Ein Tag Pause setzt die Serie auf 1 zurück.');
  return shell(t('Daily Streak'),{narrow:true,right:`<span class="qx-ruby">${ico('ruby')} ${num(p.rubys||0)}</span>`},`
  <div class="dl">
    <header class="dl-top ${info.n?'':'zero'}">
      <div class="dl-flame" aria-hidden="true">${ico('flame')}</div>
      <div class="dl-count"><b>${num(info.n)}</b><span>${t('Tage in Folge')}</span></div>
      <p class="dl-lead">${lead}</p>
    </header>
    <section class="dl-sec">
      <div class="dl-sh"><h3>${t('Diese Woche')}</h3><span>${info.alive?`${t('Tag')} ${info.n}`:t('Neue Serie')}</span></div>
      <ol class="dl-days">${week}</ol>
    </section>
    <section class="dl-sec">
      <div class="dl-sh"><h3>${t('Belohnungen')}</h3><span>${t('Tag 7 gibt es extra')}</span></div>
      <ol class="dl-rws">${rewards}</ol>
    </section>
    <div class="dl-foot">
      ${claim}
      <p class="dl-note">${ico('info')} ${t('Jeden Tag abholen hält die Serie am Laufen. Ein verpasster Tag startet wieder bei 1.')}</p>
    </div>
  </div>`);
};
S.streak.bind=p=>{
  const b=p.querySelector('[data-dl-claim]');if(!b)return;
  b.onclick=async()=>{
    if(b.disabled)return;b.disabled=true;
    const rc=b.getBoundingClientRect();
    try{
      const r=await AW.claimStreak()||{};
      streakBadgeSync();
      if(SCR.cur&&SCR.cur.name==='streak')render();
      if(!reduceMotion())await new Promise(x=>setTimeout(x,240));
      flyBits(rc,ico('ruby'),Math.max(3,Math.min(10,Math.round((r.rubys||20)/25))),26);
      dlConfetti($('#scrP'));
      toast(`${t('Tag')} ${r.n||1}: +${r.rubys||0} ${t('Rubys')}${r.plus_days?` · ${r.plus_days} ${t('Tage')} AntWars +`:''}`,'good');
    }catch(e){b.disabled=false;toastErr(e)}
  };
};
