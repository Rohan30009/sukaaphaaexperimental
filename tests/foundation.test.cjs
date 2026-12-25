const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8'),bank=JSON.parse(read('data/questions/prelims.json'));
function fixture(storage=new Map()){
 const ctx={console,localStorage:{get length(){return storage.size},key:i=>[...storage.keys()][i],getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},fetch:async u=>({ok:true,text:async()=>read(u.split('?')[0])})};
 ctx.window=ctx;vm.createContext(ctx);
 for(const p of ['js/subject-registry.js','js/store.js','js/recycle.js','js/eligibility.js','js/exam-config.js','data-loader.js'])vm.runInContext(read(p),ctx,{filename:p});
 return {ctx,storage};
}
test('repository round trip, scope, existing progress and incomplete backup',async()=>{
 const {ctx,storage}=fixture(new Map([['apsc_pre_quiz_attempts_v2','{"q":{"picked":"A"}}'],['sukapha_flashcards_v1','{"cards":{}}'],['unrelated','{}']]));
 const s=ctx.SukaphaStore;assert.equal((await s.get('apsc_pre_quiz_attempts_v2')).q.picked,'A');
 const b=s.exportSnapshot();assert.equal(Object.keys(b).length,2);s.restoreSnapshot({'sukapha_flashcards_v1':'{"cards":{"x":{}}}'});
 assert.equal(storage.get('apsc_pre_quiz_attempts_v2'),b.apsc_pre_quiz_attempts_v2);
 assert.throws(()=>s.restoreSnapshot({'unrelated':'{}'}));assert.throws(()=>s.restoreSnapshot({'sukapha_flashcards_v1':'broken'}));
 assert.throws(()=>s.restoreSnapshot({'sukapha_flashcards_v1':'{"__proto__":{}}'}));
});
test('recycle complete subject groups; stable subsets and across browser refresh',()=>{
 const {ctx,storage}=fixture(),r=ctx.SukaphaRecycle,original=JSON.stringify(bank);
 storage.set('apsc_pre_quiz_attempts_v2','{"q":{"picked":"B"}}');
 const s=r.recycle(),ordered=r.order(bank,bank,s.seed),groups=new Set(bank.map(q=>q.topic));
 assert.equal(groups.size,8);assert.equal(new Set(ordered.map(q=>q.id)).size,bank.length);
 for(const k of groups){
  const orig=bank.filter(q=>q.topic===k),shuf=ordered.filter(q=>q.topic===k);
  assert.notDeepEqual(shuf.map(q=>q.id),orig.map(q=>q.id));
  const subset=orig.filter((q,i)=>i%5===0),ids=new Set(subset.map(q=>q.id));
  assert.deepEqual(Array.from(r.order(subset,bank,s.seed),q=>q.id),Array.from(shuf.filter(q=>ids.has(q.id)),q=>q.id));
 }
 assert.equal(JSON.stringify(bank),original);assert.equal(storage.get('apsc_pre_quiz_attempts_v2'),'{"q":{"picked":"B"}}');
 const refreshed=fixture(storage).ctx.SukaphaRecycle;assert.equal(refreshed.getState().seed,s.seed);assert.deepEqual(Array.from(refreshed.order(bank,bank,s.seed),q=>q.id),Array.from(ordered,q=>q.id));
 assert.notEqual(r.recycle().seed,s.seed);r.setMode('default');assert.equal(r.getState().mode,'default');
});
test('essential loader defers full recalls; deduplicates and validates',async()=>{
 const {ctx}=fixture(),loader=ctx.SukaphaDataLoader;let calls=[];ctx.fetch=async u=>{calls.push(u);return {ok:true,text:async()=>read(u.split('?')[0])}};
 const data=await loader.loadEssential();assert.equal(data.prelims.length,9451);assert.ok(data.recallIndex.polity.modules['POL-M046']);assert.equal(data.polityRecall,undefined);
 const p=loader.loadDataset('polityRecall');assert.equal(p,loader.loadDataset('polityRecall'));await p;
 assert.equal(calls.filter(u=>u.includes('/recall/polity.json')).length,1);assert.ok(calls.every(u=>u.includes('?v=')));
 await assert.rejects(loader.loadDataset('not-real'));
});
test('explicitly provisional, dropped or unverified items are excluded from new scored pools',()=>{
 const {ctx}=fixture(),eligible=ctx.SukaphaEligibility.eligible;
 for(const q of bank.filter(q=>['provisional','unverified','dropped'].includes(q.answerStatus)))assert.equal(eligible(q),false);
 assert.ok(bank.some(eligible));
});
test('ordered feature scripts register the QB recycle handler and initialize in classic script context',async()=>{
 const {ctx,storage}=fixture();await ctx.SukaphaDataLoader.loadEssential();
 const html=read('index.html'),ids=new Map();
 class El{
  constructor(id){this.id=id;this.value='';this.innerHTML='';this.textContent='';this.style={};this.dataset={};this.events={};this.classList={add(){},remove(){},toggle(){},contains(){return false}};this.options=[];this.children=[];this.tagName='DIV';}
  addEventListener(k,fn){(this.events[k]??=[]).push(fn)} querySelectorAll(){return []} querySelector(){return null} setAttribute(){} getAttribute(){return null} appendChild(el){this.children.push(el);return el} prepend(el){this.children.unshift(el)} removeChild(){} scrollIntoView(){} focus(){} closest(){return null} remove(){} insertAdjacentHTML(){} contains(){return false}
 }
 for(const m of html.matchAll(/id="([^"]+)"/g))ids.set(m[1],new El(m[1]));
 for(const m of html.matchAll(/<select[^>]*id="([^"]+)"[^>]*>([\s\S]*?)<\/select>/g)){const el=ids.get(m[1]);el.options=Array.from(m[2].matchAll(/<option[^>]*value="([^"]+)"/g),x=>({value:x[1]}));el.value=el.options[0]?.value||'';}
 ctx.document={getElementById:k=>ids.get(k)||null,querySelectorAll:()=>[],querySelector:()=>null,createElement:()=>new El(''),body:new El('body'),documentElement:new El('html'),addEventListener(){},readyState:'complete'};
 ctx.addEventListener=()=>{};ctx.scrollTo=()=>{};ctx.matchMedia=()=>({matches:false,addEventListener(){}});ctx.setTimeout=()=>1;ctx.clearTimeout=()=>{};ctx.location={search:'',hash:''};ctx.URLSearchParams=URLSearchParams;ctx.requestAnimationFrame=()=>1;
 // Catch any swallowed startup failure as well as top-level script errors.
 const errors=[];ctx.console={...console,error:(...v)=>errors.push(v.join(' '))};
 for(const filename of html.match(/const APP_SCRIPTS = \[([\s\S]*?)\]/)[1].matchAll(/"\.\/([^"]+)"/g)){
   vm.runInContext(read(filename[1]),ctx,{filename:filename[1]});
 }
 assert.equal(ids.get('btnPreRecycle').events.click.length,1);
 assert.equal(typeof ctx.switchView,'function');
 assert.equal(typeof ctx.getPrelimsFilteredSet,'function');
 assert.equal(errors.length,0,errors.join('\n'));
 // Exercise actual registered click callback; stub rendering only after successful startup.
 storage.set('apsc_pre_quiz_attempts_v2','{"q":{"picked":"A"}}');
 const before=Array.from(ctx.getPrelimsFilteredSet(),q=>q.id);
 vm.runInContext('renderPrelimsView=()=>{};prePage=9;preFocusIdx=12;',ctx);
 ids.get('btnPreRecycle').events.click[0]();
 assert.equal(vm.runInContext('prePage',ctx),1);
 assert.equal(vm.runInContext('preFocusIdx',ctx),0);
 assert.equal(ids.get('preSortBy').value,'recycled');
 const after=Array.from(ctx.getPrelimsFilteredSet(),q=>q.id);
 assert.ok(after.length>1);assert.notDeepEqual(after,before);
 assert.equal(storage.get('apsc_pre_quiz_attempts_v2'),'{"q":{"picked":"A"}}');
 // Run the original-paper engine with the actual catalogue and persisted attempt data.
 ctx.fetch=async u=>({ok:true,text:async()=>read(u.split('?')[0]),json:async()=>JSON.parse(read(u.split('?')[0]))});
 ctx.setInterval=()=>77;ctx.clearInterval=()=>{};
 vm.runInContext('renderMockView=()=>{};updateDashboardPerfCards=()=>{};',ctx);
 const entry=JSON.parse(read('data/papers/index.json')).papers.find(p=>p.year===2023);
 await ctx.startOriginalPaper(entry);
 assert.equal(vm.runInContext('mockState.questions.length',ctx),100);
 assert.equal(vm.runInContext('mockState.questions[86].paperUnscored',ctx),true);
 vm.runInContext('mockState.answers[0]=mockState.questions[0].answer;mockState.answers[86]="A";finishMockTest("QA");',ctx);
 const rec=vm.runInContext('loadMockFullHistory()[0]',ctx);
 assert.equal(rec.attemptType,'original_paper');assert.equal(rec.paperId,entry.paperId);
 assert.equal(rec.maxScore,198);assert.equal(rec.unscored,1);assert.equal(rec.score,2);
 assert.equal(rec.questionIds.length,100);assert.equal(rec.paperUnscored[86],true);
 // Safety: a second submit cannot record duplicate history.
 vm.runInContext('finishMockTest("duplicate");',ctx);
 assert.equal(vm.runInContext('loadMockFullHistory().length',ctx),1);
 ctx.reopenFullMock(rec.id);assert.equal(vm.runInContext('mockState.questions[86].paperUnscored',ctx),true);

 ids.get('preSortBy').value='default';ids.get('preSortBy').events.change[0]();
 assert.deepEqual(Array.from(ctx.getPrelimsFilteredSet(),q=>q.id),before);

});
test('existing mock marking values unchanged',()=>{
 const {ctx}=fixture(),s=ctx.SukaphaExamConfig;
 assert.equal(s.score('apsc',50,20),90);
 assert.equal(s.score('upsc',50,30),80);
 assert.equal(s.score('cds',120,0),100);
 assert.equal(s.score('none',10,20),20);
 assert.equal(s.score('raw',10,20),10);
});
