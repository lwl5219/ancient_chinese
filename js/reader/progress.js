  function normalizeProgress(value) {
    const raw = value && typeof value === "object" && !Array.isArray(value) ? value : {};
    const learned = {};
    Object.keys(raw.learned || {}).forEach(function (id) {
      if (ARTICLE_ID.test(id) && Number.isFinite(raw.learned[id]) && raw.learned[id] > 0) learned[id] = raw.learned[id];
    });
    const collections = {};
    ["tang", "ci", "ke"].forEach(function (kind) {
      const id = raw.collections && raw.collections[kind];
      if (typeof id === "string" && /^[a-z0-9-]+$/.test(id)) collections[kind] = id;
    });
    return {
      learned: learned, collections: collections,
      font: raw.font === "t" ? "t" : "s", mode: raw.mode === "study" ? "study" : "read",
      sentenceSet: !!raw.sentenceSet, sentence: raw.sentenceSet ? !!raw.sentence : true,
      pinyinSet: !!raw.pinyinSet, pinyin: raw.pinyinSet ? !!raw.pinyin : true,
      last: typeof raw.last === "string" && ARTICLE_ID.test(raw.last) ? raw.last : "",
      lastGwgz: typeof raw.lastGwgz === "string" && /^v\d{2}-\d{2}$/.test(raw.lastGwgz) ? raw.lastGwgz : "",
    };
  }

  function progressFields(progress) {
    const fields = {};
    PROGRESS_FIELDS.forEach(function (key) { fields[key] = progress[key]; });
    ["learned", "collections"].forEach(function (group) {
      Object.keys(progress[group] || {}).forEach(function (id) { fields[group + ":" + id] = progress[group][id]; });
    });
    return fields;
  }

  function applyProgressField(progress, key, value) {
    const parts = key.split(":");
    if (parts.length === 1 && PROGRESS_FIELDS.indexOf(key) >= 0) progress[key] = value;
    else if (parts.length === 2 && (parts[0] === "learned" || parts[0] === "collections") && /^[a-z0-9-]+$/.test(parts[1])) {
      if (value === null) delete progress[parts[0]][parts[1]];
      else progress[parts[0]][parts[1]] = value;
    }
  }

  // Reading data belongs to the reader. Display preferences stay device-wide.
  function progressKey(field) {
    const personal = /^(?:last|lastGwgz|learned:|collections:)/.test(field);
    return PROGRESS_PREFIX + (personal && historyUser ? historyUser + ":" : "") + field;
  }

  // One-time adoption: reading progress saved before per-account storage has no owner.
  // The account already signed in on this device when the new code first runs keeps it;
  // any other account starts empty, so one account's marks never show up for another.
  function adoptLegacyProgress(userId) {
    if (!userId) return;
    try {
      const owner = localStorage.getItem("gwgz-progress-owner-v1");
      if (owner !== null) return;
      localStorage.setItem("gwgz-progress-owner-v1", userId);
      const ownPrefix = PROGRESS_PREFIX + userId + ":";
      const copies = [];
      let legacy = {};
      try { legacy = normalizeProgress(JSON.parse(localStorage.getItem(KEY) || "{}")); } catch (_) { /* Ignore corrupt legacy data. */ }
      const fields = progressFields(legacy);
      for (let i = 0; i < localStorage.length; i += 1) {
        const key = localStorage.key(i);
        if (!key || key.indexOf(PROGRESS_PREFIX) !== 0) continue;
        const field = key.slice(PROGRESS_PREFIX.length);
        if (!/^(?:last|lastGwgz|learned:|collections:)/.test(field)) continue;
        copies.push([field, localStorage.getItem(key)]);
      }
      Object.keys(fields).forEach(function (field) {
        if (/^(?:last|learned:|collections:)/.test(field) && fields[field] !== undefined && fields[field] !== "") {
          copies.push([field, JSON.stringify(fields[field])]);
        }
      });
      copies.forEach(function (pair) {
        const target = ownPrefix + pair[0];
        if (pair[1] !== null && localStorage.getItem(target) === null) localStorage.setItem(target, pair[1]);
      });
    } catch (_) { /* Storage can be unavailable; reading remains usable. */ }
  }

  function loadProgress(fallback) {
    let progress = normalizeProgress(fallback);
    try {
      try { progress = normalizeProgress(JSON.parse(localStorage.getItem(KEY) || "{}")); } catch (_) { /* Ignore corrupt legacy data. */ }
      if (historyUser) {
        progress.learned = {};
        progress.collections = {};
        progress.last = progress.lastGwgz = "";
      }
      for (let i = 0; i < localStorage.length; i += 1) {
        const key = localStorage.key(i);
        if (!key || key.indexOf(PROGRESS_PREFIX) !== 0) continue;
        const field = key.slice(PROGRESS_PREFIX.length).replace(/^[a-f0-9]{32}:/, "");
        if (key !== progressKey(field)) continue;
        try { applyProgressField(progress, field, JSON.parse(localStorage.getItem(key))); } catch (_) { /* Isolate a corrupt field. */ }
      }
    } catch (_) { /* Storage can be unavailable; reading remains usable. */ }
    return normalizeProgress(progress);
  }

  function showNotice(message) {
    let notice = document.getElementById("app-notice");
    if (!notice) {
      notice = document.createElement("p");
      notice.id = "app-notice";
      notice.className = "app-notice";
      notice.setAttribute("role", "status");
      document.body.appendChild(notice);
    }
    notice.textContent = message;
  }

  function saveProgress() {
    const current = progressFields(state.progress);
    const keys = new Set(Object.keys(progressBase).concat(Object.keys(current)));
    keys.forEach(function (key) {
      if (current[key] !== progressBase[key]) pendingProgress[key] = current[key] === undefined ? null : current[key];
    });
    const merged = loadProgress(state.progress);
    Object.keys(pendingProgress).forEach(function (key) {
      const value = pendingProgress[key];
      applyProgressField(merged, key, value);
      try {
        // Each field has its own key. Other tabs cannot overwrite unrelated
        // changes; null persists an explicit removal over the legacy snapshot.
        localStorage.setItem(progressKey(key), JSON.stringify(value));
        delete pendingProgress[key];
      } catch (_) {
        showNotice("浏览器未能保存进度。本页仍可阅读，未保存的更改暂留在当前页面。");
      }
    });
    state.progress = normalizeProgress(merged);
    progressBase = progressFields(state.progress);
    syncChrome();
  }

  function syncStoredProgress(event) {
    if (event.key !== null && event.key !== KEY && event.key.indexOf(PROGRESS_PREFIX) !== 0) return;
    const merged = loadProgress(state.progress);
    Object.keys(pendingProgress).forEach(function (key) { applyProgressField(merged, key, pendingProgress[key]); });
    state.progress = normalizeProgress(merged);
    progressBase = progressFields(state.progress);
    if (!state.catalog) return;
    if (state.view === "article" && state.article) renderArticle(true);
    else if (state.view === "piece" && state.piece) renderPiece(true);
    else route();
    syncChrome();
  }
