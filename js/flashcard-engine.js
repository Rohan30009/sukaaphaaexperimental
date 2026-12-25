/**
 * Sukapha's Parishram — Universal Flashcard & Recommendation Engine (V1)
 * Zero-AI, deterministic JSON-driven recommendation engine.
 */
(function (global) {
  'use strict';

  var SUBJECTS = {};
  SukaphaSubjects.list.forEach(function (s) {
    SUBJECTS[s.code] = {file:s.id, topic:s.topic, name:s.name, modulePrefix:s.modulePrefix, keyPrefix:s.fieldPrefix};
  });
  function emptyState() {return {loaded:false,loading:false,error:null,cardsById:{},cardsByModule:{},relationships:{},questionMappings:{},loadingPromise:null};}
  var states = {};
  Object.keys(SUBJECTS).forEach(function (code) {states[code] = emptyState();});
  function subjectForQuestion(q) {
    return q && q.topic === 'iv' ? 'POL' : q && q.topic === 'ii' ? 'HIS' : q && q.topic === 'v' ? 'ECO' : q && q.topic === 'iii' ? 'GEO' : q && q.topic === 'vii' && ((q.scienceRecallModuleId || q.scienceMicroId)==='SCI-M030' || q.paperProvenance?.length) ? 'SCI' : q && q.topic==='vi' && q.paperProvenance?.length ? 'ENV' : q && q.currentRecallModuleId ? 'CA' : q && q.aptitudeRecallModuleId ? 'APT' : null;
  }
  function subjectForModule(mid) {
    return Object.keys(SUBJECTS).find(function (code) {return String(mid || '').indexOf(SUBJECTS[code].modulePrefix) === 0;}) || null;
  }
  function getState(code) {return states[code] || null;}
  function moduleForQuestion(q) {
    var code = subjectForQuestion(q);
    return code ? q[SUBJECTS[code].keyPrefix+'RecallModuleId'] || q[SUBJECTS[code].keyPrefix+'MicroId'] || '' : '';
  }
  function canOpenQuestion(q) {return Boolean(subjectForQuestion(q) && moduleForQuestion(q));}
  function fetchJSON(path) {
    return SukaphaStore.fetchResource(path, { cache: 'no-cache' }).then(function (res) {
      if (!res.ok) throw new Error('HTTP ' + res.status + ' loading ' + path);
      return res.json();
    });
  }

  function loadSubjectData(code, forceReload) {
    var cfg = SUBJECTS[code], state = getState(code);
    if (!cfg || !state) return Promise.reject(new Error('Unsupported flashcard subject'));
    if (state.loaded && !forceReload) return Promise.resolve(state);
    if (state.loading) return state.loadingPromise;
    state.loading = true;
    state.error = null;
    var path = 'data/flashcards/' + cfg.file;
    state.loadingPromise = Promise.all([
      fetchJSON(path+'.json'),fetchJSON(path+'-relationships.json'),fetchJSON(path+'-question-mappings.json')
    ]).then(function(results){
      var bank=results[0], rel=results[1], qm=results[2];
      if (bank.subject_code !== code || rel.subject_code !== code || qm.subject_code !== code) throw new Error('Flashcard subject mismatch');
      var byId={}, byModule={};
      (bank.cards || []).forEach(function(c){
        byId[c.card_id]=c;
        (byModule[c.recall_module_id] || (byModule[c.recall_module_id]=[])).push(c);
      });
      state.cardsById=byId;
      state.cardsByModule=byModule;
      state.relationships=rel.relationships || {};
      state.questionMappings=qm.mappings || {};
      if (global.FlashcardScheduler && global.FlashcardScheduler.refreshBankCards) global.FlashcardScheduler.refreshBankCards(byId);
      state.loaded=true;
      state.loading=false;
      return state;
    }).catch(function(err){
      state.loading=false;
      state.error=String(err && err.message || err);
      console.warn('[FlashcardEngine] Dataset load failed:', code, state.error);
      throw err;
    });
    return state.loadingPromise;
  }
  function loadPolityData(forceReload) {return loadSubjectData('POL',forceReload);}
  function loadHistoryData(forceReload) {return loadSubjectData('HIS',forceReload);}
  function loadEconomyData(forceReload) {return loadSubjectData('ECO',forceReload);}
  function loadGeographyData(forceReload) {return loadSubjectData('GEO',forceReload);}

  function buildQuestionCard(question) {
    if (!SukaphaEligibility.eligible(question)) return null;
    var code=subjectForQuestion(question), cfg=SUBJECTS[code];
    if (!cfg) return null;
    var mapping=getState(code).questionMappings[question.id];
    if (mapping && mapping.eligible_question_card === false) return null;
    if (code === 'HIS' && (['unverified','provisional'].includes(question.answerStatus) || ['needs_source_review','review_candidate','reconstructed_source'].includes(question.qaStatus))) return null;
    if ((code === 'ECO' || code === 'GEO') && (['unverified','provisional','dropped'].includes(question.answerStatus) || ['needs_source_review','review_candidate','reconstructed_source','reconstructed_secondary','official_drop'].includes(question.qaStatus))) return null;
    var ans = String(question.answer || '').trim().toUpperCase();
    if (!['A', 'B', 'C', 'D'].includes(ans)) return null;
    var opts = question.options || {};
    if((code==='HIS' || code==='ECO' || code==='GEO') && !opts[ans]) return null;
    var fullAns = opts[ans] || ans;
    return {
      card_id: 'QFC-' + question.id,
      subject: cfg.name,
      subject_code: code,
      parent_topic_id: question[cfg.keyPrefix+'ParentId'] || '',
      microtopic_id: question[cfg.keyPrefix+'MicroId'] || '',
      card_category: 'question',
      front: [question.stem || ''].concat(['A','B','C','D'].filter(function(k){return opts[k];}).map(function(k){return k + '. ' + opts[k];})).join('\n'),
      back: (question.answerStatus === 'best_estimated' ? 'Best estimated answer (not official): ' : question.answerStatus === 'official_provisional' ? 'APSC provisional answer (not final): ' : question.answerStatus === 'secondary_key_aligned' ? 'Supplied secondary key (not official): ' : '') + ans + '. ' + fullAns,
      explanation: question.expl || '',
      recall_module_id: moduleForQuestion(question),
      module_title: question[cfg.keyPrefix+'MicroTitle'] || question.microtopic || '',
      source_reference: [question.exam, 'Q'+(question.paperProvenance?.find(p=>String(p.paperId).startsWith('upsc-cse-'))?.position || question.qnum)].join(' · ') + ((code==='HIS' || code==='ECO' || code==='GEO') && question.answerStatus !== 'verified' ? ' · Existing answer key; not independently verified' : ''),
      source_question_id: question.id,
      exam_eligibility: [question.exam || 'PYQ']
    };
  }

  function recommendForQuestion(question, attemptContext) {
    var ctx = attemptContext || {};
    var qid = question && question.id ? question.id : '';
    var state = getState(subjectForQuestion(question));
    if (!state) throw new Error('Unsupported flashcard question');
    var mapping = state.questionMappings[qid] || null;
    var qCard = buildQuestionCard(question);
    var recIds = (mapping && mapping.recommended_concept_card_ids) ? mapping.recommended_concept_card_ids.slice() : [];
    var moduleId = (mapping && mapping.module_id) || moduleForQuestion(question) || '';
    var rel = state.relationships[moduleId] || {};

    var seen = {};
    var pushUnique = function (arr, c) {
      if (!c || !c.card_id || seen[c.card_id]) return;
      seen[c.card_id] = true;
      arr.push(c);
    };

    var core = [], related = [], confused = [], exceptions = [];

    // 1. Exact question-specific mapping
    recIds.forEach(function (cid) {
      var c = state.cardsById[cid];
      if (!c) return;
      if (c.card_category === 'core_concept' || c.card_category === 'constitutional_provision') pushUnique(core, c);
      else if (c.card_category === 'misconception' || c.card_category === 'comparative') pushUnique(confused, c);
      else if (c.card_category === 'exception') pushUnique(exceptions, c);
      else pushUnique(related, c);
    });

    // 2. Module fallback / enrichment
    (state.cardsByModule[moduleId] || []).forEach(function (c) {
      if (c.card_category === 'core_concept' || c.card_category === 'constitutional_provision') pushUnique(core, c);
      else if (c.card_category === 'misconception' || c.card_category === 'comparative') pushUnique(confused, c);
      else if (c.card_category === 'exception') pushUnique(exceptions, c);
      else pushUnique(related, c);
    });

    // 3. Adjacent module cards
    (rel.adjacent_concepts || []).forEach(function (adjMid) {
      var adjCards = state.cardsByModule[adjMid] || [];
      if (adjCards[0]) pushUnique(related, adjCards[0]);
    });

    // Deterministic performance-based ordering
    var outcome = ctx.outcome || 'unknown';
    var orderedSections = {
      originalQuestion: qCard && (!mapping || mapping.eligible_question_card !== false) ? qCard : null,
      coreConcepts: core.slice(0, outcome === 'incorrect' ? 4 : 3),
      relatedConcepts: related.slice(0, outcome === 'correct' ? 3 : 2),
      commonlyConfused: confused.slice(0, 3),
      exceptions: exceptions.slice(0, 2),
      moduleId: moduleId,
      mappingLevel: mapping ? mapping.mapping_level : 'broad_fallback',
      ineligibleReason: (mapping && mapping.eligible_question_card === false) ? mapping.ineligible_reason : null
    };
    return orderedSections;
  }

  function getRelatedPYQsForCards(selectedCards, allQuestions, attemptedIds, limit) {
    var lim = limit || 10;
    var attempted = attemptedIds || {};
    var targetModules = {};
    (selectedCards || []).forEach(function (c) {
      if (c && c.recall_module_id) targetModules[c.recall_module_id] = true;
    });
    var fresh = [], repeat = [];
    (allQuestions || []).forEach(function (q) {
      if (!canOpenQuestion(q)) return;
      var ans = String(q.answer || '').trim().toUpperCase();
      if (!['A', 'B', 'C', 'D'].includes(ans)) return;
      if (!targetModules[moduleForQuestion(q)] || !buildQuestionCard(q)) return;
      if (attempted[q.id]) repeat.push(q);
      else fresh.push(q);
    });
    var chosen = fresh.slice(0, lim);
    var mode = 'fresh';
    if (chosen.length === 0 && repeat.length > 0) {
      chosen = repeat.slice(0, lim);
      mode = 'repeat';
    }
    return { mode: mode, questions: chosen, freshCount: fresh.length, repeatCount: repeat.length };
  }

  global.FlashcardEngine = {
    state: states.POL, // legacy Polity API retained
    getState:getState,
    loadSubjectData:loadSubjectData,
    loadHistoryData:loadHistoryData,
    loadEconomyData:loadEconomyData,
    loadGeographyData:loadGeographyData,
    subjectForQuestion:subjectForQuestion,
    subjectForModule:subjectForModule,
    canOpenQuestion:canOpenQuestion,
    loadPolityData: loadPolityData,
    buildQuestionCard: buildQuestionCard,
    recommendForQuestion: recommendForQuestion,
    getRelatedPYQsForCards: getRelatedPYQsForCards
  };
})(typeof window !== 'undefined' ? window : globalThis);
