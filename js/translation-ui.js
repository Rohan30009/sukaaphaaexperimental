/* Shared bilingual reading layer. Academic data and answer controls are never rewritten. */
(function(){
  'use strict';
  const script=document.currentScript;
  const workerURL=new URL('translation-worker.js',script.src);
  const selector='[data-paar-stem], #q-text, [data-paar-reader], [data-ppanel], [data-gpane], [data-epane], [data-pane], .fc-study-front, .fc-study-back, .fc-expl, .fc-card-front, .fc-card-back, [data-paar-extra]';
  const skip='[data-paar-ui],button,input,select,textarea,summary,svg,script,style,.qf-review,.qf-source-note,[aria-hidden="true"]';
  const records=new WeakMap(), jobs=new Map(), remembered=new Map();
  let worker,sequence=0,scheduled=false;
  function visible(el){
    if(!el||!el.isConnected||el.closest('[hidden],.hidden,[aria-hidden="true"]'))return false;
    for(let p=el;p&&p.nodeType===1;p=p.parentElement){
      if(p.tagName==='DETAILS'&&!p.open&&el!==p)return false;
      const s=getComputedStyle(p);
      if(s.display==='none'||s.visibility==='hidden')return false;
    }
    return true;
  }
  function read(el){
    if(!visible(el))return '';
    const out=[];
    function walk(n){
      if(n.nodeType===3){out.push(n.nodeValue);return;}
      if(n.nodeType!==1||n.matches(skip)||!visible(n))return;
      const block=/^(DIV|P|LI|H[1-6]|TR|TD|TH|BR|SECTION|ARTICLE|UL|OL|TABLE)$/.test(n.tagName);
      if(block)out.push('\n');
      for(const c of n.childNodes)walk(c);
      if(n.classList.contains('qf-marker'))out.push(' ');
      if(block)out.push('\n');
    }
    walk(el);
    return out.join('').split('\n').map(x=>x.replace(/\s+/g,' ').trim()).filter(Boolean).join('\n');
  }
  function scope(anchor){
    if(anchor.id==='q-text')return anchor.parentElement;
    if(anchor.querySelector('.qf-source'))return anchor;
    for(let p=anchor.parentElement;p&&p!==document.body;p=p.parentElement){
      if(p.querySelectorAll('[data-paar-stem],#q-text').length>1)break;
      if(p.matches('main,section[id^=view],#app'))break;
      if(p.querySelector('.qf-option,[data-paar-option]'))return p;
    }
    return anchor;
  }
  function partsFor(anchor){
    const parts=[];
    const add=(label,text)=>{text=String(text||'').trim();if(text)parts.push({label,text});};
    if(anchor.id==='q-text'){
      add('Passage',read(document.getElementById('q-passage')));
      add('Question',read(anchor));
      document.querySelectorAll('#q-options .option-item span').forEach((n,i)=>add('ABCD'[i]||String(i+1),read(n)));
    }else if(anchor.hasAttribute('data-paar-stem')){
      add('Question',read(anchor));
      const parent=scope(anchor);
      Array.from(parent.querySelectorAll('.qf-option,[data-paar-option]')).filter(visible).forEach((n,i)=>add(n.dataset.paarOption||'ABCD'[i]||String(i+1),n.hasAttribute('data-paar-option')?n.textContent.replace(/^[A-D]\.\s*/,''):read(n)));
      parent.querySelectorAll('[data-paar-explanation]').forEach(n=>add('Explanation',read(n)));
    }else add('',read(anchor));
    return parts;
  }
  function ensureWorker(){
    if(worker)return worker;
    worker=new Worker(workerURL,{type:'module'});
    worker.onmessage=({data})=>{
      const job=jobs.get(data.id);if(!job)return;
      if(data.type==='progress'){job.progress(data.message);return;}
      jobs.delete(data.id);
      if(data.type==='result')job.resolve(data);else job.reject(Error(data.message||'Translation unavailable'));
    };
    worker.onerror=()=>{jobs.forEach(j=>j.reject(Error('Translation worker could not start. Check your connection/browser.')));jobs.clear();worker.terminate();worker=null;};
    return worker;
  }
  function translate(parts,progress){
    return new Promise((resolve,reject)=>{
      try{const w=ensureWorker(),id=++sequence;jobs.set(id,{resolve,reject,progress});w.postMessage({type:'translate',id,parts:parts.map(p=>p.text)});}catch(e){reject(e);}
    });
  }
  function render(r,parts,result){
    r.panel.replaceChildren();
    const title=document.createElement('div');title.className='paar-title';title.textContent='অসমীয়া · Assamese (AI translation)';r.panel.append(title);
    result.parts.forEach((text,i)=>{
      const row=document.createElement('div');row.className='paar-row';row.lang='as';
      if(parts[i].label){const b=document.createElement('strong');b.lang='en';b.textContent=parts[i].label+': ';row.append(b);}
      row.append(document.createTextNode(text));r.panel.append(row);
    });
    const note=document.createElement('small');note.textContent='Machine translation — English is authoritative.'+(result.fallback?' Some segments were kept in English to avoid changing numbers, formulas or uncertain output.':'');r.panel.append(note);
    r.panel.hidden=false;r.button.textContent='Hide Assamese';r.button.setAttribute('aria-expanded','true');
  }
  function decorate(anchor){
    if(!visible(anchor))return;
    const parts=partsFor(anchor);if(!parts.length)return;
    const key=JSON.stringify(parts);
    let r=records.get(anchor);
    if(r&&r.wrap.isConnected){
      if(r.key!==key){r.key=key;r.token++;r.button.dataset.loading='';r.panel.hidden=true;r.status.textContent='';r.button.textContent='Translate to Assamese · অসমীয়া';r.button.setAttribute('aria-expanded','false');}
      return;
    }
    const wrap=document.createElement('div');wrap.className='paar-control';wrap.dataset.paarUi='';
    const button=document.createElement('button');button.type='button';button.className='paar-button';button.textContent='Translate to Assamese · অসমীয়া';button.setAttribute('aria-expanded','false');
    const status=document.createElement('span');status.className='paar-status';status.setAttribute('role','status');
    const panel=document.createElement('div');panel.className='paar-panel';panel.hidden=true;
    wrap.append(button,status,panel);
    const reader=anchor.matches('[data-paar-reader],[data-ppanel],[data-gpane],[data-epane],[data-pane]');
    if(reader)anchor.prepend(wrap);else anchor.after(wrap);
    r={wrap,button,status,panel,key,token:0};records.set(anchor,r);
    button.onclick=async e=>{
      e.stopPropagation();
      if(!panel.hidden){panel.hidden=true;button.textContent='Show Assamese · অসমীয়া';button.setAttribute('aria-expanded','false');return;}
      if(button.dataset.loading==='1'){r.token++;button.dataset.loading='';button.textContent='Translate to Assamese · অসমীয়া';status.textContent='';return;}
      const source=partsFor(anchor), k=JSON.stringify(source), token=++r.token;r.key=k;
      if(!source.length)return;
      if(remembered.has(k)){render(r,source,remembered.get(k));return;}
      button.dataset.loading='1';button.textContent='Cancel display';status.textContent='Preparing Paar… first use downloads the model.';
      const current=()=>anchor.isConnected&&r.token===token&&JSON.stringify(partsFor(anchor))===k;
      try{
        const result=await translate(source,message=>{if(current())status.textContent=message;});
        remembered.set(k,result);if(remembered.size>100)remembered.delete(remembered.keys().next().value);
        if(current()){status.textContent='';render(r,source,result);}
      }catch(error){if(current()){status.textContent='Translation unavailable. Check internet, browser or memory and retry.';button.textContent='Retry Assamese translation';}}
      finally{if(r.token===token){button.dataset.loading='';if(panel.hidden&&button.textContent==='Cancel display')button.textContent='Translate to Assamese · অসমীয়া';}}
    };
  }
  function scan(){scheduled=false;document.querySelectorAll(selector).forEach(decorate);}
  function schedule(){if(!scheduled){scheduled=true;requestAnimationFrame(scan);}}
  const observer=new MutationObserver(changes=>{
    const relevant=selector+', .qf-option, [data-paar-option], #q-options, #q-passage';
    if(changes.some(c=>{
      const target=c.target.nodeType===1?c.target:c.target.parentElement;
      if(!target||target.closest('[data-paar-ui]'))return false;
      if(target.closest(relevant))return true;
      if(c.type==='attributes')return Boolean(target.querySelector(relevant));
      return [...c.addedNodes,...c.removedNodes].some(n=>n.nodeType===1&&(n.matches(relevant)||n.querySelector(relevant)));
    }))schedule();
  });
  observer.observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['hidden','open','class','style']});
  schedule();
})();
