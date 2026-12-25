/**
 * Sukapha's Parishram — Deterministic Spaced-Repetition Scheduler (V1)
 * Universal, subject-agnostic, zero-AI client-side scheduler.
 * Storage key: sukapha_flashcards_v1
 */
(function (global) {
  'use strict';

  var STORAGE_KEY = 'sukapha_flashcards_v1';
  var SCHEMA_VERSION = '1.0.0';
  var DEFAULT_INTERVALS = [1, 3, 7, 14, 30, 60]; // days

  function todayISO(refDate) {
    var d = refDate ? new Date(refDate) : new Date();
    var y = d.getFullYear();
    var m = String(d.getMonth() + 1).padStart(2, '0');
    var day = String(d.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + day;
  }

  function addDaysISO(dateISO, days) {
    var parts = String(dateISO || todayISO()).split('-');
    var d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    d.setDate(d.getDate() + Number(days || 0));
    return todayISO(d);
  }

  function createEmptyStore() {
    return {
      schema_version: SCHEMA_VERSION,
      updated_at: new Date().toISOString(),
      cards: {}
    };
  }

  function safeLoadStore() {
    try {
      if (typeof SukaphaStore === 'undefined') return createEmptyStore();
      var raw = SukaphaStore.getItem(STORAGE_KEY);
      if (!raw) return createEmptyStore();
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object' || !parsed.cards || typeof parsed.cards !== 'object') {
        return createEmptyStore();
      }
      return parsed;
    } catch (err) {
      console.warn('[FlashcardScheduler] Corrupted or unavailable storage, starting clean:', err);
      return createEmptyStore();
    }
  }

  function safeSaveStore(store) {
    try {
      if (typeof SukaphaStore === 'undefined') return false;
      store.updated_at = new Date().toISOString();
      SukaphaStore.setItem(STORAGE_KEY, JSON.stringify(store));
      return true;
    } catch (err) {
      console.warn('[FlashcardScheduler] Storage write failed (quota/unavailable):', err);
      return false;
    }
  }

  function scheduleNext(cardState, rating, refDateISO, customIntervals) {
    var intervals = Array.isArray(customIntervals) && customIntervals.length ? customIntervals : DEFAULT_INTERVALS;
    var baseDate = refDateISO || todayISO();
    var state = Object.assign({
      intervalIndex: -1,
      interval: 0,
      reviewCount: 0,
      lapseCount: 0,
      learningState: 'new',
      history: []
    }, cardState || {});

    var idx = Number.isInteger(state.intervalIndex) ? state.intervalIndex : -1;
    var r = String(rating || 'good').toLowerCase();
    var nextIdx = idx;
    var nextInterval = intervals[0];
    var nextLearningState = state.learningState;

    if (r === 'again') {
      nextIdx = 0;
      nextInterval = intervals[0];
      state.lapseCount = (state.lapseCount || 0) + 1;
      nextLearningState = 'learning';
    } else if (r === 'hard') {
      nextIdx = Math.max(0, idx);
      nextInterval = intervals[nextIdx];
      nextLearningState = state.reviewCount >= 1 ? 'learning' : 'learning';
    } else if (r === 'good') {
      nextIdx = Math.min(intervals.length - 1, idx + 1);
      nextInterval = intervals[nextIdx];
      nextLearningState = nextIdx >= 2 ? 'maintenance' : 'learning';
    } else if (r === 'easy') {
      nextIdx = Math.min(intervals.length - 1, idx + 2);
      nextInterval = intervals[nextIdx];
      nextLearningState = nextIdx >= 2 ? 'maintenance' : 'learning';
    } else {
      throw new Error('Invalid rating: ' + rating);
    }

    state.intervalIndex = nextIdx;
    state.interval = nextInterval;
    state.reviewCount = (state.reviewCount || 0) + 1;
    state.lastReviewDate = baseDate;
    state.nextReviewDate = addDaysISO(baseDate, nextInterval);
    state.learningState = nextLearningState;
    state.history = Array.isArray(state.history) ? state.history.slice(-100) : [];
    state.history.push({ date: baseDate, rating: r, interval: nextInterval });
    return state;
  }

  function addCard(cardPayload) {
    if (!cardPayload || !cardPayload.card_id) return { added: false, reason: 'invalid_card' };
    var store = safeLoadStore();
    if (store.cards[cardPayload.card_id]) {
      return { added: false, reason: 'duplicate', card: store.cards[cardPayload.card_id] };
    }
    var today = todayISO();
    var entry = {
      card_id: cardPayload.card_id,
      subject: cardPayload.subject || 'Polity & Governance',
      subject_code: cardPayload.subject_code || 'POL',
      parent_topic_id: cardPayload.parent_topic_id || '',
      microtopic_id: cardPayload.microtopic_id || '',
      card_category: cardPayload.card_category || 'core_concept',
      module_title: cardPayload.module_title || '',
      source_reference: cardPayload.source_reference || '',
      source_url: cardPayload.source_url || '',
      content_version: cardPayload.content_version || '1.0.0',
      front: cardPayload.front || '',
      back: cardPayload.back || '',
      explanation: cardPayload.explanation || '',
      recall_module_id: cardPayload.recall_module_id || '',
      source_question_id: cardPayload.source_question_id || '',
      origin_tag: cardPayload.origin_tag || 'manual',
      exam_eligibility: cardPayload.exam_eligibility || ['UPSC', 'APSC'],
      createdAt: today,
      lastReviewDate: null,
      nextReviewDate: today,
      interval: 0,
      intervalIndex: -1,
      reviewCount: 0,
      lapseCount: 0,
      learningState: 'new',
      suspended: false,
      important: false,
      personalNote: '',
      history: []
    };
    store.cards[entry.card_id] = entry;
    if (!safeSaveStore(store)) return { added: false, reason: "storage_failed" };
    return { added: true, card: entry };
  }

  // Refresh academic text on saved concept cards without mutating review history or due dates.
  function refreshBankCards(cardsById) {
    var store = safeLoadStore(), changed = false;
    Object.keys(store.cards).forEach(function(id){
      var old = store.cards[id], fresh = cardsById[id];
      if (!fresh || old.content_version === fresh.content_version) return;
      ['front','back','explanation','module_title','source_reference','source_url','card_category','content_version'].forEach(function(key){
        old[key] = fresh[key] || '';
      });
      changed = true;
    });
    return !changed || safeSaveStore(store);
  }

  function reviewCard(cardId, rating, refDateISO) {
    var store = safeLoadStore();
    if (!store.cards[cardId]) return null;
    store.cards[cardId] = scheduleNext(store.cards[cardId], rating, refDateISO);
    safeSaveStore(store);
    return store.cards[cardId];
  }

  function updateCardMeta(cardId, patch) {
    var store = safeLoadStore();
    if (!store.cards[cardId]) return null;
    var allowed = ['personalNote', 'important', 'suspended'];
    allowed.forEach(function (k) {
      if (Object.prototype.hasOwnProperty.call(patch, k)) {
        store.cards[cardId][k] = patch[k];
      }
    });
    safeSaveStore(store);
    return store.cards[cardId];
  }

  function removeCard(cardId) {
    var store = safeLoadStore();
    if (!store.cards[cardId]) return false;
    delete store.cards[cardId];
    safeSaveStore(store);
    return true;
  }

  function clearAll() {
    var empty = createEmptyStore();
    safeSaveStore(empty);
    return true;
  }

  function getStats(refDateISO) {
    var store = safeLoadStore();
    var today = refDateISO || todayISO();
    var stats = {
      total: 0, dueToday: 0, overdue: 0, newCards: 0,
      learning: 0, frequentlyForgotten: 0, maintenance: 0,
      suspended: 0, bySubject: {}
    };
    Object.keys(store.cards).forEach(function (id) {
      var c = store.cards[id];
      stats.total++;
      var subj = c.subject || 'Other';
      stats.bySubject[subj] = (stats.bySubject[subj] || 0) + 1;
      if (c.suspended) { stats.suspended++; return; }
      if (c.learningState === 'new') stats.newCards++;
      else if (c.learningState === 'maintenance') stats.maintenance++;
      else stats.learning++;
      if ((c.lapseCount || 0) >= 2) stats.frequentlyForgotten++;
      if (c.nextReviewDate && c.nextReviewDate < today) stats.overdue++;
      if (c.nextReviewDate && c.nextReviewDate <= today) stats.dueToday++;
    });
    return stats;
  }

  function exportAnkiTSV() {
    var store = safeLoadStore();
    var clean = function (s) {
      return String(s || '').replace(/\t/g, ' ').replace(/\r?\n/g, '<br>');
    };
    var lines = ['Front\tBack\tSubject\tTopic\tMicrotopic\tCategory'];
    Object.keys(store.cards).forEach(function (id) {
      var c = store.cards[id];
      var back = c.back + (c.explanation ? '<br><br>' + c.explanation : '');
      lines.push([
        clean(c.front), clean(back), clean(c.subject),
        clean(c.parent_topic_id), clean(c.microtopic_id), clean(c.card_category)
      ].join('\t'));
    });
    return lines.join('\n');
  }

  function exportBackup() {
    return safeLoadStore();
  }

  function importBackup(data) {
    if (!data || typeof data !== 'object' || !data.cards || typeof data.cards !== 'object') {
      return { ok: false, reason: 'invalid_backup' };
    }
    var store = safeLoadStore();
    var merged = 0;
    Object.keys(data.cards).forEach(function (id) {
      if (!store.cards[id]) {
        store.cards[id] = data.cards[id];
        merged++;
      }
    });
    safeSaveStore(store);
    return { ok: true, merged: merged, total: Object.keys(store.cards).length };
  }

  global.FlashcardScheduler = {
    STORAGE_KEY: STORAGE_KEY,
    DEFAULT_INTERVALS: DEFAULT_INTERVALS,
    todayISO: todayISO,
    addDaysISO: addDaysISO,
    loadStore: safeLoadStore,
    saveStore: safeSaveStore,
    scheduleNext: scheduleNext,
    addCard: addCard,
    refreshBankCards: refreshBankCards,
    reviewCard: reviewCard,
    updateCardMeta: updateCardMeta,
    removeCard: removeCard,
    clearAll: clearAll,
    getStats: getStats,
    exportAnkiTSV: exportAnkiTSV,
    exportBackup: exportBackup,
    importBackup: importBackup
  };
})(typeof window !== 'undefined' ? window : globalThis);
