(() => {
  const TESTS = {
    adre: {
      id: 'adre',
      label: 'ADRE Diagnostic Test',
      path: 'data/diagnostic/curated_test_01.json',
      resultKey: 'sukapha_diag_last_attempt_v1_adre',
      checkKey: 'sukapha_diag_blueprint_checks_v1_adre'
    },
    apsc: {
      id: 'apsc',
      label: 'APSC Diagnostic Test',
      path: 'data/diagnostic/apsc_diagnostic_01.json',
      resultKey: 'sukapha_diag_last_attempt_v1_apsc',
      checkKey: 'sukapha_diag_blueprint_checks_v1_apsc'
    }
  };

  let activeTestKey = null;
  let testData = null;
  let totalDurationSec = 40 * 60;
  let currentIndex = 0;
  let remainingSec = totalDurationSec;
  let timerInterval = null;
  let questionStartTs = 0;
  let responses = {};
  let activeFilter = 'wrong';
  let academicData = null;
  let finished = false;
  let deadline = 0;

  const el = (id) => document.getElementById(id);
  const htmlText = value => String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

  function init() {
    updateSelectorButtons();

    el('btn-select-adre').addEventListener('click', () => loadAndStart('adre'));
    el('btn-select-apsc').addEventListener('click', () => loadAndStart('apsc'));
    el('btn-last-adre').addEventListener('click', () => loadAndViewLast('adre'));
    el('btn-last-apsc').addEventListener('click', () => loadAndViewLast('apsc'));

    el('btn-switch-test').addEventListener('click', () => {
      if (!el('view-runner').classList.contains('hidden')) {
        if (!confirm('Leave the active test and return to the test selector? Your current unsaved progress will be cleared.')) return;
      }
      clearInterval(timerInterval);
      showSelector();
    });
    el('btn-report-switch').addEventListener('click', () => {
      clearInterval(timerInterval);
      showSelector();
    });

    el('btn-header-refresh').addEventListener('click', () => {
      if (!confirm('Reset all answers, flags, and timers for this test and start a fresh attempt from Question 1?')) return;
      resetAndRestart();
    });

    el('btn-retake').addEventListener('click', () => {
      if (!confirm('Start a brand-new attempt? This will clear your saved report and blueprint checks for this test.')) return;
      resetAndRestart();
    });

    el('btn-prev').addEventListener('click', () => navigate(currentIndex - 1));
    el('btn-next').addEventListener('click', () => navigate(currentIndex + 1));
    el('btn-clear').addEventListener('click', clearChoice);
    el('btn-flag').addEventListener('click', toggleFlag);
    el('btn-open-submit').addEventListener('click', openSubmitModal);
    el('btn-cancel-submit').addEventListener('click', () => el('submit-modal').classList.add('hidden'));
    el('btn-confirm-submit').addEventListener('click', () => {
      el('submit-modal').classList.add('hidden');
      finishTest();
    });
    el('btn-print').addEventListener('click', () => window.print());
    el('btn-subscribe').addEventListener('click', () => el('sub-modal').classList.remove('hidden'));
    el('btn-close-sub').addEventListener('click', () => el('sub-modal').classList.add('hidden'));

    document.querySelectorAll('.conf-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!testData) return;
        const q = testData.questions[currentIndex];
        responses[q.id].confidence = responses[q.id].confidence === btn.dataset.conf ? null : btn.dataset.conf;
        updateConfidenceUI(responses[q.id].confidence);
      });
    });

    // Support direct ?test=apsc or ?test=adre URL parameter
    const params = new URLSearchParams(window.location.search);
    const paramTest = params.get('test');
    if (paramTest && TESTS[paramTest]) {
      loadAndStart(paramTest);
    }
  }

  function updateSelectorButtons() {
    const hasAdre = SukaphaStore.getItem(TESTS.adre.resultKey) || SukaphaStore.getItem('sukapha_diag_last_attempt_v1');
    const hasApsc = SukaphaStore.getItem(TESTS.apsc.resultKey);
    el('btn-last-adre').classList.toggle('hidden', !hasAdre);
    el('btn-last-apsc').classList.toggle('hidden', !hasApsc);
  }

  function showSelector() {
    el('view-selector').classList.remove('hidden');
    el('view-runner').classList.add('hidden');
    el('view-report').classList.add('hidden');
    el('header-timer').classList.add('hidden');
    el('btn-header-refresh').classList.add('hidden');
    el('btn-switch-test').classList.add('hidden');
    el('header-subtitle').textContent = 'Diagnostics Test Center';
    updateSelectorButtons();
  }

  async function fetchTestData(key) {
    const cfg = TESTS[key];
    const res = await SukaphaStore.fetchResource(cfg.path);
    if (!res.ok) throw new Error(`Failed to load ${cfg.path} (${res.status})`);
    const data = await res.json();
    academicData = await DiagnosticPlan.load("data/diagnostic/academic_interventions.json");
    activeTestKey = key;
    testData = data;
    totalDurationSec = (data.duration_minutes || 40) * 60;
    el('header-subtitle').textContent = cfg.label;
    return data;
  }

  async function loadAndStart(key) {
    try {
      await fetchTestData(key);
      startTest();
    } catch (err) {
      alert('Unable to load test data: ' + err.message);
    }
  }

  async function loadAndViewLast(key) {
    try {
      await fetchTestData(key);
      const raw = SukaphaStore.getItem(TESTS[key].resultKey) ||
        (key === 'adre' ? SukaphaStore.getItem('sukapha_diag_last_attempt_v1') : null);
      if (!raw) {
        startTest();
        return;
      }
      renderReport(JSON.parse(raw));
    } catch (err) {
      alert('Unable to load saved report: ' + err.message);
    }
  }

  function resetAndRestart() {
    if (!activeTestKey || !testData) return;
    const cfg = TESTS[activeTestKey];
    const previous = SukaphaStore.getItem(cfg.resultKey);
    if (previous) SukaphaStore.setItem(cfg.resultKey+"_baseline",previous);
    SukaphaStore.removeItem(cfg.resultKey);
    SukaphaStore.removeItem(cfg.checkKey);
    if (activeTestKey === 'adre') {
      SukaphaStore.removeItem('sukapha_diag_last_attempt_v1');
      SukaphaStore.removeItem('sukapha_diag_blueprint_checks_v1');
    }
    clearInterval(timerInterval);
    activeFilter = 'wrong';
    startTest();
  }

  function startTest() {
    responses = {};
    finished = false;
    deadline = Date.now() + totalDurationSec * 1000;
    testData.questions.forEach((q) => {
      responses[q.id] = { selected: null, time_spent_sec: 0, flagged: false, confidence: null };
    });
    currentIndex = 0;
    remainingSec = totalDurationSec;
    questionStartTs = Date.now();

    el('view-selector').classList.add('hidden');
    el('view-report').classList.add('hidden');
    el('view-runner').classList.remove('hidden');
    el('header-timer').classList.remove('hidden');
    el('btn-header-refresh').classList.remove('hidden');
    el('btn-switch-test').classList.remove('hidden');

    renderPalette();
    renderQuestion();
    clearInterval(timerInterval);
    updateTimerDisplay();
    timerInterval = setInterval(() => {
      remainingSec = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      updateTimerDisplay();
      if (remainingSec <= 0) {
        clearInterval(timerInterval);
        finishTest();
      }
    }, 1000);
  }

  function recordElapsed() {
    if (!testData) return;
    const q = testData.questions[currentIndex];
    if (!q || !questionStartTs) return;
    const delta = Math.max(0, Math.round((Date.now() - questionStartTs) / 1000));
    responses[q.id].time_spent_sec += delta;
    questionStartTs = Date.now();
  }

  function navigate(idx) {
    if (idx < 0 || idx >= testData.questions.length) return;
    recordElapsed();
    currentIndex = idx;
    renderQuestion();
    updatePalette();
  }

  function renderQuestion() {
    const q = testData.questions[currentIndex];
    const r = responses[q.id];
    const partObj = testData.parts.find((p) => p.id === q.part);
    const negLabel = q.negative_marks ? ` / −${q.negative_marks}` : '';

    el('q-meta').textContent = `Q${q.id} of ${testData.total_questions} | ${partObj ? partObj.name : ''} | +${q.marks}${negLabel} Mark${q.marks > 1 ? 's' : ''}`;

    el('q-text').textContent = q.question.replace(/^\[(?:EASY|MEDIUM|HARD)(?:\s+\d+\s+MARKS?)?\]\s*/i, '');

    if (q.passage_id && testData.passages && testData.passages[q.passage_id]) {
      el('q-passage').textContent = testData.passages[q.passage_id];
      el('q-passage').classList.remove('hidden');
    } else {
      el('q-passage').classList.add('hidden');
    }

    const optWrap = el('q-options');
    optWrap.innerHTML = '';
    ['A', 'B', 'C', 'D'].forEach((key) => {
      const div = document.createElement('div');
      div.className = 'option-item' + (r.selected === key ? ' selected' : '');
      div.innerHTML = `<strong>(${key})</strong> <span>${q.options[key]}</span>`;
      div.addEventListener('click', () => {
        responses[q.id].selected = key;
        renderQuestion();
        updatePalette();
      });
      optWrap.appendChild(div);
    });

    updateConfidenceUI(r.confidence);
    el('btn-flag').textContent = r.flagged ? 'Unflag Review' : 'Flag for Review';
    el('btn-prev').disabled = currentIndex === 0;
    el('btn-next').textContent = currentIndex === testData.questions.length - 1 ? 'Last Question' : 'Next Question';
  }

  function updateConfidenceUI(conf) {
    document.querySelectorAll('.conf-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.conf === conf);
    });
  }

  function clearChoice() {
    const q = testData.questions[currentIndex];
    responses[q.id].selected = null;
    renderQuestion();
    updatePalette();
  }

  function toggleFlag() {
    const q = testData.questions[currentIndex];
    responses[q.id].flagged = !responses[q.id].flagged;
    renderQuestion();
    updatePalette();
  }

  function renderPalette() {
    const container = el('palette-container');
    container.innerHTML = '';
    testData.parts.forEach((part) => {
      const title = document.createElement('div');
      title.className = 'palette-group-title';
      title.textContent = `${part.id}: ${part.name}`;
      container.appendChild(title);

      const grid = document.createElement('div');
      grid.className = 'palette-grid';
      testData.questions.forEach((q, idx) => {
        if (q.part !== part.id) return;
        const btn = document.createElement('button');
        btn.className = 'pal-btn';
        btn.id = `pal-${q.id}`;
        btn.textContent = q.id;
        btn.addEventListener('click', () => navigate(idx));
        grid.appendChild(btn);
      });
      container.appendChild(grid);
    });
    updatePalette();
  }

  function updatePalette() {
    let answered = 0;
    testData.questions.forEach((q, idx) => {
      const r = responses[q.id];
      if (r.selected) answered++;
      const btn = el(`pal-${q.id}`);
      if (!btn) return;
      btn.className = 'pal-btn' +
        (r.selected ? ' answered' : '') +
        (r.flagged ? ' flagged' : '') +
        (idx === currentIndex ? ' current' : '');
    });
    el('progress-label').textContent = `${answered} / ${testData.total_questions}`;
  }

  function updateTimerDisplay() {
    const m = String(Math.floor(Math.max(0, remainingSec) / 60)).padStart(2, '0');
    const s = String(Math.max(0, remainingSec) % 60).padStart(2, '0');
    const pill = el('header-timer');
    pill.textContent = `${m}:${s}`;
    pill.classList.toggle('low', remainingSec <= 300);
  }

  function openSubmitModal() {
    recordElapsed();
    const answered = Object.values(responses).filter((r) => r.selected).length;
    el('submit-summary').textContent = `You have answered ${answered} of ${testData.total_questions} questions with ${el('header-timer').textContent} remaining.`;
    el('submit-modal').classList.remove('hidden');
  }

  function finishTest() {
    if (finished) return;
    finished = true;
    remainingSec = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
    el("submit-modal").classList.add("hidden");
    recordElapsed();
    clearInterval(timerInterval);
    el('header-timer').classList.add('hidden');
    el('btn-header-refresh').classList.add('hidden');
    el('view-runner').classList.add('hidden');

    const timeUsedSec = totalDurationSec - Math.max(0, remainingSec);
    const attempt = {
      test_id: activeTestKey,
      attempt_id: (globalThis.crypto?.randomUUID?.() || Date.now().toString(36)),
      completed_at: new Date().toISOString(),
      time_used_sec: timeUsedSec,
      responses
    };
    SukaphaStore.setItem(TESTS[activeTestKey].resultKey, JSON.stringify(attempt));
    updateSelectorButtons();
    renderReport(attempt);
  }

  function computeAnalytics(attempt) {
    let positiveMarks = 0;
    let negativePenalty = 0;
    let correct = 0;
    let wrong = 0;
    let attempted = 0;
    const quad = { fast_right: 0, slow_right: 0, fast_wrong: 0, slow_wrong: 0 };
    const partStats = {};
    const clusterStats = {};
    const diffStats = {};
    const regionStats = {};
    const details = [];

    testData.parts.forEach((p) => {
      partStats[p.id] = { name: p.name, earned: 0, total: 0, correct: 0, wrong: 0, attempted: 0 };
    });

    testData.questions.forEach((q) => {
      const r = attempt.responses[q.id] || { selected: null, time_spent_sec: 0, confidence: null };
      const isCorrect = r.selected === q.answer;
      const isSlow = r.time_spent_sec > (q.ideal_time_sec || 45);
      const neg = Number(q.negative_marks || testData.negative_marks || 0);

      partStats[q.part].total += q.marks;
      if (!clusterStats[q.cluster]) {
        clusterStats[q.cluster] = {
          id: q.cluster,
          label: (testData.cluster_labels && testData.cluster_labels[q.cluster]) || q.cluster,
          marks_lost: 0,
          slow_wrong: 0,
          missed_qs: []
        };
      }

      if (q.difficulty) {
        const dKey = q.difficulty.charAt(0).toUpperCase() + q.difficulty.slice(1).toLowerCase();
        if (!diffStats[dKey]) diffStats[dKey] = { total: 0, attempted: 0, correct: 0, wrong: 0 };
        diffStats[dKey].total++;
      }
      if (q.region) {
        if (!regionStats[q.region]) regionStats[q.region] = { total: 0, attempted: 0, correct: 0, wrong: 0 };
        regionStats[q.region].total++;
      }

      if (r.selected) {
        attempted++;
        partStats[q.part].attempted++;
        if (q.difficulty) {
          const dKey = q.difficulty.charAt(0).toUpperCase() + q.difficulty.slice(1).toLowerCase();
          diffStats[dKey].attempted++;
        }
        if (q.region) regionStats[q.region].attempted++;

        if (isCorrect) {
          positiveMarks += q.marks;
          correct++;
          partStats[q.part].earned += q.marks;
          partStats[q.part].correct++;
          if (q.difficulty) {
            const dKey = q.difficulty.charAt(0).toUpperCase() + q.difficulty.slice(1).toLowerCase();
            diffStats[dKey].correct++;
          }
          if (q.region) regionStats[q.region].correct++;
          quad[isSlow ? 'slow_right' : 'fast_right']++;
        } else {
          wrong++;
          negativePenalty += neg;
          partStats[q.part].earned -= neg;
          partStats[q.part].wrong++;
          if (q.difficulty) {
            const dKey = q.difficulty.charAt(0).toUpperCase() + q.difficulty.slice(1).toLowerCase();
            diffStats[dKey].wrong++;
          }
          if (q.region) regionStats[q.region].wrong++;
          clusterStats[q.cluster].marks_lost += (q.marks + neg);
          clusterStats[q.cluster].missed_qs.push(`Q${q.id}`);
          if (isSlow) clusterStats[q.cluster].slow_wrong++;
          quad[isSlow ? 'slow_wrong' : 'fast_wrong']++;
        }
      } else {
        clusterStats[q.cluster].marks_lost += q.marks;
        clusterStats[q.cluster].missed_qs.push(`Q${q.id}`);
      }

      details.push({ q, r, isCorrect, isSlow });
    });

    const finalScore = Number((positiveMarks - negativePenalty).toFixed(2));
    const unattempted = testData.total_questions - attempted;

    const rankedClusters = Object.values(clusterStats)
      .map((c) => ({ ...c, priority: c.marks_lost + 0.25 * c.slow_wrong }))
      .sort((a, b) => b.priority - a.priority);

    const rankedParts = Object.entries(partStats)
      .map(([id, s]) => ({ id, name: s.name, lost: Number((s.total - s.earned).toFixed(2)) }))
      .sort((a, b) => b.lost - a.lost);

    return {
      positiveMarks,
      negativePenalty: Number(negativePenalty.toFixed(2)),
      finalScore,
      correct,
      wrong,
      attempted,
      unattempted,
      quad,
      partStats,
      diffStats,
      regionStats,
      rankedClusters,
      rankedParts,
      details
    };
  }

  function formatMMSS(sec) {
    return `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
  }

  function renderBreakdownTable(statsMap) {
    const keys = Object.keys(statsMap);
    if (!keys.length) return '';
    return `
      <table class="metric-tbl">
        <thead>
          <tr><th>Category</th><th>Total</th><th>Attempted</th><th>Right / Wrong</th><th>Accuracy</th></tr>
        </thead>
        <tbody>
          ${keys.map((k) => {
            const s = statsMap[k];
            const acc = s.attempted ? Math.round((s.correct / s.attempted) * 100) + "%" : "—";
            return `<tr>
              <td><strong>${k}</strong></td>
              <td>${s.total}</td>
              <td>${s.attempted}</td>
              <td>${s.correct} / ${s.wrong}</td>
              <td>${acc}</td>
            </tr>`;
          }).join('')}
        </tbody>
      </table>`;
  }

  function renderReport(attempt) {
    el('view-selector').classList.add('hidden');
    el('view-runner').classList.add('hidden');
    el('view-report').classList.remove('hidden');
    el('header-timer').classList.add('hidden');
    el('btn-header-refresh').classList.add('hidden');
    el('btn-switch-test').classList.remove('hidden');

    const a = computeAnalytics(attempt);
    const accPct = a.attempted ? Math.round((a.correct / a.attempted) * 100) + "%" : "—";
    const scoreSub = a.negativePenalty > 0
      ? `+${a.positiveMarks} right | −${a.negativePenalty} penalty`
      : `+${a.positiveMarks} right | No negative`;

    el('report-title').textContent = `${testData.title} — Report`;
    el('report-meta').textContent = `Completed: ${new Date(attempt.completed_at).toLocaleString()} • Time Used: ${formatMMSS(attempt.time_used_sec)} / ${testData.duration_minutes}:00`;

    el('kpi-grid').innerHTML = `
      <div class="kpi">
        <div class="kpi-label">Final Score</div>
        <div class="kpi-val">${a.finalScore} / ${testData.total_marks}</div>
        <div class="kpi-sub">${scoreSub}</div>
      </div>
      <div class="kpi">
        <div class="kpi-label">Accuracy</div>
        <div class="kpi-val">${accPct}</div>
        <div class="kpi-sub">${a.correct} Correct • ${a.wrong} Wrong</div>
      </div>
      <div class="kpi">
        <div class="kpi-label">Attempted</div>
        <div class="kpi-val">${a.attempted} / ${testData.total_questions}</div>
        <div class="kpi-sub">${a.unattempted} Unattempted</div>
      </div>
      <div class="kpi">
        <div class="kpi-label">Time Used</div>
        <div class="kpi-val">${formatMMSS(attempt.time_used_sec)}</div>
        <div class="kpi-sub">Limit: ${testData.duration_minutes}:00</div>
      </div>
    `;

    el('quadrant-grid').innerHTML = `
      <div class="kpi"><div class="kpi-label">Fast &amp; Right</div><div class="kpi-val">${a.quad.fast_right}</div><div class="kpi-sub">Correct at indicative pace</div></div>
      <div class="kpi"><div class="kpi-label">Slow &amp; Right</div><div class="kpi-val" style="color:var(--warn);">${a.quad.slow_right}</div><div class="kpi-sub">Possible retrieval or calculation gap</div></div>
      <div class="kpi"><div class="kpi-label">Fast &amp; Wrong</div><div class="kpi-val" style="color:var(--danger);">${a.quad.fast_wrong}</div><div class="kpi-sub">Review cause: guessing, knowledge or precision</div></div>
      <div class="kpi"><div class="kpi-label">Slow &amp; Wrong</div><div class="kpi-val" style="color:var(--danger);">${a.quad.slow_wrong}</div><div class="kpi-sub">Possible conceptual or strategy gap</div></div>
    `;

    el('section-bars').innerHTML = testData.parts.map((p) => {
      const s = a.partStats[p.id];
      const earnedClamped = Math.max(0, Number(s.earned.toFixed(2)));
      const pct = s.total ? Math.round((earnedClamped / s.total) * 100) : 0;
      return `
        <div class="bar-row">
          <div class="bar-meta"><span><strong>${p.id}:</strong> ${s.name}</span><span>${Number(s.earned.toFixed(2))}/${s.total} (${pct}%)</span></div>
          <div class="bar-track"><div class="bar-fill" style="width:${pct}%;"></div></div>
        </div>`;
    }).join('');

    const hasDiff = Object.keys(a.diffStats).length > 0;
    const hasReg = Object.keys(a.regionStats).length > 0;
    el('extra-breakdowns').classList.toggle('hidden', !(hasDiff || hasReg));
    if (hasDiff) el('difficulty-table').innerHTML = renderBreakdownTable(a.diffStats);
    el('region-panel').classList.toggle('hidden', !hasReg);
    el('extra-breakdowns').style.gridTemplateColumns = hasReg ? '' : '1fr';
    el('region-table').innerHTML = hasReg ? renderBreakdownTable(a.regionStats) : '';

    try {
      const previous = JSON.parse(SukaphaStore.getItem(TESTS[activeTestKey].resultKey+"_baseline")||"null");
      if(previous && previous.completed_at !== attempt.completed_at){
        const b = computeAnalytics(previous);
        el('report-meta').textContent += ' • Repeat comparison: '+b.finalScore+' → '+a.finalScore+' marks; '+(b.attempted?Math.round(b.correct/b.attempted*100)+"%":"—")+' → '+accPct+' accuracy. Same-paper familiarity may influence gains.';
      }
    }catch{}
    DiagnosticPlan.render(activeTestKey, attempt, a, academicData);
    renderRecallTabs(a.details);
  }

  function renderRecallTabs(details) {
    const filters = [
      { id: 'all', label: `All (${details.length})` },
      { id: 'wrong', label: `Wrong (${details.filter((d) => d.r.selected && !d.isCorrect).length})` },
      { id: 'unattempted', label: `Unattempted (${details.filter((d) => !d.r.selected).length})` },
      { id: 'slow_right', label: `Slow & Right (${details.filter((d) => d.isCorrect && d.isSlow).length})` }
    ];
    el('recall-tabs').innerHTML = '';
    filters.forEach((f) => {
      const b = document.createElement('button');
      b.className = 'btn btn-sm ' + (activeFilter === f.id ? '' : 'btn-outline');
      b.textContent = f.label;
      b.addEventListener('click', () => { activeFilter = f.id; renderRecallTabs(details); });
      el('recall-tabs').appendChild(b);
    });

    const filtered = details.filter((d) => {
      if (activeFilter === 'wrong') return d.r.selected && !d.isCorrect;
      if (activeFilter === 'unattempted') return !d.r.selected;
      if (activeFilter === 'slow_right') return d.isCorrect && d.isSlow;
      return true;
    });

    el('recall-list').innerHTML = filtered.length ? filtered.map((d) => {
      let tag = '';
      if (!d.r.selected) tag = '<span class="badge b-warn">Unattempted</span>';
      else if (d.isCorrect && !d.isSlow) tag = '<span class="badge b-ok">Fast &amp; Right</span>';
      else if (d.isCorrect && d.isSlow) tag = '<span class="badge b-warn">Slow &amp; Right</span>';
      else if (!d.isCorrect && !d.isSlow) tag = '<span class="badge b-err">Fast &amp; Wrong</span>';
      else tag = '<span class="badge b-err">Slow &amp; Wrong</span>';

      return `
        <div class="accordion-item">
          <div class="accordion-head" onclick="this.nextElementSibling.classList.toggle('hidden')">
            <span>Q${d.q.id}. ${d.q.question.replace(/\n/g, ' ').slice(0, 95)}${d.q.question.length > 95 ? '…' : ''}</span>
            <span>${tag}</span>
          </div>
          <div class="accordion-body hidden">
            <p data-paar-extra style="white-space:pre-line;">${htmlText(d.q.question)}</p>
            <div data-paar-reader>${Object.entries(d.q.options||{}).map(([k,v])=>`<div>${htmlText(k)}. ${htmlText(v)}</div>`).join("")}</div>
            <p style="margin:0 0 8px;">
              <strong>Your Answer:</strong> ${d.r.selected || 'None'} &nbsp;|&nbsp;
              <strong>Correct:</strong> ${d.q.answer} &nbsp;|&nbsp;
              <strong>Time:</strong> ${d.r.time_spent_sec}s (Ideal: ${d.q.ideal_time_sec || 45}s)
              ${d.q.source ? ` &nbsp;|&nbsp; <strong>Source:</strong> ${d.q.source}` : ''}
              ${d.r.confidence ? ` &nbsp;|&nbsp; <strong>Confidence:</strong> ${d.r.confidence}` : ''}
            </p>
            <p data-paar-extra style="margin:0;color:var(--green);background:var(--green-soft);padding:10px;border-radius:6px;white-space:pre-line;"><strong>Recall &amp; Solution:</strong> ${d.q.recall_solution}</p>
            ${d.q.academic_note ? `<p class="notice">${d.q.academic_note}</p>` : ""}
          </div>
        </div>`;
    }).join('') : '<p style="color:var(--muted);font-size:0.9rem;">No questions match this filter.</p>';
  }

  init();
})();
