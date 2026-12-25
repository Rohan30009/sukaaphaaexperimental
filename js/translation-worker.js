/* Local inference only. No question text is sent to the model host. */
import './translation-core.js';
const T=globalThis.PaarText;
let modelPromise, queue=Promise.resolve(), dbPromise;
function database(){
  if(!dbPromise) dbPromise=new Promise(resolve=>{
    try{
      const req=indexedDB.open('sukapha-paar-translations',1);
      req.onupgradeneeded=()=>req.result.createObjectStore('sentences');
      req.onsuccess=()=>resolve(req.result);
      req.onerror=req.onblocked=()=>resolve(null);
    }catch{resolve(null);}
  });
  return dbPromise;
}
async function cacheGet(key){
  try{const db=await database();if(!db)return undefined;return await new Promise(resolve=>{const r=db.transaction('sentences').objectStore('sentences').get(key);r.onsuccess=()=>resolve(r.result);r.onerror=()=>resolve(undefined);});}catch{return undefined;}
}
async function cachePut(key,value){
  try{const db=await database();if(db)db.transaction('sentences','readwrite').objectStore('sentences').put(value,key);}catch{/* Storage disabled or full: inference remains available. */}
}
function getModel(id){
  if(!modelPromise) modelPromise=(async()=>{
    const {pipeline,env}=await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1');
    env.allowLocalModels=false;
    if(env.backends?.onnx?.wasm)env.backends.onnx.wasm.numThreads=1;
    return pipeline('translation',T.MODEL,{dtype:'q8',device:'wasm', progress_callback:p=>{
      if(p.status==='progress')postMessage({id,type:'progress',message:'Downloading Paar model… '+Math.round(p.progress||0)+'% ('+String(p.file||'model').split('/').pop()+')'});
      else if(p.status==='ready')postMessage({id,type:'progress',message:'Model ready. Translating…'});
    }});
  })().catch(error=>{modelPromise=null;throw error;});
  return modelPromise;
}
async function run({id,parts}){
  let fallback=0, results=[];
  for(let i=0;i<parts.length;i++){
    postMessage({id,type:'progress',message:'Translating '+(i+1)+' of '+parts.length+'…'});
    const lines=[];
    for(const line of String(parts[i]).split(/\r?\n/)){
      const translated=[];
      for(const sentence of T.sentences(line)){
        if(!/[A-Za-z]/.test(sentence)||/[=<>±×÷√∑∫^]/.test(sentence)){translated.push(sentence);if(/[A-Za-z]/.test(sentence))fallback++;continue;}
        const key=T.VERSION+'\n'+sentence;
        let saved=await cacheGet(key);
        if(saved){translated.push(saved);continue;}
        const model=await getModel(id);
        const count=s=>model.tokenizer.encode(s).length;
        const chunks=T.fit(sentence,count);
        if(!chunks){translated.push(sentence);fallback++;continue;}
        let values=[];
        for(const chunk of chunks){
          const [r]=await model(chunk,{max_new_tokens:200,num_beams:1});
          const out=r?.translation_text?.trim();
          if(!T.safeResult(chunk,out)){values=null;break;}
          values.push(out);
        }
        if(values){const value=values.join(' ');translated.push(value);await cachePut(key,value);}
        else{translated.push(sentence);fallback++;}
      }
      lines.push(translated.join(' '));
    }
    results.push(lines.join('\n'));
  }
  postMessage({id,type:'result',parts:results,fallback});
}
self.onmessage=({data})=>{
  if(data?.type!=='translate'||!Array.isArray(data.parts))return;
  queue=queue.then(()=>run(data)).catch(error=>postMessage({id:data.id,type:'error',message:String(error?.message||error)}));
};
