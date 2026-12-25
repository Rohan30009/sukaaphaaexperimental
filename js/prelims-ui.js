// Ordered feature initialization (classic scripts; shared lexical state).
let preQb = "all_qb";

let preSubject = "all";

let preSubtopic = "all";

let prePage = 1;

let preShowAnswers = false;

let preViewMode = "list";

let preFocusIdx = 0;

let prePracticeCollection = null;

let prePracticePresetFilters = null;

let preLastFiltered = [];

let preExamYear = "all";

let preCollectionFilter = "all";

let preControlsSeeded = false;

PRE_PER_PAGE = 10;

let activePopoverQid = null;

const colPopover = document.getElementById("collectionPopover");

colPopover?.querySelectorAll("[data-col-check]").forEach(cb => {
      cb.addEventListener("change", () => {
        if (!activePopoverQid) return;
        setCollectionMembership(activePopoverQid, cb.getAttribute("data-col-check"), cb.checked, false);
      });
    });

document.getElementById("btnCloseColPopover")?.addEventListener("click", closeCollectionPopover);

document.addEventListener("click", e => {
      if (!colPopover || colPopover.classList.contains("hidden")) return;
      if (colPopover.contains(e.target) || e.target.closest("[data-col-trigger]")) return;
      closeCollectionPopover();
    });
