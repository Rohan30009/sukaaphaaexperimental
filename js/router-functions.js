// Hoisted feature functions; no initialization side effects.
function resolveNavContext(view) {
      const normalized = ["gs1", "gs2", "gs3", "gs5"].includes(view) ? "apsc-mains" : (view === "question-analytics" ? "prelims" : view);
      for (const item of NAV_CONFIG.primary) {
        if (item.type === "view" && item.view === normalized) {
          return { primary: item, child: null, normalized };
        }
        if (item.type === "group" && Array.isArray(item.children)) {
          for (const ch of item.children) {
            const matches = ch.matchViews ? ch.matchViews.includes(view) || ch.matchViews.includes(normalized) : ch.view === normalized;
            if (matches) {
              return { primary: item, child: ch, normalized };
            }
          }
        }
      }
      return { primary: NAV_CONFIG.primary[0], child: null, normalized };
    }

function executeNavAction(action) {
      closeToolsMenu();
      closeMobileMenu();
      if (action === "triggerBackup") document.getElementById("btnExportJson")?.click();
      else if (action === "triggerRestore") document.getElementById("inputImportJson")?.click();
      else if (action === "triggerCsv") document.getElementById("btnExportCsv")?.click();
      else if (action === "triggerPrint") document.getElementById("btnPrint")?.click();
      else if (action === "toggleNotepad") document.getElementById("btnToggleNotepad")?.click();
    }

function updateStickyHeaderOffset() {
      const hdr = document.getElementById("siteHeader");
      if (!hdr) return;
      const h = Math.round(hdr.getBoundingClientRect().height);
      if (h > 0) {
        document.documentElement.style.setProperty("--header-total-h", `${h}px`);
      }
    }

function toggleToolsMenu(force) {
      const menu = document.getElementById("toolsDropdownMenu");
      const btn = document.getElementById("btnToolsDropdown");
      if (!menu || !btn) return;
      toolsMenuOpen = typeof force === "boolean" ? force : !toolsMenuOpen;
      menu.classList.toggle("is-open", toolsMenuOpen);
      btn.classList.toggle("is-open", toolsMenuOpen);
      btn.setAttribute("aria-expanded", String(toolsMenuOpen));
    }

function closeToolsMenu() {
      if (toolsMenuOpen) toggleToolsMenu(false);
    }

function toggleMobileMenu(force) {
      const drawer = document.getElementById("mobileNavDrawer");
      const backdrop = document.getElementById("mobileNavBackdrop");
      const btn = document.getElementById("btnMobileMenuToggle");
      if (!drawer || !backdrop) return;
      mobileMenuOpen = typeof force === "boolean" ? force : !mobileMenuOpen;
      drawer.classList.toggle("is-open", mobileMenuOpen);
      backdrop.classList.toggle("is-open", mobileMenuOpen);
      drawer.setAttribute("aria-hidden", String(!mobileMenuOpen));
      backdrop.setAttribute("aria-hidden", String(!mobileMenuOpen));
      if (btn) btn.setAttribute("aria-expanded", String(mobileMenuOpen));
      document.body.style.overflow = mobileMenuOpen ? "hidden" : "";
    }

function closeMobileMenu() {
      if (mobileMenuOpen) toggleMobileMenu(false);
    }

function renderSharedNavigation(activeView) {
      const ctx = resolveNavContext(activeView || currentView || NAV_CONFIG.brand.homeView);
      if (ctx.primary && ctx.primary.type === "group" && ctx.child) {
        navLastChildByGroup[ctx.primary.id] = ctx.child.view;
      }

      // 1. Desktop Tier 1 Primary Nav
      const mainNav = document.getElementById("mainNav");
      if (mainNav) {
        mainNav.innerHTML = NAV_CONFIG.primary.map(item => {
          const isActive = ctx.primary && ctx.primary.id === item.id;
          const targetView = item.type === "view" ? item.view : (navLastChildByGroup[item.id] || item.defaultView);
          const dataAttr = item.type === "view" ? `data-view="${item.view}"` : `data-nav-group="${item.id}"`;
          return `<button type="button" ${dataAttr} data-target-view="${targetView}" class="sk-nav-btn ${isActive ? "is-active nav-tab-active" : ""}" ${isActive ? 'aria-current="page"' : ""}>${item.label}</button>`;
        }).join("");
        mainNav.querySelectorAll("button").forEach(btn => {
          btn.addEventListener("click", () => {
            closeToolsMenu();
            switchView(btn.getAttribute("data-target-view"));
          });
        });
      }

      // 2. Desktop Tier 2 Contextual Secondary Nav
      const secBar = document.getElementById("secondaryNavBar");
      const secNav = document.getElementById("secondaryNav");
      if (secBar && secNav) {
        const hasChildren = ctx.primary && ctx.primary.type === "group" && Array.isArray(ctx.primary.children) && ctx.primary.children.length > 0;
        secBar.classList.toggle("has-children", hasChildren);
        if (hasChildren) {
          secNav.innerHTML = ctx.primary.children.map(ch => {
            const isChildActive = ctx.child && ctx.child.id === ch.id;
            return `<button type="button" data-view="${ch.view}" class="sk-subnav-btn ${isChildActive ? "is-active" : ""}" ${isChildActive ? 'aria-current="page"' : ""}>${ch.label}</button>`;
          }).join("");
          secNav.querySelectorAll("button").forEach(btn => {
            btn.addEventListener("click", () => {
              closeToolsMenu();
              switchView(btn.getAttribute("data-view"));
            });
          });
        } else {
          secNav.innerHTML = "";
        }
      }

      // 3. Desktop Tools Dropdown
      const toolsMenu = document.getElementById("toolsDropdownMenu");
      if (toolsMenu && !toolsMenu.dataset.bound) {
        toolsMenu.innerHTML = NAV_CONFIG.tools.map(t => `
          <button type="button" class="sk-tools-item" role="menuitem" data-nav-action="${t.action}">
            <span class="sk-tools-icon">${t.icon}</span>
            <span class="min-w-0">
              <span class="block text-[13px] font-semibold leading-tight text-[#1d2f30]">${t.label}</span>
              <span class="block text-[11px] leading-tight text-[#607371] mt-0.5">${t.desc}</span>
            </span>
          </button>`).join("");
        toolsMenu.querySelectorAll("[data-nav-action]").forEach(btn => {
          btn.addEventListener("click", () => executeNavAction(btn.getAttribute("data-nav-action")));
        });
        toolsMenu.dataset.bound = "1";
      }

      // 4. Mobile Collapsible Drawer (all modules grouped cleanly)
      const drawerBody = document.getElementById("mobileNavDrawerBody");
      if (drawerBody) {
        const groupsOrder = [];
        const groupMap = {};
        NAV_CONFIG.primary.forEach(item => {
          const g = item.drawerGroup || "Modules";
          if (!groupMap[g]) { groupMap[g] = []; groupsOrder.push(g); }
          if (item.type === "view") {
            groupMap[g].push({
              label: item.label,
              view: item.view,
              isActive: ctx.primary && ctx.primary.id === item.id && !ctx.child
            });
          } else if (Array.isArray(item.children)) {
            item.children.forEach(ch => {
              groupMap[g].push({
                label: ch.label,
                view: ch.view,
                isActive: ctx.child && ctx.child.id === ch.id
              });
            });
          }
        });

        const groupsHtml = groupsOrder.map(g => {
          const itemsHtml = groupMap[g].map(entry => `
            <button type="button" data-drawer-view="${entry.view}" class="sk-drawer-item ${entry.isActive ? "is-active" : ""}" ${entry.isActive ? 'aria-current="page"' : ""}>
              <span>${entry.label}</span>
            </button>`).join("");
          return `<div class="sk-drawer-group"><div class="sk-drawer-group-title">${g}</div><div class="space-y-0.5">${itemsHtml}</div></div>`;
        }).join("");

        const toolsHtml = `
          <div class="sk-drawer-group">
            <div class="sk-drawer-group-title">Data &amp; Utilities</div>
            <div class="space-y-0.5">
              ${NAV_CONFIG.tools.map(t => `
                <button type="button" data-drawer-action="${t.action}" class="sk-drawer-item">
                  <span>${t.label}</span>
                  <span class="sk-drawer-item-hint">${t.desc}</span>
                </button>`).join("")}
            </div>
          </div>`;

        drawerBody.innerHTML = groupsHtml + toolsHtml;
        drawerBody.querySelectorAll("[data-drawer-view]").forEach(btn => {
          btn.addEventListener("click", () => {
            closeMobileMenu();
            switchView(btn.getAttribute("data-drawer-view"));
          });
        });
        drawerBody.querySelectorAll("[data-drawer-action]").forEach(btn => {
          btn.addEventListener("click", () => executeNavAction(btn.getAttribute("data-drawer-action")));
        });
      }

      // 5. Mobile Fixed Bottom Navigation Bar (4 primary tabs)
      const bottomNav = document.getElementById("mobileBottomNav");
      if (bottomNav) {
        const bottomItems = NAV_CONFIG.primary.filter(item => item.bottomBar);
        bottomNav.innerHTML = bottomItems.map(item => {
          const isActive = ctx.primary && ctx.primary.id === item.id;
          const targetView = item.type === "view" ? item.view : (navLastChildByGroup[item.id] || item.defaultView);
          return `
            <button type="button" data-bottom-view="${targetView}" class="sk-bottom-btn ${isActive ? "is-active" : ""}" ${isActive ? 'aria-current="page"' : ""}>
              ${item.icon || ""}
              <span class="truncate">${item.mobileLabel || item.label}</span>
            </button>`;
        }).join("");
        bottomNav.querySelectorAll("[data-bottom-view]").forEach(btn => {
          btn.addEventListener("click", () => {
            closeMobileMenu();
            switchView(btn.getAttribute("data-bottom-view"));
          });
        });
      }

      requestAnimationFrame(updateStickyHeaderOffset);
    }

function syncNavigationState(view) {
      closeToolsMenu();
      renderSharedNavigation(view);
    }

function initSharedNavigation() {
      const btnTools = document.getElementById("btnToolsDropdown");
      if (btnTools && !btnTools.dataset.bound) {
        btnTools.addEventListener("click", (e) => {
          e.stopPropagation();
          toggleToolsMenu();
        });
        btnTools.dataset.bound = "1";
      }
      const btnMobileMenu = document.getElementById("btnMobileMenuToggle");
      if (btnMobileMenu && !btnMobileMenu.dataset.bound) {
        btnMobileMenu.addEventListener("click", () => toggleMobileMenu());
        btnMobileMenu.dataset.bound = "1";
      }
      const btnCloseMobile = document.getElementById("btnCloseMobileMenu");
      if (btnCloseMobile && !btnCloseMobile.dataset.bound) {
        btnCloseMobile.addEventListener("click", () => closeMobileMenu());
        btnCloseMobile.dataset.bound = "1";
      }
      if (!window.__skNavGlobalBound) {
        document.addEventListener("click", (e) => {
          const wrap = document.getElementById("toolsDropdownWrap");
          if (toolsMenuOpen && wrap && !wrap.contains(e.target)) {
            closeToolsMenu();
          }
        });
        document.addEventListener("keydown", (e) => {
          if (e.key === "Escape") {
            closeToolsMenu();
            closeMobileMenu();
          }
        });
        window.addEventListener("resize", () => {
          if (window.innerWidth >= 1024 && mobileMenuOpen) closeMobileMenu();
          if (window.innerWidth < 1024 && toolsMenuOpen) closeToolsMenu();
          updateStickyHeaderOffset();
        });
        const hdr = document.getElementById("siteHeader");
        if (hdr && typeof ResizeObserver === "function") {
          const ro = new ResizeObserver(() => updateStickyHeaderOffset());
          ro.observe(hdr);
        }
        window.__skNavGlobalBound = true;
      }
      renderSharedNavigation(currentView || NAV_CONFIG.brand.homeView);
    }

function switchView(view) {
      // Flashcard Centre is an overlay; preserve the active page and navigation.
      if (view === "flashcards" && window.FlashcardUI) { window.FlashcardUI.openCentre(); return; }
      if (view !== "daily-quiz" && typeof pauseDailyQuizTimer === "function") pauseDailyQuizTimer();
      if (view === "apsc-mains") view = lastApscMainsPaper || "gs1";
      const isApscMains = ["gs1", "gs2", "gs3", "gs5"].includes(view);
      if (isApscMains) lastApscMainsPaper = view;
      currentView = view;
      if (typeof syncNavigationState === "function") {
        syncNavigationState(view);
      }
      document.getElementById("view-dashboard").classList.toggle("hidden", view !== "dashboard");
      const smViewEl = document.getElementById("view-study-material"); if (smViewEl) smViewEl.classList.toggle("hidden", view !== "study-material"); if (view === "study-material" && typeof smShowSubView === "function") {
        document.getElementById("polityStudyCentreView")?.classList.add("hidden");
        document.getElementById("economyStudyCentreView")?.classList.add("hidden");
        smShowSubView("hub");
      }
      document.getElementById("view-prelims").classList.toggle("hidden", view !== "prelims");
      const qaViewEl = document.getElementById("view-question-analytics"); if (qaViewEl) qaViewEl.classList.toggle("hidden", view !== "question-analytics");
      document.getElementById("view-revision-bank").classList.toggle("hidden", view !== "revision-bank");
      document.getElementById("view-daily-quiz").classList.toggle("hidden", view !== "daily-quiz");
      document.getElementById("view-mock").classList.toggle("hidden", view !== "mock");
      document.getElementById("view-performance").classList.toggle("hidden", view !== "performance");
      if (view === "mock") mountSharedPerfPanel("mockPerfSlot");
      else if (view === "performance") mountSharedPerfPanel("perfPageSlot");
      document.getElementById("view-paper").classList.toggle("hidden", !isApscMains);
      document.getElementById("view-pyqs").classList.toggle("hidden", view !== "pyqs");
      document.getElementById("view-themes").classList.toggle("hidden", view !== "themes");
      document.getElementById("view-upsc-mains").classList.toggle("hidden", view !== "upsc-mains");

      if (view === "dashboard") renderDashboard();
      else if (view === "daily-quiz") renderDailyQuizView();
      else if (isApscMains) {
        renderApscMainsPaperStrip(view);
        populateSectionFilter(view);
        renderPaperView(view);
      } else if (view === "prelims") renderPrelimsView();
      if (view === "question-analytics" && typeof renderQuestionAnalyticsView === "function") renderQuestionAnalyticsView();
      else if (view === "revision-bank") renderRevisionBankView();
      else if (view === "mock") renderMockView();
      else if (view === "performance") renderMockHistory();
      else if (view === "pyqs") renderGlobalPyqs();
      else if (view === "themes") renderThemesView();
      else if (view === "upsc-mains") renderUpscMainsView();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }

function updateOverallBadge() {
      const total = ALL_TOPICS.length;
      const studied = ALL_TOPICS.filter(t => state[t.id] && state[t.id].studied).length;
      const pct = total ? Math.round((studied / total) * 100) : 0;
      const mb = document.getElementById("mobileOverallBadge");
      if (mb) mb.textContent = `${pct}% done`;
    }
