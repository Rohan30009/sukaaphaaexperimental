/** Read-only Maths taxonomy service. Import from '../engine/taxonomy-service' in src/islands/. */
import { mathsTaxonomyAdapter } from './maths-taxonomy-adapter';
import type { SubjectTaxonomy, TaxonomyAdapterIssue, NormalizedTaxonomyEnvelope } from './types';

export const DEFAULT_MATHS_TAXONOMY_URL = './data/taxonomy-v2/mathematics.json';

export interface MathsTaxonomySummary {
  readonly globalMarkers: number;
  readonly topics: number;
  readonly microtopics: number;
  /** Unique Tier-2 competency IDs, not the number of microtopic links. */
  readonly competencies: number;
}

export type MathsTaxonomyLoadResult =
  | { readonly ok: true; readonly value: NormalizedTaxonomyEnvelope; readonly summary: MathsTaxonomySummary }
  | { readonly ok: false; readonly issues: readonly TaxonomyAdapterIssue[] };

const cache = new Map<string, Promise<MathsTaxonomyLoadResult>>();

/** Pure, read-only summary of an already validated normalized taxonomy. */
export function summarizeMathsTaxonomy(
  taxonomy: SubjectTaxonomy,
  globalMarkers = 0,
): MathsTaxonomySummary {
  const competencyIds = new Set<string>();
  let microtopics = 0;
  for (const topic of taxonomy.topics) {
    microtopics += topic.microtopics.length;
    for (const microtopic of topic.microtopics) {
      for (const competency of microtopic.competencies) competencyIds.add(competency.id);
    }
  }
  return Object.freeze({ globalMarkers, topics: taxonomy.topics.length, microtopics, competencies: competencyIds.size });
}

/** Pure transform: delegates all schema and reference validation to the existing adapter. */
export function normalizeMathsTaxonomy(raw: unknown, sourceFile: string): MathsTaxonomyLoadResult {
  const result = mathsTaxonomyAdapter.normalize(raw, sourceFile);
  if (!result.ok) return result;
  // Tier-1 markers are separate from the normalized Tier-2 competency layer.
  // Count only explicitly present marker records, never infer mastery or learner state.
  const record = raw !== null && typeof raw === 'object' && !Array.isArray(raw)
    ? raw as Record<string, unknown> : {};
  const markers = Array.isArray(record.tier1_competencies) ? record.tier1_competencies.length : 0;
  return {
    ok: true,
    value: result.value,
    summary: summarizeMathsTaxonomy(result.value.taxonomy, markers),
  };
}

/** Browser fetch boundary. Reuses the in-flight/resolved request per URL; failures are retryable. */
export function loadMathsTaxonomy(url = DEFAULT_MATHS_TAXONOMY_URL): Promise<MathsTaxonomyLoadResult> {
  const cached = cache.get(url);
  if (cached) return cached;
  const pending = (async () => {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Maths taxonomy request failed: ${response.status} ${response.statusText} (${url})`);
    const raw: unknown = await response.json();
    return normalizeMathsTaxonomy(raw, url);
  })();
  cache.set(url, pending);
  void pending.catch(() => { if (cache.get(url) === pending) cache.delete(url); });
  return pending;
}
