// Hoisted feature functions; no initialization side effects.
function classifyPreSubTopic(subjKey, m) {
      const sub = (m.topicSub || "").toLowerCase();
      const st = (m.stem || "").toLowerCase();
      const txt = sub + " " + st;
      if (subjKey === "assam") {
        const map = { ii: "Assam History & Culture", iii: "Assam Geography & Rivers", i: "Assam Current Affairs & GK", vi: "Wildlife, Parks & Ecology", v: "Assam Economy & Schemes", iv: "Assam Polity & Governance", vii: "Science & Tech (Assam)" };
        return map[m.topic] || "Assam General Studies";
      }
      if (subjKey === "iv") {
        if (/preamble|constitution|amendment|basic structure|constitutional framework|historical background|constituent/.test(txt)) return "Constitution & Preamble";
        if (/fundamental right|dpsp|directive principle|fundamental dut/.test(txt)) return "Fundamental Rights & DPSP";
        if (/parliament|lok sabha|rajya sabha|money bill|budget|speaker|committee|bill|legislation/.test(txt)) return "Parliament";
        if (/president|prime minister|governor|chief minister|council of minister|cabinet|executive|organs of the state/.test(txt)) return "Union & State Executive";
        if (/supreme court|high court|judiciar|writ|tribunal|judicial review|collegium/.test(txt)) return "Judiciary";
        if (/federal|panchayat|municipa|local|decentral|centre.state|inter.state|73rd|74th/.test(txt)) return "Federalism & Local Government";
        if (/election commission|upsc|cag|finance commission|attorney general|statutory|niti aayog|nhrc|cvc|body|bodies/.test(txt)) return "Constitutional & Statutory Bodies";
        return "Other Polity & Governance";
      }
      if (subjKey === "v") {
        if (/bank|rbi|monetary|repo|interest|inflation|credit|financial system|sebi|stock|bond|insurance/.test(txt)) return "Banking & Financial System";
        if (/fiscal|budget|tax|gst|deficit|public finance|subsid|expenditure|revenue/.test(txt)) return "Public Finance & Fiscal Policy";
        if (/balance of payment|exchange rate|forex|export|import|wto|imf|external|fdi|trade/.test(txt)) return "External Sector & Trade";
        if (/five year|planning|niti|growth|gdp|national income|poverty|unemployment|inclusion|human dev/.test(txt)) return "Growth, Planning & Welfare";
        if (/agricult|msp|food|pds|crop|industry|msme|infrastructure|service/.test(txt)) return "Agriculture & Sectors";
        return "Other Indian Economy";
      }
      if (subjKey === "ii") {
        if (/ancient|indus|harappa|vedic|maurya|gupta|buddh|jain|sangam|chola|ashoka/.test(txt)) return "Ancient Indian History";
        if (/medieval|sultanate|mughal|maratha|bhakti|sufi|vijayanagar|akbar|aurangzeb/.test(txt)) return "Medieval Indian History";
        if (/modern|british|east india|1857|gandhi|congress|freedom|national movement|act of |governor.general|viceroy|quit india/.test(txt)) return "Modern Indian History";
        if (/art|culture|architect|temple|dance|music|paint|literature|sculpture|festival|heritage/.test(txt)) return "Indian Art & Culture";
        return "General & World History";
      }
      if (subjKey === "iii") {
        if (/monsoon|climate|wind|cyclone|ocean|current|earthquake|volcano|plate|atmosphere|physical|landform/.test(txt)) return "Physical Geography";
        if (/river|mountain|pass|plateau|soil|forest|drainage|lake|island|indian geography/.test(txt)) return "Indian Geography";
        if (/map|strait|sea|border|capital|country|continent|latitude|longitude|location/.test(txt)) return "Geography Mapping";
        if (/crop|mineral|coal|petroleum|industry|population|tribal|transport|economic geography|human/.test(txt)) return "Human & Economic Geography";
        return "General Geography";
      }
      if (subjKey === "vi") {
        if (/protected|national park|wildlife|sanctuary|biosphere|tiger|ramsar|wetland|species|iucn|endangered/.test(txt)) return "Protected Areas & Species";
        if (/pollution|degradation|acid rain|smog|e.waste|plastic|deforestation|soil/.test(txt)) return "Environmental Degradation";
        if (/act|legislation|convention|protocol|unfccc|cop|kyoto|paris|cbd|cites|epa/.test(txt)) return "Legislation & Conventions";
        if (/climate|greenhouse|carbon|ozone|global warming|net zero|solar|renewable/.test(txt)) return "Climate Change & Energy";
        return "Ecology & Biodiversity";
      }
      if (subjKey === "vii") {
        if (/physics|light|sound|wave|electric|magnet|force|motion|gravity|energy|optics|nuclear/.test(txt)) return "Physics";
        if (/chemistry|acid|base|salt|element|metal|polymer|gas|reaction|compound|periodic|isotope/.test(txt)) return "Chemistry";
        if (/biology|cell|dna|rna|vitamin|disease|virus|bacteria|hormone|enzyme|plant|blood|human/.test(txt)) return "Biology & Health";
        if (/space|isro|satellite|rocket|orbit|missil|defence|ai|quantum|computer|cyber|biotech|5g/.test(txt)) return "Space, Defence & Tech";
        return "General Science";
      }
      if (subjKey === "i") {
        if (/international|un|nato|brics|g20|asean|quad|summit|bilateral|treaty|war|global/.test(txt)) return "International Relations";
        if (/scheme|yojana|mission|ministry|portal|initiative|award|prize|nobel|padma/.test(txt)) return "Schemes, Awards & Honours";
        if (/defence|exercise|navy|army|air force|aircraft|submarine|radar|drdo/.test(txt)) return "Defence & Exercises";
        if (/index|report|ranking|sport|olympic|cricket|book|author|person|day/.test(txt)) return "Reports, Sports & GK";
        if (/agricult|crop|farm|irrigation|fertilizer/.test(txt)) return "Indian Agriculture";
        return "National Current Affairs & Misc";
      }
      return "General";
    }

function renderPrelimsProgressPanel() {
      const sWrap = document.getElementById("prelimsSubjectRows");
      const tWrap = document.getElementById("prelimsSubTopicRows");
      const titleEl = document.getElementById("prelimsTopicPanelTitle");
      if (!sWrap || !tWrap) return;
      const progressSnapshot = window.SukaphaStateAccess.getProgressSnapshot();

      sWrap.innerHTML = PRE_PANEL_SUBJECTS.map(subj => {
        const list = subj.assamOnly ? PRELIMS_MCQS.filter(m => m.assam) : PRELIMS_MCQS.filter(m => m.topic === subj.key);
        const tot = list.length || 1;
        const st = list.filter(m => progressSnapshot[m.id] && progressSnapshot[m.id].studied).length;
        const rv = list.filter(m => progressSnapshot[m.id] && progressSnapshot[m.id].revised).length;
        const sp = Math.round((st / tot) * 100);
        const rp = Math.round((rv / tot) * 100);
        const active = subj.key === selectedPrePanelKey;
        return `<button type="button" data-pre-panel-subj="${subj.key}" class="w-full text-left grid grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)] gap-3 items-center px-2.5 py-2.5 rounded-lg transition cursor-pointer ${active ? 'bg-[#e8f1ee]' : 'hover:bg-[#f6f9f8]'}">
          <span class="flex items-center justify-between gap-1 text-[12.5px] ${active ? 'font-bold text-[#1d2f30]' : 'font-medium text-[#344947]'} truncate">
            <span class="truncate">${esc(subj.label)}</span>
            ${active ? '<span class="text-[#4e7069] font-bold shrink-0">&rarr;</span>' : ''}
          </span>
          <span class="flex items-center gap-2">
            <span class="flex-1 h-1.5 rounded-full bg-[#e5ece9] overflow-hidden"><span class="block h-full rounded-full bg-[#5d7e76]" style="width:${sp}%"></span></span>
            <span class="text-[11px] font-semibold text-[#1d2f30] w-8 text-right">${sp}%</span>
          </span>
          <span class="flex items-center gap-2">
            <span class="flex-1 h-1.5 rounded-full bg-[#e5ece9] overflow-hidden"><span class="block h-full rounded-full bg-[#3f5e57]" style="width:${rp}%"></span></span>
            <span class="text-[11px] font-semibold text-[#1d2f30] w-8 text-right">${rp}%</span>
          </span>
        </button>`;
      }).join("");

      sWrap.querySelectorAll("[data-pre-panel-subj]").forEach(btn => {
        btn.addEventListener("click", () => {
          selectedPrePanelKey = btn.dataset.prePanelSubj;
          renderPrelimsProgressPanel();
        });
      });

      const activeSubj = PRE_PANEL_SUBJECTS.find(s => s.key === selectedPrePanelKey) || PRE_PANEL_SUBJECTS[0];
      if (titleEl) titleEl.textContent = `${activeSubj.label} — Topic Progress`;
      const openBtn = document.getElementById("btnOpenSelectedPreSubj");
      if (openBtn) {
        openBtn.onclick = () => {
          switchView("prelims");
          const ft = document.getElementById("preFilterTopic");
          const fa = document.getElementById("preFilterAssam");
          const fy = document.getElementById("preFilterYear");
          if (fy) fy.value = "all";
          if (ft) ft.value = activeSubj.filterTopic;
          if (fa) fa.value = activeSubj.assamOnly ? "assam" : "all";
          if (typeof prePage !== "undefined") prePage = 1;
          if (typeof renderPrelimsView === "function") renderPrelimsView();
        };
      }

      const pool = activeSubj.assamOnly ? PRELIMS_MCQS.filter(m => m.assam) : PRELIMS_MCQS.filter(m => m.topic === activeSubj.key);
      const buckets = {};
      pool.forEach(m => {
        const b = classifyPreSubTopic(activeSubj.key, m);
        if (!buckets[b]) buckets[b] = { t: 0, s: 0, r: 0 };
        buckets[b].t++;
        if (progressSnapshot[m.id] && progressSnapshot[m.id].studied) buckets[b].s++;
        if (progressSnapshot[m.id] && progressSnapshot[m.id].revised) buckets[b].r++;
      });
      const rows = Object.entries(buckets).sort((a, b) => b[1].t - a[1].t);
      tWrap.innerHTML = rows.map(([name, d]) => {
        const sp = d.t ? Math.round((d.s / d.t) * 100) : 0;
        const rp = d.t ? Math.round((d.r / d.t) * 100) : 0;
        return `<div class="grid grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1fr)] gap-3 items-center px-2.5 py-2.5">
          <span class="text-[12.5px] font-medium text-[#344947] truncate" title="${esc(name)} (${d.t} Qs)">${esc(name)}</span>
          <span class="flex items-center gap-2">
            <span class="flex-1 h-1.5 rounded-full bg-[#e5ece9] overflow-hidden"><span class="block h-full rounded-full bg-[#5d7e76]" style="width:${sp}%"></span></span>
            <span class="text-[11px] font-semibold text-[#1d2f30] w-8 text-right">${sp}%</span>
          </span>
          <span class="flex items-center gap-2">
            <span class="flex-1 h-1.5 rounded-full bg-[#e5ece9] overflow-hidden"><span class="block h-full rounded-full bg-[#3f5e57]" style="width:${rp}%"></span></span>
            <span class="text-[11px] font-semibold text-[#1d2f30] w-8 text-right">${rp}%</span>
          </span>
        </div>`;
      }).join("");
    }

function renderDashboard() {
      if (typeof updateDashboardPerfCards === "function") updateDashboardPerfCards();
      const total = window.SukaphaStateAccess.getTopicCount();
      const progressSnapshot = window.SukaphaStateAccess.getProgressSnapshot();
      const studied = ALL_TOPICS.filter(t => progressSnapshot[t.id] && progressSnapshot[t.id].studied).length;
      const revised = ALL_TOPICS.filter(t => progressSnapshot[t.id] && progressSnapshot[t.id].revised).length;
      const sPct = total ? Math.round((studied / total) * 100) : 0;
      const rPct = total ? Math.round((revised / total) * 100) : 0;

      document.getElementById("kpiStudiedPct").textContent = `${sPct}%`;
      document.getElementById("kpiStudiedCount").textContent = `${studied} / ${total}`;
      document.getElementById("kpiStudiedBar").style.width = `${sPct}%`;

      document.getElementById("kpiRevisedPct").textContent = `${rPct}%`;
      document.getElementById("kpiRevisedCount").textContent = `${revised} / ${total}`;
      document.getElementById("kpiRevisedBar").style.width = `${rPct}%`;

      const hiTopics = ALL_TOPICS.filter(t => ["very-high", "high"].includes(getPriority(t.paper, t.pyqs.length).key));
      const hiDone = hiTopics.filter(t => progressSnapshot[t.id] && progressSnapshot[t.id].studied).length;
      const hiPct = hiTopics.length ? Math.round((hiDone / hiTopics.length) * 100) : 0;
      document.getElementById("kpiHighPct").textContent = `${hiPct}%`;
      document.getElementById("kpiHighCount").textContent = `${hiDone} / ${hiTopics.length}`;

      // Live QB counts on minimalist cards
      if (typeof PRELIMS_MCQS !== "undefined") {
        const uCnt = PRELIMS_MCQS.filter(m => m.isUpsc || m.isCds || m.isCapf).length;
        const eCnt = PRELIMS_MCQS.filter(m => !m.assam).length;
        const aCnt = PRELIMS_MCQS.length;
        const elU = document.getElementById("qbCountUpsc"); if (elU) elU.textContent = uCnt.toLocaleString();
        const elE = document.getElementById("qbCountEntire"); if (elE) elE.textContent = eCnt.toLocaleString();
        const elA = document.getElementById("qbCountApsc"); if (elA) elA.textContent = aCnt.toLocaleString();
        const preS = PRELIMS_MCQS.filter(m => progressSnapshot[m.id] && progressSnapshot[m.id].studied).length;
        const preR = PRELIMS_MCQS.filter(m => progressSnapshot[m.id] && progressSnapshot[m.id].revised).length;
        const preSP = aCnt ? Math.round((preS / aCnt) * 100) : 0;
        const preRP = aCnt ? Math.round((preR / aCnt) * 100) : 0;
        const elPS = document.getElementById("dashPreStudied"); if (elPS) elPS.textContent = `${preS.toLocaleString()} / ${aCnt.toLocaleString()}`;
        const elPSP = document.getElementById("dashPreStudiedPct"); if (elPSP) elPSP.textContent = `${preSP}%`;
        const elPB = document.getElementById("dashPreBar"); if (elPB) elPB.style.width = `${preSP}%`;
        const elPR = document.getElementById("dashPreRevised"); if (elPR) elPR.textContent = `${preR.toLocaleString()} / ${aCnt.toLocaleString()}`;
        const elPRP = document.getElementById("dashPreRevisedPct"); if (elPRP) elPRP.textContent = `${preRP}%`;
        const elPRB = document.getElementById("dashPreRevBar"); if (elPRB) elPRB.style.width = `${preRP}%`;
        if (typeof renderPrelimsProgressPanel === "function") renderPrelimsProgressPanel();
      }

      // Minimalist 2x2 APSC Mains Paper Cards
      const shortLabels = { gs1: "GS I", gs2: "GS II", gs3: "GS III", gs5: "GS V" };
      document.getElementById("paperCards").innerHTML = PAPERS.map(p => {
        const pt = p.topics.length;
        const ps = p.topics.filter(t => progressSnapshot[t.id] && progressSnapshot[t.id].studied).length;
        const pr = p.topics.filter(t => progressSnapshot[t.id] && progressSnapshot[t.id].revised).length;
        const sp = pt ? Math.round((ps / pt) * 100) : 0;
        return `
          <button type="button" data-open-paper="${p.key}" class="text-left rounded-lg border border-[#e3eae7] bg-white hover:border-[#9cb2ad] p-3 transition cursor-pointer">
            <div class="flex items-center justify-between text-[12px]">
              <span class="font-bold text-[#1d2f30]">${shortLabels[p.key] || esc(p.label)}</span>
              <span class="font-medium text-[#607371]">${sp}%</span>
            </div>
            <div class="min-bar-track mt-2"><div class="min-bar-fill" style="width:${sp}%"></div></div>
            <div class="flex items-center justify-between text-[10.5px] text-[#607371] mt-1.5">
              <span>${ps}/${pt} studied</span>
              <span>${pr} revised</span>
            </div>
          </button>`;
      }).join("");

      document.querySelectorAll("[data-open-paper]").forEach(btn => {
        btn.addEventListener("click", () => switchView(btn.getAttribute("data-open-paper")));
      });

      // Minimalist 2x2 UPSC Mains Progress & Cards
      if (typeof UPSC_MAINS_PYQS !== "undefined") {
        const umTot = UPSC_MAINS_PYQS.length;
        const umS = UPSC_MAINS_PYQS.filter(q => progressSnapshot[q.id] && progressSnapshot[q.id].studied).length;
        const umR = UPSC_MAINS_PYQS.filter(q => progressSnapshot[q.id] && progressSnapshot[q.id].revised).length;
        const umSP = umTot ? Math.round((umS / umTot) * 100) : 0;
        const umRP = umTot ? Math.round((umR / umTot) * 100) : 0;
        const eSP = document.getElementById("dashUmStudiedPct"); if (eSP) eSP.textContent = `${umSP}%`;
        const eSC = document.getElementById("dashUmStudiedCount"); if (eSC) eSC.textContent = `${umS.toLocaleString()} / ${umTot.toLocaleString()}`;
        const eRP = document.getElementById("dashUmRevisedPct"); if (eRP) eRP.textContent = `${umRP}%`;
        const eRC = document.getElementById("dashUmRevisedCount"); if (eRC) eRC.textContent = `${umR.toLocaleString()} / ${umTot.toLocaleString()}`;

        const umCardsEl = document.getElementById("upscPaperCards");
        if (umCardsEl) {
          const umPapers = [
            { id: "GS-I", lbl: "GS I" },
            { id: "GS-II", lbl: "GS II" },
            { id: "GS-III", lbl: "GS III" },
            { id: "GS-IV", lbl: "GS IV" },
          ];
          umCardsEl.innerHTML = umPapers.map(up => {
            const qs = UPSC_MAINS_PYQS.filter(q => q.paper === up.id);
            const qt = qs.length;
            const qst = qs.filter(q => progressSnapshot[q.id] && progressSnapshot[q.id].studied).length;
            const qrv = qs.filter(q => progressSnapshot[q.id] && progressSnapshot[q.id].revised).length;
            const pct = qt ? Math.round((qst / qt) * 100) : 0;
            return `
              <button type="button" onclick="openUpscMainsPaper('${up.id}')" class="text-left rounded-lg border border-[#e3eae7] bg-white hover:border-[#9cb2ad] p-3 transition cursor-pointer">
                <div class="flex items-center justify-between text-[12px]">
                  <span class="font-bold text-[#1d2f30]">${up.lbl}</span>
                  <span class="font-medium text-[#607371]">${pct}%</span>
                </div>
                <div class="min-bar-track mt-2"><div class="min-bar-fill" style="width:${pct}%"></div></div>
                <div class="flex items-center justify-between text-[10.5px] text-[#607371] mt-1.5">
                  <span>${qst} studied</span>
                  <span>${qrv} revised</span>
                </div>
              </button>`;
          }).join("");
        }
      }

      // Charts
      const pLabels = PAPERS.map(p => p.key.toUpperCase().replace("GS", "GS-"));
      const dRevised = PAPERS.map(p => p.topics.filter(t => progressSnapshot[t.id] && progressSnapshot[t.id].revised).length);
      const dStudiedOnly = PAPERS.map(p => p.topics.filter(t => progressSnapshot[t.id] && progressSnapshot[t.id].studied && !progressSnapshot[t.id].revised).length);
      const dPending = PAPERS.map(p => p.topics.filter(t => !(progressSnapshot[t.id] && progressSnapshot[t.id].studied)).length);

      if (paperChart) paperChart.destroy();
      if (typeof Chart !== "undefined" && document.getElementById("chartPaperProgress")) paperChart = new Chart(document.getElementById("chartPaperProgress"), {
        type: "bar",
        data: {
          labels: pLabels,
          datasets: [
            { label: "Revised", data: dRevised, backgroundColor: "#4f46e5", borderRadius: 4 },
            { label: "Studied Only", data: dStudiedOnly, backgroundColor: "#10b981", borderRadius: 4 },
            { label: "Pending", data: dPending, backgroundColor: "#e2e8f0", borderRadius: 4 }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          scales: {
            x: { stacked: true, grid: { display: false } },
            y: { stacked: true, beginAtZero: true, ticks: { stepSize: 5 } }
          },
          plugins: { legend: { position: "bottom", labels: { boxWidth: 12, font: { size: 11 } } } }
        }
      });

      const priCounts = { "very-high": 0, "high": 0, "moderate": 0, "unasked": 0 };
      ALL_TOPICS.forEach(t => priCounts[getPriority(t.paper, t.pyqs.length).key]++);
      if (priorityChart) priorityChart.destroy();
      if (typeof Chart !== "undefined" && document.getElementById("chartPriority")) priorityChart = new Chart(document.getElementById("chartPriority"), {
        type: "doughnut",
        data: {
          labels: ["Very High", "High", "Moderate", "Unasked"],
          datasets: [{
            data: [priCounts["very-high"], priCounts["high"], priCounts["moderate"], priCounts["unasked"]],
            backgroundColor: ["#e11d48", "#f59e0b", "#0ea5e9", "#94a3b8"],
            borderWidth: 2,
            borderColor: "#ffffff"
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: "62%",
          plugins: { legend: { position: "bottom", labels: { boxWidth: 12, font: { size: 11 } } } }
        }
      });

      // Priority Queue
      const queue = ALL_TOPICS
        .filter(t => !(progressSnapshot[t.id] && progressSnapshot[t.id].studied))
        .sort((a, b) => b.pyqs.length - a.pyqs.length)
        .slice(0, 6);
      const qEl = document.getElementById("priorityQueue");
      if (queue.length === 0) {
        qEl.innerHTML = `<div class="py-6 text-center text-sm font-semibold text-emerald-700">All 92 topics marked Studied! Focus on your Revised column now.</div>`;
      } else {
        qEl.innerHTML = queue.map(t => {
          const p = getPriority(t.paper, t.pyqs.length);
          return `
            <div class="py-2.5 flex items-center justify-between gap-3">
              <div class="min-w-0">
                <div class="flex items-center gap-1.5 mb-0.5">
                  <span class="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">${esc(t.paper.toUpperCase().replace("GS","GS-"))}</span>
                  <span class="text-[10px] font-bold px-1.5 py-0.5 rounded-full border ${p.cls}">${p.label} · ${t.pyqs.length} Qs</span>
                </div>
                <div class="text-xs font-semibold text-slate-800 truncate">${esc(t.num)}. ${esc(t.title)}</div>
              </div>
              <button type="button" data-quick-study="${t.id}" class="shrink-0 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200">Mark Studied</button>
            </div>`;
        }).join("");
        qEl.querySelectorAll("[data-quick-study]").forEach(btn => {
          btn.addEventListener("click", () => {
            const id = btn.getAttribute("data-quick-study");
            if (!state[id]) state[id] = { studied: false, revised: false, note: "" };
            state[id].studied = true;
            saveState();
            updateOverallBadge();
            renderDashboard();
            showToast("Topic marked as Studied.");
          });
        });
      }

      // Cross-Paper Themes preview
      const _dtp = document.getElementById("dashThemePreview"); if (_dtp) _dtp.innerHTML = THEMES.slice(0, 6).map(th => {
        const hitCount = ALL_TOPICS.filter(t => TOPIC_THEMES_MAP[t.id].some(x => x.id === th.id)).length;
        return `
          <button type="button" data-open-theme="${th.id}" class="w-full text-left flex items-center justify-between px-3 py-2 rounded-lg border ${th.color} hover:opacity-90 transition cursor-pointer">
            <span class="text-xs font-bold">${esc(th.name)}</span>
            <span class="text-[10px] font-bold px-1.5 py-0.5 rounded bg-white/80">${hitCount} topics</span>
          </button>`;
      }).join("");
      document.querySelectorAll("[data-open-theme]").forEach(btn => {
        btn.addEventListener("click", () => {
          activeThemeId = btn.getAttribute("data-open-theme");
          switchView("themes");
        });
      });

      const preS = PRELIMS_MCQS.filter(m => progressSnapshot[m.id] && progressSnapshot[m.id].studied).length;
      const preR = PRELIMS_MCQS.filter(m => progressSnapshot[m.id] && progressSnapshot[m.id].revised).length;
      const elPS = document.getElementById("dashPreStudied");
      const elPR = document.getElementById("dashPreRevised");
      const elPB = document.getElementById("dashPreBar");
      if (elPS) elPS.textContent = `${preS.toLocaleString()} / ${PRELIMS_MCQS.length.toLocaleString()}`;
      if (elPR) elPR.textContent = `${preR.toLocaleString()} / ${PRELIMS_MCQS.length.toLocaleString()}`;
      if (elPB) elPB.style.width = `${Math.round((preS / PRELIMS_MCQS.length) * 100)}%`;

      updateOverallBadge();
    }

function populateSectionFilter(paperKey) {
      const p = PAPERS.find(x => x.key === paperKey);
      const sel = document.getElementById("paperFilterSection");
      sel.innerHTML = `<option value="all">All Sections</option>` + p.sections.map(s => `<option value="${esc(s.id)}">${esc(s.short)}</option>`).join("");
    }

function renderPaperView(paperKey) {
      const p = PAPERS.find(x => x.key === paperKey);
      document.getElementById("paperViewBadge").textContent = p.label;
      document.getElementById("paperViewTitle").textContent = p.short + " Syllabus & PYQ Checklist";
      document.getElementById("paperViewSubtitle").textContent = p.subtitle;

      const progressSnapshot = window.SukaphaStateAccess.getProgressSnapshot();
      const sCount = p.topics.filter(t => progressSnapshot[t.id] && progressSnapshot[t.id].studied).length;
      const rCount = p.topics.filter(t => progressSnapshot[t.id] && progressSnapshot[t.id].revised).length;
      document.getElementById("paperStudiedStat").textContent = `${sCount}/${p.topics.length}`;
      document.getElementById("paperRevisedStat").textContent = `${rCount}/${p.topics.length}`;

      const q = document.getElementById("paperSearch").value.trim().toLowerCase();
      const fSec = document.getElementById("paperFilterSection").value;
      const fPri = document.getElementById("paperFilterPriority").value;
      const fYr = document.getElementById("paperFilterYear").value;
      const fSt = document.getElementById("paperFilterStatus").value;

      const filtered = p.topics.filter(t => {
        if (fSec !== "all" && t.section !== fSec) return false;
        if (fPri !== "all" && getPriority(p.key, t.pyqs.length).key !== fPri) return false;
        if (fYr !== "all" && !t.pyqs.some(x => String(x.year) === fYr)) return false;
        const st = progressSnapshot[t.id] || {};
        if (fSt === "pending" && st.studied) return false;
        if (fSt === "studied" && !st.studied) return false;
        if (fSt === "revised" && !st.revised) return false;
        if (fSt === "studied-not-revised" && !(st.studied && !st.revised)) return false;
        if (q) {
          const hit = t.title.toLowerCase().includes(q) || t.num.toLowerCase().includes(q) || t.pyqs.some(x => x.text.toLowerCase().includes(q) || String(x.year).includes(q));
          if (!hit) return false;
        }
        return true;
      });

      const shownQs = filtered.reduce((acc, t) => acc + (fYr === "all" ? t.pyqs.length : t.pyqs.filter(x => String(x.year) === fYr).length), 0);
      document.getElementById("paperResultCount").textContent = `Showing ${filtered.length} of ${p.topics.length} topics (${shownQs} PYQs matched)`;

      const tbody = document.getElementById("paperTableBody");
      const empty = document.getElementById("paperEmpty");
      if (filtered.length === 0) {
        tbody.innerHTML = "";
        empty.classList.remove("hidden");
        return;
      }
      empty.classList.add("hidden");

      const secMap = Object.fromEntries(p.sections.map(s => [s.id, s]));
      let lastSec = null;
      const rows = [];

      filtered.forEach(t => {
        if (t.section !== lastSec) {
          lastSec = t.section;
          rows.push(`<tr class="bg-slate-200 text-slate-900"><td colspan="5" class="py-2 px-4 text-xs font-extrabold uppercase tracking-wide">${esc(secMap[lastSec].name)}</td></tr>`);
        }
        const st = progressSnapshot[t.id] || { studied: false, revised: false, note: "" };
        const pInfo = getPriority(p.key, t.pyqs.length);
        const yrs = [...new Set(t.pyqs.map(x => x.year))].sort((a, b) => b - a);
        const pyqsShow = fYr === "all" ? t.pyqs : t.pyqs.filter(x => String(x.year) === fYr);
        const yearDots = ALL_YEARS.map(yr => {
          const hit = yrs.includes(yr);
          return `<span class="inline-flex flex-col items-center gap-0.5"><span class="w-2 h-2 rounded-full ${hit ? "bg-indigo-600" : "bg-slate-200"}"></span><span class="text-[9px] font-semibold ${hit ? "text-slate-700" : "text-slate-400"}">'${String(yr).slice(2)}</span></span>`;
        }).join("");

        const themeChips = (TOPIC_THEMES_MAP[t.id] || []).slice(0, 3).map(th =>
          `<button type="button" data-chip-theme="${th.id}" class="text-[9.5px] font-semibold px-1.5 py-0.5 rounded border ${th.color} hover:opacity-80">${esc(th.name)}</button>`
        ).join("");

        const pyqHtml = pyqsShow.length === 0
          ? `<div class="text-xs italic text-slate-400">No direct PYQ in 2020–2025. Keep covered as a potential upcoming topic.</div>`
          : `<ul class="space-y-2">${pyqsShow.map(x => `
              <li class="text-xs leading-relaxed text-slate-800 border-b border-dashed border-slate-200 pb-1.5 last:border-b-0 last:pb-0">
                <span class="inline-block px-1.5 py-0.5 mr-1 rounded border text-[10px] font-bold ${getYearPill(x.year)}">${x.year} ${esc(x.qno)} · ${esc(x.marks)}</span>
                ${formatPreStem(x)}
              </li>`).join("")}</ul>`;

        const rowBg = st.revised ? "row-revised" : (st.studied ? "row-studied" : "bg-white hover:bg-slate-50");
        const noteOpen = openNoteIds.has(t.id);

        rows.push(`
          <tr class="${rowBg} align-top transition-colors">
            <td class="py-3 px-4 border-r border-slate-200">
              <div class="text-[12.5px] font-bold text-slate-900 leading-snug"><span class="text-slate-400 mr-1">${esc(t.num)}.</span>${esc(t.title)}</div>
              <div class="flex flex-wrap gap-1 mt-2">${themeChips}</div>
              <button type="button" data-toggle-note="${t.id}" class="no-print mt-2 inline-flex items-center gap-1 text-[10.5px] font-semibold ${st.note ? "text-indigo-700" : "text-slate-400 hover:text-slate-700"}">
                ${st.note ? "✎ Edit note" : "+ Add note"}
              </button>
              ${noteOpen ? `<div class="mt-1.5 no-print"><textarea data-note-input="${t.id}" rows="3" placeholder="Write key facts, committees, examples, or book refs..." class="w-full text-xs p-2 border border-indigo-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-400">${esc(st.note || "")}</textarea></div>` : (st.note ? `<div class="mt-1 text-[11px] bg-amber-50/70 border border-amber-200 rounded p-1.5 text-slate-700">${esc(st.note)}</div>` : "")}
            </td>
            <td class="py-3 px-3 border-r border-slate-200 text-center">
              <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-bold ${pInfo.cls}"><span class="w-1.5 h-1.5 rounded-full ${pInfo.dot}"></span>${pInfo.label}</span>
              <div class="text-xs font-extrabold text-slate-900 mt-1.5">${t.pyqs.length} ${t.pyqs.length === 1 ? "Q" : "Qs"}</div>
              <div class="text-[10px] text-slate-500">${yrs.length}/5 yrs</div>
              <div class="flex justify-center gap-1 mt-2">${yearDots}</div>
            </td>
            <td class="py-3 px-4 border-r border-slate-200">${pyqHtml}</td>
            <td class="py-3 px-2 border-r border-slate-200 text-center">
              <label class="inline-flex flex-col items-center gap-1 cursor-pointer py-1">
                <input type="checkbox" class="cb-custom cb-studied" data-cb-id="${t.id}" data-cb-field="studied" ${st.studied ? "checked" : ""} />
                <span class="text-[10px] font-semibold ${st.studied ? "text-emerald-700" : "text-slate-400"}">${st.studied ? "Done" : "Tick"}</span>
              </label>
            </td>
            <td class="py-3 px-2 text-center">
              <label class="inline-flex flex-col items-center gap-1 cursor-pointer py-1">
                <input type="checkbox" class="cb-custom cb-revised" data-cb-id="${t.id}" data-cb-field="revised" ${st.revised ? "checked" : ""} />
                <span class="text-[10px] font-semibold ${st.revised ? "text-indigo-700" : "text-slate-400"}">${st.revised ? "Done" : "Tick"}</span>
              </label>
            </td>
          </tr>`);
      });

      tbody.innerHTML = rows.join("");

      tbody.querySelectorAll("[data-cb-id]").forEach(cb => {
        cb.addEventListener("change", (e) => {
          const id = e.target.getAttribute("data-cb-id");
          const field = e.target.getAttribute("data-cb-field");
          if (!state[id]) state[id] = { studied: false, revised: false, note: "" };
          state[id][field] = e.target.checked;
          if (field === "revised" && e.target.checked) state[id].studied = true;
          saveState();
          updateOverallBadge();
          renderPaperView(paperKey);
        });
      });

      tbody.querySelectorAll("[data-toggle-note]").forEach(btn => {
        btn.addEventListener("click", () => {
          const id = btn.getAttribute("data-toggle-note");
          if (openNoteIds.has(id)) openNoteIds.delete(id); else openNoteIds.add(id);
          renderPaperView(paperKey);
        });
      });

      tbody.querySelectorAll("[data-note-input]").forEach(ta => {
        ta.addEventListener("input", (e) => {
          const id = e.target.getAttribute("data-note-input");
          if (!state[id]) state[id] = { studied: false, revised: false, note: "" };
          state[id].note = e.target.value;
          saveState();
        });
      });

      tbody.querySelectorAll("[data-chip-theme]").forEach(btn => {
        btn.addEventListener("click", () => {
          activeThemeId = btn.getAttribute("data-chip-theme");
          switchView("themes");
        });
      });
    }

function renderGlobalPyqs() {
      const q = document.getElementById("globalSearch").value.trim().toLowerCase();
      const fp = document.getElementById("globalPaper").value;
      const fy = document.getElementById("globalYear").value;
      const fm = document.getElementById("globalMarks").value;

      const list = ALL_PYQS.filter(item => {
        if (fp !== "all" && item.paper !== fp) return false;
        if (fy !== "all" && String(item.year) !== fy) return false;
        if (fm !== "all" && item.marks !== fm) return false;
        if (q && !(item.text.toLowerCase().includes(q) || item.topicTitle.toLowerCase().includes(q) || String(item.year).includes(q))) return false;
        return true;
      });

      document.getElementById("globalCount").textContent = `Showing ${list.length} of ${ALL_PYQS.length} verbatim questions`;
      const container = document.getElementById("globalList");
      if (list.length === 0) {
        container.innerHTML = `<div class="bg-white rounded-xl border border-slate-200 py-10 text-center text-sm text-slate-500">No PYQs matched your search.</div>`;
        return;
      }

      container.innerHTML = list.slice(0, 150).map(item => `
        <div class="bg-white rounded-xl border border-slate-200 p-3.5 shadow-sm">
          <div class="flex flex-wrap items-center justify-between gap-2 mb-1.5">
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-900 text-white">${esc(item.paperLabel)}</span>
              <span class="text-[10px] font-bold px-1.5 py-0.5 rounded border ${getYearPill(item.year)}">${item.year} ${esc(item.qno)}</span>
              <span class="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">${esc(item.marks)}</span>
            </div>
            <button type="button" data-jump-paper="${item.paper}" class="text-[11px] font-semibold text-indigo-600 hover:text-indigo-800">Open in ${esc(item.paper === "prelims" ? "Prelims GS-I" : item.paper.toUpperCase().replace("GS","GS-"))} →</button>
          </div>
          <div class="text-[13px] text-slate-900 leading-relaxed">${formatPreStem(item)}</div>
          ${item.marks === "MCQ" && item.options && !qIsQuarantined(item) ? `
            <div class="mt-2 space-y-1 pl-2 border-l-2 border-slate-200">
              ${["A","B","C","D"].map(L => `<div class="text-xs px-2 py-0.5 rounded text-slate-600"><strong>${L}.</strong> ${qFormatOption(item.options[L])}</div>`).join("")}
            </div>` : ""}
          <div class="text-[11px] text-slate-500 mt-1.5">Topic ${esc(item.topicNum)}: ${esc(item.topicTitle)}</div>
        </div>`).join("") + (list.length > 150 ? `<div class="text-center text-xs text-slate-500 py-3">Showing first 150 results — narrow your search to view specific questions.</div>` : "");

      container.querySelectorAll("[data-jump-paper]").forEach(b => b.addEventListener("click", () => switchView(b.getAttribute("data-jump-paper"))));
    }

function renderThemesView() {
      document.getElementById("themePills").innerHTML = THEMES.map(th => {
        const active = th.id === activeThemeId;
        const count = ALL_TOPICS.filter(t => TOPIC_THEMES_MAP[t.id].some(x => x.id === th.id)).length;
        return `<button type="button" data-sel-theme="${th.id}" class="px-3 py-1.5 rounded-full text-xs font-bold border transition ${active ? "bg-indigo-600 text-white border-indigo-600" : th.color}">${esc(th.name)} (${count})</button>`;
      }).join("");

      document.querySelectorAll("[data-sel-theme]").forEach(b => {
        b.addEventListener("click", () => { activeThemeId = b.getAttribute("data-sel-theme"); renderThemesView(); });
      });

      const th = THEMES.find(x => x.id === activeThemeId) || THEMES[0];
      const progressSnapshot = window.SukaphaStateAccess.getProgressSnapshot();
      const matchedTopics = ALL_TOPICS.filter(t => TOPIC_THEMES_MAP[t.id].some(x => x.id === th.id));

      document.getElementById("themeDetail").innerHTML = `
        <div class="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <h3 class="text-base font-extrabold text-slate-900">${esc(th.name)}</h3>
          <p class="text-xs text-slate-600 mt-0.5">${esc(th.desc)}</p>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          ${PAPERS.map(p => {
            const pTopics = matchedTopics.filter(t => t.paper === p.key);
            if (!pTopics.length) return "";
            return `
              <div class="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
                <div class="flex items-center justify-between mb-2.5 pb-2 border-b border-slate-100">
                  <span class="text-xs font-extrabold text-slate-900">${esc(p.label)}</span>
                  <button type="button" data-theme-jump="${p.key}" class="text-[11px] font-semibold text-indigo-600 hover:underline">Open full paper →</button>
                </div>
                <div class="space-y-3">
                  ${pTopics.map(t => {
                    const relQs = t.pyqs.filter(q => th.keywords.some(kw => q.text.toLowerCase().includes(kw)));
                    const showQs = relQs.length ? relQs : t.pyqs.slice(0, 2);
                    const st = progressSnapshot[t.id] || {};
                    return `
                      <div class="border-l-2 ${st.studied ? "border-emerald-500" : "border-slate-300"} pl-2.5">
                        <div class="flex items-center justify-between gap-2">
                          <div class="text-xs font-bold text-slate-900">${esc(t.num)}. ${esc(t.title)}</div>
                          <span class="text-[10px] font-bold shrink-0 ${st.studied ? "text-emerald-700" : "text-slate-400"}">${st.revised ? "Revised" : (st.studied ? "Studied" : "Pending")}</span>
                        </div>
                        <ul class="mt-1.5 space-y-1">
                          ${showQs.slice(0, 4).map(q => `<li class="text-[11.5px] text-slate-700 leading-snug"><span class="font-bold text-slate-900">${q.year} ${esc(q.qno)}:</span> ${formatPreStem(q)}</li>`).join("")}
                        </ul>
                      </div>`;
                  }).join("")}
                </div>
              </div>`;
          }).join("")}
        </div>`;

      document.querySelectorAll("[data-theme-jump]").forEach(b => b.addEventListener("click", () => switchView(b.getAttribute("data-theme-jump"))));
    }
