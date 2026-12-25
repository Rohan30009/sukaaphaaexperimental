// Hoisted feature functions; no initialization side effects.
function getRbCollectionQuestions(colKey) {
      return getQbPool(rbQb).filter(m => isInCollection(m.id, colKey));
    }

function renderRevisionBankView() {
      const qbSel = document.getElementById("rbQbSelect");
      if (qbSel && qbSel.value !== rbQb) qbSel.value = rbQb;

      const ovEl = document.getElementById("rbOverviewContainer");
      const colEl = document.getElementById("rbCollectionContainer");

      if (!rbActiveCollection) {
        ovEl.classList.remove("hidden");
        colEl.classList.add("hidden");
        renderRbOverview(ovEl);
      } else {
        ovEl.classList.add("hidden");
        colEl.classList.remove("hidden");
        renderRbCollectionPage(colEl, rbActiveCollection);
      }
    }

function renderRbOverview(container) {
      const pool = getQbPool(rbQb);
      const counts = { revise: 0, critical: 0, wrong: 0 };
      const bySubj = {};
      PRE_SUBJECT_META.forEach(s => { bySubj[s.key] = { label: s.short, revise: 0, critical: 0, wrong: 0 }; });

      pool.forEach(m => {
        const c = trackerMeta.collections[m.id];
        if (!c) return;
        if (c.revise) { counts.revise++; if (bySubj[m.topic]) bySubj[m.topic].revise++; }
        if (c.critical) { counts.critical++; if (bySubj[m.topic]) bySubj[m.topic].critical++; }
        if (c.wrong) { counts.wrong++; if (bySubj[m.topic]) bySubj[m.topic].wrong++; }
      });

      const cardsHtml = ["revise", "critical", "wrong"].map(k => {
        const cm = COLLECTION_META[k];
        return `<button type="button" data-rb-open="${k}" class="rb-stat-card flex flex-col justify-between">
          <div class="flex items-center justify-between w-full">
            <span class="text-[14px] font-bold" style="color:${cm.numColor}">${cm.label}</span>
            <span class="text-[#7d918e] text-sm">→</span>
          </div>
          <div class="text-[36px] font-bold tracking-tight mt-2 leading-none" style="color:${cm.numColor}">${counts[k].toLocaleString()}</div>
          <div class="text-[12px] text-[#607371] mt-2">${esc(cm.desc)}</div>
        </button>`;
      }).join("");

      const previewHtml = ["revise", "critical", "wrong"].map(k => {
        const cm = COLLECTION_META[k];
        const qs = getRbCollectionQuestions(k).slice(0, 3);
        const rows = qs.length
          ? qs.map(m => `
            <button type="button" data-rb-jump-q="${esc(m.id)}" data-rb-jump-col="${k}" class="w-full text-left flex items-center justify-between gap-3 py-2.5 px-3 rounded-lg hover:bg-[#f6f9f8] border-t border-[#eef3f1] transition cursor-pointer">
              <div class="min-w-0">
                <div class="text-[13px] font-semibold text-[#1d2f30] truncate">${esc(m.stem.slice(0, 95))}${m.stem.length > 95 ? "…" : ""}</div>
                <div class="text-[11.5px] text-[#607371] mt-0.5">${esc(getSubjectMeta(m.topic).short)} · ${esc(getSubTopicLabel(m))} · ${esc(m.exam)}</div>
              </div>
              <span class="text-[#7d918e] shrink-0">→</span>
            </button>`).join("")
          : `<div class="py-4 px-3 text-[12.5px] text-[#7c8f8c] border-t border-[#eef3f1]">No questions in ${cm.label} yet. Use the + button next to any question to add it.</div>`;
        return `<div class="min-card p-4">
          <div class="flex items-center justify-between gap-2 pb-2.5">
            <span class="text-[15px] font-bold" style="color:${cm.numColor}">${cm.label}</span>
            <button type="button" data-rb-open="${k}" class="btn-outline-sage px-3 py-1 text-[12px]">Open collection</button>
          </div>
          ${rows}
        </div>`;
      }).join("");

      container.innerHTML = `
        <div class="grid grid-cols-1 md:grid-cols-3 gap-4">${cardsHtml}</div>
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <div class="lg:col-span-5 min-card p-5">
            <h2 class="text-[16px] font-bold text-[#1d2f30] mb-3">Subject-wise distribution</h2>
            <div class="overflow-x-auto">
              <table class="w-full text-[12.5px]">
                <thead>
                  <tr class="text-[11px] font-semibold text-[#607371] border-b border-[#e3eae8]">
                    <th class="text-left py-2 pr-2">Subject</th>
                    <th class="text-right py-2 px-2">Revise</th>
                    <th class="text-right py-2 px-2">Critical</th>
                    <th class="text-right py-2 pl-2">Wrong</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-[#eef3f1]">
                  ${PRE_SUBJECT_META.map(s => {
                    const row = bySubj[s.key];
                    return `<tr>
                      <td class="py-2.5 pr-2 font-medium text-[#1d2f30]">${esc(row.label)}</td>
                      <td class="py-2.5 px-2 text-right font-semibold tabular-nums text-[#2d5a51]">${row.revise}</td>
                      <td class="py-2.5 px-2 text-right font-semibold tabular-nums text-[#9a6400]">${row.critical}</td>
                      <td class="py-2.5 pl-2 text-right font-semibold tabular-nums text-[#a03535]">${row.wrong}</td>
                    </tr>`;
                  }).join("")}
                </tbody>
                <tfoot>
                  <tr class="border-t border-[#d5dfdc] font-bold text-[#1d2f30]">
                    <td class="pt-3 pr-2">Total</td>
                    <td class="pt-3 px-2 text-right tabular-nums">${counts.revise}</td>
                    <td class="pt-3 px-2 text-right tabular-nums">${counts.critical}</td>
                    <td class="pt-3 pl-2 text-right tabular-nums">${counts.wrong}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
            <div class="text-[11px] text-[#7a8f8c] mt-3">Questions can belong to multiple collections simultaneously.</div>
          </div>
          <div class="lg:col-span-7 space-y-3">${previewHtml}</div>
        </div>`;

      container.querySelectorAll("[data-rb-open]").forEach(btn => {
        btn.addEventListener("click", () => {
          rbActiveCollection = btn.getAttribute("data-rb-open");
          rbSubject = "all"; rbTopicFilter = "all"; rbSourceFilter = "all"; rbStatusFilter = "all"; rbSearch = ""; rbPage = 1;
          renderRevisionBankView();
        });
      });
      container.querySelectorAll("[data-rb-jump-q]").forEach(btn => {
        btn.addEventListener("click", () => {
          startPracticeFromCollection(btn.getAttribute("data-rb-jump-col"), btn.getAttribute("data-rb-jump-q"));
        });
      });
    }

function renderRbCollectionPage(container, colKey) {
      const cm = COLLECTION_META[colKey];
      const allCounts = {
        revise: getRbCollectionQuestions("revise").length,
        critical: getRbCollectionQuestions("critical").length,
        wrong: getRbCollectionQuestions("wrong").length,
      };
      const basePool = getRbCollectionQuestions(colKey);

      const subjCounts = {};
      PRE_SUBJECT_META.forEach(s => { subjCounts[s.key] = 0; });
      basePool.forEach(m => { subjCounts[m.topic] = (subjCounts[m.topic] || 0) + 1; });

      const q = rbSearch.trim().toLowerCase();
      const filtered = basePool.filter(m => {
        if (rbSubject !== "all" && m.topic !== rbSubject) return false;
        if (rbTopicFilter !== "all" && m.topic !== rbTopicFilter) return false;
        if (rbSourceFilter === "apsc" && isUpscQbQ(m)) return false;
        else if (rbSourceFilter === "upsc" && !m.isUpsc) return false;
        else if (rbSourceFilter === "cds" && !isCdsQ(m)) return false;
        else if (rbSourceFilter === "capf" && !isCapfQ(m)) return false;
        else if (rbSourceFilter === "nda" && !isNdaQ(m)) return false;
        const st = state[m.id] || {};
        const last = getLastAttemptInfo(m.id);
        if (rbStatusFilter === "studied" && !st.studied) return false;
        if (rbStatusFilter === "revised" && !st.revised) return false;
        if (rbStatusFilter === "pending" && st.studied) return false;
        if (rbStatusFilter === "incorrect" && !(last && !last.correct)) return false;
        if (rbStatusFilter === "correct" && !(last && last.correct)) return false;
        if (q) {
          const hay = (m.stem + " " + m.exam + " " + (m.topicFull || "") + " " + (m.topicSub || "")).toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });

      const totalPages = Math.max(1, Math.ceil(filtered.length / RB_PER_PAGE));
      if (rbPage > totalPages) rbPage = totalPages;
      const start = (rbPage - 1) * RB_PER_PAGE;
      const slice = filtered.slice(start, start + RB_PER_PAGE);

      const rowsHtml = slice.length ? slice.map(m => {
        const st = state[m.id] || {};
        return `<div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 px-4 py-3 border-t border-[#eef3f1] hover:bg-[#f8fbfa] transition">
          <div class="min-w-0 flex-1">
            <button type="button" data-rb-prac-q="${esc(m.id)}" class="text-left text-[13.5px] font-semibold text-[#1d2f30] hover:text-[#4e7069] leading-snug cursor-pointer">
              ${esc(m.stem.slice(0, 125))}${m.stem.length > 125 ? "…" : ""}
            </button>
            <span class="inline-block ml-2 align-middle">${typeof getFreqIndicatorHtml === "function" ? getFreqIndicatorHtml(m) : ""}</span>
            <div class="flex flex-wrap items-center gap-2 text-[11.5px] text-[#607371] mt-1">
              <span>${esc(getSubjectMeta(m.topic).short)} · ${esc(getSubTopicLabel(m))}</span>
              <span>·</span>
              <span>${esc(m.exam)} · Q${m.qnum}</span>
              ${st.revised ? '<span class="text-[#1d2f30] font-semibold">· Revised</span>' : (st.studied ? '<span class="text-[#2d6a56] font-semibold">· Studied</span>' : '')}
            </div>
          </div>
          <div class="flex items-center gap-2.5 shrink-0">
            <div class="flex flex-wrap items-center gap-1">${getCollectionPillsHtml(m.id)}</div>
            <div class="min-w-[82px] text-right">${getRecallBadgeHtml(m.id)}</div>
            <button type="button" data-col-trigger="${esc(m.id)}" class="col-plus-btn has-any" title="Edit collection membership">+</button>
          </div>
        </div>`;
      }).join("") : `<div class="px-4 py-10 text-center text-[13px] text-[#607371] border-t border-[#eef3f1]">No questions match your filters in ${cm.label}.</div>`;

      container.innerHTML = `
        <!-- Collection Switcher + Start Practice -->
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div class="flex flex-wrap items-center gap-2">
            <button type="button" data-rb-switch="revise" class="rb-switch-tab ${colKey === "revise" ? "is-active-revise" : ""}">
              <span>Revise</span><span class="tabular-nums text-[#5a6f6c]">${allCounts.revise}</span>
            </button>
            <button type="button" data-rb-switch="critical" class="rb-switch-tab ${colKey === "critical" ? "is-active-critical" : ""}">
              <span>Critical</span><span class="tabular-nums text-[#5a6f6c]">${allCounts.critical}</span>
            </button>
            <button type="button" data-rb-switch="wrong" class="rb-switch-tab ${colKey === "wrong" ? "is-active-wrong" : ""}">
              <span>Wrong</span><span class="tabular-nums text-[#5a6f6c]">${allCounts.wrong}</span>
            </button>
          </div>
          <button type="button" id="btnRbStartPractice" ${!filtered.length ? "disabled" : ""} class="btn-sage px-5 py-2 text-[13px]">Start practice</button>
        </div>

        <!-- Compact Search & Filter Bar -->
        <div class="pre-toolbar">
          <div class="flex flex-wrap items-center gap-2.5">
            <div class="relative flex-1 min-w-[180px]">
              <svg class="w-4 h-4 text-[#7d918e] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
              <input id="rbSearchInput" type="text" value="${esc(rbSearch)}" placeholder="Search collection..." class="w-full pl-8 pr-3 py-1.5 text-[13px] bg-transparent focus:outline-none text-[#1d2f30]" />
            </div>
            <select id="rbTopicSel" class="text-[12.5px] font-medium text-[#1d2f30] bg-transparent border-l border-[#dde5e2] pl-3 pr-2 py-1.5 cursor-pointer focus:outline-none">
              <option value="all">All topics</option>
              ${PRE_SUBJECT_META.map(s => `<option value="${s.key}" ${rbTopicFilter === s.key ? "selected" : ""}>${esc(s.short)}</option>`).join("")}
            </select>
            <select id="rbSourceSel" class="text-[12.5px] font-medium text-[#1d2f30] bg-transparent border-l border-[#dde5e2] pl-3 pr-2 py-1.5 cursor-pointer focus:outline-none">
              <option value="all" ${rbSourceFilter === "all" ? "selected" : ""}>All exam sources</option>
              <option value="apsc" ${rbSourceFilter === "apsc" ? "selected" : ""}>APSC only</option>
              <option value="upsc" ${rbSourceFilter === "upsc" ? "selected" : ""}>UPSC CSE only</option>
              <option value="cds" ${rbSourceFilter === "cds" ? "selected" : ""}>CDSE only</option>
              <option value="capf" ${rbSourceFilter === "capf" ? "selected" : ""}>CAPF only</option>
              <option value="nda" ${rbSourceFilter === "nda" ? "selected" : ""}>NDA GAT only</option>
            </select>
            <select id="rbStatusSel" class="text-[12.5px] font-medium text-[#1d2f30] bg-transparent border-l border-[#dde5e2] pl-3 pr-2 py-1.5 cursor-pointer focus:outline-none">
              <option value="all" ${rbStatusFilter === "all" ? "selected" : ""}>All statuses</option>
              <option value="pending" ${rbStatusFilter === "pending" ? "selected" : ""}>Not studied</option>
              <option value="studied" ${rbStatusFilter === "studied" ? "selected" : ""}>Studied</option>
              <option value="revised" ${rbStatusFilter === "revised" ? "selected" : ""}>Revised</option>
              <option value="incorrect" ${rbStatusFilter === "incorrect" ? "selected" : ""}>Last recall incorrect</option>
              <option value="correct" ${rbStatusFilter === "correct" ? "selected" : ""}>Last recall correct</option>
            </select>
            <button type="button" id="btnRbClearFilters" class="text-[12px] font-medium text-[#607371] hover:text-[#1d2f30] px-2 cursor-pointer">Clear filters</button>
          </div>
        </div>

        <!-- Two-Column Workspace -->
        <div class="pre-workspace">
          <aside class="pre-sidebar">
            <h2 class="text-[14px] font-bold text-[#1d2f30] px-2 mb-2">Subjects</h2>
            <div class="space-y-0.5">
              <button type="button" data-rb-subj="all" class="pre-subj-btn ${rbSubject === "all" ? "is-active" : ""}">
                <span>All subjects</span><span class="tabular-nums text-[#5a6f6c] text-[11.5px] font-semibold">${basePool.length}</span>
              </button>
              ${PRE_SUBJECT_META.map(s => `
                <button type="button" data-rb-subj="${s.key}" class="pre-subj-btn ${rbSubject === s.key ? "is-active" : ""}">
                  <span class="truncate">${esc(s.short)}</span>
                  <span class="tabular-nums text-[#5a6f6c] text-[11.5px] font-semibold">${subjCounts[s.key] || 0}</span>
                </button>`).join("")}
            </div>
            <button type="button" id="btnRbBackOverview" class="btn-outline-sage w-full py-2 text-[12px] mt-5">Back to overview</button>
          </aside>

          <div class="min-card overflow-hidden">
            <div class="px-5 py-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 class="text-[20px] font-bold text-[#1d2f30] leading-tight">${cm.label}</h2>
                <div class="text-[12.5px] text-[#607371] mt-0.5">${filtered.length} question${filtered.length === 1 ? "" : "s"} · ${esc(cm.desc)}</div>
              </div>
            </div>
            <div>${rowsHtml}</div>
            <div class="px-5 py-3 border-t border-[#eef3f1] flex items-center justify-between text-[12px] text-[#607371]">
              <span>Showing ${filtered.length ? start + 1 : 0}–${Math.min(start + RB_PER_PAGE, filtered.length)} of ${filtered.length} questions</span>
              <div class="flex items-center gap-2">
                ${rbPage > 1 ? `<button type="button" id="btnRbPrev" class="font-semibold text-[#1d2f30] hover:underline cursor-pointer">Previous</button>` : ""}
                ${rbPage < totalPages ? `<button type="button" id="btnRbNext" class="font-semibold text-[#1d2f30] hover:underline cursor-pointer">Next page</button>` : ""}
              </div>
            </div>
          </div>
        </div>`;

      // Bind collection page events
      container.querySelectorAll("[data-rb-switch]").forEach(btn => {
        btn.addEventListener("click", () => {
          rbActiveCollection = btn.getAttribute("data-rb-switch");
          rbPage = 1;
          renderRevisionBankView();
        });
      });
      container.querySelectorAll("[data-rb-subj]").forEach(btn => {
        btn.addEventListener("click", () => {
          rbSubject = btn.getAttribute("data-rb-subj");
          rbPage = 1;
          renderRevisionBankView();
        });
      });
      container.querySelectorAll("[data-col-trigger]").forEach(btn => {
        btn.addEventListener("click", e => {
          e.stopPropagation();
          openCollectionPopover(btn.getAttribute("data-col-trigger"), btn);
        });
      });
      container.querySelectorAll("[data-rb-prac-q]").forEach(btn => {
        btn.addEventListener("click", () => {
          startPracticeFromCollection(colKey, btn.getAttribute("data-rb-prac-q"));
        });
      });
      document.getElementById("btnRbBackOverview")?.addEventListener("click", () => {
        rbActiveCollection = null;
        renderRevisionBankView();
      });
      document.getElementById("btnRbStartPractice")?.addEventListener("click", () => {
        startPracticeFromCollection(colKey, null);
      });
      document.getElementById("rbSearchInput")?.addEventListener("input", e => {
        rbSearch = e.target.value;
        rbPage = 1;
        renderRevisionBankView();
        const el = document.getElementById("rbSearchInput");
        if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
      });
      document.getElementById("rbTopicSel")?.addEventListener("change", e => { rbTopicFilter = e.target.value; rbPage = 1; renderRevisionBankView(); });
      document.getElementById("rbSourceSel")?.addEventListener("change", e => { rbSourceFilter = e.target.value; rbPage = 1; renderRevisionBankView(); });
      document.getElementById("rbStatusSel")?.addEventListener("change", e => { rbStatusFilter = e.target.value; rbPage = 1; renderRevisionBankView(); });
      document.getElementById("btnRbClearFilters")?.addEventListener("click", () => {
        rbSearch = ""; rbSubject = "all"; rbTopicFilter = "all"; rbSourceFilter = "all"; rbStatusFilter = "all"; rbPage = 1;
        renderRevisionBankView();
      });
      document.getElementById("btnRbPrev")?.addEventListener("click", () => { if (rbPage > 1) { rbPage--; renderRevisionBankView(); } });
      document.getElementById("btnRbNext")?.addEventListener("click", () => { if (rbPage < totalPages) { rbPage++; renderRevisionBankView(); } });
    }

function startPracticeFromCollection(colKey, targetQid) {
      prePracticeCollection = colKey;
      preQb = rbQb;
      preSubject = rbSubject !== "all" ? rbSubject : (rbTopicFilter !== "all" ? rbTopicFilter : "all");
      preSubtopic = "all";
      preViewMode = "focus";

      const searchEl = document.getElementById("preSearch");
      if (searchEl) searchEl.value = rbSearch;
      const tSel = document.getElementById("preFilterTopic");
      if (tSel) tSel.value = preSubject;
      const sSel = document.getElementById("preFilterYear");
      if (sSel) sSel.value = rbSourceFilter === "apsc" ? "group:apsc" : (rbSourceFilter === "upsc" ? "group:upsc" : (rbSourceFilter === "cds" ? "group:cds" : (rbSourceFilter === "capf" ? "group:capf" : (rbSourceFilter === "nda" ? "group:nda" : "all"))));
      const stSel = document.getElementById("preFilterStatus");
      if (stSel) stSel.value = rbStatusFilter === "all" ? "all" : rbStatusFilter;
      const cSel = document.getElementById("preFilterCollection");
      if (cSel) cSel.value = "all";

      const filtered = getPrelimsFilteredSet();
      if (targetQid) {
        const idx = filtered.findIndex(x => x.id === targetQid);
        preFocusIdx = idx >= 0 ? idx : 0;
      } else {
        preFocusIdx = 0;
      }
      switchView("prelims");
    }

function openNotepadDrawer(mode) {
      npOpen = true;
      if (mode) npMode = mode;
      document.getElementById("globalNotepadDrawer")?.classList.add("is-open");
      document.getElementById("notepadBackdrop")?.classList.add("is-open");
      document.getElementById("btnToggleNotepad")?.classList.add("is-active");
      renderNotepadEditor();
    }

function closeNotepadDrawer() {
      npOpen = false;
      document.getElementById("globalNotepadDrawer")?.classList.remove("is-open");
      document.getElementById("notepadBackdrop")?.classList.remove("is-open");
      document.getElementById("btnToggleNotepad")?.classList.remove("is-active");
    }

function setActiveNoteQuestion(qid, autoSwitch) {
      npActiveQid = qid;
      if (autoSwitch) npMode = "question";
      if (npOpen) renderNotepadEditor();
    }

function openQuestionNote(qid) {
      setActiveNoteQuestion(qid, true);
      openNotepadDrawer("question");
    }

function renderNotepadEditor() {
      document.getElementById("btnNpModeQuick")?.classList.toggle("is-active", npMode === "quick");
      document.getElementById("btnNpModeQuestion")?.classList.toggle("is-active", npMode === "question");

      const bar = document.getElementById("npLinkedQuestionBar");
      const lbl = document.getElementById("npLinkedQuestionLabel");
      const hint = document.getElementById("npLinkedQuestionHint");
      const ta = document.getElementById("npEditorTextarea");
      const stEl = document.getElementById("npSaveStatus");
      if (!ta) return;

      if (npMode === "quick") {
        bar?.classList.add("hidden");
        ta.disabled = false;
        ta.placeholder = "Write quick notes, formulas, mnemonics, or revision reminders...";
        ta.value = trackerMeta.quickNotes || "";
        stEl.textContent = trackerMeta.quickNotesUpdatedAt ? "Saved automatically" : "Ready";
      } else {
        bar?.classList.remove("hidden");
        const m = npActiveQid ? MCQ_BY_ID.get(npActiveQid) : null;
        if (!m) {
          lbl.textContent = "No question selected";
          hint?.classList.remove("hidden");
          ta.disabled = true;
          ta.value = "";
          ta.placeholder = "Click 'Question note' on any MCQ to attach a note.";
          stEl.textContent = "Select a question";
        } else {
          lbl.textContent = `${getSubjectMeta(m.topic).short} · ${getSubTopicLabel(m)} · ${m.exam} Q${m.qnum}`;
          hint?.classList.add("hidden");
          ta.disabled = false;
          ta.placeholder = "Attach your note to this specific question...";
          const noteObj = trackerMeta.questionNotes[m.id];
          ta.value = (noteObj && noteObj.text) ? noteObj.text : "";
          stEl.textContent = (noteObj && noteObj.updatedAt) ? "Saved automatically" : "Ready";
        }
      }
      document.getElementById("npCharCount").textContent = `${ta.value.length} chars`;
    }

function resetPrelimsPracticeAnswers() {
      preQuizAttempts = {};
      try { SukaphaStore.removeItem(PRE_QUIZ_KEY); } catch (e) {}
      preShowAnswers = false;
      const showAnsCb = document.getElementById("preShowAllAnswers");
      if (showAnsCb) showAnsCb.checked = false;
      renderPrelimsView();
      showToast("All answers reset. You can now attempt the questions afresh.");
    }

function openPreResetAnswersModal() {
      if (preResetAnswersModal) preResetAnswersModal.classList.remove("hidden");
    }

function closePreResetAnswersModal() {
      if (preResetAnswersModal) preResetAnswersModal.classList.add("hidden");
    }
