#!/usr/bin/env python3
"""Validate IDs and emit transactional SQL (no network, no credentials)."""
import argparse, hashlib, json, sys
from fnmatch import fnmatch
from pathlib import Path
from collections import defaultdict
ROOT=Path(__file__).resolve().parents[1]
REGISTRY=json.loads((Path(__file__).resolve().parents[1]/'js'/'subject-registry.js').read_text(encoding='utf-8').split('/*REGISTRY-START*/')[1].split('/*REGISTRY-END*/')[0])
def read(p): return json.loads((ROOT/'data'/p).read_text(encoding='utf-8'))
def under_data(p): return p.removeprefix('data/')
# Every file under data/ must be imported into tables, archived, or excluded with a reason.
QUESTION_FILES=['prelims','assam_history','upsc_mains']
SUBJECT_KEYS=['recall','sources','taxonomy','flashcards','questionMappings','relationships']
ARCHIVE_ONLY={ # stored whole in academic_documents, with no table of their own
    'diagnostic/*.json':'diagnostic tests and intervention material',
    'papers/*.json':'paper catalogue, mappings, answer keys and ingestion metadata',
    'taxonomy/prelims.json':'exam and topic lists, not a subject taxonomy',
    'taxonomy/assam_history.json':'study-material chapter list, not a subject taxonomy',
    'taxonomy-v2/mathematics.json':'v2 competency taxonomy checkpoint; consumed by isolated maths engine, not legacy seed tables',
    'taxonomy-v2/economics.json':'v2 competency taxonomy; preserved as academic document, not imported into legacy taxonomy tables',
    'taxonomy-v2/environment.json':'v2 competency taxonomy; preserved as academic document, not imported into legacy taxonomy tables',
    'taxonomy-v2/geography.json':'v2 competency taxonomy; preserved as academic document, not imported into legacy taxonomy tables',
    'taxonomy-v2/history.json':'v2 competency taxonomy; preserved as academic document, not imported into legacy taxonomy tables',
    'taxonomy-v2/polity.json':'v2 competency taxonomy; preserved as academic document, not imported into legacy taxonomy tables',
    'taxonomy-v2/science.json':'v2 competency taxonomy; preserved as academic document, not imported into legacy taxonomy tables'}
EXCLUDED={
    'recall/index.json':'generated from the recall banks by build_recall_index.py',
    'papers/answer-keys/evidence/*.pdf':'binary source evidence; keep in file storage'}
def classify_files():
    imported={under_data(s[k]) for s in REGISTRY for k in SUBJECT_KEYS}|{f'questions/{n}.json' for n in QUESTION_FILES+['apsc_mains']}
    documents,unknown=[],[]
    for p in sorted((ROOT/'data').rglob('*')):
        if not p.is_file():continue
        name=p.relative_to(ROOT/'data').as_posix()
        if any(fnmatch(name,x) for x in EXCLUDED):continue
        if name in imported or any(fnmatch(name,x) for x in ARCHIVE_ONLY):documents.append(name)
        else:unknown.append(name)
    return documents,unknown
def rows(v): return v.values() if isinstance(v,dict) else v
def ident(*s):return hashlib.sha256('|'.join(map(str,s)).encode()).hexdigest()[:24]
def quote(v):
    if v is None:return 'NULL'
    if isinstance(v,int):return str(v)
    if isinstance(v,(dict,list)):return quote(json.dumps(v,ensure_ascii=False,separators=(',',':')))+'::jsonb'
    return "'"+str(v).replace("'","''")+"'"
def main():
    parser=argparse.ArgumentParser();parser.add_argument('--output',type=Path);args=parser.parse_args()
    tables=defaultdict(dict)
    documents,unknown=classify_files()
    problems=[f'data/{n} is neither imported, archived nor excluded' for n in unknown]
    def add(t,key,**fields):
        if key in tables[t]:
            if tables[t][key]!=fields:problems.append(f'Conflicting duplicate in {t}: {key}')
            elif t in ('recall_items','flashcards','questions'):problems.append(f'Repeated ID in {t}: {key}')
            return
        tables[t][key]=fields
    def known(t,key,where):
        if key in tables[t]:return True
        problems.append(f'{where}: {key!r} not found in {t}');return False
    def node(id,parent,subject,title,payload):
        add('taxonomy_nodes',id,id=id,parent_id=parent,subject=subject,title=title,payload=payload)
    for subject in REGISTRY:
        sub=subject['id']
        tax=read(under_data(subject['taxonomy'])); node(sub,None,sub,tax.get('subject_name',sub),{})
        for topic in rows(tax['parent_topics']):
            tid=topic['topic_id'];node(tid,sub,sub,topic['title'],topic)
            for m in rows(topic['microtopics']):node(m['microtopic_id'],tid,sub,m['title'],m)
        bank=read(under_data(subject['recall']))
        for m in rows(bank['modules']):
            mid=m['module_id'];tid=mid if mid in tables['taxonomy_nodes'] else m.get('parent_topic_id')
            if not known('taxonomy_nodes',tid,f'recall module {mid}'):continue
            add('recall_items',mid,id=mid,topic_id=tid,subject=sub,payload=m)
        src=read(under_data(subject['sources']))
        for s in rows(src.get('sources',[])):
            sid=s['source_id'];key=sid
            if key in tables['academic_sources']:
                # Existing shared source IDs can have subject-specific metadata.
                # Preserve the original ID, and append distinct subject records to payload.
                old=tables['academic_sources'][key];p=old['payload']
                if 'by_subject' not in p:p={'source_id':sid,'by_subject':{old['subject']:p}}
                p['by_subject'][sub]=s;old['payload']=p
            else:add('academic_sources',key,id=key,subject=sub,payload=s)
        for r in rows(src.get('references',[])):
            if not isinstance(r,dict) or not r.get('reference_id'):continue
            rid=r['reference_id'];add('academic_sources',rid,id=rid,subject=sub,payload=r)
    for file in QUESTION_FILES:
        for q in read('questions/'+file+'.json'):
            k=q['id'];year=q.get('year');year=int(year) if str(year).isdigit() else None
            tid=next((q.get(p+'MicroId') for p in [s['fieldPrefix'] for s in REGISTRY] if q.get(p+'MicroId') in tables['taxonomy_nodes']),None)
            add('questions',k,id=k,subject=q.get('topic') or q.get('paper') or file,exam_type=q.get('examGroup') or q.get('exam') or file,year=year,topic_id=tid,verification_status=q.get('answerStatus') or q.get('audit_status'),payload=q)
    for paper in read('questions/apsc_mains.json'):
        for topic in paper['topics']:
            for q in topic['pyqs']:
                k='apsc-mains-'+ident(paper['key'],topic['id'],q['year'],q['qno'],q['text'])
                add('questions',k,id=k,subject=paper['key'],exam_type='apsc_mains',year=int(q['year']),topic_id=None,verification_status=None,payload={**q,'legacy_topic_id':topic['id']})
    module_prefixes=tuple(x['modulePrefix'] for x in REGISTRY)+('FC-',)
    for subject in REGISTRY:
        for c in read(under_data(subject['flashcards']))['cards']:
            cid=c['card_id'];mid=c['recall_module_id'];tid=c.get('microtopic_id')
            ok=known('recall_items',mid,f'flashcard {cid}')
            if not (known('taxonomy_nodes',tid,f'flashcard {cid}') and ok):continue
            add('flashcards',cid,id=cid,subject=subject['id'],topic_id=tid,recall_id=mid,payload=c)
    for subject in REGISTRY:
        for m in rows(read(under_data(subject['questionMappings']))['mappings']):
            q,mid=m['question_id'],m['module_id'];where=f"{subject['questionMappings']} ({q})"
            ok=known('questions',q,where)
            if not (known('recall_items',mid,where) and ok):continue
            add('question_recall_mappings',(q,mid),question_id=q,recall_id=mid,payload=m)
            for rank,cid in enumerate(m['recommended_concept_card_ids'],1):
                if known('flashcards',cid,where):add('flashcard_question_links',(cid,q),flashcard_id=cid,question_id=q,rank=rank,payload=m)
        for key,rel in (lambda r:r.items() if isinstance(r,dict) else enumerate(r))(read(under_data(subject['relationships']))['relationships']):
            if rel==[]:continue # placeholder entry: module listed with no relationships
            if not isinstance(rel,dict):problems.append(f"{subject['relationships']}: unsupported entry {key!r}");continue
            mid=rel['module_id']
            if not known('recall_items',mid,subject['relationships']):continue
            for typ,targets in rel.items():
                if not isinstance(targets,list):continue
                for target in targets:
                    if not isinstance(target,str):continue
                    card=target if target in tables['flashcards'] else None
                    module=target if target in tables['recall_items'] else None
                    # Non-ID textual relationship annotations remain in the source envelope.
                    if not (card or module):
                        if target.startswith(module_prefixes):problems.append(f"{subject['relationships']} ({mid}, {typ}): {target!r} not found")
                        continue
                    key=ident(mid,typ,target)
                    add('flashcard_relationships',key,id=key,source_card_id=None,source_recall_id=mid,target_card_id=card,target_recall_id=module,relation_type=typ,payload={'source':mid,'target':target})
    # Preserve untouched source documents, exam configurations and metadata as archival envelopes.
    for name in documents:
        add('academic_documents',name,id=name,payload=read(name))
    if problems:
        print(f'{len(problems)} problem(s); no SQL written:',*problems,sep='\n  ',file=sys.stderr);sys.exit(1)
    for t,vals in tables.items():print(t,len(vals))
    if args.output:
        order=['taxonomy_nodes','academic_sources','questions','recall_items','flashcards','question_recall_mappings','flashcard_question_links','flashcard_relationships','academic_documents']
        with args.output.open('w') as out:
            out.write("BEGIN;\nSET LOCAL standard_conforming_strings=on;\n")
            for t in order:
                for fields in tables[t].values():
                    names=list(fields);pk={'question_recall_mappings':['question_id','recall_id'],'flashcard_question_links':['flashcard_id','question_id']}.get(t,['id'])
                    out.write(f"INSERT INTO {t} ({','.join(names)}) VALUES ({','.join(quote(x) for x in fields.values())}) ON CONFLICT ({','.join(pk)}) DO UPDATE SET "+','.join(f'{n}=EXCLUDED.{n}' for n in names if n not in pk)+";\n")
            out.write('COMMIT;\n')
if __name__=='__main__':main()
