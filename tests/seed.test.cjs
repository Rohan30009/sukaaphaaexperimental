const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{spawnSync}=require('node:child_process');
const root=path.resolve(__dirname,'..');
function seed(dir){return spawnSync('python3',['-I',path.join(dir,'scripts/seed_postgres.py'),'--output',path.join(dir,'seed.sql')],{encoding:'utf8',maxBuffer:1e8});}
function copy(){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'seed-'));
 for(const p of ['scripts','data','js'])fs.cpSync(path.join(root,p),path.join(dir,p),{recursive:true});
 return dir;
}
function expectFailure(change,pattern){
 const dir=copy();
 try{change(dir);const r=seed(dir);assert.notEqual(r.status,0);assert.match(r.stderr,pattern);assert.equal(fs.existsSync(path.join(dir,'seed.sql')),false);}
 finally{fs.rmSync(dir,{recursive:true,force:true});}
}
test('seeds every subject',()=>{
 const dir=copy();
 try{const r=seed(dir);assert.equal(r.status,0,r.stderr);const json=p=>JSON.parse(fs.readFileSync(path.join(dir,p),'utf8')),subjects=fs.readdirSync(path.join(dir,'data/recall')).filter(f=>f!=='index.json');
   const sum=f=>subjects.reduce((n,s)=>n+f(s),0);
   assert.match(r.stdout,new RegExp('^recall_items '+sum(s=>Object.keys(json('data/recall/'+s).modules).length)+'$','m'));
   assert.match(r.stdout,new RegExp('^flashcards '+sum(s=>json('data/flashcards/'+s).cards.length)+'$','m'));}
 finally{fs.rmSync(dir,{recursive:true,force:true});}
});
test('fails on a data file it does not know about',()=>expectFailure(
 d=>fs.writeFileSync(path.join(d,'data/questions/new_bank.json'),'[]'),/new_bank\.json is neither imported/));
test('fails and names a broken reference',()=>expectFailure(d=>{
 const p=path.join(d,'data/flashcards/aptitude.json'),x=JSON.parse(fs.readFileSync(p,'utf8'));
 x.cards[0].recall_module_id='APT-M999';fs.writeFileSync(p,JSON.stringify(x));
},/APT-M999/));
