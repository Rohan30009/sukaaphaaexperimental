// V6.3 additive, read-only bridge for legacy classic-script lexical state.
// Loaded immediately after state.js. No changes to legacy state ownership.
(function () {
  "use strict";
  if (window.SukaphaStateAccess) {
    throw new Error("SukaphaStateAccess already registered");
  }
  const snapshot = (value) => {
    // Defensive copy: callers cannot mutate the legacy state via this bridge.
    if (typeof structuredClone === "function") return structuredClone(value);
    return JSON.parse(JSON.stringify(value));
  };
  const api = Object.freeze({
    getCurrentView: () => currentView,
    getActiveThemeId: () => activeThemeId,
    getLastApscMainsPaper: () => lastApscMainsPaper,
    getProgressSnapshot: () => snapshot(state),
    getPreQuizAttemptsSnapshot: () => snapshot(preQuizAttempts),
    getThemeDefinitions: () => snapshot(THEMES),
    getTopicCount: () => ALL_TOPICS.length,
    getQuestionCount: () => PRELIMS_MCQS.length
  });
  Object.defineProperty(window, "SukaphaStateAccess", {
    value: api, enumerable: false, configurable: false, writable: false
  });
})();
