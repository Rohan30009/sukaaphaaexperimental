// Ordered feature initialization (classic scripts; shared lexical state).
{ const _el = document.getElementById("btnOpenPrelimsFromDash"); if (_el) _el.addEventListener("click", () => switchView("prelims")); }

const MOCK_HISTORY_KEY = "apsc_mock_history_v1";

const MOCK_DURATION_SEC = SukaphaExamConfig.modes.apsc_mode.durationSec;

const MOCK_TOTAL_Q = SukaphaExamConfig.modes.apsc_mode.questionCount;

const MOCK_ASSAM_Q = SukaphaExamConfig.modes.apsc_mode.assamTarget;

let mockState = {
      phase: "setup", // "setup" | "active" | "result"
      questions: [],
      answers: {},    // { [idx]: "A"|"B"|"C"|"D" }
      marked: {},     // { [idx]: true }
      currentIdx: 0,
      remainingSec: MOCK_DURATION_SEC,
      timerId: null,
      marking: "apsc",
      pool: "all",
      startedAt: null,
      submitReason: "Submitted manually",
      reviewFilter: "all",
      reviewDiff: "all",
      reviewTopic: "all",
      lastResult: null,
    };

let mtActiveTab = "apsc_mode";

let mtChartInstance = null;

let mtTimePeriod = "all";

const mtChartLabelsPlugin = {
      id: "mtChartLabelsPlugin",
      afterDatasetsDraw(chart) {
        const ds = chart.data.datasets && chart.data.datasets[0];
        if (!ds || !ds.data.length) return;
        const ctx = chart.ctx;
        const meta = chart.getDatasetMeta(0);
        ctx.save();
        ctx.font = "600 10.5px Inter, system-ui, sans-serif";
        ctx.fillStyle = "#1d2f30";
        ctx.textAlign = "center";
        ctx.textBaseline = "bottom";
        meta.data.forEach((pt, i) => {
          const v = ds.data[i];
          if (v !== null && v !== undefined) {
            const label = Number.isInteger(v) ? String(v) : String(Math.round(v * 100) / 100);
            ctx.fillText(label, pt.x, pt.y - 7);
          }
        });
        ctx.restore();
      },
    };

let mockMode = "apsc_mode";
