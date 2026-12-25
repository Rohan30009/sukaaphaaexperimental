// Hoisted feature functions; no initialization side effects.
function defaultTrackerMeta() {
      return {
        version: 1,
        migratedPreQuiz: false,
        collections: {},        // { [qid]: { revise?: bool, critical?: bool, wrong?: bool } }
        attemptHistory: {},     // { [qid]: [ { ts, picked, correct, source } ] }
        lastAttempted: {},      // { [qid]: { ts, picked, correct, source } }
        revisionHistory: {},    // { [qid]: [ { ts, action } ] }
        questionNotes: {},      // { [qid]: { text, updatedAt } }
        quickNotes: "",
        quickNotesUpdatedAt: null,
      };
    }

function loadTrackerMeta() {
      try {
        const raw = SukaphaStore.getItem(TRACKER_META_KEY);
        if (raw) {
          const obj = JSON.parse(raw);
          if (obj && typeof obj === "object") {
            return {
              ...defaultTrackerMeta(),
              ...obj,
              collections: obj.collections && typeof obj.collections === "object" ? obj.collections : {},
              attemptHistory: obj.attemptHistory && typeof obj.attemptHistory === "object" ? obj.attemptHistory : {},
              lastAttempted: obj.lastAttempted && typeof obj.lastAttempted === "object" ? obj.lastAttempted : {},
              revisionHistory: obj.revisionHistory && typeof obj.revisionHistory === "object" ? obj.revisionHistory : {},
              questionNotes: obj.questionNotes && typeof obj.questionNotes === "object" ? obj.questionNotes : {},
            };
          }
        }
      } catch (e) {}
      return defaultTrackerMeta();
    }

function saveTrackerMeta() {
      try {
        safeSetStorage(TRACKER_META_KEY, JSON.stringify(trackerMeta));
      } catch (e) {}
    }

function restoreTrackerMeta(incoming) {
      if (!incoming || typeof incoming !== "object") return;
      trackerMeta = {
        ...defaultTrackerMeta(),
        ...incoming,
        collections: incoming.collections || {},
        attemptHistory: incoming.attemptHistory || {},
        lastAttempted: incoming.lastAttempted || {},
        revisionHistory: incoming.revisionHistory || {},
        questionNotes: incoming.questionNotes || {},
      };
      saveTrackerMeta();
      if (npOpen) renderNotepadEditor();
    }

function migrateExistingAttemptsToMeta() {
      if (trackerMeta.migratedPreQuiz) return;
      const nowIso = new Date().toISOString();
      const attempts = window.SukaphaStateAccess.getPreQuizAttemptsSnapshot();
      if (typeof attempts === "object" && attempts) {
        Object.keys(attempts).forEach(qid => {
          const att = attempts[qid];
          if (!att) return;
          const m = MCQ_BY_ID.get(qid);
          if (!m) return;
          const wrongs = Array.isArray(att.wrongs) ? att.wrongs : [];
          if (wrongs.length > 0) {
            if (!trackerMeta.attemptHistory[qid]) trackerMeta.attemptHistory[qid] = [];
            wrongs.forEach(w => {
              trackerMeta.attemptHistory[qid].push({ ts: nowIso, picked: w, correct: false, source: "prelims_migrated" });
            });
            ensureCollectionEntry(qid).wrong = true;
          }
          if (att.solved) {
            if (!trackerMeta.attemptHistory[qid]) trackerMeta.attemptHistory[qid] = [];
            trackerMeta.attemptHistory[qid].push({ ts: nowIso, picked: m.answer, correct: true, source: "prelims_migrated" });
            trackerMeta.lastAttempted[qid] = { ts: nowIso, picked: m.answer, correct: true, source: "prelims_migrated" };
          } else if (wrongs.length > 0) {
            trackerMeta.lastAttempted[qid] = { ts: nowIso, picked: wrongs[wrongs.length - 1], correct: false, source: "prelims_migrated" };
          }
        });
      }
      trackerMeta.migratedPreQuiz = true;
      saveTrackerMeta();
    }

function ensureCollectionEntry(qid) {
      if (!trackerMeta.collections[qid]) {
        trackerMeta.collections[qid] = { revise: false, critical: false, wrong: false };
      }
      return trackerMeta.collections[qid];
    }

function isInCollection(qid, colKey) {
      const c = trackerMeta.collections[qid];
      return Boolean(c && c[colKey]);
    }

function getQuestionCollections(qid) {
      const c = trackerMeta.collections[qid];
      if (!c) return [];
      const out = [];
      if (c.revise) out.push("revise");
      if (c.critical) out.push("critical");
      if (c.wrong) out.push("wrong");
      return out;
    }

function setCollectionMembership(qid, colKey, val, skipRender) {
      if (!["revise", "critical", "wrong"].includes(colKey)) return;
      const entry = ensureCollectionEntry(qid);
      entry[colKey] = Boolean(val);
      if (!trackerMeta.revisionHistory[qid]) trackerMeta.revisionHistory[qid] = [];
      trackerMeta.revisionHistory[qid].push({
        ts: new Date().toISOString(),
        action: `${val ? "added" : "removed"}:${colKey}`,
      });
      saveTrackerMeta();
      if (!skipRender) {
        if (window.SukaphaStateAccess.getCurrentView() === "prelims") renderPrelimsView();
        else if (window.SukaphaStateAccess.getCurrentView() === "revision-bank") renderRevisionBankView();
      }
    }

function recordCanonicalAttempt(qid, picked, isCorrect, source) {
      const ts = new Date().toISOString();
      if (!trackerMeta.attemptHistory[qid]) trackerMeta.attemptHistory[qid] = [];
      trackerMeta.attemptHistory[qid].push({ ts, picked, correct: Boolean(isCorrect), source: source || "prelims" });
      trackerMeta.lastAttempted[qid] = { ts, picked, correct: Boolean(isCorrect), source: source || "prelims" };
      // Automatically add incorrectly answered questions to Wrong (NEVER auto-remove from Critical)
      if (!isCorrect) {
        ensureCollectionEntry(qid).wrong = true;
      }
      saveTrackerMeta();
      if (typeof window.recordUnifiedRecallAttempt === "function") window.recordUnifiedRecallAttempt(qid, Boolean(isCorrect));
      else if (typeof window.recordPolityAttemptFromCanonical === "function") {
        window.recordPolityAttemptFromCanonical(qid, isCorrect);
      }
    }

function getLastAttemptInfo(qid) {
      if (trackerMeta.lastAttempted[qid]) return trackerMeta.lastAttempted[qid];
      const att = window.SukaphaStateAccess.getPreQuizAttemptsSnapshot()[qid];
      if (att) {
        if (att.solved) return { correct: true, picked: att.picked, source: "prelims" };
        if (att.wrongs && att.wrongs.length) return { correct: false, picked: att.wrongs[att.wrongs.length - 1], source: "prelims" };
      }
      return null;
    }

function getRecallBadgeHtml(qid) {
      const info = getLastAttemptInfo(qid);
      if (!info) return '<span class="text-[11.5px] font-medium text-[#7c8f8c]">Not attempted</span>';
      if (info.correct) return '<span class="text-[11.5px] font-semibold text-[#2d6a56]">Correct</span>';
      return '<span class="text-[11.5px] font-semibold text-[#9c3434]">Incorrect</span>';
    }

function getCollectionPillsHtml(qid) {
      const cols = getQuestionCollections(qid);
      if (!cols.length) return "";
      return cols.map(k => `<span class="col-pill ${COLLECTION_META[k].pillCls}">${COLLECTION_META[k].label}</span>`).join(" ");
    }

function hasHistoricalWrong(qid) {
      const hist = trackerMeta.attemptHistory[qid];
      if (Array.isArray(hist) && hist.some(a => !a.correct)) return true;
      const att = window.SukaphaStateAccess.getPreQuizAttemptsSnapshot()[qid];
      return Boolean(att && att.wrongs && att.wrongs.length);
    }

function isCdsQ(m) {
      return Boolean(m.isCds || /\bCDS/i.test(m.exam || ""));
    }

function isCapfQ(m) {
      return Boolean(m.isCapf || /\bCAPF/i.test(m.exam || ""));
    }

function isNdaQ(m) {
      return Boolean(m.isNda || /\bNDA/i.test(m.exam || ""));
    }

function isUpscQbQ(m) {
      return Boolean(m.isUpsc || isCdsQ(m) || isCapfQ(m) || isNdaQ(m));
    }

function getQbPool(qbKey) {
      if (qbKey === "upsc_qb") return PRELIMS_MCQS.filter(isUpscQbQ);
      if (qbKey === "entire_qb") return PRELIMS_MCQS.filter(m => !m.assam);
      return PRELIMS_MCQS;
    }

function getSubTopicLabel(m) {
      if (m.topicSub && String(m.topicSub).trim()) {
        // Keep clean concise subtopic label (left side before em-dash if very long)
        const s = String(m.topicSub).trim();
        return s.split("—")[0].split("–")[0].trim();
      }
      if (typeof classifyPreSubTopic === "function") {
        return classifyPreSubTopic(m.topic, m);
      }
      return "General";
    }

function getSubjectMeta(key) {
      return PRE_SUBJECT_META.find(s => s.key === key) || { key, label: key, short: key };
    }
