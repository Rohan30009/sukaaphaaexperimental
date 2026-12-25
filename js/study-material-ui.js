// Ordered feature initialization (classic scripts; shared lexical state).
const SM_STORAGE_KEY = "apsc_study_material_ah_v1";

const smById = {};

STUDY_MATERIAL_AH_210.forEach(q => { smById[q.id] = q; });

let smProgress = smLoadState();

let smUI = {
      subView: "hub",        // "hub" | "explorer" | "practice"
      activeChapter: 5,      // default to Ch V matching mockup 03
      expandedTopic: "Paik & Khel Systems",
      sessionIds: [],
      sessionIdx: 0,
      sessionTitle: "",
      sessionSubtitle: "",
      pendingPick: null,
      showRecall: false,
    };
