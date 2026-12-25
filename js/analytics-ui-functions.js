// Hoisted feature functions; no initialization side effects.
function getQbScopeMatch(m, qb) {
      if (qb === "upsc_qb") return (m.examGroup === "upsc" || m.examGroup === "cds" || m.examGroup === "capf" || m.examGroup === "nda" || m.isUpsc || m.isCds || m.isCapf || m.isNda);
      if (qb === "entire_qb") return !m.assam;
      return true; // "all_qb" / "apsc_qb": All sources incl. Assam & NDA
    }

function getYearRangeBounds(yrRange) {
      if (!yrRange || yrRange === "all") return null;
      if (yrRange.includes("-")) {
        const [a, b] = yrRange.split("-").map(Number);
        return [a, b];
      }
      const n = Number(yrRange);
      return Number.isFinite(n) ? [n, n] : null;
    }

function getScopeLabel(scope) {
      const qbMap = { all_qb: "Entire QB", apsc_qb: "APSC QB", upsc_qb: "UPSC QB" };
      let exLbl = "All exam sources";
      if (scope.examSource === "group:upsc") exLbl = "UPSC CSE";
      else if (scope.examSource === "group:cds") exLbl = "UPSC CDSE";
      else if (scope.examSource === "group:capf") exLbl = "UPSC CAPF";
      else if (scope.examSource === "group:nda") exLbl = "UPSC NDA GAT";
      else if (scope.examSource === "group:cce") exLbl = "APSC CCE";
      else if (scope.examSource === "group:allied") exLbl = "APSC Allied";
      else if (scope.examSource && scope.examSource.startsWith("exam:")) exLbl = scope.examSource.slice(5);
      const yrLbl = (!scope.yearRange || scope.yearRange === "all") ? "All years" : scope.yearRange;
      return `${qbMap[scope.qb] || "Entire QB"} · ${exLbl} · ${yrLbl}`;
    }

function classifyFrequency(pct, eligiblePaperCount, isUnclassified) {
      if (isUnclassified || eligiblePaperCount < 10) return "insufficient";
      if (pct >= 25) return "very-frequent";
      if (pct >= 10) return "frequent";
      if (pct >= 5) return "occasional";
      return "rare";
    }

function computeFrequencyStats(scope) {
      const s = {
        qb: scope?.qb || "all_qb",
        examSource: scope?.examSource || "all",
        yearRange: scope?.yearRange || "all",
      };
      const cacheKey = `${s.qb}|${s.examSource}|${s.yearRange}`;
      if (_freqCache.has(cacheKey)) return _freqCache.get(cacheKey);

      const bounds = getYearRangeBounds(s.yearRange);
      const eligiblePapers = new Set();
      const eligibleQuestions = [];
      const subjectCounts = { all: 0, i: 0, ii: 0, iii: 0, iv: 0, v: 0, vi: 0, vii: 0 };

      // Aggregators (using Sets of canonical paperKey -> ZERO double-counting!)
      const topicMap = new Map(); // key: `${subj}|${stdTopic}`
      const microMap = new Map(); // key: `${subj}|${stdTopic}|${microtopic}`

      for (let idx = 0; idx < PRELIMS_MCQS.length; idx++) {
        const m = PRELIMS_MCQS[idx];
        if (!getQbScopeMatch(m, s.qb)) continue;
        if (s.examSource && s.examSource !== "all") {
          if (s.examSource === "group:upsc" && m.examGroup !== "upsc") continue;
          else if (s.examSource === "group:cds" && m.examGroup !== "cds") continue;
          else if (s.examSource === "group:capf" && m.examGroup !== "capf") continue;
          else if (s.examSource === "group:cce" && m.examGroup !== "cce") continue;
          else if (s.examSource === "group:allied" && m.examGroup !== "allied") continue;
          else if (s.examSource.startsWith("exam:") && m.exam !== s.examSource.slice(5)) continue;
        }
        const yrNum = parseInt(m.year, 10);
        if (bounds) {
          if (!Number.isFinite(yrNum) || yrNum < bounds[0] || yrNum > bounds[1]) continue;
        }

        const pKey = m.paperKey || m.exam;
        eligiblePapers.add(pKey);
        eligibleQuestions.push(m);
        subjectCounts.all++;
        if (subjectCounts[m.topic] !== undefined) subjectCounts[m.topic]++;

        const stdTopic = m.stdTopic || "General";
        const micro = m.microtopic || "Unclassified";
        const isUncl = Boolean(m.isUnclassified || stdTopic === "Unclassified" || micro === "Unclassified / Metadata");

        const tKey = `${m.topic}|${stdTopic}`;
        if (!topicMap.has(tKey)) {
          topicMap.set(tKey, {
            key: tKey, subject: m.topic, stdTopic, isUnclassified: isUncl,
            qCount: 0, papers: new Set(), lastYear: 0, micros: new Set(),
          });
        }
        const tRec = topicMap.get(tKey);
        tRec.qCount++;
        tRec.papers.add(pKey);
        if (Number.isFinite(yrNum) && yrNum > tRec.lastYear) tRec.lastYear = yrNum;
        tRec.micros.add(`${m.topic}|${stdTopic}|${micro}`);

        const mKey = `${m.topic}|${stdTopic}|${micro}`;
        if (!microMap.has(mKey)) {
          microMap.set(mKey, {
            key: mKey, subject: m.topic, stdTopic, microtopic: micro, isUnclassified: isUncl,
            qCount: 0, papers: new Set(), lastYear: 0,
          });
        }
        const mRec = microMap.get(mKey);
        mRec.qCount++;
        mRec.papers.add(pKey);
        if (Number.isFinite(yrNum) && yrNum > mRec.lastYear) mRec.lastYear = yrNum;
      }

      const totalPapers = eligiblePapers.size;
      const microStats = {};
      microMap.forEach((rec, key) => {
        const paperCount = rec.papers.size;
        const pct = totalPapers > 0 ? (paperCount / totalPapers) * 100 : 0;
        const band = classifyFrequency(pct, totalPapers, rec.isUnclassified);
        microStats[key] = {
          key, subject: rec.subject, stdTopic: rec.stdTopic, microtopic: rec.microtopic,
          qCount: rec.qCount, paperCount, totalPapers, pct,
          lastYear: rec.lastYear || "—", band, isUnclassified: rec.isUnclassified,
        };
      });

      const topicStats = {};
      topicMap.forEach((rec, key) => {
        const paperCount = rec.papers.size;
        const pct = totalPapers > 0 ? (paperCount / totalPapers) * 100 : 0;
        const band = classifyFrequency(pct, totalPapers, rec.isUnclassified);
        const childMicros = Array.from(rec.micros).map(mk => microStats[mk]).filter(Boolean);
        childMicros.sort((a, b) => (b.pct - a.pct) || (b.qCount - a.qCount) || a.microtopic.localeCompare(b.microtopic));
        topicStats[key] = {
          key, subject: rec.subject, stdTopic: rec.stdTopic,
          qCount: rec.qCount, paperCount, totalPapers, pct,
          lastYear: rec.lastYear || "—", band, isUnclassified: rec.isUnclassified,
          micros: childMicros,
        };
      });

      const result = {
        scope: s,
        scopeLabel: getScopeLabel(s),
        totalQuestions: eligibleQuestions.length,
        totalPapers,
        subjectCounts,
        topicStats,
        microStats,
        insufficientScope: totalPapers < 10,
      };
      _freqCache.set(cacheKey, result);
      return result;
    }

function getActivePrelimsFreqScope() {
      const qbEl = document.getElementById("preQbSelect");
      const exEl = document.getElementById("preFilterYear");
      const yrEl = document.getElementById("preFilterExamYear");
      const qb = qbEl ? qbEl.value : "all_qb";
      const ex = exEl ? exEl.value : "all";
      const yr = yrEl ? yrEl.value : "all";
      return { qb: (qb === "apsc_qb" || qb === "upsc_qb" || qb === "all_qb") ? qb : "all_qb", examSource: ex || "all", yearRange: yr || "all" };
    }

function getQuestionFreqStat(m, statsObj) {
      const stats = statsObj || computeFrequencyStats(getActivePrelimsFreqScope());
      const stdTopic = m.stdTopic || "General";
      const micro = m.microtopic || "Unclassified";
      const mk = `${m.topic}|${stdTopic}|${micro}`;
      return stats.microStats[mk] || {
        key: mk, subject: m.topic, stdTopic, microtopic: micro,
        qCount: 0, paperCount: 0, totalPapers: stats.totalPapers, pct: 0,
        lastYear: "—", band: "insufficient", isUnclassified: true,
      };
    }

function getFreqIndicatorHtml(m) {
      const stats = computeFrequencyStats(getActivePrelimsFreqScope());
      const fs = getQuestionFreqStat(m, stats);
      const meta = QA_FREQ_META[fs.band] || QA_FREQ_META.insufficient;
      const pctText = fs.band === "insufficient" ? (m.isUnclassified ? "Unclassified" : "Insufficient data") : `${fs.pct.toFixed(1)}%`;
      const payload = esc(JSON.stringify({
        band: fs.band,
        label: meta.label,
        stdTopic: fs.stdTopic,
        microtopic: fs.microtopic,
        qCount: fs.qCount,
        paperCount: fs.paperCount,
        totalPapers: stats.totalPapers,
        pctText,
        scopeLabel: stats.scopeLabel,
        insufficient: fs.band === "insufficient",
        uncl: Boolean(m.isUnclassified),
      }));
      return `<button type="button" class="fq-chip ${meta.cls}" data-fq-tip="${payload}" aria-label="${esc(meta.label)} frequency for ${esc(fs.microtopic)}"><span class="fq-dot"></span><span>${esc(meta.shortLabel)}</span></button>`;
    }

function ensureFqTooltip() {
      if (_fqTipEl) return _fqTipEl;
      _fqTipEl = document.createElement("div");
      _fqTipEl.id = "fqGlobalTooltip";
      _fqTipEl.className = "fq-tooltip hidden";
      document.body.appendChild(_fqTipEl);
      return _fqTipEl;
    }

function showFqTooltip(btn) {
      let data;
      try { data = JSON.parse(btn.getAttribute("data-fq-tip") || "{}"); } catch (e) { return; }
      const meta = QA_FREQ_META[data.band] || QA_FREQ_META.insufficient;
      const el = ensureFqTooltip();
      el.className = `fq-tooltip ${meta.cls}`;
      const bodyLine = data.uncl
        ? `Unclassified / metadata item — excluded from ratings`
        : (data.insufficient
            ? `Appeared in ${data.paperCount} of ${data.totalPapers} papers (&lt;10 papers in scope)`
            : `Appeared in ${data.paperCount} of ${data.totalPapers} papers (${data.pctText})`);
      el.innerHTML = `
        <div class="fq-tooltip-head"><span class="fq-dot"></span><span>${esc(data.label)}</span></div>
        <div class="fq-tooltip-title">${esc(data.microtopic)} — ${data.qCount} PYQs</div>
        <div class="fq-tooltip-meta">Topic: ${esc(data.stdTopic)}</div>
        <div class="fq-tooltip-meta">${bodyLine}</div>
        <div class="fq-tooltip-scope">${esc(data.scopeLabel)}</div>
      `;
      el.style.display = "block";
      const r = btn.getBoundingClientRect();
      const tw = 270;
      let left = r.right - tw;
      if (left < 10) left = 10;
      if (left + tw > window.innerWidth - 10) left = window.innerWidth - tw - 10;
      let top = r.bottom + 8;
      if (top + 130 > window.innerHeight) top = Math.max(10, r.top - 120);
      el.style.left = `${left}px`;
      el.style.top = `${top}px`;
    }

function hideFqTooltip() {
      if (_fqTipEl) _fqTipEl.style.display = "none";
    }

function renderQuestionAnalyticsView() {
      const stats = computeFrequencyStats({
        qb: qaState.qb,
        examSource: qaState.examSource,
        yearRange: qaState.yearRange,
      });

      // Sync filter dropdowns
      const qbEl = document.getElementById("qaQbSelect");
      const exEl = document.getElementById("qaExamSource");
      const yrEl = document.getElementById("qaYearRange");
      const fqEl = document.getElementById("qaFreqFilter");
      if (qbEl) qbEl.value = qaState.qb;
      if (exEl) exEl.value = qaState.examSource;
      if (yrEl) yrEl.value = qaState.yearRange;
      if (fqEl) fqEl.value = qaState.freqFilter;

      document.getElementById("btnQaModeHierarchy")?.classList.toggle("is-active", qaState.mode === "hierarchy");
      document.getElementById("btnQaModeMicro")?.classList.toggle("is-active", qaState.mode === "microtopics");

      const sumEl = document.getElementById("qaScopeSummary");
      if (sumEl) sumEl.textContent = `${stats.totalQuestions.toLocaleString()} questions · ${stats.totalPapers} papers`;

      const insBanner = document.getElementById("qaInsufficientBanner");
      if (insBanner) insBanner.classList.toggle("hidden", !stats.insufficientScope);

      // Render left Subjects sidebar
      const sbEl = document.getElementById("qaSidebarSubjects");
      if (sbEl) {
        const items = [{ key: "all", label: "All subjects", cnt: stats.subjectCounts.all }];
        ["i", "ii", "iii", "iv", "v", "vi", "vii"].forEach(k => {
          items.push({ key: k, label: QA_SUBJECT_LABELS[k], cnt: stats.subjectCounts[k] || 0 });
        });
        sbEl.innerHTML = items.map(it => {
          const active = qaState.subject === it.key;
          return `<button type="button" data-qa-subj="${it.key}" class="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-[12.5px] cursor-pointer transition ${active ? "bg-[#e7f0ed] text-[#1d2f30] font-bold" : "text-[#425856] hover:bg-[#f4f7f6] font-medium"}">
            <span class="truncate text-left">${esc(it.label)}</span>
            <span class="text-[11.5px] ${active ? "text-[#35554e] font-bold" : "text-[#7a8d8a]"}">${it.cnt.toLocaleString()}</span>
          </button>`;
        }).join("");
        sbEl.querySelectorAll("[data-qa-subj]").forEach(btn => {
          btn.addEventListener("click", () => {
            qaState.subject = btn.getAttribute("data-qa-subj");
            renderQuestionAnalyticsView();
          });
        });
      }

      const subjTitle = qaState.subject === "all" ? "All Subjects" : (QA_SUBJECT_LABELS[qaState.subject] || "Subject");
      const subjCount = qaState.subject === "all" ? stats.subjectCounts.all : (stats.subjectCounts[qaState.subject] || 0);
      document.getElementById("qaTableTitle").textContent = `${subjTitle} — Topic frequency`;
      document.getElementById("qaTableSubtitle").textContent = `${subjCount.toLocaleString()} questions · ${stats.totalPapers} eligible papers`;
      document.getElementById("qaSortNote").textContent = qaState.mode === "hierarchy"
        ? "Sort: most frequent first within topic"
        : "Sort: all microtopics ranked by frequency";

      const tbody = document.getElementById("qaTableBody");
      if (!tbody) return;

      const matchFreq = band => (qaState.freqFilter === "all" || band === qaState.freqFilter);

      if (qaState.mode === "hierarchy") {
        const topics = Object.values(stats.topicStats).filter(t => qaState.subject === "all" || t.subject === qaState.subject);
        topics.sort((a, b) => (b.pct - a.pct) || (b.qCount - a.qCount) || a.stdTopic.localeCompare(b.stdTopic));

        const rows = [];
        topics.forEach(t => {
          const matchingMicros = t.micros.filter(m => matchFreq(m.band));
          if (qaState.freqFilter !== "all" && !matchFreq(t.band) && !matchingMicros.length) return;
          const isOpen = qaState.expandedTopics.has(t.key) || qaState.expandedTopics.has(t.stdTopic) || qaState.freqFilter !== "all";
          const tMeta = QA_FREQ_META[t.band] || QA_FREQ_META.insufficient;
          const tPctHtml = t.band === "insufficient"
            ? `<span class="inline-flex items-center gap-1.5 text-[12px] font-semibold" style="color:var(--fq-color)"><span class="fq-dot"></span>Insuff. data</span>`
            : `<span class="inline-flex items-center gap-1.5 text-[12.5px] font-bold" style="color:var(--fq-color)"><span class="fq-dot"></span>${t.pct.toFixed(1)}%</span>`;

          rows.push(`<tr class="qa-topic-row ${tMeta.cls}" data-qa-toggle-topic="${esc(t.key)}">
            <td>
              <span class="inline-block w-4 text-[#5b716e] font-normal">${isOpen ? "▾" : "▸"}</span>
              <span>${esc(t.stdTopic)}</span>
              ${qaState.subject === "all" ? `<span class="ml-2 text-[10.5px] font-medium text-[#6f8380]">(${esc(QA_SUBJECT_LABELS[t.subject] || t.subject)})</span>` : ""}
            </td>
            <td class="font-bold">${t.qCount}</td>
            <td class="text-[#566a68] font-medium">${t.paperCount} / ${stats.totalPapers}</td>
            <td>${tPctHtml}</td>
            <td class="text-[#566a68] font-medium">${t.lastYear}</td>
            <td style="text-align:right;"><button type="button" class="qa-practise-btn" data-qa-prac-subj="${esc(t.subject)}" data-qa-prac-topic="${esc(t.stdTopic)}">Practise</button></td>
          </tr>`);

          if (isOpen) {
            const listToShow = qaState.freqFilter === "all" ? t.micros : matchingMicros;
            listToShow.forEach(mc => {
              const mMeta = QA_FREQ_META[mc.band] || QA_FREQ_META.insufficient;
              const mPctHtml = mc.band === "insufficient"
                ? `<span class="inline-flex items-center gap-1.5 text-[11.5px] font-semibold" style="color:var(--fq-color)"><span class="fq-dot"></span>Insuff. data</span>`
                : `<span class="inline-flex items-center gap-1.5 text-[12px] font-bold" style="color:var(--fq-color)"><span class="fq-dot"></span>${mc.pct.toFixed(1)}%</span>`;
              rows.push(`<tr class="qa-micro-row ${mMeta.cls}">
                <td><span class="qa-tree-elbow"></span><span class="text-[#2b4040]">${esc(mc.microtopic)}</span></td>
                <td class="font-semibold">${mc.qCount}</td>
                <td class="text-[#627673]">${mc.paperCount} / ${stats.totalPapers}</td>
                <td>${mPctHtml}</td>
                <td class="text-[#627673]">${mc.lastYear}</td>
                <td style="text-align:right;"><button type="button" class="qa-practise-btn" data-qa-prac-subj="${esc(mc.subject)}" data-qa-prac-micro="${esc(mc.microtopic)}">Practise</button></td>
              </tr>`);
            });
          }
        });
        tbody.innerHTML = rows.length ? rows.join("") : `<tr><td colspan="6" class="text-center py-8 text-[#6c807d]">No topics or microtopics match the selected filters.</td></tr>`;
      } else {
        const micros = Object.values(stats.microStats).filter(mc => (qaState.subject === "all" || mc.subject === qaState.subject) && matchFreq(mc.band));
        micros.sort((a, b) => (b.pct - a.pct) || (b.qCount - a.qCount) || a.microtopic.localeCompare(b.microtopic));
        tbody.innerHTML = micros.length ? micros.map(mc => {
          const mMeta = QA_FREQ_META[mc.band] || QA_FREQ_META.insufficient;
          const mPctHtml = mc.band === "insufficient"
            ? `<span class="inline-flex items-center gap-1.5 text-[11.5px] font-semibold" style="color:var(--fq-color)"><span class="fq-dot"></span>Insuff. data</span>`
            : `<span class="inline-flex items-center gap-1.5 text-[12px] font-bold" style="color:var(--fq-color)"><span class="fq-dot"></span>${mc.pct.toFixed(1)}%</span>`;
          return `<tr class="qa-micro-row ${mMeta.cls}">
            <td>
              <div class="font-semibold text-[#1d2f30]">${esc(mc.microtopic)}</div>
              <div class="text-[10.5px] text-[#738683]">${esc(QA_SUBJECT_LABELS[mc.subject] || mc.subject)} · ${esc(mc.stdTopic)}</div>
            </td>
            <td class="font-semibold">${mc.qCount}</td>
            <td class="text-[#627673]">${mc.paperCount} / ${stats.totalPapers}</td>
            <td>${mPctHtml}</td>
            <td class="text-[#627673]">${mc.lastYear}</td>
            <td style="text-align:right;"><button type="button" class="qa-practise-btn" data-qa-prac-subj="${esc(mc.subject)}" data-qa-prac-micro="${esc(mc.microtopic)}">Practise</button></td>
          </tr>`;
        }).join("") : `<tr><td colspan="6" class="text-center py-8 text-[#6c807d]">No microtopics match the selected filters.</td></tr>`;
      }

      tbody.querySelectorAll("[data-qa-toggle-topic]").forEach(tr => {
        tr.addEventListener("click", e => {
          if (e.target.closest("button")) return;
          const key = tr.getAttribute("data-qa-toggle-topic");
          if (qaState.expandedTopics.has(key)) qaState.expandedTopics.delete(key);
          else qaState.expandedTopics.add(key);
          renderQuestionAnalyticsView();
        });
      });

      tbody.querySelectorAll("[data-qa-prac-subj]").forEach(btn => {
        btn.addEventListener("click", e => {
          e.stopPropagation();
          const subj = btn.getAttribute("data-qa-prac-subj");
          const micro = btn.getAttribute("data-qa-prac-micro") || "";
          const stdTopic = btn.getAttribute("data-qa-prac-topic") || "";
          // Switch to Prelims Question Bank filtered to exact scope + topic/microtopic
          preQb = qaState.qb;
          const qbSel = document.getElementById("preQbSelect");
          if (qbSel) qbSel.value = qaState.qb;
          const exSel = document.getElementById("preFilterYear");
          if (exSel) exSel.value = qaState.examSource;
          const tSel = document.getElementById("preFilterTopic");
          if (tSel) tSel.value = subj;
          preSubtopic = micro || "all";
          const mSel = document.getElementById("preFilterMicrotopic");
          if (mSel) mSel.value = micro || "all";
          if (stdTopic && !micro) {
            const sInput = document.getElementById("preSearch");
            if (sInput) sInput.value = "";
            window._qaActiveStdTopicFilter = stdTopic;
          } else {
            window._qaActiveStdTopicFilter = "";
          }
          prePage = 1;
          switchView("prelims");
        });
      });
    }
