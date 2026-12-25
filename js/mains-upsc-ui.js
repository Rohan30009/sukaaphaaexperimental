// Ordered feature initialization (classic scripts; shared lexical state).
{ const _el = document.getElementById("btnOpenMockFromDash"); if (_el) _el.addEventListener("click", () => switchView("mock")); }

document.getElementById("btnStartMockTest").addEventListener("click", startMockTest);

const _mpSel = document.getElementById("mockSourcePool");

const _mkSel = document.getElementById("mockMarking");

if (_mpSel) _mpSel.addEventListener("change", () => {
      const v = _mpSel.value;
      if (v === "cds") { mockMode = "cds_mode"; if (_mkSel) _mkSel.value = "cds"; }
      else if (v === "upsc" || v === "upsc_cds") { mockMode = "upsc_mode"; if (_mkSel) _mkSel.value = "upsc"; }
      else { mockMode = "apsc_mode"; if (_mkSel && (_mkSel.value === "cds" || _mkSel.value === "upsc")) _mkSel.value = "apsc"; }
      document.querySelectorAll("[data-mock-preset]").forEach(btn => {
        const isSel = btn.dataset.mockPreset === mockMode;
        btn.classList.toggle("border-emerald-400", isSel && mockMode === "apsc_mode");
        btn.classList.toggle("bg-emerald-500/20", isSel && mockMode === "apsc_mode");
        btn.classList.toggle("border-purple-400", isSel && mockMode === "upsc_mode");
        btn.classList.toggle("bg-purple-500/25", isSel && mockMode === "upsc_mode");
        btn.classList.toggle("border-teal-400", isSel && mockMode === "cds_mode");
        btn.classList.toggle("bg-teal-500/25", isSel && mockMode === "cds_mode");
        btn.classList.toggle("border-white/20", !isSel);
        btn.classList.toggle("bg-white/5", !isSel);
      });
      const startBtn = document.getElementById("btnStartMockTest");
      if (startBtn) {
        startBtn.textContent = mockMode === "cds_mode" ? "Start CDSE MOCK (120 Qs) →" : (mockMode === "upsc_mode" ? "Start UPSC MOCK (100 Qs) →" : "Start APSC MOCK (100 Qs) →");
      }
    });

document.getElementById("btnClearMockHistory").addEventListener("click", () => {
      const modeLbl = mtActiveTab === "cds_mode" ? "CDSE GK" : (mtActiveTab === "upsc_mode" ? "UPSC Prelims" : "APSC Prelims");
      if (!confirm(`Clear all detailed ${modeLbl} mock records? (Legacy summaries remain preserved.)`)) return;
      const filtered = loadMockFullHistory().filter(r => r.mode !== mtActiveTab);
      saveMockFullHistory(filtered);
      renderMockHistory();
      if (typeof updateDashboardPerfCards === "function") updateDashboardPerfCards();
      showToast(`${modeLbl} mock history cleared.`);
    });

document.getElementById("btnMockPrev").addEventListener("click", () => {
      if (mockState.currentIdx > 0) { mockState.currentIdx--; renderMockActiveQuestion(); renderMockPalette(); }
    });

document.getElementById("btnMockNext").addEventListener("click", () => {
      if (mockState.currentIdx < mockState.questions.length - 1) { mockState.currentIdx++; renderMockActiveQuestion(); renderMockPalette(); }
    });

document.getElementById("btnMockClearResp").addEventListener("click", () => {
      delete mockState.answers[mockState.currentIdx];
      renderMockActiveQuestion();
      renderMockPalette();
    });

document.getElementById("btnMockMarkReview").addEventListener("click", () => {
      const i = mockState.currentIdx;
      if (mockState.marked[i]) delete mockState.marked[i];
      else mockState.marked[i] = true;
      renderMockActiveQuestion();
      renderMockPalette();
    });

document.getElementById("btnSubmitMockNow").addEventListener("click", () => {
      const total = mockState.questions.length;
      const ans = Object.keys(mockState.answers).length;
      const unans = total - ans;
      const msg = unans > 0
        ? `You have answered ${ans} of ${total} questions (${unans} unanswered). Submit now and view your scorecard?`
        : `All ${total} questions answered! Submit now and view your scorecard?`;
      const modal = document.getElementById("mockSubmitModal");
      const msgEl = document.getElementById("mockSubmitModalMsg");
      if (modal && msgEl) {
        msgEl.textContent = msg;
        modal.classList.remove("hidden");
      } else {
        finishMockTest("Submitted manually");
      }
    });

const _btnCancelSub = document.getElementById("btnCancelSubmitModal");

if (_btnCancelSub) _btnCancelSub.addEventListener("click", () => {
      document.getElementById("mockSubmitModal")?.classList.add("hidden");
    });

const _btnConfSub = document.getElementById("btnConfirmSubmitModal");

if (_btnConfSub) _btnConfSub.addEventListener("click", () => {
      document.getElementById("mockSubmitModal")?.classList.add("hidden");
      finishMockTest("Submitted manually");
    });

document.getElementById("btnMockRetakeNew").addEventListener("click", () => { if(mockState.paperId){stopMockTimer();mockState.phase="setup";renderMockView();setMockSetupMode("papers");}else startMockTest(); });

document.getElementById("btnMockBackSetup").addEventListener("click", () => {
      stopMockTimer();
      mockState.phase = "setup";
      renderMockView();
    });

document.querySelectorAll("[data-rev-filter]").forEach(btn => {
      btn.addEventListener("click", () => {
        mockState.reviewFilter = btn.getAttribute("data-rev-filter");
        renderMockReviewList();
      });
    });

document.querySelectorAll("[data-rev-diff]").forEach(btn => {
      btn.addEventListener("click", () => {
        mockState.reviewDiff = btn.getAttribute("data-rev-diff");
        renderMockReviewList();
      });
    });

const revTopicSel = document.getElementById("mockReviewTopicSel");

if (revTopicSel) {
      revTopicSel.addEventListener("change", () => {
        mockState.reviewTopic = revTopicSel.value;
        renderMockReviewList();
      });
    }

let umPage = 1;

let umInited = false;

document.querySelectorAll("[data-mock-preset]").forEach(btn => {
      btn.addEventListener("click", () => setMockPreset(btn.dataset.mockPreset));
    });

if (typeof setMockPreset === "function") setMockPreset("apsc_mode");

const _mtTimeEl = document.getElementById("mtTimeFilter");

if (_mtTimeEl) _mtTimeEl.addEventListener("change", () => { mtTimePeriod = _mtTimeEl.value; renderMockHistory(); });

const _poolChangeEl = document.getElementById("mockSourcePool");

if (_poolChangeEl) _poolChangeEl.addEventListener("change", () => { if (typeof updateMockSummaryCard === "function") updateMockSummaryCard(); });

const _markChangeEl = document.getElementById("mockMarking");

if (_markChangeEl) _markChangeEl.addEventListener("change", () => { if (typeof updateMockSummaryCard === "function") updateMockSummaryCard(); });

(function(){
      const btnPQ = document.getElementById('btnTogglePriorityQueue');
      const drwPQ = document.getElementById('priorityQueueDrawer');
      if (btnPQ && drwPQ) {
        btnPQ.addEventListener('click', () => {
          drwPQ.classList.toggle('hidden');
          if (!drwPQ.classList.contains('hidden')) drwPQ.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        });
      }
    })();
