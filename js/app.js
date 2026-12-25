// Ordered feature initialization (classic scripts; shared lexical state).
try {
      if (typeof smRenderHub === "function") smRenderHub();
    } catch (e) { console.error("Study Material init error:", e); }

window.smOpenSubject = smOpenSubject;

window.smShowSubView = smShowSubView;

try {
      if (typeof initSharedNavigation === "function") initSharedNavigation();
      if (typeof updateDashboardPerfCards === "function") updateDashboardPerfCards();
      switchView("dashboard");
    } catch (e) { console.error("Initial dashboard render error:", e); }
