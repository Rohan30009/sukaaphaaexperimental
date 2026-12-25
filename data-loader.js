/* ==========================================================================
 * Sukapha Studies — Static Dataset Loader (data-loader.js)
 *
 * Eagerly loads external academic JSON datasets via SukaphaStore.fetchResource() using relative
 * paths compatible with root domains and GitHub Pages project subpaths.
 *
 * Design guarantees:
 *   - Retains loaded datasets in memory for the full session.
 *   - Deduplicates concurrent/repeat requests (no redundant fetches/parsing).
 *   - Uses normal browser HTTP caching (no custom persistent cache / SW / IDB).
 *   - Never allows partial initialization: rejects if any dataset fails.
 *   - Supports clean retry after transient network/file errors.
 * ========================================================================== */
(function (global) {
  "use strict";

  const MANIFEST = Object.freeze({
    // Question banks
    prelims: "./data/questions/prelims.json",
    apscMains: "./data/questions/apsc_mains.json",
    upscMains: "./data/questions/upsc_mains.json",
    assamHistory: "./data/questions/assam_history.json",

    recallIndex: "./data/recall/index.json",
    // Subject & exam taxonomies
    prelimsTaxonomy: "./data/taxonomy/prelims.json",
    assamHistoryTaxonomy: "./data/taxonomy/assam_history.json",

    // Per-subject recall banks, source indexes (kept separate from recall content) and taxonomies
    ...Object.fromEntries(global.SukaphaSubjects.list.flatMap(function (s) {
      return [[s.id + "Recall", "./" + s.recall], [s.id + "Sources", "./" + s.sources], [s.id + "Taxonomy", "./" + s.taxonomy]];
    })),
  });

  // Session-scoped in-memory caches
  const _dataCache = Object.create(null);     // key -> parsed JSON value
  const _inFlight = Object.create(null);      // key -> Promise<any>
  const _bundlePromises = new Map();                 // deduplicates concurrent loadAll()
  const loadedScripts = new Set();
  const ESSENTIAL = Object.keys(MANIFEST).filter(k => !k.endsWith("Recall") && !k.endsWith("Sources"));
  const DATA_VERSION = "v6-20261222-upsc-demo1";
  let _scriptsInjected = false;               // prevents duplicate app bootstrap

  function validatePayload(key, url, data) {
    if (data === null || typeof data !== "object") {
      throw new Error("Invalid JSON structure for " + key + " (" + url + ")");
    }
    if (Array.isArray(data) && data.length === 0) {
      throw new Error("Unexpected empty array in " + key + " (" + url + ")");
    }
    if (key === "prelims" && !Array.isArray(data)) {
      throw new Error("Expected array in " + key + " (" + url + ")");
    }
    if (key === "recallIndex" && !global.SukaphaSubjects.list.every(s => data[s.id] && data[s.id].modules)) throw new Error("Invalid recall catalogue");
    if (key.endsWith("Recall") && (!data.modules || typeof data.modules !== "object")) {
      throw new Error("Missing modules object in " + key + " (" + url + ")");
    }
    return data;
  }

  function loadDataset(key) {
    if (!Object.prototype.hasOwnProperty.call(MANIFEST, key)) {
      return Promise.reject(new Error("Unknown dataset key: " + key));
    }
    if (Object.prototype.hasOwnProperty.call(_dataCache, key)) {
      return Promise.resolve(_dataCache[key]);
    }
    if (_inFlight[key]) {
      return _inFlight[key];
    }

    const url = MANIFEST[key];
    const req = SukaphaStore.fetchResource(url + "?v=" + DATA_VERSION, {cache:"no-cache"})
      .then(function (response) {
        if (!response.ok) {
          throw new Error("HTTP " + response.status + " " + response.statusText + " while loading " + url);
        }
        return response.text();
      })
      .then(function (rawText) {
        let parsed;
        try {
          parsed = JSON.parse(rawText);
        } catch (parseErr) {
          throw new Error("Invalid JSON in " + url + ": " + parseErr.message);
        }
        return validatePayload(key, url, parsed);
      })
      .then(function (validated) {
        _dataCache[key] = validated;
        delete _inFlight[key];
        return validated;
      })
      .catch(function (err) {
        delete _inFlight[key];
        throw err;
      });

    _inFlight[key] = req;
    return req;
  }

  function loadAll(onProgress, keys = Object.keys(MANIFEST)) {

    // Return cached result immediately if everything is already loaded
    if (keys.every(function (k) { return Object.prototype.hasOwnProperty.call(_dataCache, k); })) {
      if (typeof onProgress === "function") onProgress(keys.length, keys.length);
      return Promise.resolve(getAll());
    }

    // Deduplicate concurrent startup calls
    const signature = keys.slice().sort().join("|");
    if (_bundlePromises.has(signature)) return _bundlePromises.get(signature);

    let completed = 0;
    const failures = [];

    const tasks = keys.map(function (key) {
      return loadDataset(key)
        .then(function () {
          completed += 1;
          if (typeof onProgress === "function") {
            try { onProgress(completed, keys.length, key); } catch (_) {}
          }
        })
        .catch(function (err) {
          failures.push({ key: key, url: MANIFEST[key], message: err.message || String(err) });
        });
    });

    const bundlePromise = Promise.all(tasks)
      .then(function () {
        _bundlePromises.delete(signature);
        if (failures.length > 0) {
          const err = new Error(
            "Failed to load " + failures.length + " of " + keys.length + " academic dataset file(s)."
          );
          err.failures = failures;
          throw err;
        }
        return getAll();
      })
      .catch(function (err) {
        _bundlePromises.delete(signature);
        throw err;
      });

    _bundlePromises.set(signature,bundlePromise);
    return bundlePromise;
  }

  function get(key) {
    if (!Object.prototype.hasOwnProperty.call(_dataCache, key)) {
      throw new Error("Dataset not loaded: " + key);
    }
    return _dataCache[key];
  }

  function getAll() {
    const copy = Object.create(null);
    const keys = Object.keys(MANIFEST);
    for (let i = 0; i < keys.length; i += 1) {
      const k = keys[i];
      if (!Object.prototype.hasOwnProperty.call(_dataCache, k)) {
        if (ESSENTIAL.includes(k)) throw new Error("Missing essential dataset: " + k);
        continue;
      }
      copy[k] = _dataCache[k];
    }
    return copy;
  }

  function isLoaded() {
    return Object.keys(MANIFEST).every(function (k) {
      return Object.prototype.hasOwnProperty.call(_dataCache, k);
    });
  }

  // ---- UI Overlay helpers ----
  function getOverlay() {
    return document.getElementById("ss-loader-overlay");
  }

  function setLoadingProgress(done, total) {
    const pct = total > 0 ? Math.round((done / total) * 100) : 0;
    const bar = document.getElementById("ss-loader-bar");
    const txt = document.getElementById("ss-loader-status");
    if (bar) bar.style.width = pct + "%";
    if (txt) txt.textContent = "Loading academic datasets (" + done + " / " + total + ")…";
  }

  function showLoadingState() {
    const ov = getOverlay();
    if (!ov) return;
    ov.style.display = "flex";
    const loadingBox = document.getElementById("ss-loader-loading");
    const errorBox = document.getElementById("ss-loader-error");
    if (loadingBox) loadingBox.style.display = "block";
    if (errorBox) errorBox.style.display = "none";
    setLoadingProgress(0, ESSENTIAL.length);
  }

  function showErrorState(err, onRetry) {
    const ov = getOverlay();
    if (!ov) return;
    ov.style.display = "flex";
    const loadingBox = document.getElementById("ss-loader-loading");
    const errorBox = document.getElementById("ss-loader-error");
    const msgEl = document.getElementById("ss-loader-error-msg");
    const listEl = document.getElementById("ss-loader-error-list");
    const retryBtn = document.getElementById("ss-loader-retry");

    if (loadingBox) loadingBox.style.display = "none";
    if (errorBox) errorBox.style.display = "block";
    if (msgEl) msgEl.textContent = err && err.message ? err.message : "Could not load academic datasets.";

    if (listEl) {
      listEl.innerHTML = "";
      const failures = (err && Array.isArray(err.failures)) ? err.failures : [];
      failures.slice(0, 8).forEach(function (f) {
        const li = document.createElement("li");
        li.textContent = f.url + " — " + f.message;
        listEl.appendChild(li);
      });
      if (failures.length > 8) {
        const li = document.createElement("li");
        li.textContent = "…and " + (failures.length - 8) + " more file(s).";
        listEl.appendChild(li);
      }
    }

    if (retryBtn) {
      retryBtn.onclick = function () {
        if (typeof onRetry === "function") onRetry();
      };
    }
  }

  function hideOverlay() {
    const ov = getOverlay();
    if (ov) ov.style.display = "none";
  }

  function loadScriptsSequentially(urls) {
    return urls.reduce(function (chain, src) {
      return chain.then(function () {
        if (loadedScripts.has(src)) return;
        return new Promise(function (resolve, reject) {
          const script = document.createElement("script");
          script.src = src;
          script.async = false;
          script.onload = function () { loadedScripts.add(src); resolve(); };
          script.onerror = function () {
            reject(new Error("Failed to load application script: " + src));
          };
          document.body.appendChild(script);
        });
      });
    }, Promise.resolve());
  }

  function bootstrap(scriptUrls) {
    if (_scriptsInjected) {
      hideOverlay();
      return Promise.resolve();
    }

    showLoadingState();

    return loadAll(setLoadingProgress, ESSENTIAL)
      .then(function () {
        if (_scriptsInjected) return;
        return loadScriptsSequentially(scriptUrls);
      })
      .then(function () {
        _scriptsInjected = true;
        hideOverlay();
      })
      .catch(function (err) {
        console.error("[SukaphaDataLoader]", err);
        showErrorState(err, function () {
          bootstrap(scriptUrls);
        });
      });
  }

  global.SukaphaDataLoader = Object.freeze({
    MANIFEST: MANIFEST,
    DATA_VERSION,
    loadEssential: onProgress => loadAll(onProgress, ESSENTIAL),
    loadDataset: loadDataset,
    loadAll: loadAll,
    get: get,
    getAll: getAll,
    isLoaded: isLoaded,
    bootstrap: bootstrap,
  });
})(window);
