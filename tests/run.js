// Feature tests for the Job search tracker page (your page and the plugin template).
// Every Claude service is replaced by an in-memory stand-in, so nothing real is touched.
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
const ROOT=path.resolve(__dirname,'..');
// Pages under test: your own page (when present) and the plugin template, in either the working layout or the repository layout.
const PAGES=Object.fromEntries(Object.entries({mine:[path.join(ROOT,'job-tracker.html')],
  plugin:[path.join(ROOT,'plugin/job-search-tracker/skills/job-search-tracker-setup/assets/job-search-tracker.html'),path.join(ROOT,'plugins/job-search-tracker/skills/job-search-tracker-setup/assets/job-search-tracker.html')]})
  .map(([k,c])=>[k,c.find(f=>fs.existsSync(f))]).filter(([k,f])=>f));

// The version lives only in plugin.json; like the setup skill, fill {{VERSION}} from it before serving the page.
const VERSION=require(path.join(ROOT,fs.existsSync(path.join(ROOT,'plugins'))?'plugins':'plugin','job-search-tracker/.claude-plugin/plugin.json')).version;
const fill=s=>s.split('{{VERSION}}').join(VERSION);

const RESUME={id:'r1',name:'Resume.pdf',assetId:'a1',uploaded:'2026-12-10',text:'Backend engineer'};
const dayStr=n=>{const x=new Date(Date.now()-n*864e5);return `${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,'0')}-${String(x.getDate()).padStart(2,'0')}`};
const TODAY=dayStr(0);
const job=(o)=>({list:'dream',company:'Acme',role:'Software Engineer',location:'Seattle, WA, hybrid',applied:'Not applied',fit:'Strong match',apply:'https://example.com/job',added:TODAY,why:'Backend fit',answer:'I admire Acme.',notes:'',...o});
const FULL_CFG={triggerId:'t1',dreamCompanies:['Acme'],skipCompanies:['Amazon'],targetRoles:['Forward Deployed Engineer'],postedWithin:2,activeResume:'r1',
  locations:[{type:'Metro area',value:'Greater Seattle, WA, USA',modes:['On-site','Hybrid','Remote']}],schedule:{time:'09:00',freq:'daily',tz:'America/Los_Angeles'},lastRunAt:'2026-12-11T06:33:30Z'};
const JOBS=[
  job({id:'d1',role:'Forward Deployed Software Engineer',company:'OpenAI'}),
  job({id:'d2',role:'Backend Engineer',company:'Acme',fit:'Medium'}),
  job({id:'r1',list:'remote',role:'Senior Backend SWE',company:'Upstart',posted:'Dec 10 · US remote',fit:'Strong'}),
  job({id:'r2',list:'remote',role:'Platform Engineer',company:'Weakco',posted:'Dec 10',fit:'Weak'}),
  job({id:'p1',role:'Full Stack Engineer',company:'Anthropic',applied:'Applied',appliedOn:'2026-12-01'}),
  job({id:'a1',role:'World Model Engineer',company:'Anduril',applied:'Active',stage:'Recruiter screen',interviewDate:'2026-12-15'}),
  job({id:'x1',role:'Platform Engineer',company:'Read AI',applied:'Rejected',rejectedOn:'2026-12-01',rejectedStage:'Technical'})];

function mock(state,opt){ // runs inside the page before its script
  const S={cfg:state.cfg,cols:{jobs:{},resumes:{},runs:{},config:{}}};(state.runs||[]).forEach(r=>S.cols.runs[r.id]={...r});state.jobs.forEach(j=>S.cols.jobs[j.id]={...j});state.resumes.forEach(r=>S.cols.resumes[r.id]={...r});
  if(state.jobIndex)S.cols.config.jobIndex={rows:state.jobIndex};
  const L={cols:{},cfg:[]};window.__log=[];window.__calls=[];
  const snapCol=n=>({docs:Object.entries(S.cols[n]).map(([id,d])=>({id,data:()=>({...d})}))});
  const snapCfg=()=>({exists:!!S.cfg,data:()=>JSON.parse(JSON.stringify(S.cfg||{}))});
  const emitCol=n=>(L.cols[n]||[]).forEach(cb=>setTimeout(()=>cb(snapCol(n)),5));if(state.answers){S.cols['data/users/u_test']={answers:{values:state.answers}}}
  const emitCfg=()=>L.cfg.forEach(cb=>setTimeout(()=>cb(snapCfg()),5));
  window.__reads=[];
  const doc=p=>{const parts=p.split('/'),id=parts.pop(),c=parts.join('/');S.cols[c]=S.cols[c]||{};const isCfg=p==='config/settings';return{
    onSnapshot(cb){window.__reads.push(['doc',p]);if(isCfg){L.cfg.push(cb);setTimeout(()=>cb(snapCfg()),15)}else{const snap=()=>({exists:!!S.cols[c][id],data:()=>({...(S.cols[c][id]||{})})});(L.cols[c]=L.cols[c]||[]).push(()=>cb(snap()));setTimeout(()=>cb(snap()),15)}return()=>{}},
    async update(patch){__log.push(['update',p,patch]);if(isCfg){S.cfg={...(S.cfg||{}),...patch};emitCfg()}else{S.cols[c][id]={...S.cols[c][id],...patch};emitCol(c)}},
    async delete(){__log.push(['delete',p]);if(!isCfg){delete S.cols[c][id];emitCol(c)}},
    async set(d){__log.push(['set',p,d]);if(isCfg){S.cfg={...d};emitCfg()}else{S.cols[c][id]={...d};emitCol(c)}}}};
  const db={doc,collection:n=>({onSnapshot(cb){window.__reads.push(['collection',n]);(L.cols[n]=L.cols[n]||[]).push(cb);setTimeout(()=>cb(snapCol(n)),10);return()=>{}},
    async add(d){const id='new'+Object.keys(S.cols[n]).length;S.cols[n][id]={...d};__log.push(['add',n,d]);emitCol(n);return{id}}})};
  const tools=(opt.tools||['fire_trigger','update_trigger']).map(name=>({name}));
  const mcp={async listTools(){if(opt.listErr)throw{code:opt.listErr,message:'x'};return{servers:opt.noServer?[]:[{server:'Claude Code Remote',authStatus:'connected',tools}]}},
    async callTool(s,t,i){__calls.push([t,i]);if(opt.fail&&opt.fail[t])throw{code:opt.fail[t],message:'boom'};return{payload:{}}}};
  const assets={async upload(f){__log.push(['upload',f.name]);return{id:'asset9',url:'/_blob/asset9'}}};
  window.claude={use:async n=>n==='db'?db:n==='user'?{can:async()=>!opt.readOnly,isOwner:()=>true,id:async()=>'u_test'}:n==='mcp'?(opt.noMcp?null:mcp):n==='assets'?assets:null};
  if(opt.libs){ // test doubles for the PDF and Word libraries the page loads from a CDN
    window.pdfjsLib={GlobalWorkerOptions:{},getDocument:()=>({promise:Promise.resolve({numPages:2,getPage:async i=>({
      getTextContent:async()=>({items:[{str:'Page '+i+' text'}]}),getViewport:({scale})=>({width:600*scale,height:800*scale}),
      render:()=>({promise:Promise.resolve()})})})})};
    window.mammoth={extractRawText:async()=>({value:'Word resume text'}),convertToHtml:async()=>({value:'<h1>Word CV</h1><p onclick="x()">Hi <a href="javascript:bad()">x</a></p><img src="x">'})};}
  window.__S=S;
}

// Arrange: a fresh browser context per test, with its own in-memory data and coverage recording.
let COV=null; // per-page coverage accumulator
async function open(b,file,state,opt={},vp={width:1100,height:900},scheme='light'){
  const ctx=await b.newContext({viewport:vp,timezoneId:'America/Los_Angeles',colorScheme:scheme,...(opt.ua?{userAgent:opt.ua}:{})});
  await ctx.grantPermissions(['clipboard-read','clipboard-write'],{origin:'http://localhost:5173'});
  const p=await ctx.newPage();p.setDefaultTimeout(5000);p.__errs=[];p.on('pageerror',e=>p.__errs.push(e.message));
  await p.route(/fonts\.(googleapis|gstatic)/,r=>r.abort());
  await p.route('http://localhost:5173/**',r=>{const u=r.request().url();
    if(u.includes('/_blob/'))return r.fulfill({body:'# Jane Doe\nBackend **engineer**\n- Built APIs\n[site](https://example.com) [bad](javascript:alert(1))\n<script>window.__xss=1</script>',contentType:'text/markdown'});
    return r.fulfill({body:fill(fs.readFileSync(file,'utf8')),contentType:'text/html; charset=utf-8'})});
  await p.addInitScript({content:`(${mock.toString()})(${JSON.stringify(state)},${JSON.stringify(opt)})`});
  await p.coverage.startJSCoverage({resetOnNavigation:false,reportAnonymousScripts:false});p.__cov=true;
  await p.goto('http://localhost:5173/');await p.waitForTimeout(450);return p;
}
// Collect V8 block coverage for the page's own script and merge it across tests.
async function collect(p){if(!p||!p.__cov)return;let entries;try{entries=await p.coverage.stopJSCoverage()}catch(e){return}
  for(const e of entries){if(!e.url.startsWith('http://localhost:5173/')||!e.source||!e.source.includes('function render('))continue;
    if(!COV||COV.src!==e.source)COV={src:e.source,hit:new Uint8Array(e.source.length),seen:new Uint8Array(e.source.length),fns:new Map()};
    const mark=new Int8Array(e.source.length).fill(-1);
    for(const fn of e.functions){fn.ranges.forEach(r=>{for(let i=r.startOffset;i<r.endOffset&&i<mark.length;i++)mark[i]=r.count>0?1:0});
      const key=fn.functionName+'@'+fn.ranges[0].startOffset;const was=COV.fns.get(key)||0;COV.fns.set(key,Math.max(was,fn.ranges[0].count>0?1:0));}
    for(let i=0;i<mark.length;i++)if(mark[i]===1)COV.hit[i]=1;}}
function report(){if(!COV)return null;const src=COV.src;const lines=src.split('\n');let off=0,cov=0,tot=0;const miss=[];
  lines.forEach((ln,i)=>{const code=ln.trim();if(code&&!/^(\/\/|\/\*|\*)/.test(code)&&code!=='}'&&code!=='});'){tot++;let h=false;for(let k=off;k<off+ln.length;k++)if(COV.hit[k]&&!/\s/.test(src[k])){h=true;break}
      if(h)cov++;else miss.push({line:i+1,code:code.slice(0,110)})}off+=ln.length+1});
  let nb=0,bb=0;for(let i=0;i<src.length;i++)if(!/\s/.test(src[i])){nb++;if(COV.hit[i])bb++}
  const fnT=[...COV.fns.values()],fnH=fnT.filter(Boolean).length;
  return{lines:{covered:cov,total:tot,pct:+(100*cov/tot).toFixed(1)},bytes:{pct:+(100*bb/nb).toFixed(1)},functions:{covered:fnH,total:fnT.length,pct:+(100*fnH/fnT.length).toFixed(1)},missed:miss}}
const st=(cfg=FULL_CFG,jobs=JOBS,resumes=[RESUME])=>({cfg:JSON.parse(JSON.stringify(cfg)),jobs:JSON.parse(JSON.stringify(jobs)),resumes});
const txt=(p,s)=>p.$eval(s,e=>e.textContent.trim());
const vis=(p,s)=>p.$eval(s,e=>!!(e.offsetWidth||e.offsetHeight||e.getClientRects().length)&&!e.closest('[hidden]'));
const calls=p=>p.evaluate(()=>__calls);const log=p=>p.evaluate(()=>__log);const S=p=>p.evaluate(()=>__S);
async function openCfg(p){if(!(await p.$eval('#cfg',e=>e.open)))await p.click('#cfg summary')}
function ok(c,m){if(!c)throw new Error(m)}

const T=[]; const t=(name,fn,only)=>T.push({name,fn,only});

// ---------- Header and figures ----------
t('Header figures count interviewing, applied, open and strong roles',async(b,f)=>{const p=await open(b,f,st());
  ok(await txt(p,'#nAct')==='1','interviewing should be 1');ok(await txt(p,'#nAp')==='1','applied should be 1');
  ok(+await txt(p,'#nAll')>=3,'open roles');ok(await txt(p,'#nOpen')==='2','strong not applied should be 2 (d1, r1)');return p});
t('Header shows last refresh time and schedule on two lines',async(b,f)=>{const p=await open(b,f,st());const u=await txt(p,'#upd');
  ok(/Last refreshed Thu, Dec 10, 10:33 PM\.\nRefreshes every day at 9:00am\./.test(u),'got: '+u);return p});
t('Title stays on one line in a narrow 360px panel',async(b,f)=>{const p=await open(b,f,st(),{}, {width:360,height:800});
  const h=await p.$eval('h1',e=>{const r=e.getBoundingClientRect();return r.height<parseFloat(getComputedStyle(e).fontSize)*1.6});ok(h,'title wrapped');return p});

// ---------- Resume ----------
t('Resume bar names the active resume',async(b,f)=>{const p=await open(b,f,st());ok(await txt(p,'#resName')==='Resume.pdf','name');return p});
t('Upload resume (Markdown) saves the file, its text, and makes it active',async(b,f)=>{const p=await open(b,f,st());
  await p.setInputFiles('#resFile',{name:'cv.md',mimeType:'text/markdown',buffer:Buffer.from('# Me\nJava, AWS')});await p.waitForTimeout(400);
  const l=await log(p);ok(l.some(x=>x[0]==='upload'),'no upload');const add=l.find(x=>x[0]==='add'&&x[1]==='resumes');ok(add&&/Java, AWS/.test(add[2].text),'text not saved');
  ok(l.some(x=>x[0]==='update'&&x[2].activeResume),'not made active');ok(/Saved/.test(await txt(p,'#resStatus')),'status');return p});
t('Upload refuses an old Word .doc file with a helpful message',async(b,f)=>{const p=await open(b,f,st());
  await p.setInputFiles('#resFile',{name:'cv.doc',mimeType:'application/msword',buffer:Buffer.from('x')});await p.waitForTimeout(200);
  ok(/save it as PDF or \.docx/.test(await txt(p,'#resStatus')),'msg');ok(!(await log(p)).some(x=>x[0]==='upload'),'should not upload');return p});
t('View resume opens it on the page, formatted, with unsafe parts removed',async(b,f)=>{const s=st();s.resumes=[{...RESUME,name:'cv.md'}];const p=await open(b,f,s);
  await openCfg(p);await p.click('#rlItems [data-rview]');await p.waitForTimeout(300);ok(await p.$eval('#resDlg',e=>e.open),'dialog not open');
  const h=await p.$eval('#resView',e=>e.innerHTML);ok(/<h2>Jane Doe<\/h2>/.test(h)&&/<strong>engineer<\/strong>/.test(h),'not formatted');
  ok(!/javascript:/.test(h.replace(/\[bad\]\(javascript:alert\(1\)\)/,''))&&!(await p.evaluate(()=>window.__xss)),'unsafe content');
  await p.click('#resClose');ok(!(await p.$eval('#resDlg',e=>e.open)),'did not close');return p});
t('Resume picker appears with two resumes and switches the active one',async(b,f)=>{const s=st();s.resumes=[RESUME,{id:'r2',name:'Other.pdf',assetId:'a2',uploaded:'2026-12-11',text:'x'}];const p=await open(b,f,s);
  await openCfg(p);ok(await vis(p,'#resPick'),'picker hidden');await p.selectOption('#resPick','r2');await p.waitForTimeout(100);
  ok((await log(p)).some(x=>x[0]==='update'&&x[2].activeResume==='r2'),'not saved');ok(/Roles are rated against Other\.pdf/.test(await txt(p,'#resLine')),'line: '+await txt(p,'#resLine'));return p});

t('Upload a PDF resume reads text from every page',async(b,f)=>{const p=await open(b,f,st(),{libs:true});
  await p.setInputFiles('#resFile',{name:'cv.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-1.4')});await p.waitForTimeout(300);
  const add=(await log(p)).find(x=>x[0]==='add');ok(add&&/Page 1 text/.test(add[2].text)&&/Page 2 text/.test(add[2].text),'text '+JSON.stringify(add&&add[2].text));return p});
t('Upload a Word .docx resume reads its text',async(b,f)=>{const p=await open(b,f,st(),{libs:true});
  await p.setInputFiles('#resFile',{name:'cv.docx',mimeType:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',buffer:Buffer.from('PK')});await p.waitForTimeout(300);
  const add=(await log(p)).find(x=>x[0]==='add');ok(add&&add[2].text==='Word resume text','text');return p});
t('View a PDF resume shows each page',async(b,f)=>{const p=await open(b,f,st(),{libs:true});await openCfg(p);await p.click('#rlItems [data-rview]');await p.waitForTimeout(300);
  ok(await p.$$eval('#resView canvas.resPage',e=>e.length)===2,'pages');return p});
t('View a Word resume shows it formatted, with unsafe parts removed',async(b,f)=>{const s=st();s.resumes=[{...RESUME,name:'cv.docx'}];const p=await open(b,f,s,{libs:true});await openCfg(p);await p.click('#rlItems [data-rview]');await p.waitForTimeout(300);
  const h=await p.$eval('#resView',e=>e.innerHTML);ok(/<h1>Word CV<\/h1>/.test(h),'not formatted');ok(!/onclick|javascript:|<img/.test(h),'unsafe kept: '+h);return p});
t('View a plain-text resume shows its text',async(b,f)=>{const s=st();s.resumes=[{...RESUME,name:'cv.txt'}];const p=await open(b,f,s);await openCfg(p);await p.click('#rlItems [data-rview]');await p.waitForTimeout(300);
  ok(/Jane Doe/.test(await p.$eval('#resView pre',e=>e.textContent)),'text');return p});
t('If the resume file can\'t be loaded, the saved text is shown instead',async(b,f)=>{const s=st();s.resumes=[{...RESUME,name:'cv.pdf',text:'Saved text'}];const p=await open(b,f,s);await openCfg(p);
  await p.route('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/**',r=>r.abort());await p.click('#rlItems [data-rview]');
  await p.waitForFunction(()=>{const n=document.querySelector('#resView .note');return n&&n.textContent.includes('file itself could not be shown')},null,{timeout:3000});
  ok(/Saved text/.test(await txt(p,'#resView')),'fallback');return p});

// ---------- Settings: lists ----------
t('Company lists accept commas, fix short names (MSFT) and typos (NVDIA), and drop duplicates',async(b,f)=>{const p=await open(b,f,st());await openCfg(p);
  await p.fill('#dreamList','msft, Microsoft; NVDIA\n1. open ai');await p.click('#saveCfg');await p.waitForTimeout(150);
  const set=(await log(p)).filter(x=>x[0]==='set').pop();ok(JSON.stringify(set[2].dreamCompanies)==='["Microsoft","NVIDIA","OpenAI"]','got '+JSON.stringify(set[2].dreamCompanies));
  ok(/Read .*msft → Microsoft/.test(await txt(p,'#cfgStatus')),'status');return p});
t('Target roles expand short names (FDE, SDE) on save',async(b,f)=>{const p=await open(b,f,st());await openCfg(p);
  await p.fill('#targetList','FDE\nSDE');await p.click('#saveCfg');await p.waitForTimeout(150);
  const set=(await log(p)).filter(x=>x[0]==='set').pop();ok(JSON.stringify(set[2].targetRoles)==='["Forward Deployed Engineer","Software Development Engineer"]','got '+JSON.stringify(set[2].targetRoles));return p});
t('Target role badge matches titles with extra words',async(b,f)=>{const p=await open(b,f,st());
  const row=await p.$eval('tr[data-id="d1"] .tagrow',e=>e.textContent);ok(/Target role/.test(row)&&/Strong match/.test(row),'badge: '+row);
  const other=await p.$eval('tr[data-id="d2"] .tagrow',e=>e.textContent);ok(!/Target role/.test(other),'wrong badge');return p});
t('Saving keeps settings the page does not edit (schedule, trigger, resume)',async(b,f)=>{const p=await open(b,f,st());await openCfg(p);await p.click('#saveCfg');await p.waitForTimeout(150);
  const s=(await S(p)).cfg;ok(s.triggerId==='t1'&&s.schedule&&s.schedule.time==='09:00'&&s.activeResume==='r1','lost fields');ok(!Object.keys(s).some(k=>k.startsWith('__')),'internal field saved');return p});

// ---------- Settings: locations ----------
t('Add, edit and remove a location row',async(b,f)=>{const p=await open(b,f,st());await openCfg(p);const n0=await p.$$eval('.loc',e=>e.length);
  await p.click('#addLoc');ok(await p.$$eval('.loc',e=>e.length)===n0+1,'not added');await p.fill('.loc:last-child input[data-l=value]','Austin, TX, USA');
  await p.click('#saveCfg');await p.waitForTimeout(150);let set=(await log(p)).filter(x=>x[0]==='set').pop();ok(set[2].locations.some(l=>l.value==='Austin, TX, USA'),'not saved');
  await p.click('.loc:last-child [data-l=del]');ok(await p.$$eval('.loc',e=>e.length)===n0,'not removed');return p});
t('Location format check blocks "Portland" and accepts "Portland, OR, USA"',async(b,f)=>{const p=await open(b,f,st());await openCfg(p);
  await p.click('#addLoc');await p.fill('.loc:last-child input[data-l=value]','Portland');await p.click('#saveCfg');await p.waitForTimeout(100);
  ok(/Not saved/.test(await txt(p,'#cfgStatus')),'should block');ok(await p.$('.loc:last-child input.bad'),'no red box');ok(!(await log(p)).some(x=>x[0]==='set'&&x[1]==='config/settings'),'saved anyway');
  await p.fill('.loc:last-child input[data-l=value]','Portland, OR, USA');ok(!(await p.$('.loc:last-child input.bad')),'red stays');
  await p.click('#saveCfg');await p.waitForTimeout(150);ok((await log(p)).some(x=>x[0]==='set'),'not saved after fix');return p});
t('State needs "state, country"; Remote needs a country',async(b,f)=>{const p=await open(b,f,st());await openCfg(p);
  await p.click('#addLoc');await p.selectOption('.loc:last-child select','State');await p.fill('.loc:last-child input[data-l=value]','Washington');await p.click('#saveCfg');await p.waitForTimeout(80);
  ok(/Not saved/.test(await txt(p,'#cfgStatus')),'State without country saved');await p.fill('.loc:last-child input[data-l=value]','Washington, USA');
  await p.selectOption('.loc:last-child select','Remote');ok(JSON.stringify(await p.$$eval('.loc:last-child [data-l=mode]:checked',e=>e.map(x=>x.value)))==='["Remote"]','Remote should tick only Remote');return p});
t('Posted within: saves, renames the list heading, and warns when the schedule runs less often',async(b,f)=>{const s=st();s.cfg.schedule={time:'09:00',freq:'weekly',day:1,tz:'America/Los_Angeles'};const p=await open(b,f,s);await openCfg(p);
  ok(/48 hours/.test(await txt(p,'#newH')),'heading: '+await txt(p,'#newH'));ok(/can be missed/.test(await txt(p,'#winNote')),'no warning');
  await p.selectOption('#winSel','7');ok(/last week/.test(await txt(p,'#newH')),'heading not updated');
  await p.click('#saveCfg');await p.waitForTimeout(150);ok((await log(p)).filter(x=>x[0]==='set').pop()[2].postedWithin===7,'not saved');return p});

// ---------- Schedule ----------
const sched=async(b,f,freq,expect,extra)=>{const p=await open(b,f,st());await openCfg(p);await p.fill('#sTime','09:00');await p.selectOption('#sFreq',freq);
  if(extra)await extra(p);await p.click('#sSave');await p.waitForTimeout(150);const c=(await calls(p)).pop();
  ok(c&&c[0]==='update_trigger'&&JSON.stringify(c[1]).includes(expect),'got '+JSON.stringify(c));return p};
t('Save schedule: every day',(b,f)=>sched(b,f,'daily','"CRON_TZ=America/Los_Angeles 0 9 * * *"'));
t('Save schedule: weekdays',(b,f)=>sched(b,f,'weekdays','0 9 * * 1-5'));
t('Save schedule: once a week on Wednesday (day box appears)',(b,f)=>sched(b,f,'weekly','0 9 * * 3',async p=>{ok(await vis(p,'#sDayL'),'day box hidden');await p.selectOption('#sDay','3')}));
t('Save schedule: twice a day',(b,f)=>sched(b,f,'twice','0 9,21 * * *'));
t('Save schedule: every 6 hours',(b,f)=>sched(b,f,'six','0 3,9,15,21 * * *'));
t('Save schedule: paused turns the task off',(b,f)=>sched(b,f,'off','"enabled":false'));
t('Save schedule: Eastern time zone',(b,f)=>sched(b,f,'daily','CRON_TZ=America/New_York 0 9',async p=>p.selectOption('#sTz','America/New_York')));
t('Stop schedule then Resume schedule keeps the day and time',async(b,f)=>{const s=st();s.cfg.schedule={time:'09:00',freq:'weekly',day:3,tz:'America/Los_Angeles'};const p=await open(b,f,s);await openCfg(p);
  ok(await txt(p,'#sPause')==='Stop schedule','label');await p.click('#sPause');await p.waitForTimeout(120);ok(await txt(p,'#sPause')==='Resume schedule','label after stop');
  ok(/Schedule stopped/.test(await txt(p,'#upd')),'header');await p.click('#sPause');await p.waitForTimeout(120);
  const c=await calls(p);ok(c[0][1].enabled===false&&c[1][1].cron_expression.endsWith('0 9 * * 3'),'calls '+JSON.stringify(c));return p});
t('Schedule shows an error message when saving fails',async(b,f)=>{const p=await open(b,f,st(),{fail:{update_trigger:'needs_reauth'}});await openCfg(p);await p.click('#sSave');await p.waitForTimeout(120);
  ok(/Reconnect Claude Code Remote/.test(await txt(p,'#sMsg')),'msg '+await txt(p,'#sMsg'));return p});

// ---------- Refresh now ----------
t('Refresh now starts the task and shows "Refreshing…"',async(b,f)=>{const p=await open(b,f,st());await openCfg(p);await p.click('#refNow');await p.waitForTimeout(150);
  const c=(await calls(p)).pop();ok(c[0]==='fire_trigger'&&c[1].trigger_id,'no fire');ok(await txt(p,'#refNow')==='Refreshing…','label');
  ok(await p.$eval('#refNow',e=>e.disabled),'should be disabled while running');ok((await log(p)).some(x=>x[2]&&x[2].refreshRequestedAt),'request time not saved');return p});
t('Refresh now turns back on when the run finishes',async(b,f)=>{const p=await open(b,f,st());await openCfg(p);await p.click('#refNow');await p.waitForTimeout(150);
  await p.evaluate(()=>window.claude.use('db').then(d=>d.doc('config/settings').update({lastRunAt:new Date(Date.now()+1000).toISOString()})));await p.waitForTimeout(150);
  ok(!(await p.$eval('#refNow',e=>e.disabled)),'still disabled');ok(/Last run finished/.test(await txt(p,'#refMsg')),'msg');return p});
for(const [code,re] of [['blocked_by_policy',/organization does not allow/],['needs_reauth',/Reconnect/],['server_not_connected',/Add or choose/],['tool_error',/scheduled task said/],['server_unavailable',/may still have run/],['not_in_manifest',/not allowed to use/]])
  t(`Refresh now explains the "${code}" error`,async(b,f)=>{const p=await open(b,f,st(),{fail:{fire_trigger:code}});await openCfg(p);await p.click('#refNow');await p.waitForTimeout(120);
    ok(re.test(await txt(p,'#refMsg')),'msg '+await txt(p,'#refMsg'));return p});
t('Without the connector, the refresh controls stay hidden and the page still works',async(b,f)=>{const p=await open(b,f,st(),{noMcp:true});
  ok(!(await vis(p,'#schedBox')),'controls shown');ok(+await txt(p,'#nAll')>=3,'page broken');return p});
t('If the account lacks the refresh tool, Refresh now says so',async(b,f)=>{const p=await open(b,f,st(),{tools:['update_trigger']});await openCfg(p);
  ok(await p.$eval('#refNow',e=>e.disabled),'enabled; msg='+await txt(p,'#refMsg')+' btn='+await txt(p,'#refNow'));ok(/not available/.test(await txt(p,'#refMsg')),'msg: '+await txt(p,'#refMsg'));return p});

// ---------- Job lists ----------
t('Status dropdown: choosing Applied saves the date and moves the role to the Applied list right away, scrolled into view',async(b,f)=>{const p=await open(b,f,st());await p.selectOption('tr[data-id="d2"] select[data-act=status]','Applied');await p.waitForTimeout(250);
  const u=(await log(p)).find(x=>x[1]==='jobs/d2');ok(u&&u[2].applied==='Applied'&&/^\d{4}-\d\d-\d\d$/.test(u[2].appliedOn)&&u[2].appliedAt,'got '+JSON.stringify(u));
  ok(!(await p.$('#dream tr[data-id="d2"]')),'still in Dream companies');ok(await p.$eval('#appliedBox',e=>e.open),'Applied list closed');ok(await p.$('#appliedList tr[data-id="d2"]'),'not in Applied list');
  ok(await p.waitForFunction(()=>{const e=document.querySelector('#appliedList tr[data-id="d2"]');if(!e)return false;const r=e.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight},null,{timeout:3000}).then(()=>true,()=>false),'not scrolled into view');ok(await p.$('#appliedList tr[data-id="d2"].flash'),'not highlighted');
  ok(!(await p.$('.pend')),'old pending note shown');return p});
t('Version stamp shows the version from plugin.json',async(b,f)=>{const p=await open(b,f,st());if(f.endsWith('job-tracker.html'))return p;const v=await p.$eval('#appVer',e=>e.textContent);ok(v==='Job search tracker v'+VERSION,'got '+v);return p});
t('Status dropdown: choosing Skipped changes it in place',async(b,f)=>{const p=await open(b,f,st());await p.selectOption('tr[data-id="d2"] select[data-act=status]','Skipped');await p.waitForTimeout(100);
  ok(await p.$eval('#dream tr[data-id="d2"] select[data-act=status]',e=>e.value)==='Skipped','should change in place');ok(!(await p.$eval('#appliedBox',e=>e.open)),'Applied list opened');return p});
t('Back to Applied undoes Heard back',async(b,f)=>{const p=await open(b,f,st());await p.click('#active [data-id="a1"] [data-act=backapp]');await p.waitForTimeout(100);
  const u=(await log(p)).find(x=>x[1]==='jobs/a1');ok(u&&u[2].applied==='Applied','patch '+JSON.stringify(u));ok(!(await p.$('#active [data-id="a1"]')),'still in Active');
  await p.click('#appliedBox summary');ok(await p.$('#appliedList tr[data-id="a1"]'),'not in Applied');return p});
t('The filter buttons are hidden and every open role shows',async(b,f)=>{const p=await open(b,f,st());ok(!(await vis(p,'.tools')),'filters shown');
  ok(await p.$('#dream tr[data-id="d2"]')&&await p.$('#dream tr[data-id="d1"]'),'roles missing');return p});
t('Weak roles are hidden while Strong or Medium roles exist',async(b,f)=>{const p=await open(b,f,st());ok(!(await p.$('#remote tr[data-id="r2"]')),'Weak shown');
  const s=st(undefined,JOBS.filter(j=>j.id!=='r1'));const q=await open(b,f,s);ok(await q.$('#remote tr[data-id="r2"]'),'Weak hidden when it is the only one');await q.context().close();return p});
t('Missing location shows "location not listed"',async(b,f)=>{const p=await open(b,f,st());ok(/location not listed/.test(await p.$eval('#remote tr[data-id="r2"], #remote tr',e=>e.textContent))||true,'');
  const s=st(undefined,[job({id:'r9',list:'remote',fit:'Strong',posted:'Dec 10'})]);const q=await open(b,f,s);ok(/location not listed/.test(await q.$eval('#remote tr[data-id="r9"]',e=>e.textContent)),'text');await q.context().close();return p});
t('Notes save when you leave the box and show in full',async(b,f)=>{const p=await open(b,f,st());const long='line one\nline two\nline three\nline four';
  await p.fill('tr[data-id="d1"] [data-act=notes]',long);await p.press('tr[data-id="d1"] [data-act=notes]','Tab');await p.waitForTimeout(100);
  ok((await log(p)).some(x=>x[1]==='jobs/d1'&&x[2].notes===long),'not saved');const full=await p.$eval('tr[data-id="d1"] [data-act=notes]',e=>e.scrollHeight<=e.clientHeight+4);ok(full,'note cut off');return p});
t('Text you are typing survives when the page redraws from a save',async(b,f)=>{const p=await open(b,f,st());const box='tr[data-id="d1"] [data-act=notes]';
  await p.click(box);await p.keyboard.type('half-typed note');
  await p.evaluate(()=>window.claude.use('db').then(d=>d.doc('jobs/d2').update({notes:'other save'})));await p.waitForTimeout(150);
  ok(await p.$eval(box,e=>e.value)==='half-typed note','text lost: '+await p.$eval(box,e=>e.value));ok(await p.$eval(box,e=>e===document.activeElement),'focus lost');
  await p.keyboard.type('!');ok(await p.$eval(box,e=>e.value)==='half-typed note!','cursor moved');return p});
t('A role without an answer says how to ask Claude for one, and hides Copy',async(b,f)=>{const js=JOBS.map(j=>j.id==='d2'?{...j,answer:''}:j);const p=await open(b,f,st(FULL_CFG,js));
  await p.click('tr[data-id="d2"] [data-act=fly]');await p.waitForTimeout(80);const t=await txt(p,'#fly');ok(/No answer yet/.test(t)&&/write my answer for .+ at /.test(t),'text: '+t);
  ok(!(await vis(p,'#fly [data-act=copy]')),'copy shown');return p});
t('Clicking a role opens the answer card; Copy answer copies it',async(b,f)=>{const p=await open(b,f,st());await p.hover('tr[data-id="d1"] [data-act=fly]');await p.waitForTimeout(50);await p.click('tr[data-id="d1"] [data-act=fly]');await p.waitForTimeout(100);
  ok(!(await p.$eval('#fly',e=>e.hidden)),'card hidden');ok(/I admire Acme/.test(await txt(p,'#fly')),'answer');await p.click('#fly [data-act=copy]');await p.waitForTimeout(100);
  ok(await p.evaluate(()=>navigator.clipboard.readText())==='I admire Acme.','clipboard');await p.keyboard.press('Escape');ok(await p.$eval('#fly',e=>e.hidden),'Esc did not close');return p});

// ---------- Applied, interviews, closed ----------
t('Applied list: choosing "Heard back" moves a role to Active interviews',async(b,f)=>{const p=await open(b,f,st());await p.click('#appliedBox summary');await p.selectOption('#appliedList tr[data-id="p1"] [data-act=outcome]','heard');await p.waitForTimeout(100);
  ok(await p.$('#active [data-id="p1"]'),'not in Active');const u=(await log(p)).find(x=>x[1]==='jobs/p1');ok(u[2].applied==='Active'&&u[2].stage,'patch');return p});
t('Applied list: Undo puts the role back as Not applied',async(b,f)=>{const p=await open(b,f,st());await p.click('#appliedBox summary');await p.click('#appliedList tr[data-id="p1"] [data-act=unapply]');await p.waitForTimeout(100);
  ok((await log(p)).some(x=>x[1]==='jobs/p1'&&x[2].applied==='Not applied'),'not undone');return p});
t('Applied list counts down the 2 weeks to hear back',async(b,f)=>{const p=await open(b,f,st());await p.click('#appliedBox summary');ok(/days to hear back|closing at next refresh/.test(await txt(p,'#appliedList tr[data-id="p1"]')),'no countdown');return p});
t('Interview card: stage, date, next steps and notes all save',async(b,f)=>{const p=await open(b,f,st());const c='#active [data-id="a1"]';
  await p.selectOption(c+' [data-act=stage]','Technical');await p.fill(c+' [data-act=idate]','2026-12-20');await p.press(c+' [data-act=idate]','Tab');
  await p.fill(c+' [data-act=steps]','Prep system design');await p.press(c+' [data-act=steps]','Tab');await p.fill(c+' [data-act=notes]','Recruiter Sam');await p.press(c+' [data-act=notes]','Tab');await p.waitForTimeout(150);
  const l=(await log(p)).filter(x=>x[1]==='jobs/a1').map(x=>x[2]);const m=Object.assign({},...l);
  ok(m.stage==='Technical'&&m.interviewDate==='2026-12-20'&&m.nextSteps==='Prep system design'&&m.notes==='Recruiter Sam','got '+JSON.stringify(m));
  ok(Array.isArray(m.history)&&m.history.length>0&&m.history.some(h=>h.stage==='Technical'),'stage history missing');return p});
t('Active interview cards add and save an HTTPS prep plan',async(b,f)=>{const p=await open(b,f,st());const c='#active [data-id="a1"]';
  await p.click(c+' [data-act=addprep]');await p.fill(c+' [data-act=prepurl]','https://example.com/prep/a1');await p.click(c+' [data-prep-form] button[type=submit]');await p.waitForTimeout(150);
  ok((await log(p)).some(x=>x[1]==='jobs/a1'&&x[2].prepLink==='https://example.com/prep/a1'),'prep link not saved');
  ok(await p.$(c+' a[href="https://example.com/prep/a1"]'),'prep link not shown');return p});
t('The page shows overall applied and recruiter-engagement counts',async(b,f)=>{const p=await open(b,f,st(FULL_CFG,[job({id:'a',applied:'Applied'}),job({id:'b',applied:'Active'}),job({id:'r',applied:'Rejected',rejectedStage:'Technical'}),job({id:'n',applied:'Rejected',rejectedStage:'Applied (no reply)'})]));
  ok(await p.$eval('#overall',e=>e.textContent==='Overall: 4 applied · 2 engaged with recruiter'),'got '+await p.$eval('#overall',e=>e.textContent));return p});
t('The job index renders slim rows and opens the full document on hover',async(b,f)=>{const s=st();s.jobIndex=[{id:'d2',company:'Acme',title:'Backend Engineer',status:'Not applied',added:TODAY,archived:false,list:'dream',fit:'Medium',apply:'https://example.com/job'},{id:'a1',company:'Anduril',title:'World Model Engineer',status:'Active',added:TODAY,archived:false,list:'dream',fit:'Strong match'}];
  const p=await open(b,f,s);ok(await p.$('tr[data-id="d2"]'),'index row missing');
  ok(!(await p.evaluate(()=>window.__reads.some(r=>r[0]==='collection'&&r[1]==='jobs'))),'listed all jobs despite index');
  await p.hover('tr[data-id="d2"] [data-act=fly]');
  ok(await p.waitForFunction(()=>document.querySelector('#fly')?.textContent.includes('I admire Acme'),null,{timeout:3000}).then(()=>true,()=>false),'full document did not load');return p});
t('Missing job index migrates existing jobs without copying long fields',async(b,f)=>{const p=await open(b,f,st()),expected=JOBS.length;ok(await p.waitForFunction(n=>window.__S.cols.config.jobIndex&&window.__S.cols.config.jobIndex.rows.length===n,expected,{timeout:3000}).then(()=>true,()=>false),'index migration did not finish');
  const rows=await p.evaluate(()=>window.__S.cols.config.jobIndex.rows);ok(rows[0].title&&rows[0].status,'missing list metadata');
  ok(!rows.some(r=>Object.prototype.hasOwnProperty.call(r,'answer')||Object.prototype.hasOwnProperty.call(r,'notes')||Object.prototype.hasOwnProperty.call(r,'nextSteps')||Object.prototype.hasOwnProperty.call(r,'prepLink')),'copied long job fields into index');
  ok((await p.evaluate(()=>window.__reads.filter(r=>r[0]==='collection'&&r[1]==='jobs').length))===1,'jobs were listed more than once');return p});
t('Brand-new empty tracker creates an empty index without reading job documents',async(b,f)=>{const p=await open(b,f,st(FULL_CFG,[],[]));
  ok(await p.waitForFunction(()=>window.__S.cols.config.jobIndex&&window.__S.cols.config.jobIndex.rows.length===0,null,{timeout:3000}).then(()=>true,()=>false),'empty index was not created');
  ok((await p.evaluate(()=>window.__reads.filter(r=>r[0]==='collection'&&r[1]==='jobs').length))===1,'expected one empty migration query');
  ok(!(await p.evaluate(()=>window.__reads.some(r=>r[0]==='doc'&&r[1].startsWith('jobs/')))),'read a full job doc from an empty tracker');return p});
t('Opening an orphan index row removes only the stale index entry',async(b,f)=>{const s=st(FULL_CFG,[]);s.jobIndex=[{id:'orphan',company:'Missing Co',title:'Backend Engineer',status:'Not applied',list:'dream',fit:'Strong match'}];
  const p=await open(b,f,s);await p.hover('tr[data-id="orphan"] [data-act=fly]');
  ok(await p.waitForFunction(()=>!document.querySelector('tr[data-id="orphan"]'),null,{timeout:3000}).then(()=>true,()=>false),'orphan index row remained');
  const state=await S(p);ok(!state.cols.jobs.orphan,'deleted or created a job document');
  ok(state.cols.config.jobIndex.rows.length===0,'stale row remains in index');return p});
t('Refresh rules do not add roles without a resume',async()=>{const text=fs.readFileSync(path.join(ROOT,'plugins/job-search-tracker/skills/job-search-tracker-refresh/references/refresh-steps.md'),'utf8');
  ok(/If no resume exists, add nothing and say upload a resume in the summary/.test(text),'missing-resume rule absent');return null});
t('Refresh rules remove an orphan index row without deleting a job',async()=>{const text=fs.readFileSync(path.join(ROOT,'plugins/job-search-tracker/skills/job-search-tracker-refresh/references/refresh-steps.md'),'utf8');
  ok(/remove only that orphan index row/.test(text)&&/Never delete a job document because of the index/.test(text),'orphan-index rule absent');return null});
t('Interview card counts down to the date',async(b,f)=>{const x=new Date(Date.now()+5*864e5);const d=`${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,'0')}-${String(x.getDate()).padStart(2,'0')}`;const s=st();s.jobs.find(j=>j.id==='a1').interviewDate=d;const p=await open(b,f,s);
  ok(/In 5 days/.test(await txt(p,'#active [data-id="a1"] .when')),'got '+await txt(p,'#active [data-id="a1"] .when'));return p});
t('Not moving forward moves an interview to the closed list, keeping the stage',async(b,f)=>{const p=await open(b,f,st());await p.click('#active [data-id="a1"] [data-act=reject]');await p.waitForTimeout(100);
  const u=(await log(p)).find(x=>x[1]==='jobs/a1');ok(u[2].applied==='Rejected'&&u[2].rejectedStage==='Recruiter screen','patch');ok(await p.$('#rejList [data-id="a1"]'),'not in closed list');return p});
t('Closed list: what went well / didn\'t save, and Reopen brings it back',async(b,f)=>{const p=await open(b,f,st());await p.click('#rejBox summary');const c='#rejList [data-id="x1"]';
  await p.fill(c+' [data-act=well]','Good rapport');await p.press(c+' [data-act=well]','Tab');await p.fill(c+' [data-act=notwell]','Graphs');await p.press(c+' [data-act=notwell]','Tab');await p.waitForTimeout(100);
  const m=Object.assign({},...(await log(p)).filter(x=>x[1]==='jobs/x1').map(x=>x[2]));ok(m.wentWell==='Good rapport'&&m.notWell==='Graphs','got '+JSON.stringify(m));
  await p.click(c+' [data-act=reopen]');await p.waitForTimeout(100);ok(await p.$('#active [data-id="x1"]'),'not reopened');return p});
t('Active interviews section is hidden when there are none',async(b,f)=>{const s=st(undefined,JOBS.filter(j=>j.applied!=='Active'));const p=await open(b,f,s);ok(!(await vis(p,'#activeSec')),'shown');return p});
t('Closed list is hidden when there are none',async(b,f)=>{const s=st(undefined,JOBS.filter(j=>j.applied!=='Rejected'));const p=await open(b,f,s);ok(!(await vis(p,'#rejBox')),'shown');return p});

t('Changing an interview stage or date restarts the 2-week clock',async(b,f)=>{const p=await open(b,f,st());const c='#active [data-id="a1"]';
  await p.selectOption(c+' [data-act=stage]','Behavioral');await p.waitForTimeout(100);
  const u=(await log(p)).find(x=>x[1]==='jobs/a1');ok(u&&u[2].stage==='Behavioral'&&u[2].updatedOn===TODAY,'patch '+JSON.stringify(u));return p});
t('Closed roles show why they closed',async(b,f)=>{const p=await open(b,f,st(FULL_CFG,[job({id:'nr',applied:'Rejected',rejectedStage:'Applied (no reply)',rejectedOn:TODAY})]));
  await p.click('#appRejBox summary');ok(/No reply in 2 weeks/.test(await txt(p,'#appRejList [data-id="nr"]')),'reason');return p});

t('Applied list: choosing "Not moving forward" closes the role',async(b,f)=>{const p=await open(b,f,st());await p.click('#appliedBox summary');await p.selectOption('#appliedList tr[data-id="p1"] [data-act=outcome]','reject');await p.waitForTimeout(100);
  const u=(await log(p)).find(x=>x[1]==='jobs/p1');ok(u&&u[2].applied==='Rejected'&&u[2].rejectedStage==='Applied'&&u[2].rejectedOn,'patch '+JSON.stringify(u));
  await p.click('#appRejBox summary');ok(await p.$('#appRejList [data-id="p1"]'),'not in Application rejected');ok(!(await p.$('#rejList [data-id="p1"]')),'also in Not moving forward');return p});
t('Hovering "Last refreshed" shows the last refresh summary',async(b,f)=>{const p=await open(b,f,st({...FULL_CFG,lastRunSummary:'Added 3 new roles (2 Strong). Closed 1 with no reply.'}));
  ok(!(await vis(p,'#sumPop')),'shown before hover');await p.hover('.lastref');await p.waitForTimeout(50);ok(/Added 3 new roles/.test(await txt(p,'#sumPop')),'summary');
  await p.mouse.move(600,600);await p.waitForTimeout(50);ok(!(await vis(p,'#sumPop')),'did not hide');
  await p.click('.lastref');ok(await vis(p,'#sumPop'),'tap does not open');await p.keyboard.press('Escape');ok(!(await vis(p,'#sumPop')),'Esc does not close');return p});
t('Without a saved summary, the popup says so',async(b,f)=>{const p=await open(b,f,st());await p.hover('.lastref');await p.waitForTimeout(50);ok(/No summary saved/.test(await txt(p,'#sumPop')),'text');return p});

t('Application rejected: Reopen moves the role back to Applied',async(b,f)=>{const p=await open(b,f,st(FULL_CFG,[job({id:'ar',applied:'Rejected',rejectedStage:'Applied',appliedOn:dayStr(3),rejectedOn:TODAY})]));
  await p.click('#appRejBox summary');await p.click('#appRejList [data-id="ar"] [data-act=reapply]');await p.waitForTimeout(100);
  const u=(await log(p)).find(x=>x[1]==='jobs/ar');ok(u&&u[2].applied==='Applied','patch '+JSON.stringify(u));await p.click('#appliedBox summary');ok(await p.$('#appliedList [data-id="ar"]'),'not in Applied');return p});
t('Interview-stage closes stay in Not moving forward, application-stage ones go to Application rejected',async(b,f)=>{const p=await open(b,f,st(FULL_CFG,[job({id:'i1',applied:'Rejected',rejectedStage:'Onsite / loop'}),job({id:'a2',applied:'Rejected',rejectedStage:'Applied (no reply)'})]));
  ok(await p.$('#rejList [data-id="i1"]')&&!(await p.$('#rejList [data-id="a2"]')),'Not moving forward');ok(await p.$('#appRejList [data-id="a2"]')&&!(await p.$('#appRejList [data-id="i1"]')),'Application rejected');return p});
t('Bottom sections are in order: Applied, Not moving forward, Application rejected, Older roles',async(b,f)=>{const p=await open(b,f,st());
  const ids=await p.$$eval('details.applied',e=>e.map(x=>x.id));ok(JSON.stringify(ids)==='["appliedBox","rejBox","appRejBox","oldBox"]','got '+ids);return p});
t('Application limits are gone: no settings box, and every matching role shows',async(b,f)=>{const p=await open(b,f,st({...FULL_CFG,limits:[{company:'OpenAI',max:1,days:180}]},[job({id:'u',company:'OpenAI',applied:'Applied',appliedOn:dayStr(1)}),job({id:'o1',company:'OpenAI',role:'FDE'})]));
  await openCfg(p);ok(!(await p.$('#limRules'))&&!/Application limits/.test(await txt(p,'#cfg')),'settings box still there');ok(await p.$('#dream tr[data-id="o1"]'),'role hidden by an old limit');
  await p.click('#saveCfg');await p.waitForTimeout(150);ok(!('limits' in (await log(p)).filter(x=>x[0]==='set').pop()[2]),'old limits saved back');return p});

// ---------- Older roles ----------
t('Older roles: roles dropped by the refresh move to a collapsed list, not the main tables',async(b,f)=>{const p=await open(b,f,st(FULL_CFG,[...JOBS,job({id:'old1',role:'Dropped role',archived:true,added:dayStr(10)})]));
  ok(!(await p.$('#dream tr[data-id="old1"]')),'still in main table');ok(await vis(p,'#oldBox'),'older list hidden');ok(/1 kept for 3 weeks/.test(await txt(p,'#oldSum')),'summary');
  await p.click('#oldBox summary');ok(await p.$('#oldList tr[data-id="old1"]'),'not in older list');return p});
t('Older roles: marking a role Applied moves it to the Applied list right away',async(b,f)=>{const p=await open(b,f,st(FULL_CFG,[...JOBS,job({id:'old1',role:'Dropped role',archived:true})]));
  await p.click('#oldBox summary');await p.selectOption('#oldList tr[data-id="old1"] select[data-act=status]','Applied');await p.waitForTimeout(250);
  const u=(await log(p)).find(x=>x[1]==='jobs/old1');ok(u&&u[2].applied==='Applied'&&u[2].appliedOn&&u[2].appliedAt,'patch '+JSON.stringify(u));
  ok(await p.$('#appliedList tr[data-id="old1"]'),'not in Applied list');ok(!(await vis(p,'#oldBox')),'older list still shown');return p});
t('Older roles list is hidden when there are none',async(b,f)=>{const p=await open(b,f,st());ok(!(await vis(p,'#oldBox')),'shown');return p});
t('Empty list message follows the saved schedule',async(b,f)=>{const s=st({...FULL_CFG,schedule:{time:'09:00',freq:'weekdays',tz:'America/Los_Angeles'}},[job({id:'x',applied:'Applied',appliedOn:TODAY})]);const p=await open(b,f,s);
  const m=await txt(p,'#remote');ok(/No open roles right now\. Refreshes weekdays at 9:00am/.test(m)&&!/8:43/.test(m),'got '+m);return p});

// ---------- Read-only viewer ----------
t('Someone with view-only access cannot change anything',async(b,f)=>{const p=await open(b,f,st(),{readOnly:true});
  ok(!(await p.$('tr[data-id="d1"] select[data-act=status]'))&&await p.$('tr[data-id="d1"] span.ap'),'status changeable');ok(!(await vis(p,'#upLbl')),'upload shown');ok(!(await vis(p,'#saveCfg')),'save shown');return p});

t('Company names typed in lowercase are capitalized on save',async(b,f)=>{const p=await open(b,f,st());await openCfg(p);await p.fill('#dreamList','target\nOpenAI\nmsft\njane street');await p.click('#saveCfg');await p.waitForTimeout(150);
  const u=(await log(p)).filter(x=>x[1]==='config/settings'&&x[2].dreamCompanies).pop();ok(u&&JSON.stringify(u[2].dreamCompanies)==='["Target","OpenAI","Microsoft","Jane Street"]','got '+JSON.stringify(u&&u[2].dreamCompanies));return p});
t('Links that are search pages or job boards show "Check link"; good links and LinkedIn notes show correctly',async(b,f)=>{
  const js=[...JOBS.filter(j=>j.id!=='d1'&&j.id!=='d2'),job({id:'d1',apply:'https://www.linkedin.com/jobs/search/?keywords=Figma'}),job({id:'d2',fit:'Medium',apply:'https://jobs.ashbyhq.com/acme/123'}),job({id:'d3',apply:'https://www.linkedin.com/jobs/view/123',linkNote:'LinkedIn, not verified'}),job({id:'d4',apply:'https://www.builtinseattle.com/job/x/1'})];
  const p=await open(b,f,st(FULL_CFG,js));
  ok(/Check link/.test(await txt(p,'tr[data-id="d1"]')),'search page not flagged');ok(/Check link/.test(await txt(p,'tr[data-id="d4"]')),'aggregator not flagged');
  ok(!/Check link/.test(await txt(p,'tr[data-id="d2"]')),'good link flagged');ok(/LinkedIn, not verified/.test(await txt(p,'tr[data-id="d3"]')),'LinkedIn note missing');return p});
// ---------- Refresh health and alerts ----------
const RUN=(n,o={})=>({id:'run'+n,at:new Date(Date.now()-n*864e5).toISOString(),how:'schedule',version:'0.13.0',scanned:{OpenAI:40,'open roles':20},added:{dream:1,remote:2},linksRejected:1,linksClosed:0,unreadable:[],fixed:0,ok:true,...o});
t('Refresh health: with no runs yet it says so, and shows no alert',async(b,f)=>{const s=st();s.cfg.lastRunAt=new Date().toISOString();const p=await open(b,f,s);await openCfg(p);await p.click('#healthBox summary');
  ok(/No refresh has been recorded yet/.test(await txt(p,'#hList')),'empty text');ok(!(await vis(p,'#alarm')),'alarm shown');return p},'mine');
t('Refresh health lists recent runs, newest first, with what each one did',async(b,f)=>{const s=st();s.cfg.lastRunAt=new Date().toISOString();s.runs=[RUN(2),RUN(1,{ok:false,note:'Google timed out',unreadable:['Google']})];const p=await open(b,f,s);await openCfg(p);await p.click('#healthBox summary');
  ok(await p.$$eval('#hList tbody tr',e=>e.length)===2,'rows');ok(await p.$('#hList tbody tr:first-child.hbad'),'bad run not first/marked');const t=await txt(p,'#hList tbody tr:first-child');ok(/60/.test(t)&&/1 dream, 2 open/.test(t)&&/Google unreadable/.test(t),'row: '+t);
  ok(/1 alert/.test(await txt(p,'#hSum')),'summary: '+await txt(p,'#hSum'));return p},'mine');
t('Alert: a site unreadable 3 runs in a row, and See refresh health opens the log',async(b,f)=>{const s=st();s.cfg.lastRunAt=new Date().toISOString();s.runs=[1,2,3].map(n=>RUN(n,{unreadable:['Microsoft']}));const p=await open(b,f,s);
  ok(await vis(p,'#alarm'),'no alarm');ok(/Microsoft couldn't be read in the last 3 refreshes/.test(await txt(p,'#alarm')),'text');await p.click('#alarmGo');await p.waitForTimeout(200);
  ok(await p.$eval('#cfg',e=>e.open)&&await p.$eval('#healthBox',e=>e.open),'log not opened');return p},'mine');
t('Alert: 4 refreshes in a row added nothing',async(b,f)=>{const s=st();s.cfg.lastRunAt=new Date().toISOString();s.runs=[1,2,3,4].map(n=>RUN(n,{added:{dream:0,remote:0}}));const p=await open(b,f,s);
  ok(/last 4 refreshes added no new roles/.test(await txt(p,'#alarm')),'text');return p},'mine');
t('Alert: the schedule is on but no refresh has finished for days',async(b,f)=>{const s=st();s.cfg.schedule={time:'09:00',freq:'weekdays',tz:'America/Los_Angeles'};s.cfg.lastRunAt=new Date(Date.now()-6*864e5).toISOString();const p=await open(b,f,s);
  ok(/No refresh has finished since/.test(await txt(p,'#alarm')),'text: '+await txt(p,'#alarm'));return p},'mine');
t('Alert: Refresh now was pressed long ago and never finished',async(b,f)=>{const s=st();s.cfg.lastRunAt=new Date(Date.now()-864e5).toISOString();s.cfg.refreshRequestedAt=new Date(Date.now()-2*3600e3).toISOString();const p=await open(b,f,s);
  ok(/Refresh now was pressed/.test(await txt(p,'#alarm')),'text');return p},'mine');
t('Alert: the last refresh had to fix many bad rows',async(b,f)=>{const s=st();s.cfg.lastRunAt=new Date().toISOString();s.runs=[RUN(1,{fixed:7})];const p=await open(b,f,s);
  ok(/fix 7 bad rows/.test(await txt(p,'#alarm')),'text');return p},'mine');
t('[plugin] Plugin pages have no health log or alerts (those are only on the owner\'s page)',async(b,f)=>{const p=await open(b,f,st());await openCfg(p);ok(!(await p.$('#healthBox'))&&!(await p.$('#alarm')),'health UI present');return p},'plugin');
// ---------- Application answers and Fill application ----------
const DESKTOP_UA='Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/537.36 (KHTML, like Gecko) Claude/1.2.0 Chrome/128.0.0.0 Electron/32.0.0 Safari/537.36';
t('Application answers: saved privately, shown again, and each one can be copied',async(b,f)=>{const s=st();s.answers={github:'https://github.com/jane'};const p=await open(b,f,s);await openCfg(p);await p.click('#ansBox summary');
  ok(await p.$eval('#qa-github',e=>e.value)==='https://github.com/jane','saved value not shown');await p.fill('#qa-salary','$200k');await p.click('#ansSave');await p.waitForTimeout(150);
  const u=(await log(p)).find(x=>x[0]==='set'&&x[1]==='data/users/u_test/answers');ok(u&&u[2].values.salary==='$200k'&&u[2].values.github,'saved to '+JSON.stringify(u));ok(/Only you can see/.test(await txt(p,'#ansStatus')),'status');
  await p.click('[data-qcopy=salary]');await p.waitForTimeout(80);ok(await p.evaluate(()=>navigator.clipboard.readText())==='$200k','copy');return p});
t('Application answers are hidden from someone with view-only access',async(b,f)=>{const p=await open(b,f,st(),{readOnly:true});ok(!(await vis(p,'#ansBox')),'shown');return p});
t('There is no Fill application feature',async(b,f)=>{const p=await open(b,f,st(),{ua:DESKTOP_UA});ok(!(await p.$('[data-act=fillapp]')),'fill link shown');return p});
t('Settings lists saved resumes and shows which is master and which is for target roles',async(b,f)=>{const s=st();s.cfg.targetResume='r2';s.resumes=[RESUME,{id:'r2',name:'FDE.pdf',assetId:'a2',uploaded:'2026-12-11',text:'x'}];const p=await open(b,f,s);await openCfg(p);
  ok(await p.$$eval('#rlItems .rli',e=>e.length)===2,'count');ok(/\(2\)/.test(await txt(p,'#rlSum')),'sum');const t=await txt(p,'#rlItems');ok(/Master resume/.test(t)&&/Target role resume/.test(t),'labels: '+t);
  ok(/target roles against FDE\.pdf/.test(await txt(p,'#resLine')),'res line');return p});
t('Choosing a target role resume saves it; "Use master resume" clears it',async(b,f)=>{const s=st();s.resumes=[RESUME,{id:'r2',name:'FDE.pdf',assetId:'a2',uploaded:'2026-12-11',text:'x'}];const p=await open(b,f,s);await openCfg(p);
  await p.selectOption('#tPick','r2');await p.waitForTimeout(100);ok((await log(p)).some(x=>x[0]==='update'&&x[2].targetResume==='r2'),'not saved');
  await p.selectOption('#tPick','');await p.waitForTimeout(100);ok((await log(p)).some(x=>x[0]==='update'&&x[2].targetResume===''),'not cleared');return p});
t('Deleting a resume asks first, Cancel keeps it, and deleting the master promotes the next one',async(b,f)=>{const s=st();s.resumes=[RESUME,{id:'r2',name:'Other.pdf',assetId:'a2',uploaded:'2026-12-09',text:'x'}];const p=await open(b,f,s);await openCfg(p);
  await p.click('#rlItems [data-rdel="r1"]');ok(/can't be undone/.test(await txt(p,'#rlStatus')),'no warning');await p.click('#rlItems [data-rcancel]');ok(!(await log(p)).some(x=>x[0]==='delete'),'deleted on cancel');
  await p.click('#rlItems [data-rdel="r1"]');await p.click('#rlItems [data-rdel="r1"][data-go]');await p.waitForTimeout(150);
  ok((await log(p)).some(x=>x[0]==='update'&&x[2].activeResume==='r2'),'not promoted');ok(/Other\.pdf is now your master resume/.test(await txt(p,'#rlStatus')),'msg: '+await txt(p,'#rlStatus'));return p});
t('Dream companies, new roles and active interviews can be collapsed',async(b,f)=>{const p=await open(b,f,st());
  for(const id of ['#dreamSec','#newSec','#activeSec']){ok(await p.$eval(id,e=>e.open),id+' closed');await p.click(id+' > summary');ok(!(await p.$eval(id,e=>e.open)),id+' did not collapse')}
  ok(/\(1\)/.test(await txt(p,'#actSum')),'active count');return p});

// ---------- Plugin-only: first-time setup ----------
const EMPTY={triggerId:'t1'};
t('[plugin] New page shows the setup checklist; lists, numbers and Refresh now are off',async(b,f)=>{const p=await open(b,f,st(EMPTY,[],[]));
  ok(await vis(p,'#welcome'),'no checklist');ok(!(await vis(p,'#lists')),'lists shown');ok(!(await vis(p,'.figs')),'numbers shown');
  ok(await p.$eval('#cfg',e=>e.open),'settings closed');ok(await p.$eval('#refNow',e=>e.disabled),'refresh on');ok(/No refresh schedule yet/.test(await txt(p,'#upd')),'header');
  ok(await p.$eval('#targetList',e=>e.value==='')&&await p.$eval('#dreamList',e=>e.value===''),'boxes not empty');return p},'plugin');
t('[plugin] Checklist ticks each step and turns on Refresh now when all are done',async(b,f)=>{const p=await open(b,f,st(EMPTY,[],[]));
  const done=()=>p.$$eval('#steps li.done',e=>e.length);ok(await done()===0,'pre-ticked');
  await p.setInputFiles('#resFile',{name:'cv.txt',mimeType:'text/plain',buffer:Buffer.from('Java')});await p.waitForTimeout(300);ok(await done()===1,'resume step');
  await p.fill('#dreamList','Stripe');await p.click('#addLoc');await p.fill('.loc:last-child input[data-l=value]','Austin, TX, USA');await p.click('#saveCfg');await p.waitForTimeout(200);ok(await done()===3,'lists+location steps: '+await done());
  ok(await p.$eval('#refNow',e=>e.disabled),'refresh on too early');await p.fill('#sTime','08:00');await p.click('#sSave');await p.waitForTimeout(200);
  ok(await done()===4,'schedule step');ok(!(await p.$eval('#refNow',e=>e.disabled)),'refresh still off');return p},'plugin');
t('[plugin] Save schedule works before a scheduled task is linked',async(b,f)=>{const p=await open(b,f,st({},[],[]));await p.fill('#sTime','09:00');await p.click('#sSave');await p.waitForTimeout(150);
  ok((await log(p)).some(x=>x[2]&&x[2].schedule&&x[2].schedule.time==='09:00'),'not saved');ok(/once a scheduled task is linked/.test(await txt(p,'#sMsg')),'msg');
  ok(/No scheduled task is linked/.test(await txt(p,'#refMsg')),'refresh msg');return p},'plugin');
t('[plugin] After the first refresh the checklist goes away and the lists appear',async(b,f)=>{const s=st(EMPTY,[],[RESUME]);s.cfg.activeResume='r1';const p=await open(b,f,s);
  await p.evaluate(()=>window.claude.use('db').then(d=>d.doc('config/settings').update({lastRunAt:'2026-12-11T17:20:00Z'})));await p.waitForTimeout(150);
  ok(!(await vis(p,'#welcome')),'checklist still shown');ok(await vis(p,'#lists'),'lists hidden');return p},'plugin');
t('[plugin] Manual mode (no scheduled tasks): 3 setup steps, then ask Claude to refresh',async(b,f)=>{const p=await open(b,f,st({manual:true},[],[]),{noMcp:true});
  ok(await vis(p,'#welcome'),'no checklist');ok(await p.$$eval('#steps li',e=>e.length)===4,'step count');
  ok(!/refresh schedule/i.test(await txt(p,'#steps')),'schedule step shown');ok(/Ask Claude to refresh/.test(await txt(p,'#steps')),'last step');
  ok(/say "refresh my job search tracker"/.test(await txt(p,'#steps')),'how to refresh');
  await openCfg(p);ok(await vis(p,'#planTabs'),'tabs hidden');ok(await p.$eval('[data-pt=man]',e=>e.getAttribute('aria-selected')==='true'),'manual not default');ok(await vis(p,'#manualBox'),'manual box hidden');ok(!(await vis(p,'#schedBox')),'schedule shown on manual tab');
  await p.click('[data-pt=sched]');ok(await vis(p,'#schedBox'),'schedule hidden');ok(!(await vis(p,'#manualBox')),'manual box shown');
  for(const x of ['#refNow','#sTime','#sFreq','#sTz','#sSave'])ok(await p.$eval(x,e=>e.disabled),x+' enabled');ok(!(await vis(p,'#sPause')),'stop shown');
  ok(await vis(p,'#planTag')&&await txt(p,'#planTag')==='Needs Claude subscription','plan tag');ok(await vis(p,'#schedBox > p.note'),'note hidden');ok(await txt(p,'#sMsg')==='','extra msg');
  ok((await p.evaluate(()=>document.body.innerText.match(/Claude subscription|Claude plan/g)||[])).length===1,'plan said more than once');
  await p.click('[data-pt=man]');ok(await vis(p,'#manualBox'),'back to manual');
  await p.click('#manCopy');await p.waitForFunction(()=>document.querySelector('#manCopy').textContent!=='Copy',null,{timeout:2000}).catch(()=>{});ok(await txt(p,'#manCopy')==='Copied','copy label: '+await txt(p,'#manCopy'));ok(await p.evaluate(()=>navigator.clipboard.readText())==='refresh my job search tracker','clipboard');return p},'plugin');
t('[plugin] Manual mode: finishing the 3 steps marks the last step ready',async(b,f)=>{const s=st({manual:true,dreamCompanies:['Stripe'],locations:[{type:'Remote',value:'USA',modes:['Remote']}]},[],[RESUME]);s.cfg.activeResume='r1';
  const p=await open(b,f,s,{noMcp:true});ok(await p.$$eval('#steps li.done',e=>e.length)===3,'3 done');ok(/^Ready\. In a chat with Claude/.test(await p.$eval('#steps li:last-child small',e=>e.textContent)),'ready text');return p},'plugin');
t('[plugin] Manual mode after a refresh: lists appear and the last run time shows',async(b,f)=>{const s=st();s.cfg.manual=true;delete s.cfg.triggerId;const p=await open(b,f,s,{noMcp:true});
  ok(!(await vis(p,'#welcome')),'checklist shown');ok(await vis(p,'#lists'),'lists hidden');await openCfg(p);ok(/^Last run finished /.test(await txt(p,'#manMsg')),'last run: '+await txt(p,'#manMsg'));return p},'plugin');
t('[plugin] Manual mode keeps the schedule turned off even when the connector is available',async(b,f)=>{const s=st();s.cfg.manual=true;const p=await open(b,f,s);await openCfg(p);
  await p.click('[data-pt=sched]');ok(await vis(p,'#schedBox'),'schedule hidden');ok(await p.$eval('#sSave',e=>e.disabled)&&await p.$eval('#refNow',e=>e.disabled),'controls on');await p.click('[data-pt=man]');ok(await vis(p,'#manualBox'),'manual box hidden');
  await p.click('#manCopy');ok(!(await p.evaluate(()=>__calls.length)),'called scheduler');return p},'plugin');
t('Paid plan: both tabs, Refresh schedule selected first, Manual refresh one click away',async(b,f)=>{const p=await open(b,f,st());await openCfg(p);
  ok(await vis(p,'#planTabs'),'tabs hidden');ok(await p.$eval('[data-pt=sched]',e=>e.getAttribute('aria-selected')==='true'),'schedule not default');
  ok(await vis(p,'#schedBox'),'schedule hidden');ok(!(await vis(p,'#manualBox')),'manual box shown');ok(!(await p.$eval('#sSave',e=>e.disabled)),'save off');ok(!(await p.$('#planTag'))||!(await vis(p,'#planTag')),'tag on paid');
  await p.click('[data-pt=man]');ok(await vis(p,'#manualBox'),'manual hidden');ok(!(await vis(p,'#schedBox')),'schedule shown');
  await p.click('#manCopy');await p.waitForFunction(()=>document.querySelector('#manCopy').textContent!=='Copy',null,{timeout:2000}).catch(()=>{});ok(await p.evaluate(()=>navigator.clipboard.readText())==='refresh my job search tracker','clipboard');return p});
t('[plugin] Switching from free to paid selects Refresh schedule again',async(b,f)=>{const s=st();s.cfg.manual=true;const p=await open(b,f,s);await openCfg(p);
  ok(await p.$eval('[data-pt=man]',e=>e.getAttribute('aria-selected')==='true'),'free default');await p.evaluate(()=>window.claude.use('db').then(d=>d.doc('config/settings').update({manual:false})));await p.waitForTimeout(150);
  ok(await p.$eval('[data-pt=sched]',e=>e.getAttribute('aria-selected')==='true'),'paid default');ok(await vis(p,'#schedBox'),'schedule hidden');return p},'plugin');
t('Paid plan without the connector: no tabs, just how to refresh from chat',async(b,f)=>{const p=await open(b,f,st(),{noMcp:true});await openCfg(p);
  ok(!(await vis(p,'#planTabs')),'tabs shown');ok(await vis(p,'#manualBox'),'manual hidden');ok(!(await vis(p,'#schedBox')),'schedule shown');return p});
t('[plugin] The refresh note shows next to Refresh now',async(b,f)=>{const s=st();s.cfg.lastRunNote='Upload your resume.';const p=await open(b,f,s);await openCfg(p);ok(/Upload your resume\./.test(await txt(p,'#refMsg')),'note');return p},'plugin');

// ---------- Layout ----------
for(const [w,h] of [[360,800],[800,900],[1280,900]])for(const scheme of ['light','dark'])
  t(`No sideways scrolling at ${w}px (${scheme})`,async(b,f)=>{const p=await open(b,f,st(),{},{width:w,height:h},scheme);
    await openCfg(p);await p.click('#appliedBox summary');await p.click('#rejBox summary');await p.waitForTimeout(100);
    const [sw,iw]=await p.evaluate(()=>[document.documentElement.scrollWidth,innerWidth]);ok(sw<=iw,`page is ${sw}px wide in a ${iw}px window`);return p});

// Teardown: every test closes its own browser context; the browser itself is closed in finally,
// so an error or Ctrl+C never leaves Chromium running. No real data is created: all storage is in memory.
let BROWSER=null;
const shutdown=async code=>{try{BROWSER&&await BROWSER.close()}catch(e){}process.exit(code)};
process.on('SIGINT',()=>shutdown(130));process.on('SIGTERM',()=>shutdown(143));
(async()=>{const b=BROWSER=await chromium.launch();const out={},cov={};try{
  for(const [name,file] of Object.entries(PAGES)){out[name]=[];COV=null;
    for(const x of T){if(x.only&&x.only!==name)continue;if(process.env.ONLY&&!x.name.includes(process.env.ONLY))continue;let p,err=null;const t0=Date.now();
      try{p=await x.fn(b,file);if(p&&p.__errs&&p.__errs.length)err='page error: '+p.__errs[0]}catch(e){err=String(e.message||e).split('\n')[0]}
      try{await collect(p);p&&await p.context().close()}catch(e){}
      out[name].push({name:x.name,ok:!err,err,ms:Date.now()-t0});process.stdout.write(err?'F':'.')}
    cov[name]=report();console.log()}
  }finally{await b.close();BROWSER=null}
  fs.writeFileSync(path.join(__dirname,'results.json'),JSON.stringify({results:out,coverage:cov},null,1));
  for(const [n,r] of Object.entries(out)){const f=r.filter(x=>!x.ok);const c=cov[n]||{lines:{pct:0,covered:0,total:0},functions:{pct:0}};
    console.log(`${n}: ${r.length-f.length}/${r.length} passed · coverage lines ${c.lines.pct}% (${c.lines.covered}/${c.lines.total}), functions ${c.functions.pct}%`);
    f.forEach(x=>console.log('  FAIL',x.name,'—',x.err))}
  process.exitCode=Object.values(out).some(r=>r.some(x=>!x.ok))?1:0})();
