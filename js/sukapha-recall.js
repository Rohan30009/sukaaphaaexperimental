(function(){
  const ECO_STATES = [
    "Not started",
    "Reading in progress",
    "Reading completed",
    "Needs recall",
    "Reassessment due",
    "Reinforcement in progress",
    "Mastered"
  ];

  function escE(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
  }

  function loadEcoState() {
    try { return JSON.parse(SukaphaStore.getItem(ECONOMY_RECALL_STATE_KEY) || "{}") || {}; } catch (e) { return {}; }
  }
  function saveEcoState(st) {
    try { SukaphaStore.setItem(ECONOMY_RECALL_STATE_KEY, JSON.stringify(st)); } catch (e) {}
  }

  let _allMcqMap = null;
  function getAllMcqMap() {
    if (_allMcqMap) return _allMcqMap;
    _allMcqMap = new Map();
    if (typeof PRELIMS_MCQS !== "undefined") {
      PRELIMS_MCQS.forEach(q => _allMcqMap.set(q.id, q));
    }
    return _allMcqMap;
  }

  function getEcoProgress(mid) {
    const st = loadEcoState();
    return st[mid] || {
      status: "Not started",
      readingStarted: false,
      readingCompleted: false,
      masteryDemonstrated: false,
      wrongCount: 0,
      rightCount: 0,
      recallRecommendedCount: 0,
      reinforcementAttempts: 0,
      lastUpdated: null
    };
  }
  function updateEcoProgress(mid, patch) {
    const st = loadEcoState();
    const cur = getEcoProgress(mid);
    st[mid] = Object.assign({}, cur, patch, { lastUpdated: new Date().toISOString() });
    saveEcoState(st);
    refreshEcoBadges();
    return st[mid];
  }

  // ---- GENERALISED CROSS-SUBJECT RECALL API ----
  window.getRecallModule = function(questionId) {
    const q = typeof questionId === "string" ? getAllMcqMap().get(questionId) : questionId;
    if (!q) return null;
    if(q.currentRecallModuleId)return CURRENT_RECALL_BANK.modules[q.currentRecallModuleId]||null;
    if(q.aptitudeRecallModuleId)return APTITUDE_RECALL_BANK.modules[q.aptitudeRecallModuleId]||null;
    if (q.economyRecallModuleId && typeof ECONOMY_RECALL_BANK !== "undefined" && ECONOMY_RECALL_BANK.modules[q.economyRecallModuleId]) {
      return ECONOMY_RECALL_BANK.modules[q.economyRecallModuleId];
    }
    if (q.polityRecallModuleId && typeof POLITY_RECALL_BANK !== "undefined" && POLITY_RECALL_BANK.modules[q.polityRecallModuleId]) {
      return POLITY_RECALL_BANK.modules[q.polityRecallModuleId];
    }
    if (q.geographyRecallModuleId && typeof GEOGRAPHY_RECALL_BANK !== "undefined" && GEOGRAPHY_RECALL_BANK.modules[q.geographyRecallModuleId]) {
      return GEOGRAPHY_RECALL_BANK.modules[q.geographyRecallModuleId];
    }
    if (q.environmentRecallModuleId && typeof ENVIRONMENT_RECALL_BANK !== "undefined" && ENVIRONMENT_RECALL_BANK.modules[q.environmentRecallModuleId]) {
      return ENVIRONMENT_RECALL_BANK.modules[q.environmentRecallModuleId];
    }
    if (q.historyRecallModuleId && typeof HISTORY_RECALL_BANK !== "undefined" && HISTORY_RECALL_BANK.modules[q.historyRecallModuleId]) {
      return HISTORY_RECALL_BANK.modules[q.historyRecallModuleId];
    }
    if (q.scienceRecallModuleId && typeof SCIENCE_RECALL_BANK !== "undefined" && SCIENCE_RECALL_BANK.modules[q.scienceRecallModuleId]) {
      return SCIENCE_RECALL_BANK.modules[q.scienceRecallModuleId];
    }
    return null;
  };

  window.getRecallProgress = function(moduleId) {
    if (!moduleId) return null;
    if(moduleId.startsWith("CA-M"))return window.getCaRecallProgress?.(moduleId);
    if(moduleId.startsWith("APT-M"))return window.getAptRecallProgress?.(moduleId);
    if (moduleId.startsWith("ECO-M")) return getEcoProgress(moduleId);
    if(moduleId.startsWith("CA-M"))return window.smOpenCaRecallModal?.(moduleId);
    if(moduleId.startsWith("APT-M"))return window.smOpenAptRecallModal?.(moduleId);
    if (moduleId.startsWith("POL-M") && typeof window.getPolityRecallProgress === "function") {
      return window.getPolityRecallProgress(moduleId);
    }
    if (moduleId.startsWith("GEO-M") && typeof window.getGeoRecallProgress === "function") {
      return window.getGeoRecallProgress(moduleId);
    }
    if (moduleId.startsWith("ENV-M") && typeof window.getEnvRecallProgress === "function") {
      return window.getEnvRecallProgress(moduleId);
    }
    if (moduleId.startsWith("HIS-M") && typeof window.getHistRecallProgress === "function") {
      return window.getHistRecallProgress(moduleId);
    }
    if (moduleId.startsWith("SCI-M") && typeof window.getSciRecallProgress === "function") {
      return window.getSciRecallProgress(moduleId);
    }
    return null;
  };

  window.getRelatedQuestions = function(moduleId, excludeQid) {
    const mod = moduleId?.startsWith("CA-M") ? CURRENT_RECALL_BANK.modules[moduleId] : moduleId?.startsWith("APT-M") ? APTITUDE_RECALL_BANK.modules[moduleId] : (moduleId && moduleId.startsWith("HIS-M"))
      ? (typeof HISTORY_RECALL_BANK !== "undefined" ? HISTORY_RECALL_BANK.modules[moduleId] : null)
      : (moduleId && moduleId.startsWith("ENV-M"))
      ? (typeof ENVIRONMENT_RECALL_BANK !== "undefined" ? ENVIRONMENT_RECALL_BANK.modules[moduleId] : null)
      : (moduleId && moduleId.startsWith("SCI-M"))
        ? (typeof SCIENCE_RECALL_BANK !== "undefined" ? SCIENCE_RECALL_BANK.modules[moduleId] : null)
        : (moduleId && moduleId.startsWith("GEO-M"))
          ? (typeof GEOGRAPHY_RECALL_BANK !== "undefined" ? GEOGRAPHY_RECALL_BANK.modules[moduleId] : null)
          : (moduleId && moduleId.startsWith("ECO-M"))
            ? (typeof ECONOMY_RECALL_BANK !== "undefined" ? ECONOMY_RECALL_BANK.modules[moduleId] : null)
            : (typeof POLITY_RECALL_BANK !== "undefined" ? POLITY_RECALL_BANK.modules[moduleId] : null);
    if (!mod) return [];
    const byId = getAllMcqMap();
    return (mod.associated_question_ids || [])
      .filter(id => id !== excludeQid)
      .map(id => byId.get(id))
      .filter(Boolean);
  };

  window.recordUnifiedRecallAttempt = function(qid, isCorrect) {
    const q = getAllMcqMap().get(qid);
    if (!q) return;
    if(q.currentRecallModuleId)window.recordCaAttemptFromCanonical?.(qid,isCorrect);
    if(q.aptitudeRecallModuleId)window.recordAptAttemptFromCanonical?.(qid,isCorrect);
    if (q.polityRecallModuleId && typeof window.recordPolityAttemptFromCanonical === "function") {
      window.recordPolityAttemptFromCanonical(qid, isCorrect);
    }
    if (q.geographyRecallModuleId && typeof window.recordGeoAttemptFromCanonical === "function") {
      window.recordGeoAttemptFromCanonical(qid, isCorrect);
    }
    if (q.environmentRecallModuleId && typeof window.recordEnvAttemptFromCanonical === "function") {
      window.recordEnvAttemptFromCanonical(qid, isCorrect);
    }
    if (q.historyRecallModuleId && typeof window.recordHistAttemptFromCanonical === "function") {
      window.recordHistAttemptFromCanonical(qid, isCorrect);
    }
    if (q.scienceRecallModuleId && typeof window.recordSciAttemptFromCanonical === "function") {
      window.recordSciAttemptFromCanonical(qid, isCorrect);
    }
    if (q.economyRecallModuleId && typeof ECONOMY_RECALL_BANK !== "undefined" && ECONOMY_RECALL_BANK.modules[q.economyRecallModuleId]) {
      const mid = q.economyRecallModuleId;
      const cur = getEcoProgress(mid);
      const next = Object.assign({}, cur);
      if (isCorrect) {
        next.rightCount = (next.rightCount || 0) + 1;
        if (next.readingCompleted) next.reinforcementAttempts = (next.reinforcementAttempts || 0) + 1;
        if (next.rightCount >= 2 && next.rightCount > next.wrongCount) {
          next.masteryDemonstrated = true;
          next.status = next.readingCompleted ? "Mastered" : "Reinforcement in progress";
        }
      } else {
        next.wrongCount = (next.wrongCount || 0) + 1;
        next.recallRecommendedCount = (next.recallRecommendedCount || 0) + 1;
        next.masteryDemonstrated = false;
        next.status = next.readingCompleted ? "Reassessment due" : "Needs recall";
      }
      updateEcoProgress(mid, next);
    }
  };

  window.launchRecallPractice = function(mid) {
    const isHis = mid.startsWith("HIS-M");
    const isEnv = mid.startsWith("ENV-M");
    const isSci = mid.startsWith("SCI-M");
    const isGeo = mid.startsWith("GEO-M");
    const isEco = mid.startsWith("ECO-M");
    const mod = mid.startsWith("CA-M") ? CURRENT_RECALL_BANK.modules[mid] : mid.startsWith("APT-M") ? APTITUDE_RECALL_BANK.modules[mid] : isHis ? HISTORY_RECALL_BANK.modules[mid] : (isEnv ? ENVIRONMENT_RECALL_BANK.modules[mid] : (isSci ? SCIENCE_RECALL_BANK.modules[mid] : (isGeo ? GEOGRAPHY_RECALL_BANK.modules[mid] : (isEco ? ECONOMY_RECALL_BANK.modules[mid] : POLITY_RECALL_BANK.modules[mid]))));
    if (!mod) return;
    preSubject = mid.startsWith("CA-M") ? "i" : mid.startsWith("APT-M") ? "viii" : isHis ? "ii" : (isEnv ? "vi" : (isSci ? "vii" : (isGeo ? "iii" : (isEco ? "v" : "iv"))));
    preSubtopic = mid.startsWith("CA-M") ? "all" : mod.parent_topic_id || "all";
    prePracticeCollection = null;
    const topSel = document.getElementById("preFilterTopic");
    if (topSel) topSel.value = preSubject;
    const mSel = document.getElementById("preFilterMicrotopic");
    if (mSel) mSel.value = "all";
    for (const id of ["preFilterYear","preFilterExamYear","preFilterAssam","preFilterStatus","preFilterCollection"]) {
      const el=document.getElementById(id); if(el) el.value="all";
    }
    const search=document.getElementById("preSearch"); if(search)search.value="";
    if (!getQbPool(preQb).some(q => q.topic === preSubject && (q.currentRecallModuleId || q.aptitudeRecallModuleId || q.historyRecallModuleId || q.environmentRecallModuleId || q.scienceRecallModuleId || q.geographyRecallModuleId || q.economyRecallModuleId || q.polityRecallModuleId) === mid)) preQb = "all_qb";
    prePage = 1; preFocusIdx = 0;
    populateMicrotopicSelect();
    if (mSel) mSel.value = mid.startsWith("CA-M") ? mod.title : mid;
    closeMicrotopicDropdown();
    switchView("prelims");
    renderPrelimsView();
  };

  window.openRecallReader = async function(moduleId, questionId, opts) {
    if (moduleId && moduleId.startsWith("ECO-M") && !(await loadRecallForReader("economy"))) return;
    if (!moduleId) return;
    if(moduleId.startsWith("CA-M"))return window.smOpenCaRecallModal?.(moduleId);
    if(moduleId.startsWith("APT-M"))return window.smOpenAptRecallModal?.(moduleId);
    if (moduleId.startsWith("POL-M") && typeof window.smOpenPolityRecallModal === "function") {
      window.smOpenPolityRecallModal(moduleId, questionId, opts);
      return;
    }
    if (moduleId.startsWith("GEO-M") && typeof window.smOpenGeoRecallModal === "function") {
      window.smOpenGeoRecallModal(moduleId, questionId, opts);
      return;
    }
    if (moduleId.startsWith("ENV-M") && typeof window.smOpenEnvRecallModal === "function") {
      window.smOpenEnvRecallModal(moduleId, questionId, opts);
      return;
    }
    if (moduleId.startsWith("HIS-M") && typeof window.smOpenHistRecallModal === "function") {
      window.smOpenHistRecallModal(moduleId, questionId, opts);
      return;
    }
    if (moduleId.startsWith("SCI-M") && typeof window.smOpenSciRecallModal === "function") {
      window.smOpenSciRecallModal(moduleId, questionId, opts);
      return;
    }
    if (!moduleId.startsWith("ECO-M") || typeof ECONOMY_RECALL_BANK === "undefined") return;
    const mod = ECONOMY_RECALL_BANK.modules[moduleId];
    if (!mod) return;

    const prog0 = getEcoProgress(moduleId);
    if (!prog0.readingStarted) {
      updateEcoProgress(moduleId, {
        readingStarted: true,
        status: prog0.status === "Not started" ? "Reading in progress" : prog0.status
      });
    }
    const prog = getEcoProgress(moduleId);
    const existing = document.getElementById("ecoRecallModalBackdrop");
    if (existing) existing.remove();

    const savedScrollY = window.scrollY;
    const rl = mod.reading_levels;
    const cr = rl.concept_revision;
    const activeTab = ["quick","concept","sources"].includes(opts?.tab) ? opts.tab : "quick";

    const backdrop = document.createElement("div");
    backdrop.id = "ecoRecallModalBackdrop";
    backdrop.style.cssText = "position:fixed;inset:0;z-index:9999;background:rgba(15,23,42,0.58);display:flex;align-items:center;justify-content:center;padding:16px;backdrop-filter:blur(3px);";

    const sectionsHtml = (cr.sections || []).map(s =>
      `<section style="margin:0 0 18px;"><h4 style="margin:0 0 5px;color:#0f4c5c;font-size:15px;">${escE(s.heading)}</h4>
      <div style="white-space:pre-line;">${escE(s.text)}</div></section>`
    ).join("");
    const tableHtml = (cr.comparison_tables || []).map(table =>
      `<div style="margin:12px 0;overflow-x:auto;"><table style="width:100%;border-collapse:collapse;font-size:12.5px;">
        <thead><tr style="background:#edf5f5;text-align:left;">${table.headers.map(h => `<th scope="col" style="padding:8px;border:1px solid #cbd5e1;">${escE(h)}</th>`).join("")}</tr></thead>
        <tbody>${table.rows.map(row => `<tr>${row.map(cell => `<td style="padding:8px;border:1px solid #cbd5e1;vertical-align:top;">${escE(cell)}</td>`).join("")}</tr>`).join("")}</tbody>
      </table></div>`
    ).join("");
    const factsHtml = (cr.essential_facts || []).length ? `<section style="margin:16px 0;"><h4 style="margin:0 0 5px;color:#0f4c5c;font-size:15px;">Essential facts</h4><ul style="padding-left:20px;margin:0;">${cr.essential_facts.map(f => `<li>${escE(f)}</li>`).join("")}</ul></section>` : "";
    const trapsHtml = (cr.traps || []).length ? `<section style="margin:16px 0;padding:12px 14px;background:#fef2f2;border-radius:8px;"><h4 style="margin:0 0 8px;color:#991b1b;font-size:15px;">Frequently confused / exam traps</h4>${cr.traps.map(t => `<div style="margin:8px 0;"><strong style="color:#991b1b;">${escE(t.misconception)}</strong><div>${escE(t.correction)}</div></div>`).join("")}</section>` : "";
    const recallHtml = (cr.active_recall || []).length ? `<section style="margin:18px 0;"><h4 style="margin:0 0 8px;color:#0f4c5c;font-size:15px;">Active recall — try before revealing</h4>${cr.active_recall.map(a => `<details style="margin:6px 0;border:1px solid #d5e4e5;border-radius:8px;padding:9px 12px;"><summary style="cursor:pointer;font-weight:600;">${escE(a.question)}</summary><div style="padding-top:8px;white-space:pre-line;color:#164e63;">${escE(a.answer)}</div></details>`).join("")}</section>` : "";
    const limitationsHtml = (rl.limitations || []).length ? `<section style="margin:12px 0;padding:10px 12px;border-radius:8px;background:#fff8e7;color:#854d0e;"><strong>Source or coverage notes</strong><ul style="margin:4px 0 0;padding-left:20px;">${rl.limitations.map(l => `<li>${escE(l)}</li>`).join("")}</ul></section>` : "";
    const srcHtml = (rl.source_reference || []).map(s => {
      const url = /^https?:\/\//i.test(s.url || "") ? s.url : "";
      const pages = [s.printed_pages ? "Printed pp. " + s.printed_pages : "", s.pdf_pages ? "PDF pp. " + s.pdf_pages : ""].filter(Boolean).join(" · ");
      return `<div style="padding:12px;border:1px solid #e2e8f0;border-radius:8px;margin-bottom:8px;background:#f8fafc;overflow-wrap:anywhere;">
        <div style="font-weight:700;color:#0f172a;">${escE(s.title)}${s.author ? " — "+escE(s.author) : ""}</div>
        <div style="font-size:12px;color:#475569;">${[s.edition,s.chapter,s.section].filter(Boolean).map(escE).join(" · ")}</div>
        ${pages ? `<div style="font-size:12px;color:#0f766e;">${escE(pages)}</div>` : ""}
        ${s.scope ? `<div style="margin-top:4px;">${escE(s.scope)}</div>` : ""}
        <div style="font-size:12px;color:#475569;">${escE(s.verification_status)}${s.reference_date ? " · Publication/reference: "+escE(s.reference_date) : ""}${s.verification_date ? " · Checked: "+escE(s.verification_date) : ""}</div>
        ${url ? `<a href="${escE(url)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;margin-top:5px;color:#0f4c5c;font-weight:700;">Open source ↗</a>` : ""}
      </div>`;
    }).join("") || '<p>No verified source reference is available for this module.</p>';

    const relQs = window.getRelatedQuestions(moduleId, questionId).slice(0, 6);
    const relHtml = relQs.map(rq =>
      `<div style="padding:8px 10px;border:1px solid #e2e8f0;border-radius:8px;margin-bottom:6px;background:#fff;">
        <div style="font-size:11px;font-weight:700;color:#475569;">${escE(rq.exam)} · ${escE(rq.year)} · Q${escE(rq.qnum)}</div>
        <div style="font-size:12.5px;color:#1e293b;margin-top:2px;">${escE(String(rq.stem||"").slice(0,180))}${String(rq.stem||"").length>180?"…":""}</div>
      </div>`
    ).join("") || '<div style="font-size:12.5px;color:#64748b;">No additional linked PYQs.</div>';

    const close = () => {
      if (backdrop.parentNode) backdrop.remove();
      window.scrollTo({ top: savedScrollY });
    };

    backdrop.innerHTML = `
      <div style="background:#fff;border-radius:16px;max-width:950px;width:100%;max-height:90vh;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 24px 60px rgba(0,0,0,0.28);">
        <div style="padding:16px 20px;background:linear-gradient(135deg,#0f4c5c,#1d6f82);color:#fff;display:flex;justify-content:space-between;align-items:flex-start;gap:12px;">
          <div>
            <div style="font-size:11px;text-transform:uppercase;letter-spacing:.08em;opacity:.85;">Economics Recall Module · ${escE(mod.module_id)} · ${escE(mod.parent_topic_title)}</div>
            <h3 style="margin:4px 0 0;font-size:18px;font-weight:800;line-height:1.25;">${escE(mod.title)}</h3>
            <div style="font-size:11.5px;opacity:.9;margin-top:4px;">${escE(mod.optional_mains_link)} · ${mod.question_count} linked PYQs · Status: <strong>${escE(prog.status)}</strong></div>
          </div>
          <button id="ecoCloseBtn" style="background:rgba(255,255,255,0.18);border:none;color:#fff;border-radius:8px;padding:6px 10px;cursor:pointer;font-weight:700;">✕</button>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;padding:10px 20px;border-bottom:1px solid #e2e8f0;background:#f8fafc;">
          <button data-etab="quick" class="eco-tab-btn" style="padding:6px 12px;border-radius:999px;border:1px solid #cbd5e1;font-size:12px;font-weight:700;cursor:pointer;">Quick Recall</button>
          <button data-etab="concept" class="eco-tab-btn" style="padding:6px 12px;border-radius:999px;border:1px solid #cbd5e1;font-size:12px;font-weight:700;cursor:pointer;">Concept Revision</button>
          <button data-etab="sources" class="eco-tab-btn" style="padding:6px 12px;border-radius:999px;border:1px solid #cbd5e1;font-size:12px;font-weight:700;cursor:pointer;">Source References</button>
        </div>
        <div id="ecoModalBody" style="padding:18px 20px;overflow-y:auto;overflow-wrap:anywhere;min-height:0;flex:1;line-height:1.58;font-size:13.5px;color:#1e293b;">
          <div data-epane="quick" style="display:none;">
            <div style="padding:14px 16px;background:#fefce8;border:1px solid #fde047;border-radius:10px;font-size:14px;font-weight:500;white-space:pre-line;">${escE(rl.quick_recall)}</div>
          </div>
          <div data-epane="concept">
            ${sectionsHtml}
            ${tableHtml}
            ${factsHtml}
            ${trapsHtml}
            ${recallHtml}
            <div style="margin-top:14px;"><strong>Related PYQs (${mod.question_count} total):</strong><div style="margin-top:6px;">${relHtml}</div></div>
          </div>
          <div data-epane="sources" style="display:none;">
            ${srcHtml}
            ${limitationsHtml}
          </div>
        </div>
        <div style="padding:12px 20px;border-top:1px solid #e2e8f0;background:#f8fafc;display:flex;flex-wrap:wrap;gap:8px;justify-content:space-between;align-items:center;">
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button id="ecoMarkReadBtn" style="padding:7px 14px;border-radius:8px;border:none;background:#15803d;color:#fff;font-size:12.5px;font-weight:700;cursor:pointer;">${prog.readingCompleted ? "✓ Reading Completed" : "Mark Reading Completed"}</button>
            ${window.FlashcardUI ? '<button id="ecoModuleFlashcardBtn" type="button" class="fc-trigger-btn">+ Concept Flashcards</button>' : ""}
            <button id="ecoPracticeBtn" style="padding:7px 14px;border-radius:8px;border:1px solid #0f4c5c;background:#fff;color:#0f4c5c;font-size:12.5px;font-weight:700;cursor:pointer;">Practise Related Questions</button>
          </div>
          <button id="ecoBackBtn" style="padding:7px 14px;border-radius:8px;border:1px solid #cbd5e1;background:#fff;color:#334155;font-size:12.5px;font-weight:700;cursor:pointer;">Close / Back to Question</button>
        </div>
      </div>
    `;

    document.body.appendChild(backdrop);

    const setTab = (t) => {
      backdrop.querySelector("#ecoModalBody").scrollTop = 0;
      backdrop.querySelectorAll("[data-epane]").forEach(p => { p.style.display = p.getAttribute("data-epane") === t ? "block" : "none"; });
      backdrop.querySelectorAll(".eco-tab-btn").forEach(b => {
        const active = b.getAttribute("data-etab") === t;
        b.style.background = active ? "#0f4c5c" : "#fff";
        b.style.color = active ? "#fff" : "#334155";
        b.style.borderColor = active ? "#0f4c5c" : "#cbd5e1";
      });
    };
    setTab(activeTab);

    backdrop.querySelectorAll(".eco-tab-btn").forEach(b => b.onclick = () => setTab(b.getAttribute("data-etab")));
    backdrop.querySelector("#ecoCloseBtn").onclick = close;
    backdrop.querySelector("#ecoBackBtn").onclick = close;
    backdrop.onclick = (e) => { if (e.target === backdrop) close(); };
    backdrop.querySelector("#ecoMarkReadBtn").onclick = () => {
      const cur = getEcoProgress(moduleId);
      const next = updateEcoProgress(moduleId, {
        readingCompleted: true,
        status: cur.masteryDemonstrated ? "Mastered" : "Reading completed"
      });
      backdrop.querySelector("#ecoMarkReadBtn").textContent = "✓ Reading Completed";
    };
    const ecoFlashcardBtn = backdrop.querySelector("#ecoModuleFlashcardBtn");
    if (ecoFlashcardBtn) ecoFlashcardBtn.onclick = () => window.FlashcardUI.openForModule(moduleId);
    backdrop.querySelector("#ecoPracticeBtn").onclick = () => {
      close();
      window.launchRecallPractice(moduleId);
    };
  };

  window.renderRecallButton = function(questionId, attemptState, opts) {
    const q = typeof questionId === "string" ? getAllMcqMap().get(questionId) : questionId;
    if (!q) return "";
    const mod = window.getRecallModule(q);
    if (!mod) return "";
    const isGeo = mod.module_id.startsWith("GEO-M");
    const isEco = mod.module_id.startsWith("ECO-M");
    const recommend = (opts && opts.recommend != null) ? Boolean(opts.recommend) : (attemptState === "wrong" || attemptState === "skipped");
    const label = (opts && opts.label) || "Recall Note";
    const reason = (opts && opts.reason) || (attemptState === "skipped" ? "Unattempted — Recall recommended" : "Recall recommended");
    const bg = isGeo ? "#166534" : (isEco ? "#0f4c5c" : "#1e3a5f");
    const badge = recommend
      ? `<span style="margin-left:6px;font-size:10.5px;font-weight:700;color:#b45309;background:#fef3c7;border:1px solid #fcd34d;padding:2px 7px;border-radius:999px;">${escE(reason)}</span>`
      : "";
    return `<div style="margin-top:8px;display:flex;align-items:center;flex-wrap:wrap;gap:4px;">
      <button type="button" onclick="window.openRecallReader('${escE(mod.module_id)}','${escE(q.id)}')" style="display:inline-flex;align-items:center;gap:5px;padding:5px 11px;border-radius:8px;border:none;background:${bg};color:#fff;font-size:11.5px;font-weight:700;cursor:pointer;">
        📘 ${escE(label)} <span style="opacity:.85;font-weight:500;">(${escE(mod.module_id)})</span>
      </button>${badge}
    </div>`;
  };

  // ---- ECONOMICS STUDY CENTRE ----
  function getEcoStats() {
    const mids = Object.keys(ECONOMY_RECALL_BANK.modules);
    let read = 0, mastered = 0, needs = 0;
    mids.forEach(m => {
      const p = getEcoProgress(m);
      if (p.readingCompleted) read++;
      if (p.masteryDemonstrated) mastered++;
      if (p.status === "Needs recall" || p.status === "Reassessment due") needs++;
    });
    return { total: mids.length, read, mastered, needs };
  }

  function renderEconomyStudyCentre() {
    const sc = document.getElementById("economyStudyCentreView");
    if (!sc) return;
    const stats = getEcoStats();
    const q = (document.getElementById("ecoScSearch")?.value || "").toLowerCase();
    const pf = document.getElementById("ecoScParent")?.value || "";
    const sf = document.getElementById("ecoScStatus")?.value || "";

    const mods = Object.values(ECONOMY_RECALL_BANK.modules).filter(m => {
      if (pf && m.parent_topic_id !== pf) return false;
      const p = getEcoProgress(m.module_id);
      if (sf && p.status !== sf) return false;
      if (q && !(m.title.toLowerCase().includes(q) || m.parent_topic_title.toLowerCase().includes(q) || (m.reading_levels.quick_recall||"").toLowerCase().includes(q))) return false;
      return true;
    });

    const pOpts = ECONOMY_TAXONOMY.parent_topics.map(t => `<option value="${escE(t.topic_id)}" ${pf===t.topic_id?"selected":""}>${escE(t.topic_id)} · ${escE(t.title)}</option>`).join("");
    const sOpts = ECO_STATES.map(s => `<option value="${escE(s)}" ${sf===s?"selected":""}>${escE(s)}</option>`).join("");

    const cards = mods.map(m => {
      const p = getEcoProgress(m.module_id);
      const pillBg = p.masteryDemonstrated ? "#dcfce7;color:#166534" : (p.readingCompleted ? "#dbeafe;color:#1e40af" : (p.status==="Needs recall"||p.status==="Reassessment due" ? "#fef3c7;color:#92400e" : "#f1f5f9;color:#475569"));
      return `<div style="border:1px solid #e2e8f0;border-radius:12px;padding:14px;background:#fff;display:flex;flex-direction:column;gap:6px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
          <span style="font-size:11px;font-weight:700;color:#0f4c5c;">${escE(m.module_id)} · ${escE(m.parent_topic_id)}</span>
          <span style="font-size:10.5px;font-weight:700;padding:2px 8px;border-radius:999px;background:${pillBg};">${escE(p.status)}</span>
        </div>
        <div style="font-weight:700;font-size:14px;color:#0f172a;line-height:1.3;">${escE(m.title)}</div>
        <div style="font-size:12px;color:#475569;line-height:1.45;">${escE(String(m.reading_levels.quick_recall||"").slice(0,120))}…</div>
        <div style="margin-top:auto;padding-top:6px;display:flex;justify-content:space-between;align-items:center;font-size:11.5px;color:#64748b;">
          <span>${m.question_count} PYQs · Wrong: ${p.wrongCount}</span>
          <button onclick="window.openRecallReader('${escE(m.module_id)}')" style="padding:4px 10px;border-radius:7px;border:none;background:#0f4c5c;color:#fff;font-size:11.5px;font-weight:700;cursor:pointer;">Open Recall</button>
        </div>
      </div>`;
    }).join("");

    sc.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:14px;">
        <div>
          <button id="ecoScBackHub" style="border:1px solid #cbd5e1;background:#fff;border-radius:8px;padding:5px 11px;font-size:12px;font-weight:700;cursor:pointer;margin-bottom:6px;">← Back to Study Material</button>
          <h2 style="margin:0;font-size:22px;font-weight:800;color:#0f172a;">Economics & Social Development Study Centre</h2>
          <p style="margin:2px 0 0;font-size:13px;color:#475569;">${ECONOMY_TAXONOMY.total_parent_topics} parent topics · ${ECONOMY_RECALL_BANK.total_modules} recall modules · ${ECONOMY_RECALL_BANK.total_mapped_questions} mapped PYQs · Vivek Singh (7th Ed.) & Sanjiv Verma</p>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <div style="background:#eff6ff;border:1px solid #bfdbfe;border-radius:10px;padding:6px 12px;font-size:12px;"><strong>${stats.read}/${stats.total}</strong> Read</div>
          <div style="background:#dcfce7;border:1px solid #86efac;border-radius:10px;padding:6px 12px;font-size:12px;"><strong>${stats.mastered}</strong> Mastered</div>
          <div style="background:#fef3c7;border:1px solid #fde047;border-radius:10px;padding:6px 12px;font-size:12px;"><strong>${stats.needs}</strong> Needs Recall</div>
        </div>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px;">
        <input id="ecoScSearch" value="${escE(q)}" placeholder="Search Economics microtopics or concepts…" style="flex:1;min-width:200px;padding:8px 12px;border:1px solid #cbd5e1;border-radius:8px;font-size:13px;" />
        <select id="ecoScParent" style="padding:8px 10px;border:1px solid #cbd5e1;border-radius:8px;font-size:12.5px;"><option value="">All 24 Parent Topics</option>${pOpts}</select>
        <select id="ecoScStatus" style="padding:8px 10px;border:1px solid #cbd5e1;border-radius:8px;font-size:12.5px;"><option value="">All Statuses</option>${sOpts}</select>
      </div>
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(265px,1fr));gap:12px;">${cards || '<div style="color:#64748b;font-size:13px;">No matching modules found.</div>'}</div>
    `;

    sc.querySelector("#ecoScBackHub").onclick = () => {
      sc.classList.add("hidden");
      smShowSubView("hub");
    };
    sc.querySelector("#ecoScSearch").oninput = renderEconomyStudyCentre;
    sc.querySelector("#ecoScParent").onchange = renderEconomyStudyCentre;
    sc.querySelector("#ecoScStatus").onchange = renderEconomyStudyCentre;
  }

  function injectEconomyHubCard() {
    const smView = document.getElementById("view-study-material");
    const hub = document.getElementById("smHubView");
    if (!smView || !hub) return;
    if (!document.getElementById("economyStudyCentreView")) {
      const div = document.createElement("div");
      div.id = "economyStudyCentreView";
      div.className = "hidden";
      div.style.padding = "16px";
      smView.appendChild(div);
    }
    if (!document.getElementById("economyHubCard")) {
      const card = document.createElement("div");
      card.id = "economyHubCard";
      const st = getEcoStats();
      card.style.cssText = "margin-top:16px;border:1px solid #bae6fd;border-radius:16px;padding:18px;background:linear-gradient(135deg,#f0f9ff,#ecfeff);cursor:pointer;box-shadow:0 4px 16px rgba(15,76,92,0.08);";
      card.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;">
          <div>
            <div style="font-size:11px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:#0f4c5c;">Recall Knowledge Bank · v2.0</div>
            <h3 style="margin:4px 0 4px;font-size:18px;font-weight:800;color:#0f172a;">Economics & Social Development</h3>
            <p style="margin:0;font-size:13px;color:#334155;">72 source-mapped recall modules covering ${ECONOMY_RECALL_BANK.total_mapped_questions} PYQs across UPSC CSE, APSC CCE, APSC Allied, CDSE, CAPF & NDA — incl. Assam Economy (ECO-T024).</p>
          </div>
          <span id="ecoHubBadge" style="font-size:12px;font-weight:700;padding:5px 12px;border-radius:999px;background:#0f4c5c;color:#fff;">${st.read}/${st.total} Read</span>
        </div>
      `;
      card.onclick = () => {
        for (const id of ["smHubView","smExplorerView","smPracticeView","polityStudyCentreView","geographyStudyCentreView"]) {
          document.getElementById(id)?.classList.add("hidden");
        }
        const sc = document.getElementById("economyStudyCentreView");
        if (sc) { sc.classList.remove("hidden"); renderEconomyStudyCentre(); }
      };
      hub.appendChild(card);
    }
  }

  function refreshEcoBadges() {
    const b = document.getElementById("ecoHubBadge");
    if (b) { const st = getEcoStats(); b.textContent = `${st.read}/${st.total} Read`; }
    injectEcoRevisionPanel();
  }

  function injectEcoRevisionPanel() {
    const rb = document.getElementById("view-revision-bank");
    if (!rb) return;
    let panel = document.getElementById("ecoRevisionTrackerPanel");
    if (!panel) {
      panel = document.createElement("div");
      panel.id = "ecoRevisionTrackerPanel";
      panel.style.cssText = "margin:16px 0;padding:14px 16px;border:1px solid #bae6fd;border-radius:12px;background:#f0f9ff;";
      rb.prepend(panel);
    }
    const st = loadEcoState();
    const entries = Object.entries(st).filter(([mid, v]) => ECONOMY_RECALL_BANK.modules[mid] && v.status && v.status !== "Not started");
    const stats = getEcoStats();
    panel.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
        <div>
          <strong style="color:#0f4c5c;font-size:14px;">Economics Recall Progress</strong>
          <span style="margin-left:8px;font-size:12px;color:#334155;">${stats.read}/${stats.total} Read · ${stats.mastered} Mastered · ${stats.needs} Needs Recall</span>
        </div>
        <button onclick="document.querySelector('[data-view=study-material]')?.click();setTimeout(()=>document.getElementById('economyHubCard')?.click(),80);" style="padding:5px 10px;border-radius:7px;border:none;background:#0f4c5c;color:#fff;font-size:11.5px;font-weight:700;cursor:pointer;">Open Economics Centre</button>
      </div>
      ${entries.length ? `<div style="margin-top:8px;display:flex;flex-wrap:wrap;gap:6px;">${entries.slice(0,12).map(([mid,v]) => `<button onclick="window.openRecallReader('${escE(mid)}')" style="font-size:11px;padding:3px 8px;border-radius:999px;border:1px solid #7dd3fc;background:#fff;color:#0f4c5c;cursor:pointer;">${escE(mid)}: ${escE(v.status)}</button>`).join("")}</div>` : '<div style="margin-top:6px;font-size:12px;color:#64748b;">Attempt Economics MCQs to populate your personalised recall queue.</div>'}
    `;
  }

  function bootstrapEco() {
    injectEconomyHubCard();
    injectEcoRevisionPanel();
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootstrapEco);
  } else {
    bootstrapEco();
  }
  setTimeout(bootstrapEco, 400);
})();
