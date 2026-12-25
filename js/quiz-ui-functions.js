// Hoisted feature functions; no initialization side effects.
function qText(value) {
  let text = String(value ?? "");
  // Decode known entities without interpreting arbitrary markup; limit recursive encoding.
  for (let i=0;i<2;i++) text=text.replace(/&(?:amp|nbsp|quot|apos|lt|gt|#\d{1,7}|#x[0-9a-fA-F]{1,6});/gi, token=>{
    const name=token.slice(1,-1).toLowerCase();
    const map={amp:"&",nbsp:" ",quot:'"',apos:"'",lt:"<",gt:">"};
    if (Object.prototype.hasOwnProperty.call(map,name)) return map[name];
    const code=name.startsWith("#x")?parseInt(name.slice(2),16):parseInt(name.slice(1),10);
    return code>0&&code<=0x10ffff&&!(code>=0xd800&&code<=0xdfff)?String.fromCodePoint(code):token;
  });
  return text.replace(/\r\n?/g,"\n").replace(/\u00a0/g," ").replace(/\u200b/g,"").trim();
}

function qEscape(value) {
  return qText(value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}

function qMarkupText(text) { return qEscape(text).replace(/\n/g,"<br>"); }

function qMarkers(text, pattern) { return [...text.matchAll(pattern)]; }

function qListTokens(text, kind) {
  const ps={
    num: /(?:^|[\s;|])(?:\((\d{1,2})\)|([1-9]\d?)[.)]|([1-9])\s*,)(?=\s*[^\d\s])\s*/g,
    roman: /(?:^|[\s;|])(?:\(([ivxlcdm]{1,5})\)|([IVXLCDM]{1,5})[.)])(?=\s*\S)\s*/gi,
    alpha: /(?:^|[\s;|])(?:\(([a-hA-H])\)|([a-hA-H])[.)])(?=\s*\S)\s*/g,
  };
  const matches=qMarkers(text,ps[kind]).map(m=>({start:m.index,end:m.index+m[0].length,label:m[1]||m[2]||m[3]}));
  return matches;
}

function qRoman(label) {
  const values=["i","ii","iii","iv","v","vi","vii","viii","ix","x","xi","xii"];
  return values.indexOf(label.toLowerCase())+1;
}

function qOrdinal(label,kind) {
  return kind==="num"?Number(label):kind==="alpha"?label.toLowerCase().charCodeAt(0)-96:qRoman(label);
}

function qSequence(text,kind,min=2) {
  const all=qListTokens(text,kind);
  for(let start=0;start<all.length;start++){
    if(qOrdinal(all[start].label,kind)!==1)continue;
    const out=[all[start]];
    for(let i=start+1;i<all.length;i++){
      const n=qOrdinal(all[i].label,kind);
      if(n===out.length+1){out.push(all[i]);}
      else if(n===1||n>out.length+1){break;}
    }
    if(out.length>=min)return out;
  }
  return null;
}

function qSplitTail(text) {
  // Only separate explicit concluding clauses; leave original wording intact.
  const m=/(?:\s+|\s*[;|]\s*)(?=(?:Which (?:one )?of the (?:above|given|following) (?:statements?|pairs?|assertions?)\b|Which of (?:these|them|the statements|the pairs)\b|Who among (?:them|the following)\b|Select the correct (?:answer|statement|option|code|match)|Choose the correct (?:answer|statement|option|alternative)|How many of the (?:above|given)\b|Which of the statements given above\b|The correct statement\(s\)|The correct statements? (?:is|are)\b|Code\s*:|Codes\s*:))/i.exec(text);
  return m&&m.index>0?[text.slice(0,m.index).trim(),text.slice(m.index).replace(/^[\s;|]+/,"").trim()]:[text.trim(),""];
}

function qSequenceBlocks(text, seq) {
  const items=seq.map((m,i)=>({label:text.slice(m.start,m.end).trim().replace(/[;|]\s*$/,"").trim(),text:text.slice(m.end,i+1<seq.length?seq[i+1].start:text.length).trim().replace(/[;|]\s*$/,"")}));
  const [last,tail]=qSplitTail(items[items.length-1].text);
  items[items.length-1].text=last;
  if(items.some(x=>!x.text))return null;
  return {intro:text.slice(0,seq[0].start).trim(),items,tail};
}

function qFindList(text,kind) {
  const seq=qSequence(text,kind);
  if(!seq)return null;
  return qSequenceBlocks(text,seq);
}

function qParseMatch(text) {
  // Explicit source lists first. Last two headings avoid matching references in instructions.
  const listRE=/\bList\s*[-–—]?\s*(II|I|2|1)\b/gi;
  const headers=[...text.matchAll(listRE)].map(m=>({start:m.index,end:m.index+m[0].length,label:m[0],which:/^(II|2)$/i.test(m[1])?2:1}));
  let one=null,two=null;
  for(let i=headers.length-2;i>=0;i--) if(headers[i].which===1){
    const next=headers.slice(i+1).find(x=>x.which===2);
    if(next){one=headers[i];two=next;break;}
  }
  const kinds=["alpha","num","roman"];
  if(one&&two){
    const a=text.slice(one.end,two.start).trim().replace(/^:\s*/,"");
    const b=text.slice(two.end).trim().replace(/^:\s*/,"");
    // Sequential lists; interleaved row extraction uses a separate branch below.
    for(const ak of kinds)for(const bk of kinds){
      if(ak===bk)continue;
      const left=qFindList(a,ak),right=qFindList(b,bk);
      if(left&&right&&left.items.length>=2&&right.items.length>=2&&!left.tail&&
         !qSequence(a,bk)&&!qSequence(b,ak)){
        return {type:"matching",intro:text.slice(0,one.start).trim(),headers:[one.label+(left.intro?" "+left.intro:""),two.label+(right.intro?" "+right.intro:"")],columns:[left.items,right.items],tail:right.tail};
      }
    }
    // Headings side by side, rows alternating labels. Validate ordinal sequences before splitting.
    if(a.length<160&&!kinds.some(k=>qSequence(a,k))){
      for(const ak of kinds)for(const bk of kinds){
        if(ak===bk)continue;
        let aa=qSequence(b,ak),bb=qSequence(b,bk);
        if(!aa||!bb)continue;
        let all=aa.map(x=>({...x,col:0})).concat(bb.map(x=>({...x,col:1}))).sort((x,y)=>x.start-y.start);
        if(all[0].col!==0||all.some((x,i)=>i&&all[i-1].start===x.start))continue;
        // Require alternating rows, allowing unequal length only at end.
        if(all.slice(0,Math.min(aa.length,bb.length)*2).some((x,i)=>x.col!==i%2))continue;
        const columns=[[],[]]; let tail="";
        all.forEach((m,i)=>{
          let item=b.slice(m.end,i+1<all.length?all[i+1].start:b.length).trim().replace(/[;|]\s*$/,"");
          if(i===all.length-1)[item,tail]=qSplitTail(item);
          columns[m.col].push({label:b.slice(m.start,m.end).trim(),text:item});
        });
        if(columns.some(col=>col.some(x=>!x.text)))continue;
        const lead=b.slice(0,all[0].start).trim(), h=lead.match(/^(\([^)]*\))\s*(\([^)]*\))$/);
        return {type:"matching",intro:text.slice(0,one.start).trim(),headers:[one.label+(h?" "+h[1]:(a?" "+a:"")),two.label+(h?" "+h[2]:(lead?" "+lead:""))],columns,tail};
      }
    }
  }
  // Match prompts with a pipe-delimited first list and dash-separated second list.
  if(/\bmatch\b/i.test(text)){
    const sep=/\s+[—–]\s+(?=\(?1[.)])/g;
    const m=sep.exec(text);
    if(m){const a=text.slice(0,m.index),b=text.slice(m.index+m[0].length);const left=qFindList(a,"alpha"),right=qFindList(b,"num");
      if(left&&right&&!left.tail)return {type:"matching",intro:left.intro,headers:["List I","List II"],columns:[left.items,right.items],tail:right.tail};
    }
  }
  return null;
}

function qParse(stem) {
  const text=qText(stem);
  if(!text)return {type:"empty",text};
  if(/\bmatch\b|\bList\s*[-–—]?\s*I\b/i.test(text)){const m=qParseMatch(text);if(m)return m;}
  const ar=/\bAssertion\s*(?:\(A\))?\s*[:.\-]\s*/i.exec(text),rr=/\bReason\s*(?:\(R\))?\s*[:.\-]\s*/i.exec(text);
  if(ar&&rr&&rr.index>ar.index){let [reason,tail]=qSplitTail(text.slice(rr.index+rr[0].length));return {type:"assertion_reason",intro:text.slice(0,ar.index).trim(),items:[{label:text.slice(ar.index,ar.index+ar[0].length).trim(),text:text.slice(ar.index+ar[0].length,rr.index).trim()},{label:text.slice(rr.index,rr.index+rr[0].length).trim(),text:reason}],tail};}
  const st=[...text.matchAll(/\bStatement\s*[-–— ]?\s*(III|II|IV|I|[1-4])\s*[:.\-]\s*/gi)];
  if(st.length>=2){
    const items=st.map((m,i)=>({label:m[0].trim(),text:text.slice(m.index+m[0].length,i+1<st.length?st[i+1].index:text.length).trim()}));
    const [last,tail]=qSplitTail(items[items.length-1].text);items[items.length-1].text=last;
    if(items.every(i=>i.text))return {type:"statements",intro:text.slice(0,st[0].index).trim(),items,tail};
  }
  // Require a contiguous ordered sequence plus contextual evidence or a question/instruction boundary.
  for(const k of ["num","roman","alpha"]){
    const seq=qSequence(text,k);
    if(!seq)continue;
    const intro=text.slice(0,seq[0].start).trim();
    const ctx=/\b(?:statements?|pairs?|following|arrange|consider|correct|chronolog|match|given|select|choose)\b/i.test(intro)||/[?:]$/.test(intro)||seq[0].start===0||/\n/.test(intro);
    if(!ctx)continue;
    const block=qSequenceBlocks(text,seq);
    if(block)return {...block,type:k==="num"?"numbered_statements":k==="roman"?"roman_statements":"lettered_statements"};
  }
  if(/\b(?:read the following passage|passage given below|comprehension|read the passage)\b/i.test(text))return {type:"passage",text};
  if(/\b(?:following figure|figure below|following diagram|diagram below|following graph|graph below|following chart|table below|given diagram)\b/i.test(text))return {type:"figure_or_table",text};
  if(/\bmatch\b.*\b(?:list|following)\b/i.test(text)&&/\blist\b/i.test(text))return {type:"matching_fallback",text};
  return {type:"plain",text};
}

function qRenderParsed(p) {
  const paragraph=(t,cls="qf-intro")=>t?'<div class="'+cls+'">'+qMarkupText(t)+'</div>':"";
  const rows=items=>items.map(x=>'<div class="qf-entry"><span class="qf-marker">'+qEscape(x.label)+'</span><span class="qf-itemtext">'+qMarkupText(x.text)+'</span></div>').join("");
  if(p.type==="matching")return paragraph(p.intro)+'<div class="qf-match" role="group" aria-label="Matching lists">'+p.columns.map((c,i)=>'<div class="qf-match-col"><div class="qf-match-heading">'+qEscape(p.headers[i])+'</div>'+rows(c)+'</div>').join("")+'</div>'+paragraph(p.tail,"qf-tail");
  if(p.items)return paragraph(p.intro)+'<div class="qf-statements">'+rows(p.items)+'</div>'+paragraph(p.tail,"qf-tail");
  return paragraph(p.text||"Question text unavailable.","qf-plain");
}

function qIsQuarantined(q) {return Boolean(q && q.qaStatus==="needs_source_review");}

function qReviewBanner(q) {
  if(!qIsQuarantined(q))return "";
  return '<div class="qf-review" role="status"><strong>Transcription review required</strong><div>'+qEscape(q.qaReason||"This question requires source verification.")+'</div><div>Not eligible for new scored tests. Original text retained for audit.</div></div>';
}

function formatPreStem(input) {
  const q=typeof input==="object"&&input!==null?input:null;
  const text=q?(q.stem??q.text):input;
  const figure=q&&typeof q.figure==="string"&&/^assets\/papers\/[\w/-]+\.(png|jpg)$/.test(q.figure)?'<img class="max-w-full my-2" src="'+esc(q.figure)+'" alt="Source diagram">':"";
  if(qIsQuarantined(q)){
    return '<div class="qf" data-paar-stem>'+qReviewBanner(q)+'<details class="qf-source"><summary>View original text (unverified)</summary>'+qRenderParsed({type:"plain",text:qText(text)})+figure+'</details></div>';
  }
  const note=q&&q.qaStatus==="reconstructed_secondary"?'<div class="qf-source-note">Transcription recovered from a published reproduction; original official scan not independently verified. Historical attempts are retained as saved.</div>':q&&["reconstructed_source","source_corrected_demo"].includes(q.qaStatus)?'<div class="qf-source-note">Source transcription updated. Historical attempts are retained as saved.</div>':"";
  return '<div class="qf" data-paar-stem>'+qRenderParsed(qParse(text))+figure+note+(q && q.id && !qEligible(q) ? '<div class="qf-source-note" role="status">Not eligible for new scored practice; retained for academic review.</div>' : "")+'</div>';
}

function qFormatOption(value){return '<span class="qf-option">'+qMarkupText(value||"Option unavailable")+'</span>';}

function qEligible(q) { return SukaphaEligibility.eligible(q); }

function getRefinedSubjectTaxonomy(subject) {
      if(subject==="viii")return {parents:APTITUDE_TAXONOMY.parent_topics,parentKey:"aptitudeParentId",microKey:"aptitudeMicroId",moduleKey:"aptitudeRecallModuleId",label:"Aptitude & Reasoning"};
      if (subject === "iv" && typeof POLITY_TAXONOMY !== "undefined") return { parents: POLITY_TAXONOMY.parent_topics, parentKey: "polityParentId", microKey: "polityMicroId", moduleKey: "polityRecallModuleId", label: "Indian Polity" };
      if (subject === "v" && typeof ECONOMY_TAXONOMY !== "undefined") return { parents: ECONOMY_TAXONOMY.parent_topics, parentKey: "economyParentId", microKey: "economyMicroId", moduleKey: "economyRecallModuleId", label: "Economics" };
      if (subject === "iii" && typeof GEOGRAPHY_TAXONOMY !== "undefined") return { parents: GEOGRAPHY_TAXONOMY.parent_topics, parentKey: "geographyParentId", microKey: "geographyMicroId", moduleKey: "geographyRecallModuleId", label: "Geography" };
      if (subject === "vi" && typeof ENVIRONMENT_TAXONOMY !== "undefined") return { parents: ENVIRONMENT_TAXONOMY.parent_topics, parentKey: "environmentParentId", microKey: "environmentMicroId", moduleKey: "environmentRecallModuleId", label: "Environment" };
      if (subject === "ii" && typeof HISTORY_TAXONOMY !== "undefined") return { parents: HISTORY_TAXONOMY.parent_topics, parentKey: "historyParentId", microKey: "historyMicroId", moduleKey: "historyRecallModuleId", label: "History & Culture" };
      if (subject === "vii" && typeof SCIENCE_TAXONOMY !== "undefined") return { parents: SCIENCE_TAXONOMY.parent_topics, parentKey: "scienceParentId", microKey: "scienceMicroId", moduleKey: "scienceRecallModuleId", label: "Science & Tech" };
      return null;
    }

function getRefinedMicroId(q, tax) { return q[tax.microKey] || q[tax.moduleKey] || ""; }

function getMicrotopicScopePool(excludeMicrotopic) {
      if (typeof getPrelimsFilteredSet === "function") {
        // Compute pool respecting all active filters except the microtopic filter itself
        const mSel = document.getElementById("preFilterMicrotopic");
        const savedFm = mSel ? mSel.value : "all";
        if (excludeMicrotopic && mSel) mSel.value = "all";
        const scoped = getPrelimsFilteredSet();
        if (excludeMicrotopic && mSel) mSel.value = savedFm;
        return scoped;
      }
      return (typeof getQbPool === "function" && typeof preQb !== "undefined") ? getQbPool(preQb) : PRELIMS_MCQS;
    }

function getActiveMicrotopicLabel(val) {
      if (!val || val === "all") return "";
      if (val.startsWith("POL-M") && typeof POLITY_RECALL_BANK !== "undefined" && POLITY_RECALL_BANK.modules[val]) {
        return POLITY_RECALL_BANK.modules[val].title;
      }
      if (val.startsWith("ECO-M") && typeof ECONOMY_RECALL_BANK !== "undefined" && ECONOMY_RECALL_BANK.modules[val]) {
        return ECONOMY_RECALL_BANK.modules[val].title;
      }
      if (val.startsWith("GEO-M") && typeof GEOGRAPHY_RECALL_BANK !== "undefined" && GEOGRAPHY_RECALL_BANK.modules[val]) {
        return GEOGRAPHY_RECALL_BANK.modules[val].title;
      }
      if (val.startsWith("ENV-M") && typeof ENVIRONMENT_RECALL_BANK !== "undefined" && ENVIRONMENT_RECALL_BANK.modules[val]) {
        return ENVIRONMENT_RECALL_BANK.modules[val].title;
      }
      if (val.startsWith("SCI-M") && typeof SCIENCE_RECALL_BANK !== "undefined" && SCIENCE_RECALL_BANK.modules[val]) {
        return SCIENCE_RECALL_BANK.modules[val].title;
      }
      return val;
    }

function populateMicrotopicSelect() {
      const mSel = document.getElementById("preFilterMicrotopic");
      const tSel = document.getElementById("preFilterTopic");
      if (!mSel || typeof PRELIMS_MICROTOPICS === "undefined") return;
      const ft = preSubject || (tSel ? tSel.value : "all");
      if (tSel && tSel.value !== ft) tSel.value = ft;
      const prev = mSel.value || "all";
      const pool = getMicrotopicScopePool(true);
      mSel.innerHTML = '<option value="all">All Microtopics</option>';
      const topics = ft === "all" ? PRELIMS_TOPICS : PRELIMS_TOPICS.filter(t => t.key === ft);
      function appendOptions(label, options) {
        if (!options.length) return;
        const group = label ? document.createElement("optgroup") : mSel;
        if (label) group.label = label;
        for (const item of options) {
          const opt = document.createElement("option");
          opt.value = item.id;
          opt.textContent = item.label + " (" + item.count + ")";
          group.appendChild(opt);
        }
        if (label) mSel.appendChild(group);
      }
      for (const t of topics) {
        const tax = getRefinedSubjectTaxonomy(t.key);
        const counts = {};
        for (const m of pool) {
          if (m.topic !== t.key) continue;
          const mid = tax ? getRefinedMicroId(m, tax) : (m.microtopic || "");
          if (mid) counts[mid] = (counts[mid] || 0) + 1;
        }
        if (tax) {
          for (const parent of tax.parents) {
            const options = (parent.microtopics || []).filter(mt => counts[mt.microtopic_id]).map(mt => ({id:mt.microtopic_id, label:mt.title, count:counts[mt.microtopic_id]}));
            appendOptions((ft === "all" ? tax.label + " / " : "") + parent.title, options);
          }
        } else {
          appendOptions(ft === "all" ? t.short : "", Object.entries(counts).map(([id,count]) => ({id,label:id,count})));
        }
      }
      mSel.value = Array.from(mSel.options).some(o => o.value === prev) ? prev : "all";
    }

function closeMicrotopicDropdown() {
      preMicroDropdownOpen = false;
      const panel = document.getElementById("preMicroDropdownPanel");
      const btn = document.getElementById("preMicroDropdownBtn");
      if (panel) panel.classList.add("hidden");
      if (btn) btn.setAttribute("aria-expanded", "false");
    }

function renderMicrotopicStrip() {
      const strip = document.getElementById("preMicrotopicStrip");
      const tSel = document.getElementById("preFilterTopic");
      const mSel = document.getElementById("preFilterMicrotopic");
      if (!strip || !tSel || !mSel || typeof PRELIMS_MICROTOPICS === "undefined") return;

      const ft = (typeof preSubject !== "undefined" && preSubject) ? preSubject : (tSel.value || "all");
      const fm = mSel.value || "all";
      const pool = getMicrotopicScopePool(true);

      // Compute available microtopic count & structure using the active scope/filters
      let totalMicroCount = 0;
      let totalQuestionsCount = pool.length;
      const refinedTax = getRefinedSubjectTaxonomy(ft);
      const isRefined = Boolean(refinedTax);
      const refinedMicroCounts = {};
      const genericMicroCounts = {};
      if (isRefined) {
        for (const m of pool) {
          if (m.topic !== ft) continue;
          const id = getRefinedMicroId(m, refinedTax);
          if (id) refinedMicroCounts[id] = (refinedMicroCounts[id] || 0) + 1;
        }
        for (const pt of refinedTax.parents) {
          for (const mt of pt.microtopics || []) if (refinedMicroCounts[mt.microtopic_id]) totalMicroCount++;
        }
      } else {
        const topics = ft === "all" ? PRELIMS_TOPICS : PRELIMS_TOPICS.filter(t => t.key === ft);
        for (const t of topics) {
          const tax = getRefinedSubjectTaxonomy(t.key);
          const counts = {};
          for (const m of pool) {
            if (m.topic !== t.key) continue;
            const id = tax ? getRefinedMicroId(m,tax) : (m.microtopic || "");
            if (id) counts[id] = (counts[id] || 0) + 1;
          }
          if (tax) {
            for (const pt of tax.parents) for (const mt of pt.microtopics || []) {
              const id = mt.microtopic_id;
              if (counts[id]) {
                totalMicroCount++;
                genericMicroCounts[t.key+"||"+id] = {label:mt.title,value:id,count:counts[id],group:t.short};
              }
            }
          } else {
            for (const [id,count] of Object.entries(counts)) {
              totalMicroCount++;
              genericMicroCounts[t.key+"||"+id] = {label:id,value:id,count,group:t.short};
            }
          }
        }
      }

      const activeLabel = getActiveMicrotopicLabel(fm);
      strip.classList.remove("hidden");

      const searchVal = (preMicroSearchQuery || "").trim().toLowerCase();
      let listBodyHtml = "";

      if (isRefined) {
        refinedTax.parents.forEach(pt => {
          const allMts = (pt.microtopics || []).filter(mt => (refinedMicroCounts[mt.microtopic_id] || 0) > 0);
          if (!allMts.length) return;
          const matchingMts = searchVal
            ? allMts.filter(mt => mt.title.toLowerCase().includes(searchVal) || pt.title.toLowerCase().includes(searchVal) || (mt.primary_articles || "").toLowerCase().includes(searchVal))
            : allMts;
          if (!matchingMts.length) return;
          const pCnt = allMts.reduce((s, mt) => s + (refinedMicroCounts[mt.microtopic_id] || 0), 0);
          const hasSelectedChild = allMts.some(mt => mt.microtopic_id === fm);
          const isExpanded = Boolean(searchVal) || preMicroExpandedParents.has(pt.topic_id) || hasSelectedChild;

          listBodyHtml += `
            <div class="border-b border-[#eef2f1] last:border-b-0">
              <button type="button" data-micro-parent-toggle="${esc(pt.topic_id)}" class="pol-micro-parent-btn">
                <span class="flex items-center gap-1.5 min-w-0">
                  <span class="text-[10px] text-[#5a6f6c] shrink-0">${isExpanded ? "▾" : "▸"}</span>
                  <span class="truncate">${esc(pt.title)}</span>
                </span>
                <span class="text-[11px] font-semibold text-[#5a6f6c] tabular-nums shrink-0">${pCnt}</span>
              </button>
              <div class="pol-micro-group-body ${isExpanded ? "" : "hidden"}">
                ${matchingMts.map(mt => {
                  const isSel = fm === mt.microtopic_id;
                  const cnt = refinedMicroCounts[mt.microtopic_id] || 0;
                  return `<button type="button" data-micro-select="${esc(mt.microtopic_id)}" class="pol-micro-row ${isSel ? "is-selected" : ""}">
                    <span class="truncate">${isSel ? "✓ " : ""}${esc(mt.title)}</span>
                    <span class="text-[11px] tabular-nums shrink-0 ${isSel ? "text-[#cfe0dd]" : "text-[#607371]"}">${cnt}</span>
                  </button>`;
                }).join("")}
              </div>
            </div>`;
        });
      } else {
        const items = Object.values(genericMicroCounts);
        const filteredItems = searchVal
          ? items.filter(it => it.label.toLowerCase().includes(searchVal) || it.group.toLowerCase().includes(searchVal))
          : items;
        if (ft === "all") {
          const byGrp = {};
          filteredItems.forEach(it => { (byGrp[it.group] = byGrp[it.group] || []).push(it); });
          Object.entries(byGrp).forEach(([grp, arr]) => {
            listBodyHtml += `<div class="px-3 py-1.5 text-[10.5px] font-bold uppercase tracking-wider text-[#607371] bg-[#f8faf9] border-y border-[#eef2f1]">${esc(grp)}</div>`;
            listBodyHtml += arr.map(it => {
              const isSel = fm === it.value;
              return `<button type="button" data-micro-select="${esc(it.value)}" class="pol-micro-row ${isSel ? "is-selected" : ""}" style="padding-left:12px;">
                <span class="truncate">${isSel ? "✓ " : ""}${esc(it.label)}</span>
                <span class="text-[11px] tabular-nums shrink-0 ${isSel ? "text-[#cfe0dd]" : "text-[#607371]"}">${it.count}</span>
              </button>`;
            }).join("");
          });
        } else {
          listBodyHtml = filteredItems.map(it => {
            const isSel = fm === it.value;
            return `<button type="button" data-micro-select="${esc(it.value)}" class="pol-micro-row ${isSel ? "is-selected" : ""}" style="padding-left:12px;">
              <span class="truncate">${isSel ? "✓ " : ""}${esc(it.label)}</span>
              <span class="text-[11px] tabular-nums shrink-0 ${isSel ? "text-[#cfe0dd]" : "text-[#607371]"}">${it.count}</span>
            </button>`;
          }).join("");
        }
      }

      if (!listBodyHtml) {
        listBodyHtml = `<div class="px-3 py-5 text-center text-[12px] text-[#607371]">No microtopics match "${esc(preMicroSearchQuery)}".</div>`;
      }

      strip.innerHTML = `
        <div class="flex flex-wrap items-center gap-2">
          <button type="button" id="preMicroDropdownBtn" aria-expanded="${preMicroDropdownOpen ? "true" : "false"}" aria-controls="preMicroDropdownPanel"
            class="pol-micro-btn ${fm !== "all" ? "is-active" : ""}">
            <span>Microtopics (${totalMicroCount})</span>
            <span class="text-[11px] opacity-80">▾</span>
          </button>
          ${fm !== "all" ? `
            <span class="pol-micro-chip">
              <span class="truncate max-w-[260px] sm:max-w-[380px]">${esc(activeLabel)}</span>
              <button type="button" id="preMicroClearOnlyBtn" title="Clear microtopic filter" class="text-[#5a6f6c] hover:text-[#9c3434] font-bold leading-none px-0.5 cursor-pointer">×</button>
            </span>` : ""}
        </div>
        <div id="preMicroDropdownPanel" class="${preMicroDropdownOpen ? "" : "hidden"} pol-micro-panel mt-1.5">
          <div class="p-2 border-b border-[#e5ecea] bg-[#fafcfb] sticky top-0 z-10">
            <input type="text" id="preMicroSearchInput" value="${esc(preMicroSearchQuery)}" placeholder="Search microtopic..." class="pol-micro-search" />
          </div>
          <div class="border-b border-[#e5ecea]">
            <button type="button" data-micro-select="all" class="pol-micro-row ${fm === "all" ? "is-selected" : ""}" style="padding-left:12px;font-weight:600;border-bottom:1px solid #e5ecea;">
              <span>${fm === "all" ? "✓ " : ""}All Microtopics</span>
              <span class="text-[11px] tabular-nums ${fm === "all" ? "text-[#cfe0dd]" : "text-[#607371]"}">${totalQuestionsCount.toLocaleString()}</span>
            </button>
          </div>
          <div class="pol-micro-scroll">${listBodyHtml}</div>
        </div>
      `;

      const ddBtn = document.getElementById("preMicroDropdownBtn");
      if (ddBtn) {
        ddBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          preMicroDropdownOpen = !preMicroDropdownOpen;
          const panel = document.getElementById("preMicroDropdownPanel");
          if (panel) panel.classList.toggle("hidden", !preMicroDropdownOpen);
          ddBtn.setAttribute("aria-expanded", preMicroDropdownOpen ? "true" : "false");
          if (preMicroDropdownOpen) {
            const inp = document.getElementById("preMicroSearchInput");
            if (inp) setTimeout(() => inp.focus(), 10);
          }
        });
      }

      const clearOnlyBtn = document.getElementById("preMicroClearOnlyBtn");
      if (clearOnlyBtn) {
        clearOnlyBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          mSel.value = "all";
          prePage = 1;
          preFocusIdx = 0;
          closeMicrotopicDropdown();
          renderPrelimsView();
        });
      }

      const searchInp = document.getElementById("preMicroSearchInput");
      if (searchInp) {
        searchInp.addEventListener("input", (e) => {
          preMicroSearchQuery = e.target.value;
          const caret = e.target.selectionStart;
          renderMicrotopicStrip();
          const newInp = document.getElementById("preMicroSearchInput");
          if (newInp) {
            newInp.focus();
            try { newInp.setSelectionRange(caret, caret); } catch (err) {}
          }
        });
        searchInp.addEventListener("click", e => e.stopPropagation());
      }

      strip.querySelectorAll("[data-micro-parent-toggle]").forEach(btn => {
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          const pid = btn.getAttribute("data-micro-parent-toggle");
          if (preMicroExpandedParents.has(pid)) preMicroExpandedParents.delete(pid);
          else preMicroExpandedParents.add(pid);
          renderMicrotopicStrip();
        });
      });

      strip.querySelectorAll("[data-micro-select]").forEach(btn => {
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          const val = btn.getAttribute("data-micro-select");
          mSel.value = val;
          preMicroSearchQuery = "";
          prePage = 1;
          preFocusIdx = 0;
          closeMicrotopicDropdown();
          renderPrelimsView();
        });
      });
    }
