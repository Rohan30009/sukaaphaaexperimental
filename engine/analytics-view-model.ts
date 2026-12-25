/** Pure, read-only analytics projection. No DOM, React, persistence or globals.
 * Legacy question-frequency analytics require PRELIMS_MCQS, which Step 04's
 * ParishramStateSnapshot intentionally does not expose. Never infer frequency
 * from questionCount or attempt records.
 */
import type { ParishramStateSnapshot } from './state-store';

export type SubjectKey = 'i' | 'ii' | 'iii' | 'iv' | 'v' | 'vi' | 'vii';
export type FrequencyBand = 'very-frequent' | 'frequent' | 'occasional' | 'rare' | 'insufficient';
export interface AnalyticsScope {
  readonly qb?: string;
  readonly examSource?: string;
  readonly yearRange?: string;
}
export interface AnalyticsQuestion {
  readonly examGroup?: string;
  readonly isUpsc?: boolean;
  readonly isCds?: boolean;
  readonly isCapf?: boolean;
  readonly isNda?: boolean;
  readonly assam?: boolean;
  readonly exam?: string;
  readonly year?: string | number;
  readonly paperKey?: string;
  readonly topic?: string;
  readonly stdTopic?: string;
  readonly microtopic?: string;
  readonly isUnclassified?: boolean;
}
export interface FrequencyRecord {
  readonly key: string;
  readonly subject: string;
  readonly stdTopic: string;
  readonly microtopic?: string;
  readonly qCount: number;
  readonly paperCount: number;
  readonly totalPapers: number;
  readonly pct: number;
  readonly lastYear: number | '—';
  readonly band: FrequencyBand;
  readonly isUnclassified: boolean;
  readonly micros?: readonly FrequencyRecord[];
}
export interface AnalyticsViewModel {
  readonly questionCount: number;
  readonly topicCount: number;
  readonly attemptData: Readonly<Record<string, unknown>>;
  readonly frequencyAvailable: boolean;
  readonly totalQuestions: number | null;
  readonly totalPapers: number | null;
  readonly subjectCounts: Readonly<Record<string, number>> | null;
  readonly topicStats: Readonly<Record<string, FrequencyRecord>> | null;
  readonly microStats: Readonly<Record<string, FrequencyRecord>> | null;
  readonly insufficientScope: boolean | null;
}

export function classifyFrequency(pct: number, eligiblePaperCount: number, unclassified: boolean): FrequencyBand {
  if (unclassified || eligiblePaperCount < 10) return 'insufficient';
  if (pct >= 25) return 'very-frequent';
  if (pct >= 10) return 'frequent';
  if (pct >= 5) return 'occasional';
  return 'rare';
}

/** Mirrors getQbScopeMatch and getYearRangeBounds in analytics-ui-functions.js. */
export function computeQuestionFrequency(questions: readonly AnalyticsQuestion[], scope: AnalyticsScope = {}) {
  const qb = scope.qb || 'all_qb';
  const examSource = scope.examSource || 'all';
  const yearRange = scope.yearRange || 'all';
  const bounds = yearRange === 'all' ? null : yearRange.includes('-')
    ? yearRange.split('-').map(Number) : [Number(yearRange), Number(yearRange)];
  const papers = new Set<string | undefined>();
  const subjectCounts: Record<string, number> = { all: 0, i: 0, ii: 0, iii: 0, iv: 0, v: 0, vi: 0, vii: 0 };
  type Acc = { subject: string; stdTopic: string; microtopic?: string; unclassified: boolean; count: number; papers: Set<string | undefined>; year: number; micros: Set<string> };
  const topics = new Map<string, Acc>();
  const micros = new Map<string, Acc>();
  for (const q of questions) {
    if (qb === 'upsc_qb' && !(q.examGroup === 'upsc' || q.examGroup === 'cds' || q.examGroup === 'capf' || q.examGroup === 'nda' || q.isUpsc || q.isCds || q.isCapf || q.isNda)) continue;
    if (qb === 'entire_qb' && q.assam) continue;
    if (examSource !== 'all') {
      if (examSource.startsWith('group:') && q.examGroup !== examSource.slice(6)) continue;
      if (examSource.startsWith('exam:') && q.exam !== examSource.slice(5)) continue;
    }
    const year = parseInt(String(q.year), 10);
    if (bounds && (!Number.isFinite(year) || year < bounds[0] || year > bounds[1])) continue;
    const paper = q.paperKey || q.exam;
    papers.add(paper);
    subjectCounts.all++;
    if (q.topic && subjectCounts[q.topic] !== undefined) subjectCounts[q.topic]++;
    const subject = q.topic || 'undefined';
    const stdTopic = q.stdTopic || 'General';
    const microtopic = q.microtopic || 'Unclassified';
    const unclassified = Boolean(q.isUnclassified || stdTopic === 'Unclassified' || microtopic === 'Unclassified / Metadata');
    const tk = `${subject}|${stdTopic}`;
    const mk = `${tk}|${microtopic}`;
    if (!topics.has(tk)) topics.set(tk, { subject, stdTopic, unclassified, count: 0, papers: new Set(), year: 0, micros: new Set() });
    if (!micros.has(mk)) micros.set(mk, { subject, stdTopic, microtopic, unclassified, count: 0, papers: new Set(), year: 0, micros: new Set() });
    for (const rec of [topics.get(tk)!, micros.get(mk)!]) {
      rec.count++;
      rec.papers.add(paper);
      if (Number.isFinite(year) && year > rec.year) rec.year = year;
    }
    topics.get(tk)!.micros.add(mk);
  }
  const totalPapers = papers.size;
  const project = (key: string, rec: Acc): FrequencyRecord => {
    const paperCount = rec.papers.size;
    const pct = totalPapers ? paperCount / totalPapers * 100 : 0;
    return { key, subject: rec.subject, stdTopic: rec.stdTopic, ...(rec.microtopic === undefined ? {} : { microtopic: rec.microtopic }),
      qCount: rec.count, paperCount, totalPapers, pct, lastYear: rec.year || '—',
      band: classifyFrequency(pct, totalPapers, rec.unclassified), isUnclassified: rec.unclassified };
  };
  const microStats: Record<string, FrequencyRecord> = {};
  for (const [key, rec] of micros) microStats[key] = project(key, rec);
  const topicStats: Record<string, FrequencyRecord> = {};
  for (const [key, rec] of topics) {
    const children = [...rec.micros].map(key => microStats[key]);
    children.sort((a, b) => b.pct - a.pct || b.qCount - a.qCount || (a.microtopic || '').localeCompare(b.microtopic || ''));
    topicStats[key] = { ...project(key, rec), micros: children };
  }
  return { totalQuestions: subjectCounts.all, totalPapers, subjectCounts, topicStats, microStats, insufficientScope: totalPapers < 10 };
}

/** The second argument is optional because Step 04 snapshots do not contain QB rows. */
export function createAnalyticsViewModel(snapshot: ParishramStateSnapshot, questions?: readonly AnalyticsQuestion[], scope?: AnalyticsScope): AnalyticsViewModel {
  const frequency = questions === undefined ? null : computeQuestionFrequency(questions, scope);
  return {
    questionCount: snapshot.questionCount,
    topicCount: snapshot.topicCount,
    attemptData: snapshot.preQuizAttempts,
    frequencyAvailable: frequency !== null,
    totalQuestions: frequency?.totalQuestions ?? null,
    totalPapers: frequency?.totalPapers ?? null,
    subjectCounts: frequency?.subjectCounts ?? null,
    topicStats: frequency?.topicStats ?? null,
    microStats: frequency?.microStats ?? null,
    insufficientScope: frequency?.insufficientScope ?? null,
  };
}
