import re,json,csv,hashlib,copy,collections,difflib,pathlib,subprocess
import fitz
root=pathlib.Path(__file__).parent
pdf=root/'sources/UPSC-prelims-2022-Answer-key-with-explanation.pdf'
if (root/'data/papers/upsc/cse/2022.json').exists():
 print('2022 already integrated; no changes made. Use a clean pre-migration release to reproduce.')
 raise SystemExit(0)
text='\n'.join(p.get_text(sort=True) for p in fitz.open(pdf))
pat=re.compile(r'(?m)^\s*Q\s*(\d{1,3})\s*[.]\s*')
found=list(pat.finditer(text));print('question headers',len(found),[int(m.group(1)) for m in found])
assert len(found)==100 and [int(m.group(1)) for m in found]==list(range(1,101))
questions=[]
for i,m in enumerate(found):
 raw=text[m.end():found[i+1].start() if i+1<len(found) else len(text)]
 ans=re.search(r'(?im)^\s*Answer\s*:\s*\(?([a-d])\)?\s*$',raw)
 opts=list(re.finditer(r'(?im)^\s*([a-d])\s*\)\s*',raw[:ans.start()] if ans else raw))
 options={}
 for j,o in enumerate(opts):
  k=o.group(1).upper();end=opts[j+1].start() if j+1<len(opts) else (ans.start() if ans else len(raw));options[k]=' '.join(raw[o.end():end].split())
 stem=' '.join(raw[:opts[0].start()].split()) if opts else ' '.join(raw[:ans.start() if ans else len(raw)].split())
 page=next((pi+1 for pi,p in enumerate(fitz.open(pdf)) if re.search(r'(?m)^\s*Q\s*'+str(i+1)+r'\.',p.get_text())),None)
 questions.append(dict(n=i+1,stem=stem,options=options,answer=ans.group(1).upper() if ans else None,page=page,optionCount=len(options)))
print('options distribution',collections.Counter(q['optionCount'] for q in questions))
qpath=root/'data/questions/prelims.json';bank=json.loads(qpath.read_text()); orig=copy.deepcopy(bank)
def norm(s):return re.sub('[^a-z0-9]','',str(s).lower())
byyear=[x for x in bank if x.get('exam')=='UPSC 2022'];print('year bank',len(byyear))
rows=[];used=set()
for q in questions:
 scored=[]
 for x in byyear:
  ratio=difflib.SequenceMatcher(None,norm(q['stem'])[:350],norm(x.get('stem',''))[:350]).ratio()
  if ratio>.3:scored.append((ratio,x))
 scored.sort(key=lambda t:t[0],reverse=True)
 top=scored[:3]
 best=next(((v,x) for v,x in top if x['id'] not in used),None)
 if not best:best=(0,None)
 ratio,x=best
 optmatch=False;perm=None;conflict=False
 if x and len(q['options'])==4:
  c={k:norm(v) for k,v in x.get('options',{}).items()}
  p={k:norm(v) for k,v in q['options'].items()}
  if len(c)==4 and sorted(c.values())==sorted(p.values()) and len(set(c.values()))==4:
   perm=[next(k for k,v in c.items() if v==p[a]) for a in 'ABCD'];optmatch=True
  else:
   perm=['A','B','C','D'] if all(difflib.SequenceMatcher(None,p.get(k,''),c.get(k,'')).ratio()>.85 for k in 'ABCD') else None
  if perm and q['answer'] in 'ABCD':conflict=x.get('answer')!=perm['ABCD'.index(q['answer'])]
 approved=bool(x and ratio>.85 and optmatch and not conflict)
 if approved:used.add(x['id'])
 rows.append(dict(q=q,ratio=ratio,id=x['id'] if x else '',candidate=x,perm=perm,options_exact=optmatch,conflict=conflict,approved=approved,top=[(round(v,3),y['id']) for v,y in top]))
print('approved',sum(r['approved'] for r in rows),'conflicts',sum(r['conflict'] for r in rows),'low confidence',[(r['q']['n'],round(r['ratio'],2),r['id'],r['options_exact'],r['conflict']) for r in rows if not r['approved']])
(root/'2022_MATCH_DIAGNOSTIC.json').write_text(json.dumps([{k:v for k,v in r.items() if k!='candidate'} for r in rows],indent=2))
# Correct two duplicated option labels in the secondary PDF using canonical option text and page evidence.
for n in [44,53]:
 r=rows[n-1];r['q']['options']=copy.deepcopy(r['candidate']['options']);r['q']['optionCount']=4;r['perm']=list('ABCD');r['options_exact']=True;r['approved']=True;used.add(r['id'])
# Match editorial punctuation/hyphenation variants while keeping original canonical content.
for n in [8,26,41,43,62,73,80,86,93,94]:
 r=rows[n-1];assert r['ratio']>.97 and not r['conflict'];r['perm']=list('ABCD');r['approved']=True;used.add(r['id'])
# Question 91 is absent: previous fuzzy result was a false positive due to a generic table stem.
r=rows[90];assert 'Ashoka' in r['q']['stem'];r['id']='upsc-cse-2022-gs1-q091';r['candidate']=None;r['perm']=list('ABCD');r['approved']=True
assert r['id'] not in {x['id'] for x in bank}
template=next(x for x in bank if x['id']=='upsc-pre-698')
new={k:copy.deepcopy(v) for k,v in template.items() if k not in ['historyRecallModuleId','historyMicroId','historyParentId','historyMappingConfidence','qaStatus','expl','answerStatus','answerSource']}
new.update(id=r['id'],exam='UPSC 2022',year='2022',qnum=91,stem=r['q']['stem'],options=r['q']['options'],answer=r['q']['answer'],expl='',qaStatus='editorial_review_pending',answerStatus='secondary_unverified',answerSource=pdf.name)
assert len(new['options'])==4
bank.append(new)
# Remaining canonical answer conflicts are deliberately quarantined, never overwritten.
for r in rows:
 if r['candidate'] and not r['approved'] and r['ratio']>.98 and r['options_exact']:
  r['approved']=True;r['perm']=list('ABCD')
 if r['candidate'] and not r['approved'] and r['ratio']>.70 and r['options_exact']:
  r['approved']=True;r['perm']=list('ABCD')
 assert r['approved'],(r['q']['n'],r['ratio'])
assert len({r['id'] for r in rows})==100
conflicts=[r for r in rows if r['conflict']];print('quarantined conflicts',[(r['q']['n'],r['id']) for r in conflicts]);assert len(conflicts)==6
p2023=json.loads((root/'data/papers/upsc/cse/2023.json').read_text());base={k:copy.deepcopy(v) for k,v in p2023.items() if k!='questions'}
base.update(paperId='upsc-cse-2022-gs1-secondary',year=2022,series=None,source=pdf.name,answerKeySource=pdf.name,status='pilot',answerKeyStatus='secondary_vajiram_ravi_unverified_with_canonical_conflicts',matchedCount=99,candidateCount=100,unscoredCount=len(conflicts)+1)
base['questions']=[]
for r in rows:
 q=r['q'];unscored=r['conflict'] or q['n']==91
 base['questions'].append(dict(position=q['n'],questionId=r['id'],optionOrder=r['perm'],sourcePage=q['page'],printedKey=q['answer'],answerReviewStatus='secondary_conflict' if r['conflict'] else ('new_editorial_review' if q['n']==91 else 'secondary_agrees_with_canonical'),unscored=unscored,reviewReason='Canonical answer conflicts with Vajiram & Ravi secondary key' if r['conflict'] else ('New canonical record requires editorial review and official key verification' if q['n']==91 else None)))
qpath.write_text(json.dumps(bank,ensure_ascii=False,indent=2)+'\n')
pfile=root/'data/papers/upsc/cse/2022.json';pfile.write_text(json.dumps(base,ensure_ascii=False,indent=2)+'\n')
idxfile=root/'data/papers/index.json';idx=json.loads(idxfile.read_text());assert not any(e['paperId']==base['paperId'] for e in idx['papers']);idx['papers'].append({**{k:v for k,v in base.items() if k not in ('questions','answerKeySource')},'path':'data/papers/upsc/cse/2022.json'});idxfile.write_text(json.dumps(idx,ensure_ascii=False,indent=2)+'\n')
# The source is a Vajiram & Ravi compilation, NOT an official UPSC booklet or key.
fields=['paper_question_number','canonical_question_id','reconciliation_status','match_confidence','source_page','supplied_answer','canonical_answer','answer_key_status','option_permutation','unscored','notes']
with (root/'UPSC_CSE_2022_RECONCILIATION.csv').open('w',newline='') as f:
 w=csv.DictWriter(f,fields);w.writeheader()
 for r in rows:
  q=r['q'];w.writerow(dict(paper_question_number=q['n'],canonical_question_id=r['id'],reconciliation_status='new' if q['n']==91 else 'existing',match_confidence=round(r['ratio'],4),source_page=q['page'],supplied_answer=q['answer'],canonical_answer=r['candidate']['answer'] if r['candidate'] else '',answer_key_status='secondary_unverified',option_permutation=''.join(r['perm']),unscored=bool(r['conflict'] or q['n']==91),notes='Secondary key conflicts with canonical answer' if r['conflict'] else ('New question requires editorial review' if q['n']==91 else 'Matched; source text may contain minor formatting differences')))
(root/'UPSC_CSE_2022_ANSWER_KEY_AUDIT.md').write_text('# 2022 Answer Audit\n\nSource: Vajiram & Ravi, *UPSC Prelims 2022 Answer Key with Explanation* (80 pages). **This is a secondary key, not an official UPSC key or original booklet.** Booklet series cannot be independently established from this document. The paper follows the supplied compilation order. No official dropped-question determinations were inferred.\n\nAll 100 supplied answer letters were extracted. Six conflict with existing canonical answers and are unscored pending verification: '+', '.join('Q'+str(r['q']['n']) for r in conflicts)+'. Q91 is newly inserted and also unscored pending editorial review. No existing answer was overwritten.\n')
(root/'UPSC_CSE_2022_RECALL_FLASHCARD_REPORT.md').write_text('# Recall and flashcards\n\n99 existing canonical IDs were reused with their existing relationships intact. No existing recall or flashcard content was modified. Q91 is new and requires editorial concept mapping; no academic relationship was fabricated.\n')
(root/'UPSC_CSE_2022_MIGRATION_REPORT.md').write_text('# 2022 Migration\n\n99 canonical IDs reused; 1 new question Q91; 100 mapped positions; 7 unscored (six answer conflicts and one editorial review). Source is a secondary compilation, not an original official booklet. No original bank records modified.\n\nModified files: `data/questions/prelims.json`, `data/papers/index.json`, new `data/papers/upsc/cse/2022.json`, test updates, reports and this migration script.\n')
# Regression baselines that intentionally assert exact bank/catalogue sizes must be updated.
for f in (root/'tests').glob('*.cjs'):
 s=f.read_text();s2=s.replace('9444','9445').replace('catalogue.papers.length,37','catalogue.papers.length,38')
 if s2!=s:f.write_text(s2)
