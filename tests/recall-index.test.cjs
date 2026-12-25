const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8'),json=p=>JSON.parse(read(p));
const ctx={};ctx.window=ctx;vm.createContext(ctx);vm.runInContext(read('js/subject-registry.js'),ctx);
test('recall index holds every registry subject with the same module IDs as its full bank',()=>{
 const index=json('data/recall/index.json'),subjects=ctx.SukaphaSubjects.list;
 assert.deepEqual(Object.keys(index).sort(),Array.from(subjects,s=>s.id).sort());
 for(const s of subjects)assert.deepEqual(Object.keys(index[s.id].modules).sort(),Object.keys(json(s.recall).modules).sort(),s.id);
});
