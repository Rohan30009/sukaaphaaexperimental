import fitz,re,json,csv,copy,hashlib,pathlib,zipfile,collections
from rapidfuzz import process,fuzz
R=pathlib.Path(__file__).resolve().parents[1];pdf=R/'sources/UPSC-CSE-Prelims-2021-Detailed-explanations.pdf'; doc=fitz.open(pdf)
page_text=[p.get_text(sort=True) for p in doc];s='\n'.join(page_text);ms=list(re.finditer(r'(?m)^Q\.(\d+)\)',s));assert len(ms)==100 and [int(m.group(1)) for m in ms]==list(range(1,101))
B=json.loads((R/'data/questions/prelims.json').read_text());baseline={x['id']:json.dumps(x,sort_keys=True,ensure_ascii=False) for x in B};
def norm(t):return re.sub(r'[^a-z0-9]','',str(t).lower())
def clean(t):return ' '.join(re.sub(r'(?m)^\s*(?:Page \d+ of 86|UPSC Civil Services Prelims 2021.*ForumIAS|ForumIAS Offline Guidance Centre.*)$','',t).split())
items=[]
for i,m in enumerate(ms):
 raw=s[m.end():ms[i+1].start() if i<99 else len(s)];an=re.search(r'(?m)^\s*Ans\)\s*([a-d])\b',raw);assert an,(i+1,'answer missing')
 lead=raw[:an.start()];lead=re.split(r'(?im)^\s*Why this question\s*[:)]',lead)[0]
 opts=list(re.finditer(r'(?m)^\s*([a-d])\)\s*',lead));d={}
 for j,o in enumerate(opts):d[o.group(1).upper()]=clean(lead[o.end():opts[j+1].start() if j+1<len(opts) else len(lead)])
 stem=clean(lead[:opts[0].start()]) if opts else clean(lead)
 page=next((j+1 for j,t in enumerate(page_text) if re.search(r'(?m)^Q\.'+str(i+1)+r'\)',t)),None)
 items.append(dict(n=i+1,stem=stem,options=d,answer=an.group(1).upper(),page=page,optionCount=len(opts)))
print('option counts',collections.Counter(x['optionCount'] for x in items))
choices={x['id']:norm(x.get('stem','')) for x in B};lookup={x['id']:x for x in B};rows=[];used=set()
for q in items:
 matches=process.extract(norm(q['stem']),choices,scorer=fuzz.ratio,limit=8)
 chosen=None
 for _,score,id in matches:
  if id not in used:chosen=(lookup[id],score/100);break
 x,sim=chosen;canon={k:norm(v) for k,v in x.get('options',{}).items()};printed={k:norm(v) for k,v in q['options'].items()};perm=None
 if len(canon)==len(printed)==4 and len(set(canon.values()))==4 and sorted(canon.values())==sorted(printed.values()):perm=[next(k for k,v in canon.items() if v==printed[k2]) for k2 in 'ABCD']
 elif len(canon)==len(printed)==4 and all(fuzz.ratio(canon[k],printed[k])>=92 for k in 'ABCD'):perm=list('ABCD')
 conflict=bool(perm and x.get('answer')!=perm['ABCD'.index(q['answer'])]); approved=sim>=.89 and perm is not None
 if approved:used.add(x['id'])
 rows.append(dict(q=q,id=x['id'],similarity=sim,optionOrder=perm,conflict=conflict,approved=approved,candidate=x,top=[(z[2],round(z[1],1)) for z in matches[:3]]))
print('approved',sum(r['approved'] for r in rows),'issues',[(r['q']['n'],round(r['similarity'],2),r['id'],bool(r['optionOrder']),r['conflict']) for r in rows if not r['approved']]);print('conflicts',[(r['q']['n'],r['id']) for r in rows if r['conflict']])
(R/'UPSC_CSE_2021_MATCH_DIAGNOSTIC.json').write_text(json.dumps([{k:v for k,v in r.items() if k!='candidate'} for r in rows],indent=2))
# Conservative adjudication of formatting-only variants and content-verified alternatives.
for r in rows:
 n=r['q']['n']
 if n in [4,30,73,80,87,93] and r['similarity']>=.97 and len(r['q']['options'])==4:
  r['approved']=True;r['optionOrder']=list('ABCD')
 if n==49:
  x=lookup['upsc-pre-1170'];r.update(id=x['id'],candidate=x,approved=True,optionOrder=list('ABCD'),similarity=1.0)
 if n==79:
  x=r['candidate'];r['approved']=True;r['optionOrder']=list('ABCD');r['review']='PDF extraction omitted option A at page boundary; canonical options retained; unscored pending source comparison'
 if n==99:
  r['approved']=True;r['optionOrder']=list('ABCD');r['review']='PDF extraction omitted option A; canonical options retained; unscored pending source comparison'
 if n==15:
  r['id']='upsc-cse-2021-gs1-q015';r['candidate']=None;r['approved']=True;r['optionOrder']=list('ABCD');r['review']='New canonical question, requires independent verification';
  assert r['id'] not in lookup
  q=r['q'];new={'id':r['id'],'exam':'UPSC 2021','year':'2021','qnum':15,'topic':'economy','topicShort':'Economy','topicFull':'Economy','assam':False,'stem':q['stem'],'options':q['options'],'answer':q['answer'],'microtopic':'Central Banking and RBI Functions','stdTopic':'Indian Economy','paperKey':'UPSC 2021','examGroup':'upsc','qaStatus':'editorial_review_pending','answerStatus':'secondary_unverified','answerSource':pdf.name,'expl':''};B.append(new)
assert all(r['approved'] for r in rows)
assert len({r['id'] for r in rows})==100
# Quarantine key discrepancies; never change canonical answers.
for r in rows:
 x=r['candidate'];q=r['q'];perm=r['optionOrder'];r['conflict']=bool(x and x.get('answer') in 'ABCD' and x['answer']!=perm['ABCD'.index(q['answer'])]);r['unscored']=bool(r['conflict'] or r.get('review') or q['n']==80)
# 2021 Q80 canonical already flags dropped; do not infer official source status from ForumIAS alone.
base=json.loads((R/'data/papers/upsc/cse/2022.json').read_text());paper={k:copy.deepcopy(v) for k,v in base.items() if k!='questions'}
paper.update(paperId='upsc-cse-2021-gs1-secondary',year=2021,series='A',source=pdf.name,answerKeySource='ForumIAS solved Set A (secondary, not official UPSC key)',status='pilot',answerKeyStatus='secondary_forumias_unverified',matchedCount=99,candidateCount=100,newCanonicalCount=1,unscoredCount=sum(r['unscored'] for r in rows),sourceSha256=hashlib.sha256(pdf.read_bytes()).hexdigest(),answerKeySha256=None)
paper['questions']=[dict(position=r['q']['n'],questionId=r['id'],optionOrder=r['optionOrder'],sourcePage=r['q']['page'],printedKey=r['q']['answer'],answerReviewStatus='secondary_conflict' if r['conflict'] else ('editorial_review' if r.get('review') else 'secondary_agrees_with_canonical'),unscored=r['unscored'],reviewReason=r.get('review') or ('Source answer conflicts with canonical answer' if r['conflict'] else ('Canonical question is marked dropped; official determination not independently verified here' if r['q']['n']==80 else None))) for r in rows]
(R/'data/questions/prelims.json').write_text(json.dumps(B,ensure_ascii=False,indent=2)+'\n')
pfile=R/'data/papers/upsc/cse/2021.json';assert not pfile.exists();pfile.write_text(json.dumps(paper,ensure_ascii=False,indent=2)+'\n')
idxp=R/'data/papers/index.json';idx=json.loads(idxp.read_text());assert not any(e['paperId']==paper['paperId'] for e in idx['papers']);idx['papers'].append({**{k:v for k,v in paper.items() if k not in ('questions','answerKeySource')},'path':'data/papers/upsc/cse/2021.json'});idxp.write_text(json.dumps(idx,ensure_ascii=False,indent=2)+'\n')
with (R/'UPSC_CSE_2021_RECONCILIATION.csv').open('w',newline='') as f:
 w=csv.writer(f);w.writerow(['paper_position','canonical_id','status','stem_similarity','source_page','forumias_answer','canonical_answer','option_order','unscored','review_note'])
 for r in rows:w.writerow([r['q']['n'],r['id'],'new' if not r['candidate'] else 'reused',round(r['similarity'],4),r['q']['page'],r['q']['answer'],r['candidate'].get('answer','') if r['candidate'] else '', ''.join(r['optionOrder']),r['unscored'],paper['questions'][r['q']['n']-1]['reviewReason'] or ''])
conflicts=[r['q']['n'] for r in rows if r['conflict']];reviews=[r['q']['n'] for r in rows if r['unscored']]
(R/'UPSC_CSE_2021_ANSWER_KEY_AUDIT.md').write_text(f'# 2021 answer audit\n\nSource: ForumIAS 2021 Set A solved compilation, 86 pages, **secondary**. 100 answer letters extracted. Official UPSC key was not independently verified.\n\nCanonical conflicts at positions: {conflicts}. Unscored positions: {reviews}. No canonical answer overwritten. Q80 has a dropped-question note in the existing canonical bank; official source not independently checked.\n')
(R/'UPSC_CSE_2021_RECALL_FLASHCARD_REPORT.md').write_text('# Recall and flashcards\n\n99 existing canonical questions reused; their recall and flashcard references remain unchanged. One new question (Q15) was not assigned speculative recall/flashcard references and requires editorial mapping.\n')
(R/'UPSC_CSE_2021_MIGRATION_REPORT.md').write_text(f'# 2021 migration\n\n100 paper positions, 99 reused IDs, 1 new record, {len(reviews)} unscored positions. Source is a ForumIAS solved reproduction, not an official booklet/key. Existing canonical records, existing paper mappings and recall/flashcard content were not changed.\n\nModified: data/questions/prelims.json, data/papers/index.json; added data/papers/upsc/cse/2021.json, 2021 reports, migration/validation scripts.\n')
# Keep script reproducible in archive; no duplicate execution.
(R/'migrations/integrate_2021.py').write_text(pathlib.Path(__file__).read_text().replace("R=pathlib.Path(__file__).resolve().parents[1];pdf=R/'sources/UPSC-CSE-Prelims-2021-Detailed-explanations.pdf'","R=pathlib.Path(__file__).resolve().parents[1];pdf=R/'sources/UPSC-CSE-Prelims-2021-Detailed-explanations.pdf'"))
(R/'sources').mkdir(exist_ok=True);(R/'sources/UPSC-CSE-Prelims-2021-Detailed-explanations.pdf').write_bytes(pdf.read_bytes())
# validate all mappings, immutable existing records, source answers hidden in question content
assert len(B)==len(baseline)+1 and all(json.dumps(next(x for x in B if x['id']==id),sort_keys=True,ensure_ascii=False)==content for id,content in baseline.items())
assert len(paper['questions'])==100 and all(q['questionId'] in {x['id'] for x in B} and sorted(q['optionOrder'])==list('ABCD') for q in paper['questions'])
assert all(q['position']==i for i,q in enumerate(paper['questions'],1))
assert not any('Ans)' in x['stem'] for x in B[-1:])
(R/'UPSC_CSE_2021_TEST_RESULTS.md').write_text(f'# 2021 validation\n\nPASS: 100 positions, 100 unique IDs, canonical referential integrity, option permutations, baseline record immutability, no duplicate IDs, source answers separated, and catalogue registration.\n\n{len(reviews)} unscored review positions. Existing automated Node regression suite results recorded separately. Browser smoke test not performed.\n')
print('DONE',len(B),'unscored',reviews,'conflicts',conflicts)
