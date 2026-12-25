// Ordered feature initialization (classic scripts; shared lexical state).
if (typeof renderPrelimsProgressPanel === "function") renderPrelimsProgressPanel();

const DAILY_QUIZ_STATE_KEY = "apsc_daily_quiz_state_v1";

const DAILY_QUIZ_HISTORY_KEY = "apsc_daily_quiz_history_v1";

const MOCK_FULL_HISTORY_KEY = "apsc_mock_full_history_v1";

const DQ_TOTAL_Q = 25;

const DQ_TARGET_ASSAM = 8;

const DQ_SUBJECT_KEYS = ["i", "ii", "iii", "iv", "v", "vi", "vii"];

var dqMode = "upsc";

var dqPhase = "overview";

var dqActiveDate = null;

var dqCurrentIdx = 0;

var dqTimerId = null;

var dqReviewRecord = null;

var dqReviewFilter = "all";

var dqChartInstance = null;

document.getElementById("dqModeUpscBtn").addEventListener("click", () => {
      pauseDailyQuizTimer();
      dqMode = "upsc";
      dqPhase = "overview";
      renderDailyQuizView();
    });

document.getElementById("dqModeApscBtn").addEventListener("click", () => {
      pauseDailyQuizTimer();
      dqMode = "apsc";
      dqPhase = "overview";
      renderDailyQuizView();
    });

document.getElementById("btnDqPrimaryAction").addEventListener("click", startOrResumeTodayQuiz);

document.getElementById("btnDqViewLastReview").addEventListener("click", () => {
      const qz = getOrCreateTodayQuiz(dqMode);
      if (qz.resultId) openDailyQuizReview(dqMode, qz.resultId);
    });

document.getElementById("btnDqSaveExit").addEventListener("click", () => {
      pauseDailyQuizTimer();
      const st = loadDailyQuizState();
      saveDailyQuizState(st);
      dqPhase = "overview";
      renderDailyQuizView();
      updateDashboardPerfCards();
      showToast("Quiz progress saved. Resume anytime today.");
    });

document.getElementById("btnDqSubmit").addEventListener("click", submitDailyQuiz);

document.getElementById("btnDqClearOpt").addEventListener("click", () => {
      const st = loadDailyQuizState();
      const qz = st[dqMode] && st[dqMode][dqActiveDate];
      if (!qz || qz.submitted) return;
      delete qz.answers[dqCurrentIdx];
      saveDailyQuizState(st);
      renderDailyQuizActive();
    });

document.getElementById("btnDqPrev").addEventListener("click", () => {
      if (dqCurrentIdx > 0) { dqCurrentIdx--; renderDailyQuizActive(); }
    });

document.getElementById("btnDqNext").addEventListener("click", () => {
      const st = loadDailyQuizState();
      const qz = st[dqMode] && st[dqMode][dqActiveDate];
      if (!qz) return;
      if (dqCurrentIdx < qz.questionIds.length - 1) {
        dqCurrentIdx++;
        renderDailyQuizActive();
      } else {
        submitDailyQuiz();
      }
    });

document.getElementById("btnDqBackToOverview").addEventListener("click", () => {
      dqPhase = "overview";
      renderDailyQuizView();
    });

document.querySelectorAll("[data-dq-rev-filter]").forEach(btn => {
      btn.addEventListener("click", () => {
        dqReviewFilter = btn.dataset.dqRevFilter;
        renderDailyQuizReview();
      });
    });

document.querySelectorAll("[data-mt-tab]").forEach(btn => {
      btn.addEventListener("click", () => {
        mtActiveTab = btn.dataset.mtTab;
        renderMockHistory();
      });
    });
