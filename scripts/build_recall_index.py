#!/usr/bin/env python3
"""Regenerate small catalogue after any approved recall edit."""
import json
from pathlib import Path
REGISTRY=json.loads((Path(__file__).resolve().parents[1]/'js'/'subject-registry.js').read_text(encoding='utf-8').split('/*REGISTRY-START*/')[1].split('/*REGISTRY-END*/')[0])
base=Path(__file__).resolve().parents[1]
root=base/'data'/'recall'
index={}
for entry in REGISTRY:
    subject=entry['id']
    d=json.loads((base/entry['recall']).read_text(encoding='utf-8'))
    for m in d['modules'].values():
        m['reading_levels']={'quick_recall':m.get('reading_levels',{}).get('quick_recall','')}
    index[subject]=d
(root/'index.json').write_bytes((json.dumps(index,ensure_ascii=False,separators=(',',':'))+'\n').encode('utf-8'))
