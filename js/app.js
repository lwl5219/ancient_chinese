(function () {
  "use strict";

  const ARTICLE_ID = /^(?:[vhdzl]\d{2}-\d{2}|s\d{3})$/;
  let historyUser = signedInUserId();
  const KEY = "gwgz-progress-v1";
  const PROGRESS_PREFIX = "gwgz-progress-v2:";
  const PROGRESS_FIELDS = ["font", "mode", "sentence", "sentenceSet", "last", "lastGwgz", "pinyin", "pinyinSet"];
  adoptLegacyProgress(historyUser);
  const state = {
    catalog: null,
    dict: null,
    article: null,
    progress: loadProgress(),
    query: "",
    openVol: 1,
    popupTok: null,
    view: "hub",
    books: null,
    collections: {},
    piece: null,
    kind: "",
    notes: null,
    credits: null,
    famousIndex: null,
    verseTab: "",
    proseAuthors: null,
    renjian: null,
    renjianQuery: "",
    zztj: null,
    shiji: null,
    provenance: null,
    readingPolicy: null,
    glossSources: null,
    grades: null,
    gradeFilter: "",
    famousOnly: false,
    famous: null,
    daode: null,
    lunyu: null,
    listMode: "work",
    audioManifest: null,
  };
  let progressBase = progressFields(state.progress);
  const pendingProgress = {};
  let loadToken = 0;

  const main = document.getElementById("main");
  const catalogEl = document.getElementById("catalog");
  const popup = document.getElementById("popup");
  const scrim = document.getElementById("scrim");
  const shell = document.querySelector(".shell");
  const topProgress = document.getElementById("top-progress");
  const meter = document.getElementById("top-meter-fill");

  // include reader/progress.js
  // include reader/history.js
  // include reader/data.js
  // include reader/analytics.js
  // include reader/router.js
  // include reader/catalog.js
  // include reader/historical-catalogs.js
  // include reader/filters.js
  // include reader/collections.js
  // include reader/poetry.js
  // include reader/reading-tools.js
  // include reader/article.js
  // include reader/layout.js
  // include reader/audio.js
  // include reader/pronunciation.js
  // include reader/famous.js
  // include reader/dictionary.js
  // include reader/titles.js
  // include reader/navigation.js

  function startBoot() {
    return boot().catch(function (err) {
      showLoadError(startBoot);
      console.error(err);
    });
  }
  startBoot();
})();
