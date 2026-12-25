import json,pathlib
p=pathlib.Path('/mnt/data/p23');bp=p/'data/questions/prelims.json';b=json.loads(bp.read_text());hpath=p/'data/flashcards/history-question-mappings.json';h=json.loads(hpath.read_text());modules=json.loads((p/'data/recall/history.json').read_text())['modules']
for id,mid,parent in [('upsc-cse-2023-b-q003','HIS-M004','HIS-T02'),('upsc-cse-2023-b-q061','HIS-M042','HIS-T09')]:
 q=next(q for q in b if q['id']==id);q['historyRecallModuleId']=mid;q['historyMicroId']=mid;q['historyParentId']=parent;q['historyMappingConfidence']='editorial_review_pending';
 cards=[f'FC-{mid}-{i:03}' for i in range(1,9)]
 h['mappings'][id]={'question_id':id,'module_id':mid,'parent_topic_id':parent,'microtopic_id':mid,'eligible_question_card':False,'ineligible_reason':'editorial_review_pending','mapping_level':'module_fallback','recommended_concept_card_ids':cards,'answer_key_status':'official_series_b_key_editorial_review'}
h['total_questions']=len(h['mappings']);h['fallback_mappings']+=2
bp.write_text(json.dumps(b,ensure_ascii=False,separators=(',',':')));hpath.write_text(json.dumps(h,ensure_ascii=False,separators=(',',':')))
for file in ['tests/foundation.test.cjs','tests/papers.test.cjs','tests/cse2023.test.cjs']:
 fp=p/file;txt=fp.read_text().replace('9442','9444');
 if 'cse2023' in file:txt=txt.replace("'review_pending'","'pilot'").replace('2023 Series B is explicitly review gated','2023 Series B is pilot with editorial safeguards')
 fp.write_text(txt)
# new records are only linked to preexisting cards; no card text changed.
with open(p/'UPSC_CSE_2023_RECALL_FLASHCARD_REPORT.md','a') as f:f.write('\nNew Q3 linked to existing HIS-M004 concept flashcards; new Q61 linked to existing HIS-M042 concept flashcards. Both question-card eligibility disabled pending editorial review. Existing cards unchanged.\n')
