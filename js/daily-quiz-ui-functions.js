// Hoisted feature functions; no initialization side effects.
function showStorageWarning(msg) {
      const el = document.getElementById("storageWarningBar");
      if (!el) return;
      el.textContent = msg;
      el.classList.remove("hidden");
      showToast(msg);
    }

function safeSetStorage(key, value) {
      try {
        SukaphaStore.setItem(key, value);
        return true;
      } catch (e) {
        showStorageWarning("Browser storage is full or unavailable. Please download a Backup JSON immediately to avoid losing progress or test histories.");
        return false;
      }
    }

function loadMockFullHistory() {
      try {
        const raw = SukaphaStore.getItem(MOCK_FULL_HISTORY_KEY);
        const arr = raw ? JSON.parse(raw) : [];
        return Array.isArray(arr) ? arr : [];
      } catch (e) {
        return [];
      }
    }

function saveMockFullHistory(list) {
      return safeSetStorage(MOCK_FULL_HISTORY_KEY, JSON.stringify(list));
    }

function loadDailyQuizState() {
      try {
        const raw = SukaphaStore.getItem(DAILY_QUIZ_STATE_KEY);
        const obj = raw ? JSON.parse(raw) : null;
        if (obj && typeof obj === "object") {
          if (!obj.upsc) obj.upsc = {};
          if (!obj.apsc) obj.apsc = {};
          return obj;
        }
      } catch (e) {}
      return { upsc: {}, apsc: {} };
    }

function saveDailyQuizState(obj) {
      return safeSetStorage(DAILY_QUIZ_STATE_KEY, JSON.stringify(obj));
    }

function loadDailyQuizHistory() {
      try {
        const raw = SukaphaStore.getItem(DAILY_QUIZ_HISTORY_KEY);
        const obj = raw ? JSON.parse(raw) : null;
        if (obj && typeof obj === "object") {
          if (!Array.isArray(obj.upsc)) obj.upsc = [];
          if (!Array.isArray(obj.apsc)) obj.apsc = [];
          return obj;
        }
      } catch (e) {}
      return { upsc: [], apsc: [] };
    }

function saveDailyQuizHistory(obj) {
      return safeSetStorage(DAILY_QUIZ_HISTORY_KEY, JSON.stringify(obj));
    }

function getTodayDateKey() {
      const now = new Date();
      const y = now.getFullYear();
      const m = String(now.getMonth() + 1).padStart(2, "0");
      const d = String(now.getDate()).padStart(2, "0");
      return `${y}-${m}-${d}`;
    }

function formatDisplayDate(dateKey) {
      const parts = String(dateKey || "").split("-").map(Number);
      if (parts.length !== 3) return dateKey;
      const dt = new Date(parts[0], parts[1] - 1, parts[2]);
      return dt.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
    }

function getDailySubjectAllocation(dateKey) {
      const [y, m, d] = String(dateKey).split("-").map(Number);
      const dayIndex = Math.floor(Date.UTC(y, m - 1, d) / 86400000);
      const alloc = {};
      DQ_SUBJECT_KEYS.forEach(k => { alloc[k] = 3; });
      const start = ((dayIndex * 4) % 7 + 7) % 7;
      for (let i = 0; i < 4; i++) {
        alloc[DQ_SUBJECT_KEYS[(start + i) % 7]]++;
      }
      return alloc;
    }

function isEligibleForDailyQuiz(q) {
      if (!qEligible(q)) return false;
      if (!q || !q.id) return false;
      if (!["A", "B", "C", "D"].includes(q.answer) || q.answerStatus === "unverified") return false;
      if (!q.options || !["A", "B", "C", "D"].every(k => String(q.options[k] || "").trim().length > 0)) return false;
      const stem = String(q.stem || "").trim();
      if (stem.length < 10) return false;
      const combined = (stem + " " + String(q.expl || "")).toLowerCase();
      if (/\b(question dropped|dropped by|cancelled question|ambiguous question)\b/.test(combined)) return false;
      return true;
    }

function getUsedQuestionIdsForMode(mode) {
      const hist = loadDailyQuizHistory();
      const used = new Set();
      (hist[mode] || []).forEach(rec => {
        (rec.questionIds || []).forEach(id => used.add(id));
      });
      return used;
    }

function pickFromPool(unusedPool, usedPool, count) {
      const u = fisherYatesShuffle(unusedPool);
      const picked = u.slice(0, count);
      if (picked.length < count) {
        const prev = fisherYatesShuffle(usedPool);
        picked.push(...prev.slice(0, count - picked.length));
      }
      return picked;
    }

function generateDailyQuizForDate(mode, dateKey) {
      const alloc = getDailySubjectAllocation(dateKey);
      const usedIds = getUsedQuestionIdsForMode(mode);
      let pool = PRELIMS_MCQS.filter(isEligibleForDailyQuiz);
      if (mode === "upsc") pool = pool.filter(q => !q.assam);

      const bySubj = {};
      DQ_SUBJECT_KEYS.forEach(k => { bySubj[k] = pool.filter(q => q.topic === k); });

      let selected = [];

      if (mode === "upsc") {
        DQ_SUBJECT_KEYS.forEach(k => {
          const unused = bySubj[k].filter(q => !usedIds.has(q.id));
          const used = bySubj[k].filter(q => usedIds.has(q.id));
          selected.push(...pickFromPool(unused, used, alloc[k]));
        });
      } else {
        // APSC mode: target ~8 Assam-specific Qs distributed inside subject quotas (never an 8th subject)
        const assamQuota = {};
        DQ_SUBJECT_KEYS.forEach(k => { assamQuota[k] = 0; });
        let rem = DQ_TARGET_ASSAM;

        // First pass: up to 1 unused/available Assam Q per subject (prioritise subjects with more Assam Qs)
        const availBySubj = {};
        DQ_SUBJECT_KEYS.forEach(k => { availBySubj[k] = bySubj[k].filter(q => q.assam); });

        // Round-robin pass (respecting alloc[k] and available Assam count)
        const shuffledOrder = fisherYatesShuffle(DQ_SUBJECT_KEYS);
        for (let cap = 1; cap <= 3 && rem > 0; cap++) {
          for (const k of shuffledOrder) {
            if (rem <= 0) break;
            if (assamQuota[k] < cap && assamQuota[k] < alloc[k] && assamQuota[k] < availBySubj[k].length) {
              assamQuota[k]++;
              rem--;
            }
          }
        }

        DQ_SUBJECT_KEYS.forEach(k => {
          const aCount = assamQuota[k];
          const nCount = alloc[k] - aCount;
          if (aCount > 0) {
            const aUnused = availBySubj[k].filter(q => !usedIds.has(q.id));
            const aUsed = availBySubj[k].filter(q => usedIds.has(q.id));
            selected.push(...pickFromPool(aUnused, aUsed, aCount));
          }
          if (nCount > 0) {
            const nonAssam = bySubj[k].filter(q => !q.assam);
            const nUnused = nonAssam.filter(q => !usedIds.has(q.id));
            const nUsed = nonAssam.filter(q => usedIds.has(q.id));
            selected.push(...pickFromPool(nUnused, nUsed, nCount));
          }
        });
      }

      selected = fisherYatesShuffle(selected);
      const quizObj = {
        date: dateKey,
        mode,
        alloc,
        questionIds: selected.map(q => q.id),
        answers: {},
        submitted: false,
        startedAt: null,
        elapsedSec: 0,
        resultId: null,
      };
      const st = loadDailyQuizState();
      st[mode][dateKey] = quizObj;
      saveDailyQuizState(st);
      return quizObj;
    }

function getOrCreateTodayQuiz(mode) {
      const today = getTodayDateKey();
      const st = loadDailyQuizState();
      if (st[mode] && st[mode][today] && Array.isArray(st[mode][today].questionIds) && st[mode][today].questionIds.length === DQ_TOTAL_Q) {
        return st[mode][today];
      }
      return generateDailyQuizForDate(mode, today);
    }

function pauseDailyQuizTimer() {
      if (typeof dqTimerId !== "undefined" && dqTimerId) {
        clearInterval(dqTimerId);
        dqTimerId = null;
      }
    }

function startDailyQuizTimer() {
      pauseDailyQuizTimer();
      dqTimerId = setInterval(() => {
        if (currentView !== "daily-quiz" || dqPhase !== "active") {
          pauseDailyQuizTimer();
          return;
        }
        const st = loadDailyQuizState();
        const qz = st[dqMode] && st[dqMode][dqActiveDate];
        if (!qz || qz.submitted) {
          pauseDailyQuizTimer();
          return;
        }
        qz.elapsedSec = (qz.elapsedSec || 0) + 1;
        const el = document.getElementById("dqElapsedDisplay");
        if (el) el.textContent = formatClock(qz.elapsedSec);
        if (qz.elapsedSec % 5 === 0) saveDailyQuizState(st);
      }, 1000);
    }

function formatDqScore(mode, score) {
      return mode === "upsc" ? Number(score).toFixed(2) : (Number.isInteger(score) ? String(score) : Number(score).toFixed(1));
    }

function renderDailyQuizView() {
      document.getElementById("dqModeUpscBtn").classList.toggle("dq-tab-active", dqMode === "upsc");
      document.getElementById("dqModeApscBtn").classList.toggle("dq-tab-active", dqMode === "apsc");

      document.getElementById("dqOverviewPanel").classList.toggle("hidden", dqPhase !== "overview");
      document.getElementById("dqActivePanel").classList.toggle("hidden", dqPhase !== "active");
      document.getElementById("dqReviewPanel").classList.toggle("hidden", dqPhase !== "review");

      if (dqPhase === "overview") {
        pauseDailyQuizTimer();
        renderDailyQuizOverview();
      } else if (dqPhase === "active") {
        renderDailyQuizActive();
        startDailyQuizTimer();
      } else if (dqPhase === "review") {
        pauseDailyQuizTimer();
        renderDailyQuizReview();
      }
    }

function renderDailyQuizOverview() {
      const today = getTodayDateKey();
      const qz = getOrCreateTodayQuiz(dqMode);
      const answeredCnt = Object.keys(qz.answers || {}).length;

      document.getElementById("dqTodayDateBadge").textContent = formatDisplayDate(today);
      document.getElementById("dqTodayTitle").textContent = dqMode === "upsc"
        ? "UPSC Daily Quiz — 25 Questions"
        : "APSC Daily Quiz — 25 Questions";
      document.getElementById("dqTodayMeta").textContent = dqMode === "upsc"
        ? "Excludes Assam-specific questions · +2 / −0.667 marking · Max 50 marks · Untimed"
        : "Includes ~8 Assam-specific questions inside subjects · +2 / −0.5 marking · Max 50 marks · Untimed";

      // Allocation pills
      const alloc = qz.alloc || getDailySubjectAllocation(today);
      document.getElementById("dqTodayAllocStrip").innerHTML = PRELIMS_TOPICS.map(t =>
        `<span class="text-[11px] font-medium px-2 py-0.5 rounded bg-[#f4f7f6] border border-[#e0e8e5] text-[#4b5e5d]">${esc(t.short)}: <strong class="text-[#1d2f30]">${alloc[t.key] || 0}</strong></span>`
      ).join("");

      const statusBadge = document.getElementById("dqTodayStatusBadge");
      const primaryBtn = document.getElementById("btnDqPrimaryAction");
      const reviewBtn = document.getElementById("btnDqViewLastReview");

      if (qz.submitted) {
        statusBadge.textContent = "Completed";
        primaryBtn.classList.add("hidden");
        reviewBtn.classList.remove("hidden");
        reviewBtn.textContent = "Review Today's Quiz";
      } else if (answeredCnt > 0 || (qz.elapsedSec || 0) > 0) {
        statusBadge.textContent = `In Progress (${answeredCnt}/${DQ_TOTAL_Q})`;
        primaryBtn.classList.remove("hidden");
        primaryBtn.textContent = "Resume Today's Quiz";
        reviewBtn.classList.add("hidden");
      } else {
        statusBadge.textContent = "Ready";
        primaryBtn.classList.remove("hidden");
        primaryBtn.textContent = "Start Today's Quiz";
        reviewBtn.classList.add("hidden");
      }

      // Stats from history
      const hist = loadDailyQuizHistory()[dqMode] || [];
      const cnt = hist.length;
      const avgScore = cnt ? (hist.reduce((a, r) => a + Number(r.score || 0), 0) / cnt) : null;
      const bestScore = cnt ? Math.max(...hist.map(r => Number(r.score || 0))) : null;
      const avgAcc = cnt ? Math.round(hist.reduce((a, r) => a + Number(r.accuracy || 0), 0) / cnt) : null;

      document.getElementById("dqStatCount").textContent = cnt;
      document.getElementById("dqStatAvg").textContent = avgScore !== null ? formatDqScore(dqMode, avgScore) : "—";
      document.getElementById("dqStatBest").textContent = bestScore !== null ? formatDqScore(dqMode, bestScore) : "—";
      document.getElementById("dqStatAcc").textContent = avgAcc !== null ? `${avgAcc}%` : "—";
      document.getElementById("dqHistCountLbl").textContent = `${cnt} ${cnt === 1 ? "record" : "records"}`;

      // Line chart
      const canvas = document.getElementById("dqScoreChart");
      const empty = document.getElementById("dqScoreChartEmpty");
      if (dqChartInstance) { dqChartInstance.destroy(); dqChartInstance = null; }
      if (canvas && empty) {
        if (!cnt) {
          empty.classList.remove("hidden");
        } else {
          empty.classList.add("hidden");
          const chron = hist.slice().reverse();
          if (typeof Chart !== "undefined") dqChartInstance = new Chart(canvas.getContext("2d"), {
            type: "line",
            data: {
              labels: chron.map(r => formatDisplayDate(r.date)),
              datasets: [{
                label: "Score (/50)",
                data: chron.map(r => Number(Number(r.score || 0).toFixed(2))),
                borderColor: "#4e7069",
                backgroundColor: "rgba(78, 112, 105, 0.12)",
                tension: 0.25,
                fill: true,
                pointRadius: 3.5,
                pointBackgroundColor: "#1d2f30",
              }],
            },
            options: {
              responsive: true,
              maintainAspectRatio: false,
              plugins: { legend: { display: false } },
              scales: {
                y: { suggestedMin: 0, suggestedMax: 50, grid: { color: "#e8efec" }, ticks: { font: { size: 10 }, color: "#607371" } },
                x: { grid: { display: false }, ticks: { font: { size: 10 }, color: "#607371", maxRotation: 25 } },
              },
            },
          });
        }
      }

      // Cumulative subject accuracy
      const agg = {};
      PRELIMS_TOPICS.forEach(t => { agg[t.key] = { c: 0, w: 0, s: 0, t: 0 }; });
      hist.forEach(r => {
        const sm = r.subjectStats || {};
        DQ_SUBJECT_KEYS.forEach(k => {
          if (sm[k]) {
            agg[k].c += sm[k].c || 0;
            agg[k].w += sm[k].w || 0;
            agg[k].s += sm[k].s || 0;
            agg[k].t += sm[k].t || 0;
          }
        });
      });
      document.getElementById("dqSubjectStatsWrap").innerHTML = PRELIMS_TOPICS.map(t => {
        const d = agg[t.key];
        const att = d.c + d.w;
        const acc = att ? Math.round((d.c / att) * 100) : null;
        return `<div>
          <div class="flex items-center justify-between gap-2 mb-0.5">
            <span class="font-medium text-[#1d2f30]">${esc(t.short)}</span>
            <span class="text-[#607371]">${acc !== null ? `<strong class="text-[#1d2f30]">${acc}%</strong> (${d.c}/${att} att.)` : "—"}</span>
          </div>
          <div class="min-bar-track"><div class="min-bar-fill" style="width:${acc !== null ? acc : 0}%"></div></div>
        </div>`;
      }).join("");

      // Historical table
      const hWrap = document.getElementById("dqHistoryWrap");
      if (!cnt) {
        hWrap.innerHTML = 'No completed quizzes yet for this mode.';
      } else {
        hWrap.innerHTML = `<div class="overflow-x-auto"><table class="w-full text-left text-xs border-collapse">
          <thead><tr class="border-b border-[#e5ece9] text-[#607371] uppercase text-[10px]">
            <th class="py-2 pr-3">Date</th>
            <th class="py-2 pr-3">Score</th>
            <th class="py-2 pr-3">C / W / S</th>
            <th class="py-2 pr-3">Accuracy</th>
            <th class="py-2 pr-3">Time Taken</th>
            <th class="py-2 text-right">Action</th>
          </tr></thead>
          <tbody>${hist.map(r => `<tr class="border-b border-[#eef2f0]">
            <td class="py-2 pr-3 font-medium text-[#1d2f30] whitespace-nowrap">${esc(formatDisplayDate(r.date))}</td>
            <td class="py-2 pr-3 font-bold text-[#1d2f30] whitespace-nowrap">${esc(formatDqScore(r.mode, r.score))} / 50</td>
            <td class="py-2 pr-3 whitespace-nowrap"><span class="text-emerald-700 font-bold">${r.correct}</span> / <span class="text-rose-700 font-bold">${r.wrong}</span> / <span class="text-[#607371]">${r.skipped}</span></td>
            <td class="py-2 pr-3 font-semibold text-[#1d2f30]">${r.accuracy}%</td>
            <td class="py-2 pr-3 font-mono text-[#607371] whitespace-nowrap">${esc(r.timeUsed || formatClock(r.timeUsedSec || 0))}</td>
            <td class="py-2 text-right"><button type="button" onclick="openDailyQuizReview('${esc(r.mode)}','${esc(r.id)}')" class="px-2.5 py-1 rounded border border-[#d7e0dd] bg-white hover:bg-[#eaf1ef] text-[11px] font-semibold text-[#1d2f30] cursor-pointer">Review</button></td>
          </tr>`).join("")}</tbody>
        </table></div>`;
      }
    }

function getQuestionById(id) {
      if (!window._preMcqMap) {
        window._preMcqMap = {};
        PRELIMS_MCQS.forEach(q => { window._preMcqMap[q.id] = q; });
      }
      return window._preMcqMap[id] || null;
    }

function startOrResumeTodayQuiz() {
      const today = getTodayDateKey();
      const qz = getOrCreateTodayQuiz(dqMode);
      if (qz.submitted && qz.resultId) {
        openDailyQuizReview(dqMode, qz.resultId);
        return;
      }
      dqActiveDate = today;
      dqCurrentIdx = 0;
      dqPhase = "active";
      renderDailyQuizView();
    }

function renderDailyQuizActive() {
      const st = loadDailyQuizState();
      const qz = st[dqMode] && st[dqMode][dqActiveDate];
      if (!qz) { dqPhase = "overview"; renderDailyQuizView(); return; }
      const qId = qz.questionIds[dqCurrentIdx];
      const q = getQuestionById(qId);
      if (!q) return;

      document.getElementById("dqRunModeBadge").textContent = dqMode === "upsc" ? "UPSC Daily Quiz" : "APSC Daily Quiz";
      document.getElementById("dqRunProgress").textContent = `Question ${dqCurrentIdx + 1} of ${qz.questionIds.length}`;
      document.getElementById("dqRunAnsweredCount").textContent = `${Object.keys(qz.answers || {}).length} answered`;
      document.getElementById("dqElapsedDisplay").textContent = formatClock(qz.elapsedSec || 0);

      document.getElementById("dqRunMetaTags").innerHTML = `
        <span class="text-[10.5px] font-semibold px-2 py-0.5 rounded bg-[#f1f5f4] text-[#4b5e5d] border border-[#dce4e1]">${esc(q.topicShort || q.topic)}</span>
        <span class="text-[10.5px] font-medium px-2 py-0.5 rounded bg-white text-[#607371] border border-[#e5ece9]">${esc(q.exam)}</span>
        ${q.assam ? '<span class="text-[10.5px] font-semibold px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200">Assam</span>' : ''}
      `;
      document.getElementById("dqRunStem").innerHTML = formatPreStem(q);

      const selected = (qz.answers || {})[dqCurrentIdx] || null;
      document.getElementById("dqRunOptions").innerHTML = ["A", "B", "C", "D"].map(opt => {
        const isSel = selected === opt;
        return `<button type="button" data-dq-opt="${opt}" class="dq-opt-btn ${isSel ? "dq-opt-selected" : ""}">
          <span class="inline-flex items-center justify-center w-6 h-6 rounded-full border ${isSel ? "bg-[#4e7069] border-[#46645e] text-white" : "border-[#cbd5d1] text-[#4b5e5d]"} text-[11px] font-bold mr-2.5">${opt}</span>
          <span>${qFormatOption(q.options[opt] || "")}</span>
        </button>`;
      }).join("");

      document.querySelectorAll("[data-dq-opt]").forEach(btn => {
        btn.addEventListener("click", () => {
          const st2 = loadDailyQuizState();
          const qz2 = st2[dqMode][dqActiveDate];
          if (!qz2 || qz2.submitted) return;
          qz2.answers[dqCurrentIdx] = btn.dataset.dqOpt;
          saveDailyQuizState(st2);
          renderDailyQuizActive();
        });
      });

      document.getElementById("btnDqPrev").disabled = dqCurrentIdx === 0;
      document.getElementById("btnDqNext").textContent = dqCurrentIdx === qz.questionIds.length - 1 ? "Review & Submit" : "Next →";

      // Palette
      document.getElementById("dqRunPalette").innerHTML = qz.questionIds.map((_, i) => {
        const ans = (qz.answers || {})[i];
        const cls = ["dq-pal-btn"];
        if (ans) cls.push("dq-pal-answered");
        if (i === dqCurrentIdx) cls.push("dq-pal-current");
        return `<button type="button" data-dq-pal="${i}" class="${cls.join(" ")}">${i + 1}</button>`;
      }).join("");
      document.querySelectorAll("[data-dq-pal]").forEach(btn => {
        btn.addEventListener("click", () => {
          dqCurrentIdx = Number(btn.dataset.dqPal);
          renderDailyQuizActive();
        });
      });
    }

function submitDailyQuiz() {
      const st = loadDailyQuizState();
      const qz = st[dqMode] && st[dqMode][dqActiveDate];
      if (!qz || qz.submitted) return;

      const answered = Object.keys(qz.answers || {}).length;
      if (answered < qz.questionIds.length) {
        if (!confirm(`You have answered ${answered} of ${qz.questionIds.length} questions. Submit now?`)) return;
      }

      pauseDailyQuizTimer();
      const qs = qz.questionIds.map(id => getQuestionById(id));
      let correct = 0, wrong = 0, skipped = 0;
      const subjectStats = {};
      PRELIMS_TOPICS.forEach(t => { subjectStats[t.key] = { key: t.key, short: t.short, c: 0, w: 0, s: 0, t: 0 }; });
      const correctAnswers = [];

      qs.forEach((q, i) => {
        const cAns = q ? q.answer : "";
        correctAnswers.push(cAns);
        const pick = (qz.answers || {})[i];
        const tk = q ? q.topic : "i";
        if (subjectStats[tk]) subjectStats[tk].t++;
        if (!pick) {
          skipped++;
          if (subjectStats[tk]) subjectStats[tk].s++;
        } else if (pick === cAns) {
          correct++;
          if (subjectStats[tk]) subjectStats[tk].c++;
          if (typeof recordCanonicalAttempt === "function" && q && q.id) recordCanonicalAttempt(q.id, pick, true, "daily_quiz");
        } else {
          wrong++;
          if (subjectStats[tk]) subjectStats[tk].w++;
          if (typeof recordCanonicalAttempt === "function" && q && q.id) recordCanonicalAttempt(q.id, pick, false, "daily_quiz");
        }
      });

      const penalty = dqMode === "upsc" ? (2 / 3) : 0.5;
      const rawScore = correct * 2 - wrong * penalty;
      const score = Number(rawScore.toFixed(3));
      const attempted = correct + wrong;
      const accuracy = attempted ? Math.round((correct / attempted) * 100) : 0;
      const timeUsedSec = qz.elapsedSec || 0;
      const recId = `dq-${dqMode}-${qz.date}-${Date.now()}`;

      const record = {
        id: recId,
        date: qz.date,
        completedAt: new Date().toISOString(),
        mode: dqMode,
        questionIds: qz.questionIds.slice(),
        answers: { ...(qz.answers || {}) },
        correctAnswers,
        score,
        maxScore: 50,
        correct,
        wrong,
        skipped,
        accuracy,
        timeUsedSec,
        timeUsed: formatClock(timeUsedSec),
        subjectStats,
      };

      qz.submitted = true;
      qz.resultId = recId;
      saveDailyQuizState(st);

      const hist = loadDailyQuizHistory();
      hist[dqMode].unshift(record);
      saveDailyQuizHistory(hist);

      updateDashboardPerfCards();
      dqReviewRecord = record;
      dqReviewFilter = "all";
      dqPhase = "review";
      renderDailyQuizView();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }

function openDailyQuizReview(mode, recId) {
      const hist = loadDailyQuizHistory()[mode] || [];
      const rec = hist.find(r => r.id === recId);
      if (!rec) { showToast("Quiz record not found."); return; }
      dqMode = mode;
      dqReviewRecord = rec;
      dqReviewFilter = "all";
      dqPhase = "review";
      renderDailyQuizView();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }

function renderDailyQuizReview() {
      const r = dqReviewRecord;
      if (!r) { dqPhase = "overview"; renderDailyQuizView(); return; }

      document.getElementById("dqRevModeBadge").textContent = r.mode === "upsc" ? "UPSC Daily Quiz" : "APSC Daily Quiz";
      document.getElementById("dqRevDateText").textContent = formatDisplayDate(r.date);
      document.getElementById("dqRevScore").textContent = `${formatDqScore(r.mode, r.score)} / 50`;
      document.getElementById("dqRevCorrect").textContent = r.correct;
      document.getElementById("dqRevWrong").textContent = r.wrong;
      document.getElementById("dqRevSkipped").textContent = r.skipped;
      document.getElementById("dqRevAcc").textContent = `${r.accuracy}%`;
      document.getElementById("dqRevTime").textContent = r.timeUsed || formatClock(r.timeUsedSec || 0);

      // Subject breakdown cards
      const sm = r.subjectStats || {};
      document.getElementById("dqRevSubjectGrid").innerHTML = PRELIMS_TOPICS.map(t => {
        const d = sm[t.key] || { c: 0, w: 0, s: 0, t: 0 };
        const pct = d.t ? Math.round((d.c / d.t) * 100) : 0;
        return `<div class="border border-[#e5ece9] rounded-lg p-2.5 bg-[#fafcfb]">
          <div class="text-[10.5px] font-semibold text-[#4b5e5d] truncate">${esc(t.short)}</div>
          <div class="text-[15px] font-bold text-[#1d2f30] mt-0.5">${d.c}/${d.t}</div>
          <div class="text-[10px] text-[#607371]">${pct}% correct</div>
        </div>`;
      }).join("");

      // Filter buttons
      document.querySelectorAll("[data-dq-rev-filter]").forEach(btn => {
        btn.classList.toggle("dq-tab-active", btn.dataset.dqRevFilter === dqReviewFilter);
      });

      const listEl = document.getElementById("dqRevQuestionsList");
      const items = (r.questionIds || []).map((id, i) => {
        const q = getQuestionById(id);
        const pick = (r.answers || {})[i] || null;
        const cAns = (r.correctAnswers && r.correctAnswers[i]) || (q ? q.answer : "");
        const status = !pick ? "skipped" : (pick === cAns ? "correct" : "wrong");
        return { i, q, pick, cAns, status };
      }).filter(x => dqReviewFilter === "all" || x.status === dqReviewFilter);

      // Consolidated deduplicated Indian Polity Recall Queue for completed Daily Quiz
      const dqPolMap = new Map();
      (r.questionIds || []).forEach((id, i) => {
        const q = getQuestionById(id);
        const mod = q && window.getRecallModule?.(q);
        if (!mod) return;
        const pick = (r.answers || {})[i] || null;
        const cAns = (r.correctAnswers && r.correctAnswers[i]) || q.answer;
        const st = !pick ? "skipped" : (pick === cAns ? "correct" : "wrong");
        const mid = mod.module_id;
        if (!dqPolMap.has(mid)) dqPolMap.set(mid, { mod, total: 0, wrong: 0, skipped: 0, qid: q.id });
        const entry = dqPolMap.get(mid);
        entry.total++;
        if (st === "wrong") entry.wrong++;
        else if (st === "skipped") entry.skipped++;
      });
      const dqPolList = Array.from(dqPolMap.values()).sort((a, b) => (b.wrong + b.skipped) - (a.wrong + a.skipped) || b.total - a.total);
      const dqPolBanner = dqPolList.length ? `
        <div id="polDqRecallBanner" class="pol-review-queue">
          <div class="font-bold text-[13px] text-[#213537] mb-1">Daily Quiz — Recall Queue (${dqPolList.length} deduplicated ${dqPolList.length === 1 ? "module" : "modules"})</div>
          <div class="text-[11.5px] text-[#546664] mb-2">Open any module below to revise its Quick Recall, Concept Revision, and Source References.</div>
          <div class="flex flex-wrap gap-1.5">
            ${dqPolList.map(e => {
              const rec = (e.wrong + e.skipped) > 0;
              return `<button type="button" class="pol-btn outline ${rec ? "!border-[#c97c6e] !bg-[#fcf5f3] !text-[#8b2e21]" : ""}" style="font-size:11px;padding:4px 9px;" onclick="openRecallReader('${esc(e.mod.module_id)}','${esc(e.qid)}',{tab:'concept'})">${esc(e.mod.title)}${rec ? " · Recall" : ""}</button>`;
            }).join("")}
          </div>
        </div>` : "";

      if (!items.length) {
        listEl.innerHTML = dqPolBanner + '<div class="text-[12px] text-[#607371] py-3">No questions match this filter.</div>';
        return;
      }

      listEl.innerHTML = dqPolBanner + items.map(({ i, q, pick, cAns, status }) => {
        if (!q) return '';
        const statusBadge = status === "correct"
          ? '<span class="text-[10.5px] font-semibold px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200">Correct</span>'
          : status === "wrong"
            ? '<span class="text-[10.5px] font-semibold px-2 py-0.5 rounded bg-rose-50 text-rose-800 border border-rose-200">Incorrect</span>'
            : '<span class="text-[10.5px] font-semibold px-2 py-0.5 rounded bg-[#f1f5f4] text-[#607371] border border-[#dce4e1]">Unattempted</span>';
        const optsHtml = ["A", "B", "C", "D"].map(k => {
          let cls = "border-[#e5ece9] bg-white text-[#1d2f30]";
          if (k === cAns) cls = "border-emerald-400 bg-emerald-50 text-emerald-950 font-semibold";
          else if (k === pick && pick !== cAns) cls = "border-rose-400 bg-rose-50 text-rose-950 font-semibold";
          return `<div class="px-3 py-1.5 rounded-md border text-[12px] ${cls}"><strong class="mr-1.5">${k}.</strong>${qFormatOption(q.options[k] || "")}</div>`;
        }).join("");
        const recallBtnHtml = (typeof window.renderPolityRecallButtonHtml === "function")
          ? (typeof window.renderRecallButton === "function" ? window.renderRecallButton(q.id, status, { recommend: status !== "correct", reason: status === "skipped" ? "Unattempted — Recall recommended" : (status === "wrong" ? "Recall recommended" : "") }) : window.renderPolityRecallButtonHtml(q, { recommend: status !== "correct", reason: status === "skipped" ? "Unattempted — Recall recommended" : (status === "wrong" ? "Recall recommended" : "") }))
          : "";
        return `<div class="border border-[#e5ece9] rounded-xl p-4 space-y-2.5 bg-white" data-qid="${esc(q.id)}">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="text-[11px] font-bold text-[#1d2f30]">Q${i + 1}.</span>
              <span class="text-[10.5px] font-semibold px-2 py-0.5 rounded bg-[#f1f5f4] text-[#4b5e5d] border border-[#dce4e1]">${esc(q.economyMicroTitle || q.polityMicroTitle || q.topicShort || q.topic)}</span>
              <span class="text-[10.5px] px-2 py-0.5 rounded bg-white text-[#607371] border border-[#e5ece9]">${esc(q.exam)}</span>
              ${q.assam ? '<span class="text-[10.5px] font-semibold px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200">Assam</span>' : ''}
            </div>
            ${statusBadge}
          </div>
          <div class="text-[13px] text-[#1d2f30] leading-relaxed">${formatPreStem(q)}</div>
          <div class="grid grid-cols-1 ${shouldUseSingleColOptions(q) ? "" : "sm:grid-cols-2"} gap-1.5">${optsHtml}</div>
          ${q.expl ? `<div class="p-2.5 rounded-lg bg-[#f6f9f8] border border-[#e0e8e5] text-[12px] text-[#354948] leading-relaxed"><strong class="text-[#1d2f30]">Explanation:</strong> <span data-paar-extra>${esc(q.expl)}</span></div>` : ''}
          <div class="flex flex-wrap items-center gap-2">${recallBtnHtml}${window.FlashcardUI && window.FlashcardEngine && window.FlashcardEngine.canOpenQuestion(q) && (q.topic === "ii" || q.topic === "v" || q.topic === "iii" || !qIsQuarantined(q)) ? window.FlashcardUI.createButtonHTML(q.id, "+ Flashcard", status === "wrong" ? "incorrect" : status) : ""}</div>
        </div>`;
      }).join("");
    }

function updateDashboardPerfCards() {
      // Daily Quiz summary card
      const dqSt = loadDailyQuizState();
      const dqHist = loadDailyQuizHistory();
      const today = getTodayDateKey();
      const uDone = !!(dqSt.upsc && dqSt.upsc[today] && dqSt.upsc[today].submitted);
      const aDone = !!(dqSt.apsc && dqSt.apsc[today] && dqSt.apsc[today].submitted);
      const elToday = document.getElementById("dashDqToday");
      if (elToday) elToday.textContent = `UPSC: ${uDone ? "Done" : "Pending"} · APSC: ${aDone ? "Done" : "Pending"}`;

      const uLatest = dqHist.upsc && dqHist.upsc[0] ? `${formatDqScore("upsc", dqHist.upsc[0].score)}/50` : "—";
      const aLatest = dqHist.apsc && dqHist.apsc[0] ? `${formatDqScore("apsc", dqHist.apsc[0].score)}/50` : "—";
      const elDqLat = document.getElementById("dashDqLatest");
      if (elDqLat) elDqLat.textContent = `U: ${uLatest} · A: ${aLatest}`;

      const uAvg = dqHist.upsc && dqHist.upsc.length ? formatDqScore("upsc", dqHist.upsc.reduce((s, r) => s + Number(r.score || 0), 0) / dqHist.upsc.length) : "—";
      const aAvg = dqHist.apsc && dqHist.apsc.length ? formatDqScore("apsc", dqHist.apsc.reduce((s, r) => s + Number(r.score || 0), 0) / dqHist.apsc.length) : "—";
      const elDqAvg = document.getElementById("dashDqAvg");
      if (elDqAvg) elDqAvg.textContent = `U: ${uAvg} · A: ${aAvg}`;

      const cardSub = document.getElementById("dashDailyCardSub");
      if (cardSub) cardSub.textContent = `${formatDisplayDate(today)}`;

      // Mock Test summary card (never mixing raw scores across modes!)
      const mtAll = loadMockFullHistory();
      const byMode = {
        apsc_mode: mtAll.filter(r => r.mode === "apsc_mode"),
        upsc_mode: mtAll.filter(r => r.mode === "upsc_mode"),
        cds_mode: mtAll.filter(r => r.mode === "cds_mode"),
      };
      const elMtCnt = document.getElementById("dashMtCount");
      if (elMtCnt) {
        const legCnt = (loadMockHistory() || []).length;
        elMtCnt.textContent = mtAll.length
          ? `${mtAll.length} (A:${byMode.apsc_mode.length} · U:${byMode.upsc_mode.length} · C:${byMode.cds_mode.length})`
          : (legCnt ? `${legCnt} legacy` : "0");
      }
      const elMtLat = document.getElementById("dashMtLatest");
      if (elMtLat) {
        if (mtAll.length) {
          const l = mtAll[0];
          const tag = l.mode === "cds_mode" ? "CDSE" : (l.mode === "upsc_mode" ? "UPSC" : "APSC");
          elMtLat.textContent = `${tag} ${l.scoreText}`;
        } else {
          elMtLat.textContent = "—";
        }
      }
      const elMtAvg = document.getElementById("dashMtAvg");
      if (elMtAvg) {
        const parts = [];
        if (byMode.apsc_mode.length) parts.push(`A:${(byMode.apsc_mode.reduce((s, r) => s + Number(r.score || 0), 0) / byMode.apsc_mode.length).toFixed(1)}/200`);
        if (byMode.upsc_mode.length) parts.push(`U:${(byMode.upsc_mode.reduce((s, r) => s + Number(r.score || 0), 0) / byMode.upsc_mode.length).toFixed(1)}/200`);
        if (byMode.cds_mode.length) parts.push(`C:${(byMode.cds_mode.reduce((s, r) => s + Number(r.score || 0), 0) / byMode.cds_mode.length).toFixed(1)}/100`);
        elMtAvg.textContent = parts.length ? parts.join(" · ") : "—";
      }
    }
