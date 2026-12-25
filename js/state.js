// Ordered feature initialization (classic scripts; shared lexical state).
const _SS_DATA = window.SukaphaDataLoader.getAll();

const PAPERS = _SS_DATA.apscMains;

const ALL_YEARS = _SS_DATA.prelimsTaxonomy.ALL_YEARS;

const PRELIMS_TOPICS = _SS_DATA.prelimsTaxonomy.PRELIMS_TOPICS;

const PRELIMS_MICROTOPICS = _SS_DATA.prelimsTaxonomy.PRELIMS_MICROTOPICS;

const PRELIMS_MCQS = _SS_DATA.prelims;

const PRELIMS_EXAMS = _SS_DATA.prelimsTaxonomy.PRELIMS_EXAMS;

const UPSC_PRELIMS_EXAMS = _SS_DATA.prelimsTaxonomy.UPSC_PRELIMS_EXAMS;

const CDS_PRELIMS_EXAMS = _SS_DATA.prelimsTaxonomy.CDS_PRELIMS_EXAMS;

const CAPF_PRELIMS_EXAMS = _SS_DATA.prelimsTaxonomy.CAPF_PRELIMS_EXAMS;

const NDA_PRELIMS_EXAMS = _SS_DATA.prelimsTaxonomy.NDA_PRELIMS_EXAMS;

const UPSC_MAINS_PYQS = _SS_DATA.upscMains;

// Per-subject globals (e.g. POLITY_TAXONOMY, POLITY_RECALL_BANK, POLITY_SOURCE_INDEX),
// generated from js/subject-registry.js.
const SUBJECT_RECALL = {}, SUBJECT_SOURCES = {};
SukaphaSubjects.list.forEach(({id}) => {
  const name = id.toUpperCase();
  SUBJECT_RECALL[id] = _SS_DATA.recallIndex[id];
  SUBJECT_SOURCES[id] = null;
  Object.defineProperty(window, name + "_TAXONOMY", {get: () => _SS_DATA[id + "Taxonomy"]});
  Object.defineProperty(window, name + "_RECALL_BANK", {get: () => SUBJECT_RECALL[id]});
  Object.defineProperty(window, name + "_SOURCE_INDEX", {get: () => SUBJECT_SOURCES[id]});
});

const STUDY_MATERIAL_AH_210 = _SS_DATA.assamHistory;

const STUDY_MATERIAL_AH_TAX = _SS_DATA.assamHistoryTaxonomy.STUDY_MATERIAL_AH_TAX;

const STUDY_MATERIAL_AH_AUDIT = _SS_DATA.assamHistoryTaxonomy.STUDY_MATERIAL_AH_AUDIT;

const POLITY_RECALL_STATE_KEY = SukaphaSubjects.byId.polity.storageKey;

const ECONOMY_RECALL_STATE_KEY = SukaphaSubjects.byId.economy.storageKey;

const GEOGRAPHY_RECALL_STATE_KEY = SukaphaSubjects.byId.geography.storageKey;

const HISTORY_RECALL_STATE_KEY = SukaphaSubjects.byId.history.storageKey;

let PRE_PER_PAGE = 25;

const UM_PER_PAGE = 50;

const PRE_QUIZ_KEY = "apsc_pre_quiz_attempts_v2";

let preQuizAttempts = {};

try { const _q = SukaphaStore.getItem(PRE_QUIZ_KEY); if (_q) preQuizAttempts = JSON.parse(_q); } catch (e) {}

const STORAGE_KEY = "apsc_mains_master_tracker_v1";

const THEMES = [
      {
        id: "climate-disaster",
        name: "Climate Change & Disasters",
        color: "bg-rose-50 text-rose-800 border-rose-200",
        desc: "Floods, earthquakes, extreme weather, climate resilience, SAPCC & net zero across all 4 papers.",
        keywords: ["climate", "flood", "earthquake", "disaster", "extreme weather", "net zero", "carbon", "sapcc", "erosion", "resilience"]
      },
      {
        id: "women-gender",
        name: "Women & Gender",
        color: "bg-fuchsia-50 text-fuchsia-800 border-fuchsia-200",
        desc: "Women empowerment, freedom struggle, feminization of poverty, reservation, NCRB & SHGs.",
        keywords: ["women", "woman", "gender", "girl", "beti", "lakhpati", "mahila", "feminization", "microfinance", "kanaklata"]
      },
      {
        id: "biodiversity-env",
        name: "Biodiversity & Forests",
        color: "bg-emerald-50 text-emerald-800 border-emerald-200",
        desc: "Forest conservation, ESZs, human-wildlife conflict, traditional knowledge, EIA & solid waste.",
        keywords: ["biodiversity", "bio-diversity", "forest", "wildlife", "eco-sensitive", "cheetah", "exotic", "wetland", "solid waste", "eia", "green credit"]
      },
      {
        id: "assam-ne-tribal",
        name: "Assam, NE & Tribal Issues",
        color: "bg-amber-50 text-amber-800 border-amber-200",
        desc: "Sixth Schedule, autonomous councils, tribal land/heritage, borders, ethnic conflict & integration.",
        keywords: ["sixth schedule", "tribal", "hill tribe", "hill district", "autonomous", "delimitation", "myanmar", "insurgent", "militant", "tea garden", "tea estate", "gaon pradhan", "co-district"]
      },
      {
        id: "economy-agri-ind",
        name: "Agriculture, Tea & Industry",
        color: "bg-sky-50 text-sky-800 border-sky-200",
        desc: "Organic farming, MSP/PDS, food security, MSMEs, startups, semiconductor, UNNATI & FDI.",
        keywords: ["agriculture", "organic", "paddy", "cropping", "msp", "pds", "food security", "tea", "msme", "startup", "semiconductor", "unnati", "fdi", "industrial"]
      },
      {
        id: "connectivity-ir",
        name: "Connectivity & Act East / IR",
        color: "bg-indigo-50 text-indigo-800 border-indigo-200",
        desc: "Bharatmala, Sagarmala, Assam Mala, Sittwe/Chittagong ports, BIMSTEC, Quad & neighbours.",
        keywords: ["bharatmala", "sagarmala", "assam mala", "act east", "sittwe", "chittagong", "bimstec", "quad", "brics", "bhutan", "bangladesh", "nepal", "pakistan", "corridor", "bridges"]
      },
      {
        id: "governance-digital-ai",
        name: "Digital Gov, AI & Civil Services",
        color: "bg-violet-50 text-violet-800 border-violet-200",
        desc: "AI, Mission Karmayogi, e-governance, UPI, Digital India, cyber security, deepfakes & social media.",
        keywords: ["artificial intelligence", "ai ", "mission karmayogi", "e-governance", "digital india", "upi", "aadhaar", "cyber", "deepfake", "social media", "civil service", "bureaucracy", "rti"]
      },
      {
        id: "sdgs-poverty-edu",
        name: "SDGs, Poverty & Education",
        color: "bg-teal-50 text-teal-800 border-teal-200",
        desc: "SDGs, NEP 2020, skill development, unemployment, Amartya Sen, smart cities & inclusive growth.",
        keywords: ["sdg", "sustainable development", "nep 2020", "kothari", "education", "unemployment", "poverty", "inclusive growth", "smart city", "smart cities", "human development"]
      },
      {
        id: "history-culture",
        name: "Assam History, Culture & Reform",
        color: "bg-orange-50 text-orange-800 border-orange-200",
        desc: "Bhakti/Neo-Vaishnavism, Namghar, socio-religious reforms, freedom movement, literature & GI tags.",
        keywords: ["bhakti", "vaishnav", "namghar", "naamghar", "brahmo", "renaissance", "freedom movement", "freedom struggle", "yandabo", "ahom", "gi tag", "bihu", "sattriya", "buranji", "jnanpith"]
      },
      {
        id: "constitution-fed",
        name: "Constitution, Federalism & Finance",
        color: "bg-slate-100 text-slate-800 border-slate-300",
        desc: "Basic structure, Finance Commission, devolution, Governor, writs, PRIs & RPA 1951.",
        keywords: ["basic structure", "finance commission", "devolution", "federal", "governor", "writ", "article 249", "article 32", "representation of the people", "panchayat", "fiscal deficit", "budget"]
      }
    ];

const ALL_TOPICS = PAPERS.flatMap(p => p.topics.map(t => ({ ...t, paperLabel: p.label, paperShort: p.short })));

const ALL_PYQS = [
      ...PRELIMS_MCQS.map(m => ({
        year: m.year, qno: "Q" + m.qnum, marks: "MCQ", text: m.stem,
        topicId: "pre-" + m.topic, topicNum: m.topic, topicTitle: m.topicFull,
        paper: "prelims", paperLabel: "Prelims GS-I",
        options: m.options, answer: m.answer, assam: m.assam, id: m.id, qaStatus: m.qaStatus, qaReason: m.qaReason
      })),
      ...ALL_TOPICS.flatMap(t => t.pyqs.map(q => ({ ...q, topicId: t.id, topicNum: t.num, topicTitle: t.title, paper: t.paper, paperLabel: t.paperLabel })))
    ];

const TOPIC_THEMES_MAP = {};

ALL_TOPICS.forEach(t => { TOPIC_THEMES_MAP[t.id] = getTopicThemes(t); });

let state = loadState();

let currentView = "dashboard";

let activeThemeId = THEMES[0].id;

let openNoteIds = new Set();

let paperChart = null;

let priorityChart = null;

let lastApscMainsPaper = "gs1";

const recallLoads = new Map();
async function ensureRecallSubject(subject) {
  if (!recallLoads.has(subject)) {
    const task=Promise.all([SukaphaDataLoader.loadDataset(subject+"Recall"),SukaphaDataLoader.loadDataset(subject+"Sources")]).then(([bank,sources])=>{
    SUBJECT_RECALL[subject]=bank; SUBJECT_SOURCES[subject]=sources;
    }).catch(e=>{recallLoads.delete(subject);throw e;});
    recallLoads.set(subject,task);
    showToast("Loading recall material…");
  }
  return recallLoads.get(subject);
}
async function loadRecallForReader(subject) {
  try {await ensureRecallSubject(subject);return true;}
  catch(e){console.error(e);showToast("Recall material could not be loaded. Please try again.");return false;}
}
