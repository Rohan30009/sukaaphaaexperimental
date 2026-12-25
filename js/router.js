// Ordered feature initialization (classic scripts; shared lexical state).
const NAV_CONFIG = {
      brand: {
        title: "Sukapha Studies",
        subtitleDesktop: "APSC & UPSC · Prelims and Mains",
        subtitleMobile: "APSC & UPSC",
        homeView: "dashboard"
      },
      primary: [
        {
          id: "dashboard",
          label: "Dashboard",
          mobileLabel: "Home",
          drawerGroup: "Learn",
          type: "view",
          view: "dashboard",
          bottomBar: true,
          icon: `<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10.5L12 3l9 7.5"></path><path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5"></path></svg>`
        },
        {
          id: "study-material",
          label: "Study Material",
          mobileLabel: "Study",
          drawerGroup: "Learn",
          type: "view",
          view: "study-material",
          bottomBar: true,
          icon: `<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path></svg>`
        },
        {
          id: "practice",
          label: "Practice",
          mobileLabel: "Practice",
          drawerGroup: "Practice",
          type: "group",
          defaultView: "prelims",
          bottomBar: true,
          icon: `<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"></circle><path d="M9 12l2 2 4-4"></path></svg>`,
          children: [
            { id: "prelims", label: "Prelims GS-I", view: "prelims", matchViews: ["prelims", "question-analytics"] },
            { id: "daily-quiz", label: "Daily Quiz", view: "daily-quiz" },
            { id: "mock", label: "Mock Test", view: "mock" },
            { id: "pyqs", label: "All PYQs", view: "pyqs" }
          ]
        },
        {
          id: "mains",
          label: "Mains",
          mobileLabel: "Mains",
          drawerGroup: "Mains",
          type: "group",
          defaultView: "apsc-mains",
          bottomBar: false,
          icon: `<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="8" y1="13" x2="16" y2="13"></line><line x1="8" y1="17" x2="13" y2="17"></line></svg>`,
          children: [
            { id: "apsc-mains", label: "APSC Mains", view: "apsc-mains", matchViews: ["apsc-mains", "gs1", "gs2", "gs3", "gs5"] },
            { id: "upsc-mains", label: "UPSC Mains", view: "upsc-mains" },
            { id: "cross", label: "Cross-Paper", view: "cross" }
          ]
        },
        {
          id: "review",
          label: "Review",
          mobileLabel: "Review",
          drawerGroup: "Review",
          type: "group",
          defaultView: "performance",
          bottomBar: true,
          icon: `<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="20" x2="18" y2="10"></line><line x1="12" y1="20" x2="12" y2="4"></line><line x1="6" y1="20" x2="6" y2="14"></line></svg>`,
          children: [
            { id: "performance", label: "Performance", view: "performance" },
            { id: "revision-bank", label: "Revision Bank", view: "revision-bank" },
            { id: "flashcards", label: "Flashcard Centre", view: "flashcards" }
          ]
        }
      ],
      tools: [
        {
          id: "backup",
          label: "Backup",
          desc: "Save progress JSON",
          action: "triggerBackup",
          icon: `<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>`
        },
        {
          id: "restore",
          label: "Restore",
          desc: "Import backup JSON",
          action: "triggerRestore",
          icon: `<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="17 8 12 3 7 8"></polyline><line x1="12" y1="3" x2="12" y2="15"></line></svg>`
        },
        {
          id: "csv",
          label: "CSV",
          desc: "Export master sheet",
          action: "triggerCsv",
          icon: `<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"></rect><line x1="3" y1="9" x2="21" y2="9"></line><line x1="9" y1="21" x2="9" y2="9"></line></svg>`
        },
        {
          id: "print",
          label: "Print",
          desc: "Print current view",
          action: "triggerPrint",
          icon: `<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 6 2 18 2 18 9"></polyline><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"></path><rect x="6" y="14" width="12" height="8"></rect></svg>`
        }
      ]
    };

const navLastChildByGroup = {};

let toolsMenuOpen = false;

let mobileMenuOpen = false;
