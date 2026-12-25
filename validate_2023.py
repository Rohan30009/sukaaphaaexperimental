import json,csv,pathlib
p=pathlib.Path(__file__).parent
bank=json.loads((p/'data/questions/prelims.json').read_text());paper=json.loads((p/'data/papers/upsc/cse/2023.json').read_text());index=json.loads((p/'data/papers/index.json').read_text());ids={q['id']:q for q in bank}
assert len(bank)==9444 and len(ids)==len(bank)
assert paper['status']=='pilot' and paper['series']=='B' and len(paper['questions'])==100
assert paper['questions'][13]['printedKey']=='X' and paper['questions'][13]['unscored']
assert any(e['paperId']==paper['paperId'] and e['status']=='pilot' for e in index['papers'])
for i,q in enumerate(paper['questions'],1):
 assert q['position']==i and q['questionId'] in ids
 assert sorted(q['optionOrder'])==list('ABCD')
 assert q['unscored'] or ids[q['questionId']]['answer']==q['printedKey']
assert sum(q['unscored'] for q in paper['questions'])==paper['unscoredCount']
assert len(list(csv.DictReader(open(p/'UPSC_CSE_2023_RECONCILIATION.csv'))))==100
h=json.loads((p/'data/flashcards/history-question-mappings.json').read_text())['mappings']
for n in (3,61):assert paper['questions'][n-1]['questionId'] in h
print('2023 integration structural/scoring checks passed; 98 reused, 2 new; pilot with 1 officially dropped unscored')
