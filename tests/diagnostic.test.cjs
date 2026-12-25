const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.resolve(__dirname,'..'), read=p=>JSON.parse(fs.readFileSync(path.join(root,p),'utf8'));
const db=read('data/diagnostic/academic_interventions.json'),pool=read('data/diagnostic/verified_practice.json');
const tests={apsc:read('data/diagnostic/apsc_diagnostic_01.json'),adre:read('data/diagnostic/curated_test_01.json')};
class FakeEl {
 constructor(){this.children=[];this.innerHTML='';this.textContent='';this.style={};this.events={};this.classList={add(){},remove(){},toggle(){},contains(){return false}};}
 addEventListener(k,fn){this.events[k]=fn;} appendChild(x){this.children.push(x);return x;} append(...x){this.children.push(...x);} replaceChildren(...x){this.children=x;} querySelector(){return null;} remove(){}
}
const els={},storage=new Map();
const ctx=vm.createContext({console, localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},document:{getElementById:k=>els[k]??=new FakeEl(),createElement:()=>new FakeEl(),createTextNode:s=>s,querySelectorAll:()=>[]},URLSearchParams,Date,Math,setInterval:()=>1,clearInterval:()=>{},fetch:async p=>({ok:true,json:()=>Promise.resolve(read(p))})});
ctx.window=ctx;for(const f of ['js/subject-registry.js','js/store.js'])vm.runInContext(fs.readFileSync(path.join(root,f),'utf8'),ctx);ctx.location={search:''};vm.runInContext(fs.readFileSync(path.join(root,'js/diagnostic-plan.js'),'utf8'),ctx);
let source=fs.readFileSync(path.join(root,'js/diagnostic-engine.js'),'utf8');
source=source.replace('  init();','  globalThis.testHooks={computeAnalytics,renderReport,renderQuestion,finishTest,startTest,setData:(k,d,m)=>{activeTestKey=k;testData=d;academicData=m;totalDurationSec=d.duration_minutes*60;},setResponses:r=>{responses=r;},setCurrent:i=>{currentIndex=i;}};');
vm.runInContext(source,ctx);
let passed=0;function check(label,f){f();console.log('PASS',label);passed++;}
for(const [key,d] of Object.entries(tests)){
 ctx.testHooks.setData(key,d,db);
 const attempt=(profile)=>({test_id:key,attempt_id:key+profile,completed_at:'2026-12-21T00:00:00Z',time_used_sec:1500,responses:Object.fromEntries(d.questions.map((q,i)=>[q.id,{selected:profile==='correct'?q.answer:profile==='none'?null:profile==='wrong'?'ABCD'.split('').find(x=>x!==q.answer):profile==='first'?(i<6?'ABCD'.split('').find(x=>x!==q.answer):q.answer):profile==='last'?(i>=d.questions.length-6?'ABCD'.split('').find(x=>x!==q.answer):q.answer):q.answer,confidence:profile==='guess'?'Guess':'Sure',time_spent_sec:profile==='slow'?999:5}]))});
 const ana=p=>ctx.testHooks.computeAnalytics(attempt(p));
 const profile=p=>ctx.DiagnosticPlan.analyse(key,ana(p).details,db);
 check(key+' all correct score',()=>assert.equal(ana('correct').finalScore,d.total_marks));
 check(key+' all wrong score',()=>assert.equal(ana('wrong').finalScore,key==='apsc'?-17.5:0));
 check(key+' no attempts',()=>{assert.equal(ana('none').attempted,0);assert.equal(ana('none').finalScore,0);});
 check(key+' correct = maintenance',()=>assert.equal(profile('correct').maintenance,true));
 check(key+' all wrong = misconception',()=>assert.equal(profile('wrong').rows.every(x=>x.finding==='Possible misconception'||x.finding==='Answer key under review'),true));
 check(key+' guessing = fragile',()=>assert.equal(profile('guess').rows.every(x=>x.finding==='Fragile knowledge'||x.finding==='Answer key under review'),true));
 check(key+' slow correct = speed gap',()=>assert.equal(profile('slow').rows.every(x=>x.finding==='Possible speed gap'||x.finding==='Answer key under review'),true));
 check(key+' distinct plans',()=>assert.notEqual(JSON.stringify(profile('first').focus),JSON.stringify(profile('last').focus)));
 check(key+' plan IDs unique; 9 assignments',()=>{const t=ctx.DiagnosticPlan.plan(profile('wrong'));assert.equal(t.length,9);assert.equal(new Set(t.map(x=>x.id)).size,9);assert(t.every(x=>x.rows.length));});
 check(key+' missing practice fallback',()=>assert(profile('wrong').rows.some(x=>!x.practice_ids.length&&x.practice.includes('no verified'))));
 check(key+' render all profiles without exception',()=>{for(const p of ['correct','wrong','none','first','last','slow','guess'])ctx.testHooks.renderReport(attempt(p));assert.equal(els['week1-list'].children.length,4);assert.equal(els['week2-list'].children.length,5);});
 check(key+' attempt-specific checklist',()=>{ctx.testHooks.renderReport(attempt('wrong'));const first=els['week1-list'].children[0].children[0].children[0];first.checked=true;first.events.change();ctx.testHooks.renderReport(attempt('wrong'));assert.equal(els['week1-list'].children[0].children[0].children[0].checked,true);assert.equal(els['week2-list'].children[2].children[0].children[0].checked,false);ctx.testHooks.renderReport(attempt('first'));assert.equal(els['week1-list'].children[0].children[0].children[0].checked,false);});
 check(key+' question render hides difficulty annotations',()=>{ctx.testHooks.setResponses(attempt('correct').responses);ctx.testHooks.setCurrent(key==='adre'?30:0);ctx.testHooks.renderQuestion();assert(!/^\[(?:EASY|MEDIUM|HARD)/i.test(els['q-text'].textContent));});
}
check('all 90 mappings and resource links',()=>{assert.equal(Object.keys(db).length,90);for(const [key,d] of Object.entries(tests))for(const q of d.questions){const m=db[key+':'+q.id];assert(m.reading&&m.recall&&m.practice&&m.microtopic);for(const mod of m.recall_modules)assert(read('data/recall/'+mod.file+'.json').modules[mod.id]);for(const id of m.practice_ids)assert(pool[id]);}});
check('practice records present in original and verified; diagnostic excluded',()=>{const bank=new Map(read('data/questions/prelims.json').map(q=>[q.id,q]));const diagIDs=new Set(Object.values(db).map(q=>q.source_question_id).filter(Boolean));for(const [id,q] of Object.entries(pool)){const b=bank.get(id);if(q.source_bank==='assam_history'){const ah=read('data/questions/assam_history.json').find(x=>x.id===id);assert(ah.audit_status==='verified'&&ah.pdf_answer_key===q.answer);continue;}assert(b&&!diagIDs.has(id));assert(['verified','official_verified','academic_verified'].includes(b.answerStatus));assert.equal(b.qaStatus,'structural_scan_pass');assert.equal(q.answer,b.answer);assert('ABCD'.includes(q.answer));assert([... 'ABCD'].every(x=>q.options[x]));}});
console.log(passed+' checks passed (node VM; no real browser)');
