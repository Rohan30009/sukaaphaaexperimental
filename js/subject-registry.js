// The only list of academic subjects. Load before store.js.
// scripts/*.py parse the block between the markers, so it must stay strict JSON.
(function (g) {
  "use strict";
  const list = /*REGISTRY-START*/[
  {
   "id": "polity",
   "code": "POL",
   "topic": "iv",
   "name": "Polity & Governance",
   "fieldPrefix": "polity",
   "modulePrefix": "POL-M",
   "storageKey": "sukapha_polity_recall_v1",
   "recall": "data/recall/polity.json",
   "sources": "data/sources/polity.json",
   "taxonomy": "data/taxonomy/polity.json",
   "flashcards": "data/flashcards/polity.json",
   "questionMappings": "data/flashcards/polity-question-mappings.json",
   "relationships": "data/flashcards/polity-relationships.json"
  },
  {
   "id": "economy",
   "code": "ECO",
   "topic": "v",
   "name": "Economics and Social Development",
   "fieldPrefix": "economy",
   "modulePrefix": "ECO-M",
   "storageKey": "sukapha_economy_recall_v1",
   "recall": "data/recall/economy.json",
   "sources": "data/sources/economy.json",
   "taxonomy": "data/taxonomy/economy.json",
   "flashcards": "data/flashcards/economy.json",
   "questionMappings": "data/flashcards/economy-question-mappings.json",
   "relationships": "data/flashcards/economy-relationships.json"
  },
  {
   "id": "geography",
   "code": "GEO",
   "topic": "iii",
   "name": "Geography",
   "fieldPrefix": "geography",
   "modulePrefix": "GEO-M",
   "storageKey": "sukapha_geography_recall_v1",
   "recall": "data/recall/geography.json",
   "sources": "data/sources/geography.json",
   "taxonomy": "data/taxonomy/geography.json",
   "flashcards": "data/flashcards/geography.json",
   "questionMappings": "data/flashcards/geography-question-mappings.json",
   "relationships": "data/flashcards/geography-relationships.json"
  },
  {
   "id": "environment",
   "code": "ENV",
   "topic": "vi",
   "name": "Environment",
   "fieldPrefix": "environment",
   "modulePrefix": "ENV-M",
   "storageKey": "sukapha_env_recall_progress_v1",
   "recall": "data/recall/environment.json",
   "sources": "data/sources/environment.json",
   "taxonomy": "data/taxonomy/environment.json",
   "flashcards": "data/flashcards/environment.json",
   "questionMappings": "data/flashcards/environment-question-mappings.json",
   "relationships": "data/flashcards/environment-relationships.json"
  },
  {
   "id": "science",
   "code": "SCI",
   "topic": "vii",
   "name": "General Science",
   "fieldPrefix": "science",
   "modulePrefix": "SCI-M",
   "storageKey": "sukapha_sci_recall_progress_v1",
   "recall": "data/recall/science.json",
   "sources": "data/sources/science.json",
   "taxonomy": "data/taxonomy/science.json",
   "flashcards": "data/flashcards/science.json",
   "questionMappings": "data/flashcards/science-question-mappings.json",
   "relationships": "data/flashcards/science-relationships.json"
  },
  {
   "id": "history",
   "code": "HIS",
   "topic": "ii",
   "name": "History & Culture",
   "fieldPrefix": "history",
   "modulePrefix": "HIS-M",
   "storageKey": "sukapha_hist_recall_progress_v1",
   "recall": "data/recall/history.json",
   "sources": "data/sources/history.json",
   "taxonomy": "data/taxonomy/history.json",
   "flashcards": "data/flashcards/history.json",
   "questionMappings": "data/flashcards/history-question-mappings.json",
   "relationships": "data/flashcards/history-relationships.json"
  },
  {
   "id": "current",
   "code": "CA",
   "topic": "i",
   "name": "Current Affairs",
   "fieldPrefix": "current",
   "modulePrefix": "CA-M",
   "storageKey": "sukapha_ca_recall_progress_v1",
   "recall": "data/recall/current.json",
   "sources": "data/sources/current.json",
   "taxonomy": "data/taxonomy/current.json",
   "flashcards": "data/flashcards/current.json",
   "questionMappings": "data/flashcards/current-question-mappings.json",
   "relationships": "data/flashcards/current-relationships.json"
  },
  {
   "id": "aptitude",
   "code": "APT",
   "topic": "viii",
   "name": "Aptitude & Reasoning",
   "fieldPrefix": "aptitude",
   "modulePrefix": "APT-M",
   "storageKey": "sukapha_apt_recall_progress_v1",
   "recall": "data/recall/aptitude.json",
   "sources": "data/sources/aptitude.json",
   "taxonomy": "data/taxonomy/aptitude.json",
   "flashcards": "data/flashcards/aptitude.json",
   "questionMappings": "data/flashcards/aptitude-question-mappings.json",
   "relationships": "data/flashcards/aptitude-relationships.json"
  }
  ]/*REGISTRY-END*/;
  list.forEach(Object.freeze);
  g.SukaphaSubjects = Object.freeze({
    list: Object.freeze(list),
    byId: Object.freeze(Object.fromEntries(list.map(s => [s.id, s])))
  });
})(typeof window !== "undefined" ? window : globalThis);
