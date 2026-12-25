// Fixed paper catalogue. Only paper mappings, never duplicate question content.
(function(g){
 const letters=['A','B','C','D'];
 function resolve(paper,bank,eligible){
  if(!paper||!['ready','pilot'].includes(paper.status)||!Number.isInteger(paper.totalQuestions)||paper.totalQuestions<1||!Number.isFinite(paper.durationSec)||paper.durationSec<=0||!Number.isFinite(paper.positiveMarks)||paper.positiveMarks<=0||!Number.isFinite(paper.negativeMarks)||paper.negativeMarks<0) throw Error('Paper has not been approved for scored practice.');
  if(!Array.isArray(paper.questions)||paper.questions.length!==paper.totalQuestions)throw Error('Incomplete paper mapping.');
  const map=new Map(bank.map(q=>[q.id,q])), used=new Set();
  return paper.questions.map((ref,i)=>{
   if(ref.position!==i+1||used.has(ref.questionId))throw Error('Invalid question sequence or duplicate reference.');
   used.add(ref.questionId);
   const q=map.get(ref.questionId);
   if(!q||(!eligible(q)&&!ref.unscored))throw Error('Question unavailable or has unresolved academic status.');
   if(ref.unscored&&paper.status!=='pilot')throw Error('Unscored questions require pilot status.');
   const order=ref.optionOrder||letters;
   if(order.length!==4||new Set(order).size!==4||order.some(l=>!letters.includes(l)))throw Error('Invalid option order.');
   const options=Object.fromEntries(letters.map((l,j)=>[l,q.options[order[j]]]));
   const v=ref.presentationVariant;
   if(v && (!Array.isArray(v.optionText)||v.optionText.length!==4||typeof v.stemText!=="string"))throw Error("Invalid presentation variant");
   return {...q,...(v?{stem:v.stemText,expl:v.explanation,paperVariant:v}:{}),options:v?Object.fromEntries(letters.map((l,j)=>[l,v.optionText[j]])):options,answer:letters[order.indexOf(q.answer)],paperPosition:i+1,canonicalOptionOrder:order.slice(),paperSourceImage:ref.sourceImage||null,paperUnscored:!!ref.unscored,paperReviewReason:ref.reviewReason||null};
  });
 }
 function canonicalPick(q,letter){return q.paperVariant && letter!==q.answer ? null : q.canonicalOptionOrder?.[letters.indexOf(letter)]||letter;}
 function sourceHtml(q,esc){
  if(!q||!q.paperSourceImage||!/^assets\/papers\/[\w/-]+\.jpg$/.test(q.paperSourceImage))return '';
  const path=esc(q.paperSourceImage);
  return '<details class="mt-2" '+(q.paperUnscored?'open':'')+'><summary class="cursor-pointer text-emerald-700 text-sm font-semibold">View original booklet page</summary><img class="w-full max-w-3xl rounded border mt-2" loading="lazy" src="'+path+'" alt="Original booklet page containing question '+q.paperPosition+'"></details>';
 }
 g.SukaphaPapers={resolve,canonicalPick,sourceHtml};
})(window);

let paperCatalogue=null, paperLoadPromise=null, paperSelection=null, mockSetupMode='builder';
async function loadPaperCatalogue(){
 if(paperCatalogue)return paperCatalogue;
 if(!paperLoadPromise)paperLoadPromise=SukaphaStore.fetchResource('./data/papers/index.json?v='+SukaphaDataLoader.DATA_VERSION,{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error('Catalogue unavailable');return r.json()}).then(x=>{if(!Array.isArray(x.papers))throw Error('Invalid catalogue');return paperCatalogue=x;}).finally(()=>paperLoadPromise=null);
 return paperLoadPromise;
}
function setMockSetupMode(mode){
 mockSetupMode=mode;
 document.getElementById('mockBuilderContent').classList.toggle('hidden',mode!=='builder');
 document.getElementById('mockPaperContent').classList.toggle('hidden',mode!=='papers');
 for(const [id,active] of [['mockTabBuilder',mode==='builder'],['mockTabPapers',mode==='papers']]){
  const el=document.getElementById(id);el.setAttribute('aria-pressed',String(active));el.classList.toggle('is-active',active);
 }
 if(mode==='papers')renderPaperCatalogue();
}
function fillPaperSelect(el,values,selected){
 el.replaceChildren();
 for(const value of values){const o=document.createElement('option');o.value=value;o.textContent=value;el.appendChild(o);}
 if(values.includes(selected))el.value=selected;
}
async function renderPaperCatalogue(){
 const status=document.getElementById('mockPaperStatus'), list=document.getElementById('mockPaperList');
 try{
  status.textContent='Loading question papers…';
  const catalogue=await loadPaperCatalogue();
  const authority=document.getElementById('paperAuthority'),exam=document.getElementById('paperExam');
  fillPaperSelect(authority,[...new Set(catalogue.papers.map(p=>p.authority))],authority.value);
  const relevant=catalogue.papers.filter(p=>p.authority===authority.value);
  fillPaperSelect(exam,[...new Set(relevant.map(p=>p.exam))],exam.value);
  list.replaceChildren();
  const rows=relevant.filter(p=>p.exam===exam.value).sort((a,b)=>b.year-a.year||String(a.series).localeCompare(String(b.series)));
  status.textContent=rows.length?'Select a paper below. Papers requiring academic review cannot be started.':'No papers available.';
  for(const p of rows){
   const card=document.createElement('div');card.className='mt-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3';
   const text=document.createElement('div'),title=document.createElement('h3'),details=document.createElement('p'),note=document.createElement('p'),button=document.createElement('button');
   title.className='font-bold text-[#1d2f30]';title.textContent=p.year+' · '+p.paper+(p.session?' · '+p.session:'')+(p.series?' · Series '+p.series:'');
   details.className='text-sm text-slate-600';details.textContent=p.totalQuestions+' questions'+(p.durationSec?' · '+p.durationSec/60+' min':'')+(p.maximumMarks?' · '+p.maximumMarks+' marks':'')+(Number.isFinite(p.positiveMarks)&&Number.isFinite(p.negativeMarks)?' · +'+p.positiveMarks+' / −'+p.negativeMarks:'');
   note.className='text-xs mt-1';note.textContent=p.status==='pilot'?'Pilot · '+p.totalQuestions+' question positions · '+p.unscoredCount+' unscored; '+(Number.isInteger(p.estimatedCount)?p.estimatedCount+' estimated answers · ':'')+'not a certified official score'+(p.markingVerification?' · '+p.markingVerification:''):p.status==='ready'?'Original sequence · '+(p.answerKeyStatus==='official_verified'?'Official key verified':'Existing question-bank key; not independently certified'):'Academic review pending · '+p.candidateCount+'/'+p.totalQuestions+' mapped/review candidates'+(p.keyPositions?' · '+p.keyPositions+'/'+p.totalQuestions+' official provisional key entries':'');
   text.append(title,details,note);
   button.type='button';button.textContent=p.status==='pilot'?'Start pilot test':p.status==='ready'?'Start test':'Not yet available';button.disabled=!['ready','pilot'].includes(p.status);button.className='px-4 py-2 rounded-lg font-bold text-sm '+(button.disabled?'bg-slate-100 text-slate-500':'bg-emerald-700 text-white');
   button.addEventListener('click',()=>startOriginalPaper(p));card.append(text,button);list.appendChild(card);
  }
 }catch(e){status.textContent='Could not load papers. Select Previous Year Question Papers to retry.';console.error(e);}
}
async function startOriginalPaper(entry){
 if(!entry||!['ready','pilot'].includes(entry.status))return;
 const status=document.getElementById('mockPaperStatus');
 try{
  status.textContent='Loading selected paper…';
  if(!/^data\/papers\/[\w/-]+\.json$/.test(entry.path))throw Error('Invalid paper path');
  const res=await SukaphaStore.fetchResource('./'+entry.path+'?v='+SukaphaDataLoader.DATA_VERSION,{cache:'no-cache'});
  if(!res.ok)throw Error('Paper unavailable');
  const p=await res.json();if(p.paperId!==entry.paperId)throw Error('Paper identity mismatch');
  const qs=SukaphaPapers.resolve(p,PRELIMS_MCQS,qEligible);
  paperSelection=entry;stopMockTimer();
  mockState={phase:'active',mode:p.mode||'apsc_mode',attemptType:'original_paper',paperId:p.paperId,paperTitle:p.authority+' '+p.exam+' '+p.year+' · '+p.paper+(p.session?' · '+p.session:'')+(p.series?' · Series '+p.series:''),paperMetadata:p,questions:qs,targetTotal:qs.length,answers:{},marked:{},currentIdx:0,remainingSec:p.durationSec,durationSec:p.durationSec,timerId:null,marking:'paper',pool:'original_paper',startedAt:Date.now(),submitReason:'Submitted manually',reviewFilter:'all',reviewDiff:'all',reviewTopic:'all',lastResult:null};
  renderMockView();mockState.timerId=setInterval(()=>{if(mockState.phase!=='active'){stopMockTimer();return;}mockState.remainingSec=Math.max(0,p.durationSec-Math.floor((Date.now()-mockState.startedAt)/1000));updateMockTimerUI();if(!mockState.remainingSec)finishMockTest("Time's up — Auto-submitted");},1000);
 }catch(e){status.textContent='Unable to start paper: '+e.message;showToast('Unable to start paper.');}
}
document.getElementById('mockTabBuilder').addEventListener('click',()=>setMockSetupMode('builder'));
document.getElementById('mockTabPapers').addEventListener('click',()=>setMockSetupMode('papers'));
document.getElementById('paperAuthority').addEventListener('change',renderPaperCatalogue);
document.getElementById('paperExam').addEventListener('change',renderPaperCatalogue);
