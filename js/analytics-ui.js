// Ordered feature initialization (classic scripts; shared lexical state).
const QA_FREQ_META = {
      "very-frequent": { key: "very-frequent", label: "Very frequent", shortLabel: "Very frequent", cls: "qa-freq-very-frequent", rank: 4, rule: "≥25%" },
      "frequent":      { key: "frequent",      label: "Frequent",      shortLabel: "Frequent",      cls: "qa-freq-frequent",      rank: 3, rule: "10–24.9%" },
      "occasional":    { key: "occasional",    label: "Occasional",    shortLabel: "Occasional",    cls: "qa-freq-occasional",    rank: 2, rule: "5–9.9%" },
      "rare":          { key: "rare",          label: "Rare",          shortLabel: "Rare",          cls: "qa-freq-rare",          rank: 1, rule: "<5%" },
      "insufficient":  { key: "insufficient",  label: "Insufficient data", shortLabel: "Insuff. data", cls: "qa-freq-insufficient", rank: 0, rule: "<10 papers" },
    };

const QA_SUBJECT_LABELS = {
      i: "Current Affairs",
      ii: "History & Indian National Movement",
      iii: "Geography",
      iv: "Polity & Governance",
      v: "Economy & Social Development",
      vi: "Environment",
      vii: "General Science & Technology",
    };

let qaState = {
      qb: "all_qb",       // "all_qb" | "apsc_qb" | "upsc_qb"
      examSource: "all",  // "all" | "group:upsc" | "group:cds" | "group:capf" | "group:cce" | "group:allied" | "exam:..."
      yearRange: "all",   // "all" | "2020-2026" | ... | "2025"
      freqFilter: "all",
      subject: "iv",      // default Polity like mockup (or "all")
      mode: "hierarchy",  // "hierarchy" | "microtopics"
      expandedTopics: new Set(["Parliament"]),
    };

const _freqCache = new Map();

let _fqTipEl = null;

document.addEventListener("mouseover", e => {
      const btn = e.target.closest("[data-fq-tip]");
      if (btn) showFqTooltip(btn);
    });

document.addEventListener("mouseout", e => {
      if (e.target.closest("[data-fq-tip]")) hideFqTooltip();
    });

document.addEventListener("click", e => {
      const btn = e.target.closest("[data-fq-tip]");
      if (btn) {
        e.stopPropagation();
        if (_fqTipEl && _fqTipEl.style.display === "block" && btn.classList.contains("is-open")) {
          btn.classList.remove("is-open");
          hideFqTooltip();
        } else {
          document.querySelectorAll(".fq-chip.is-open").forEach(x => x.classList.remove("is-open"));
          btn.classList.add("is-open");
          showFqTooltip(btn);
        }
      } else {
        document.querySelectorAll(".fq-chip.is-open").forEach(x => x.classList.remove("is-open"));
        hideFqTooltip();
      }
    });

const _origGetPrelimsFilteredSet = typeof getPrelimsFilteredSet === "function" ? getPrelimsFilteredSet : null;

if (_origGetPrelimsFilteredSet) {
      getPrelimsFilteredSet = function() {
        let list = _origGetPrelimsFilteredSet.apply(this, arguments);
        // Handle all_qb properly
        const qbVal = document.getElementById("preQbSelect")?.value || "all_qb";
        if (qbVal === "all_qb" && window._qaActiveStdTopicFilter) {
          // stdTopic filter only
        }
        if (window._qaActiveStdTopicFilter) {
          list = list.filter(m => m.stdTopic === window._qaActiveStdTopicFilter);
        }
        const fFreq = document.getElementById("preFilterFrequency")?.value || "all";
        const fSort = document.getElementById("preSortBy")?.value || "default";
        if (fFreq !== "all" || fSort === "freq_desc" || fSort === "freq_asc") {
          const stats = computeFrequencyStats(getActivePrelimsFreqScope());
          if (fFreq !== "all") {
            list = list.filter(m => getQuestionFreqStat(m, stats).band === fFreq);
          }
          if (fSort === "freq_desc") {
            list = list.slice().sort((a, b) => {
              const fa = getQuestionFreqStat(a, stats), fb = getQuestionFreqStat(b, stats);
              return (fb.pct - fa.pct) || (fb.qCount - fa.qCount);
            });
          } else if (fSort === "freq_asc") {
            list = list.slice().sort((a, b) => {
              const fa = getQuestionFreqStat(a, stats), fb = getQuestionFreqStat(b, stats);
              return (fa.pct - fb.pct) || (fa.qCount - fb.qCount);
            });
          }
        }
        if (fSort === "recycled") list = SukaphaRecycle.order(list, PRELIMS_MCQS, SukaphaRecycle.getState().seed);
        return list;
      };
    }

document.getElementById("btnOpenQuestionAnalytics")?.addEventListener("click", () => {
      const qbSel = document.getElementById("preQbSelect");
      if (qbSel && (qbSel.value === "all_qb" || qbSel.value === "apsc_qb" || qbSel.value === "upsc_qb")) {
        qaState.qb = qbSel.value;
      }
      switchView("question-analytics");
    });

document.getElementById("btnBackToQuestionBank")?.addEventListener("click", () => {
      switchView("prelims");
    });

document.getElementById("qaQbSelect")?.addEventListener("change", e => { qaState.qb = e.target.value; renderQuestionAnalyticsView(); });

document.getElementById("qaExamSource")?.addEventListener("change", e => { qaState.examSource = e.target.value; renderQuestionAnalyticsView(); });

document.getElementById("qaYearRange")?.addEventListener("change", e => { qaState.yearRange = e.target.value; renderQuestionAnalyticsView(); });

document.getElementById("qaFreqFilter")?.addEventListener("change", e => { qaState.freqFilter = e.target.value; renderQuestionAnalyticsView(); });

document.getElementById("btnQaModeHierarchy")?.addEventListener("click", () => { qaState.mode = "hierarchy"; renderQuestionAnalyticsView(); });

document.getElementById("btnQaModeMicro")?.addEventListener("click", () => { qaState.mode = "microtopics"; renderQuestionAnalyticsView(); });

document.getElementById("preFilterFrequency")?.addEventListener("change", () => { prePage = 1; renderPrelimsView(); });

const recycleSort = document.getElementById("preSortBy");

if (recycleSort) recycleSort.value = SukaphaRecycle.getState().mode;

recycleSort?.addEventListener("change", () => {
      try { SukaphaRecycle.setMode(recycleSort.value); } catch (_) {}
      prePage = 1; preFocusIdx = 0; renderPrelimsView();
    });

document.getElementById("btnPreRecycle")?.addEventListener("click", () => {
      try { SukaphaRecycle.recycle(); } catch (_) { showToast("Could not save recycled order."); return; }
      if (recycleSort) recycleSort.value = "recycled";
      prePage = 1; preFocusIdx = 0; renderPrelimsView();
      showToast("Questions recycled successfully.");
    });

document.getElementById("btnPreClear")?.addEventListener("click", () => {
      window._qaActiveStdTopicFilter = "";
      const f = document.getElementById("preFilterFrequency"); if (f) f.value = "all";
      // Keep chosen ordering across filter changes.
    });

