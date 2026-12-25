// Ordered feature initialization (classic scripts; shared lexical state).
let selectedPrePanelKey = "iv";

const PRE_PANEL_SUBJECTS = [
      { key: "iv",    label: "Indian Polity",          filterTopic: "iv",  assamOnly: false },
      { key: "v",     label: "Economy",                filterTopic: "v",   assamOnly: false },
      { key: "ii",    label: "History & Culture",      filterTopic: "ii",  assamOnly: false },
      { key: "iii",   label: "Geography",              filterTopic: "iii", assamOnly: false },
      { key: "vi",    label: "Environment & Ecology",  filterTopic: "vi",  assamOnly: false },
      { key: "vii",   label: "Science & Technology",   filterTopic: "vii", assamOnly: false },
      { key: "i",     label: "Current Affairs",        filterTopic: "i",   assamOnly: false },
      { key: "assam", label: "Assam-specific GS",      filterTopic: "all", assamOnly: true  },
    ];

document.getElementById("btnExportJson").addEventListener("click", () => {
      let snapshot;
      try { snapshot = SukaphaStore.exportSnapshot(); } catch(e) { showToast("Storage backup failed. Check browser permissions."); return; }
      const payload = {
        ...state,
        __backupVersion: 4,
        __storageSnapshot: snapshot,
        __exportedAt: new Date().toISOString(),
        __trackerState: state,
        __prelimsQuizAttempts: (() => { try { return JSON.parse(SukaphaStore.getItem(PRE_QUIZ_KEY) || "{}"); } catch(e) { return {}; } })(),
        __dailyQuizState: loadDailyQuizState(),
        __dailyQuizHistory: loadDailyQuizHistory(),
        __mockHistoryLegacy: loadMockHistory(),
        __mockFullHistory: loadMockFullHistory(),
        __trackerMeta: (typeof trackerMeta !== "undefined" ? trackerMeta : null),
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = "APSC_UPSC_Master_Tracker_Backup.json";
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast("Complete backup JSON downloaded.");
    });

document.getElementById("inputImportJson").addEventListener("change", (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = SukaphaStore.parseBackup(reader.result);
          if (parsed.__backupVersion === 4) { SukaphaStore.restoreSnapshot(parsed.__storageSnapshot); window.location.reload(); return; }
          if (parsed.__backupVersion > 4) throw Error("Unsupported backup version");
          if (parsed && typeof parsed === "object") {
            if (parsed.__backupVersion >= 2 || parsed.__trackerState) {
              state = Object.assign({}, state, parsed.__trackerState || {});
              saveState();
              if (parsed.__prelimsQuizAttempts && typeof parsed.__prelimsQuizAttempts === "object") {
                safeSetStorage(PRE_QUIZ_KEY, JSON.stringify(parsed.__prelimsQuizAttempts));
                if (typeof preQuizAttempts === "object") {
                  Object.keys(preQuizAttempts).forEach(k => delete preQuizAttempts[k]);
                  Object.assign(preQuizAttempts, parsed.__prelimsQuizAttempts);
                }
              }
              if (parsed.__dailyQuizState && typeof parsed.__dailyQuizState === "object") {
                saveDailyQuizState(parsed.__dailyQuizState);
              }
              if (parsed.__dailyQuizHistory && typeof parsed.__dailyQuizHistory === "object") {
                saveDailyQuizHistory(parsed.__dailyQuizHistory);
              }
              if (Array.isArray(parsed.__mockHistoryLegacy)) {
                saveMockHistory(parsed.__mockHistoryLegacy);
              }
              if (Array.isArray(parsed.__mockFullHistory)) {
                saveMockFullHistory(parsed.__mockFullHistory);
              }
              if (parsed.__trackerMeta && typeof parsed.__trackerMeta === "object" && typeof restoreTrackerMeta === "function") {
                restoreTrackerMeta(parsed.__trackerMeta);
              }
            } else {
              // Legacy v1 backup compatibility: preserve all existing quiz/mock keys untouched
              state = Object.assign({}, state, parsed);
              saveState();
            }
            if (typeof updateDashboardPerfCards === "function") updateDashboardPerfCards();
            switchView(currentView);
            showToast("Progress and histories restored from backup.");
          }
        } catch (err) {
          showToast("Invalid backup JSON file.");
        }
      };
      reader.readAsText(file);
      e.target.value = "";
    });

document.getElementById("btnExportCsv").addEventListener("click", () => {
      const escCsv = v => `"${String(v ?? "").replace(/"/g, '""')}"`;
      const rows = [["Paper", "Topic No", "Topic", "Priority", "PYQ Count", "Studied", "Revised", "Notes", "PYQs (Verbatim)"].join(",")];
      ALL_TOPICS.forEach(t => {
        const st = state[t.id] || {};
        const pInfo = getPriority(t.paper, t.pyqs.length).label;
        const pyqStr = t.pyqs.map(q => `[${q.year} ${q.qno} ${q.marks}] ${q.text}`).join(" || ");
        rows.push([escCsv(t.paperLabel), escCsv(t.num), escCsv(t.title), escCsv(pInfo), escCsv(t.pyqs.length), escCsv(st.studied ? "YES" : "NO"), escCsv(st.revised ? "YES" : "NO"), escCsv(st.note || ""), escCsv(pyqStr)].join(","));
      });
      const blob = new Blob([rows.join("\n")], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = "APSC_Mains_All_Papers_Master_Tracker.csv";
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast("Master CSV exported (Mains + Prelims ready).");
    });

document.getElementById("btnPrint").addEventListener("click", () => window.print());

{ const _el = document.getElementById("btnViewAllThemesFromDash"); if (_el) _el.addEventListener("click", () => switchView("themes")); }

const resetModal = document.getElementById("resetModal");

document.getElementById("btnResetAll").addEventListener("click", () => resetModal.classList.remove("hidden"));

document.getElementById("btnCancelReset").addEventListener("click", () => resetModal.classList.add("hidden"));

document.getElementById("btnConfirmReset").addEventListener("click", () => {
      state = {};
      saveState();
      resetModal.classList.add("hidden");
      renderDashboard();
      showToast("All progress reset.");
    });
