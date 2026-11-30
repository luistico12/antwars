/* OAuth-Rückkehr: „Identity already exists“ → Fallback auf Anmeldung statt Verknüpfung (Supabase-SDK ist gemockt). */
const {chromium}=require('playwright');const path=require('path');let fails=0;
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
const MOCK=`window.supabase={createClient(){const a={calls:[]};window.__calls=a.calls;
 const q=()=>({select:()=>q(),eq:()=>q(),maybeSingle:async()=>({data:null,error:null}),then:r=>r({data:[],error:null})});
 return{from:()=>q(),rpc:async()=>({data:null,error:null}),channel:()=>({on(){return this},subscribe(){return this}}),removeChannel(){},
  auth:{getSession:async()=>({data:{session:null}}),onAuthStateChange(){},
   signInAnonymously:async()=>{a.calls.push('anon');return{data:{user:{id:'u1',is_anonymous:true}},error:null}},
   linkIdentity:async o=>{a.calls.push('link:'+o.provider);return{error:null}},
   signInWithOAuth:async o=>{a.calls.push('signin:'+o.provider);return{error:null}}}}}}`;
(async()=>{
  const b=await chromium.launch();
  async function run(qs,prov){
    const pg=await (await b.newContext()).newPage();
    await pg.route('**/config.js',r=>r.fulfill({body:'window.AW_CONFIG={SUPABASE_URL:"https://x.supabase.co",SUPABASE_ANON_KEY:"k"}',contentType:'text/javascript'}));
    await pg.route('**/supabase.min.js',r=>r.fulfill({body:MOCK,contentType:'text/javascript'}));
    await pg.addInitScript(p=>{if(p)sessionStorage.setItem('aw_oauth',p)},prov);
    await pg.goto('file://'+path.resolve(__dirname,'../index.html')+qs);
    await pg.waitForFunction(()=>typeof AW!=='undefined'&&AW.ready,null,{timeout:15000});await pg.waitForTimeout(500);
    return{calls:await pg.evaluate(()=>window.__calls||[]),url:await pg.evaluate(()=>location.search+location.hash)};
  }
  let r=await run('?error=server_error&error_code=identity_already_exists&error_description=Identity+is+already+linked','github');
  ok(r.calls.includes('signin:github'),'bereits verknüpft → signInWithOAuth(github): '+r.calls);ok(r.url==='','Adresse gesäubert');
  r=await run('#error=access_denied&error_code=otp_expired&error_description=abgelaufen','github');
  ok(!r.calls.some(c=>c.startsWith('signin')),'anderer Fehler → kein Fallback: '+r.calls);
  r=await run('','');ok(r.calls.join()==='anon','ohne Fehler: nur anonyme Anmeldung');
  await b.close();process.exit(fails?1:0);
})().catch(e=>{console.error(e);process.exit(1)});
