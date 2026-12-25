(function(){
  const RECALL_STATES = [
    "Recall recommended",
    "Reading started",
    "Reading completed",
    "Reinforcement attempted",
    "Reassessment due",
    "Mastery demonstrated"
  ];

  function loadRecallState() {
    try {
      return JSON.parse(SukaphaStore.getItem(POLITY_RECALL_STATE_KEY) || "{}") || {};
    } catch (e) { return {}; }
  }
  function saveRecallState(st) {
    try { SukaphaStore.setItem(POLITY_RECALL_STATE_KEY, JSON.stringify(st)); } catch (e) {}
  }

  window.getPolityRecallProgress = function(mid) {
    const st = loadRecallState();
    return st[mid] || { status: "Not started", readingCompleted: false, masteryDemonstrated: false, wrongCount: 0, rightCount: 0, updatedAt: null };
  };

  window.setPolityRecallProgress = function(mid, status, meta) {
    const st = loadRecallState();
    const cur = st[mid] || { status: "Not started", readingCompleted: false, masteryDemonstrated: false, wrongCount: 0, rightCount: 0 };
    cur.status = status;
    if (status === "Reading completed") cur.readingCompleted = true;
    if (status === "Mastery demonstrated") cur.masteryDemonstrated = true;
    if (meta && meta.wrongDelta) cur.wrongCount = (cur.wrongCount || 0) + meta.wrongDelta;
    if (meta && meta.rightDelta) cur.rightCount = (cur.rightCount || 0) + meta.rightDelta;
    cur.updatedAt = new Date().toISOString();
    st[mid] = cur;
    saveRecallState(st);
    refreshPolityProgressBadges();
    return cur;
  };

  window.resolvePolityTaxonomy = function(q) {
    if (!q || q.topic !== "iv") return null;
    const mid = q.polityMicroId || q.polityRecallModuleId;
    if (!mid || !POLITY_RECALL_BANK.modules[mid]) return null;
    const mod = POLITY_RECALL_BANK.modules[mid];
    return {
      parentId: mod.parent_topic_id,
      parentTitle: mod.parent_topic_title,
      microId: mod.module_id,
      microTitle: mod.title,
      syllabusCode: q.politySyllabusCode || (mod.syllabus_codes || [])[0] || "UPSC_CSE_PRE",
      articles: mod.primary_articles
    };
  };

  window.getPolityRecallForQuestion = function(q) {
    const res = window.resolvePolityTaxonomy(q);
    if (!res) return null;
    return POLITY_RECALL_BANK.modules[res.microId] || null;
  };

  function escHtml(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  }

  function stateBadgeClass(status) {
    if (status === "Mastery demonstrated") return "ok";
    if (status === "Reading completed") return "info";
    if (status === "Recall recommended" || status === "Reassessment due") return "warn";
    return "";
  }

  // 3-Level Modal Reader (Quick Recall | Concept Revision | Source Reference)
  window.smOpenPolityRecallModal = async function(mid, qid, opts) {
    if (!(await loadRecallForReader("polity"))) return;
    const mod = POLITY_RECALL_BANK.modules[mid];
    if (!mod) return;
    const prog = window.getPolityRecallProgress(mid);
    if (prog.status === "Not started" || prog.status === "Recall recommended") {
      window.setPolityRecallProgress(mid, "Reading started");
    }
    const existing = document.getElementById("polRecallModalBackdrop");
    if (existing) existing.remove();

    const rl = mod.reading_levels || {};
    const cr = rl.concept_revision || {};
    const tab = (opts && opts.tab) ? (opts.tab === "sources" ? "source" : opts.tab) : "quick";
    const savedScrollY = window.scrollY;
    const closeModal = () => {
      backdrop.remove();
      try { window.scrollTo(window.scrollX, savedScrollY); } catch (e) {}
    };

    const backdrop = document.createElement("div");
    backdrop.id = "polRecallModalBackdrop";
    backdrop.className = "pol-modal-backdrop";
    backdrop.addEventListener("click", (e) => { if (e.target === backdrop) closeModal(); });

    const fmtText = (txt) => escHtml(txt).replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");

    const sectionsHtml = (cr.sections || []).map(s =>
      `<section style="margin:0 0 18px;">
        <h4 style="margin:0 0 6px;color:#213537;font-size:15px;font-weight:700;">${escHtml(s.heading)}</h4>
        <div style="white-space:pre-line;line-height:1.62;color:#1d2f30;">${fmtText(s.text)}</div>
      </section>`
    ).join("");

    const tablesHtml = (cr.comparison_tables || []).map(t =>
      `<div style="margin:14px 0;overflow-x:auto;">
        <table class="pol-table" style="width:100%;border-collapse:collapse;font-size:12.5px;">
          <thead><tr style="background:#edf3f2;text-align:left;">${(t.headers || []).map(h => `<th scope="col" style="padding:8px 10px;border:1px solid #cbd7d5;color:#213537;font-weight:700;">${escHtml(h)}</th>`).join("")}</tr></thead>
          <tbody>${(t.rows || []).map(r => `<tr>${r.map(c => `<td style="padding:8px 10px;border:1px solid #d5dfde;vertical-align:top;">${fmtText(c)}</td>`).join("")}</tr>`).join("")}</tbody>
        </table>
      </div>`
    ).join("");

    const legacyTblHtml = !tablesHtml && (cr.comparative_table || []).length
      ? `<table class="pol-table" style="margin-top:12px;"><tbody>${cr.comparative_table.map(r => "<tr>" + r.map(c => `<td>${escHtml(c)}</td>`).join("") + "</tr>").join("")}</tbody></table>`
      : "";

    const factsHtml = (cr.essential_facts || []).length
      ? `<section style="margin:16px 0;padding:12px 14px;background:#f4f8f7;border:1px solid #d5dfde;border-radius:10px;">
          <h4 style="margin:0 0 6px;color:#213537;font-size:14.5px;font-weight:700;">Essential Facts to Memorise</h4>
          <ul style="padding-left:20px;margin:0;line-height:1.58;">${cr.essential_facts.map(f => `<li style="margin-bottom:4px;">${fmtText(f)}</li>`).join("")}</ul>
        </section>`
      : "";

    const trapsHtml = (cr.traps || []).length
      ? `<section style="margin:16px 0;padding:12px 14px;background:#fef2f2;border:1px solid #f5d0cc;border-radius:10px;">
          <h4 style="margin:0 0 8px;color:#8b2e21;font-size:14.5px;font-weight:700;">Frequently Confused / Exam Traps</h4>
          ${cr.traps.map(t => `<div style="margin:8px 0;"><strong style="color:#8b2e21;">Trap: ${fmtText(t.misconception)}</strong><div style="margin-top:2px;color:#1d2f30;">${fmtText(t.correction)}</div></div>`).join("")}
        </section>`
      : "";

    const activeRecallHtml = (cr.active_recall || []).length
      ? `<section style="margin:18px 0;">
          <h4 style="margin:0 0 8px;color:#213537;font-size:14.5px;font-weight:700;">Active Recall — Try Before Revealing</h4>
          ${cr.active_recall.map((a, idx) => `<details style="margin:7px 0;border:1px solid #cbd7d5;border-radius:8px;padding:9px 12px;background:#fff;">
            <summary style="cursor:pointer;font-weight:600;color:#1d2f30;">Q${idx+1}. ${fmtText(a.question)}</summary>
            <div style="padding-top:8px;margin-top:6px;border-top:1px dashed #d5dfde;color:#213537;white-space:pre-line;">${fmtText(a.answer)}</div>
          </details>`).join("")}
        </section>`
      : "";

    const limitationsHtml = (rl.limitations || []).length
      ? `<section style="margin:14px 0;padding:10px 12px;border-radius:8px;background:#fff8e7;border:1px solid #f2dca6;color:#7c520a;">
          <strong>Source &amp; Coverage Notes</strong>
          <ul style="margin:5px 0 0;padding-left:20px;">${rl.limitations.map(l => `<li>${escHtml(l)}</li>`).join("")}</ul>
        </section>`
      : "";

    const srcHtml = (rl.source_reference || []).map(s => {
      const url = /^https?:\/\//i.test(s.url || "") ? s.url : "";
      const pages = [s.printed_pages ? "Printed pp. " + s.printed_pages : "", s.pdf_pages ? "PDF pp. " + s.pdf_pages : ""].filter(Boolean).join(" · ");
      const metaLine = [s.edition, s.chapter, s.section].filter(Boolean).map(escHtml).join(" · ");
      return `<div style="padding:11px 13px;border:1px solid #d5dfde;border-radius:8px;margin-bottom:9px;background:#f7f9f9;overflow-wrap:anywhere;">
        <div style="font-weight:700;color:#213537;">${escHtml(s.title)}${s.author ? " — " + escHtml(s.author) : ""}</div>
        ${metaLine ? `<div style="font-size:12px;color:#476561;margin-top:2px;">${metaLine}</div>` : ""}
        ${pages ? `<div style="font-size:12px;color:#2e6f65;font-weight:600;margin-top:2px;">${escHtml(pages)}</div>` : ""}
        ${s.scope ? `<div style="font-size:12.5px;margin-top:4px;color:#1d2f30;">Scope: ${escHtml(s.scope)}</div>` : ""}
        <div style="font-size:11.5px;color:#556b69;margin-top:3px;">Status: <strong>${escHtml(s.verification_status || "verified")}</strong>${s.reference_date ? " · Ref date: " + escHtml(s.reference_date) : ""}${s.verification_date ? " · Checked: " + escHtml(s.verification_date) : ""}</div>
        ${url ? `<a href="${escHtml(url)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;margin-top:6px;color:#213537;font-weight:700;text-decoration:underline;">Open official source ↗</a>` : ""}
      </div>`;
    }).join("") || `<p style="color:#556b69;">No verified source reference recorded for this module.</p>`;

    const statusOptions = RECALL_STATES.map(s =>
      `<option value="${escHtml(s)}" ${window.getPolityRecallProgress(mid).status === s ? "selected" : ""}>${escHtml(s)}</option>`
    ).join("");

    const linkedQs = (mod.associated_question_ids || []).slice(0, 6).map(id => {
      const m = (typeof getPolityMcqMap === "function") ? getPolityMcqMap() : null;
      return m ? m.get(id) : null;
    }).filter(Boolean);
    const linkedHtml = linkedQs.length
      ? `<div style="margin-top:14px;border-top:1px solid #d5dfde;padding-top:12px;">
          <div style="font-weight:700;color:#213537;font-size:13px;margin-bottom:6px;">Linked PYQs (${mod.question_count} total)</div>
          ${linkedQs.map(rq => `<div style="padding:7px 10px;border:1px solid #dce5e4;border-radius:7px;margin-bottom:5px;background:#fff;font-size:12px;">
            <div style="font-weight:700;color:#476561;">${escHtml(rq.exam)} · ${escHtml(rq.year)} · Q${escHtml(rq.qnum)}</div>
            <div style="color:#1d2f30;margin-top:2px;">${escHtml(String(rq.stem || "").slice(0, 170))}${String(rq.stem || "").length > 170 ? "…" : ""}</div>
          </div>`).join("")}
        </div>`
      : `<div style="margin-top:12px;font-size:12px;color:#556b69;">No PYQs currently linked to this syllabus microtopic.</div>`;

    backdrop.innerHTML = `
      <div class="pol-modal" role="dialog" aria-modal="true" style="max-width:940px;width:100%;">
        <div class="pol-modal-hdr">
          <div>
            <div style="font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:#9fc0bb;font-weight:700;">${escHtml(mod.parent_topic_id)} · ${escHtml(mod.parent_topic_title)}</div>
            <div style="font-size:17px;font-weight:700;margin-top:2px;">${escHtml(mod.module_id)} · ${escHtml(mod.title)}</div>
            <div style="font-size:12px;color:#d5e2e0;margin-top:3px;">${escHtml(mod.primary_articles)} · ${mod.question_count} PYQs · ~${cr.estimated_read_minutes || 4} min read</div>
          </div>
          <button id="polModalClose" style="background:rgba(255,255,255,0.12);border:none;color:#fff;width:30px;height:30px;border-radius:6px;font-size:18px;cursor:pointer;">×</button>
        </div>
        <div class="pol-modal-tabs">
          <button class="pol-tab ${tab==='quick'?'active':''}" data-ptab="quick">Quick Recall</button>
          <button class="pol-tab ${tab==='concept'?'active':''}" data-ptab="concept">Concept Revision</button>
          <button class="pol-tab ${tab==='source'?'active':''}" data-ptab="source">Source References</button>
        </div>
        <div class="pol-modal-body" id="polModalBody" style="overflow-wrap:anywhere;">
          <div data-ppanel="quick" style="${tab==='quick'?'':'display:none;'}">
            <div style="padding:14px 16px;background:#fefce8;border:1px solid #fde047;border-radius:10px;font-size:14px;line-height:1.62;color:#1d2f30;">${fmtText(rl.quick_recall || "")}</div>
            ${factsHtml}
          </div>
          <div data-ppanel="concept" style="${tab==='concept'?'':'display:none;'}">
            ${sectionsHtml}
            ${tablesHtml}
            ${legacyTblHtml}
            ${factsHtml}
            ${trapsHtml}
            ${activeRecallHtml}
            ${linkedHtml}
          </div>
          <div data-ppanel="source" style="${tab==='source'?'':'display:none;'}">
            ${srcHtml}
            ${limitationsHtml}
          </div>
        </div>
        <div class="pol-modal-ftr" style="display:flex;flex-wrap:wrap;gap:8px;justify-content:space-between;align-items:center;padding:12px 18px;border-top:1px solid #d5dfde;background:#f7f9f9;">
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
            <label style="font-size:12px;font-weight:700;color:#213537;">Status:</label>
            <select id="polRecallStatusSel" style="padding:5px 8px;border:1px solid #cbd7d5;border-radius:6px;font-size:12px;">${statusOptions}</select>
            <button id="polMarkReadBtn" class="pol-btn" style="font-size:12px;padding:6px 12px;">${prog.readingCompleted ? "✓ Reading Completed" : "Mark Reading Completed"}</button>
          </div>
          <button type="button" id="polModuleFlashcardBtn" class="fc-trigger-btn">+ Concept Flashcards</button>
          <button id="polModalDoneBtn" class="pol-btn outline" style="font-size:12px;padding:6px 12px;">Close</button>
        </div>
      </div>
    `;

    document.body.appendChild(backdrop);
    backdrop.querySelector("#polModalClose").onclick = closeModal;
    backdrop.querySelector("#polModalDoneBtn").onclick = closeModal;
    backdrop.querySelector("#polModuleFlashcardBtn").onclick = () => window.FlashcardUI.openForModule(mid);
    backdrop.querySelector("#polRecallStatusSel").onchange = (e) => {
      window.setPolityRecallProgress(mid, e.target.value);
    };
    backdrop.querySelector("#polMarkReadBtn").onclick = () => {
      window.setPolityRecallProgress(mid, "Reading completed");
      backdrop.querySelector("#polMarkReadBtn").textContent = "✓ Reading Completed";
      backdrop.querySelector("#polRecallStatusSel").value = "Reading completed";
    };
    backdrop.querySelectorAll("[data-ptab]").forEach(btn => {
      btn.onclick = () => {
        const target = btn.getAttribute("data-ptab");
        backdrop.querySelector("#polModalBody").scrollTop = 0;
        backdrop.querySelectorAll("[data-ptab]").forEach(b => b.classList.toggle("active", b === btn));
        backdrop.querySelectorAll("[data-ppanel]").forEach(p => {
          p.style.display = p.getAttribute("data-ppanel") === target ? "" : "none";
        });
      };
    });
  };

  function getPolityGlobalStats() {
    const mids = Object.keys(POLITY_RECALL_BANK.modules);
    let readDone = 0, mastered = 0, recommended = 0;
    mids.forEach(m => {
      const p = window.getPolityRecallProgress(m);
      if (p.readingCompleted || p.status === "Reading completed") readDone++;
      if (p.masteryDemonstrated || p.status === "Mastery demonstrated") mastered++;
      if (p.status === "Recall recommended" || p.status === "Reassessment due") recommended++;
    });
    return { total: mids.length, readDone, mastered, recommended };
  }

  function renderPolityStudyCentre() {
    const sc = document.getElementById("polityStudyCentreView");
    if (!sc) return;
    const stats = getPolityGlobalStats();
    const q = (document.getElementById("polScSearch")?.value || "").toLowerCase();
    const pf = document.getElementById("polScParent")?.value || "";
    const sf = document.getElementById("polScStatus")?.value || "";

    const mods = Object.values(POLITY_RECALL_BANK.modules).filter(m => {
      if (pf && m.parent_topic_id !== pf) return false;
      const p = window.getPolityRecallProgress(m.module_id);
      if (sf && p.status !== sf) return false;
      if (q && !(m.title.toLowerCase().includes(q) || m.parent_topic_title.toLowerCase().includes(q) || m.primary_articles.toLowerCase().includes(q) || m.reading_levels.quick_recall.toLowerCase().includes(q))) return false;
      return true;
    });

    const parentOpts = POLITY_TAXONOMY.parent_topics.map(t =>
      `<option value="${escHtml(t.topic_id)}" ${pf===t.topic_id?'selected':''}>${escHtml(t.topic_id)} · ${escHtml(t.title)}</option>`
    ).join("");
    const statusOpts = ["Not started", ...RECALL_STATES].map(s =>
      `<option value="${escHtml(s)}" ${sf===s?'selected':''}>${escHtml(s)}</option>`
    ).join("");

    const cards = mods.map(m => {
      const p = window.getPolityRecallProgress(m.module_id);
      return `<div class="pol-sc-card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
          <span class="pol-chip">${escHtml(m.parent_topic_id)} · ${m.question_count} PYQs</span>
          <span class="pol-chip ${stateBadgeClass(p.status)}">${escHtml(p.status)}</span>
        </div>
        <div style="font-size:14.5px;font-weight:700;color:#213537;line-height:1.3;">${escHtml(m.title)}</div>
        <div style="font-size:11.5px;color:#476561;font-weight:600;">${escHtml(m.primary_articles)}</div>
        <div style="font-size:12.5px;color:#3d4f4d;line-height:1.45;flex:1;">${escHtml(m.reading_levels.quick_recall.slice(0, 145))}${m.reading_levels.quick_recall.length>145?'…':''}</div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:4px;">
          <button class="pol-btn" onclick="smOpenPolityRecallModal('${m.module_id}')">Open Recall</button>
          <button class="pol-btn outline" onclick="launchPolityPracticeByMicrotopic('${m.module_id}')">Practise PYQs</button>
        </div>
      </div>`;
    }).join("");

    sc.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:14px;">
        <div>
          <button class="pol-btn outline" onclick="closePolityStudyCentre()" style="margin-bottom:8px;">← Back to Study Material Hub</button>
          <h2 style="margin:0;font-size:21px;font-weight:800;color:#213537;">Indian Polity Study Centre</h2>
          <p style="margin:2px 0 0;font-size:13px;color:#546664;">23 parent topics · 67 canonical recall modules · ${POLITY_RECALL_BANK.total_mapped_questions} mapped PYQs across 6 exam syllabi</p>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <div style="background:#f3f6f5;border:1px solid #cbd9d7;border-radius:8px;padding:8px 12px;text-align:center;">
            <div style="font-size:18px;font-weight:800;color:#213537;">${stats.readDone}/${stats.total}</div>
            <div style="font-size:10.5px;color:#476561;text-transform:uppercase;font-weight:600;">Reading Completed</div>
          </div>
          <div style="background:#e7f4ed;border:1px solid #b8dfc9;border-radius:8px;padding:8px 12px;text-align:center;">
            <div style="font-size:18px;font-weight:800;color:#1f6846;">${stats.mastered}/${stats.total}</div>
            <div style="font-size:10.5px;color:#1f6846;text-transform:uppercase;font-weight:600;">Mastery Demonstrated</div>
          </div>
          <div style="background:#fdf2f0;border:1px solid #e9c3bc;border-radius:8px;padding:8px 12px;text-align:center;">
            <div style="font-size:18px;font-weight:800;color:#9e3727;">${stats.recommended}</div>
            <div style="font-size:10.5px;color:#9e3727;text-transform:uppercase;font-weight:600;">Recall Recommended</div>
          </div>
        </div>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px;padding:10px 12px;background:#f3f6f5;border:1px solid #cbd9d7;border-radius:8px;">
        <input id="polScSearch" type="text" value="${escHtml(q)}" placeholder="Search microtopic, article, concept..." style="flex:1;min-width:200px;padding:6px 10px;border:1px solid #b0c2bf;border-radius:6px;font-size:12.5px;">
        <select id="polScParent" style="padding:6px 8px;border:1px solid #b0c2bf;border-radius:6px;font-size:12.5px;max-width:260px;"><option value="">All 23 Parent Topics</option>${parentOpts}</select>
        <select id="polScStatus" style="padding:6px 8px;border:1px solid #b0c2bf;border-radius:6px;font-size:12.5px;"><option value="">All Progress States</option>${statusOpts}</select>
      </div>
      <div style="font-size:12px;color:#546664;margin-bottom:10px;">Showing <strong>${mods.length}</strong> of ${stats.total} recall modules · Includes verified 2025–2026 updates (SC 38 Judges, 16th FC weights, Tribunals Reforms Act Nov 2025 ruling).</div>
      <div class="pol-sc-grid">${cards || '<div style="padding:24px;color:#607371;">No recall modules match your current filter.</div>'}</div>
    `;
    sc.querySelector("#polScSearch").oninput = () => renderPolityStudyCentre();
    sc.querySelector("#polScParent").onchange = () => renderPolityStudyCentre();
    sc.querySelector("#polScStatus").onchange = () => renderPolityStudyCentre();
  }

  function injectStudyCentreHubCard() {
    const smView = document.getElementById("view-study-material");
    const hub = document.getElementById("smHubView");
    if (!smView || !hub) return;

    if (!document.getElementById("polityStudyCentreView")) {
      const scDiv = document.createElement("div");
      scDiv.id = "polityStudyCentreView";
      scDiv.className = "hidden";
      smView.appendChild(scDiv);
    }

    if (!document.getElementById("polityHubCard")) {
      const card = document.createElement("div");
      card.id = "polityHubCard";
      card.style.cssText = "background:#fff;border:1px solid #cbd9d7;border-left:4px solid #213537;border-radius:12px;padding:18px 20px;margin-top:16px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:14px;";
      const st = getPolityGlobalStats();
      card.innerHTML = `
        <div style="max-width:640px;">
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:6px;">
            <span class="pol-chip">Indian Polity &amp; Governance</span>
            <span class="pol-chip info" id="polHubBadge">${st.readDone}/${st.total} read · ${st.mastered} mastered</span>
          </div>
          <h3 style="margin:0;font-size:17px;font-weight:800;color:#213537;">Indian Polity Study Centre — Recall Knowledge Bank</h3>
          <p style="margin:4px 0 0;font-size:12.8px;color:#546664;line-height:1.45;">
            67 source-mapped recall modules covering ${POLITY_RECALL_BANK.total_mapped_questions} PYQs across UPSC CSE, APSC CCE, APSC Allied, CDSE, CAPF &amp; NDA. Features 3-level reading (Quick Recall, Concept Revision, Source References), verified 2025–2026 updates, and closed-loop practice links.
          </p>
        </div>
        <button class="pol-btn" onclick="openPolityStudyCentre()" style="padding:9px 16px;font-size:13px;">Open Polity Study Centre →</button>
      `;
      hub.appendChild(card);
    }
  }

  function refreshPolityProgressBadges() {
    const b = document.getElementById("polHubBadge");
    if (b) {
      const st = getPolityGlobalStats();
      b.textContent = `${st.readDone}/${st.total} read · ${st.mastered} mastered`;
    }
    injectRevisionBankRecallTracker();
  }

  function injectRevisionBankRecallTracker() {
    const rb = document.getElementById("view-revision-bank");
    if (!rb) return;
    let panel = document.getElementById("polRevisionTrackerPanel");
    if (!panel) {
      panel = document.createElement("div");
      panel.id = "polRevisionTrackerPanel";
      panel.style.cssText = "margin-top:16px;background:#fff;border:1px solid #cbd9d7;border-radius:10px;padding:14px 16px;";
      rb.appendChild(panel);
    }
    const st = loadRecallState();
    const entries = Object.entries(st).filter(([mid, v]) => POLITY_RECALL_BANK.modules[mid] && v.status && v.status !== "Not started");
    if (!entries.length) {
      panel.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
        <div><strong style="color:#213537;">Indian Polity Microtopic Recall Progress</strong><div style="font-size:12px;color:#607371;">Answer Polity questions or open any module in the Indian Polity Study Centre to begin tracking reading vs. mastery progress.</div></div>
        <button class="pol-btn outline" onclick="switchView('study-material');setTimeout(openPolityStudyCentre,80)">Open Polity Study Centre</button>
      </div>`;
      return;
    }
    const rows = entries.slice(0, 20).map(([mid, v]) => {
      const m = POLITY_RECALL_BANK.modules[mid];
      return `<tr>
        <td><strong>${escHtml(m.title)}</strong><div style="font-size:11px;color:#607371;">${escHtml(m.parent_topic_title)}</div></td>
        <td><span class="pol-chip ${stateBadgeClass(v.status)}">${escHtml(v.status)}</span></td>
        <td style="font-size:11.5px;">${v.readingCompleted ? "✓ Read" : "Unread"}</td>
        <td style="font-size:11.5px;">${v.masteryDemonstrated ? "✓ Mastered" : "Pending"}</td>
        <td><button class="pol-btn outline" style="padding:3px 8px;font-size:11px;" onclick="smOpenPolityRecallModal('${mid}')">Open</button></td>
      </tr>`;
    }).join("");
    panel.innerHTML = `<div style="font-weight:700;color:#213537;margin-bottom:8px;">Indian Polity Microtopic Recall Progress (${entries.length} active modules)</div>
      <table class="pol-mini-tbl"><thead><tr><th>Microtopic</th><th>Recall State</th><th>Reading</th><th>Mastery</th><th>Action</th></tr></thead><tbody>${rows}</tbody></table>`;
  }

  function getPolityMcqMap() {
    if (typeof MCQ_BY_ID !== "undefined" && MCQ_BY_ID instanceof Map) return MCQ_BY_ID;
    if (!window._polMcqMap) {
      window._polMcqMap = new Map((typeof PRELIMS_MCQS !== "undefined" ? PRELIMS_MCQS : []).map(q => [q.id, q]));
    }
    return window._polMcqMap;
  }

  // Canonical attempt-recording hook (called directly from recordCanonicalAttempt, never MutationObserver)
  window.recordPolityAttemptFromCanonical = function(qid, isCorrect) {
    const q = getPolityMcqMap().get(qid);
    if (!q || q.topic !== "iv" || !q.polityRecallModuleId) return;
    const mid = q.polityRecallModuleId;
    if (!POLITY_RECALL_BANK.modules[mid]) return;
    const cur = window.getPolityRecallProgress(mid);
    if (!isCorrect) {
      window.setPolityRecallProgress(mid, cur.status === "Mastery demonstrated" ? "Reassessment due" : "Recall recommended", { wrongDelta: 1 });
    } else {
      window.setPolityRecallProgress(mid, cur.readingCompleted ? "Reinforcement attempted" : cur.status, { rightDelta: 1 });
    }
  };

  // Direct inline Recall Note button renderer used by renderPrelimsView(), renderDailyQuizReview(), renderMockReviewList()
  window.renderPolityRecallButtonHtml = function(q, opts) {
    if (!q || !q.polityRecallModuleId) return "";
    const mod = POLITY_RECALL_BANK.modules[q.polityRecallModuleId];
    if (!mod) return "";
    const recommend = Boolean(opts && opts.recommend);
    const label = (opts && opts.label) || "Recall Note";
    const reason = (opts && opts.reason) || "Recall recommended";
    return `<div class="pol-recall-action-row" data-pol-recall-for="${escHtml(q.id)}">
      <button type="button" class="pol-btn" onclick="smOpenPolityRecallModal('${escHtml(mod.module_id)}','${escHtml(q.id)}',{tab:'concept'})">${escHtml(label)}</button>
      ${recommend ? `<span class="pol-chip warn">${escHtml(reason)}</span>` : ""}
      <span style="font-size:11.5px;color:#607371;">${escHtml(mod.title)}</span>
    </div>`;
  };

  // Lightweight bootstrap (no fragile MutationObserver scanning cards or mutating progress)
  function bootstrapPolityRecallUI() {
    injectStudyCentreHubCard();
    injectRevisionBankRecallTracker();
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootstrapPolityRecallUI);
  } else {
    bootstrapPolityRecallUI();
  }
})();
