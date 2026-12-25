// Hoisted feature functions; no initialization side effects.
function smLoadState() {
      try {
        const raw = SukaphaStore.getItem(SM_STORAGE_KEY);
        const parsed = raw ? JSON.parse(raw) : {};
        return {
          attempts: parsed.attempts || {},     // id -> { picked, correct, skipped, ts }
          revised: parsed.revised || {},       // id -> true
          bookmarks: parsed.bookmarks || {},   // id -> true
          recallDue: parsed.recallDue || {},   // id -> true
        };
      } catch (e) {
        return { attempts: {}, revised: {}, bookmarks: {}, recallDue: {} };
      }
    }

function smSaveState() {
      try { SukaphaStore.setItem(SM_STORAGE_KEY, JSON.stringify(smProgress)); } catch (e) {}
    }

function smEsc(s) {
      return String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
    }

function smShowSubView(sv) {
      if (sv !== "assam-atlas" && document.getElementById("smAtlasFrameShell")?.classList.contains("sm-atlas-focus")) smToggleAtlasFocus();
      smUI.subView = sv;
      document.getElementById("smHubView").classList.toggle("hidden", sv !== "hub");
      document.getElementById("smExplorerView").classList.toggle("hidden", sv !== "explorer");
      document.getElementById("smPracticeView").classList.toggle("hidden", sv !== "practice");
      document.getElementById("smMappingView").classList.toggle("hidden", sv !== "mapping");
      document.getElementById("smAssamAtlasView").classList.toggle("hidden", sv !== "assam-atlas");
      if (sv === "assam-atlas") smNotifyAtlasResize();
      smRenderCurrent();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }

function smOpenSubject(subj) {
      if (subj === "assam-history") smShowSubView("explorer");
      else if (subj === "mapping") smShowSubView("mapping");
    }

function smNotifyAtlasResize() {
      const frame = document.getElementById("smAtlasFrame");
      if (!frame) return;
      const notify = () => { try { frame.contentWindow.postMessage({type:"parishram:atlas-resize"}, window.location.origin); } catch(e) {} };
      requestAnimationFrame(() => { notify(); setTimeout(notify, 300); });
    }

function smToggleAtlasFocus() {
      const shell = document.getElementById("smAtlasFrameShell");
      const button = document.getElementById("smAtlasFocusButton");
      if (!shell) return;
      const focused = shell.classList.toggle("sm-atlas-focus");
      if (focused) { shell.style.position="fixed"; shell.style.inset="0"; shell.style.zIndex="9999"; shell.style.height="100dvh"; shell.style.borderRadius="0"; }
      else { shell.style.position=""; shell.style.inset=""; shell.style.zIndex=""; shell.style.height="min(84vh,960px)"; shell.style.borderRadius=""; }
      if (button) button.textContent = focused ? "Exit expanded atlas (Esc)" : "Expand atlas";
      smNotifyAtlasResize();
    }

window.addEventListener("keydown", function(e) {
      if (e.key === "Escape" && document.getElementById("smAtlasFrameShell")?.classList.contains("sm-atlas-focus")) smToggleAtlasFocus();
});

function smRenderCurrent() {
      if (smUI.subView === "hub") smRenderHub();
      else if (smUI.subView === "explorer") smRenderExplorer();
      else if (smUI.subView === "practice") smRenderPractice();
    }

function smRenderHub() {
      const total = STUDY_MATERIAL_AH_210.length;
      const att = STUDY_MATERIAL_AH_210.filter(q => smProgress.attempts[q.id] && !smProgress.attempts[q.id].skipped).length;
      const rev = STUDY_MATERIAL_AH_210.filter(q => smProgress.revised[q.id]).length;
      const recallCnt = STUDY_MATERIAL_AH_210.filter(q => smProgress.recallDue[q.id]).length;
      const attPct = total ? Math.round((att / total) * 100) : 0;
      const revPct = total ? Math.round((rev / total) * 100) : 0;
      const tbody = document.getElementById("smHubProgressBody");
      if (!tbody) return;
      tbody.innerHTML = `
        <tr>
          <td class="py-3 pr-4 font-semibold text-[#1d2f30]">Assam History</td>
          <td class="py-3 pr-4"><div class="flex items-center gap-2.5"><div class="sm-progress-track w-28"><div class="sm-progress-fill" style="width:${attPct}%"></div></div><span class="text-[12px] font-bold text-[#1d2f30]">${attPct}%</span></div></td>
          <td class="py-3 pr-4"><div class="flex items-center gap-2.5"><div class="sm-progress-track w-28"><div class="sm-progress-fill" style="width:${revPct}%"></div></div><span class="text-[12px] font-bold text-[#1d2f30]">${revPct}%</span></div></td>
          <td class="py-3 text-[12.5px] font-medium text-[#607371]">${recallCnt} question${recallCnt === 1 ? "" : "s"}</td>
        </tr>`;
    }

function smGetFilteredQuestions(ids) {
      const q = (document.getElementById("smSearchInput")?.value || "").trim().toLowerCase();
      const df = document.getElementById("smFilterDiff")?.value || "all";
      const st = document.getElementById("smFilterStatus")?.value || "all";
      const lv = document.getElementById("smFilterLevel")?.value || "all";
      return ids.map(id => smById[id]).filter(item => {
        if (!item) return false;
        if (df !== "all" && item.difficulty !== df) return false;
        if (lv !== "all" && item.exam_level !== lv) return false;
        if (st === "unattempted" && smProgress.attempts[item.id] && !smProgress.attempts[item.id].skipped) return false;
        if (st === "incorrect" && !smProgress.recallDue[item.id]) return false;
        if (st === "bookmarked" && !smProgress.bookmarks[item.id]) return false;
        if (st === "revised" && !smProgress.revised[item.id]) return false;
        if (q) {
          const hay = (item.topic + " " + item.microtopic + " " + item.stem + " " + item.chapter_title).toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
    }

function smSelectChapter(chNum) {
      smUI.activeChapter = chNum;
      const ch = STUDY_MATERIAL_AH_TAX.find(c => c.chapter_num === chNum);
      smUI.expandedTopic = ch && ch.topics.length ? ch.topics[0].name : null;
      smRenderExplorer();
    }

function smToggleTopic(tName) {
      smUI.expandedTopic = (smUI.expandedTopic === tName) ? null : tName;
      smRenderExplorer();
    }

function smRenderExplorer() {
      const chListEl = document.getElementById("smChapterList");
      if (chListEl) {
        chListEl.innerHTML = STUDY_MATERIAL_AH_TAX.map(c => {
          const isAct = c.chapter_num === smUI.activeChapter;
          return `<div onclick="smSelectChapter(${c.chapter_num})" class="sm-ch-item ${isAct ? "active" : ""} flex items-center justify-between gap-2.5">
            <div class="flex items-center gap-2.5 min-w-0">
              <span class="sm-ch-badge">${smEsc(c.chapter_roman)}</span>
              <div class="min-w-0">
                <div class="text-[13px] font-bold text-[#1d2f30] truncate">${smEsc(c.title)}</div>
                <div class="text-[11px] text-[#607371] truncate">${smEsc(c.subtitle)}</div>
              </div>
            </div>
            <span class="text-[12.5px] font-bold text-[#1d2f30] shrink-0">${c.count}${isAct ? " &rarr;" : ""}</span>
          </div>`;
        }).join("");
      }

      const ch = STUDY_MATERIAL_AH_TAX.find(c => c.chapter_num === smUI.activeChapter) || STUDY_MATERIAL_AH_TAX[0];
      document.getElementById("smActiveChTitle").textContent = `Chapter ${ch.chapter_roman} — ${ch.title}`;
      document.getElementById("smActiveChCount").textContent = `${ch.count} MCQs`;

      const chQs = STUDY_MATERIAL_AH_210.filter(x => x.chapter_num === ch.chapter_num);
      const chAtt = chQs.filter(x => smProgress.attempts[x.id] && !smProgress.attempts[x.id].skipped).length;
      const chRev = chQs.filter(x => smProgress.revised[x.id]).length;
      document.getElementById("smChProgressText").textContent = `Attempted ${chAtt} / ${chQs.length} · Revised ${chRev} / ${chQs.length}`;
      document.getElementById("smChProgressFill").style.width = `${chQs.length ? Math.round((chAtt / chQs.length) * 100) : 0}%`;

      const accEl = document.getElementById("smTopicAccordions");
      if (!accEl) return;
      accEl.innerHTML = ch.topics.map(tp => {
        const isOpen = smUI.expandedTopic === tp.name;
        const microPreview = tp.microtopics.map(m => m.name).join(" · ");
        const microRows = tp.microtopics.map(m => {
          const filtered = smGetFilteredQuestions(m.ids);
          const safeName = smEsc(m.name).replace(/'/g, "&#39;");
          const safeTopic = smEsc(tp.name).replace(/'/g, "&#39;");
          const isHigh = filtered.length > 0;
          return `<div class="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg ${isHigh ? "bg-white border border-[#d9e2e0]" : "bg-[#f5f8f7] border border-transparent opacity-60"}">
            <span class="text-[13px] font-semibold text-[#1d2f30]">${smEsc(m.name)}</span>
            <div class="flex items-center gap-3 shrink-0">
              <span class="text-[12px] text-[#607371]">${filtered.length} question${filtered.length === 1 ? "" : "s"}</span>
              <button type="button" ${filtered.length ? "" : "disabled"} onclick='smStartPractice(${JSON.stringify(filtered.map(x=>x.id))}, ${JSON.stringify(tp.name)}, ${JSON.stringify(m.name)})' class="sm-btn-primary text-[12px] px-3 py-1 disabled:opacity-40">Practise &rarr;</button>
            </div>
          </div>`;
        }).join("");

        return `<div class="rounded-xl border ${isOpen ? "border-[#b8cbc7] bg-[#f1f6f5]" : "border-[#e1e8e7] bg-white"} overflow-hidden">
          <button type="button" onclick='smToggleTopic(${JSON.stringify(tp.name)})' class="w-full text-left px-4 py-3 flex items-center justify-between gap-2 cursor-pointer">
            <div class="min-w-0">
              <div class="text-[14px] font-bold text-[#1d2f30]">${isOpen ? "▾" : "▸"} ${smEsc(tp.name)}</div>
              ${isOpen ? "" : `<div class="text-[11.5px] text-[#607371] truncate mt-0.5">${smEsc(microPreview)}</div>`}
            </div>
            <span class="text-[12.5px] font-bold text-[#476561] shrink-0">${tp.count} MCQs ${isOpen ? "" : "&rarr;"}</span>
          </button>
          ${isOpen ? `<div class="px-3 pb-3 space-y-2">${microRows}</div>` : ""}
        </div>`;
      }).join("");
    }

function smStartFilteredPractice() {
      const ch = STUDY_MATERIAL_AH_TAX.find(c => c.chapter_num === smUI.activeChapter);
      const ids = STUDY_MATERIAL_AH_210.filter(x => x.chapter_num === ch.chapter_num).map(x => x.id);
      const filtered = smGetFilteredQuestions(ids);
      if (!filtered.length) { alert("No questions match the current filters."); return; }
      smStartPractice(filtered.map(x => x.id), `Chapter ${ch.chapter_roman} — ${ch.title}`, `${filtered.length} filtered questions`);
    }

function smStartPractice(ids, title, subtitle) {
      if (!ids || !ids.length) return;
      smUI.sessionIds = ids.slice();
      smUI.sessionIdx = 0;
      smUI.sessionTitle = title || "Assam History";
      smUI.sessionSubtitle = subtitle || "";
      smUI.pendingPick = null;
      const firstId = smUI.sessionIds[0];
      const prev = smProgress.attempts[firstId];
      smUI.showRecall = Boolean(prev && !prev.skipped && !prev.correct);
      smShowSubView("practice");
    }

function smJumpToIdx(idx) {
      if (idx < 0 || idx >= smUI.sessionIds.length) return;
      smUI.sessionIdx = idx;
      smUI.pendingPick = null;
      const qid = smUI.sessionIds[idx];
      const prev = smProgress.attempts[qid];
      smUI.showRecall = Boolean(prev && !prev.skipped && !prev.correct);
      smRenderPractice();
    }

function smPickOption(letter) {
      const qid = smUI.sessionIds[smUI.sessionIdx];
      const prev = smProgress.attempts[qid];
      if (prev && !prev.skipped) return; // already submitted
      smUI.pendingPick = letter;
      smRenderPractice();
    }

function smSubmitAnswer() {
      const qid = smUI.sessionIds[smUI.sessionIdx];
      if (!smUI.pendingPick) { alert("Select an option (A–D) first."); return; }
      const item = smById[qid];
      const isCorrect = smUI.pendingPick === item.answer;
      smProgress.attempts[qid] = { picked: smUI.pendingPick, correct: isCorrect, skipped: false, ts: Date.now() };
      if (isCorrect) {
        delete smProgress.recallDue[qid];
        smUI.showRecall = false;
      } else {
        smProgress.recallDue[qid] = true;
        smUI.showRecall = true; // Automatically opens Recall Reading on wrong answer!
      }
      smUI.pendingPick = null;
      smSaveState();
      smRenderPractice();
    }

function smSkipQuestion() {
      const qid = smUI.sessionIds[smUI.sessionIdx];
      if (!smProgress.attempts[qid]) {
        smProgress.attempts[qid] = { picked: null, correct: false, skipped: true, ts: Date.now() };
        smSaveState();
      }
      if (smUI.sessionIdx + 1 < smUI.sessionIds.length) smJumpToIdx(smUI.sessionIdx + 1);
      else smRenderPractice();
    }

function smToggleBookmark(qid) {
      if (smProgress.bookmarks[qid]) delete smProgress.bookmarks[qid];
      else smProgress.bookmarks[qid] = true;
      smSaveState();
      smRenderPractice();
    }

function smToggleRecall(flag) {
      smUI.showRecall = flag;
      smRenderPractice();
    }

function smMarkRevised(qid) {
      smProgress.revised[qid] = true;
      delete smProgress.recallDue[qid];
      smSaveState();
      smRenderPractice();
    }

function smPractiseRelated(relId) {
      const rel = smById[relId];
      if (!rel) return;
      if (!smUI.sessionIds.includes(relId)) {
        smUI.sessionIds.push(relId);
      }
      smJumpToIdx(smUI.sessionIds.indexOf(relId));
    }

function smOpenSourceModal(qid) {
      const item = smById[qid];
      if (!item) return;
      document.getElementById("smSrcModalTitle").textContent = item.source.book;
      document.getElementById("smSrcModalMeta").textContent = `Chapter ${item.source.chapter}: ${item.source.chapter_title} · Printed p. ${item.source.printed_page} · PDF p. ${item.source.pdf_page}`;
      document.getElementById("smSrcModalExcerpt").textContent = item.source.excerpt;
      document.getElementById("smSrcModalAudit").innerHTML = `<strong>Audit status (${smEsc(item.audit_status)}):</strong> ${smEsc(item.audit_note)}`;
      document.getElementById("smSourceModal").classList.remove("hidden");
    }

function smCloseSourceModal() {
      document.getElementById("smSourceModal").classList.add("hidden");
    }

function smRenderTable(tbl) {
      if (!tbl || !tbl.rows || !tbl.rows.length) return "";
      return `<table class="sm-table mt-3">
        <thead><tr>${tbl.headers.map(h => `<th>${smEsc(h)}</th>`).join("")}</tr></thead>
        <tbody>${tbl.rows.map(r => `<tr>${r.map((cell, ci) => `<td class="${ci === 0 ? "font-medium" : ""}">${smEsc(cell)}</td>`).join("")}</tr>`).join("")}</tbody>
      </table>`;
    }

function smRenderPractice() {
      const ids = smUI.sessionIds;
      const idx = smUI.sessionIdx;
      const item = smById[ids[idx]];
      if (!item) return;
      const att = smProgress.attempts[item.id];
      const submitted = Boolean(att && !att.skipped);
      const isBm = Boolean(smProgress.bookmarks[item.id]);
      const diffCls = item.difficulty === "L1" ? "sm-pill-l1" : (item.difficulty === "L3" ? "sm-pill-l3" : "sm-pill-l2");

      document.getElementById("smPracCrumbCh").textContent = `Chapter ${item.chapter_roman}`;
      document.getElementById("smPracTopicTitle").textContent = item.topic;
      document.getElementById("smPracMicroSub").textContent = `${item.microtopic} · ${ids.length} question${ids.length === 1 ? "" : "s"}`;
      document.getElementById("smPracTopBar").style.width = `${Math.round(((idx + 1) / ids.length) * 100)}%`;

      const statusBanner = submitted
        ? (att.correct
            ? `<div class="flex items-center justify-between px-3.5 py-2 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-[12.5px] font-bold"><span>Correct answer</span><span class="font-medium text-emerald-700">Key verified (${item.answer})</span></div>`
            : `<div class="flex items-center justify-between px-3.5 py-2 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-[12.5px] font-bold"><span>Incorrect answer</span><span class="font-semibold text-rose-700">Saved to Recall Due</span></div>`)
        : "";

      const optsHtml = ["A", "B", "C", "D"].map(L => {
        let cls = "sm-opt";
        let tag = "";
        if (submitted) {
          if (L === item.answer) { cls += " sm-correct"; tag = '<span class="text-[11px] font-bold text-emerald-700 shrink-0">Correct answer</span>'; }
          else if (L === att.picked) { cls += " sm-wrong"; tag = '<span class="text-[11px] font-bold text-rose-700 shrink-0">Your answer</span>'; }
        } else if (smUI.pendingPick === L) {
          cls += " sm-selected"; tag = '<span class="text-[11px] font-bold text-[#476561] shrink-0">Selected</span>';
        }
        return `<button type="button" ${submitted ? "disabled" : ""} onclick="smPickOption('${L}')" class="${cls}">
          <span class="text-[13.5px] text-[#1d2f30]"><strong class="mr-2">${L}.</strong>${qFormatOption(item.options[L])}</span>${tag}
        </button>`;
      }).join("");

      const auditBanner = item.audit_status === "flagged"
        ? `<div class="text-[11.5px] bg-amber-50 border border-amber-200 text-amber-900 rounded-lg px-3 py-2"><strong>Editorial note:</strong> ${smEsc(item.audit_note)}</div>`
        : "";

      document.getElementById("smQuestionCard").innerHTML = `
        <div class="flex items-start justify-between gap-2">
          <div>
            <div class="text-[13.5px] font-bold text-[#1d2f30]">Question ${idx + 1} of ${ids.length}</div>
            <div class="text-[11.5px] text-[#607371]">Chapter ${item.chapter_roman} &middot; PDF Q.${item.pdf_qno} &middot; ${smEsc(item.qtype)}</div>
          </div>
          <span class="text-[11px] font-bold px-2.5 py-0.5 rounded-full ${diffCls}">${smEsc(item.difficulty_label)}</span>
        </div>
        ${statusBanner}
        ${auditBanner}
        <div class="text-[15.5px] font-bold text-[#1d2f30] leading-snug">
          ${formatPreStem(item)}
          ${smRenderTable(item.match_table)}
        </div>
        <div class="space-y-2.5 pt-1">${optsHtml}</div>
        ${submitted && !att.correct ? `<div class="text-[12.5px] text-[#607371]">Your error: ${smEsc(item.recall.error_hint)}</div>` : ""}
        <div class="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#e8efee]">
          <div class="flex items-center gap-2">
            <button type="button" onclick="smToggleBookmark('${item.id}')" class="sm-btn-secondary text-[12px] px-3 py-1.5">${isBm ? "★ Bookmarked" : "☆ Bookmark"}</button>
            ${submitted ? `<button type="button" onclick="smToggleRecall(true)" class="sm-btn-secondary text-[12px] px-3 py-1.5">Re-read microtopic</button>` : ""}
          </div>
          <div class="flex items-center gap-2">
            ${!submitted
              ? `<button type="button" onclick="smSkipQuestion()" class="sm-btn-secondary text-[12.5px] px-4 py-1.5">Skip</button>
                 <button type="button" onclick="smSubmitAnswer()" class="sm-btn-primary text-[12.5px] px-4 py-1.5">Submit answer &rarr;</button>`
              : (idx + 1 < ids.length
                  ? `<button type="button" onclick="smJumpToIdx(${idx + 1})" class="sm-btn-primary text-[12.5px] px-4 py-1.5">Next question &rarr;</button>`
                  : `<button type="button" onclick="smShowSubView('explorer')" class="sm-btn-primary text-[12.5px] px-4 py-1.5">Finish &amp; return &rarr;</button>`)}
          </div>
        </div>`;

      // Right Panel: Automatic Recall Reading OR Microtopic Progress
      const rightEl = document.getElementById("smRightPanel");
      if (smUI.showRecall && submitted) {
        const rel = item.related_id ? smById[item.related_id] : null;
        rightEl.innerHTML = `
          <div class="sm-card overflow-hidden border-[#b8cbc7]">
            <div class="px-5 py-3 bg-[#e7efed] border-b border-[#c9dad6] flex items-center justify-between">
              <span class="text-[14px] font-bold text-[#1d2f30]">Recall Reading</span>
              <button type="button" onclick="smToggleRecall(false)" class="text-[#476561] hover:text-[#1d2f30] text-lg font-bold px-1 cursor-pointer">&times;</button>
            </div>
            <div class="p-5 space-y-3.5">
              <div>
                <h3 class="text-[17px] font-bold text-[#1d2f30]">${smEsc(item.recall.title)}</h3>
                <p class="text-[11.5px] text-[#607371] mt-0.5">Topic: ${smEsc(item.topic)} &middot; Chapter ${item.chapter_roman}</p>
              </div>
              <p class="text-[13px] text-[#283c3b] leading-relaxed">${smEsc(item.recall.summary)}</p>
              ${smRenderTable(item.recall.table)}
              <div class="text-[12.5px] text-[#1d2f30] bg-[#f4f8f7] border border-[#dce6e4] rounded-lg px-3 py-2">
                <strong>Remember:</strong> ${smEsc(item.recall.remember)}
              </div>
              <div class="pt-3 border-t border-[#e8efee] flex items-start justify-between gap-2">
                <div class="min-w-0">
                  <div class="text-[12.5px] font-bold text-[#1d2f30]">Source: ${smEsc(item.source.book)}</div>
                  <div class="text-[11.5px] text-[#607371] mt-0.5">&ldquo;${smEsc(item.source.chapter_title)}&rdquo; &middot; Printed p. ${item.source.printed_page} &middot; PDF p. ${item.source.pdf_page}</div>
                </div>
                <button type="button" onclick="smOpenSourceModal('${item.id}')" class="sm-btn-secondary text-[11.5px] px-2.5 py-1.5 shrink-0">Open source &#8599;</button>
              </div>
              ${rel ? `<div class="text-[12px] text-[#607371] pt-1"><strong>Related question:</strong> ${smEsc(rel.stem.slice(0, 95))}${rel.stem.length > 95 ? "..." : ""}</div>` : ""}
              <div class="flex flex-wrap items-center gap-2 pt-2">
                <button type="button" onclick="smMarkRevised('${item.id}')" class="sm-btn-secondary text-[12px] px-3.5 py-2 flex-1">${smProgress.revised[item.id] ? "✓ Marked re-read" : "Mark as re-read"}</button>
                ${rel ? `<button type="button" onclick="smPractiseRelated('${rel.id}')" class="sm-btn-primary text-[12px] px-3.5 py-2 flex-1">Practise related &rarr;</button>` : ""}
              </div>
            </div>
          </div>`;
      } else {
        const cCnt = ids.filter(id => smProgress.attempts[id]?.correct).length;
        const wCnt = ids.filter(id => smProgress.attempts[id] && !smProgress.attempts[id].skipped && !smProgress.attempts[id].correct).length;
        const aCnt = cCnt + wCnt;
        const tiles = ids.map((id, i) => {
          const a = smProgress.attempts[id];
          let cls = "sm-nav-tile";
          if (i === idx) cls += " current";
          else if (a && !a.skipped) cls += a.correct ? " ok" : " bad";
          else if (a && a.skipped) cls += " skip";
          return `<button type="button" onclick="smJumpToIdx(${i})" class="${cls}">${i + 1}</button>`;
        }).join("");
        rightEl.innerHTML = `
          <div class="sm-card p-5 space-y-3">
            <div>
              <h3 class="text-[15px] font-bold text-[#1d2f30]">Microtopic Progress</h3>
              <p class="text-[12.5px] font-semibold text-[#36504d] mt-0.5">${smEsc(item.microtopic)}</p>
              <p class="text-[11.5px] text-[#607371]">${aCnt} of ${ids.length} attempted</p>
            </div>
            <div class="flex flex-wrap gap-1.5">${tiles}</div>
            <div class="pt-2 border-t border-[#e8efee] space-y-1 text-[12.5px]">
              <div class="flex justify-between"><span class="text-[#607371]">Correct</span><strong class="text-emerald-700">${cCnt}</strong></div>
              <div class="flex justify-between"><span class="text-[#607371]">Incorrect</span><strong class="text-rose-700">${wCnt}</strong></div>
            </div>
          </div>
          <div class="sm-card p-5">
            <h3 class="text-[14px] font-bold text-[#1d2f30]">Source &amp; recall</h3>
            <p class="text-[12.5px] text-[#607371] mt-1 leading-relaxed">After submission, an incorrect answer opens the corresponding E. A. Gait (1906) recall reading automatically.</p>
            ${submitted ? `<button type="button" onclick="smToggleRecall(true)" class="sm-btn-secondary text-[12px] px-3 py-1.5 mt-3">Open Recall Reading</button>` : ""}
          </div>`;
      }
    }
