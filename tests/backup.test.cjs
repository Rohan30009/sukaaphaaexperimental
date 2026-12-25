const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
function fixture(){
 const m=new Map();
 const ctx={console,localStorage:{get length(){return m.size},key:i=>[...m.keys()][i],getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)}};
 ctx.window=ctx;vm.createContext(ctx);
 for(const f of ['js/subject-registry.js','js/store.js'])vm.runInContext(read(f),ctx,{filename:f});
 return {store:ctx.SukaphaStore,subjects:ctx.SukaphaSubjects.list,storage:m};
}
// The same steps as the Backup and Restore buttons: snapshot, JSON file, parse, restore.
const roundTrip=(from,to)=>to.restoreSnapshot(from.parseBackup(JSON.stringify({__storageSnapshot:from.exportSnapshot()})).__storageSnapshot);
test('every subject progress key survives export, clear, restore',()=>{
 const {store,subjects,storage}=fixture();
 const expected=new Map(subjects.map(s=>[s.storageKey,JSON.stringify({subject:s.id})]));
 for(const [k,v] of expected)storage.set(k,v);
 const file=JSON.stringify({__storageSnapshot:store.exportSnapshot()});
 storage.clear();
 store.restoreSnapshot(store.parseBackup(file).__storageSnapshot);
 assert.deepEqual([...storage].sort(),[...expected].sort());
});
test('every recall progress key named in the code is allowlisted',()=>{
 const files=[...fs.readdirSync(path.join(root,'js')).map(f=>'js/'+f),'index.html','diagnostic.html','data-loader.js'];
 const used=new Set(files.flatMap(f=>read(f).match(/sukapha_[a-z0-9_]*recall[a-z0-9_]*_v\d+/g)||[]));
 assert.ok(used.size>=8,'key scan found too few keys');
 const {store,storage}=fixture();
 for(const k of used)storage.set(k,'{}');
 const exported=Object.keys(store.exportSnapshot());
 assert.deepEqual([...used].filter(k=>!exported.includes(k)),[]);
});
test('a backup made before the fix restores and leaves newer progress alone',()=>{
 const {store,storage}=fixture();
 storage.set('sukapha_ca_recall_progress_v1','{"keep":1}');
 store.restoreSnapshot(store.parseBackup('{"sukapha_polity_recall_v1":"{\\"old\\":1}"}'));
 assert.equal(storage.get('sukapha_polity_recall_v1'),'{"old":1}');
 assert.equal(storage.get('sukapha_ca_recall_progress_v1'),'{"keep":1}');
});
