// Hoisted feature functions; no initialization side effects.
function getPriority(paperKey, count) {
      const thresholds = {
        gs1: [10, 6],
        gs2: [7, 4],
        gs3: [6, 3],
        gs5: [5, 3]
      }[paperKey] || [5, 3];
      if (count >= thresholds[0]) return { key: "very-high", label: "VERY HIGH", cls: "bg-rose-100 text-rose-800 border-rose-200", dot: "bg-rose-600" };
      if (count >= thresholds[1]) return { key: "high", label: "HIGH", cls: "bg-amber-100 text-amber-800 border-amber-200", dot: "bg-amber-500" };
      if (count >= 1) return { key: "moderate", label: "MODERATE", cls: "bg-sky-100 text-sky-800 border-sky-200", dot: "bg-sky-500" };
      return { key: "unasked", label: "UNASKED", cls: "bg-slate-100 text-slate-600 border-slate-200", dot: "bg-slate-400" };
    }

function getTopicThemes(topic) {
      const hay = (topic.title + " " + topic.pyqs.map(q => q.text).join(" ")).toLowerCase();
      return THEMES.filter(th => th.keywords.some(kw => hay.includes(kw)));
    }

function loadState() {
      try {
        const raw = SukaphaStore.getItem(STORAGE_KEY);
        if (!raw) return {};
        const parsed = JSON.parse(raw);
        return (parsed && typeof parsed === "object") ? parsed : {};
      } catch (e) { return {}; }
    }

function saveState() {
      try { SukaphaStore.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
    }

function esc(s) {
      return String(s ?? "")
        .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
    }

function showToast(msg) {
      const el = document.getElementById("toast");
      el.textContent = msg;
      el.classList.remove("hidden");
      clearTimeout(window.__toastT);
      window.__toastT = setTimeout(() => el.classList.add("hidden"), 2400);
    }

function getYearPill(year) {
      const map = {
        2025: "bg-violet-100 text-violet-800 border-violet-200",
        2024: "bg-blue-100 text-blue-800 border-blue-200",
        2023: "bg-emerald-100 text-emerald-800 border-emerald-200",
        2022: "bg-amber-100 text-amber-800 border-amber-200",
        2020: "bg-slate-100 text-slate-700 border-slate-300"
      };
      return map[year] || "bg-slate-100 text-slate-700 border-slate-200";
    }

function renderApscMainsPaperStrip(activeKey) {
      const strip = document.getElementById("apscMainsPaperStrip");
      if (!strip) return;
      const defs = [
        ["gs1", "GS-I (Paper II)", "History, Heritage & Geography"],
        ["gs2", "GS-II (Paper III)", "Polity, Governance & IR"],
        ["gs3", "GS-III (Paper IV)", "Economy, Sci-Tech & Env."],
        ["gs5", "GS-V (Paper VI)", "Assam Specific Studies"],
      ];
      strip.innerHTML = defs.map(([k, title, sub]) => {
        const topics = ALL_TOPICS.filter(t => t.paper === k);
        const done = topics.filter(t => state[t.id] && state[t.id].studied).length;
        const active = k === activeKey;
        return `<button type="button" data-apsc-paper="${k}" class="text-left p-2.5 rounded-lg border transition cursor-pointer ${active ? "bg-indigo-600 border-indigo-700 text-white shadow-sm" : "bg-slate-50 border-slate-200 text-slate-800 hover:bg-indigo-50 hover:border-indigo-300"}">
          <div class="text-xs font-extrabold">${title}</div>
          <div class="text-[10.5px] ${active ? "text-indigo-100" : "text-slate-500"} truncate">${sub}</div>
          <div class="text-[10.5px] font-bold mt-1 ${active ? "text-white" : "text-indigo-700"}">${done}/${topics.length} studied</div>
        </button>`;
      }).join("");
      strip.querySelectorAll("[data-apsc-paper]").forEach(btn => {
        btn.addEventListener("click", () => switchView(btn.getAttribute("data-apsc-paper")));
      });
    }
