// Seeded, subject-local full-bank permutations; no mutation of academic or student records.
(function(g){
  const KEY="sukapha_prelims_order_v1", modes=new Set(["default","recycled","freq_desc","freq_asc"]);
  let cachedBank,cachedSeed,ranks;
  function hash(s){let n=2166136261;for(const c of String(s)){n^=c.charCodeAt(0);n=Math.imul(n,16777619);}return n>>>0;}
  function rng(seed){let a=seed;return ()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^(a>>>15),1|a);t^=t+Math.imul(t^(t>>>7),61|t);return ((t^(t>>>14))>>>0)/4294967296;};}
  function getState(){try{const s=JSON.parse(g.SukaphaStore.getItem(KEY)||"{}");return {seed:typeof s.seed==="string"?s.seed:"",mode:modes.has(s.mode)?s.mode:"default"};}catch(_){return {seed:"",mode:"default"};}}
  function setMode(mode){if(!modes.has(mode))return;const s=getState();s.mode=mode;g.SukaphaStore.setItem(KEY,JSON.stringify(s));}
  function recycle(){const old=getState();const seed=String(Date.now())+"-"+Math.random().toString(36).slice(2)+"-"+old.seed.slice(0,12);
    const s={seed,mode:"recycled"};g.SukaphaStore.setItem(KEY,JSON.stringify(s));return s;}
  function order(list,bank,seed){
    if(!seed)return list.slice();
    if(cachedBank!==bank||cachedSeed!==seed){
      const groups=new Map();ranks=new Map();
      for(const q of bank){if(!groups.has(q.topic))groups.set(q.topic,[]);groups.get(q.topic).push(q.id);}
      for(const [subject,ids] of groups){const rand=rng(hash(seed+"|"+subject));for(let i=ids.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[ids[i],ids[j]]=[ids[j],ids[i]];}ids.forEach((id,i)=>ranks.set(id,i));}
      cachedBank=bank;cachedSeed=seed;
    }
    const groups=new Map(),positions=new Map();
    for(const q of list){if(!groups.has(q.topic))groups.set(q.topic,[]);groups.get(q.topic).push(q);}
    for(const [subject,items] of groups){items.sort((a,b)=>(ranks.get(a.id)??Infinity)-(ranks.get(b.id)??Infinity));positions.set(subject,0);}
    return list.map(q=>{const i=positions.get(q.topic);positions.set(q.topic,i+1);return groups.get(q.topic)[i];});
  }
  g.SukaphaRecycle={getState,setMode,recycle,order};
})(window);
