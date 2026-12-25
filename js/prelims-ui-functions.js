// Hoisted feature functions; no initialization side effects.
function initPrelimsControls() {
      if (preControlsSeeded) return;
      preControlsSeeded = true;

      // Subject filter dropdown
      const topicSel = document.getElementById("preFilterTopic");
      if (topicSel) {
        topicSel.innerHTML = `<option value="all">All Subjects</option>` +
          PRE_SUBJECT_META.map(s => `<option value="${s.key}">${esc(s.label)}</option>`).join("");
      }

      // Exam Source / Paper dropdown
      const ySel = document.getElementById("preFilterYear");
      if (ySel) {
        const addGroup = (label, items) => {
          if (!items || !items.length) return;
          const grp = document.createElement("optgroup");
          grp.label = label;
          items.forEach(ex => {
            const opt = document.createElement("option");
            opt.value = "exam:" + ex.name;
            opt.textContent = `${ex.name} (${ex.count})`;
            grp.appendChild(opt);
          });
          ySel.appendChild(grp);
        };
        if (typeof PRELIMS_EXAMS !== "undefined") {
          addGroup("APSC CCE Prelims", PRELIMS_EXAMS.filter(e => e.isCce));
          addGroup("APSC Allied GS/GK", PRELIMS_EXAMS.filter(e => !e.isCce));
        }
        if (typeof UPSC_PRELIMS_EXAMS !== "undefined") addGroup("UPSC CSE Prelims", UPSC_PRELIMS_EXAMS);
        if (typeof CDS_PRELIMS_EXAMS !== "undefined") addGroup("UPSC CDSE GK", CDS_PRELIMS_EXAMS);
        if (typeof CAPF_PRELIMS_EXAMS !== "undefined") addGroup("UPSC CAPF (AC) Paper I", CAPF_PRELIMS_EXAMS);
        if (typeof NDA_PRELIMS_EXAMS !== "undefined") addGroup("UPSC NDA GAT GK", NDA_PRELIMS_EXAMS);
      }

      // Exam Year dropdown (unique years descending)
      const yrSel = document.getElementById("preFilterExamYear");
      if (yrSel) {
        const yrs = Array.from(new Set(PRELIMS_MCQS.map(m => String(m.year || "").trim()).filter(Boolean)))
          .sort((a, b) => Number(b) - Number(a));
        yrSel.innerHTML = `<option value="all">All Years</option>` +
          yrs.map(y => `<option value="${esc(y)}">${esc(y)}</option>`).join("");
      }
    }

function getPrelimsFilteredSet() {
      let pool = getQbPool(preQb);
      const progressSnapshot = window.SukaphaStateAccess.getProgressSnapshot();

      // Collection Practice Mode override
      if (prePracticeCollection) {
        pool = pool.filter(m => isInCollection(m.id, prePracticeCollection));
      }

      const q = (document.getElementById("preSearch")?.value || "").trim().toLowerCase();
      const fy = document.getElementById("preFilterYear")?.value || "all";
      const fyr = document.getElementById("preFilterExamYear")?.value || "all";
      const fa = document.getElementById("preFilterAssam")?.value || "all";
      const fs = document.getElementById("preFilterStatus")?.value || "all";
      const fc = document.getElementById("preFilterCollection")?.value || "all";
      const fm = document.getElementById("preFilterMicrotopic")?.value || "all";

      // Update active filter badge count
      let activeCount = 0;
      if (preSubject !== "all") activeCount++;
      if (preSubtopic !== "all") activeCount++;
      if (fy !== "all") activeCount++;
      if (fyr !== "all") activeCount++;
      if (fa !== "all") activeCount++;
      if (fs !== "all") activeCount++;
      if (fc !== "all") activeCount++;
      if (fm !== "all") activeCount++;
      const badgeEl = document.getElementById("preActiveFilterBadge");
      if (badgeEl) {
        badgeEl.textContent = String(activeCount);
        badgeEl.classList.toggle("hidden", activeCount === 0);
      }

      return pool.filter(m => {
        if (preSubject !== "all" && m.topic !== preSubject) return false;
        if (preSubtopic !== "all") {
          const tax = getRefinedSubjectTaxonomy(preSubject);
          if (tax) {
            if (m[tax.parentKey] !== preSubtopic) return false;
          } else if (getSubTopicLabel(m) !== preSubtopic) {
            return false;
          }
        }
        if (fm !== "all") {
          if (fm.startsWith("POL-M")) {
            if ((m.polityMicroId || m.polityRecallModuleId || "") !== fm) return false;
          } else if (fm.startsWith("ECO-M")) {
            if ((m.economyMicroId || m.economyRecallModuleId || "") !== fm) return false;
        } else if (fm.startsWith("GEO-M")) {
          if ((m.geographyMicroId || m.geographyRecallModuleId || "") !== fm) return false;
          } else if (fm.startsWith("ENV-M")) {
            if ((m.environmentMicroId || m.environmentRecallModuleId || "") !== fm) return false;
          } else if (fm.startsWith("HIS-M")) {
            if ((m.historyMicroId || m.historyRecallModuleId || "") !== fm) return false;
          } else if (fm.startsWith("SCI-M")) {
            if ((m.scienceMicroId || m.scienceRecallModuleId || "") !== fm) return false;
          } else if(fm.startsWith("APT-M")){if(m.aptitudeMicroId!==fm)return false;
          } else if ((m.microtopic || "") !== fm) {
            return false;
          }
        }

        if (fy === "group:apsc" && isUpscQbQ(m)) return false;
        else if (fy === "group:cce" && !m.isCce) return false;
        else if (fy === "group:allied" && (m.isCce || isUpscQbQ(m))) return false;
        else if (fy === "group:upsc" && !m.isUpsc) return false;
        else if (fy === "group:cds" && !isCdsQ(m)) return false;
        else if (fy === "group:capf" && !isCapfQ(m)) return false;
        else if (fy === "group:nda" && !isNdaQ(m)) return false;
        else if (fy.startsWith("exam:") && m.exam !== fy.slice(5) && !(fy.slice(5)==="Home Guards 2026" && m.paperProvenance?.some(p=>p.paperId==="apsc-home-guards-paper-i-qp-02-2026"))) return false;

        if (fyr !== "all" && String(m.year || "").trim() !== fyr) return false;
        if (fa === "assam" && !m.assam) return false;
        if (fa === "non-assam" && m.assam) return false;

        const st = progressSnapshot[m.id] || {};
        const lastAtt = getLastAttemptInfo(m.id);
        if (fs === "pending" && st.studied) return false;
        if (fs === "studied" && !st.studied) return false;
        if (fs === "revised" && !st.revised) return false;
        if (fs === "studied-not-revised" && !(st.studied && !st.revised)) return false;
        if (fs === "attempted" && !lastAtt) return false;
        if (fs === "unattempted" && lastAtt) return false;
        if (fs === "correct" && !(lastAtt && lastAtt.correct)) return false;
        if (fs === "incorrect" && !(lastAtt && !lastAtt.correct)) return false;

        if (fc === "any" && !getQuestionCollections(m.id).length) return false;
        else if (fc !== "all" && fc !== "any" && !isInCollection(m.id, fc)) return false;

        if (q) {
          const hay = (m.exam + " q" + m.qnum + " " + m.stem + " " + Object.values(m.options || {}).join(" ") + " " + (m.topicFull || "") + " " + (m.topicSub || "")).toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
    }

function renderPrelimsSidebar() {
      let pool = getQbPool(preQb);
      if (prePracticeCollection) {
        pool = pool.filter(m => isInCollection(m.id, prePracticeCollection));
      }
      const subjCounts = {};
      PRE_SUBJECT_META.forEach(s => { subjCounts[s.key] = 0; });
      pool.forEach(m => { subjCounts[m.topic] = (subjCounts[m.topic] || 0) + 1; });

      const subjEl = document.getElementById("preSidebarSubjects");
      if (subjEl) {
        const allBtn = `<button type="button" data-pre-subj="all" class="pre-subj-btn ${preSubject === "all" ? "is-active" : ""}">
          <span class="truncate">All Subjects</span>
          <span class="text-[11.5px] font-semibold text-[#5a6f6c] tabular-nums">${pool.length.toLocaleString()}</span>
        </button>`;
        const items = PRE_SUBJECT_META.map(s => `
          <button type="button" data-pre-subj="${s.key}" class="pre-subj-btn ${preSubject === s.key ? "is-active" : ""}">
            <span class="truncate">${esc(s.short)}</span>
            <span class="text-[11.5px] font-semibold text-[#5a6f6c] tabular-nums">${(subjCounts[s.key] || 0).toLocaleString()}</span>
          </button>`).join("");
        subjEl.innerHTML = allBtn + items;
        subjEl.querySelectorAll("[data-pre-subj]").forEach(btn => {
          btn.addEventListener("click", () => {
            preSubject = btn.getAttribute("data-pre-subj");
            preSubtopic = "all";
            const tSel = document.getElementById("preFilterTopic");
            if (tSel) tSel.value = preSubject;
            const mSel = document.getElementById("preFilterMicrotopic");
            if (mSel) mSel.value = "all";
            prePage = 1;
            preFocusIdx = 0;
            renderPrelimsView();
          });
        });
      }

      const subWrap = document.getElementById("preSidebarSubtopics");
      if (subWrap) {
        if (preSubject === "all") {
          subWrap.classList.add("hidden");
          subWrap.innerHTML = "";
        } else {
          const sMeta = getSubjectMeta(preSubject);
          const sPool = pool.filter(m => m.topic === preSubject);
          let entries = [];
          let headingLabel = `${sMeta.short} topics`;
          const refinedTax = getRefinedSubjectTaxonomy(preSubject);
          if (refinedTax) {
            headingLabel = refinedTax.label + " topics";
            const counts = {};
            sPool.forEach(m => {
              const id = m[refinedTax.parentKey];
              if (id) counts[id] = (counts[id] || 0) + 1;
            });
            entries = refinedTax.parents.map(pt => ({value:pt.topic_id,label:pt.title,count:counts[pt.topic_id] || 0})).filter(e => e.count > 0);
          } else {
            const subMap = {};
            sPool.forEach(m => {
              const k = getSubTopicLabel(m);
              subMap[k] = (subMap[k] || 0) + 1;
            });
            entries = Object.entries(subMap).sort((a, b) => b[1] - a[1]).slice(0, 14)
              .map(([name, cnt]) => ({ value: name, label: name, count: cnt }));
          }
          subWrap.classList.remove("hidden");
          subWrap.innerHTML = `
            <div class="text-[11.5px] font-bold text-[#1d2f30] px-2 mb-1.5">${esc(headingLabel)}</div>
            <div class="space-y-0.5">
              <button type="button" data-pre-sub="all" class="pre-subtopic-btn ${preSubtopic === "all" ? "is-active" : ""}">
                <span class="truncate">All topics</span>
                <span class="tabular-nums">${sPool.length.toLocaleString()}</span>
              </button>
              ${entries.map(e => `
                <button type="button" data-pre-sub="${esc(e.value)}" class="pre-subtopic-btn ${preSubtopic === e.value ? "is-active" : ""}" title="${esc(e.label)}">
                  <span class="truncate">${esc(e.label)}</span>
                  <span class="tabular-nums">${e.count.toLocaleString()}</span>
                </button>`).join("")}
            </div>`;
          subWrap.querySelectorAll("[data-pre-sub]").forEach(btn => {
            btn.addEventListener("click", () => {
              preSubtopic = btn.getAttribute("data-pre-sub");
              if (getRefinedSubjectTaxonomy(preSubject)) {
                const mSel = document.getElementById("preFilterMicrotopic");
                if (mSel && mSel.value && mSel.value !== "all") {
                  const mod = (typeof POLITY_RECALL_BANK !== "undefined" && POLITY_RECALL_BANK.modules[mSel.value]) || (typeof ECONOMY_RECALL_BANK !== "undefined" && ECONOMY_RECALL_BANK.modules[mSel.value]) || (typeof GEOGRAPHY_RECALL_BANK !== "undefined" && GEOGRAPHY_RECALL_BANK.modules[mSel.value]) || (typeof ENVIRONMENT_RECALL_BANK !== "undefined" && ENVIRONMENT_RECALL_BANK.modules[mSel.value]) || (typeof SCIENCE_RECALL_BANK !== "undefined" && SCIENCE_RECALL_BANK.modules[mSel.value]);
                  if (mod && preSubtopic !== "all" && mod.parent_topic_id !== preSubtopic) {
                    mSel.value = "all";
                  }
                }
              }
              prePage = 1;
              preFocusIdx = 0;
              renderPrelimsView();
            });
          });
        }
      }
    }

function shouldUseSingleColOptions(m) {
      const opts = m.options || {};
      return ["A", "B", "C", "D"].some(L => /\n/.test(String(opts[L] || "")) || qText(opts[L]).length > 55) || ["passage","figure_or_table"].includes(qParse(m.stem).type);
    }

function handlePrelimsOptionClick(qid, letter) {
      const m = MCQ_BY_ID.get(qid);
      if (!qEligible(m)) return;
      if (!preQuizAttempts[qid]) preQuizAttempts[qid] = { picked: null, wrongs: [], solved: false };
      preQuizAttempts[qid].picked = letter;
      const isCorrect = (letter === m.answer);
      if (isCorrect) {
        preQuizAttempts[qid].solved = true;
      } else {
        if (!preQuizAttempts[qid].wrongs) preQuizAttempts[qid].wrongs = [];
        if (!preQuizAttempts[qid].wrongs.includes(letter)) preQuizAttempts[qid].wrongs.push(letter);
      }
      try { SukaphaStore.setItem(PRE_QUIZ_KEY, JSON.stringify(preQuizAttempts)); } catch (e) {}
      recordCanonicalAttempt(qid, letter, isCorrect, "prelims");
      renderPrelimsView();
    }

function renderPrelimsView() {
      initPrelimsControls();

      // Sync QB dropdown & view mode toggle
      const qbSel = document.getElementById("preQbSelect");
      if (qbSel && qbSel.value !== preQb) qbSel.value = preQb;
      document.getElementById("btnPreViewFocus")?.classList.toggle("is-active", preViewMode === "focus");
      document.getElementById("btnPreViewList")?.classList.toggle("is-active", preViewMode === "list");
      const showAnsCb = document.getElementById("preShowAllAnswers");
      if (showAnsCb && showAnsCb.checked !== preShowAnswers) showAnsCb.checked = preShowAnswers;
      const ansLabel = document.getElementById("preAnswersLabel");
      if (ansLabel) ansLabel.textContent = preShowAnswers ? "Answers shown" : "Answers hidden";

      // Collection practice banner
      const pracBanner = document.getElementById("preCollectionPracticeBanner");
      if (pracBanner) {
        pracBanner.classList.toggle("hidden", !prePracticeCollection);
        if (prePracticeCollection) {
          const cm = COLLECTION_META[prePracticeCollection];
          document.getElementById("prePracticeBadge").innerHTML = `<span class="col-pill ${cm.pillCls}">${cm.label}</span>`;
        }
      }

      // Keep Microtopic dropdown & chips synced with Subject and active QB
      if (typeof populateMicrotopicSelect === "function") populateMicrotopicSelect();
      if (typeof renderMicrotopicStrip === "function") renderMicrotopicStrip();

      // Dynamic top-line counts (scoped to selected QB)
      const qbPool = getQbPool(preQb);
      const qbLabel = preQb === "upsc_qb" ? "UPSC QB" : (preQb === "entire_qb" ? "Entire QB (excl. Assam)" : "APSC QB (all banks)");
      const hdrTotal = document.getElementById("preHeaderTotalLabel");
      if (hdrTotal) hdrTotal.textContent = `${qbPool.length.toLocaleString()} questions in ${qbLabel}`;

      const progressSnapshot = window.SukaphaStateAccess.getProgressSnapshot();
      const sCount = qbPool.filter(m => progressSnapshot[m.id] && progressSnapshot[m.id].studied).length;
      const rCount = qbPool.filter(m => progressSnapshot[m.id] && progressSnapshot[m.id].revised).length;
      document.getElementById("preStudiedStat").textContent = `${sCount.toLocaleString()}/${qbPool.length.toLocaleString()}`;
      document.getElementById("preRevisedStat").textContent = `${rCount.toLocaleString()}/${qbPool.length.toLocaleString()}`;

      const attemptSnapshot = window.SukaphaStateAccess.getPreQuizAttemptsSnapshot();
      const attemptKeys = Object.keys(attemptSnapshot);
      const correctCount = attemptKeys.filter(id => MCQ_BY_ID.has(id) && attemptSnapshot[id].solved).length;
      document.getElementById("preScoreStat").textContent = `${correctCount}/${attemptKeys.length}`;

      // Render collapsible left subject/topic sidebar
      renderPrelimsSidebar();

      // Compute filtered set
      const filtered = getPrelimsFilteredSet();
      preLastFiltered = filtered;

      // Breadcrumb
      const bc = document.getElementById("preBreadcrumb");
      if (bc) {
        if (preSubject === "all") {
          bc.textContent = prePracticeCollection ? `${COLLECTION_META[prePracticeCollection].label} Collection` : "All Subjects";
        } else if (getRefinedSubjectTaxonomy(preSubject)) {
          const tax = getRefinedSubjectTaxonomy(preSubject);
          const parts = [tax.label];
          if (preSubtopic !== "all") {
            const parent = tax.parents.find(t => t.topic_id === preSubtopic);
            parts.push(parent ? parent.title : preSubtopic);
          }
          const fmVal = document.getElementById("preFilterMicrotopic")?.value || "all";
          if (fmVal !== "all") parts.push(getActiveMicrotopicLabel(fmVal));
          bc.textContent = parts.join(" / ");
        } else {
          const sName = getSubjectMeta(preSubject).short;
          bc.textContent = preSubtopic !== "all" ? `${sName} / ${preSubtopic}` : sName;
        }
      }

      const listEl = document.getElementById("preList");
      const focusEl = document.getElementById("preFocusContainer");
      const pagEl = document.getElementById("prePagination");

      if (preViewMode === "focus") {
        // ==================== FOCUS VIEW ====================
        listEl.classList.add("hidden");
        pagEl.innerHTML = "";
        focusEl.classList.remove("hidden");

        if (!filtered.length) {
          document.getElementById("preResultCount").textContent = "0 matching questions";
          focusEl.innerHTML = `<div class="pre-card py-12 text-center text-sm text-[#607371]">No questions match your current filters.</div>`;
          return;
        }
        if (preFocusIdx >= filtered.length) preFocusIdx = filtered.length - 1;
        if (preFocusIdx < 0) preFocusIdx = 0;

        const m = filtered[preFocusIdx];
        const st = progressSnapshot[m.id] || { studied: false, revised: false };
        const att = attemptSnapshot[m.id] || { picked: null, wrongs: [], solved: false };
        const lastInfo = getLastAttemptInfo(m.id);
        const revealCorrect = qEligible(m) && (preShowAnswers || att.solved);
        const noteObj = trackerMeta.questionNotes[m.id];
        const hasNote = Boolean(noteObj && noteObj.text && noteObj.text.trim());
        const colsHtml = getCollectionPillsHtml(m.id);
        const hasAnyCol = getQuestionCollections(m.id).length > 0;
        const subLbl = getSubTopicLabel(m);

        // Keep Question Notes linked to active Focus View question when drawer is open
        if (typeof setActiveNoteQuestion === "function") {
          setActiveNoteQuestion(m.id, false);
        }

        document.getElementById("preResultCount").textContent = `Question ${preFocusIdx + 1} of ${filtered.length.toLocaleString()}`;

        const optsHtml = ["A", "B", "C", "D"].map(L => {
          const isCorrect = L === m.answer;
          const isWrongPicked = att.wrongs && att.wrongs.includes(L);
          let cls = "pre-opt-btn";
          let icon = "";
          let rightTag = "";
          if (revealCorrect && isCorrect) {
            cls += " is-correct";
            icon = "✓";
            rightTag = `<span class="ml-auto text-[11px] font-bold text-[#2d6a56] shrink-0">Correct</span>`;
          } else if (isWrongPicked) {
            cls += " is-wrong";
            icon = "×";
            rightTag = `<span class="ml-auto text-[11px] font-bold text-[#9c3434] shrink-0">Your answer</span>`;
          }
          return `<button type="button" data-pre-pick="${esc(m.id)}" data-pre-letter="${L}" ${!qEligible(m) ? "disabled aria-disabled=\"true\"" : ""} class="${cls}">
            <span class="pre-opt-circle">${icon}</span>
            <span class="flex-1"><strong class="mr-1.5">${L}.</strong>${qFormatOption((m.options && m.options[L]) || "")}</span>
            ${rightTag}
          </button>`;
        }).join("");

        const hasAttempted = Boolean(att.solved || (att.wrongs && att.wrongs.length > 0));
        const isWrongAttempt = Boolean(!att.solved && att.wrongs && att.wrongs.length > 0);
        const recallHtml = hasAttempted && typeof window.renderRecallButton === "function" ? window.renderRecallButton(m.id, isWrongAttempt ? "wrong" : "correct", { recommend: isWrongAttempt }) : "";
        const displaySubLbl = (m.topic === "iv" && m.polityParentTitle)
          ? `${m.polityParentTitle}${m.polityMicroTitle ? " · " + m.polityMicroTitle : ""}`
          : (m.topic === "v" && m.economyParentTitle ? [m.economyParentTitle, m.economyMicroTitle].filter(Boolean).join(" · ") : subLbl);

        const showExpl = revealCorrect && (m.expl || m.answer === "X" || hasNote);
        const explHtml = showExpl ? `
          <div class="mt-4 pt-3.5 border-t border-[#e8eeec]">
            ${m.answer === "X" ? '<div class="text-xs font-semibold text-[#8c5a00] mb-1.5">Official key marked this question dropped / bonus / ambiguous.</div>' : ''}
            ${m.expl ? `<div class="text-[12.5px] font-bold text-[#1d2f30] mb-1">Explanation</div><div data-paar-extra class="text-[13px] text-[#415654] leading-relaxed">${esc(m.expl)}</div>` : ''}
            <div class="flex flex-wrap items-center gap-3 mt-3">
              <button type="button" data-open-qnote="${esc(m.id)}" class="btn-outline-sage px-3.5 py-1.5 text-[12px]">${hasNote ? "Re-read my notes" : "Add question note"}</button>
              ${hasHistoricalWrong(m.id) ? '<span class="text-[11.5px] text-[#607371]">Previously answered incorrectly — kept in history</span>' : ''}
            </div>
          </div>` : '';

        focusEl.innerHTML = `
          <div class="pre-card ${st.revised ? "is-revised" : (st.studied ? "is-studied" : "")} p-5 sm:p-6" data-qid="${esc(m.id)}">
            <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div class="flex flex-wrap items-center gap-2">
                <span class="text-[11.5px] font-semibold text-[#607371]">${esc(m.exam)} · Q${m.qnum} · ${esc(m.topic === "iv" ? "Indian Polity" : getSubjectMeta(m.topic).short)} · ${esc(displaySubLbl)}</span>
                ${m.assam ? '<span class="text-[10px] font-semibold px-2 py-0.5 rounded bg-[#fbf1d8] text-[#8c5a00] border border-[#edd9a6]">Assam</span>' : ''}
                ${colsHtml}
              </div>
              <div class="flex flex-wrap items-center gap-2 no-print">
                ${typeof getFreqIndicatorHtml === "function" ? getFreqIndicatorHtml(m) : ""}
                ${window.FlashcardUI && window.FlashcardEngine && window.FlashcardEngine.canOpenQuestion(m) && (m.topic === "ii" || m.topic === "v" || m.topic === "iii" || !qIsQuarantined(m)) ? window.FlashcardUI.createButtonHTML(m.id, "+ Flashcard", isWrongAttempt ? "incorrect" : (hasAttempted ? "correct" : "unknown")) : ""}
                <button type="button" data-open-qnote="${esc(m.id)}" class="btn-outline-sage px-2.5 py-1 text-[11.5px]">${hasNote ? "Question note •" : "Question note"}</button>
                <button type="button" data-col-trigger="${esc(m.id)}" class="col-plus-btn ${hasAnyCol ? "has-any" : ""}" title="Add to collection">+</button>
              </div>
            </div>

            <div class="text-[16px] sm:text-[17px] font-semibold text-[#1d2f30] leading-snug mb-4">${formatPreStem(m)}</div>

            ${qIsQuarantined(m) ? "" : `<div class="space-y-2.5">${optsHtml}</div>`}

            ${qIsQuarantined(m) ? "" : explHtml}
            ${qIsQuarantined(m) ? "" : recallHtml}

            <div class="flex flex-wrap items-center justify-between gap-3 mt-5 pt-3.5 border-t border-[#e8eeec] no-print">
              <div class="flex items-center gap-4">
                <label class="inline-flex items-center gap-1.5 cursor-pointer text-[12.5px] font-medium ${st.studied ? "text-[#2d6a56]" : "text-[#607371]"}">
                  <input type="checkbox" class="cb-custom cb-studied !w-4 !h-4" data-pre-cb="${esc(m.id)}" data-pre-field="studied" ${st.studied ? "checked" : ""} />
                  Studied
                </label>
                <label class="inline-flex items-center gap-1.5 cursor-pointer text-[12.5px] font-medium ${st.revised ? "text-[#1d2f30]" : "text-[#607371]"}">
                  <input type="checkbox" class="cb-custom cb-revised !w-4 !h-4" data-pre-cb="${esc(m.id)}" data-pre-field="revised" ${st.revised ? "checked" : ""} />
                  Revised
                </label>
              </div>
              <div class="flex items-center gap-2">
                <button type="button" id="btnFocusPrev" ${preFocusIdx <= 0 ? "disabled" : ""} class="btn-outline-sage px-4 py-1.5 text-[12.5px]">Previous</button>
                <button type="button" id="btnFocusNext" ${preFocusIdx >= filtered.length - 1 ? "disabled" : ""} class="btn-sage px-5 py-1.5 text-[12.5px]">Next</button>
              </div>
            </div>
          </div>`;

        document.getElementById("btnFocusPrev")?.addEventListener("click", () => {
          if (preFocusIdx > 0) { preFocusIdx--; renderPrelimsView(); }
        });
        document.getElementById("btnFocusNext")?.addEventListener("click", () => {
          if (preFocusIdx < filtered.length - 1) { preFocusIdx++; renderPrelimsView(); }
        });
        bindMcqCardActions(focusEl);
      } else {
        // ==================== LIST VIEW ====================
        focusEl.classList.add("hidden");
        listEl.classList.remove("hidden");

        const totalPages = Math.max(1, Math.ceil(filtered.length / PRE_PER_PAGE));
        if (prePage > totalPages) prePage = totalPages;
        const start = (prePage - 1) * PRE_PER_PAGE;
        const slice = filtered.slice(start, start + PRE_PER_PAGE);

        document.getElementById("preResultCount").textContent =
          `${filtered.length.toLocaleString()} matching questions · Page ${prePage} of ${totalPages}`;

        if (!filtered.length) {
          listEl.innerHTML = `<div class="pre-card py-10 text-center text-sm text-[#607371]">No Prelims MCQs match your filters.</div>`;
        } else {
          listEl.innerHTML = slice.map(m => {
            const st = progressSnapshot[m.id] || { studied: false, revised: false };
            const att = attemptSnapshot[m.id] || { picked: null, wrongs: [], solved: false };
            const revealCorrect = qEligible(m) && (preShowAnswers || att.solved);
            const singleCol = shouldUseSingleColOptions(m);
            const noteObj = trackerMeta.questionNotes[m.id];
            const hasNote = Boolean(noteObj && noteObj.text && noteObj.text.trim());
            const hasAnyCol = getQuestionCollections(m.id).length > 0;
            const colsHtml = getCollectionPillsHtml(m.id);
            const subLbl = getSubTopicLabel(m);

            const optsHtml = ["A", "B", "C", "D"].map(L => {
              const isCorrect = L === m.answer;
              const isWrongPicked = att.wrongs && att.wrongs.includes(L);
              let cls = "pre-opt-btn";
              let icon = "";
              if (revealCorrect && isCorrect) { cls += " is-correct"; icon = "✓"; }
              else if (isWrongPicked) { cls += " is-wrong"; icon = "×"; }
              return `<button type="button" data-pre-pick="${esc(m.id)}" data-pre-letter="${L}" ${!qEligible(m) ? "disabled aria-disabled=\"true\"" : ""} class="${cls}">
                <span class="pre-opt-circle">${icon}</span>
                <span class="flex-1"><strong class="mr-1">${L}.</strong>${qFormatOption((m.options && m.options[L]) || "")}</span>
              </button>`;
            }).join("");

            const hasAttempted = Boolean(att.solved || (att.wrongs && att.wrongs.length > 0));
            const isWrongAttempt = Boolean(!att.solved && att.wrongs && att.wrongs.length > 0);
            const recallHtml = hasAttempted && typeof window.renderRecallButton === "function" ? window.renderRecallButton(m.id, isWrongAttempt ? "wrong" : "correct", { recommend: isWrongAttempt }) : "";
            const displaySubLbl = (m.topic === "iv" && m.polityParentTitle)
              ? `${m.polityParentTitle}${m.polityMicroTitle ? " · " + m.polityMicroTitle : ""}`
              : (m.topic === "v" && m.economyParentTitle ? [m.economyParentTitle, m.economyMicroTitle].filter(Boolean).join(" · ") : subLbl);

            const explHtml = (revealCorrect && (m.expl || m.answer === "X")) ? `
              <div class="mt-3 p-2.5 rounded-lg bg-[#f6f9f8] border border-[#e3eae8] text-[12px] text-[#415654] leading-relaxed">
                ${m.answer === "X" ? '<div class="font-bold text-[#8c5a00] mb-0.5">Note: Official key marked this question dropped / bonus / ambiguous.</div>' : ''}
                ${m.expl ? `<span class="font-bold text-[#1d2f30]">Explanation:</span> <span data-paar-extra>${esc(m.expl)}</span>` : ''}
              </div>` : "";

            return `<div class="pre-card ${st.revised ? "is-revised" : (st.studied ? "is-studied" : "")}" data-qid="${esc(m.id)}">
              <div class="flex flex-wrap items-center justify-between gap-2 mb-2">
                <div class="flex flex-wrap items-center gap-1.5 text-[11.5px] text-[#607371]">
                  <span class="font-semibold text-[#3c5350]">${esc(m.exam)} · Q${m.qnum}</span>
                  <span>·</span>
                  <span>${esc(displaySubLbl)}</span>
                  ${m.assam ? '<span class="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#fbf1d8] text-[#8c5a00] border border-[#edd9a6]">Assam</span>' : ''}
                </div>
                <div class="flex flex-wrap items-center gap-2 no-print">
                  ${typeof getFreqIndicatorHtml === "function" ? getFreqIndicatorHtml(m) : ""}
                  ${window.FlashcardUI && window.FlashcardEngine && window.FlashcardEngine.canOpenQuestion(m) && (m.topic === "ii" || m.topic === "v" || m.topic === "iii" || !qIsQuarantined(m)) ? window.FlashcardUI.createButtonHTML(m.id, "+ Flashcard", isWrongAttempt ? "incorrect" : (hasAttempted ? "correct" : "unknown")) : ""}
                <button type="button" data-open-qnote="${esc(m.id)}" class="btn-outline-sage px-2.5 py-1 text-[11.5px]">${hasNote ? "Question note •" : "Question note"}</button>
                  <button type="button" data-col-trigger="${esc(m.id)}" class="col-plus-btn ${hasAnyCol ? "has-any" : ""}" title="Add to collection">+</button>
                </div>
              </div>

              <div class="text-[14px] font-semibold text-[#1d2f30] leading-relaxed mb-3">${formatPreStem(m)}</div>

              ${qIsQuarantined(m) ? "" : `<div class="pre-opts-grid ${singleCol ? "is-single-col" : ""}">${optsHtml}</div>`}
              ${qIsQuarantined(m) ? "" : explHtml}
              ${qIsQuarantined(m) ? "" : recallHtml}

              <div class="flex flex-wrap items-center justify-between gap-2 mt-3 pt-2.5 border-t border-[#edf2f0] no-print">
                <div class="flex flex-wrap items-center gap-3">
                  <label class="inline-flex items-center gap-1.5 cursor-pointer text-[12px] font-medium ${st.studied ? "text-[#2d6a56]" : "text-[#607371]"}">
                    <input type="checkbox" class="cb-custom cb-studied !w-3.5 !h-3.5" data-pre-cb="${esc(m.id)}" data-pre-field="studied" ${st.studied ? "checked" : ""} />
                    Studied
                  </label>
                  <label class="inline-flex items-center gap-1.5 cursor-pointer text-[12px] font-medium ${st.revised ? "text-[#1d2f30]" : "text-[#607371]"}">
                    <input type="checkbox" class="cb-custom cb-revised !w-3.5 !h-3.5" data-pre-cb="${esc(m.id)}" data-pre-field="revised" ${st.revised ? "checked" : ""} />
                    Revised
                  </label>
                  ${colsHtml}
                </div>
                <button type="button" data-open-focus-id="${esc(m.id)}" class="text-[11.5px] font-semibold text-[#4e7069] hover:underline cursor-pointer">Open in Focus View</button>
              </div>
            </div>`;
          }).join("");

          bindMcqCardActions(listEl);
        }

        if (totalPages <= 1) {
          pagEl.innerHTML = "";
        } else {
          pagEl.innerHTML = `
            <button type="button" id="prePrev" ${prePage <= 1 ? "disabled" : ""} class="btn-outline-sage px-4 py-1.5 text-[12px]">Previous</button>
            <span class="text-[12px] text-[#607371] px-2">Page ${prePage} of ${totalPages}</span>
            <button type="button" id="preNext" ${prePage >= totalPages ? "disabled" : ""} class="btn-sage px-4 py-1.5 text-[12px]">Next page</button>
          `;
          document.getElementById("prePrev").addEventListener("click", () => { if (prePage > 1) { prePage--; renderPrelimsView(); window.scrollTo({ top: 0, behavior: "smooth" }); } });
          document.getElementById("preNext").addEventListener("click", () => { if (prePage < totalPages) { prePage++; renderPrelimsView(); window.scrollTo({ top: 0, behavior: "smooth" }); } });
        }
      }
    }

function bindMcqCardActions(container) {
      container.querySelectorAll("[data-pre-pick]").forEach(btn => {
        btn.addEventListener("click", () => {
          handlePrelimsOptionClick(btn.getAttribute("data-pre-pick"), btn.getAttribute("data-pre-letter"));
        });
      });
      container.querySelectorAll("[data-pre-cb]").forEach(cb => {
        cb.addEventListener("change", e => {
          const id = e.target.getAttribute("data-pre-cb");
          const field = e.target.getAttribute("data-pre-field");
          if (!state[id]) state[id] = { studied: false, revised: false, note: "" };
          state[id][field] = e.target.checked;
          if (field === "revised" && e.target.checked) state[id].studied = true;
          saveState();
          renderPrelimsView();
        });
      });
      container.querySelectorAll("[data-col-trigger]").forEach(btn => {
        btn.addEventListener("click", e => {
          e.stopPropagation();
          openCollectionPopover(btn.getAttribute("data-col-trigger"), btn);
        });
      });
      container.querySelectorAll("[data-open-qnote]").forEach(btn => {
        btn.addEventListener("click", () => {
          openQuestionNote(btn.getAttribute("data-open-qnote"));
        });
      });
      container.querySelectorAll("[data-open-focus-id]").forEach(btn => {
        btn.addEventListener("click", () => {
          const qid = btn.getAttribute("data-open-focus-id");
          const idx = preLastFiltered.findIndex(x => x.id === qid);
          preFocusIdx = idx >= 0 ? idx : 0;
          preViewMode = "focus";
          renderPrelimsView();
          window.scrollTo({ top: 0, behavior: "smooth" });
        });
      });
    }

function openCollectionPopover(qid, anchorEl) {
      if (!colPopover || !anchorEl) return;
      if (activePopoverQid === qid && !colPopover.classList.contains("hidden")) {
        closeCollectionPopover();
        return;
      }
      activePopoverQid = qid;
      colPopover.querySelectorAll("[data-col-check]").forEach(cb => {
        cb.checked = isInCollection(qid, cb.getAttribute("data-col-check"));
      });
      colPopover.classList.remove("hidden");

      const rect = anchorEl.getBoundingClientRect();
      const popW = 224;
      const popH = 190;
      let left = rect.right - popW;
      if (left < 12) left = 12;
      if (left + popW > window.innerWidth - 12) left = window.innerWidth - popW - 12;
      let top = rect.bottom + 8;
      if (top + popH > window.innerHeight - 12) top = Math.max(12, rect.top - popH - 8);
      colPopover.style.left = `${left}px`;
      colPopover.style.top = `${top}px`;
    }

function closeCollectionPopover() {
      if (colPopover) colPopover.classList.add("hidden");
      activePopoverQid = null;
    }
