const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const dir=path.resolve(__dirname,'..');
const read=(p)=>fs.readFileSync(path.join(dir,p),'utf8');
const bank=JSON.parse(read('data/questions/prelims.json'));
function fixture(){
  const memory=new Map(), nodes=new Map();
  const root={_html:'',firstElementChild:null,buttons:{},set innerHTML(v){this._html=v;this.firstElementChild=v?{}:null;this.buttons={};},get innerHTML(){return this._html;},querySelectorAll(sel){
    const rows=[...this._html.matchAll(/<input type="checkbox" class="fc-pick" value="([^"]+)"([^>]*)>/g)];
    return rows.filter(r=>!sel.includes(':not(:disabled)')||!r[2].includes('disabled')).filter(r=>!sel.includes(':checked')||r[2].includes('checked')).map(r=>({value:r[1]}));
  },querySelector(id){return this.buttons[id]??=( {} );}};
  const document={getElementById(id){return id==='fc-modal-root'?nodes.get(id):root.querySelector('#'+id)},createElement(){return root},body:{appendChild(n){nodes.set(n.id,n)}}};
  const ctx={console,document,localStorage:{getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v),removeItem:k=>memory.delete(k)},fetch:async p=>({ok:true,json:async()=>JSON.parse(read(p))}),SukaphaDataLoader:{getAll:()=>({prelims:bank})}};
  ctx.window=ctx;vm.createContext(ctx);
  ['subject-registry','store','eligibility','flashcard-scheduler','flashcard-engine','flashcard-ui'].forEach(n=>vm.runInContext(read('js/'+n+'.js'),ctx));
  return {ctx,root};
}
const flush=()=>new Promise(r=>setImmediate(r));
test('question ID from screenshot loads, saves and reviews without legacy global',async()=>{
 const {ctx,root}=fixture(),id='pre-2023-q55';
 assert.ok(ctx.FlashcardUI.createButtonHTML(id,'+ Flashcard','incorrect').includes(id));
 ctx.FlashcardUI.openForQuestion(id,{outcome:'incorrect'});await flush();
 assert.match(root.innerHTML,/Ayodhya Verdict/);
 assert.match(root.innerHTML,/Justice S\. Abdul Nazeer/);
 const q=ctx.FlashcardEngine.recommendForQuestion(bank.find(q=>q.id===id),{outcome:'incorrect'});
 assert.match(q.originalQuestion.back,/Abdul Nazeer/);
 assert.ok(q.originalQuestion.front.includes('D.'));
 assert.ok(root.querySelector('#fc-add-all-btn').onclick);
 root.querySelector('#fc-add-all-btn').onclick();
 let saved=ctx.FlashcardScheduler.loadStore().cards;
 assert.ok(saved['QFC-'+id]);const count=Object.keys(saved).length;assert.ok(count>1);
 ctx.FlashcardUI.openForQuestion(id);await flush();
 assert.match(root.innerHTML,/disabled checked/);
 root.querySelector('#fc-add-all-btn').onclick();
 assert.equal(Object.keys(ctx.FlashcardScheduler.loadStore().cards).length,count);
 ctx.FlashcardUI.openCentre();assert.match(root.innerHTML,/Personal Flashcard Centre/);
 ctx.FlashcardUI._rate('QFC-'+id,'good');
 assert.equal(ctx.FlashcardScheduler.loadStore().cards['QFC-'+id].reviewCount,1);
});
test('module-only picker offers every mapped concept and saves with deduplication',async()=>{
 const {ctx,root}=fixture();
 ctx.FlashcardUI.openForModule('POL-M046');await flush();
 const expected=ctx.FlashcardEngine.state.cardsByModule['POL-M046'].length;
 assert.ok(expected>=8);assert.equal(root.querySelectorAll('.fc-pick').length,expected);
 root.querySelector('#fc-add-all-btn').onclick();
 assert.equal(Object.keys(ctx.FlashcardScheduler.loadStore().cards).length,expected);
 ctx.FlashcardUI.openForModule('POL-M046');await flush();
 assert.equal(root.querySelectorAll('.fc-pick:not(:disabled)').length,0);
});
test('concurrent data loading, excluded X answer and rendered entry points',async()=>{
 const {ctx}=fixture();
 const a=ctx.FlashcardEngine.loadPolityData(),b=ctx.FlashcardEngine.loadPolityData();assert.equal(a,b);await a;
 const dropped=bank.find(q=>q.topic==='iv'&&q.answer==='X');assert.ok(dropped);
 assert.equal(ctx.FlashcardEngine.recommendForQuestion(dropped).originalQuestion,null);
 const app=fs.readdirSync(path.join(dir,'js')).filter(n=>n.endsWith('-functions.js')||n==='app.js').map(n=>read('js/'+n)).join('\n'), html=read('index.html'), recall=read('js/polity-recall.js');
 assert.equal((app.match(/FlashcardUI\.createButtonHTML/g)||[]).length,4);
 assert.match(recall,/polModuleFlashcardBtn/);assert.match(recall,/openForModule\(mid\)/);
 assert.ok(!html.includes('attachPolityFlashcardButtons'));assert.ok(!read('js/flashcard-ui.js').includes('PRELIMS_DATA'));
 assert.match(app,/view === "flashcards" && window\.FlashcardUI/);
});
test('revised academic cards have unique, specific fronts; no raw trap dicts; mappings remain complete',async()=>{
 const bank=JSON.parse(read('data/flashcards/polity.json'));
 const mappings=JSON.parse(read('data/flashcards/polity-question-mappings.json')).mappings;
 const ids=new Set(bank.cards.map(c=>c.card_id));
 assert.equal(ids.size,bank.total_cards);
 assert.equal(new Set(bank.cards.map(c=>c.front)).size,bank.total_cards);
 for(const c of bank.cards){
   assert.ok(c.front.length>12 && c.back.length>1 && c.back.length<500);
   assert.ok(!/What key point should be remembered|What distinction or trap must you avoid|Compare: Key Comparison/.test(c.front));
   assert.ok(!c.back.startsWith("{'misconception':"));
   assert.ok(c.source_reference && c.module_title);
 }
 for(const m of Object.values(mappings))for(const id of m.recommended_concept_card_ids||[])assert.ok(ids.has(id),id);
});
test('two-sided reviewer hides answer and ratings until flipped, and refreshes saved legacy text without losing schedule',async()=>{
 const {ctx,root}=fixture();
 const id='FC-POL-M046-003';
 ctx.FlashcardScheduler.addCard({card_id:id,front:'Old generic front',back:'Old answer'});
 const old=ctx.FlashcardScheduler.loadStore().cards[id];
 await ctx.FlashcardEngine.loadPolityData();
 const fresh=ctx.FlashcardScheduler.loadStore().cards[id];
 assert.notEqual(fresh.front,old.front);assert.equal(fresh.nextReviewDate,old.nextReviewDate);
 assert.equal(fresh.reviewCount,old.reviewCount);
 ctx.FlashcardUI.openCentre();
 assert.match(root.innerHTML,/id="fc-study-back" class="fc-face fc-answer-face" hidden/);
 assert.match(root.innerHTML,/id="fc-grade" hidden/);
 const front=root.querySelector('#fc-question-face'),back=root.querySelector('#fc-study-back'),grade=root.querySelector('#fc-grade');
 front.hidden=false;back.hidden=true;grade.hidden=true;
 root.querySelector('#fc-flip-btn').setAttribute=()=>{};
 root.querySelector('#fc-study-card').classList={toggle:()=>{}};
 ctx.FlashcardUI.flipCard();assert.equal(front.hidden,true);assert.equal(back.hidden,false);assert.equal(grade.hidden,false);
 ctx.FlashcardUI.flipCard();assert.equal(front.hidden,false);assert.equal(back.hidden,true);assert.equal(grade.hidden,true);
});
test('History data cover all 50 modules with unique cards, complete safe PYQ mappings and same-subject links',async()=>{
 const h=JSON.parse(read('data/flashcards/history.json'));
 const hm=JSON.parse(read('data/flashcards/history-question-mappings.json')).mappings;
 const rel=JSON.parse(read('data/flashcards/history-relationships.json')).relationships;
 const moduleBank=JSON.parse(read('data/recall/history.json')).modules;
 const ids=new Map(h.cards.map(c=>[c.card_id,c]));
 assert.equal(ids.size,h.cards.length);
 assert.equal(new Set(h.cards.map(c=>c.front)).size,h.cards.length);
 assert.equal(Object.keys(rel).length,50);
 assert.equal(Object.keys(hm).length,bank.filter(q=>q.topic==="ii").length);
 for(const mid of Object.keys(moduleBank)) assert.ok(h.cards.filter(c=>c.recall_module_id===mid).length>=8);
 for(const c of h.cards){assert.equal(c.subject_code,'HIS');assert.ok(c.front.length>12 && c.back.length>1 && c.back.length<500);assert.ok(c.source_reference && moduleBank[c.recall_module_id]);}
 for(const q of bank.filter(q=>q.topic==='ii')){
   const m=hm[q.id];assert.equal(m.module_id,q.historyRecallModuleId);
   assert.ok(m.recommended_concept_card_ids.length>0);
   for(const cid of m.recommended_concept_card_ids)assert.equal(ids.get(cid).recall_module_id,m.module_id);
   if(q.answer==='X'||['unverified','provisional'].includes(q.answerStatus)||['needs_source_review','review_candidate','reconstructed_source'].includes(q.qaStatus))assert.equal(m.eligible_question_card,false);
 }
 for(const r of Object.values(rel))for(const m of r.adjacent_concepts)assert.ok(moduleBank[m]);
});
test('History question opens two-sided cards with a safe original PYQ, preserves Polity, updates one deck',async()=>{
 const {ctx,root}=fixture();
 const engine=ctx.FlashcardEngine;
 const q=bank.find(q=>q.id==='pre-2025-q1');
 const p=engine.loadHistoryData();assert.equal(engine.loadHistoryData(),p);await p;
 assert.equal(engine.state.loaded,false);
 const rec=engine.recommendForQuestion(q,{outcome:'incorrect'});
 assert.equal(rec.originalQuestion.subject_code,'HIS'); assert.equal(rec.moduleId,'HIS-M039');
 assert.match(rec.originalQuestion.source_reference,/Existing answer key/);
 ctx.FlashcardUI.openForQuestion(q.id,{outcome:'incorrect'});await flush();
 assert.match(root.innerHTML,/HIS-M039/);
 root.querySelector('#fc-add-all-btn').onclick();
 let saved=ctx.FlashcardScheduler.loadStore().cards;
 assert.ok(saved['QFC-'+q.id]);
 ctx.FlashcardUI.openForModule('POL-M046');await flush();root.querySelector('#fc-add-all-btn').onclick();
 ctx.FlashcardUI.openForModule('HIS-M044');await flush();
 const cards=engine.getState('HIS').cardsByModule['HIS-M044'];
 assert.equal(root.querySelectorAll('.fc-pick').length,cards.length);
 root.querySelector('#fc-add-all-btn').onclick();
 saved=ctx.FlashcardScheduler.loadStore().cards;
 assert.ok(Object.values(saved).some(c=>c.subject_code==='POL'));
 assert.ok(Object.values(saved).some(c=>c.subject_code==='HIS'));
 assert.ok(cards.every(c=>saved[c.card_id]));
 ctx.FlashcardUI.openForModule('HIS-M044');await flush();assert.equal(root.querySelectorAll('.fc-pick:not(:disabled)').length,0);
 const bad=bank.find(q=>q.topic==='ii'&&q.answer==='X');
 const br=engine.recommendForQuestion(bad,{outcome:'incorrect'});
 assert.equal(br.originalQuestion,null);assert.ok(br.coreConcepts.length+br.relatedConcepts.length>0);
 const derived=engine.getRelatedPYQsForCards(cards,bank,{});
 assert.ok(derived.questions.every(q=>q.topic==='ii'&&q.historyRecallModuleId==='HIS-M044'));
 ctx.FlashcardUI.openCentre();assert.match(root.innerHTML,/Personal Flashcard Centre/);
 assert.match(root.innerHTML,/id="fc-study-back".*hidden/);
 assert.match(read('js/subject-recall.js'),/data-module-flashcards/);
 assert.match(read('js/subject-recall.js'),/FlashcardUI.openForModule\(moduleId\)/);
});
test('Economics bank covers all 72 modules; question mappings, category statistics and safe original cards resolve',async()=>{
 const h=JSON.parse(read('data/flashcards/economy.json'));
 const hm=JSON.parse(read('data/flashcards/economy-question-mappings.json'));
 const rel=JSON.parse(read('data/flashcards/economy-relationships.json')).relationships;
 const moduleBank=JSON.parse(read('data/recall/economy.json')).modules;
 const ids=new Map(h.cards.map(c=>[c.card_id,c]));
 assert.equal(ids.size,h.total_cards);
 assert.equal(new Set(h.cards.map(c=>c.front)).size,h.total_cards);
 assert.equal(Object.keys(rel).length,72);
 assert.equal(Object.keys(hm.mappings).length,bank.filter(q=>q.topic==="v").length);
 assert.equal(Object.values(h.category_breakdown).reduce((a,b)=>a+b,0),h.total_cards);
 for(const mid of Object.keys(moduleBank))assert.ok(h.cards.filter(c=>c.recall_module_id===mid).length>=6);
 for(const c of h.cards){assert.equal(c.subject_code,'ECO');assert.ok(c.front.length>12 && c.back.length>1 && c.back.length<500);assert.ok(c.source_reference && moduleBank[c.recall_module_id]);}
 for(const r of Object.values(rel))for(const mid of r.adjacent_concepts)assert.ok(moduleBank[mid]);
 const {ctx}=fixture();await ctx.FlashcardEngine.loadEconomyData();
 for(const q of bank.filter(q=>q.topic==='v')){
   const m=hm.mappings[q.id];assert.equal(m.module_id,q.economyRecallModuleId);
   assert.ok(m.recommended_concept_card_ids.length>0);
   for(const cid of m.recommended_concept_card_ids)assert.equal(ids.get(cid).recall_module_id,m.module_id);
   assert.equal(Boolean(ctx.FlashcardEngine.buildQuestionCard(q)),m.eligible_question_card,q.id);
 }
 assert.match(read('js/sukapha-recall.js'),/ecoModuleFlashcardBtn/);
 assert.match(read('js/sukapha-recall.js'),/openForModule\(moduleId\)/);
});
test('Economics picker, three-subject lazy load, shared deck, schedule and original exclusion',async()=>{
 const {ctx,root}=fixture();
 const eng=ctx.FlashcardEngine;
 const eco=eng.loadEconomyData();assert.equal(eco,eng.loadEconomyData());
 await Promise.all([eco,eng.loadHistoryData(),eng.loadPolityData()]);
 assert.equal(Object.keys(eng.getState('ECO').cardsByModule).length,72);
 assert.equal(Object.keys(eng.getState('HIS').cardsByModule).length,50);
 assert.equal(Object.keys(eng.getState('POL').cardsByModule).length,67);
 for(const mid of ['POL-M046','HIS-M001','ECO-M007']){
   ctx.FlashcardUI.openForModule(mid);await flush();
   assert.match(root.innerHTML,new RegExp(mid));
   assert.equal(root.querySelectorAll('.fc-pick').length,eng.getState(eng.subjectForModule(mid)).cardsByModule[mid].length);
   root.querySelector('#fc-add-all-btn').onclick();
 }
 let saved=ctx.FlashcardScheduler.loadStore().cards;
 for(const code of ['POL','HIS','ECO'])assert.ok(Object.keys(saved).some(id=>id.startsWith('FC-'+code)));
 const q=bank.find(q=>q.topic==='v' && eng.buildQuestionCard(q));
 const excluded=bank.find(q=>q.topic==='v' && !eng.buildQuestionCard(q));
 ctx.FlashcardUI.openForQuestion(q.id);await flush();assert.match(root.innerHTML,/Original Question/);
 root.querySelector('#fc-add-all-btn').onclick();
 saved=ctx.FlashcardScheduler.loadStore().cards;assert.ok(saved['QFC-'+q.id]);assert.equal(saved['QFC-'+q.id].subject_code,'ECO');
 ctx.FlashcardUI.openForQuestion(excluded.id);await flush();assert.match(root.innerHTML,/Original question card unavailable/);
 const before=Object.keys(saved).length;ctx.FlashcardUI.openForQuestion(q.id);await flush();root.querySelector('#fc-add-all-btn').onclick();assert.equal(Object.keys(ctx.FlashcardScheduler.loadStore().cards).length,before);
 ctx.FlashcardUI.openCentre();assert.match(root.innerHTML,/id="fc-study-back" class="fc-face fc-answer-face" hidden/);
 ctx.FlashcardUI._rate('QFC-'+q.id,'good');assert.equal(ctx.FlashcardScheduler.loadStore().cards['QFC-'+q.id].reviewCount,1);
});
test('Geography bank covers all 38 modules; unique prompts, same-subject links and safe original cards',async()=>{
 const b=JSON.parse(read('data/flashcards/geography.json'));
 const qm=JSON.parse(read('data/flashcards/geography-question-mappings.json'));
 const rel=JSON.parse(read('data/flashcards/geography-relationships.json')).relationships;
 const modules=JSON.parse(read('data/recall/geography.json')).modules;
 const ids=new Map(b.cards.map(c=>[c.card_id,c]));
 assert.equal(ids.size,b.total_cards);
 assert.equal(new Set(b.cards.map(c=>c.front)).size,b.total_cards);
 assert.equal(Object.keys(rel).length,38);
 assert.equal(Object.keys(qm.mappings).length,bank.filter(q=>q.topic==="iii").length);
 assert.equal(Object.values(b.category_breakdown).reduce((a,b)=>a+b,0),b.total_cards);
 for(const mid of Object.keys(modules))assert.ok(b.cards.filter(c=>c.recall_module_id===mid).length>=11);
 for(const c of b.cards){assert.equal(c.subject_code,'GEO');assert.ok(c.front.length>12 && c.back.length>1 && c.back.length<500,c.card_id);assert.ok(c.source_reference && modules[c.recall_module_id]);}
 for(const r of Object.values(rel))for(const mid of r.adjacent_concepts)assert.ok(modules[mid]);
 const {ctx}=fixture();await ctx.FlashcardEngine.loadGeographyData();
 for(const q of bank.filter(q=>q.topic==='iii')){
   const m=qm.mappings[q.id];assert.equal(m.module_id,q.geographyRecallModuleId);
   assert.ok(m.recommended_concept_card_ids.length>0);
   for(const cid of m.recommended_concept_card_ids)assert.equal(ids.get(cid).recall_module_id,m.module_id);
   assert.equal(Boolean(ctx.FlashcardEngine.buildQuestionCard(q)),m.eligible_question_card,q.id);
 }
 assert.match(read('js/geography-recall.js'),/geoModuleFlashcardBtn/);
 assert.match(read('js/geography-recall.js'),/openForModule\(moduleId\)/);
});
test('Four-subject independent loading and mixed deck, Geography original options, recall picker, scheduling and safety',async()=>{
 const {ctx,root}=fixture(),eng=ctx.FlashcardEngine;
 const geo=eng.loadGeographyData();assert.equal(geo,eng.loadGeographyData());
 await Promise.all([geo,eng.loadEconomyData(),eng.loadHistoryData(),eng.loadPolityData()]);
 for(const [code,n] of [['POL',67],['HIS',50],['ECO',72],['GEO',38]])assert.equal(Object.keys(eng.getState(code).cardsByModule).length,n);
 for(const mid of ['POL-M046','HIS-M001','ECO-M007','GEO-M034']){
   ctx.FlashcardUI.openForModule(mid);await flush();
   assert.match(root.innerHTML,new RegExp(mid));
   assert.equal(root.querySelectorAll('.fc-pick').length,eng.getState(eng.subjectForModule(mid)).cardsByModule[mid].length);
   root.querySelector('#fc-add-all-btn').onclick();
 }
 let saved=ctx.FlashcardScheduler.loadStore().cards;
 for(const code of ['POL','HIS','ECO','GEO'])assert.ok(Object.keys(saved).some(id=>id.startsWith('FC-'+code)));
 const q=bank.find(q=>q.id==='pre-2025-q13');
 assert.ok(eng.buildQuestionCard(q).front.includes('D.'));
 ctx.FlashcardUI.openForQuestion(q.id);await flush();assert.match(root.innerHTML,/Original Question/);
 root.querySelector('#fc-add-all-btn').onclick();
 saved=ctx.FlashcardScheduler.loadStore().cards;assert.equal(saved['QFC-'+q.id].subject_code,'GEO');assert.match(saved['QFC-'+q.id].back,/APSC provisional answer \(not final\): D\./);
 const excluded=bank.find(q=>q.topic==='iii'&&!eng.buildQuestionCard(q));
 ctx.FlashcardUI.openForQuestion(excluded.id);await flush();assert.match(root.innerHTML,/Original question card unavailable/);
 const before=Object.keys(saved).length;ctx.FlashcardUI.openForQuestion(q.id);await flush();root.querySelector('#fc-add-all-btn').onclick();assert.equal(Object.keys(ctx.FlashcardScheduler.loadStore().cards).length,before);
 ctx.FlashcardUI.openCentre();assert.match(root.innerHTML,/id="fc-study-back" class="fc-face fc-answer-face" hidden/);
 ctx.FlashcardUI._rate('QFC-'+q.id,'good');assert.equal(ctx.FlashcardScheduler.loadStore().cards['QFC-'+q.id].reviewCount,1);
});
test('reference-checked new question cohort uses existing module links, original cards and shared scheduler',async()=>{
 const {ctx}=fixture(), e=ctx.FlashcardEngine;
 for(const q of bank.filter(q=>q.id.startsWith('pre-home-guards-26-q'))){
  const code=e.subjectForQuestion(q);assert.ok(code,q.id);
  await e.loadSubjectData(code);
  const rec=e.recommendForQuestion(q,{outcome:'incorrect'});
  if(ctx.SukaphaEligibility.eligible(q)){assert.equal(rec.originalQuestion.card_id,'QFC-'+q.id);assert.ok(rec.coreConcepts.length);}else assert.equal(rec.originalQuestion,null);assert.ok(rec.moduleId);
 }
});
