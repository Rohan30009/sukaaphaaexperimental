import json,pathlib
p=pathlib.Path(__file__).resolve().parents[1]
b=json.loads((p/'data/questions/prelims.json').read_text());paper=json.loads((p/'data/papers/upsc/cse/2023.json').read_text());idx=json.loads((p/'data/papers/index.json').read_text());ids={q['id']:q for q in b}
assert len(b)==9444 and len(ids)==len(b)
assert len(paper['questions'])==100 and [x['position'] for x in paper['questions']]==list(range(1,101))
assert paper['status']=='pilot' and paper['series']=='B'
assert all(x['questionId'] in ids for x in paper['questions'])
assert all(sorted(x['optionOrder'])==list('ABCD') for x in paper['questions'])
assert paper['questions'][13]['printedKey']=='X' and paper['questions'][13]['unscored']
assert sum(x['unscored'] for x in paper['questions'])==paper['unscoredCount']
assert all(x['unscored'] or ids[x['questionId']]['answer']==x['printedKey'] for x in paper['questions'])
assert any(x['paperId']==paper['paperId'] and x['status']=='pilot' for x in idx['papers'])
print('UPSC 2023 integration checks passed')
