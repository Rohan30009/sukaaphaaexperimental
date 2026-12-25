/* Static, question-specific academic prescriptions; no runtime AI or service. */
(function(root){
  'use strict';
  const e=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function interpret(d){
    if(!d.r.selected)return ['Not attempted','Could reflect skipping, time or a knowledge gap.',0.72];
    if(!d.isCorrect)return d.r.confidence==='Sure'?['Possible misconception','High-confidence incorrect response; verify the underlying concept.',1.2]:['Possible knowledge gap','Incorrect response; revisit the concept before timed practice.',1];
    if(d.r.confidence==='Guess'||d.r.confidence==='50-50')return ['Fragile knowledge','Correct but uncertain; reinforce with retrieval and a fresh example.',0.58];
    if(d.isSlow)return ['Possible speed gap','Correct but slower than the indicative target; practise retrieval or calculation.',0.35];
    return ['Demonstrated recall','Correct at the sampled pace; maintain with periodic review.',0];
  }
  function analyse(key,details,db){
    const by={};const rows=details.map(d=>{
      const m=db[key+':'+d.q.id];if(!m)throw Error('Missing academic mapping: '+key+':'+d.q.id);
      const [finding,reason,weight]=interpret(d);
      const impact=d.q.academic_note?0:weight*(d.q.difficulty?.toLowerCase()==='easy'?1.12:1);
      const r={...m,finding:d.q.academic_note?'Answer key under review':finding,reason:d.q.academic_note||reason,impact,correct:d.isCorrect,attempted:!!d.r.selected,marks:d.q.marks,loss:d.isCorrect?0:d.q.marks+(d.r.selected?Number(d.q.negative_marks||0):0),time:d.r.time_spent_sec,confidence:d.r.confidence};
      const s=by[m.subject]??={subject:m.subject,rows:[],correct:0,attempted:0,available:0,loss:0,impact:0};
      s.rows.push(r);s.correct+=Number(r.correct);s.attempted+=Number(r.attempted);s.available+=r.marks;s.loss+=r.loss;s.impact+=impact;
      return r;
    });
    const groups=Object.values(by).map(s=>({...s,priority:s.impact/s.rows.length*.7+Math.min(1,s.loss/Math.max(1,s.available))*.2+Math.min(1,s.rows.filter(r=>r.impact>0).length/4)*.1})).sort((a,b)=>b.priority-a.priority||a.subject.localeCompare(b.subject));
    const need=rows.filter(r=>r.impact>0).sort((a,b)=>b.impact-a.impact||groups.findIndex(s=>s.subject===a.subject)-groups.findIndex(s=>s.subject===b.subject)||a.question_id-b.question_id);
    // Round-robin subjects, taking the most salient concepts within each subject.
    const queues=groups.map(s=>need.filter(r=>r.subject===s.subject));
    const focus=[];while(focus.length<9&&queues.some(q=>q.length)){for(const q of queues){if(q.length&&focus.length<9)focus.push(q.shift());}}
    if(!focus.length)focus.push(...rows.filter(r=>r.finding!=="Answer key under review").slice(0,3));
    return {rows,groups,need,focus,maintenance:!need.length};
  }
  function plan(profile){
    const f=profile.focus;
    // If fewer than 3 priority concepts exist, do not fabricate additional weaknesses.
    const blocks=[f.slice(0,3),f.slice(3,6),f.slice(6,9)];
    const pick=i=>blocks[i].length?blocks[i]:f.slice(0,Math.min(2,f.length));
    return [
      {id:'week1-days01-02',day:'Days 1–2',label:profile.maintenance?'Maintain mastery':'Highest-priority concept building',rows:pick(0),mode:'learn'},
      {id:'week1-days03-04',day:'Days 3–4',label:'Expand learning + revisit Day 1',rows:pick(1),mode:'learn'},
      {id:'week1-days05-06',day:'Days 5–6',label:'Consolidate and practise',rows:pick(2),mode:'learn'},
      {id:'week1-day07',day:'Day 7',label:'Sectional proficiency check',rows:f,mode:'check'},
      {id:'week2-days08-09',day:'Days 8–9',label:'Repair errors from practice',rows:f.slice(0,3),mode:'repair'},
      {id:'week2-days10-11',day:'Days 10–11',label:'Mixed timed practice',rows:f,mode:'timed'},
      {id:'week2-day12',day:'Day 12',label:'Error-log consolidation',rows:f.slice(0,3),mode:'revise'},
      {id:'week2-day13',day:'Day 13',label:'Rapid recall',rows:f,mode:'revise'},
      {id:'week2-day14',day:'Day 14',label:'Reassessment and next cycle',rows:f,mode:'retest'}
    ];
  }
  const instructions={
    learn:'Read the named concepts, then close the notes and recall aloud. Use 30–45 minutes for reading and 20–30 for exercises each day.',
    check:'Work without notes. Complete a fresh targeted set where eligible questions exist. For other topics use independent textbook questions; record accuracy and errors.',
    repair:'Review the Day 7 error log and return to the concept behind each error. Re-explain it and solve a different example.',
    timed:'Use a short mixed set: begin with accuracy, then time a second set. Log skipped items and uncertain answers.',
    revise:'Use closed-book retrieval and an error log; verify incorrect facts against the source.',
    retest:'Use a fresh exam-level assessment if a validated equivalent paper exists. Otherwise use the original diagnostic as a repeat attempt; compare score, accuracy and confidence cautiously. This is not proof of general exam readiness.'
  };
  function render(key,attempt,a,db){
    const p=analyse(key,a.details,db), tasks=plan(p);
    const base='sukapha_diag_plan_v2_'+key+'_'+(attempt.attempt_id||attempt.completed_at||'legacy');
    let checks={};try{checks=JSON.parse(SukaphaStore.getItem(base)||'{}')||{};}catch{}
    const el=id=>document.getElementById(id);
    const faster=a.attempted>0&&attempt.time_used_sec/a.attempted<5;
    el('academic-summary').innerHTML=(faster?'<p class="notice">Very short answering time: this result may be less representative of actual proficiency.</p>':'')+
      '<p class="muted">Findings are indicative of the sampled questions, not a complete measure of syllabus mastery. A single error warrants a targeted check, not a definitive diagnosis.</p>'+
      p.groups.map(s=>'<details class="academic-group"><summary><strong>'+e(s.subject)+'</strong> · '+s.correct+'/'+s.rows.length+' correct · '+s.attempted+' attempted'+(s.priority?' · Review recommended':' · Maintain observed performance')+'</summary>'+
      s.rows.map(r=>'<div class="academic-finding"><strong>'+e(r.microtopic)+'</strong> <span class="badge">'+e(r.finding)+'</span><p>'+e(r.reason)+' <small>One sampled question; indicative.</small></p><p><b>Study:</b> '+e(r.reading)+'</p></div>').join('')+'</details>').join('');
    el('blueprint-subtitle').textContent=(p.maintenance?'Maintain demonstrated proficiency; no priority gap identified in these sampled items.':'Priority concepts: '+p.focus.slice(0,4).map(r=>r.microtopic).join(' • ')+'.')+' Suggested 60–90 minutes/day; adjust to your schedule.'+(p.need.length>p.focus.length?' '+(p.need.length-p.focus.length)+' additional flagged concepts remain for a later cycle.':'');
    const renderTask=t=>{
      const div=document.createElement('article');div.className='plan-task';
      const head=document.createElement('label');head.className='plan-check';
      const cb=document.createElement('input');cb.type='checkbox';cb.checked=!!checks[t.id];
      cb.addEventListener('change',()=>{checks[t.id]=cb.checked;SukaphaStore.setItem(base,JSON.stringify(checks));});
      head.append(cb,document.createTextNode(t.day+' — '+t.label));div.appendChild(head);
      const desc=document.createElement('p');desc.className='muted';desc.textContent=instructions[t.mode];div.appendChild(desc);
      if(t.mode==='repair'){const note=document.createElement('p');note.id='day7-repair-note';div.appendChild(note);let saved;try{saved=JSON.parse(SukaphaStore.getItem(base+':day7')||'null');}catch{}if(saved)repairNote(note,saved,p.focus);}
      if(t.mode==='learn'||t.mode==='repair'){
        t.rows.forEach(r=>{
          const section=document.createElement('div');section.className='plan-concept';
          section.innerHTML='<h4>'+e(r.subject)+' · '+e(r.parent_topic)+'</h4><strong>'+e(r.microtopic)+'</strong><p><b>Read:</b> '+e(r.reading)+'</p><p><b>Recall:</b> '+e(r.recall)+'</p><p><b>Practise:</b> '+e(r.practice)+'</p><p><b>Check:</b> '+e(r.proficiency_check)+'</p>';
          r.recall_modules.forEach(m=>{const b=document.createElement('button');b.className='btn btn-outline btn-sm no-print';b.textContent='Open recall: '+m.title;b.addEventListener('click',()=>showRecall(m,section));section.appendChild(b);});
          if(r.practice_ids.length){const b=document.createElement('button');b.className='btn btn-outline btn-sm no-print';b.textContent='Practise related questions';b.addEventListener('click',()=>showPractice(r.practice_ids.slice(0,8),section,'Targeted practice'));section.appendChild(b);}
          div.appendChild(section);
        });
      }else{
        const list=document.createElement('ul');t.rows.forEach(r=>{const li=document.createElement('li');li.textContent=r.subject+' — '+r.microtopic+(t.mode==='revise'?': '+r.recall:'');list.appendChild(li);});div.appendChild(list);
        if(['check','timed','retest'].includes(t.mode)){
          const all=[...new Set(t.rows.flatMap(r=>r.practice_ids))];
          // Day 7 and 14 have disjoint pools where sufficient items exist.
          const ids=t.mode==='retest'?all.slice(12,24):t.mode==='timed'?all.slice(0,8):all.slice(0,12);
          if(ids.length>=3){const b=document.createElement('button');b.className='btn btn-outline btn-sm no-print';b.textContent=t.mode==='retest'?'Start fresh targeted check (not equivalent full paper)':'Start targeted check';b.addEventListener('click',()=>showPractice(ids,div,t.mode==='retest'?'Additional targeted check':'Sectional practice',t.mode==='check'?(result)=>{SukaphaStore.setItem(base+':day7',JSON.stringify(result));const note=el('day7-repair-note');if(note)repairNote(note,result,p.focus);}:null));div.appendChild(b);}
          else{const p=document.createElement('p');p.textContent='Insufficient matched verified questions for a fresh in-platform set; use the named textbook exercises or repeat the diagnostic with that limitation.';div.appendChild(p);}
        }
      }
      return div;
    };
    for(const [target,subset] of [['week1-list',tasks.slice(0,4)],['week2-list',tasks.slice(4)]]){el(target).replaceChildren(...subset.map(renderTask));}
    el('offer-headline').textContent='How Sukapha Studies Can Help You Execute This Plan';
    const benefits=el('offer-benefits');benefits.replaceChildren();
    const lines=[];
    const withRecall=p.focus.filter(r=>r.recall_modules.length),withPractice=p.focus.filter(r=>r.practice_ids.length);
    if(withRecall.length)lines.push('Use existing concept recall for '+withRecall.slice(0,3).map(r=>r.microtopic).join(', ')+'.');
    if(withPractice.length)lines.push('Practise relevant source-checked questions for '+withPractice.slice(0,3).map(r=>r.microtopic).join(', ')+'.');
    if(p.focus.some(r=>!r.recall_modules.length||!r.practice_ids.length))lines.push('For areas without a matched in-platform resource, follow the external reading and exercises in your plan; these modules are not advertised as available.');
    lines.push('Use the current PYQ bank, daily quiz, mock builder and revision tools for ongoing practice.');
    lines.forEach(s=>{const li=document.createElement('li');li.textContent=s;benefits.appendChild(li);});
    return p;
  }
  function repairNote(note,result,focus){
    const missed=focus.filter(r=>r.practice_ids.some(id=>result.missed.includes(id))).map(r=>r.microtopic);
    note.textContent='Day 7 practice: '+result.score+'/'+result.total+' correct. '+(missed.length?'Revisit: '+missed.join('; ')+'.':'No mapped errors in this practice set; consolidate other identified concepts.');
  }
  const cache={};
  async function load(path){if(!cache[path])cache[path]=SukaphaStore.fetchResource(path).then(r=>{if(!r.ok)throw Error('Resource unavailable');return r.json();}).catch(err=>{delete cache[path];throw err;});return cache[path];}
  function panel(parent,title){const old=parent.querySelector(':scope > .resource-panel');if(old)old.remove();const b=document.createElement('div');b.className='resource-panel';const h=document.createElement('h4');h.textContent=title;b.appendChild(h);const close=document.createElement('button');close.className='btn btn-outline btn-sm no-print';close.textContent='Close';close.onclick=()=>b.remove();b.appendChild(close);parent.appendChild(b);return b;}
  async function showRecall(m,parent){const b=panel(parent,m.title);b.dataset.paarReader="";try{const file=await load('data/recall/'+m.file+'.json');const mod=file.modules[m.id];if(!mod)throw Error('Unavailable');for(const [k,v] of Object.entries(mod.reading_levels||{})){if(typeof v!=='string')continue;const h=document.createElement('h4');h.textContent=k.replaceAll('_',' ');const p=document.createElement('p');p.textContent=v;b.append(h,p);} }catch{const p=document.createElement('p');p.textContent='Recall unavailable. Use the reading recommendation above.';b.appendChild(p);}}
  async function showPractice(ids,parent,title,onComplete){const b=panel(parent,title);try{const bank=await load('data/diagnostic/verified_practice.json');const qs=ids.map(id=>bank[id]).filter(Boolean);if(!qs.length)throw Error('Unavailable');const status=document.createElement('p');status.textContent=qs.length+' related questions · diagnostic questions excluded · not a full equivalent mock';b.appendChild(status);let score=0,done=0,missed=[];qs.forEach(q=>{const wrap=document.createElement('div');wrap.className='practice-question';const stem=document.createElement('p');stem.dataset.paarStem="";stem.textContent=q.stem;wrap.appendChild(stem);const meta=document.createElement('small');meta.textContent=(q.exam||'PYQ')+' · '+(q.year||'')+' Q'+(q.qnum||'');wrap.appendChild(meta);const feedback=document.createElement('p');feedback.dataset.paarExplanation='';const buttons=[];for(const letter of 'ABCD'){const opt=document.createElement('button');opt.className='btn btn-outline btn-sm';opt.dataset.paarOption=letter;opt.textContent=letter+'. '+q.options[letter];opt.onclick=()=>{buttons.forEach(x=>x.disabled=true);done++;score+=Number(letter===q.answer);if(letter!==q.answer)missed.push(q.id);if(done===qs.length&&onComplete)onComplete({score,total:done,missed});feedback.textContent=(letter===q.answer?'Correct. ':'Incorrect. ')+'Answer: '+q.answer+' — '+q.options[q.answer];status.textContent=score+'/'+done+' correct · '+qs.length+' questions in this set';};buttons.push(opt);wrap.appendChild(opt);}wrap.appendChild(feedback);b.appendChild(wrap);});}catch{const p=document.createElement('p');p.textContent='Practice set unavailable. Use the recommended textbook exercises.';b.appendChild(p);}}
  root.DiagnosticPlan={analyse,plan,render,load,interpret};
})(typeof window!=='undefined'?window:globalThis);
