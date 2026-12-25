// Ordered feature initialization (classic scripts; shared lexical state).
let rbQb = "apsc_qb";

let rbActiveCollection = null;

let rbSubject = "all";

let rbSearch = "";

let rbTopicFilter = "all";

let rbSourceFilter = "all";

let rbStatusFilter = "all";

let rbPage = 1;

const RB_PER_PAGE = 12;

let npOpen = false;

let npMode = "quick";

let npActiveQid = null;

document.getElementById("btnToggleNotepad")?.addEventListener("click", () => {
      if (npOpen) closeNotepadDrawer();
      else openNotepadDrawer();
    });

document.getElementById("btnCloseNotepad")?.addEventListener("click", closeNotepadDrawer);

document.getElementById("btnNpModeQuick")?.addEventListener("click", () => { npMode = "quick"; renderNotepadEditor(); });

document.getElementById("btnNpModeQuestion")?.addEventListener("click", () => { npMode = "question"; renderNotepadEditor(); });

document.getElementById("npEditorTextarea")?.addEventListener("input", e => {
      const val = e.target.value;
      const now = new Date().toISOString();
      if (npMode === "quick") {
        trackerMeta.quickNotes = val;
        trackerMeta.quickNotesUpdatedAt = now;
      } else if (npActiveQid) {
        if (val.trim()) {
          trackerMeta.questionNotes[npActiveQid] = { text: val, updatedAt: now };
        } else {
          delete trackerMeta.questionNotes[npActiveQid];
        }
      }
      saveTrackerMeta();
      document.getElementById("npSaveStatus").textContent = "Saved automatically";
      document.getElementById("npCharCount").textContent = `${val.length} chars`;
    });

document.getElementById("btnNpClear")?.addEventListener("click", () => {
      const ta = document.getElementById("npEditorTextarea");
      if (!ta || ta.disabled) return;
      if (npMode === "quick") {
        trackerMeta.quickNotes = "";
        trackerMeta.quickNotesUpdatedAt = new Date().toISOString();
      } else if (npActiveQid) {
        delete trackerMeta.questionNotes[npActiveQid];
      }
      saveTrackerMeta();
      renderNotepadEditor();
      if (currentView === "prelims") renderPrelimsView();
      showToast("Note cleared.");
    });

document.getElementById("btnNpCopy")?.addEventListener("click", () => {
      const ta = document.getElementById("npEditorTextarea");
      if (!ta || !ta.value) { showToast("Nothing to copy."); return; }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(ta.value).then(() => showToast("Note copied to clipboard.")).catch(() => {
          ta.select(); document.execCommand("copy"); showToast("Note copied.");
        });
      } else {
        ta.select(); document.execCommand("copy"); showToast("Note copied.");
      }
    });

document.getElementById("preQbSelect")?.addEventListener("change", e => {
      preQb = e.target.value;
      prePage = 1;
      preFocusIdx = 0;
      renderPrelimsView();
    });

document.getElementById("rbQbSelect")?.addEventListener("change", e => {
      rbQb = e.target.value;
      rbPage = 1;
      renderRevisionBankView();
    });

document.getElementById("btnPreViewFocus")?.addEventListener("click", () => {
      preViewMode = "focus";
      preFocusIdx = 0;
      renderPrelimsView();
    });

document.getElementById("btnPreViewList")?.addEventListener("click", () => {
      preViewMode = "list";
      renderPrelimsView();
    });

document.getElementById("btnTogglePreFilters")?.addEventListener("click", () => {
      document.getElementById("preFiltersPanel")?.classList.toggle("hidden");
    });

document.getElementById("btnTogglePreSidebar")?.addEventListener("click", () => {
      document.getElementById("preSidebar")?.classList.toggle("is-collapsed-mobile");
    });

document.getElementById("btnExitCollectionPractice")?.addEventListener("click", () => {
      prePracticeCollection = null;
      prePage = 1; preFocusIdx = 0;
      renderPrelimsView();
    });

document.getElementById("btnBackToRbFromPractice")?.addEventListener("click", () => {
      const col = prePracticeCollection;
      prePracticeCollection = null;
      rbActiveCollection = col;
      switchView("revision-bank");
    });

["preSearch", "preFilterTopic", "preFilterYear", "preFilterExamYear", "preFilterAssam", "preFilterStatus", "preFilterCollection"].forEach(id => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener(el.tagName === "INPUT" ? "input" : "change", () => {
        if (id === "preFilterTopic") {
          preSubject = el.value;
          preSubtopic = "all";
        }
        prePage = 1;
        preFocusIdx = 0;
        renderPrelimsView();
      });
    });

document.getElementById("btnPreClear")?.addEventListener("click", () => {
      preSubject = "all";
      preSubtopic = "all";
      prePracticeCollection = null;
      ["preSearch"].forEach(id => { const el = document.getElementById(id); if (el) el.value = ""; });
      ["preFilterTopic", "preFilterMicrotopic", "preFilterYear", "preFilterExamYear", "preFilterAssam", "preFilterStatus", "preFilterCollection"].forEach(id => {
        const el = document.getElementById(id); if (el) el.value = "all";
      });
      if (typeof closeMicrotopicDropdown === "function") closeMicrotopicDropdown();
      prePage = 1;
      preFocusIdx = 0;
      renderPrelimsView();
    });

document.getElementById("preShowAllAnswers")?.addEventListener("change", e => {
      preShowAnswers = e.target.checked;
      renderPrelimsView();
    });

const preResetAnswersModal = document.getElementById("preResetAnswersModal");

document.getElementById("btnPreResetAnswers")?.addEventListener("click", openPreResetAnswersModal);

document.getElementById("btnPreResetQuiz")?.addEventListener("click", openPreResetAnswersModal);

document.getElementById("btnCancelPreResetAnswers")?.addEventListener("click", closePreResetAnswersModal);

document.getElementById("btnConfirmPreResetAnswers")?.addEventListener("click", () => {
      closePreResetAnswersModal();
      resetPrelimsPracticeAnswers();
    });

preResetAnswersModal?.addEventListener("click", e => {
      if (e.target === preResetAnswersModal) closePreResetAnswersModal();
    });

document.addEventListener("keydown", e => {
      if (e.key === "Escape" && preResetAnswersModal && !preResetAnswersModal.classList.contains("hidden")) {
        closePreResetAnswersModal();
      }
    });

document.addEventListener("keydown", e => {
      if (currentView !== "prelims" || preViewMode !== "focus") return;
      const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : "";
      if (["input", "textarea", "select"].includes(tag)) return;
      if (e.key === "ArrowLeft" && preFocusIdx > 0) {
        preFocusIdx--;
        renderPrelimsView();
      } else if (e.key === "ArrowRight" && preFocusIdx < preLastFiltered.length - 1) {
        preFocusIdx++;
        renderPrelimsView();
      }
    });

migrateExistingAttemptsToMeta();

(function wireMicrotopicUI() {
      const mSel = document.getElementById("preFilterMicrotopic");
      const tSel = document.getElementById("preFilterTopic");
      if (mSel) {
        mSel.addEventListener("change", () => { prePage = 1; renderPrelimsView(); });
      }
      if (tSel) {
        tSel.addEventListener("change", () => {
          if (typeof preSubject !== "undefined") preSubject = tSel.value;
          if (typeof preSubtopic !== "undefined") preSubtopic = "all";
          if (mSel) mSel.value = "all";
          prePage = 1;
          renderPrelimsView();
        });
      }
      const clr = document.getElementById("preClearFilters");
      if (clr) {
        clr.addEventListener("click", () => {
          if (mSel) mSel.value = "all";
        });
      }
      document.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-card-micro]");
        if (!btn) return;
        const tp = btn.dataset.cardTopic;
        const mt = btn.dataset.cardMicro;
        if (tSel && tp) tSel.value = tp;
        populateMicrotopicSelect();
        if (mSel && mt) mSel.value = mt;
        prePage = 1;
        renderPrelimsView();
        const fp = document.getElementById("preFiltersPanel");
        if (fp) fp.classList.remove("hidden");
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    })();
