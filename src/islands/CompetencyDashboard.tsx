/** Isolated read-only React taxonomy browser; no legacy state or storage access. */
import { useEffect, useMemo, useState } from 'react';
import { loadMathsTaxonomy } from '../../engine/taxonomy-service';
import type { MathsTaxonomyLoadResult } from '../../engine/taxonomy-service';

type ViewState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; result: Extract<MathsTaxonomyLoadResult, { ok: true }> };

export default function CompetencyDashboard() {
  const [view, setView] = useState<ViewState>({ status: 'loading' });
  const [query, setQuery] = useState('');
  useEffect(() => {
    let active = true;
    loadMathsTaxonomy()
      .then(result => {
        if (!active) return;
        if (result.ok) setView({ status: 'ready', result });
        else setView({ status: 'error', message: result.issues.map(issue => `${issue.sourcePath}: ${issue.message}`).join('; ') });
      })
      .catch((error: unknown) => {
        if (active) setView({ status: 'error', message: error instanceof Error ? error.message : String(error) });
      });
    return () => { active = false; };
  }, []);

  const topics = view.status === 'ready' ? view.result.value.taxonomy.topics : [];
  const filtered = useMemo(() => {
    const term = query.trim().toLocaleLowerCase();
    if (!term) return topics;
    return topics.filter(topic =>
      topic.title.toLocaleLowerCase().includes(term) ||
      topic.microtopics.some(micro => micro.title.toLocaleLowerCase().includes(term) ||
        micro.competencies.some(competency => competency.title.toLocaleLowerCase().includes(term))),
    );
  }, [topics, query]);

  return (
    <section aria-label="Competency Dashboard" style={{ maxWidth: 660, padding: '20px 24px', border: '1px solid #176b5a', borderRadius: 12, backgroundColor: '#172725', color: '#fff', fontFamily: 'inherit', boxShadow: '0 6px 20px rgba(0,0,0,.12)' }}>
      <h2 style={{ margin: '0 0 12px', fontSize: 20, fontWeight: 700 }}>Mathematics Taxonomy</h2>
      <span style={{ display: 'inline-block', padding: '5px 10px', borderRadius: 999, backgroundColor: '#145a4b', color: '#fff', fontSize: 12, fontWeight: 600 }}>React Island v0.2 — Read-only Taxonomy</span>
      {view.status === 'loading' && <p role="status" style={{ color: '#d6e8e2' }}>Loading mathematics taxonomy…</p>}
      {view.status === 'error' && <p role="alert" style={{ color: '#ffc7bd', overflowWrap: 'anywhere' }}>Unable to load taxonomy: {view.message}</p>}
      {view.status === 'ready' && <>
        <p style={{ color: '#d6e8e2', fontSize: 14 }} aria-live="polite">
          {view.result.summary.topics} topics · {view.result.summary.microtopics} microtopics · {view.result.summary.competencies} unique competencies
        </p>
        <label htmlFor="maths-taxonomy-search" style={{ display: 'block', marginBottom: 6, fontSize: 13 }}>Find a topic, microtopic or competency</label>
        <input id="maths-taxonomy-search" type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search taxonomy…" style={{ boxSizing: 'border-box', width: '100%', padding: '10px 12px', borderRadius: 7, border: '1px solid #428575', backgroundColor: '#263b37', color: '#fff', font: 'inherit' }} />
        <p style={{ fontSize: 12, color: '#bdd9d0' }}>{filtered.length} matching topics · Read-only source taxonomy</p>
        <div style={{ maxHeight: 330, overflowY: 'auto' }}>
          {filtered.map(topic => <details key={topic.id} style={{ borderTop: '1px solid #36534d', padding: '10px 0' }}>
            <summary style={{ cursor: 'pointer', fontWeight: 600 }}>{topic.title} <span style={{ color: '#bdd9d0', fontSize: 12 }}>({topic.microtopics.length} microtopics)</span></summary>
            <ul style={{ margin: '10px 0 0', paddingLeft: 22 }}>
              {topic.microtopics.filter(micro => !query.trim() || topic.title.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()) || micro.title.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()) || micro.competencies.some(c => c.title.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()))).map(micro =>
                <li key={micro.id} style={{ marginBottom: 9, fontSize: 13 }}>
                  <strong>{micro.title}</strong>
                  <ul style={{ paddingLeft: 18, marginTop: 4, color: '#d6e8e2' }}>
                    {micro.competencies.map(c => <li key={c.id}>{c.title}</li>)}
                  </ul>
                </li>,
              )}
            </ul>
          </details>)}
          {filtered.length === 0 && <p style={{ color: '#d6e8e2' }}>No matching taxonomy topics.</p>}
        </div>
      </>}
    </section>
  );
}
