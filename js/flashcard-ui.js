/**
 * Sukapha's Parishram — Flashcard UI Module (V1)
 * Provides consistent "+ Flashcard" button, Creation Modal, and Personal Flashcard Centre.
 */
(function (global) {
  'use strict';

  function esc(s) {
    return String(s || '')
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function categoryLabel(kind) {
    var labels={core_concept:'Core concept',constitutional_provision:'Constitutional provision',adjacent_concept:'Exam fact',misconception:'Exam trap',application:'Application',comparative:'Comparison',exception:'Exception',question:'Previous-year question'};
    return labels[kind] || 'Concept';
  }
  function sourceLine(c) {
    var link = /^https:\/\//i.test(c.source_url || '') ? ' <a href="' + esc(c.source_url) + '" target="_blank" rel="noopener noreferrer">Read source</a>' : '';
    return c.source_reference ? '<div class="fc-source">' + esc(c.source_reference) + link + '</div>' : '';
  }
  function createButtonHTML(questionId, label, outcome) {
    var txt = label || '+ Flashcard';
    var context = ['correct','incorrect','skipped'].includes(outcome) ? outcome : 'unknown';
    return '<button type="button" class="fc-trigger-btn" data-fc-qid="' + esc(questionId) + '" onclick="window.FlashcardUI && window.FlashcardUI.openForQuestion(\'' + esc(questionId) + '\',{outcome:\'' + context + '\'})">' + esc(txt) + '</button>';
  }

  function ensureModalRoot() {
    var root = document.getElementById('fc-modal-root');
    if (!root) {
      root = document.createElement('div');
      root.id = 'fc-modal-root';
      document.body.appendChild(root);
    }
    return root;
  }

  function closeModal() {
    var root = document.getElementById('fc-modal-root');
    if (root) root.innerHTML = '';
  }

  function findQuestionById(qid) {
    var data = global.SukaphaDataLoader && global.SukaphaDataLoader.getAll();
    var questions = data && data.prelims;
    return Array.isArray(questions) ? questions.find(function(q){ return q.id === qid; }) : null;
  }

  function openForQuestion(qid, attemptContext) {
    var q = findQuestionById(qid);
    if (!global.FlashcardEngine.canOpenQuestion(q)) return;
    var code=global.FlashcardEngine.subjectForQuestion(q);
    openPicker(code,function(){
      return global.FlashcardEngine.recommendForQuestion(q, attemptContext);
    }, function(){ openForQuestion(qid, attemptContext); });
  }

  function openForModule(mid) {
    var code=global.FlashcardEngine.subjectForModule(mid);
    if(!code)return;
    openPicker(code,function(){
      var cards = global.FlashcardEngine.getState(code).cardsByModule[mid] || [];
      if (!cards.length) throw new Error('No concept cards found for ' + mid);
      return { moduleId: mid, originalQuestion: null,
        coreConcepts: cards.filter(function(c){return ['core_concept','constitutional_provision'].includes(c.card_category);}),
        commonlyConfused: cards.filter(function(c){return ['misconception','comparative'].includes(c.card_category);}),
        exceptions: cards.filter(function(c){return c.card_category === 'exception';}),
        relatedConcepts: cards.filter(function(c){return !['core_concept','constitutional_provision','misconception','comparative','exception'].includes(c.card_category);})
      };
    }, function(){ openForModule(mid); });
  }

  function openPicker(code,getRecommendations, retry) {
    var root = ensureModalRoot();
    // Ensure it overlays an already-open Recall dialog.
    document.body.appendChild(root);
    root.innerHTML = '<div class="fc-backdrop"><div class="fc-modal"><p>Loading flashcards…</p></div></div>';
    var loading = root.firstElementChild;
    global.FlashcardEngine.loadSubjectData(code).then(function () {
      if (root.firstElementChild !== loading) return;
      var recs = getRecommendations();
      var store = global.FlashcardScheduler.loadStore();
      var sections = [
        { title: 'Original Question', items: recs.originalQuestion ? [recs.originalQuestion] : [] },
        { title: 'Underlying Concepts', items: recs.coreConcepts },
        { title: 'Related & Adjacent Concepts', items: recs.relatedConcepts },
        { title: 'Commonly Confused & Comparisons', items: recs.commonlyConfused },
        { title: 'Important Exceptions', items: recs.exceptions }
      ];
      var html = '<div class="fc-backdrop" onclick="if(event.target===this) window.FlashcardUI.closeModal();">' +
        '<div class="fc-modal">' +
        '<div class="fc-modal-header"><h3>Add Flashcards — ' + esc(recs.moduleId || (code==='HIS'?'History':code==='ECO'?'Economics':code==='GEO'?'Geography':code==='SCI'?'Science':'Polity')) + '</h3>' +
        '<button class="fc-close" onclick="window.FlashcardUI.closeModal()">&times;</button></div>' +
        '<div class="fc-modal-body">';

      if (recs.ineligibleReason) {
        html += '<div class="fc-warn">Original question card unavailable (' + esc(recs.ineligibleReason) + '). You can still save the concept cards below.</div>';
      }

      if ((code === 'HIS' || code === 'ECO' || code === 'GEO') && recs.mappingLevel === 'module_fallback') {
        html += '<div class="fc-warn">These are general cards from the existing recall module. The question-to-concept match is weak and awaits academic review.</div>';
      }
      var allCardsMap = {};
      sections.forEach(function (sec) {
        if (!sec.items.length) return;
        html += '<h4 class="fc-sec-title">' + esc(sec.title) + '</h4>';
        html += '<div class="fc-picker-grid">';
        sec.items.forEach(function (c) {
          allCardsMap[c.card_id] = c;
          var saved = !!store.cards[c.card_id];
          html += '<article class="fc-card-row">' +
            '<div class="fc-card-toolbar"><span class="fc-card-kind">' + esc(categoryLabel(c.card_category)) + '</span><label class="fc-select-label">' +
            '<input type="checkbox" class="fc-pick" value="' + esc(c.card_id) + '" ' + (saved ? 'disabled checked' : '') + ' /> ' +
            (saved ? '<span class="fc-badge-saved">Saved</span>' : '<span>Select</span>') + '</label></div>' +
            '<div class="fc-card-preview"><div class="fc-card-front">' + esc(c.front) + '</div></div>' +
            '<details class="fc-preview-details"><summary>Preview answer</summary><div class="fc-card-back">' + esc(c.back) + '</div>' + sourceLine(c) + '</details>' +
            '</article>';
        });
        html += '</div>';
      });

      html += '</div><div class="fc-modal-footer">' +
        '<button type="button" class="fc-btn-secondary" onclick="window.FlashcardUI.closeModal()">Cancel</button>' +
        '<button type="button" class="fc-btn-secondary" id="fc-add-all-btn">Add All Recommended</button>' +
        '<button type="button" class="fc-btn-primary" id="fc-add-sel-btn">Add Selected</button>' +
        '</div></div></div>';
      root.innerHTML = html;

      var saveIds = function (ids) {
        var added = 0, failed = 0;
        ids.forEach(function (id) {
          var c = allCardsMap[id];
          if (c) {
            var res = global.FlashcardScheduler.addCard(c);
            if (res.added) added++;
            else if (res.reason === 'storage_failed') failed++;
          }
        });
        root.innerHTML = '<div class="fc-backdrop"><div class="fc-modal fc-done">' +
          '<h3>Flashcard Added (' + added + ' new)</h3>' +
          (failed ? '<p class="fc-warn">' + failed + ' cards could not be saved. Check browser storage and retry.</p>' : '<p>Your cards are saved to your Personal Flashcard Centre with spaced repetition enabled.</p>') +
          '<div class="fc-modal-footer">' +
          '<button type="button" class="fc-btn-secondary" onclick="window.FlashcardUI.closeModal()">Close</button>' +
          '<button type="button" class="fc-btn-primary" onclick="window.FlashcardUI.closeModal(); window.FlashcardUI.openCentre();">Manage Flashcards</button>' +
          '</div></div></div>';
      };

      document.getElementById('fc-add-sel-btn').onclick = function () {
        var picks = Array.prototype.slice.call(root.querySelectorAll('.fc-pick:checked:not(:disabled)')).map(function (el) { return el.value; });
        saveIds(picks);
      };
      document.getElementById('fc-add-all-btn').onclick = function () {
        var picks = Array.prototype.slice.call(root.querySelectorAll('.fc-pick:not(:disabled)')).map(function (el) { return el.value; });
        saveIds(picks);
      };
    }).catch(function (err) {
      if (root.firstElementChild !== loading) return;
      root.innerHTML = '<div class="fc-backdrop"><div class="fc-modal">' +
        '<h3>Could not load flashcards</h3><p>' + esc(err && err.message || err) + '</p>' +
        '<button type="button" class="fc-btn-primary" id="fc-retry">Retry</button> ' +
        '<button type="button" class="fc-btn-secondary" onclick="window.FlashcardUI.closeModal()">Close</button>' +
        '</div></div>';
      root.querySelector('#fc-retry').onclick = retry;
    });
  }

  function openCentre(skipRefresh) {
    var root = ensureModalRoot();
    document.body.appendChild(root);
    var before = global.FlashcardScheduler.loadStore();
    var pending=global.SukaphaSubjects.list.map(function(s){return s.code;}).filter(function(code){return !global.FlashcardEngine.getState(code).loaded && Object.keys(before.cards).some(function(id){return id.indexOf('FC-'+code+'-')===0;});});
    if (!skipRefresh && pending.length) {
      root.innerHTML='<div class="fc-backdrop"><div class="fc-modal fc-done"><p>Refreshing saved cards…</p><button type="button" class="fc-btn-secondary" onclick="window.FlashcardUI.closeModal()">Close</button></div></div>';
      var loading=root.firstElementChild;
      Promise.allSettled(pending.map(function(code){return global.FlashcardEngine.loadSubjectData(code);})).then(function(){if(root.firstElementChild===loading)openCentre(true);});
      return;
    }
    var stats = global.FlashcardScheduler.getStats();
    var store = global.FlashcardScheduler.loadStore();
    var today = global.FlashcardScheduler.todayISO();
    var dueList = Object.keys(store.cards).map(function (id) { return store.cards[id]; })
      .filter(function (c) { return !c.suspended && (!c.nextReviewDate || c.nextReviewDate <= today); });

    var html = '<div class="fc-backdrop" onclick="if(event.target===this) window.FlashcardUI.closeModal();">' +
      '<div class="fc-modal fc-centre">' +
      '<div class="fc-modal-header"><h3>Personal Flashcard Centre</h3>' +
      '<button class="fc-close" onclick="window.FlashcardUI.closeModal()">&times;</button></div>' +
      '<div class="fc-stats-grid">' +
      '<div class="fc-stat"><strong>' + stats.total + '</strong><span>Total Saved</span></div>' +
      '<div class="fc-stat"><strong>' + stats.dueToday + '</strong><span>Due Today</span></div>' +
      '<div class="fc-stat"><strong>' + stats.overdue + '</strong><span>Overdue</span></div>' +
      '<div class="fc-stat"><strong>' + stats.newCards + '</strong><span>New</span></div>' +
      '<div class="fc-stat"><strong>' + stats.learning + '</strong><span>Learning</span></div>' +
      '<div class="fc-stat"><strong>' + stats.frequentlyForgotten + '</strong><span>Lapsed (2+)</span></div>' +
      '<div class="fc-stat"><strong>' + stats.maintenance + '</strong><span>Maintenance</span></div>' +
      '</div><div id="fc-study-area" class="fc-study-area">';

    if (dueList.length) {
      var cur = dueList[0];
      html += '<div class="fc-review-progress"><span>' + esc(cur.module_title || cur.subject) + '</span><strong>' + dueList.length + ' due</strong></div>' +
        '<div class="fc-study-card" id="fc-study-card">' +
        '<div class="fc-study-meta"><span>' + esc(categoryLabel(cur.card_category)) + '</span><span id="fc-side-label">FRONT</span></div>' +
        '<div id="fc-question-face" class="fc-face"><div class="fc-study-front">' + esc(cur.front) + '</div><p class="fc-face-hint">Recall the answer before turning the card.</p></div>' +
        '<div id="fc-study-back" class="fc-face fc-answer-face" hidden><div class="fc-answer-prompt">' + esc(cur.front) + '</div><div class="fc-study-back">' + esc(cur.back) + '</div>' +
        (cur.explanation ? '<p class="fc-expl">' + esc(cur.explanation) + '</p>' : '') + sourceLine(cur) + '</div>' +
        '<div class="fc-flip-bar"><button type="button" class="fc-btn-primary" id="fc-flip-btn" aria-expanded="false" onclick="window.FlashcardUI.flipCard()">Show Answer ↻</button></div>' +
        '</div><div id="fc-grade" hidden><p class="fc-grade-label">How well did you remember?</p><div id="fc-rate-row" class="fc-rate-row">' +
        '<button type="button" class="fc-rate again" onclick="window.FlashcardUI._rate(\'' + esc(cur.card_id) + '\',\'again\')">Again (1d)</button>' +
        '<button type="button" class="fc-rate hard" onclick="window.FlashcardUI._rate(\'' + esc(cur.card_id) + '\',\'hard\')">Hard</button>' +
        '<button type="button" class="fc-rate good" onclick="window.FlashcardUI._rate(\'' + esc(cur.card_id) + '\',\'good\')">Good</button>' +
        '<button type="button" class="fc-rate easy" onclick="window.FlashcardUI._rate(\'' + esc(cur.card_id) + '\',\'easy\')">Easy</button>' +
        '</div></div>';
    } else {
      html += '<p class="fc-empty">No flashcards due right now. Add cards from a Polity, History, Economics or Geography question or Recall module.</p>';
    }

    html += '</div><div class="fc-modal-footer">' +
      '<button type="button" class="fc-btn-secondary" onclick="window.FlashcardUI.downloadAnkiTSV()">Export Anki TSV</button>' +
      '<button type="button" class="fc-btn-secondary" onclick="window.FlashcardUI.confirmClearAll()">Clear Flashcards</button>' +
      '<button type="button" class="fc-btn-primary" onclick="window.FlashcardUI.closeModal()">Done</button>' +
      '</div></div></div>';
    root.innerHTML = html;
  }

  function flipCard() {
    var front=document.getElementById('fc-question-face'), back=document.getElementById('fc-study-back');
    if(!front || !back) return;
    var showing=back.hidden;
    front.hidden=showing; back.hidden=!showing;
    document.getElementById('fc-grade').hidden=!showing;
    document.getElementById('fc-side-label').textContent=showing?'BACK':'FRONT';
    var btn=document.getElementById('fc-flip-btn');
    btn.textContent=showing?'Show Question ↻':'Show Answer ↻';
    btn.setAttribute('aria-expanded',String(showing));
    document.getElementById('fc-study-card').classList.toggle('is-answer',showing);
  }

  function _rate(cardId, rating) {
    global.FlashcardScheduler.reviewCard(cardId, rating);
    openCentre();
  }

  function downloadAnkiTSV() {
    var tsv = global.FlashcardScheduler.exportAnkiTSV();
    var blob = new Blob([tsv], { type: 'text/tab-separated-values;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'parishram_flashcards_anki.tsv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function confirmClearAll() {
    if (global.confirm('Clear all saved flashcards and review history? Your MCQ answers and progress will NOT be affected.')) {
      global.FlashcardScheduler.clearAll();
      openCentre();
    }
  }

  global.FlashcardUI = {
    createButtonHTML: createButtonHTML,
    openForQuestion: openForQuestion,
    openForModule: openForModule,
    openCentre: openCentre,
    flipCard: flipCard,
    closeModal: closeModal,
    downloadAnkiTSV: downloadAnkiTSV,
    confirmClearAll: confirmClearAll,
    _rate: _rate
  };
})(typeof window !== 'undefined' ? window : globalThis);
