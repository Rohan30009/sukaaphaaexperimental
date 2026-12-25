/** Additive, read-only comparison view. Legacy analytics remains authoritative. */
import { useMemo, useState } from 'react';
import { useParishramState } from '../hooks/useParishramState';
import { createAnalyticsViewModel, type AnalyticsQuestion, type AnalyticsScope, type FrequencyRecord } from '../../engine/analytics-view-model';

declare global {
  interface Window {
    ParishramAnalyticsReadOnly?: { questions(): readonly AnalyticsQuestion[] | null };
  }
}

const labels: Record<string, string> = {
  i: 'Current Affairs', ii: 'History & Indian National Movement', iii: 'Geography',
  iv: 'Polity & Governance', v: 'Economy & Social Development',
  vi: 'Environment', vii: 'General Science & Technology',
};
const panel: React.CSSProperties = { padding: '16px', border: '1px solid #286d5b', borderRadius: 12, background: '#172725', color: '#fff' };
const small: React.CSSProperties = { color: '#c8ded6', fontSize: 13 };
const input: React.CSSProperties = { background: '#263b37', color: '#fff', border: '1px solid #528879', borderRadius: 6, padding: 7 };

export default function AnalyticsDashboard() {
  const snapshot = useParishramState();
  const [scope, setScope] = useState<AnalyticsScope>({ qb: 'all_qb', examSource: 'all', yearRange: 'all' });
  const [revision, setRevision] = useState(0);
  const questions = useMemo(() => {
    try { return window.ParishramAnalyticsReadOnly?.questions() ?? undefined; }
    catch { return undefined; }
  }, [revision]);
  const model = useMemo(() => createAnalyticsViewModel(snapshot, questions, scope), [snapshot, questions, scope]);
  const topics = Object.values(model.topicStats ?? {}).sort((a, b) => b.qCount - a.qCount || a.key.localeCompare(b.key));
  const update = (field: keyof AnalyticsScope, value: string) => setScope(previous => ({ ...previous, [field]: value }));
  return (
    <section aria-label="React Question Analytics comparison" style={panel}>
      <h2 style={{ fontSize: 19, fontWeight: 700, margin: '0 0 8px' }}>React Question Analytics (comparison only)</h2>
      <p style={small}>Read-only island. The original analytics controls and views remain unchanged. Refresh after legacy data finishes loading.</p>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', marginBottom: 12 }}>
        <label style={small}>Question bank <select style={input} value={scope.qb} onChange={e => update('qb', e.target.value)}><option value="all_qb">Entire QB</option><option value="apsc_qb">APSC QB</option><option value="upsc_qb">UPSC QB</option></select></label>
        <label style={small}>Exam source <select style={input} value={scope.examSource} onChange={e => update('examSource', e.target.value)}><option value="all">All</option>{['upsc','cds','capf','nda','cce','allied'].map(x => <option key={x} value={`group:${x}`}>{x.toUpperCase()}</option>)}</select></label>
        <label style={small}>Year <input style={{ ...input, width: 112 }} aria-label="Year or year range" value={scope.yearRange ?? 'all'} onChange={e => update('yearRange', e.target.value)} placeholder="all or 2020-2026" /></label>
        <button type="button" style={{ ...input, cursor: 'pointer' }} onClick={() => setRevision(x => x + 1)}>Refresh question snapshot</button>
      </div>
      <p style={small}>State-store question count: {model.questionCount.toLocaleString()} · Topic count: {model.topicCount.toLocaleString()}</p>
      {!model.frequencyAvailable ? <p role="status" style={{ color: '#ffcfb3' }}>Question rows are not yet available from the legacy data loader. No frequency figures are inferred.</p> : <>
        <p aria-live="polite"><strong>{model.totalQuestions?.toLocaleString()}</strong> eligible questions · <strong>{model.totalPapers}</strong> unique papers · <strong>{topics.length}</strong> topic groups</p>
        {model.insufficientScope && <p style={{ color: '#ffcfb3' }}>Fewer than 10 eligible papers: frequency bands show insufficient data.</p>}
        <h3 style={{ fontWeight: 700, marginTop: 14 }}>Subject breakdown</h3>
        <ul style={{ paddingLeft: 20 }}>{Object.entries(labels).map(([key, label]) => <li key={key}>{label}: {model.subjectCounts?.[key] ?? 0}</li>)}</ul>
        <h3 style={{ fontWeight: 700, marginTop: 14 }}>Topics by question count</h3>
        <div style={{ maxHeight: 340, overflowY: 'auto' }}>{topics.length === 0 ? <p style={small}>No topics in this scope.</p> : topics.map((t: FrequencyRecord) => <details key={t.key} style={{ borderTop: '1px solid #35584f', padding: '8px 0' }}><summary style={{ cursor: 'pointer' }}>{labels[t.subject] ?? t.subject} · {t.stdTopic} ({t.qCount} questions, {t.paperCount} papers, {t.band})</summary><ul style={{ paddingLeft: 22 }}>{t.micros?.map(m => <li key={m.key} style={small}>{m.microtopic}: {m.qCount} questions · {m.paperCount} papers · {m.band}</li>)}</ul></details>)}</div>
      </>}
    </section>
  );
}
