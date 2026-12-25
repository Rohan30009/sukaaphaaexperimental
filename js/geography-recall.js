(function(){
  const GEO_STATES = [
    "Not started",
    "Reading in progress",
    "Reading completed",
    "Needs recall",
    "Reassessment due",
    "Reinforcement in progress",
    "Mastered"
  ];

  function escG(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
  }
  function fmtG(txt) {
    return escG(txt).replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>").replace(/\*([^*]+)\*/g, "<em>$1</em>");
  }
  function loadGeoState() {
    try { return JSON.parse(SukaphaStore.getItem(GEOGRAPHY_RECALL_STATE_KEY) || "{}") || {}; } catch (e) { return {}; }
  }
  function saveGeoState(st) {
    try { SukaphaStore.setItem(GEOGRAPHY_RECALL_STATE_KEY, JSON.stringify(st)); } catch (e) {}
  }

  let _geoMcqMap = null;
  function getGeoMcqMap() {
    if (_geoMcqMap) return _geoMcqMap;
    _geoMcqMap = new Map();
    if (typeof PRELIMS_MCQS !== "undefined") PRELIMS_MCQS.forEach(q => _geoMcqMap.set(q.id, q));
    return _geoMcqMap;
  }

  window.getGeoRecallProgress = function(mid) {
    const st = loadGeoState();
    return st[mid] || { status: "Not started", readingStarted: false, readingCompleted: false, masteryDemonstrated: false, wrongCount: 0, rightCount: 0, recallRecommendedCount: 0, reinforcementAttempts: 0, lastUpdated: null };
  };
  function updateGeoProgress(mid, patch) {
    const st = loadGeoState();
    const cur = window.getGeoRecallProgress(mid);
    st[mid] = Object.assign({}, cur, patch, { lastUpdated: new Date().toISOString() });
    saveGeoState(st);
    refreshGeoBadges();
    return st[mid];
  }

  window.recordGeoAttemptFromCanonical = function(qid, isCorrect) {
    const q = getGeoMcqMap().get(qid);
    if (!q || !q.geographyRecallModuleId || typeof GEOGRAPHY_RECALL_BANK === "undefined") return;
    const mid = q.geographyRecallModuleId;
    if (!GEOGRAPHY_RECALL_BANK.modules[mid]) return;
    const cur = window.getGeoRecallProgress(mid);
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
    updateGeoProgress(mid, next);
  };

  window.smOpenGeoRecallModal = async function(moduleId, questionId, opts) {
    if (!(await loadRecallForReader("geography"))) return;
    if (!moduleId || typeof GEOGRAPHY_RECALL_BANK === "undefined") return;
    const mod = GEOGRAPHY_RECALL_BANK.modules[moduleId];
    if (!mod) return;

    const prog0 = window.getGeoRecallProgress(moduleId);
    if (!prog0.readingStarted) {
      updateGeoProgress(moduleId, {
        readingStarted: true,
        status: prog0.status === "Not started" ? "Reading in progress" : prog0.status
      });
    }
    const prog = window.getGeoRecallProgress(moduleId);
    const existing = document.getElementById("geoRecallModalBackdrop");
    if (existing) existing.remove();

    const savedScrollY = window.scrollY;
    const rl = mod.reading_levels || {};
    const cr = rl.concept_revision || {};
    const rawTab = opts && opts.tab;
    const activeTab = rawTab === "source" ? "sources" : (["quick","concept","sources"].includes(rawTab) ? rawTab : "quick");

    const sectionsHtml = (cr.sections || []).map(s =>
      `<section style="margin:0 0 18px;"><h4 style="margin:0 0 5px;color:#14532d;font-size:15px;font-weight:700;">${escG(s.heading)}</h4>
      <div style="white-space:pre-line;line-height:1.62;color:#1e293b;">${fmtG(s.text)}</div></section>`
    ).join("");

    const diagramsHtml = (cr.diagrams || []).map(d =>
      `<figure style="margin:14px 0;padding:12px;border:1px solid #bbf7d0;border-radius:10px;background:#f0fdf4;text-align:center;">
        <div style="font-size:12.5px;font-weight:700;color:#14532d;margin-bottom:6px;">${escG(d.title || "Schematic Diagram")}</div>
        <div style="max-width:100%;overflow-x:auto;">${d.svg || ""}</div>
        ${d.caption ? `<figcaption style="font-size:11.5px;color:#475569;margin-top:6px;">${escG(d.caption)}</figcaption>` : ""}
      </figure>`
    ).join("");

    const tableHtml = (cr.comparison_tables || []).map(table =>
      `<div style="margin:12px 0;overflow-x:auto;"><table style="width:100%;border-collapse:collapse;font-size:12.5px;">
        <thead><tr style="background:#ecfdf5;text-align:left;">${table.headers.map(h => `<th scope="col" style="padding:8px;border:1px solid #bbf7d0;color:#14532d;">${escG(h)}</th>`).join("")}</tr></thead>
        <tbody>${table.rows.map(row => `<tr>${row.map(cell => `<td style="padding:8px;border:1px solid #d1fae5;vertical-align:top;">${fmtG(cell)}</td>`).join("")}</tr>`).join("")}</tbody>
      </table></div>`
    ).join("");

    const factsHtml = (cr.essential_facts || []).length ? `<section style="margin:16px 0;padding:12px 14px;background:#f0fdf4;border:1px solid #bbf7d0;border-radius:10px;"><h4 style="margin:0 0 6px;color:#14532d;font-size:14.5px;font-weight:700;">Essential Facts to Memorise</h4><ul style="padding-left:20px;margin:0;line-height:1.58;">${cr.essential_facts.map(f => `<li style="margin-bottom:4px;">${fmtG(f)}</li>`).join("")}</ul></section>` : "";

    const trapsHtml = (cr.traps || []).length ? `<section style="margin:16px 0;padding:12px 14px;background:#fef2f2;border:1px solid #fecaca;border-radius:10px;"><h4 style="margin:0 0 8px;color:#991b1b;font-size:14.5px;font-weight:700;">Frequently Confused / Exam Traps</h4>${cr.traps.map(t => `<div style="margin:8px 0;"><strong style="color:#991b1b;">Trap: ${fmtG(t.misconception)}</strong><div style="margin-top:2px;">${fmtG(t.correction)}</div></div>`).join("")}</section>` : "";

    const recallHtml = (cr.active_recall || []).length ? `<section style="margin:18px 0;"><h4 style="margin:0 0 8px;color:#14532d;font-size:14.5px;font-weight:700;">Active Recall — Try Before Revealing</h4>${cr.active_recall.map((a, idx) => `<details style="margin:6px 0;border:1px solid #bbf7d0;border-radius:8px;padding:9px 12px;background:#fff;"><summary style="cursor:pointer;font-weight:600;color:#0f172a;">Q${idx+1}. ${fmtG(a.question)}</summary><div style="padding-top:8px;margin-top:6px;border-top:1px dashed #bbf7d0;white-space:pre-line;color:#14532d;">${fmtG(a.answer)}</div></details>`).join("")}</section>` : "";

    const limitationsHtml = (rl.limitations || []).length ? `<section style="margin:12px 0;padding:10px 12px;border-radius:8px;background:#fff8e7;border:1px solid #fde68a;color:#854d0e;"><strong>Source &amp; Coverage Notes</strong><ul style="margin:4px 0 0;padding-left:20px;">${rl.limitations.map(l => `<li>${escG(l)}</li>`).join("")}</ul></section>` : "";

    const srcHtml = (rl.source_reference || []).map(s => {
      const url = /^https?:\/\//i.test(s.url || "") ? s.url : "";
      const pages = [s.printed_pages ? "Printed pp. " + s.printed_pages : "", s.pdf_pages ? "PDF pp. " + s.pdf_pages : ""].filter(Boolean).join(" · ");
      return `<div style="padding:12px;border:1px solid #d1fae5;border-radius:8px;margin-bottom:8px;background:#f0fdf4;overflow-wrap:anywhere;">
        <div style="font-weight:700;color:#14532d;">${escG(s.title)}${s.author ? " — " + escG(s.author) : ""}</div>
        <div style="font-size:12px;color:#334155;">${[s.edition, s.chapter].filter(Boolean).map(escG).join(" · ")}</div>
        ${pages ? `<div style="font-size:12px;color:#047857;font-weight:600;">${escG(pages)}</div>` : ""}
        <div style="font-size:11.5px;color:#475569;margin-top:2px;">Status: <strong>${escG(s.verification_status)}</strong>${s.verification_date ? " · Verified: " + escG(s.verification_date) : ""}</div>
        ${url ? `<a href="${escG(url)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;margin-top:5px;color:#166534;font-weight:700;text-decoration:underline;">Open official source ↗</a>` : ""}
      </div>`;
    }).join("") || "<p>No verified source reference recorded.</p>";

    const relQs = (mod.associated_question_ids || []).filter(id => id !== questionId).slice(0, 6).map(id => getGeoMcqMap().get(id)).filter(Boolean);
    const relHtml = relQs.map(rq =>
      `<div style="padding:8px 10px;border:1px solid #e2e8f0;border-radius:8px;margin-bottom:6px;background:#fff;">
        <div style="font-size:11px;font-weight:700;color:#166534;">${escG(rq.exam)} · ${escG(rq.year)} · Q${escG(rq.qnum)}${rq.geographyMappingConfidence === "low" ? ' <span style="color:#b45309;">[review mapping]</span>' : ""}</div>
        <div style="font-size:12.5px;color:#1e293b;margin-top:2px;">${escG(String(rq.stem||"").slice(0,180))}${String(rq.stem||"").length>180?"…":""}</div>
      </div>`
    ).join("") || '<div style="font-size:12.5px;color:#64748b;">No additional linked PYQs.</div>';

    const backdrop = document.createElement("div");
    backdrop.id = "geoRecallModalBackdrop";
    backdrop.style.cssText = "position:fixed;inset:0;z-index:9999;background:rgba(15,23,42,0.58);display:flex;align-items:center;justify-content:center;padding:16px;backdrop-filter:blur(3px);";
    const close = () => { if (backdrop.parentNode) backdrop.remove(); window.scrollTo({ top: savedScrollY }); };

    backdrop.innerHTML = `
      <div style="background:#fff;border-radius:16px;max-width:960px;width:100%;max-height:90vh;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 24px 60px rgba(0,0,0,0.28);">
        <div style="padding:16px 20px;background:linear-gradient(135deg,#14532d,#15803d);color:#fff;display:flex;justify-content:space-between;align-items:flex-start;gap:12px;">
          <div>
            <div style="font-size:11px;text-transform:uppercase;letter-spacing:.08em;opacity:.88;">Geography Recall Module · ${escG(mod.module_id)} · ${escG(mod.parent_topic_title)}</div>
            <h3 style="margin:4px 0 0;font-size:18px;font-weight:800;line-height:1.25;">${escG(mod.title)}</h3>
            <div style="font-size:11.5px;opacity:.92;margin-top:4px;">${escG(mod.optional_mains_link)} · ${mod.question_count} linked PYQs · ~${cr.estimated_read_minutes || 5} min read · Status: <strong>${escG(prog.status)}</strong></div>
          </div>
          <button id="geoCloseBtn" style="background:rgba(255,255,255,0.18);border:none;color:#fff;border-radius:8px;padding:6px 10px;cursor:pointer;font-weight:700;">✕</button>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;padding:10px 20px;border-bottom:1px solid #d1fae5;background:#f8fafc;">
          <button data-gtab="quick" class="geo-tab-btn" style="padding:6px 12px;border-radius:999px;border:1px solid #cbd5e1;font-size:12px;font-weight:700;cursor:pointer;">Quick Recall</button>
          <button data-gtab="concept" class="geo-tab-btn" style="padding:6px 12px;border-radius:999px;border:1px solid #cbd5e1;font-size:12px;font-weight:700;cursor:pointer;">Concept Revision</button>
          <button data-gtab="sources" class="geo-tab-btn" style="padding:6px 12px;border-radius:999px;border:1px solid #cbd5e1;font-size:12px;font-weight:700;cursor:pointer;">Source References</button>
        </div>
        <div id="geoModalBody" style="padding:18px 20px;overflow-y:auto;overflow-wrap:anywhere;min-height:0;flex:1;line-height:1.58;font-size:13.5px;color:#1e293b;">
          <div data-gpane="quick" style="display:none;">
            <div style="padding:14px 16px;background:#fefce8;border:1px solid #fde047;border-radius:10px;font-size:14px;line-height:1.65;">${fmtG(rl.quick_recall || "")}</div>
            ${factsHtml}
          </div>
          <div data-gpane="concept">
            ${sectionsHtml}
            ${diagramsHtml}
            ${tableHtml}
            ${factsHtml}
            ${trapsHtml}
            ${recallHtml}
            <div style="margin-top:14px;"><strong>Related PYQs (${mod.question_count} total):</strong><div style="margin-top:6px;">${relHtml}</div></div>
          </div>
          <div data-gpane="sources" style="display:none;">
            ${srcHtml}
            ${limitationsHtml}
          </div>
        </div>
        <div style="padding:12px 20px;border-top:1px solid #d1fae5;background:#f8fafc;display:flex;flex-wrap:wrap;gap:8px;justify-content:space-between;align-items:center;">
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button id="geoMarkReadBtn" style="padding:7px 14px;border-radius:8px;border:none;background:#15803d;color:#fff;font-size:12.5px;font-weight:700;cursor:pointer;">${prog.readingCompleted ? "✓ Reading Completed" : "Mark Reading Completed"}</button>
            ${window.FlashcardUI ? '<button id="geoModuleFlashcardBtn" type="button" class="fc-trigger-btn">+ Concept Flashcards</button>' : ""}
            <button id="geoPracticeBtn" style="padding:7px 14px;border-radius:8px;border:1px solid #166534;background:#fff;color:#166534;font-size:12.5px;font-weight:700;cursor:pointer;">Practise Related Questions</button>
          </div>
          <button id="geoBackBtn" style="padding:7px 14px;border-radius:8px;border:1px solid #cbd5e1;background:#fff;color:#334155;font-size:12.5px;font-weight:700;cursor:pointer;">Close / Back to Question</button>
        </div>
      </div>
    `;
    document.body.appendChild(backdrop);

    const setTab = (t) => {
      backdrop.querySelector("#geoModalBody").scrollTop = 0;
      backdrop.querySelectorAll("[data-gpane]").forEach(p => { p.style.display = p.getAttribute("data-gpane") === t ? "block" : "none"; });
      backdrop.querySelectorAll(".geo-tab-btn").forEach(b => {
        const active = b.getAttribute("data-gtab") === t;
        b.style.background = active ? "#166534" : "#fff";
        b.style.color = active ? "#fff" : "#334155";
        b.style.borderColor = active ? "#166534" : "#cbd5e1";
      });
    };
    setTab(activeTab);

    backdrop.querySelectorAll(".geo-tab-btn").forEach(b => b.onclick = () => setTab(b.getAttribute("data-gtab")));
    backdrop.querySelector("#geoCloseBtn").onclick = close;
    backdrop.querySelector("#geoBackBtn").onclick = close;
    backdrop.onclick = (e) => { if (e.target === backdrop) close(); };
    backdrop.querySelector("#geoMarkReadBtn").onclick = () => {
      const cur = window.getGeoRecallProgress(moduleId);
      updateGeoProgress(moduleId, {
        readingCompleted: true,
        status: cur.masteryDemonstrated ? "Mastered" : "Reading completed"
      });
      backdrop.querySelector("#geoMarkReadBtn").textContent = "✓ Reading Completed";
    };
    const geoFlashcardBtn = backdrop.querySelector("#geoModuleFlashcardBtn");
    if (geoFlashcardBtn) geoFlashcardBtn.onclick = () => window.FlashcardUI.openForModule(moduleId);
    backdrop.querySelector("#geoPracticeBtn").onclick = () => {
      close();
      if (typeof window.launchRecallPractice === "function") window.launchRecallPractice(moduleId);
    };
  };

  function getGeoStats() {
    if (typeof GEOGRAPHY_RECALL_BANK === "undefined") return { total: 0, read: 0, mastered: 0, needs: 0 };
    const mids = Object.keys(GEOGRAPHY_RECALL_BANK.modules);
    let read = 0, mastered = 0, needs = 0;
    mids.forEach(m => {
      const p = window.getGeoRecallProgress(m);
      if (p.readingCompleted) read++;
      if (p.masteryDemonstrated) mastered++;
      if (p.status === "Needs recall" || p.status === "Reassessment due") needs++;
    });
    return { total: mids.length, read, mastered, needs };
  }

  function renderGeographyStudyCentre() {
    const sc = document.getElementById("geographyStudyCentreView");
    if (!sc || typeof GEOGRAPHY_RECALL_BANK === "undefined") return;
    const stats = getGeoStats();
    const q = (document.getElementById("geoScSearch")?.value || "").toLowerCase();
    const pf = document.getElementById("geoScParent")?.value || "";
    const sf = document.getElementById("geoScStatus")?.value || "";

    const mods = Object.values(GEOGRAPHY_RECALL_BANK.modules).filter(m => {
      if (pf && m.parent_topic_id !== pf) return false;
      const p = window.getGeoRecallProgress(m.module_id);
      if (sf && p.status !== sf) return false;
      if (q && !(m.title.toLowerCase().includes(q) || m.parent_topic_title.toLowerCase().includes(q) || (m.reading_levels.quick_recall||"").toLowerCase().includes(q))) return false;
      return true;
    });

    const pOpts = GEOGRAPHY_TAXONOMY.parent_topics.map(t => `<option value="${escG(t.topic_id)}" ${pf===t.topic_id?"selected":""}>${escG(t.topic_id)} · ${escG(t.title)}</option>`).join("");
    const sOpts = GEO_STATES.map(s => `<option value="${escG(s)}" ${sf===s?"selected":""}>${escG(s)}</option>`).join("");

    const cards = mods.map(m => {
      const p = window.getGeoRecallProgress(m.module_id);
      const pillBg = p.masteryDemonstrated ? "#dcfce7;color:#166534" : (p.readingCompleted ? "#dbeafe;color:#1e40af" : (p.status==="Needs recall"||p.status==="Reassessment due" ? "#fef3c7;color:#92400e" : "#f1f5f9;color:#475569"));
      return `<div style="border:1px solid #d1fae5;border-radius:12px;padding:14px;background:#fff;display:flex;flex-direction:column;gap:6px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
          <span style="font-size:11px;font-weight:700;color:#166534;">${escG(m.module_id)} · ${escG(m.parent_topic_id)}</span>
          <span style="font-size:10.5px;font-weight:700;padding:2px 8px;border-radius:999px;background:${pillBg};">${escG(p.status)}</span>
        </div>
        <div style="font-weight:700;font-size:14px;color:#0f172a;line-height:1.3;">${escG(m.title)}</div>
        <div style="font-size:12px;color:#475569;line-height:1.45;">${escG(String(m.reading_levels.quick_recall||"").replace(/\*/g,"").slice(0,120))}…</div>
        <div style="margin-top:auto;padding-top:6px;display:flex;justify-content:space-between;align-items:center;font-size:11.5px;color:#64748b;">
          <span>${m.question_count} PYQs · Wrong: ${p.wrongCount}</span>
          <button onclick="window.smOpenGeoRecallModal('${escG(m.module_id)}')" style="padding:4px 10px;border-radius:7px;border:none;background:#166534;color:#fff;font-size:11.5px;font-weight:700;cursor:pointer;">Open Recall</button>
        </div>
      </div>`;
    }).join("");

    sc.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:14px;">
        <div>
          <button id="geoScBackHub" style="border:1px solid #cbd5e1;background:#fff;border-radius:8px;padding:5px 11px;font-size:12px;font-weight:700;cursor:pointer;margin-bottom:6px;">← Back to Study Material</button>
          <h2 style="margin:0;font-size:22px;font-weight:800;color:#0f172a;">Indian &amp; World Geography Study Centre</h2>
          <p style="margin:2px 0 0;font-size:13px;color:#475569;">${GEOGRAPHY_TAXONOMY.total_parent_topics} parent topics · ${GEOGRAPHY_RECALL_BANK.total_modules} recall modules · ${GEOGRAPHY_RECALL_BANK.total_mapped_questions} mapped PYQs · NCERT XI–XII, PMF IAS, G. C. Leong &amp; official agencies</p>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <div style="background:#eff6ff;border:1px solid #bfdbfe;border-radius:10px;padding:6px 12px;font-size:12px;"><strong>${stats.read}/${stats.total}</strong> Read</div>
          <div style="background:#dcfce7;border:1px solid #86efac;border-radius:10px;padding:6px 12px;font-size:12px;"><strong>${stats.mastered}</strong> Mastered</div>
          <div style="background:#fef3c7;border:1px solid #fde047;border-radius:10px;padding:6px 12px;font-size:12px;"><strong>${stats.needs}</strong> Needs Recall</div>
        </div>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px;">
        <input id="geoScSearch" value="${escG(q)}" placeholder="Search Geography microtopics, monsoons, Assam rivers…" style="flex:1;min-width:200px;padding:8px 12px;border:1px solid #cbd5e1;border-radius:8px;font-size:13px;" />
        <select id="geoScParent" style="padding:8px 10px;border:1px solid #cbd5e1;border-radius:8px;font-size:12.5px;"><option value="">All 11 Parent Topics</option>${pOpts}</select>
        <select id="geoScStatus" style="padding:8px 10px;border:1px solid #cbd5e1;border-radius:8px;font-size:12.5px;"><option value="">All Statuses</option>${sOpts}</select>
      </div>
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(265px,1fr));gap:12px;">${cards || '<div style="color:#64748b;font-size:13px;">No matching modules found.</div>'}</div>
    `;
    sc.querySelector("#geoScBackHub").onclick = () => { sc.classList.add("hidden"); smShowSubView("hub"); };
    sc.querySelector("#geoScSearch").oninput = renderGeographyStudyCentre;
    sc.querySelector("#geoScParent").onchange = renderGeographyStudyCentre;
    sc.querySelector("#geoScStatus").onchange = renderGeographyStudyCentre;
  }

  function injectGeographyHubCard() {
    const smView = document.getElementById("view-study-material");
    const hub = document.getElementById("smHubView");
    if (!smView || !hub) return;
    if (!document.getElementById("geographyStudyCentreView")) {
      const div = document.createElement("div");
      div.id = "geographyStudyCentreView";
      div.className = "hidden";
      div.style.padding = "16px";
      smView.appendChild(div);
    }
    if (!document.getElementById("geographyHubCard")) {
      const card = document.createElement("div");
      card.id = "geographyHubCard";
      const st = getGeoStats();
      card.style.cssText = "margin-top:16px;border:1px solid #86efac;border-radius:16px;padding:18px;background:linear-gradient(135deg,#f0fdf4,#ecfdf5);cursor:pointer;box-shadow:0 4px 16px rgba(20,83,45,0.08);";
      card.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;">
          <div>
            <div style="font-size:11px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:#166534;">Recall Knowledge Bank · v1.0</div>
            <h3 style="margin:4px 0 4px;font-size:18px;font-weight:800;color:#0f172a;">Indian &amp; World Geography</h3>
            <p style="margin:0;font-size:13px;color:#334155;">${GEOGRAPHY_RECALL_BANK.total_modules} source-mapped recall modules covering ${GEOGRAPHY_RECALL_BANK.total_mapped_questions} PYQs across Geomorphology, Climatology, Oceanography, World/Indian Geography &amp; Assam/NE (GEO-T11).</p>
          </div>
          <span id="geoHubBadge" style="font-size:12px;font-weight:700;padding:5px 12px;border-radius:999px;background:#166534;color:#fff;">${st.read}/${st.total} Read</span>
        </div>
      `;
      card.onclick = () => {
        for (const id of ["smHubView","smExplorerView","smPracticeView","polityStudyCentreView","economyStudyCentreView","environmentStudyCentreView","scienceStudyCentreView","historyStudyCentreView","currentStudyCentreView","aptitudeStudyCentreView"]) {
          document.getElementById(id)?.classList.add("hidden");
        }
        const sc = document.getElementById("geographyStudyCentreView");
        if (sc) { sc.classList.remove("hidden"); renderGeographyStudyCentre(); }
      };
      hub.appendChild(card);
    }
  }

  function refreshGeoBadges() {
    const b = document.getElementById("geoHubBadge");
    if (b) { const st = getGeoStats(); b.textContent = `${st.read}/${st.total} Read`; }
    injectGeoRevisionPanel();
  }

  function injectGeoRevisionPanel() {
    const rb = document.getElementById("view-revision-bank");
    if (!rb) return;
    let panel = document.getElementById("geoRevisionTrackerPanel");
    if (!panel) {
      panel = document.createElement("div");
      panel.id = "geoRevisionTrackerPanel";
      panel.style.cssText = "margin:16px 0;padding:14px 16px;border:1px solid #86efac;border-radius:12px;background:#f0fdf4;";
      rb.prepend(panel);
    }
    const st = loadGeoState();
    const entries = Object.entries(st).filter(([mid, v]) => typeof GEOGRAPHY_RECALL_BANK !== "undefined" && GEOGRAPHY_RECALL_BANK.modules[mid] && v.status && v.status !== "Not started");
    const stats = getGeoStats();
    panel.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
        <div>
          <strong style="color:#166534;font-size:14px;">Geography Recall Progress</strong>
          <span style="margin-left:8px;font-size:12px;color:#334155;">${stats.read}/${stats.total} Read · ${stats.mastered} Mastered · ${stats.needs} Needs Recall</span>
        </div>
        <button onclick="document.querySelector('[data-view=study-material]')?.click();setTimeout(()=>document.getElementById('geographyHubCard')?.click(),80);" style="padding:5px 10px;border-radius:7px;border:none;background:#166534;color:#fff;font-size:11.5px;font-weight:700;cursor:pointer;">Open Geography Centre</button>
      </div>
      ${entries.length ? `<div style="margin-top:8px;display:flex;flex-wrap:wrap;gap:6px;">${entries.slice(0,12).map(([mid,v]) => `<button onclick="window.smOpenGeoRecallModal('${escG(mid)}')" style="font-size:11px;padding:3px 8px;border-radius:999px;border:1px solid #86efac;background:#fff;color:#166534;cursor:pointer;">${escG(mid)}: ${escG(v.status)}</button>`).join("")}</div>` : '<div style="margin-top:6px;font-size:12px;color:#64748b;">Attempt Geography MCQs to populate your personalised recall queue.</div>'}
    `;
  }

  function bootstrapGeo() {
    injectGeographyHubCard();
    injectGeoRevisionPanel();
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootstrapGeo);
  } else {
    bootstrapGeo();
  }
  setTimeout(bootstrapGeo, 420);
})();
