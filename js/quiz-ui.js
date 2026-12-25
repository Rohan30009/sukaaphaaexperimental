// Ordered feature initialization (classic scripts; shared lexical state).
["paperSearch", "paperFilterSection", "paperFilterPriority", "paperFilterYear", "paperFilterStatus"].forEach(id => {
      const el = document.getElementById(id);
      el.addEventListener(el.tagName === "INPUT" ? "input" : "change", () => renderPaperView(window.SukaphaStateAccess.getCurrentView()));
    });

document.getElementById("btnClearPaperFilters").addEventListener("click", () => {
      document.getElementById("paperSearch").value = "";
      document.getElementById("paperFilterSection").value = "all";
      document.getElementById("paperFilterPriority").value = "all";
      document.getElementById("paperFilterYear").value = "all";
      document.getElementById("paperFilterStatus").value = "all";
      renderPaperView(window.SukaphaStateAccess.getCurrentView());
    });

["globalSearch", "globalPaper", "globalYear", "globalMarks"].forEach(id => {
      const el = document.getElementById(id);
      el.addEventListener(el.tagName === "INPUT" ? "input" : "change", renderGlobalPyqs);
    });

document.getElementById("btnClearGlobal").addEventListener("click", () => {
      document.getElementById("globalSearch").value = "";
      document.getElementById("globalPaper").value = "all";
      document.getElementById("globalYear").value = "all";
      document.getElementById("globalMarks").value = "all";
      renderGlobalPyqs();
    });

let preMicroDropdownOpen = false;

let preMicroSearchQuery = "";

const preMicroExpandedParents = new Set();

document.addEventListener("click", (e) => {
      if (!preMicroDropdownOpen) return;
      const strip = document.getElementById("preMicrotopicStrip");
      if (strip && !strip.contains(e.target)) closeMicrotopicDropdown();
    });

document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && preMicroDropdownOpen) closeMicrotopicDropdown();
    });
