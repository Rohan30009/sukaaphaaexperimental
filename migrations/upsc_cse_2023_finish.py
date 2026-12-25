import json,csv,re,hashlib,pathlib,copy,subprocess,zipfile,shutil
from rapidfuzz import fuzz
root=pathlib.Path('/mnt/data/p23'); bankpath=root/'data/questions/prelims.json';paperpath=root/'data/papers/upsc/cse/2023.json'; bank=json.loads(bankpath.read_text());paper=json.loads(paperpath.read_text()); orig=copy.deepcopy(bank)
byid={x['id']:x for x in bank}; manual={21:'upsc-pre-1389',26:'upsc-pre-1865',52:'upsc-pre-313',53:'upsc-pre-1518',55:'upsc-pre-2449',57:'upsc-pre-1519',62:'upsc-pre-1167',74:'upsc-pre-1357',84:'upsc-pre-1926',89:'upsc-pre-1690',94:'upsc-pre-521'}
source=(root/'source.txt').read_text();matches=list(re.finditer(r'(?m)^Q\.(\d+)\)',source));assert len(matches)==100
for n,id in manual.items():
 assert id in byid
 block=source[matches[n-1].end():matches[n].start() if n<100 else len(source)]
 # Verify distinctive nontrivial content in canonical stem, not just numeric paper position.
 stem=byid[id]['stem'].lower()
 words=[w for w in re.findall(r'[a-z]{5,}',block.lower()) if w not in {'following','statements','consider','which','above','correct','there','where','these','their','number','statement','among'}]
 overlap=sum(w in stem for w in set(words[:45]));assert overlap>=3,(n,id,overlap)
 paper['questions'][n-1]['questionId']=id
# The two absent questions: transcribed from PDF text (source page 1 and 14), with verified Series B key.
new=[{'id':'upsc-cse-2023-b-q003','exam':'UPSC 2023','isCce':False,'isUpsc':True,'year':'2023','qnum':3,'topic':'ii','topicShort':'History & INM','topicFull':'ii. History of India & Indian National Movement','topicSub':'Indian Art and Culture','assam':False,'answer':'B','stem':'With reference to ancient South India, Korkai, Poompuhar and Muchiri were well known as','options':{'A':'capital cities','B':'ports','C':'centres of iron-and-steel making','D':'shrines of Jain Tirthankaras'},'expl':'','microtopic':'Ancient South Indian History','stdTopic':'Ancient India','paperKey':'UPSC 2023','examGroup':'upsc','qaStatus':'editorial_review_pending','sourceProvenance':'UPSC-Civil-Services-Prelims-2023-Paper-1-Question-paper.pdf, Series B, Q3; UPSC-CSE-2023-GS-Answer-Key.pdf, Series B'},
{'id':'upsc-cse-2023-b-q061','exam':'UPSC 2023','isCce':False,'isUpsc':True,'year':'2023','qnum':61,'topic':'ii','topicShort':'History & INM','topicFull':'ii. History of India & Indian National Movement','topicSub':'Indian Art and Culture','assam':False,'answer':'A','stem':'With reference to the Indian History, Alexander Rea, A. H. Longhurst, Robert Sewell, James Burgess and Walter Elliot were associated with','options':{'A':'archaeological excavations','B':'establishment of English Press in Colonial India','C':'establishment of Churches in Princely States','D':'construction of railways in Colonial India'},'expl':'','microtopic':'Indian Archaeology','stdTopic':'Ancient India','paperKey':'UPSC 2023','examGroup':'upsc','qaStatus':'editorial_review_pending','sourceProvenance':'UPSC-Civil-Services-Prelims-2023-Paper-1-Question-paper.pdf, Series B, Q61; UPSC-CSE-2023-GS-Answer-Key.pdf, Series B'}]
for n,x in [(3,new[0]),(61,new[1])]:
 assert x['id'] not in byid
 paper['questions'][n-1]['questionId']=x['id'];bank.append(x)
byid={x['id']:x for x in bank}; conflicts=[]; review=[]
for row in paper['questions']:
 n=row['position'];q=byid[row['questionId']];key=row['printedKey'];canon=q.get('answer');row['optionOrder']=['A','B','C','D']
 if key=='X':row['unscored']=True;row['answerReviewStatus']='official_dropped';row['reviewReason']='Official UPSC Series B dropped question'
 elif key!=canon:
  row['unscored']=True;row['answerReviewStatus']='official_key_conflict';row['reviewReason']='Canonical answer differs from official Series B key; canonical record unchanged';conflicts.append((n,row['questionId'],canon,key))
 elif n in [3,61]:
  row['unscored']=True;row['answerReviewStatus']='new_question_editorial_review';row['reviewReason']='New question transcription and academic metadata require editorial review';review.append(n)
 else:
  # Existing answer and Series B answer agree, but source options may have OCR artifacts.
  row['unscored']=False;row['answerReviewStatus']='official_key_series_b';row['reviewReason']=None
paper['status']='pilot';paper['matchedCount']=98;paper['candidateCount']=100;paper['unscoredCount']=sum(bool(x['unscored']) for x in paper['questions']);paper['answerKeyStatus']='official_final_series_b_with_conflicts_and_editorial_review';paper['newCanonicalCount']=2
bankpath.write_text(json.dumps(bank,ensure_ascii=False,separators=(',',':')));paperpath.write_text(json.dumps(paper,ensure_ascii=False,indent=2))
indexpath=root/'data/papers/index.json';index=json.loads(indexpath.read_text());entry=next(x for x in index['papers'] if x['paperId']==paper['paperId']);entry.update({k:paper[k] for k in ['status','matchedCount','candidateCount','answerKeyStatus']});indexpath.write_text(json.dumps(index,ensure_ascii=False,indent=2))
# Reconciliation rows and audit reports.
old=list(csv.DictReader(open(root/'UPSC_CSE_2023_RECONCILIATION.csv')));fields=list(old[0]);
for r in old:
 n=int(r['paper_question_number']);pos=paper['questions'][n-1];q=byid[pos['questionId']];r['canonical_question_id']=q['id'];r['reconciliation_status']='new' if n in [3,61] else 'existing';r['match_method']='source_transcribed_new' if n in [3,61] else ('reviewed_distinctive_stem' if n in manual else r['match_method']);r['match_confidence']='source_transcription_review_pending' if n in [3,61] else ('high_distinctive_stem' if n in manual else r['match_confidence']);r['canonical_answer']=q['answer'];r['paper_answer']=pos['printedKey'];r['answer_key_status']=pos['answerReviewStatus'];r['conflict_notes']=pos['reviewReason'] or '';r['option_permutation']='ABCD'
with open(root/'UPSC_CSE_2023_RECONCILIATION.csv','w',newline='') as f:
 w=csv.DictWriter(f,fieldnames=fields);w.writeheader();w.writerows(old)
(root/'UPSC_CSE_2023_ANSWER_KEY_AUDIT.md').write_text('# UPSC CSE 2023 Series B key audit\n\nSupplied key page 2/4 is Series B, marked CS-P-2023, 100 positions, 1 dropped, 99 taken for scoring. This is a supplied scan of the official-format key; authenticity was not independently checked with UPSC website.\n\nDropped: Q14 (X).\n\nCanonical conflicts (not overwritten; unscored pending review):\n'+''.join(f'- Q{n}: {id}: canonical {a}, official Series B {b}\n' for n,id,a,b in conflicts)+'\nNewly transcribed and temporarily unscored pending editorial review: Q3 and Q61.\n')
(root/'UPSC_CSE_2023_RECALL_FLASHCARD_REPORT.md').write_text('# Recall and flashcard migration\n\n98 existing canonical records retain all existing recall/flashcard links unchanged. Two new records (Q3 and Q61) have no invented recall/flashcard links and are flagged for editorial review. No existing recall/flashcard files modified.\n')
(root/'UPSC_CSE_2023_MIGRATION_REPORT.md').write_text(f'# UPSC CSE 2023 Series B pilot migration\n\nBaseline 9,442 canonical records; final {len(bank)}. 98 reused, 2 new (Q3, Q61), 0 deleted, 0 original records modified. Official dropped Q14. Conflicts {len(conflicts)}: '+', '.join('Q'+str(x[0]) for x in conflicts)+f'. Unscored {paper["unscoredCount"]}.\n\nModified: data/questions/prelims.json; data/papers/upsc/cse/2023.json; data/papers/index.json; UPSC_CSE_2023_RECONCILIATION.csv; UPSC_CSE_2023_* reports; tests/test_upsc_cse_2023_finish.py.\n\nLimitations: PDF is ForumIAS reprint (Series B), not a scanned original UPSC booklet. Original printed text and option order must be visually audited against an original UPSC booklet before ready status. Matching and metadata require human editorial review, especially the 2 new records. Existing optionOrder is identity and assumes canonical option order follows source. Browser smoke test not performed.\n')
assert bank[:len(orig)]==orig
(root/'tests/test_upsc_cse_2023_finish.py').write_text('''import json,pathlib\np=pathlib.Path(__file__).resolve().parents[1]\nb=json.loads((p/'data/questions/prelims.json').read_text());paper=json.loads((p/'data/papers/upsc/cse/2023.json').read_text());idx=json.loads((p/'data/papers/index.json').read_text());ids={q['id']:q for q in b}\nassert len(b)==9444 and len(ids)==len(b)\nassert len(paper['questions'])==100 and [x['position'] for x in paper['questions']]==list(range(1,101))\nassert paper['status']=='pilot' and paper['series']=='B'\nassert all(x['questionId'] in ids for x in paper['questions'])\nassert all(sorted(x['optionOrder'])==list('ABCD') for x in paper['questions'])\nassert paper['questions'][13]['printedKey']=='X' and paper['questions'][13]['unscored']\nassert sum(x['unscored'] for x in paper['questions'])==paper['unscoredCount']\nassert all(x['unscored'] or ids[x['questionId']]['answer']==x['printedKey'] for x in paper['questions'])\nassert any(x['paperId']==paper['paperId'] and x['status']=='pilot' for x in idx['papers'])\nprint('UPSC 2023 integration checks passed')\n''')
print('new',len(bank)-len(orig),'conflicts',conflicts,'unscored',paper['unscoredCount'])
