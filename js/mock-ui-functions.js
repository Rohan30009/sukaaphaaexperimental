// Hoisted feature functions; no initialization side effects.
function getMockDifficulty(m) {
      if (!m) return "Medium";
      const stem = (m.stem || "").toLowerCase();
      const exam = (m.exam || "");
      const isUpsc = exam.startsWith("UPSC");
      const hasMultiStmt = /consider the following|which of the following statements|statement[\s-]*i|statement[\s-]*1|how many of the above|only one|only two|only three/.test(stem);
      const hasMatchOrAssertion = /match list|assertion\s*\(a\)|both \(a\) and \(r\)|pairs? given above/.test(stem);
      if (isUpsc && (stem.includes("how many of the above") || stem.includes("statement-i") || (hasMultiStmt && stem.length > 210) || (hasMatchOrAssertion && stem.length > 220))) {
        return "Hard";
      }
      if (!isUpsc && hasMultiStmt && stem.length > 260) return "Hard";
      if (isUpsc || hasMultiStmt || hasMatchOrAssertion || stem.length > 145) return "Medium";
      return "Easy";
    }

function fisherYatesShuffle(arr) {
      const a = arr.slice();
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const tmp = a[i];
        a[i] = a[j];
        a[j] = tmp;
      }
      return a;
    }

function formatClock(sec) {
      const s = Math.max(0, Math.floor(sec));
      const h = Math.floor(s / 3600);
      const m = Math.floor((s % 3600) / 60);
      const r = s % 60;
      return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
    }

function loadMockHistory() {
      try {
        const raw = SukaphaStore.getItem(MOCK_HISTORY_KEY);
        return raw ? JSON.parse(raw) : [];
      } catch (e) {
        return [];
      }
    }

function saveMockHistory(list) {
      try {
        safeSetStorage(MOCK_HISTORY_KEY, JSON.stringify(list));
      } catch (e) {}
    }

function reopenFullMock(recId) {
      const fullHist = loadMockFullHistory();
      const rec = fullHist.find(r => r.id === recId);
      if (!rec) { showToast("Mock record not found."); return; }
      const qMap = {};
      PRELIMS_MCQS.forEach(q => { qMap[q.id] = q; });
      const qs = (rec.questionIds || []).map((id,i) => {
        const q=qMap[id]; if(!q)return null;
        const order=rec.paperOptionOrders?.[i];
        if(!order)return q;
        const letters=['A','B','C','D'];
        const v=rec.paperVariants?.[i];
        return {...q,...(v?{stem:v.stemText,expl:v.explanation,paperVariant:v}:{}),canonicalOptionOrder:order,options:v?Object.fromEntries(letters.map((l,j)=>[l,v.optionText[j]])):Object.fromEntries(letters.map((l,j)=>[l,q.options[order[j]]])),answer:rec.correctAnswers?.[i]||letters[order.indexOf(q.answer)],paperPosition:i+1,paperUnscored:!!rec.paperUnscored?.[i],paperSourceImage:rec.paperSourceImages?.[i]||null};
      });
      if(qs.some(q=>!q)){showToast("Some original questions are unavailable.");return;}
      if (!qs.length) { showToast("Original questions for this mock could not be resolved."); return; }

      // Recompute topicMap/diffMap/reg safely from saved stats or live questions
      const topicMap = {};
      PRELIMS_TOPICS.forEach(t => {
        const s = (rec.subjectStats && rec.subjectStats[t.key]) || null;
        topicMap[t.key] = s ? { ...s } : { key: t.key, short: t.short, c: 0, w: 0, s: 0, t: 0 };
      });
      const diffMap = rec.diffStats ? JSON.parse(JSON.stringify(rec.diffStats)) : {
        Easy: { c: 0, w: 0, s: 0, t: 0 },
        Medium: { c: 0, w: 0, s: 0, t: 0 },
        Hard: { c: 0, w: 0, s: 0, t: 0 },
      };
      const reg = rec.regionStats ? JSON.parse(JSON.stringify(rec.regionStats)) : {
        assam: { c: 0, w: 0, s: 0, t: 0 },
        nat: { c: 0, w: 0, s: 0, t: 0 },
      };

      const scoreFmt = rec.marking === "apsc"
        ? (Number.isInteger(rec.score) ? String(rec.score) : Number(rec.score).toFixed(1))
        : (rec.marking === "upsc" || rec.marking === "cds" ? Number(rec.score).toFixed(2) : String(rec.score));

      stopMockTimer();
      mockState = {
        phase: "result",
        attemptType:rec.attemptType,paperId:rec.paperId,paperTitle:rec.paperTitle,durationSec:rec.durationSec,
        mode: rec.mode,
        targetTotal: qs.length,
        questions: qs,
        answers: { ...(rec.answers || {}) },
        marked: { ...(rec.marked || {}) },
        currentIdx: 0,
        remainingSec: 0,
        timerId: null,
        marking: rec.marking || "apsc",
        pool: rec.pool || "all_both",
        startedAt: rec.timestamp || Date.now(),
        submitReason: `Reopened · ${rec.dateTime || rec.date} · ${rec.submitReason || "Submitted"}`,
        reviewFilter: "all",
        reviewDiff: "all",
        reviewTopic: "all",
        lastResult: {
          correct: rec.correct,
          wrong: rec.wrong,
          skipped: rec.skipped,
          score: scoreFmt,
          maxScore: rec.maxScore,
          unscored:rec.unscored||0,
          accuracy: rec.accuracy,
          timeUsed: rec.timeUsed,
          reg,
          diffMap,
          topicMap,
        },
      };
      if (window.SukaphaStateAccess.getCurrentView() !== "mock") {
        switchView("mock");
      } else {
        renderMockView();
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    }

function mountSharedPerfPanel(slotId) {
      const panel = document.getElementById("sharedMockPerfPanel");
      const slot = document.getElementById(slotId);
      if (panel && slot && panel.parentElement !== slot) {
        slot.appendChild(panel);
      }
    }

function filterByTimePeriod(rows, period) {
      if (!period || period === "all") return rows;
      const days = Number(period);
      if (!Number.isFinite(days) || days <= 0) return rows;
      const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;
      return rows.filter(r => {
        if (r.timestamp) return Number(r.timestamp) >= cutoff;
        const parsed = Date.parse(r.date || r.dateTime || "");
        return !isNaN(parsed) ? parsed >= cutoff : true;
      });
    }

function fmtMockNum(val, mode) {
      if (val === null || val === undefined || isNaN(val)) return "\u2014";
      const n = Number(val);
      if (Number.isInteger(n)) return String(n);
      if (mode === "apsc_mode") return (Math.round(n * 10) / 10).toString();
      return n.toFixed(2).replace(/\.?0+$/, "");
    }

function fmtShortDuration(t) {
      if (!t || typeof t !== "string") return t || "\u2014";
      const parts = t.trim().split(":").map(Number);
      if (parts.length === 3 && parts.every(x => !isNaN(x))) {
        const [h, m, s] = parts;
        if (h > 0) return `${h}h ${m}m`;
        if (m > 0) return `${m}m ${s}s`;
        return `${s}s`;
      }
      return t;
    }

function renderMockHistory() {
      const wrap = document.getElementById("mockHistoryWrap");
      if (!wrap) return;

      // Sync exam filter tabs
      document.querySelectorAll("[data-mt-tab]").forEach(btn => {
        btn.classList.toggle("is-active", btn.dataset.mtTab === mtActiveTab);
      });

      const modeNames = { apsc_mode: "APSC Prelims", upsc_mode: "UPSC Prelims", cds_mode: "CDSE GK" };
      const modeMax = { apsc_mode: 200, upsc_mode: 200, cds_mode: 100 };
      const periodLabels = { all: "All completed tests", "7": "Last 7 days", "30": "Last 30 days", "90": "Last 90 days" };
      const maxVal = modeMax[mtActiveTab] || 200;

      const subEl = document.getElementById("mtChartSubtitle");
      if (subEl) subEl.textContent = `Out of ${maxVal} marks`;
      const subjSubEl = document.getElementById("mtSubjSubtitle");
      if (subjSubEl) subjSubEl.textContent = periodLabels[mtTimePeriod] || "All completed tests";

      const allFull = loadMockFullHistory();
      const modeRows = allFull.filter(r => r.mode === mtActiveTab);
      const rows = filterByTimePeriod(modeRows, mtTimePeriod);
      const cnt = rows.length;

      const latestScore = cnt ? Number(rows[0].score || 0) : null;
      const avgScore = cnt ? (rows.reduce((a, r) => a + Number(r.score || 0), 0) / cnt) : null;
      const bestScore = cnt ? Math.max(...rows.map(r => Number(r.score || 0))) : null;
      const totCorrect = rows.reduce((a, r) => a + Number(r.correct || 0), 0);
      const totWrong = rows.reduce((a, r) => a + Number(r.wrong || 0), 0);
      const totAttempted = totCorrect + totWrong;
      const overallAcc = totAttempted ? ((totCorrect / totAttempted) * 100) : null;

      const setTxt = (id, v) => { const e = document.getElementById(id); if (e) e.textContent = v; };
      setTxt("mtStatCount", String(cnt));
      setTxt("mtStatLatest", cnt ? fmtMockNum(latestScore, mtActiveTab) : "\u2014");
      setTxt("mtStatLatestMax", `/ ${maxVal}`);
      setTxt("mtStatAvg", cnt ? fmtMockNum(avgScore, mtActiveTab) : "\u2014");
      setTxt("mtStatAvgMax", `/ ${maxVal}`);
      setTxt("mtStatBest", cnt ? fmtMockNum(bestScore, mtActiveTab) : "\u2014");
      setTxt("mtStatBestMax", `/ ${maxVal}`);
      setTxt("mtStatAcc", overallAcc !== null ? `${overallAcc.toFixed(1)}%` : "\u2014");
      setTxt("mtStatAccSub", `${totCorrect} of ${totAttempted} attempted`);
      setTxt("mtAvgLegend", cnt ? `Average ${fmtMockNum(avgScore, mtActiveTab)}` : "Average \u2014");
      setTxt("mtHistAttemptCount", `${cnt} ${cnt === 1 ? "attempt" : "attempts"}`);

      // Score trend line chart + personal average reference line (chronological)
      const chartCanvas = document.getElementById("mtScoreChart");
      const chartEmpty = document.getElementById("mtScoreChartEmpty");
      if (mtChartInstance) { mtChartInstance.destroy(); mtChartInstance = null; }
      if (chartCanvas && chartEmpty) {
        if (!cnt) {
          chartEmpty.classList.remove("hidden");
        } else {
          chartEmpty.classList.add("hidden");
          const chron = rows.slice().reverse();
          const avgLineVal = Math.round(avgScore * 100) / 100;
          if (typeof Chart !== "undefined") mtChartInstance = new Chart(chartCanvas.getContext("2d"), {
            type: "line",
            plugins: [mtChartLabelsPlugin],
            data: {
              labels: chron.map((r, i) => `Mock ${i + 1}`),
              datasets: [
                {
                  label: "Score",
                  data: chron.map(r => Math.round(Number(r.score || 0) * 100) / 100),
                  borderColor: "#466962",
                  backgroundColor: "#466962",
                  borderWidth: 2,
                  tension: 0.15,
                  fill: false,
                  pointRadius: 4.5,
                  pointHoverRadius: 6,
                  pointBackgroundColor: "#466962",
                  pointBorderColor: "#ffffff",
                  pointBorderWidth: 1.5,
                },
                {
                  label: "Average",
                  data: chron.map(() => avgLineVal),
                  borderColor: "#9ab0aa",
                  borderDash: [5, 5],
                  borderWidth: 1.5,
                  pointRadius: 0,
                  pointHoverRadius: 0,
                  fill: false,
                },
              ],
            },
            options: {
              responsive: true,
              maintainAspectRatio: false,
              layout: { padding: { top: 20, right: 8, left: 2 } },
              plugins: {
                legend: { display: false },
                tooltip: {
                  callbacks: {
                    title: (items) => {
                      const idx = items[0].dataIndex;
                      const r = chron[idx];
                      return `Mock ${idx + 1} · ${r ? (r.date || "") : ""}`;
                    },
                  },
                },
              },
              scales: {
                y: {
                  min: 0,
                  suggestedMax: maxVal,
                  grid: { color: "#ebf0ee" },
                  border: { display: false },
                  ticks: { font: { size: 10 }, color: "#6d807e", maxTicksLimit: 5 },
                },
                x: {
                  grid: { display: false },
                  border: { color: "#e5ece9" },
                  ticks: { font: { size: 10.5 }, color: "#607371" },
                },
              },
            },
          });
        }
      }

      // Subject-wise cumulative accuracy (7 syllabus categories)
      const subjWrap = document.getElementById("mtSubjectStatsWrap");
      if (subjWrap) {
        const niceShort = {
          i: "Current Affairs",
          ii: "History & INM",
          iii: "Geography",
          iv: "Polity & Governance",
          v: "Economy",
          vi: "Environment",
          vii: "General Science",
        };
        const agg = {};
        PRELIMS_TOPICS.forEach(t => { agg[t.key] = { short: niceShort[t.key] || t.short, c: 0, w: 0, s: 0, t: 0 }; });
        rows.forEach(r => {
          const sm = r.subjectStats || {};
          PRELIMS_TOPICS.forEach(t => {
            if (sm[t.key]) {
              agg[t.key].c += sm[t.key].c || 0;
              agg[t.key].w += sm[t.key].w || 0;
              agg[t.key].s += sm[t.key].s || 0;
              agg[t.key].t += sm[t.key].t || 0;
            }
          });
        });
        subjWrap.innerHTML = PRELIMS_TOPICS.map(t => {
          const d = agg[t.key];
          const att = d.c + d.w;
          const acc = att ? Math.round((d.c / att) * 100) : null;
          const pctCls = acc === null ? "text-[#8ea09d]" : (acc < 80 ? "text-[#a67628]" : "text-[#3f645c]");
          return `<div class="flex items-center gap-3 text-[12px]">
            <span class="w-[130px] sm:w-[142px] text-[#2d4140] truncate shrink-0">${esc(d.short)}</span>
            <div class="mt-bar-track flex-1"><div class="mt-bar-fill" style="width:${acc !== null ? acc : 0}%"></div></div>
            <span class="w-[62px] text-right text-[11.5px] text-[#607371] shrink-0 tabular-nums">${att ? `${d.c} / ${att}` : "0 / 0"}</span>
            <span class="w-[40px] text-right font-bold shrink-0 tabular-nums ${pctCls}">${acc !== null ? `${acc}%` : "\u2014"}</span>
          </div>`;
        }).join("");
      }

      // Chronological mock test history table (newest first with true Mock N index)
      if (!cnt) {
        wrap.innerHTML = `<div class="py-6 text-center text-[12.5px] text-[#607371] bg-[#fafcfb] rounded-lg border border-dashed border-[#d7e0dd]">No completed <strong>${esc(modeNames[mtActiveTab])}</strong> mocks found for this filter. Start one from Mock Test to begin tracking.</div>`;
      } else {
        wrap.innerHTML = `<div class="overflow-x-auto"><table class="w-full text-left border-collapse mt-hist-table">
          <thead><tr>
            <th>Attempt</th>
            <th>Date</th>
            <th>Score</th>
            <th>Correct</th>
            <th>Wrong</th>
            <th>Skipped</th>
            <th>Accuracy</th>
            <th>Time taken</th>
            <th class="text-right"></th>
          </tr></thead>
          <tbody>${rows.map((h, i) => {
            const mockNum = cnt - i;
            const accDisp = Number.isFinite(Number(h.accuracy)) ? `${Number(h.accuracy).toFixed(1).replace(/\.0$/, "")}%` : "\u2014";
            return `<tr>
              <td class="font-bold text-[#1d2f30] whitespace-nowrap">Mock ${mockNum}</td>
              <td class="text-[#5a6f6d] whitespace-nowrap">${esc(h.date || h.dateTime || "")}</td>
              <td class="font-bold text-[#1d2f30] whitespace-nowrap">${esc(h.scoreText)}</td>
              <td class="tabular-nums">${h.correct}</td>
              <td class="tabular-nums">${h.wrong}</td>
              <td class="tabular-nums">${h.skipped}</td>
              <td class="tabular-nums">${accDisp}</td>
              <td class="text-[#5a6f6d] whitespace-nowrap">${esc(fmtShortDuration(h.timeUsed))}</td>
              <td class="text-right"><button type="button" onclick="reopenFullMock('${esc(h.id)}')" class="mt-review-btn">Review</button></td>
            </tr>`;
          }).join("")}</tbody>
        </table></div>`;
      }

      

      // Preserve and display legacy summary records separately
      const legacy = loadMockHistory();
      const legSec = document.getElementById("mockLegacyHistorySection");
      const legWrap = document.getElementById("mockLegacyHistoryWrap");
      if (legSec && legWrap) {
        if (legacy && legacy.length) {
          legSec.classList.remove("hidden");
          legWrap.innerHTML = `<table class="w-full text-left text-xs border-collapse">
            <thead><tr class="border-b border-[#e5ece9] text-[#607371] uppercase text-[10px]">
              <th class="py-1.5 pr-3">Date</th>
              <th class="py-1.5 pr-3">Pool</th>
              <th class="py-1.5 pr-3">Score</th>
              <th class="py-1.5 pr-3">C / W / S</th>
              <th class="py-1.5 pr-3">Accuracy</th>
              <th class="py-1.5">Time Used</th>
            </tr></thead>
            <tbody>${legacy.map(h => `<tr class="border-b border-[#eef2f0]">
              <td class="py-1.5 pr-3 text-[#1d2f30]">${esc(h.date)}</td>
              <td class="py-1.5 pr-3 text-[#607371]">${esc(h.poolLabel)}</td>
              <td class="py-1.5 pr-3 font-semibold text-[#1d2f30]">${esc(h.scoreText)}</td>
              <td class="py-1.5 pr-3"><span class="text-emerald-700 font-bold">${h.correct}</span> / <span class="text-rose-700 font-bold">${h.wrong}</span> / <span class="text-[#607371]">${h.skipped}</span></td>
              <td class="py-1.5 pr-3 text-[#1d2f30]">${h.accuracy}%</td>
              <td class="py-1.5 text-[#607371] font-mono">${esc(h.timeUsed)}</td>
            </tr>`).join("")}</tbody>
          </table>`;
        } else {
          legSec.classList.add("hidden");
        }
      }
    }

function stopMockTimer() {
      if (mockState.timerId) {
        clearInterval(mockState.timerId);
        mockState.timerId = null;
      }
    }

function updateMockTimerUI() {
      const el = document.getElementById("mockTimerDisplay");
      if (!el) return;
      el.textContent = formatClock(mockState.remainingSec);
      el.classList.remove("timer-warn", "timer-danger");
      if (mockState.remainingSec <= 300) el.classList.add("timer-danger");
      else if (mockState.remainingSec <= 900) el.classList.add("timer-warn");
    }

function updateMockSummaryCard() {
      const poolEl = document.getElementById("mockSourcePool");
      const markEl = document.getElementById("mockMarking");
      const pool = poolEl ? poolEl.value : "all_both";
      const marking = markEl ? markEl.value : "apsc";

      const isCdsMode = (mockMode === "cds_mode");
      const isNoAssam = (mockMode === "upsc_mode" || mockMode === "cds_mode" || pool === "upsc" || pool === "cds" || pool === "nda" || pool === "upsc_cds");
      const targetQ = isCdsMode ? 120 : 100;
      const assamQ = isNoAssam ? 0 : 33;
      const genQ = targetQ - assamQ;

      let maxMarks = "200";
      let markText = "+2 / \u22120.5";
      if (marking === "apsc") { maxMarks = String(targetQ * 2); markText = "+2 / \u22120.5"; }
      else if (marking === "upsc") { maxMarks = String(targetQ * 2); markText = "+2 / \u22120.667"; }
      else if (marking === "cds") {
        maxMarks = targetQ === 120 ? "100" : String(Math.round((targetQ * 100 / 120) * 100) / 100);
        markText = "+0.833 / \u22120.278";
      } else if (marking === "none") { maxMarks = String(targetQ * 2); markText = "+2 / 0"; }
      else if (marking === "raw") { maxMarks = String(targetQ); markText = "+1 / 0"; }

      const setTxt = (id, v) => { const e = document.getElementById(id); if (e) e.textContent = v; };
      setTxt("mtSumQuestions", String(targetQ));
      setTxt("mtSumDuration", "2 hours");
      setTxt("mtSumSplit", `${assamQ} / ${genQ}`);
      setTxt("mtSumMaxMarks", maxMarks);
      setTxt("mtSumMarking", markText);

      const startBtn = document.getElementById("btnStartMockTest");
      if (startBtn) {
        startBtn.innerHTML = mockMode === "cds_mode"
          ? "Start CDSE mock test &rarr;"
          : (mockMode === "upsc_mode" ? "Start UPSC mock test &rarr;" : "Start APSC mock test &rarr;");
      }

      // Live eligible bank count note
      const noteEl = document.getElementById("mtBankCountNote");
      if (noteEl && typeof PRELIMS_MCQS !== "undefined") {
        let eligible = PRELIMS_MCQS.filter(qEligible);
        if (pool === "all") eligible = eligible.filter(m => !m.isUpsc && !m.isCds && !m.isCapf && !m.isNda);
        else if (pool === "cce") eligible = eligible.filter(m => m.isCce);
        else if (pool === "allied") eligible = eligible.filter(m => !m.isCce && !m.isUpsc && !m.isCds && !m.isCapf && !m.isNda);
        else if (pool === "upsc") eligible = eligible.filter(m => m.isUpsc);
        else if (pool === "cds") eligible = eligible.filter(m => m.isCds);
        else if (pool === "nda") eligible = eligible.filter(m => m.isNda);
        else if (pool === "upsc_cds") eligible = eligible.filter(m => m.isUpsc || m.isCds || m.isCapf || m.isNda);
        if (isNoAssam) eligible = eligible.filter(m => !m.assam);
        noteEl.textContent = `${eligible.length.toLocaleString("en-IN")} eligible questions in the selected pool`;
      }
    }

function setMockPreset(mode) {
      mockMode = mode;
      document.querySelectorAll("[data-mock-preset]").forEach(btn => {
        btn.classList.toggle("is-active", btn.dataset.mockPreset === mode);
      });
      const poolEl = document.getElementById("mockSourcePool");
      const markEl = document.getElementById("mockMarking");
      if (mode === "apsc_mode") {
        if (poolEl) poolEl.value = "all_both";
        if (markEl) markEl.value = "apsc";
      } else if (mode === "upsc_mode") {
        if (poolEl) poolEl.value = "upsc_cds";
        if (markEl) markEl.value = "upsc";
      } else if (mode === "cds_mode") {
        if (poolEl) poolEl.value = "upsc_cds";
        if (markEl) markEl.value = "cds";
      }
      updateMockSummaryCard();
    }

function startMockTest() {
      stopMockTimer();
      const pool = document.getElementById("mockSourcePool").value;
      const marking = document.getElementById("mockMarking").value;
      let base = PRELIMS_MCQS.filter(q=>qEligible(q)&&(q.topic!=="viii"||pool==="allied"));
      if (pool === "all") base = base.filter(m => !m.isUpsc && !m.isCds && !m.isCapf && !m.isNda);
      else if (pool === "cce") base = base.filter(m => m.isCce);
      else if (pool === "allied") base = base.filter(m => !m.isCce && !m.isUpsc && !m.isCds && !m.isCapf && !m.isNda);
      else if (pool === "upsc") base = base.filter(m => m.isUpsc);
      else if (pool === "cds") base = base.filter(m => m.isCds);
      else if (pool === "nda") base = base.filter(m => m.isNda);
      else if (pool === "upsc_cds") base = base.filter(m => m.isUpsc || m.isCds || m.isCapf || m.isNda);

      const isCdsMode = (mockMode === "cds_mode");
      const isNoAssam = (mockMode === "upsc_mode" || mockMode === "cds_mode" || pool === "upsc" || pool === "cds" || pool === "nda" || pool === "upsc_cds");
      const targetTotal = (SukaphaExamConfig.modes[mockMode] || SukaphaExamConfig.modes.apsc_mode).questionCount;
      const targetAssam = isNoAssam ? 0 : MOCK_ASSAM_Q;

      let picked = [];
      if (isNoAssam) {
        const nonAssamPool = fisherYatesShuffle(base.filter(m => !m.assam));
        picked = nonAssamPool.slice(0, Math.min(targetTotal, nonAssamPool.length));
      } else {
        const assamPool = fisherYatesShuffle(base.filter(m => m.assam));
        const nonAssamPool = fisherYatesShuffle(base.filter(m => !m.assam));
        const takeAssam = Math.min(targetAssam, assamPool.length);
        const takeNon = Math.min(targetTotal - takeAssam, nonAssamPool.length);
        picked = assamPool.slice(0, takeAssam).concat(nonAssamPool.slice(0, takeNon));
        if (picked.length < targetTotal) {
          const used = new Set(picked.map(x => x.id));
          const extra = fisherYatesShuffle(base.filter(m => !used.has(m.id)));
          picked = picked.concat(extra.slice(0, targetTotal - picked.length));
        }
      }
      picked = fisherYatesShuffle(picked);

      mockState = {
        phase: "active",
        mode: mockMode,
        targetTotal: picked.length,
        questions: picked,
        answers: {},
        marked: {},
        currentIdx: 0,
        remainingSec: MOCK_DURATION_SEC,
        timerId: null,
        marking,
        pool,
        startedAt: Date.now(),
        submitReason: "Submitted manually",
        reviewFilter: "all",
        reviewDiff: "all",
        reviewTopic: "all",
        lastResult: null,
      };

      renderMockView();
      mockState.timerId = setInterval(() => {
        if (mockState.phase !== "active") { stopMockTimer(); return; }
        mockState.remainingSec--;
        updateMockTimerUI();
        if (mockState.remainingSec <= 0) {
          stopMockTimer();
          finishMockTest("Time's up (2 hrs completed) — Auto-submitted");
        }
      }, 1000);
    }

function renderMockActiveQuestion() {
      const idx = mockState.currentIdx;
      const m = mockState.questions[idx];
      if (!m) return;
      const total = mockState.questions.length;
      const assamCnt = mockState.questions.filter(q => q.assam).length;

      document.getElementById("mockProgressBadge").textContent = `Q ${idx + 1} / ${total}`;
      document.getElementById("mockPoolBadge").textContent = `${assamCnt} Assam · ${total - assamCnt} Nat./Global`;
      document.getElementById("mockQNumBadge").textContent = `Q${idx + 1}`;
      const srcEl = document.getElementById("mockQSourceBadge");
      srcEl.textContent = mockState.paperTitle ? mockState.paperTitle : `${m.exam} · #${m.qnum}`;
      srcEl.className = `text-[10.5px] font-extrabold px-2 py-0.5 rounded text-white ${m.isCapf ? "bg-amber-700" : (m.isCds ? "bg-teal-700" : (m.isUpsc ? "bg-purple-800" : (m.isCce ? "bg-slate-800" : "bg-indigo-700")))}`;
      document.getElementById("mockQAssamBadge").classList.toggle("hidden", !m.assam);
      document.getElementById("mockQTopicBadge").textContent = m.topicShort;

      const picked = mockState.answers[idx] || null;
      const isMarked = !!mockState.marked[idx];
      const statusEl = document.getElementById("mockQStatusText");
      if (picked && isMarked) statusEl.textContent = "Answered & Marked";
      else if (picked) statusEl.textContent = `Selected: ${picked}`;
      else if (isMarked) statusEl.textContent = "Marked for Review";
      else statusEl.textContent = "Not Answered";

      document.getElementById("mockQStem").innerHTML = (m.paperUnscored?'<p class="text-sm font-semibold text-amber-800">Unscored: answer key requires review.</p>':"")+formatPreStem(m)+SukaphaPapers.sourceHtml(m,esc);
      const optWrap = document.getElementById("mockQOptions");
      optWrap.innerHTML = ["A", "B", "C", "D"].map(L => {
        const sel = picked === L;
        return `<button type="button" data-mock-opt="${L}" class="mock-opt-btn ${sel ? "mock-opt-selected" : ""}">
          <span class="font-extrabold min-w-[1.4rem] ${sel ? "text-indigo-700" : "text-slate-600"}">${L}.</span>
          <span class="flex-1">${qFormatOption(m.options[L])}</span>
        </button>`;
      }).join("");

      optWrap.querySelectorAll("[data-mock-opt]").forEach(btn => {
        btn.addEventListener("click", () => {
          mockState.answers[idx] = btn.getAttribute("data-mock-opt");
          renderMockActiveQuestion();
          renderMockPalette();
        });
      });

      const markBtn = document.getElementById("btnMockMarkReview");
      markBtn.textContent = isMarked ? "Unmark Review" : "Mark for Review";
      document.getElementById("btnMockPrev").disabled = idx === 0;
      document.getElementById("btnMockNext").textContent = idx >= total - 1 ? "Save & Stay" : "Save & Next →";
      updateMockTimerUI();
    }

function renderMockPalette() {
      const grid = document.getElementById("mockPaletteGrid");
      if (!grid) return;
      let ans = 0, mark = 0, ansMark = 0, unans = 0;
      grid.innerHTML = mockState.questions.map((_, i) => {
        const hasAns = !!mockState.answers[i];
        const isMk = !!mockState.marked[i];
        let cls = "mock-pal-btn";
        if (hasAns && isMk) { cls += " mock-pal-ans-marked"; ansMark++; }
        else if (hasAns) { cls += " mock-pal-answered"; ans++; }
        else if (isMk) { cls += " mock-pal-marked"; mark++; }
        else unans++;
        if (i === mockState.currentIdx) cls += " mock-pal-current";
        return `<button type="button" data-mock-jump="${i}" class="${cls}">${i + 1}</button>`;
      }).join("");

      grid.querySelectorAll("[data-mock-jump]").forEach(b => {
        b.addEventListener("click", () => {
          mockState.currentIdx = Number(b.getAttribute("data-mock-jump"));
          renderMockActiveQuestion();
          renderMockPalette();
        });
      });

      document.getElementById("mockPalAnsweredCount").textContent = `${ans + ansMark}/${mockState.questions.length}`;
      document.getElementById("mockLegAns").textContent = ans;
      document.getElementById("mockLegUnans").textContent = unans;
      document.getElementById("mockLegMark").textContent = mark;
      document.getElementById("mockLegAnsMark").textContent = ansMark;
    }

function finishMockTest(reason) {
      if(mockState.phase!=="active")return;
      stopMockTimer();
      mockState.phase = "result";
      mockState.reviewFilter = "all";
      mockState.reviewDiff = "all";
      mockState.reviewTopic = "all";
      mockState.submitReason = reason || "Submitted manually";

      const qs = mockState.questions;
      const total = qs.length;
      let correct = 0, wrong = 0, skipped = 0, unscored = 0;
      const reg = { assam: { c: 0, w: 0, s: 0, t: 0 }, nat: { c: 0, w: 0, s: 0, t: 0 } };
      const diffMap = {
        Easy: { c: 0, w: 0, s: 0, t: 0 },
        Medium: { c: 0, w: 0, s: 0, t: 0 },
        Hard: { c: 0, w: 0, s: 0, t: 0 },
      };
      const topicMap = {};
      PRELIMS_TOPICS.forEach(t => { topicMap[t.key] = { key: t.key, short: t.short, c: 0, w: 0, s: 0, t: 0 }; });

      qs.forEach((m, i) => {
        const p = mockState.answers[i];
        if(m.paperUnscored){unscored++;return;}
        const rk = m.assam ? "assam" : "nat";
        const dk = getMockDifficulty(m);
        reg[rk].t++;
        diffMap[dk].t++;
        if (topicMap[m.topic]) topicMap[m.topic].t++;
        if (!p) {
          skipped++; reg[rk].s++; diffMap[dk].s++; if (topicMap[m.topic]) topicMap[m.topic].s++;
        } else if (p === m.answer) {
          correct++; reg[rk].c++; diffMap[dk].c++; if (topicMap[m.topic]) topicMap[m.topic].c++;
          if (typeof recordCanonicalAttempt === "function" && m.id) recordCanonicalAttempt(m.id, SukaphaPapers.canonicalPick(m,p), true, mockState.attemptType || "mock");
        } else {
          wrong++; reg[rk].w++; diffMap[dk].w++; if (topicMap[m.topic]) topicMap[m.topic].w++;
          if (typeof recordCanonicalAttempt === "function" && m.id) recordCanonicalAttempt(m.id, SukaphaPapers.canonicalPick(m,p), false, mockState.attemptType || "mock");
        }
      });

      let score = 0, maxScore = 200;
      let scoreFmt = "0";
      if (mockState.marking === "paper") {
        const meta=mockState.paperMetadata;
        score=correct*meta.positiveMarks-wrong*meta.negativeMarks;
        maxScore=meta.maximumMarks-unscored*meta.positiveMarks;
        scoreFmt=String(Number(score.toFixed(3)));
      } else if (mockState.marking === "apsc") {
        score = SukaphaExamConfig.score("apsc",correct,wrong);
        maxScore = total * 2;
        scoreFmt = Number.isInteger(score) ? String(score) : score.toFixed(1);
      } else if (mockState.marking === "upsc") {
        score = SukaphaExamConfig.score("upsc",correct,wrong);
        maxScore = total * 2;
        scoreFmt = score.toFixed(2);
      } else if (mockState.marking === "cds") {
        score = SukaphaExamConfig.score("cds",correct,wrong);
        maxScore = total === 120 ? 100 : Math.round((total * 100 / 120) * 100) / 100;
        scoreFmt = score.toFixed(2);
      } else if (mockState.marking === "none") {
        score = correct * 2;
        maxScore = total * 2;
        scoreFmt = String(score);
      } else {
        score = correct;
        maxScore = total;
        scoreFmt = String(score);
      }

      const attempted = correct + wrong;
      const accuracy = attempted ? Math.round((correct / attempted) * 100) : 0;
      const timeUsedSec = (mockState.durationSec||MOCK_DURATION_SEC) - Math.max(0, mockState.remainingSec);
      const timeUsed = formatClock(timeUsedSec);
      const modePrefix = mockState.mode === "cds_mode" ? "CDSE Mock · " : (mockState.mode === "upsc_mode" ? "UPSC Mock · " : "APSC Mock · ");
      const poolNames = { all_both: "All Banks", all: "APSC Only", cce: "CCE Prelims", allied: "Allied GS", upsc: "UPSC", cds: "CDSE", upsc_cds: "UPSC+CDSE" };
      const poolLabel = mockState.paperTitle || modePrefix + (poolNames[mockState.pool] || "Mixed");

      mockState.lastResult = { correct, wrong, skipped, unscored, score: scoreFmt, maxScore, accuracy, timeUsed, reg, diffMap, topicMap };

      const nowIso = new Date().toISOString();
      const dateStr = new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
      const dateTimeStr = new Date().toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
      const modeKey = (mockState.mode === "cds_mode" || mockState.mode === "upsc_mode" || mockState.mode === "apsc_mode")
        ? mockState.mode
        : (mockState.marking === "cds" ? "cds_mode" : (mockState.marking === "upsc" ? "upsc_mode" : "apsc_mode"));
      const fullRec = {
        id: "mock-" + Date.now() + "-" + Math.random().toString(36).slice(2, 6),
        timestamp: Date.now(),
        date: dateStr,
        dateTime: dateTimeStr,
        iso: nowIso,
        mode: modeKey,
        pool: mockState.pool,
        poolLabel,
        marking: mockState.marking,
        submitReason: mockState.submitReason,
        questionIds: qs.map(q => q.id),
        ...(mockState.paperId ? {attemptType:"original_paper",paperId:mockState.paperId,paperTitle:mockState.paperTitle,durationSec:mockState.durationSec,paperOptionOrders:qs.map(q=>q.canonicalOptionOrder),paperVariants:qs.map(q=>q.paperVariant||null),paperSourceImages:qs.map(q=>q.paperSourceImage),paperUnscored:qs.map(q=>q.paperUnscored),unscored} : {}),
        answers: { ...mockState.answers },
        marked: { ...mockState.marked },
        correctAnswers: qs.map(q => q.answer),
        score: Number(score.toFixed(3)),
        scoreText: `${scoreFmt} / ${maxScore}`,
        maxScore,
        correct,
        wrong,
        skipped,
        total,
        accuracy,
        timeUsedSec,
        timeUsed,
        subjectStats: topicMap,
        diffStats: diffMap,
        regionStats: modeKey === "apsc_mode" ? reg : null,
      };
      const fullHist = loadMockFullHistory();
      fullHist.unshift(fullRec);
      saveMockFullHistory(fullHist);
      if (typeof updateDashboardPerfCards === "function") updateDashboardPerfCards();

      renderMockView();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }

function renderMockResults() {
      const r = mockState.lastResult;
      if (!r) return;
      document.getElementById("mockResReasonBadge").textContent = mockState.submitReason + (r.unscored ? ` · ${r.unscored} unscored · Pilot score (not official)` : "");
      document.getElementById("mockResTimeTaken").textContent = `Time used: ${r.timeUsed} / ${formatClock(mockState.durationSec||MOCK_DURATION_SEC)}`;
      document.getElementById("mockResScore").textContent = `${r.score} / ${r.maxScore}`;
      document.getElementById("mockResCorrect").textContent = r.correct;
      document.getElementById("mockResWrong").textContent = r.wrong;
      document.getElementById("mockResSkipped").textContent = r.skipped;
      document.getElementById("mockResAcc").textContent = `${r.accuracy}%`;

      // Populate topic dropdown in review filters
      const topicSel = document.getElementById("mockReviewTopicSel");
      if (topicSel) {
        topicSel.innerHTML = '<option value="all">All Topics</option>' + PRELIMS_TOPICS.map(t => {
          const d = r.topicMap[t.key] || { t: 0, c: 0 };
          return `<option value="${t.key}">${esc(t.short)} (${d.c}/${d.t})</option>`;
        }).join("");
        topicSel.value = mockState.reviewTopic || "all";
      }

      // Compute sorted topics weakest-first for Recall & Revisit priority
      const topicRows = PRELIMS_TOPICS.map(t => {
        const d = r.topicMap[t.key] || { key: t.key, short: t.short, c: 0, w: 0, s: 0, t: 0 };
        const pct = d.t ? Math.round((d.c / d.t) * 100) : 0;
        const att = d.c + d.w;
        const accPct = att ? Math.round((d.c / att) * 100) : 0;
        let status = "Strong", badgeCls = "bg-emerald-100 text-emerald-800 border-emerald-200", barCls = "bg-emerald-600";
        if (d.t === 0) { status = "No Qs"; badgeCls = "bg-slate-100 text-slate-600 border-slate-200"; barCls = "bg-slate-400"; }
        else if (pct < 50) { status = "Must Revisit"; badgeCls = "bg-rose-100 text-rose-800 border-rose-200"; barCls = "bg-rose-600"; }
        else if (pct < 75) { status = "Should Recall"; badgeCls = "bg-amber-100 text-amber-800 border-amber-200"; barCls = "bg-amber-500"; }
        return { ...d, pct, accPct, att, status, badgeCls, barCls };
      }).filter(x => x.t > 0).sort((a, b) => a.pct - b.pct || b.w - a.w);

      // Revisit & Recall Priority Banner
      const mustRevisit = topicRows.filter(x => x.status === "Must Revisit");
      const shouldRecall = topicRows.filter(x => x.status === "Should Recall");
      const bannerEl = document.getElementById("mockResRecallBanner");
      if (bannerEl) {
        if (!mustRevisit.length && !shouldRecall.length) {
          bannerEl.innerHTML = `<div class="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900"><strong>Strong across all topics!</strong> You scored 75% or higher in every syllabus topic in this test. Review any skipped or wrong items below to lock in recall.</div>`;
        } else {
          bannerEl.innerHTML = `<div class="p-3.5 rounded-xl bg-rose-50/70 border border-rose-200 space-y-2">
            <div class="text-xs font-extrabold uppercase tracking-wider text-rose-900">Topics to Revisit &amp; Recall Next</div>
            ${mustRevisit.length ? `<div class="flex flex-wrap items-center gap-1.5"><span class="text-[11px] font-bold text-rose-800 mr-1">Must Revisit (&lt;50%):</span>${mustRevisit.map(x => `<button type="button" data-jump-topic="${x.key}" class="px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-600 text-white hover:bg-rose-500 cursor-pointer">${esc(x.short)} · ${x.pct}%</button>`).join("")}</div>` : ""}
            ${shouldRecall.length ? `<div class="flex flex-wrap items-center gap-1.5"><span class="text-[11px] font-bold text-amber-900 mr-1">Should Recall (50–74%):</span>${shouldRecall.map(x => `<button type="button" data-jump-topic="${x.key}" class="px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-500 text-white hover:bg-amber-400 cursor-pointer">${esc(x.short)} · ${x.pct}%</button>`).join("")}</div>` : ""}
          </div>`;
          bannerEl.querySelectorAll("[data-jump-topic]").forEach(btn => {
            btn.addEventListener("click", () => {
              mockState.reviewTopic = btn.getAttribute("data-jump-topic");
              if (topicSel) topicSel.value = mockState.reviewTopic;
              renderMockReviewList();
              document.getElementById("mockReviewList").scrollIntoView({ behavior: "smooth", block: "start" });
            });
          });
        }
      }

      // Difficulty Breakdown Cards
      const diffStyles = [
        ["Easy", "border-emerald-200 bg-emerald-50/60", "text-emerald-800", "bg-emerald-600"],
        ["Medium", "border-amber-200 bg-amber-50/60", "text-amber-800", "bg-amber-500"],
        ["Hard", "border-rose-200 bg-rose-50/60", "text-rose-800", "bg-rose-600"],
      ];
      document.getElementById("mockResDiffBreak").innerHTML = diffStyles.map(([lvl, boxCls, txtCls, barCls]) => {
        const d = (r.diffMap && r.diffMap[lvl]) || { c: 0, w: 0, s: 0, t: 0 };
        const pct = d.t ? Math.round((d.c / d.t) * 100) : 0;
        const att = d.c + d.w;
        const acc = att ? Math.round((d.c / att) * 100) : 0;
        return `<button type="button" data-jump-diff="${lvl}" class="text-left p-3 rounded-xl border ${boxCls} hover:shadow-sm transition cursor-pointer">
          <div class="flex items-center justify-between mb-1">
            <span class="font-extrabold text-sm ${txtCls}">${lvl}</span>
            <span class="text-xs font-extrabold ${txtCls}">${pct}% correct</span>
          </div>
          <div class="w-full h-2 bg-white/80 rounded-full overflow-hidden mb-1.5 border border-slate-200/60"><div class="h-full ${barCls}" style="width:${pct}%"></div></div>
          <div class="flex items-center justify-between text-[11px] font-semibold text-slate-700">
            <span>${d.t} Qs · ${d.c}C / ${d.w}W / ${d.s}S</span>
            <span class="text-slate-500">Acc: ${acc}%</span>
          </div>
        </button>`;
      }).join("");
      document.querySelectorAll("[data-jump-diff]").forEach(btn => {
        btn.addEventListener("click", () => {
          mockState.reviewDiff = btn.getAttribute("data-jump-diff");
          renderMockReviewList();
          document.getElementById("mockReviewList").scrollIntoView({ behavior: "smooth", block: "start" });
        });
      });

      // Region breakdown
      document.getElementById("mockResRegionBreak").innerHTML = [
        ["Assam-Specific", r.reg.assam, "border-amber-200 bg-amber-50"],
        ["National / Global", r.reg.nat, "border-slate-200 bg-slate-50"],
      ].map(([lbl, d, cls]) => {
        const pct = d.t ? Math.round((d.c / d.t) * 100) : 0;
        return `<div class="p-2.5 rounded-lg border ${cls}">
          <div class="flex items-center justify-between">
            <div><div class="font-bold text-slate-900">${lbl}</div><div class="text-[11px] text-slate-500">${d.t} questions · ${pct}% right</div></div>
            <div class="text-right font-semibold"><span class="text-emerald-700">${d.c}C</span> · <span class="text-rose-700">${d.w}W</span> · <span class="text-slate-500">${d.s}S</span></div>
          </div>
        </div>`;
      }).join("");

      // Topic breakdown sorted weakest-first
      document.getElementById("mockResTopicBreak").innerHTML = topicRows.map(x => `<button type="button" data-card-topic="${x.key}" class="text-left p-2.5 rounded-lg border border-slate-200 bg-slate-50 hover:border-indigo-300 hover:bg-indigo-50/40 transition cursor-pointer">
          <div class="flex items-center justify-between gap-1 mb-1">
            <span class="font-bold text-slate-800 truncate">${esc(x.short)}</span>
            <span class="text-[10px] font-extrabold px-1.5 py-0.5 rounded border shrink-0 ${x.badgeCls}">${x.status}</span>
          </div>
          <div class="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden mb-1"><div class="h-full ${x.barCls}" style="width:${x.pct}%"></div></div>
          <div class="flex items-center justify-between text-[11px] font-semibold text-slate-600">
            <span>${x.c}/${x.t} right (${x.pct}%)</span>
            <span>${x.w}W · ${x.s}S</span>
          </div>
        </button>`).join("");
      document.querySelectorAll("[data-card-topic]").forEach(btn => {
        btn.addEventListener("click", () => {
          mockState.reviewTopic = btn.getAttribute("data-card-topic");
          if (topicSel) topicSel.value = mockState.reviewTopic;
          renderMockReviewList();
          document.getElementById("mockReviewList").scrollIntoView({ behavior: "smooth", block: "start" });
        });
      });

      renderMockReviewList();
    }

function renderMockReviewList() {
      const f = mockState.reviewFilter;
      const df = mockState.reviewDiff || "all";
      const tf = mockState.reviewTopic || "all";
      document.querySelectorAll("[data-rev-filter]").forEach(btn => {
        const active = btn.getAttribute("data-rev-filter") === f;
        btn.className = active
          ? "px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-900 text-white cursor-pointer"
          : "px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-100 text-slate-700 hover:bg-slate-200 cursor-pointer";
      });
      document.querySelectorAll("[data-rev-diff]").forEach(btn => {
        const lvl = btn.getAttribute("data-rev-diff");
        const active = lvl === df;
        if (active) btn.className = "px-2.5 py-1 rounded-lg text-[11px] font-bold bg-slate-900 text-white cursor-pointer";
        else if (lvl === "Easy") btn.className = "px-2.5 py-1 rounded-lg text-[11px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 cursor-pointer";
        else if (lvl === "Medium") btn.className = "px-2.5 py-1 rounded-lg text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200 cursor-pointer";
        else if (lvl === "Hard") btn.className = "px-2.5 py-1 rounded-lg text-[11px] font-bold bg-rose-50 text-rose-800 border border-rose-200 cursor-pointer";
        else btn.className = "px-2.5 py-1 rounded-lg text-[11px] font-bold bg-slate-100 text-slate-700 hover:bg-slate-200 cursor-pointer";
      });

      const items = mockState.questions.map((m, i) => ({ m, i, picked: mockState.answers[i] || null, diff: getMockDifficulty(m) })).filter(x => {
        if (df !== "all" && x.diff !== df) return false;
        if (tf !== "all" && x.m.topic !== tf) return false;
        if (f === "wrong") return !x.m.paperUnscored && x.picked && x.picked !== x.m.answer;
        if (f === "correct") return !x.m.paperUnscored && x.picked === x.m.answer;
        if (f === "skipped") return !x.m.paperUnscored && !x.picked;
        if (f === "assam") return x.m.assam;
        return true;
      });

      document.getElementById("mockRevCount").textContent = `Showing ${items.length} of ${mockState.questions.length} questions`;
      const wrap = document.getElementById("mockReviewList");

      // Consolidated deduplicated Indian Polity Recall Queue from submitted results (NOT CSS classes)
      const polQueueMap = new Map();
      mockState.questions.forEach((mq, idx) => {
        const mod = mq && !mq.paperUnscored && window.getRecallModule?.(mq);
        if (!mod) return;
        const mid = mod.module_id;
        const pk = mockState.answers[idx] || null;
        const isCorrect = pk === mq.answer;
        const isWrong = Boolean(pk && pk !== mq.answer);
        const isSkipped = !pk;
        if (!polQueueMap.has(mid)) polQueueMap.set(mid, { mod, total: 0, wrong: 0, skipped: 0, correct: 0, qid: mq.id });
        const entry = polQueueMap.get(mid);
        entry.total++;
        if (isWrong) entry.wrong++;
        else if (isSkipped) entry.skipped++;
        else if (isCorrect) entry.correct++;
      });
      const polQueueList = Array.from(polQueueMap.values()).sort((a, b) => (b.wrong + b.skipped) - (a.wrong + a.skipped) || b.total - a.total);
      const polBannerHtml = polQueueList.length ? `
        <div id="polMockRecallBanner" class="pol-review-queue">
          <div class="flex flex-wrap items-center justify-between gap-2 mb-1.5">
            <div class="font-bold text-[13.5px] text-[#213537]">Recall Queue (${polQueueList.length} deduplicated ${polQueueList.length === 1 ? "module" : "modules"})</div>
            <span class="text-[11px] font-semibold text-[#5a6f6c]">Built from submitted test results</span>
          </div>
          <div class="text-[12px] text-[#546664] mb-2.5">Review recommended microtopic notes below. Multiple questions from the same module are grouped into one reading recommendation.</div>
          <div class="flex flex-wrap gap-2">
            ${polQueueList.map(e => {
              const rec = (e.wrong + e.skipped) > 0;
              return `<div class="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border ${rec ? "border-[#e6c0b8] bg-[#fcf5f3]" : "border-[#cbd9d7] bg-white"} text-[11.5px]">
                <button type="button" class="font-semibold text-[#213537] hover:underline cursor-pointer text-left" onclick="openRecallReader('${esc(e.mod.module_id)}','${esc(e.qid)}',{tab:'concept'})">${esc(e.mod.title)}</button>
                <span class="text-[10.5px] ${rec ? "text-[#9e3727] font-bold" : "text-[#607371]"}">${e.total} Q${e.total > 1 ? "s" : ""}${e.wrong ? ` · ${e.wrong} wrong` : ""}${e.skipped ? ` · ${e.skipped} skipped` : ""}</span>
                <button type="button" class="text-[10.5px] font-semibold text-[#476561] hover:underline cursor-pointer ml-1" onclick="launchRecallPractice('${esc(e.mod.module_id)}')" title="Practise related PYQs">Practise</button>
              </div>`;
            }).join("")}
          </div>
        </div>` : "";

      if (!items.length) {
        wrap.innerHTML = polBannerHtml + '<div class="bg-white rounded-xl border border-slate-200 py-8 text-center text-sm text-slate-500">No questions match the selected filters.</div>';
        return;
      }

      wrap.innerHTML = polBannerHtml + items.map(({ m, i, picked, diff }) => {
        const statusBadge = m.paperUnscored ? '<span class="text-xs font-bold text-amber-800">Unscored · key under review</span>' : !picked
          ? '<span class="text-[10.5px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-600">Unattempted</span>'
          : (picked === m.answer
              ? '<span class="text-[10.5px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">✓ Correct</span>'
              : '<span class="text-[10.5px] font-bold px-2 py-0.5 rounded bg-rose-100 text-rose-800">✗ Wrong</span>');
        const diffBadgeCls = diff === "Easy"
          ? "bg-emerald-50 text-emerald-800 border-emerald-200"
          : (diff === "Hard" ? "bg-rose-50 text-rose-800 border-rose-200" : "bg-amber-50 text-amber-800 border-amber-200");

        const optsHtml = ["A", "B", "C", "D"].map(L => {
          let cls = "mcq-opt-btn cursor-default";
          let tag = "";
          if (m.paperUnscored) { if(picked===L)tag='<span class="ml-auto text-xs">Your choice</span>'; } else if (L === m.answer) {
            cls += " mcq-opt-correct";
            tag = `<span class="ml-auto text-[11px] font-extrabold text-emerald-700 shrink-0">${picked === L ? "✓ Your Answer" : "✓ Correct"}</span>`;
          } else if (picked === L) {
            cls += " mcq-opt-wrong";
            tag = '<span class="ml-auto text-[11px] font-extrabold text-rose-700 shrink-0">✗ Your Answer</span>';
          }
          return `<div class="${cls}"><span class="mcq-letter">${L}.</span><span class="flex-1">${qFormatOption(m.options[L])}</span>${tag}</div>`;
        }).join("");

        const recallBtnHtml = !m.paperUnscored && (typeof window.renderPolityRecallButtonHtml === "function")
          ? (typeof window.renderRecallButton === "function" ? window.renderRecallButton(m.id, (!picked ? "skipped" : (picked === m.answer ? "correct" : "wrong")), { recommend: !picked || picked !== m.answer, label: picked === m.answer ? "Recall Note" : "Recall Note", reason: !picked ? "Unattempted — Recall recommended" : (picked !== m.answer ? "Recall recommended" : "") }) : window.renderPolityRecallButtonHtml(m, { recommend: !picked || picked !== m.answer, label: picked === m.answer ? "Recall Note" : "Recall Note", reason: !picked ? "Unattempted — Recall recommended" : (picked !== m.answer ? "Recall recommended" : "") }))
          : "";
        return `<div class="mcq-card shadow-sm" data-qid="${esc(m.id)}">
          <div class="flex flex-wrap items-center justify-between gap-2 mb-2">
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="text-[10.5px] font-extrabold px-2 py-0.5 rounded bg-slate-900 text-white">Q${i + 1}</span>
              <span class="text-[10px] font-extrabold px-2 py-0.5 rounded border ${diffBadgeCls}">${diff}</span>
              <span class="text-[10.5px] font-extrabold px-2 py-0.5 rounded ${m.isCce ? "bg-slate-700" : "bg-indigo-700"} text-white">${esc(m.exam)} · #${m.paperPosition || m.qnum}</span>
              ${m.assam ? '<span class="text-[10px] font-extrabold px-2 py-0.5 rounded bg-amber-100 text-amber-800 border border-amber-300">Assam</span>' : ''}
              <span class="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700">${esc(m.economyMicroTitle || m.polityMicroTitle || m.topicShort)}</span>
            </div>
            ${statusBadge}
          </div>
          <div class="text-[13.5px] font-semibold text-slate-900 leading-relaxed mb-2">${formatPreStem(m)}${SukaphaPapers.sourceHtml(m,esc)}</div>
          <div class="pl-1 sm:pl-2">${optsHtml}</div>
          ${m.expl?'<div class="mt-3 rounded-lg bg-slate-50 p-3 text-sm"><strong>Academic explanation</strong><p class="whitespace-pre-line">'+esc(m.expl)+'</p>'+(m.paperUnscored?'<p class="text-amber-800 mt-1">Under review — not scored. '+esc(m.paperReviewReason||"")+'</p>':"")+'</div>':""}
          <div class="flex flex-wrap items-center gap-2">${recallBtnHtml}${!m.paperUnscored && window.FlashcardUI && window.FlashcardEngine && window.FlashcardEngine.canOpenQuestion(m) && (m.topic === "ii" || m.topic === "v" || m.topic === "iii" || !qIsQuarantined(m)) ? window.FlashcardUI.createButtonHTML(m.id, "+ Flashcard", picked ? (picked === m.answer ? "correct" : "incorrect") : "skipped") : ""}</div>
        </div>`;
      }).join("");
    }
