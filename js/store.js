// Local repository. Only this adapter accesses browser storage and HTTP directly.
(function (g) {
  "use strict";
  const keys = new Set([
    "apsc_mains_master_tracker_v1","apsc_pre_quiz_attempts_v2","apsc_mock_history_v1",
    "apsc_daily_quiz_state_v1","apsc_daily_quiz_history_v1","apsc_mock_full_history_v1",
    "apsc_upsc_tracker_meta_v1","apsc_study_material_ah_v1","sukapha_flashcards_v1",
    "sukapha_prelims_order_v1",
    // Per-subject recall progress keys come from js/subject-registry.js.
    ...g.SukaphaSubjects.list.map(s => s.storageKey)
  ]);
  const allowed = k => typeof k === "string" && (keys.has(k) ||
    /^sukapha_diag_(?:last_attempt_v1|blueprint_checks_v1)(?:_(?:adre|apsc))?(?:_baseline)?$/.test(k) ||
    /^sukapha_diag_plan_v2_(?:adre|apsc)_[a-zA-Z0-9_.:+-]+$/.test(k));
  function warn(e) {
    console.warn("Student storage operation failed", e);
    if (g.document && g.document.body && g.document.createElement) {
      try {
        if (g.document.getElementById("ss-storage-warning")) return;
        const el = g.document.createElement("div"); el.id="ss-storage-warning";
        el.setAttribute("role","alert"); el.style.cssText="position:fixed;bottom:0;left:0;right:0;background:#fff1d6;color:#682a10;padding:10px;z-index:100000;text-align:center";
        el.textContent="Student progress could not be saved or read. Check browser storage and export your progress before closing.";
        g.document.body.appendChild(el);
      } catch (_) {}
    }
  }
  const getItem = key => {try { return g.localStorage.getItem(key); } catch(e){warn(e);throw e;}};
  const setItem = (key,value) => {try {g.localStorage.setItem(key,value);} catch(e){warn(e);throw e;}};
  const removeItem = key => {try {g.localStorage.removeItem(key);} catch(e){warn(e);throw e;}};
  const parse = raw => JSON.parse(raw, (key,value) => {
    if (["__proto__","constructor","prototype"].includes(key)) throw Error("Unsafe backup property");
    return value;
  });
  function snapshot() {
    const out = Object.create(null);
    for(let i=0;i<g.localStorage.length;i++){
      const k=g.localStorage.key(i); if(allowed(k)) out[k]=getItem(k);
    }
    return out;
  }
  function restore(values) {
    if(!values || typeof values !== "object" || Array.isArray(values)) throw Error("Invalid backup snapshot");
    const entries=Object.entries(values);
    if(entries.length>20000)throw Error("Backup too large");
    for(const [k,v] of entries){
      if(!allowed(k)||typeof v!=="string"||v.length>10000000)throw Error("Invalid backup key/value: "+k);
      const data=parse(v); if(data===null||typeof data!=="object")throw Error("Invalid state for "+k);
    }
    const previous=entries.map(([k])=>[k,getItem(k)]);
    try { for(const [k,v] of entries)setItem(k,v); }
    catch(e){for(const [k,v] of previous)try{v===null?removeItem(k):setItem(k,v);}catch(_){} throw e;}
  }
  g.SukaphaStore=Object.freeze({
    getItem,setItem,removeItem,exportSnapshot:snapshot,restoreSnapshot:restore,parseBackup:parse,
    async get(k,fallback=null){const raw=getItem(k);return raw===null?fallback:parse(raw);},
    async set(k,v){setItem(k,JSON.stringify(v));},async remove(k){removeItem(k);},
    fetchResource:(url,options)=>g.fetch(url,options),
    async fetchJSON(url,options){const r=await g.fetch(url,options);if(!r.ok)throw Error("HTTP "+r.status+" "+url);return r.json();}
  });
})(typeof window!=="undefined"?window:globalThis);
