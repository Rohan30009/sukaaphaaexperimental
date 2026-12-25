const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8'),bank=JSON.parse(read('data/questions/prelims.json'));
const ctx={window:null,document:{getElementById:()=>({addEventListener(){}})}};ctx.window=ctx;vm.createContext(ctx);
for(const f of ['js/eligibility.js','js/papers.js'])vm.runInContext(read(f),ctx);
const {resolve,canonicalPick}=ctx.SukaphaPapers,eligible=ctx.SukaphaEligibility.eligible;
const catalogue=JSON.parse(read('data/papers/index.json'));
test('catalogue references valid unique IDs without copying question text',()=>{
 assert.equal(new Set(bank.map(q=>q.id)).size,bank.length);assert.equal(bank.length,9451);
 assert.equal(catalogue.papers.length,40);
 for(const e of catalogue.papers){
  const p=JSON.parse(read(e.path));assert.equal(p.paperId,e.paperId);
  const used=new Set();for(const r of p.questions){assert.ok(r.questionId===null&&e.status==="review_pending"||bank.some(q=>q.id===r.questionId));if(r.questionId){assert.ok(!used.has(r.questionId));used.add(r.questionId);}assert.ok(!('stem' in r));assert.ok(!('options' in r));if(r.sourceImage)assert.ok(fs.existsSync(path.join(root,r.sourceImage)));}
 }
});
test('full Series A pilot resolves every source position without changing canonical bank order',()=>{
 const p=JSON.parse(read('data/papers/apsc/cce/2023.json')),qs=resolve(p,bank,eligible);
 assert.equal(qs.length,100);assert.equal(qs[0].id,'pre-2023-q1');assert.equal(qs[99].id,'pre-2023-q100');assert.equal(qs.filter(q=>q.paperUnscored).length,1);assert.equal(qs[86].paperUnscored,true);
 assert.equal(p.maximumMarks-qs.filter(q=>q.paperUnscored).length*p.positiveMarks,198);
});
test('option permutation retains canonical answer and canonical telemetry letter; rejects malformed mappings',()=>{
 const q=bank.find(eligible),p={status:'ready',totalQuestions:1,durationSec:120,positiveMarks:2,negativeMarks:.5,questions:[{position:1,questionId:q.id,optionOrder:['D','B','A','C']}]};
 const out=resolve(p,bank,eligible)[0];assert.equal(out.options.A,q.options.D);assert.equal(canonicalPick(out,out.answer),q.answer);
 assert.throws(()=>resolve({...p,status:'review_pending'},bank,eligible));
 assert.throws(()=>resolve({...p,totalQuestions:2},bank,eligible));
 assert.throws(()=>resolve({...p,questions:[{position:1,questionId:q.id,optionOrder:['A','A','B','C']}]},bank,eligible));
});
test('2022 Series D pilot resolves all 100 positions, with one unresolved answer quarantined',()=>{
 const p=JSON.parse(read('data/papers/apsc/cce/2022.json')),qs=resolve(p,bank,eligible);
 assert.equal(qs.length,100);assert.equal(qs.filter(q=>q.paperUnscored).length,1);
 assert.equal(qs[90].paperUnscored,true);assert.equal(p.maximumMarks-p.positiveMarks,198);
});
test('new Allied papers are review gated and added cohort is eligible for shared practice',()=>{
 const s=JSON.parse(read('data/papers/allied-ingestion-summary.json'));
 assert.equal(s.addedIds.length,20);assert.equal(s.papers.length,21);
 for(const id of s.addedIds){const q=bank.find(q=>q.id===id);assert.ok(eligible(q));assert.equal(q.examGroup,'allied');assert.ok(q.answerSource);}
 for(const entry of catalogue.papers.filter(e=>e.path.includes('/allied/'))){if(entry.status==="pilot"){const qs=resolve(JSON.parse(read(entry.path)),bank,eligible);assert.equal(qs.length,100);assert.equal(qs.filter(q=>q.paperUnscored).length,entry.unscoredCount);}else{assert.equal(entry.status,"review_pending");assert.throws(()=>resolve(JSON.parse(read(entry.path)),bank,eligible));}}
});
test('official provisional evidence is series-specific, review gated, and conflicts cannot be scored',()=>{
 const crypto=require('node:crypto'),s=JSON.parse(read('data/papers/allied-ingestion-summary.json')).answerKeyPass;
 assert.equal(s.papersWithOfficialProvisionalKeys,8);assert.equal(s.officialProvisionalPositions,750);assert.equal(s.newCanonicalIds,9);
 let keyCount=0,agree=0,conflict=0;
 for(const e of catalogue.papers.filter(e=>e.answerKeyPath)){
  const p=JSON.parse(read(e.path)),key=JSON.parse(read(e.answerKeyPath));
  assert.equal(p.series,key.series);assert.equal(p.paperId,key.paperId);assert.equal(key.status,'official_provisional');
  assert.equal(Object.keys(key.answers).length,p.totalQuestions);assert.ok(['review_pending','pilot'].includes(p.status));
  assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(root,key.evidenceFile))).digest('hex'),key.sha256);
  keyCount+=Object.keys(key.answers).length;
  for(const r of p.questions){
   if(!r.printedKey)continue;
   assert.equal(r.printedKey,key.answers[r.position]);
   const q=bank.find(q=>q.id===r.questionId);
   if(r.keyReconciliation==='agrees_with_canonical'){agree++;assert.equal(q.answer,r.canonicalKeyCandidate);}
   if(r.keyReconciliation==='canonical_conflict_review'){conflict++;assert.notEqual(q.answer,r.canonicalKeyCandidate);assert.equal(eligible(q),false);}
  }
 }
 assert.equal(keyCount,s.officialProvisionalPositions);assert.ok(agree>=s.canonicalAgreements);assert.ok(conflict>=0);
});
test('Home Guards and Soil Conservation Ranger include all 200 positions and protect disputed answers',()=>{
 for(const slug of ['home-guards-paper-i-qp-02-2026','soil-ranger-gs-2026-paper']){
   const p=JSON.parse(read('data/papers/apsc/allied/'+slug+'.json')),key=JSON.parse(read(p.answerKeyPath)),qs=resolve(p,bank,eligible);
   assert.equal(qs.length,100); assert.equal(p.questions.length,100);
   assert.equal(qs.filter(q=>q.paperUnscored).length,p.unscoredCount);
   for(let i=0;i<100;i++){
     const q=qs[i],r=p.questions[i];assert.equal(r.position,i+1);assert.equal(r.printedKey,key.answers[i+1]);assert.ok(q.expl.length>25);
     if(!q.paperUnscored)assert.equal(q.answer,r.printedKey);
     const subjects={i:'current',ii:'history',iii:'geography',iv:'polity',v:'economy',vi:'environment',vii:'science',viii:'aptitude'},s=subjects[q.topic],mid=q[s+'RecallModuleId'];
     const m=JSON.parse(read('data/recall/'+s+'.json')).modules[mid];assert.ok(m);assert.ok(m.associated_question_ids.includes(q.id));
     const map=JSON.parse(read('data/flashcards/'+s+'-question-mappings.json')).mappings[q.id];assert.equal(map.module_id,mid);assert.equal(map.eligible_question_card,!q.paperUnscored);
     if(!q.paperUnscored)assert.ok(map.recommended_concept_card_ids.length);
   }
 }
});

test('five CCE demo papers resolve all 500 positions and show answer provenance',()=>{for(const y of [2018,2022,2023,2024,2025]){const p=JSON.parse(read('data/papers/apsc/cce/'+y+'.json'));const qs=resolve(p,bank,eligible);assert.equal(qs.length,100);assert.equal(qs.filter(q=>q.paperUnscored).length,p.unscoredCount);for(const q of qs){if(q.answerStatus==='best_estimated')assert.match(q.expl,/Best estimated answer/);if(q.answerStatus==='official_provisional')assert.match(q.expl,/provisional key/);}}});

test('UPSC CSE 2025 A and 2026 D full-length pilots reuse canonical IDs, preserve source order, and gate key conflicts',()=>{
 const entries=catalogue.papers.filter(e=>e.authority==='UPSC'&&e.exam==='CSE'&&[2025,2026].includes(e.year));assert.equal(entries.length,2);
 const seen=new Set(),subjects={i:'current',ii:'history',iii:'geography',iv:'polity',v:'economy',vi:'environment',vii:'science',viii:'aptitude'};
 for(const e of entries){
  const p=JSON.parse(read(e.path)),qs=resolve(p,bank,eligible);assert.equal(qs.length,100);assert.equal(p.durationSec,7200);assert.equal(p.positiveMarks,2);assert.equal(p.negativeMarks,2/3);
  assert.equal(qs.filter(q=>q.paperUnscored).length,p.unscoredCount);
  assert.equal(p.unscoredCount,e.year===2025?4:1);assert.equal(qs[0].id,e.year===2025?'upsc-pre-493':'upsc-pre-1444');
  assert.equal(qs[99].id,e.year===2025?'upsc-pre-2442':'upsc-pre-2318');
  const key=e.year===2025?JSON.parse(read(p.secondaryKeyPath)):null;
  for(let i=0;i<100;i++){
   const q=qs[i],r=p.questions[i];assert.equal(r.position,i+1);assert.ok(!seen.has(q.id));seen.add(q.id);assert.ok(q.stem.length>10);assert.equal(Object.keys(q.options).length,4);assert.ok(Object.values(q.options).every(x=>x.trim().length>0));
   if(key){assert.equal(r.printedKey,key.answers[i+1]);if(!r.unscored)assert.equal(q.answer,r.printedKey);}
   else if(!r.unscored)assert.equal(q.answerStatus,'best_estimated');
   const s=subjects[q.topic],mid=bank.find(x=>x.id===q.id)[s+'RecallModuleId'];
   const m=JSON.parse(read('data/recall/'+s+'.json')).modules[mid];assert.ok(m.associated_question_ids.includes(q.id));
   const mapping=JSON.parse(read('data/flashcards/'+s+'-question-mappings.json')).mappings[q.id];assert.equal(mapping.module_id,mid);assert.equal(mapping.eligible_question_card,!r.unscored);
   if(!r.unscored){const cards=JSON.parse(read('data/flashcards/'+s+'.json')).cards;assert.ok(mapping.recommended_concept_card_ids.some(id=>cards.some(c=>c.card_id===id&&c.related_question_ids.includes(q.id))));}
  }
 }
 assert.equal(seen.size,200);
});


test('UPSC CSE 2024 Series A preserves 100 original positions and official drops',()=>{
 const p=JSON.parse(read('data/papers/upsc/cse/2024.json'));
 assert.equal(p.questions.length,100);assert.equal(p.series,'A');
 assert.deepEqual(p.questions.filter(q=>q.printedKey==='X').map(q=>q.position),[20,52,57]);
 assert.equal(new Set(p.questions.map(q=>q.questionId)).size,100);
 for(let i=0;i<100;i++){const x=p.questions[i];assert.equal(x.position,i+1);assert.ok(bank.some(q=>q.id===x.questionId));assert.deepEqual([...x.optionOrder].sort(),['A','B','C','D']);if(x.printedKey==='X')assert.equal(x.unscored,true);}
 assert.equal(p.questions[29].questionId,'upsc-cse-2024-gs1-a-q030');
 assert.equal(p.questions[50].questionId,'upsc-cse-2024-gs1-a-q051');
 assert.ok(catalogue.papers.some(e=>e.paperId===p.paperId));
});
test('UPSC CSE 2024 pilot resolves and quarantines official drops, conflicts and new editorial records',()=>{
 const p=JSON.parse(read('data/papers/upsc/cse/2024.json'));
 const qs=resolve(p,bank,eligible);
 assert.equal(qs.length,100);
 assert.equal(qs.filter(q=>q.paperUnscored).length,p.unscoredCount);
 assert.equal(p.unscoredCount,7);
});
