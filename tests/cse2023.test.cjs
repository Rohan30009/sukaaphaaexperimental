const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs');
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
test('2023 Series B is pilot with editorial safeguards with 100 positions and official dropped Q14',()=>{
 const p=read('data/papers/upsc/cse/2023.json'),idx=read('data/papers/index.json'),bank=read('data/questions/prelims.json');
 const ids=new Set(bank.map(q=>q.id));assert.equal(p.status,'pilot');assert.equal(p.series,'B');assert.equal(p.questions.length,100);assert.equal(p.questions[13].printedKey,'X');assert.equal(p.questions[13].unscored,true);
 assert.ok(idx.papers.some(x=>x.paperId===p.paperId&&x.status==='pilot'));
 p.questions.forEach((x,i)=>{assert.equal(x.position,i+1);if(x.questionId)assert.ok(ids.has(x.questionId));assert.equal(new Set(x.optionOrder).size,4);});
 assert.equal(bank.length,9451);
});
