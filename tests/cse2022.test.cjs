const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm');
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const bank=read('data/questions/prelims.json'),p=read('data/papers/upsc/cse/2022.json'),idx=read('data/papers/index.json');
const ctx={window:null,document:{getElementById:()=>({addEventListener(){}})}};ctx.window=ctx;vm.createContext(ctx);
for(const f of ['js/eligibility.js','js/papers.js'])vm.runInContext(fs.readFileSync(f,'utf8'),ctx);
test('2022 secondary pilot has 100 unique canonical references and 7 quarantined',()=>{
 assert.equal(p.status,'pilot');assert.equal(p.questions.length,100);assert.equal(p.unscoredCount,7);assert.equal(new Set(p.questions.map(q=>q.questionId)).size,100);
 assert.ok(idx.papers.some(e=>e.paperId===p.paperId));
 for(let i=0;i<100;i++){const r=p.questions[i];assert.equal(r.position,i+1);assert.ok(bank.some(q=>q.id===r.questionId));assert.deepEqual([...r.optionOrder].sort(),['A','B','C','D']);}
 const resolved=ctx.SukaphaPapers.resolve(p,bank,ctx.SukaphaEligibility.eligible);assert.equal(resolved.length,100);assert.equal(resolved.filter(q=>q.paperUnscored).length,7);
});
