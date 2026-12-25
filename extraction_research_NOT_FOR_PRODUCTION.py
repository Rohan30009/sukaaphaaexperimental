import json,re,unicodedata,hashlib,csv,copy,pathlib,collections
from rapidfuzz import fuzz,process
root=pathlib.Path(__file__).parent
bankpath=root/'data/questions/prelims.json'; bank=json.loads(bankpath.read_text()); original=copy.deepcopy(bank)
s=(root/'source.txt').read_text(); matches=list(re.finditer(r'(?m)^\s*Q\.(\d+)\)',s));assert len(matches)==100 and [int(m.group(1)) for m in matches]==list(range(1,101))
keys=['ABB DDBBACDAACXADBBBC'.replace(' ',''),'CC AACDBCB CAB BADDCADD'.replace(' ',''),'DABAB BCCBC BBDCBBDDCC'.replace(' ',''),'ABADC CCDAD ACDDCDACAA'.replace(' ',''),'BCACB ADDBC B CDBBCBDCA'.replace(' ','')]
# Literal transcription from supplied scanned official-key page 2, columns of twenty.
keys=['ABBDDBBACDAACXADBBBC','CC A A C D B C B C A B B A D D C A D D'.replace(' ',''),'DABAB BCCBC BBDCBBDDCC'.replace(' ',''),'ABADC CCDAD ACDDCDACAA'.replace(' ',''),'BCACB ADDBC BCDBBCBDCA'.replace(' ','')]
assert all(len(k)==20 for k in keys),[(len(k),k) for k in keys]
key={i+1:keys[i//20][i%20] for i in range(100)}
def norm(t):return re.sub(r'[^a-z0-9]+',' ',unicodedata.normalize('NFKD',str(t)).lower()).strip()
normalized=[norm(q.get('stem','')) for q in bank]
report=[]; refs=[]; additions=[]; statuses=collections.Counter()
for i,m in enumerate(matches):
 n=i+1; block=s[m.end():matches[i+1].start() if i<99 else len(s)]
 block=re.sub(r'(?ms)Forum Learning Centre:.*?(?=\f|$)','',block)
 block=re.sub(r'(?m)^\s*UPSC Civil Services Prelims 2023 \| Set B \|\s*$','',block)
 op=list(re.finditer(r'(?m)^\s*([a-d])\)\s*',block,re.I))
 stem=(block[:op[0].start()] if op else block).strip(); options={}
 if len(op)>=4:
  for j,z in enumerate(op[:4]):options[z.group(1).upper()]=re.sub(r'\s+',' ',block[z.end():op[j+1].start() if j<3 else len(block)]).strip()
 best=process.extract(norm(stem),normalized,scorer=fuzz.ratio,limit=2)
 score=best[0][1]; candidate=bank[best[0][2]]; runner=best[1][1]
 valid=score>=93 and score-runner>=3
 reason=[]
 if not valid:reason.append('Stem match insufficient for automatic approval')
 if len(options)!=4:reason.append('Four source options not reliably extracted')
 # Textual match of all options; paper-specific ordering is preserved via a permutation.
 perm=[]; option_scores=[]
 if valid and len(options)==4:
  for letter in 'ABCD':
   ranked=sorted([(fuzz.ratio(norm(options[letter]),norm(v)),k) for k,v in candidate['options'].items()],reverse=True)
   option_scores.append(ranked[0][0]);perm.append(ranked[0][1])
  if len(set(perm))!=4 or min(option_scores)<86:reason.append('Option content differs or needs source review')
 if not valid:
  # Keep the paper complete without inventing a canonical question. A genuinely absent item is staged for review.
  qid=None;perm=list('ABCD')
 else:qid=candidate['id']
 if qid is None:
  # New record only where full text and four options are recoverable, and no plausible canonical match exists.
  if len(options)==4 and score<80:
   qid=f'upsc-cse-2023-b-q{n:03d}'
   new={'id':qid,'exam':'UPSC 2023','isCce':False,'isUpsc':True,'year':'2023','qnum':n,'topic':'review_pending','topicShort':'Pending classification','topicFull':'Pending academic classification','assam':False,'answer':key[n] if key[n] in 'ABCD' else None,'stem':re.sub(r'\s+',' ',stem),'options':options,'microtopic':None,'stdTopic':None,'paperKey':'UPSC 2023','examGroup':'upsc','qaStatus':'review_pending'}
   additions.append(new);perm=list('ABCD');reason.append('New question awaiting academic classification and source verification')
  else:reason.append('Unresolved candidate: no new canonical record created')
 if qid:
  canonical=next((x for x in bank if x['id']==qid),None) or next((x for x in additions if x['id']==qid),None)
  mapped='ABCD'[perm.index(canonical['answer'])] if canonical.get('answer') in perm else None
  if mapped!=key[n] and key[n]!='X':reason.append('Official key conflicts with canonical answer or option mapping')
 else:mapped=None
 if key[n]=='X':reason.append('Official dropped question')
 unscored=bool(reason) or key[n]=='X'
 statuses['unscored' if unscored else 'scored']+=1
 refs.append({'position':n,'questionId':qid,'optionOrder':perm,'sourcePage':s[:m.start()].count('\f')+1,'printedKey':key[n],'answerReviewStatus':'official_final_series_b' if not unscored else 'review_pending','unscored':unscored,'reviewReason':'; '.join(reason) or None})
 report.append({'paper_question_number':n,'canonical_question_id':qid or '', 'reconciliation_status':('new' if qid and qid.startswith('upsc-cse-2023') else 'existing' if qid else 'review_pending'),'match_method':'fuzzy_review_required' if score<99 else 'normalized_exact','match_confidence':round(score,2),'runner_up_confidence':round(runner,2),'canonical_answer':canonical.get('answer') if qid else '', 'paper_answer':key[n],'answer_key_status':'dropped' if key[n]=='X' else 'official_final','option_permutation':''.join(perm),'source_page':s[:m.start()].count('\f')+1,'conflict_notes':'; '.join(reason)})
# Do not publish a partial mapping as playable if any canonical references are unresolved.
for q in additions:bank.append(q)
assert len({x['id'] for x in bank})==len(bank)
with open(root/'UPSC_CSE_2023_RECONCILIATION.csv','w',newline='') as f:
 w=csv.DictWriter(f,fieldnames=list(report[0]));w.writeheader();w.writerows(report)
complete=all(x['questionId'] for x in refs)
existing=root/'data/papers/upsc/cse/2024.json';template=json.loads(existing.read_text());paper={k:v for k,v in template.items() if k not in ('questions','sourceSha256','answerKeySha256')}
paper.update(paperId='upsc-cse-2023-gs1-b',year=2023,series='B',source='UPSC-Civil-Services-Prelims-2023-Paper-1-Question-paper.pdf',answerKeySource='UPSC-CSE-2023-GS-Answer-Key.pdf',answerKeyStatus='official_final_series_b_with_review',status='pilot' if complete else 'review_pending',matchedCount=sum(bool(x['questionId']) for x in refs),candidateCount=100,unscoredCount=statuses['unscored'],questions=refs)
paper['sourceSha256']=hashlib.sha256(pathlib.Path('/mnt/data/UPSC-Civil-Services-Prelims-2023-Paper-1-Question-paper.pdf').read_bytes()).hexdigest();paper['answerKeySha256']=hashlib.sha256(pathlib.Path('/mnt/data/UPSC-CSE-2023-GS-Answer-Key.pdf').read_bytes()).hexdigest()
path=root/'data/papers/upsc/cse/2023.json';path.write_text(json.dumps(paper,indent=2,ensure_ascii=False)+'\n')
indexpath=root/'data/papers/index.json';index=json.loads(indexpath.read_text());index['papers'].append({k:v for k,v in paper.items() if k not in ('questions','sourceSha256','answerKeySha256','answerKeySource') } | {'path':'data/papers/upsc/cse/2023.json'});indexpath.write_text(json.dumps(index,indent=2,ensure_ascii=False)+'\n')
if additions:bankpath.write_text(json.dumps(bank,ensure_ascii=False,indent=2)+'\n')
(root/'UPSC_CSE_2023_ANSWER_KEY_AUDIT.md').write_text(f'# UPSC CSE 2023 Series B key audit\n\nSource: supplied scanned CS-P 2023 key, page 2, Series B. 100 positions, 1 dropped (Q14), 99 eligible in official key. Key is transcribed manually and requires independent verification before certified scoring.\n\nScored in this pilot: {statuses["scored"]}; quarantined: {statuses["unscored"]}. Official X at Q14. Conflicts and review items appear in the reconciliation CSV.\n')
(root/'UPSC_CSE_2023_RECALL_FLASHCARD_REPORT.md').write_text('# Recall and flashcards\n\nExisting canonical question IDs retain their existing recall and flashcard associations unchanged. No new associations or academic content were generated for unresolved questions. New records remain review_pending and have no invented flashcards.\n')
(root/'UPSC_CSE_2023_MIGRATION_REPORT.md').write_text(f'# Migration\n\nSource baseline: {len(original)} canonical questions. New: {len(additions)}; existing matched: {sum(x["reconciliation_status"]=="existing" for x in report)}; unresolved: {sum(not x["canonical_question_id"] for x in report)}. Status: {paper["status"]}.\n\nModified: data/papers/index.json; new: data/papers/upsc/cse/2023.json, UPSC_CSE_2023_*.md/csv, integrate_2023.py. '+('data/questions/prelims.json modified to append new records. ' if additions else 'Canonical bank unchanged. ')+ 'All other original files preserved.\n')
print('RESULT',len(original),len(additions),sum(not x['questionId'] for x in refs),statuses,'status',paper['status']);print('REVIEW',[(x['position'],x['reviewReason']) for x in refs if x['unscored']][:30])
