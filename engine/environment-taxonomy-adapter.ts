import type { TaxonomyAdapter, TaxonomyAdapterResult, TaxonomyAdapterIssue, SubjectTaxonomy, Competency, Topic, Microtopic } from './types';
type Rec = Record<string, unknown>;
const obj = (x: unknown): x is Rec => x !== null && typeof x === 'object' && !Array.isArray(x);
const str = (x: unknown): x is string => typeof x === 'string' && x.trim().length > 0;
const strings = (x: unknown): x is string[] => Array.isArray(x) && x.every(str);
const records = (x: unknown): x is Rec[] => Array.isArray(x) && x.every(obj);
export const environmentTaxonomyAdapter: TaxonomyAdapter = {
  adapterVersion: 'environment-v2-1',
  normalize(raw: unknown, sourceFile: string): TaxonomyAdapterResult {
    const issues: TaxonomyAdapterIssue[] = [];
    const issue = (code: TaxonomyAdapterIssue['code'], sourcePath: string, message: string) => issues.push({code,sourcePath,message});
    if (!obj(raw) || !str(raw.release) || !records(raw.topics) || !records(raw.tier2_competencies))
      return {ok:false,issues:[{code:'UNSUPPORTED_SOURCE_SHAPE',sourcePath:'$',message:'Expected Environment release, topics and tier2_competencies'}]};
    const ids = new Set<string>(), microIds = new Set<string>(), compIds = new Set<string>();
    const add = (id:unknown,path:string,set:Set<string>) => {
      if(!str(id)){issue('MISSING_REQUIRED_FIELD',path,'Missing nonempty ID');return;}
      if(ids.has(id)) issue('DUPLICATE_ID',path,`Duplicate ID: ${id}`);
      ids.add(id);set.add(id);
    };
    raw.topics.forEach((t,i)=>{
      add(t.topic_id,`topics[${i}].topic_id`,new Set());
      if(!str(t.name)||!records(t.microtopics)) issue('MISSING_REQUIRED_FIELD',`topics[${i}]`,'Expected name and microtopics');
      if(records(t.microtopics)) t.microtopics.forEach((m,j)=>{
        add(m.microtopic_id,`topics[${i}].microtopics[${j}].microtopic_id`,microIds);
        if(!str(m.name)||!strings(m.tier2_competency_ids)) issue('MISSING_REQUIRED_FIELD',`topics[${i}].microtopics[${j}]`,'Expected name and tier2_competency_ids');
      });
    });
    raw.tier2_competencies.forEach((c,i)=>{
      add(c.competency_id,`tier2_competencies[${i}].competency_id`,compIds);
      if(!str(c.name)||!strings(c.microtopic_ids)||!strings(c.prerequisite_competency_ids))
        issue('MISSING_REQUIRED_FIELD',`tier2_competencies[${i}]`,'Expected name, microtopic_ids and prerequisite_competency_ids');
    });
    if(issues.length) return {ok:false,issues};
    const byComp=new Map(raw.tier2_competencies.map(c=>[c.competency_id as string,c]));
    raw.tier2_competencies.forEach((c,i)=>{
      for(const mid of c.microtopic_ids as string[]) if(!microIds.has(mid)) issue('UNRESOLVED_REFERENCE',`tier2_competencies[${i}].microtopic_ids`,mid);
      for(const cid of c.prerequisite_competency_ids as string[]) if(!compIds.has(cid)) issue('UNRESOLVED_REFERENCE',`tier2_competencies[${i}].prerequisite_competency_ids`,cid);
    });
    raw.topics.forEach((t,i)=>(t.microtopics as Rec[]).forEach((m,j)=>{
      for(const cid of m.tier2_competency_ids as string[]){
        const c=byComp.get(cid);
        if(!c || !(c.microtopic_ids as string[]).includes(m.microtopic_id as string))
          issue('UNRESOLVED_REFERENCE',`topics[${i}].microtopics[${j}].tier2_competency_ids`,cid);
      }
    }));
    if(issues.length) return {ok:false,issues};
    const subjectId='ENV';
    const sourceIdMap:Record<string,string>={};
    const topics:Topic[]=raw.topics.map(t=>{
      const tid=t.topic_id as string;sourceIdMap[tid]=tid;
      return {id:tid,subjectId,title:t.name as string,microtopics:(t.microtopics as Rec[]).map(m=>{
        const mid=m.microtopic_id as string;sourceIdMap[mid]=mid;
        return {id:mid,topicId:tid,title:m.name as string,competencies:(m.tier2_competency_ids as string[]).map(cid=>{
          const c=byComp.get(cid)!;sourceIdMap[cid]=cid;
          return {id:cid,microtopicId:mid,title:c.name as string,prerequisiteIds:[...(c.prerequisite_competency_ids as string[])]} satisfies Competency;
        })} satisfies Microtopic;
      })};
    });
    const taxonomy:SubjectTaxonomy={subjectId,version:raw.release,topics};
    return {ok:true,value:{schemaVersion:'environment-v2-1',sourceFile,taxonomy,sourceIdMap,
      warnings:[{code:'GENERATED_ID_REQUIRES_REVIEW',sourcePath:'$.subjectId',message:'ENV is the adapter-defined subject identifier; confirm before production activation.'}]}};
  }
};
export function resolveEnvironmentNode(taxonomy:SubjectTaxonomy,id:string):Topic|Microtopic|Competency|undefined {
  for(const topic of taxonomy.topics){if(topic.id===id)return topic;
    for(const micro of topic.microtopics){if(micro.id===id)return micro;
      for(const competency of micro.competencies)if(competency.id===id)return competency;
    }
  }
  return undefined;
}
export function listEnvironmentTopics(taxonomy:SubjectTaxonomy):readonly Topic[]{return taxonomy.topics;}
export function listEnvironmentMicrotopics(taxonomy:SubjectTaxonomy):readonly Microtopic[]{return taxonomy.topics.flatMap(t=>t.microtopics);}
export function listEnvironmentCompetencies(taxonomy:SubjectTaxonomy):readonly Competency[]{return listEnvironmentMicrotopics(taxonomy).flatMap(m=>m.competencies);}
export async function loadEnvironmentTaxonomy(fetchJson:(path:string)=>Promise<unknown>):Promise<TaxonomyAdapterResult>{
  const path='data/taxonomy-v2/environment.json';return environmentTaxonomyAdapter.normalize(await fetchJson(path),path);
}
