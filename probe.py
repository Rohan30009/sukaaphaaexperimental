import re,json,unicodedata
from rapidfuzz import fuzz,process
s=open('source.txt').read(); m=list(re.finditer(r'(?m)^\s*Q\.(\d+)\)',s));q=json.load(open('data/questions/prelims.json'))
def norm(t):return re.sub(r'[^a-z0-9]+',' ',unicodedata.normalize('NFKD',t).lower()).strip()
for i,z in enumerate(m):
 block=s[z.end():m[i+1].start() if i<99 else len(s)];block=re.split(r'Forum Learning Centre:',block)[0]; stem=re.split(r'(?m)^\s*a\)',block)[0].strip(); choices=process.extract(norm(stem),[norm(x.get('stem','')) for x in q],scorer=fuzz.ratio,limit=2);print(i+1,[(round(score),q[j]['id']) for _,score,j in choices],stem[:45].replace('\n',' '))
