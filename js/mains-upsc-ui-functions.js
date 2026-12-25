// Hoisted feature functions; no initialization side effects.
function renderMockView() {
      document.getElementById("mockSetupPanel").classList.toggle("hidden", mockState.phase !== "setup");
      document.getElementById("mockActivePanel").classList.toggle("hidden", mockState.phase !== "active");
      document.getElementById("mockResultPanel").classList.toggle("hidden", mockState.phase !== "result");
      if (mockState.phase === "setup") renderMockHistory();
      else if (mockState.phase === "active") { renderMockActiveQuestion(); renderMockPalette(); }
      else if (mockState.phase === "result") renderMockResults();
    }

function initUpscMainsControls() {
      if (umInited) return;
      umInited = true;
      const ySel = document.getElementById("umFilterYear");
      const years = [...new Set(UPSC_MAINS_PYQS.map(q => q.year))].sort((a, b) => b - a);
      years.forEach(y => {
        const opt = document.createElement("option");
        opt.value = String(y);
        opt.textContent = String(y);
        ySel.appendChild(opt);
      });
      ["umSearch", "umFilterPaper", "umFilterYear", "umFilterStatus"].forEach(id => {
        const el = document.getElementById(id);
        el.addEventListener(id === "umSearch" ? "input" : "change", () => { umPage = 1; renderUpscMainsView(); });
      });
      document.getElementById("umResetBtn").addEventListener("click", () => {
        document.getElementById("umSearch").value = "";
        document.getElementById("umFilterPaper").value = "all";
        document.getElementById("umFilterYear").value = "all";
        document.getElementById("umFilterStatus").value = "all";
        umPage = 1;
        renderUpscMainsView();
      });
      ["umPrevBtn", "umPrevBtn2"].forEach(id => {
        document.getElementById(id).addEventListener("click", () => { if (umPage > 1) { umPage--; renderUpscMainsView(); window.scrollTo({top: 0, behavior: "smooth"}); } });
      });
      ["umNextBtn", "umNextBtn2"].forEach(id => {
        document.getElementById(id).addEventListener("click", () => { umPage++; renderUpscMainsView(); window.scrollTo({top: 0, behavior: "smooth"}); });
      });
      document.getElementById("umList").addEventListener("change", (e) => {
        const cb = e.target.closest("input[data-um-cb]");
        if (!cb) return;
        const id = cb.getAttribute("data-um-cb");
        const field = cb.getAttribute("data-um-field");
        if (!state[id]) state[id] = { studied: false, revised: false };
        state[id][field] = cb.checked;
        if (field === "revised" && cb.checked) state[id].studied = true;
        saveState();
        renderUpscMainsView();
      });
      document.getElementById("umPaperStrip").addEventListener("click", (e) => {
        const btn = e.target.closest("button[data-um-paper]");
        if (!btn) return;
        const p = btn.getAttribute("data-um-paper");
        document.getElementById("umFilterPaper").value = p;
        umPage = 1;
        renderUpscMainsView();
      });
    }

function renderUpscMainsView() {
      initUpscMainsControls();
      const sCount = UPSC_MAINS_PYQS.filter(q => state[q.id] && state[q.id].studied).length;
      const rCount = UPSC_MAINS_PYQS.filter(q => state[q.id] && state[q.id].revised).length;
      document.getElementById("umStudiedStat").textContent = `${sCount}/${UPSC_MAINS_PYQS.length.toLocaleString()}`;
      document.getElementById("umRevisedStat").textContent = `${rCount}/${UPSC_MAINS_PYQS.length.toLocaleString()}`;

      const papers = ["GS-I", "GS-II", "GS-III", "GS-IV"];
      document.getElementById("umPaperStrip").innerHTML = papers.map(p => {
        const pqs = UPSC_MAINS_PYQS.filter(q => q.paper === p);
        const ps = pqs.filter(q => state[q.id] && state[q.id].studied).length;
        return `<button type="button" data-um-paper="${p}" class="text-left p-2.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-purple-50 hover:border-purple-300 transition cursor-pointer">
          <div class="text-xs font-extrabold text-purple-900">${p}</div>
          <div class="text-[11px] text-slate-600 font-semibold">${pqs.length} Qs · ${ps} studied</div>
        </button>`;
      }).join("");

      const q = document.getElementById("umSearch").value.trim().toLowerCase();
      const fp = document.getElementById("umFilterPaper").value;
      const fy = document.getElementById("umFilterYear").value;
      const fs = document.getElementById("umFilterStatus").value;

      const filtered = UPSC_MAINS_PYQS.filter(item => {
        if (fp !== "all" && item.paper !== fp) return false;
        if (fy !== "all" && String(item.year) !== fy) return false;
        const st = state[item.id] || {};
        if (fs === "pending" && st.studied) return false;
        if (fs === "studied" && !st.studied) return false;
        if (fs === "revised" && !st.revised) return false;
        if (q) {
          const hay = (item.year + " " + item.paper + " " + item.qno + " " + item.text + " " + item.tag).toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });

      const totalPages = Math.max(1, Math.ceil(filtered.length / UM_PER_PAGE));
      if (umPage > totalPages) umPage = totalPages;
      const start = (umPage - 1) * UM_PER_PAGE;
      const slice = filtered.slice(start, start + UM_PER_PAGE);

      document.getElementById("umResultCount").textContent =
        `Showing ${filtered.length ? start + 1 : 0}–${Math.min(start + UM_PER_PAGE, filtered.length)} of ${filtered.length} questions (Page ${umPage}/${totalPages})`;

      ["umPrevBtn", "umPrevBtn2"].forEach(id => { document.getElementById(id).disabled = umPage <= 1; });
      ["umNextBtn", "umNextBtn2"].forEach(id => { document.getElementById(id).disabled = umPage >= totalPages; });

      const listEl = document.getElementById("umList");
      if (!filtered.length) {
        listEl.innerHTML = `<div class="bg-white rounded-xl border border-slate-200 py-10 text-center text-sm text-slate-500">No UPSC Mains questions match your filters.</div>`;
        return;
      }

      const paperColor = {
        "GS-I": "bg-amber-800",
        "GS-II": "bg-blue-800",
        "GS-III": "bg-emerald-800",
        "GS-IV": "bg-purple-800",
      };

      listEl.innerHTML = slice.map(item => {
        const st = state[item.id] || { studied: false, revised: false };
        const cardCls = st.revised ? "border-indigo-300 bg-indigo-50/40" : (st.studied ? "border-emerald-300 bg-emerald-50/30" : "border-slate-200 bg-white");
        return `<div class="rounded-xl border ${cardCls} p-4 shadow-sm">
          <div class="flex flex-wrap items-center justify-between gap-2 mb-2">
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="text-[10.5px] font-extrabold px-2 py-0.5 rounded ${paperColor[item.paper] || 'bg-slate-800'} text-white">${item.paper} · ${item.year} · ${item.qno}</span>
              ${item.marks ? `<span class="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700">${esc(item.marks)}</span>` : ''}
              ${item.words ? `<span class="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-600">${esc(item.words)}</span>` : ''}
              ${item.tag ? `<span class="text-[10px] font-semibold px-2 py-0.5 rounded bg-purple-50 text-purple-800 border border-purple-200">${esc(item.tag)}</span>` : ''}
            </div>
            <div class="flex items-center gap-3 no-print">
              <label class="inline-flex items-center gap-1.5 cursor-pointer text-[11px] font-semibold ${st.studied ? "text-emerald-700" : "text-slate-500"}">
                <input type="checkbox" class="cb-custom cb-studied !w-4 !h-4" data-um-cb="${item.id}" data-um-field="studied" ${st.studied ? "checked" : ""} />
                Studied
              </label>
              <label class="inline-flex items-center gap-1.5 cursor-pointer text-[11px] font-semibold ${st.revised ? "text-indigo-700" : "text-slate-500"}">
                <input type="checkbox" class="cb-custom cb-revised !w-4 !h-4" data-um-cb="${item.id}" data-um-field="revised" ${st.revised ? "checked" : ""} />
                Revised
              </label>
            </div>
          </div>
          <div class="text-sm text-slate-800 leading-relaxed font-medium">${formatPreStem(item)}</div>
        </div>`;
      }).join("");
    }

function openPrelimsBucket(val) {
      if (typeof prePracticeCollection !== 'undefined') prePracticeCollection = null;
      if (val === 'group:upsc_qb') {
        if (typeof preQb !== 'undefined') preQb = 'upsc_qb';
      } else if (val === 'group:entire_qb') {
        if (typeof preQb !== 'undefined') preQb = 'entire_qb';
      } else {
        if (typeof preQb !== 'undefined') preQb = 'apsc_qb';
      }
      const qbSel = document.getElementById('preQbSelect');
      if (qbSel && typeof preQb !== 'undefined') qbSel.value = preQb;
      if (typeof prePage !== 'undefined') prePage = 1;
      if (typeof preFocusIdx !== 'undefined') preFocusIdx = 0;
      switchView('prelims');
    }

function openUpscMainsPaper(paperId) {
      switchView('upsc-mains');
      const sel = document.getElementById('umFilterPaper');
      if (sel) { sel.value = paperId; }
      if (typeof umPage !== 'undefined') umPage = 1;
      if (typeof renderUpscMainsView === 'function') renderUpscMainsView();
    }
