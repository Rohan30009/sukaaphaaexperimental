// ============================================================
// SUKAPHA STUDIES — RECALL CONSTRUCTION IV
// Environment & Ecology + Science & Technology Recall Engines
// ============================================================
(function() {
  function escHtml(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function fmtMd(s) {
    return escHtml(s)
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
      .replace(/\*([^*]+)\*/g, "<em>$1</em>");
  }

  function makeSubjectEngine(cfg) {
    const { code, storageKey, hubCardId, scId, modalId, accent, accentBg, accentBorder, title, subtitle, getTax, getBank, getSrcIndex, qKey, openFnName, getProgFnName, recordFnName, revPanelId } = cfg;

    function loadState() {
      try { return JSON.parse(SukaphaStore.getItem(storageKey) || "{}"); } catch (e) { return {}; }
    }
    function saveState(st) {
      try { SukaphaStore.setItem(storageKey, JSON.stringify(st)); } catch (e) {}
    }
    function getProgress(mid) {
      const st = loadState();
      return st[mid] || { status: "Not started", readingCompleted: false, rightCount: 0, wrongCount: 0, masteryDemonstrated: false, recallRecommendedCount: 0, reinforcementAttempts: 0 };
    }
    function updateProgress(mid, patch) {
      const st = loadState();
      st[mid] = Object.assign(getProgress(mid), patch, { updatedAt: new Date().toISOString() });
      saveState(st);
      refreshBadges();
      return st[mid];
    }
    function getStats() {
      const bank = getBank();
      if (!bank || !bank.modules) return { total: 0, read: 0, mastered: 0, needs: 0 };
      const mids = Object.keys(bank.modules);
      const st = loadState();
      let read = 0, mastered = 0, needs = 0;
      for (const m of mids) {
        const p = st[m];
        if (!p) continue;
        if (p.readingCompleted) read++;
        if (p.status === "Mastered") mastered++;
        if (p.status === "Needs recall" || p.status === "Reassessment due") needs++;
      }
      return { total: mids.length, read, mastered, needs };
    }

    window[getProgFnName] = getProgress;
    window[recordFnName] = function(qid, isCorrect) {
      const bank = getBank();
      if (!bank || !bank.modules) return;
      const q = (typeof MCQ_BY_ID !== "undefined") ? MCQ_BY_ID.get(qid) : null;
      if (!q || !q[qKey] || !bank.modules[q[qKey]]) return;
      const mid = q[qKey];
      const cur = getProgress(mid);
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
      updateProgress(mid, next);
    };

    window[openFnName] = async function(moduleId) {
      const subject = ({env:"environment",sci:"science",his:"history",ca:"current",apt:"aptitude"})[code];
      if (!(await loadRecallForReader(subject))) return;
      const bank = getBank();
      if (!bank || !bank.modules || !bank.modules[moduleId]) return;
      const mod = bank.modules[moduleId];
      const p = getProgress(moduleId);
      let modal = document.getElementById(modalId);
      if (!modal) {
        modal = document.createElement("div");
        modal.id = modalId;
        modal.style.cssText = "position:fixed;inset:0;z-index:9999;background:rgba(15,23,42,.62);display:flex;align-items:center;justify-content:center;padding:16px;";
        document.body.appendChild(modal);
      }
      const cr = mod.reading_levels.concept_revision || {};
      const sr = mod.reading_levels.source_reference || {};
      const tablesHtml = (cr.comparison_tables || []).map(t => `
        <div style="margin:14px 0;overflow-x:auto;">
          ${t.title ? `<div style="font-size:12.5px;font-weight:700;color:${accent};margin-bottom:5px;">${escHtml(t.title)}</div>` : ""}
          <table style="width:100%;border-collapse:collapse;font-size:12.5px;">
            <thead><tr>${(t.headers || []).map(h => `<th style="text-align:left;padding:7px 9px;background:${accentBg};border:1px solid ${accentBorder};color:#0f172a;">${escHtml(h)}</th>`).join("")}</tr></thead>
            <tbody>${(t.rows || []).map(r => `<tr>${r.map(c => `<td style="padding:6px 9px;border:1px solid #e2e8f0;color:#334155;">${fmtMd(c)}</td>`).join("")}</tr>`).join("")}</tbody>
          </table>
        </div>`).join("");

      const diagHtml = (cr.diagrams || []).map(d => `
        <figure style="margin:14px 0;padding:10px;border:1px solid #e2e8f0;border-radius:10px;background:#fff;">
          <div style="font-size:12px;font-weight:700;color:#0f172a;margin-bottom:6px;">${escHtml(d.title || "Diagram")}</div>
          ${d.svg || ""}
          ${d.caption ? `<figcaption style="font-size:11px;color:#64748b;margin-top:5px;">${escHtml(d.caption)}</figcaption>` : ""}
        </figure>`).join("");

      const arHtml = (cr.active_recall || []).map((item, idx) => `
        <div style="margin:8px 0;padding:10px 12px;border:1px solid #e2e8f0;border-radius:8px;background:#f8fafc;">
          <div style="font-size:13px;font-weight:600;color:#0f172a;">Q${idx+1}. ${fmtMd(item.question)}</div>
          <button type="button" data-ar-toggle="${idx}" style="margin-top:6px;padding:4px 10px;font-size:11.5px;font-weight:700;border-radius:6px;border:1px solid ${accentBorder};background:#fff;color:${accent};cursor:pointer;">Reveal Answer</button>
          <div data-ar-ans="${idx}" style="display:none;margin-top:7px;padding-top:7px;border-top:1px dashed #cbd5e1;font-size:12.5px;color:#1e293b;">${fmtMd(item.answer)}</div>
        </div>`).join("");

      const srcHtml = (sr.sources || []).map(s => `
        <li style="margin:6px 0;font-size:13px;color:#334155;">
          <strong>${escHtml(s.title)}</strong> — ${escHtml(s.reference || "")}
          ${s.url ? `· <a href="${escHtml(s.url)}" target="_blank" rel="noopener noreferrer" style="color:${accent};font-weight:600;text-decoration:underline;">Open Source</a>` : ""}
          <span style="font-size:11px;color:#64748b;">(Verified ${escHtml(s.verification_date || "2026-12-20")})</span>
        </li>`).join("");

      modal.style.display = "flex";
      modal.innerHTML = `
        <div style="background:#fff;border-radius:14px;width:100%;max-width:860px;max-height:90vh;display:flex;flex-direction:column;box-shadow:0 20px 50px rgba(0,0,0,.25);overflow:hidden;">
          <div style="padding:14px 18px;background:${accentBg};border-bottom:1px solid ${accentBorder};display:flex;justify-content:space-between;align-items:flex-start;gap:12px;">
            <div>
              <div style="font-size:11px;font-weight:800;color:${accent};letter-spacing:.04em;">${escHtml(mod.module_id)} · ${escHtml(mod.parent_topic_title)} · ${mod.question_count} PYQs</div>
              <h3 style="margin:2px 0 0;font-size:18px;font-weight:800;color:#0f172a;">${escHtml(mod.title)}</h3>
            </div>
            <button type="button" data-close-modal="1" style="border:none;background:#fff;border-radius:8px;width:30px;height:30px;font-size:18px;cursor:pointer;color:#475569;">×</button>
          </div>
          <div style="display:flex;gap:6px;padding:10px 18px;border-bottom:1px solid #e2e8f0;background:#f8fafc;">
            <button type="button" data-tab="quick" style="padding:6px 12px;border-radius:7px;border:1px solid ${accent};background:${accent};color:#fff;font-size:12px;font-weight:700;cursor:pointer;">Quick Recall</button>
            <button type="button" data-tab="concept" style="padding:6px 12px;border-radius:7px;border:1px solid #cbd5e1;background:#fff;color:#334155;font-size:12px;font-weight:700;cursor:pointer;">Concept Revision</button>
            <button type="button" data-tab="source" style="padding:6px 12px;border-radius:7px;border:1px solid #cbd5e1;background:#fff;color:#334155;font-size:12px;font-weight:700;cursor:pointer;">Source References</button>
            <div style="margin-left:auto;font-size:11.5px;color:#475569;align-self:center;">Status: <strong>${escHtml(p.status)}</strong></div>
          </div>
          <div style="padding:16px 20px;overflow-y:auto;flex:1;line-height:1.6;">
            <div data-pane="quick" style="font-size:14px;color:#1e293b;">${fmtMd(mod.reading_levels.quick_recall)}</div>
            <div data-pane="concept" style="display:none;">
              ${(cr.sections || []).map(sec => `<h4 style="margin:12px 0 4px;font-size:14px;color:${accent};font-weight:800;">${escHtml(sec.heading)}</h4><p style="margin:0 0 8px;font-size:13.2px;color:#334155;">${fmtMd(sec.text)}</p>`).join("")}
              ${diagHtml}
              ${tablesHtml}
              ${(cr.essential_facts || []).length ? `<h4 style="margin:14px 0 6px;font-size:13.5px;color:#0f172a;font-weight:800;">Essential Facts to Memorise</h4><ul style="margin:0;padding-left:18px;font-size:13px;color:#334155;">${cr.essential_facts.map(f => `<li style="margin:4px 0;">${fmtMd(f)}</li>`).join("")}</ul>` : ""}
              ${(cr.traps || []).length ? `<h4 style="margin:14px 0 6px;font-size:13.5px;color:#b91c1c;font-weight:800;">PYQ Exam Traps</h4>${cr.traps.map(t => `<div style="margin:6px 0;padding:8px 11px;border-left:3px solid #dc2626;background:#fef2f2;font-size:12.5px;color:#450a0a;"><strong>Trap:</strong> ${fmtMd(t.misconception)}<br><strong>Fix:</strong> ${fmtMd(t.correction)}</div>`).join("")}` : ""}
              ${(cr.active_recall || []).length ? `<h4 style="margin:16px 0 6px;font-size:13.5px;color:#0f172a;font-weight:800;">Active Recall Check</h4>${arHtml}` : ""}
            </div>
            <div data-pane="source" style="display:none;">
              <div style="font-size:13px;color:#0f172a;margin-bottom:8px;"><strong>Primary Textbook:</strong> ${escHtml(sr.primary_textbook || mod.primary_articles)}</div>
              <ul style="margin:0;padding-left:18px;">${srcHtml}</ul>
              <p style="margin-top:12px;font-size:12px;color:#64748b;">${escHtml(sr.note || "")}</p>
            </div>
          </div>
          <div style="padding:11px 18px;border-top:1px solid #e2e8f0;background:#f8fafc;display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
            <button type="button" data-mark-read="1" style="padding:6px 12px;border-radius:7px;border:none;background:${accent};color:#fff;font-size:12px;font-weight:700;cursor:pointer;">${p.readingCompleted ? "✓ Marked Read" : "Mark Reading Complete"}</button>
            ${(code === "his" || code === "env" || code === "sci" || code === "ca" || code === "apt") && window.FlashcardUI ? '<button type="button" class="fc-trigger-btn" data-module-flashcards="1">+ Concept Flashcards</button>' : ""}
            <button type="button" data-practice="1" style="padding:6px 12px;border-radius:7px;border:1px solid ${accentBorder};background:#fff;color:${accent};font-size:12px;font-weight:700;cursor:pointer;">Practice ${mod.question_count} PYQs →</button>
          </div>
        </div>
      `;

      modal.onclick = e => { if (e.target === modal) modal.style.display = "none"; };
      modal.querySelector("[data-close-modal]").onclick = () => { modal.style.display = "none"; };
      modal.querySelectorAll("[data-tab]").forEach(btn => {
        btn.onclick = () => {
          const tab = btn.getAttribute("data-tab");
          modal.querySelectorAll("[data-tab]").forEach(b => {
            const active = b.getAttribute("data-tab") === tab;
            b.style.background = active ? accent : "#fff";
            b.style.color = active ? "#fff" : "#334155";
            b.style.borderColor = active ? accent : "#cbd5e1";
          });
          modal.querySelectorAll("[data-pane]").forEach(pn => {
            pn.style.display = pn.getAttribute("data-pane") === tab ? "block" : "none";
          });
        };
      });
      modal.querySelectorAll("[data-ar-toggle]").forEach(btn => {
        btn.onclick = () => {
          const idx = btn.getAttribute("data-ar-toggle");
          const ans = modal.querySelector(`[data-ar-ans="${idx}"]`);
          const open = ans.style.display === "block";
          ans.style.display = open ? "none" : "block";
          btn.textContent = open ? "Reveal Answer" : "Hide Answer";
        };
      });
      modal.querySelector("[data-mark-read]").onclick = () => {
        updateProgress(moduleId, { readingCompleted: true, status: p.status === "Not started" ? "Read" : p.status });
        window[openFnName](moduleId);
      };
      const fcButton = modal.querySelector("[data-module-flashcards]"); if (fcButton) fcButton.onclick = () => window.FlashcardUI.openForModule(moduleId);
      modal.querySelector("[data-practice]").onclick = () => {
        modal.style.display = "none";
        if (typeof window.launchRecallPractice === "function") window.launchRecallPractice(moduleId);
      };
    };

    function renderStudyCentre() {
      const sc = document.getElementById(scId);
      const tax = getTax();
      const bank = getBank();
      if (!sc || !tax || !bank) return;
      const qEl = sc.querySelector(`#${code}ScSearch`);
      const pEl = sc.querySelector(`#${code}ScParent`);
      const sEl = sc.querySelector(`#${code}ScStatus`);
      const search = (qEl ? qEl.value : "").trim().toLowerCase();
      const pf = pEl ? pEl.value : "all";
      const sf = sEl ? sEl.value : "all";
      const st = loadState();
      const mods = Object.values(bank.modules).filter(m => {
        if (pf !== "all" && m.parent_topic_id !== pf) return false;
        const p = st[m.module_id] || { status: "Not started" };
        if (sf !== "all" && p.status !== sf) return false;
        if (search && !(m.title + " " + m.module_id + " " + m.parent_topic_title).toLowerCase().includes(search)) return false;
        return true;
      });
      const stats = getStats();
      const pOpts = tax.parent_topics.map(t => `<option value="${escHtml(t.topic_id)}" ${pf===t.topic_id?"selected":""}>${escHtml(t.topic_id)} — ${escHtml(t.title)}</option>`).join("");
      sc.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;margin-bottom:14px;">
          <div>
            <button id="${code}ScBackHub" style="border:1px solid #cbd5e1;background:#fff;border-radius:8px;padding:5px 11px;font-size:12px;font-weight:700;cursor:pointer;margin-bottom:8px;">← Back to Study Hub</button>
            <h2 style="margin:0;font-size:22px;font-weight:800;color:#0f172a;">${escHtml(title)}</h2>
            <p style="margin:2px 0 0;font-size:13px;color:#475569;">${tax.total_parent_topics} parent topics · ${bank.total_modules} canonical recall modules · ${bank.total_mapped_questions} mapped PYQs · ${stats.read}/${stats.total} Read · ${stats.mastered} Mastered</p>
          </div>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px;">
          <input id="${code}ScSearch" value="${escHtml(search)}" placeholder="Search modules..." style="padding:7px 11px;border:1px solid #cbd5e1;border-radius:8px;font-size:13px;min-width:220px;" />
          <select id="${code}ScParent" style="padding:7px 10px;border:1px solid #cbd5e1;border-radius:8px;font-size:13px;"><option value="all">All Parent Topics</option>${pOpts}</select>
          <select id="${code}ScStatus" style="padding:7px 10px;border:1px solid #cbd5e1;border-radius:8px;font-size:13px;"><option value="all">All Statuses</option><option value="Not started" ${sf==="Not started"?"selected":""}>Not started</option><option value="Read" ${sf==="Read"?"selected":""}>Read</option><option value="Needs recall" ${sf==="Needs recall"?"selected":""}>Needs recall</option><option value="Mastered" ${sf==="Mastered"?"selected":""}>Mastered</option></select>
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(285px,1fr));gap:12px;">
          ${mods.map(m => {
            const mp = st[m.module_id] || { status: "Not started" };
            return `<div style="border:1px solid ${accentBorder};border-radius:12px;padding:12px 14px;background:#fff;cursor:pointer;" onclick="window.${openFnName}('${escHtml(m.module_id)}')">
              <div style="display:flex;justify-content:space-between;font-size:11px;font-weight:700;color:${accent};"><span>${escHtml(m.module_id)}</span><span>${m.question_count} PYQs</span></div>
              <div style="font-size:14px;font-weight:800;color:#0f172a;margin:4px 0;">${escHtml(m.title)}</div>
              <div style="font-size:11.5px;color:#64748b;">${escHtml(m.parent_topic_title)}</div>
              <div style="margin-top:8px;font-size:11px;font-weight:700;color:#334155;">Status: ${escHtml(mp.status)}</div>
            </div>`;
          }).join("")}
        </div>
      `;
      sc.querySelector(`#${code}ScBackHub`).onclick = () => {
        sc.classList.add("hidden");
        const hub = document.getElementById("smHubView");
        if (hub) hub.classList.remove("hidden");
      };
      sc.querySelector(`#${code}ScSearch`).oninput = renderStudyCentre;
      sc.querySelector(`#${code}ScParent`).onchange = renderStudyCentre;
      sc.querySelector(`#${code}ScStatus`).onchange = renderStudyCentre;
    }

    function injectHubCard() {
      const smView = document.getElementById("view-study-material");
      const bank = getBank();
      if (!smView || !bank) return;
      if (!document.getElementById(scId)) {
        const div = document.createElement("div");
        div.id = scId;
        div.className = "hidden";
        smView.appendChild(div);
      }
      if (!document.getElementById(hubCardId)) {
        const host = document.getElementById("smHubView") || smView;
        const card = document.createElement("div");
        card.id = hubCardId;
        card.style.cssText = `margin:12px 0;padding:16px 18px;border-radius:14px;border:1.5px solid ${accentBorder};background:${accentBg};cursor:pointer;display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;`;
        card.innerHTML = `
          <div>
            <div style="font-size:11px;font-weight:800;color:${accent};letter-spacing:.05em;text-transform:uppercase;">Recall Knowledge Bank</div>
            <h3 style="margin:2px 0 4px;font-size:17px;font-weight:800;color:#0f172a;">${escHtml(title)}</h3>
            <p style="margin:0;font-size:13px;color:#334155;">${escHtml(subtitle)} (${bank.total_modules} modules · ${bank.total_mapped_questions} PYQs)</p>
          </div>
          <span style="padding:7px 14px;border-radius:9px;background:${accent};color:#fff;font-size:12.5px;font-weight:700;">Open Centre →</span>
        `;
        card.onclick = () => {
          for (const id of ["smHubView","smExplorerView","smPracticeView","polityStudyCentreView","economyStudyCentreView","geographyStudyCentreView","environmentStudyCentreView","scienceStudyCentreView","historyStudyCentreView","currentStudyCentreView","aptitudeStudyCentreView"]) {
            const el = document.getElementById(id);
            if (el) el.classList.add("hidden");
          }
          const sc = document.getElementById(scId);
          if (sc) { sc.classList.remove("hidden"); renderStudyCentre(); }
        };
        host.appendChild(card);
      }
    }

    function refreshBadges() { injectRevisionPanel(); }

    function injectRevisionPanel() {
      const rev = document.getElementById("view-revision");
      const bank = getBank();
      if (!rev || !bank) return;
      let panel = document.getElementById(revPanelId);
      if (!panel) {
        panel = document.createElement("div");
        panel.id = revPanelId;
        panel.style.cssText = `margin:12px 0;padding:12px 14px;border-radius:12px;border:1px solid ${accentBorder};background:${accentBg};`;
        rev.appendChild(panel);
      }
      const stats = getStats();
      const st = loadState();
      const entries = Object.entries(st).filter(([mid, v]) => bank.modules[mid] && v.status && v.status !== "Not started");
      panel.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
          <div>
            <strong style="font-size:13.5px;color:#0f172a;">${escHtml(title)}</strong>
            <span style="margin-left:8px;font-size:12px;color:#334155;">${stats.read}/${stats.total} Read · ${stats.mastered} Mastered · ${stats.needs} Needs Recall</span>
          </div>
          <button onclick="document.querySelector('[data-view=study-material]')?.click();setTimeout(()=>document.getElementById('${hubCardId}')?.click(),80);" style="padding:5px 10px;border-radius:7px;border:none;background:${accent};color:#fff;font-size:11.5px;font-weight:700;cursor:pointer;">Open Centre</button>
        </div>
        ${entries.length ? `<div style="margin-top:8px;display:flex;flex-wrap:wrap;gap:6px;">${entries.slice(0,12).map(([mid,v]) => `<button onclick="window.${openFnName}('${escHtml(mid)}')" style="font-size:11px;padding:3px 8px;border-radius:999px;border:1px solid ${accentBorder};background:#fff;color:${accent};cursor:pointer;">${escHtml(mid)}: ${escHtml(v.status)}</button>`).join("")}</div>` : `<div style="margin-top:6px;font-size:12px;color:#64748b;">Attempt ${escHtml(title.split(" ")[0])} MCQs to populate your personalised recall queue.</div>`}
      `;
    }

    function bootstrap() {
      injectHubCard();
      injectRevisionPanel();
    }
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", bootstrap);
    } else {
      bootstrap();
    }
    setTimeout(bootstrap, 460);
  }

  makeSubjectEngine({
    code: "env",
    storageKey: "sukapha_env_recall_progress_v1",
    hubCardId: "environmentHubCard",
    scId: "environmentStudyCentreView",
    modalId: "envRecallModal",
    accent: "#0f766e",
    accentBg: "#f0fdfa",
    accentBorder: "#5eead4",
    title: "Environment & Ecology Study Centre",
    subtitle: "PMF IAS Environment 3rd Ed., NCERT, IUCN, Ramsar, UNFCCC & Assam biodiversity recall notes.",
    getTax: () => (typeof ENVIRONMENT_TAXONOMY !== "undefined" ? ENVIRONMENT_TAXONOMY : null),
    getBank: () => (typeof ENVIRONMENT_RECALL_BANK !== "undefined" ? ENVIRONMENT_RECALL_BANK : null),
    getSrcIndex: () => (typeof ENVIRONMENT_SOURCE_INDEX !== "undefined" ? ENVIRONMENT_SOURCE_INDEX : null),
    qKey: "environmentRecallModuleId",
    openFnName: "smOpenEnvRecallModal",
    getProgFnName: "getEnvRecallProgress",
    recordFnName: "recordEnvAttemptFromCanonical",
    revPanelId: "envRevisionSummaryPanel",
  });

  makeSubjectEngine({
    code: "sci",
    storageKey: "sukapha_sci_recall_progress_v1",
    hubCardId: "scienceHubCard",
    scId: "scienceStudyCentreView",
    modalId: "sciRecallModal",
    accent: "#1d4ed8",
    accentBg: "#eff6ff",
    accentBorder: "#93c5fd",
    title: "Science & Technology Study Centre",
    subtitle: "NCERT, OpenStax, ISRO, NASA, DBT, CSIR, ICMR, WHO, MeitY, DRDO & DAE recall notes.",
    getTax: () => (typeof SCIENCE_TAXONOMY !== "undefined" ? SCIENCE_TAXONOMY : null),
    getBank: () => (typeof SCIENCE_RECALL_BANK !== "undefined" ? SCIENCE_RECALL_BANK : null),
    getSrcIndex: () => (typeof SCIENCE_SOURCE_INDEX !== "undefined" ? SCIENCE_SOURCE_INDEX : null),
    qKey: "scienceRecallModuleId",
    openFnName: "smOpenSciRecallModal",
    getProgFnName: "getSciRecallProgress",
    recordFnName: "recordSciAttemptFromCanonical",
    revPanelId: "sciRevisionSummaryPanel",
  });

  makeSubjectEngine({
    code: "his",
    storageKey: "sukapha_hist_recall_progress_v1",
    hubCardId: "historyHubCard",
    scId: "historyStudyCentreView",
    modalId: "histRecallModal",
    accent: "#9a3412",
    accentBg: "#fff7ed",
    accentBorder: "#fdba74",
    title: "History & Culture Study Centre",
    subtitle: "Ancient, Medieval, Modern India, Art & Culture, and Assam/NE History recall notes (50 modules · 1,952 PYQs).",
    getTax: () => (typeof HISTORY_TAXONOMY !== "undefined" ? HISTORY_TAXONOMY : null),
    getBank: () => (typeof HISTORY_RECALL_BANK !== "undefined" ? HISTORY_RECALL_BANK : null),
    getSrcIndex: () => (typeof HISTORY_SOURCE_INDEX !== "undefined" ? HISTORY_SOURCE_INDEX : null),
    qKey: "historyRecallModuleId",
    openFnName: "smOpenHistRecallModal",
    getProgFnName: "getHistRecallProgress",
    recordFnName: "recordHistAttemptFromCanonical",
    revPanelId: "histRevisionSummaryPanel",
  });

  makeSubjectEngine({
 code:"ca", storageKey:"sukapha_ca_recall_progress_v1",hubCardId:"currentHubCard",scId:"currentStudyCentreView",modalId:"caRecallModal",accent:"#0f766e",accentBg:"#f0fdfa",accentBorder:"#5eead4",title:"Current Affairs Study Centre",subtitle:"Concept recall and practice from APSC and UPSC examination papers.",getTax:()=>CURRENT_TAXONOMY,getBank:()=>CURRENT_RECALL_BANK,getSrcIndex:()=>CURRENT_SOURCE_INDEX,qKey:"currentRecallModuleId",openFnName:"smOpenCaRecallModal",getProgFnName:"getCaRecallProgress",recordFnName:"recordCaAttemptFromCanonical",revPanelId:"caRevisionSummaryPanel"
 });

  makeSubjectEngine({
 code:"apt", storageKey:"sukapha_apt_recall_progress_v1",hubCardId:"aptitudeHubCard",scId:"aptitudeStudyCentreView",modalId:"aptRecallModal",accent:"#0f766e",accentBg:"#f0fdfa",accentBorder:"#5eead4",title:"Aptitude & Reasoning Study Centre",subtitle:"Concept recall and practice from APSC and UPSC examination papers.",getTax:()=>APTITUDE_TAXONOMY,getBank:()=>APTITUDE_RECALL_BANK,getSrcIndex:()=>APTITUDE_SOURCE_INDEX,qKey:"aptitudeRecallModuleId",openFnName:"smOpenAptRecallModal",getProgFnName:"getAptRecallProgress",recordFnName:"recordAptAttemptFromCanonical",revPanelId:"aptRevisionSummaryPanel"
 });
})();
