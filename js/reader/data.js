  function assetUrl(path) {
    const map = window.ASSET_URLS;
    if (map && Object.prototype.hasOwnProperty.call(map, path)) return map[path];
    return path;
  }

  function flatArticles() {
    const list = [];
    (state.catalog.volumes || []).forEach(function (vol) {
      vol.articles.forEach(function (art) { list.push(art); });
    });
    return list;
  }

  function renjianArticles() {
    const vol = state.renjian && state.renjian.volumes && state.renjian.volumes[0];
    return vol ? vol.articles : [];
  }

  function isRenjianId(id) {
    return /^h\d{2}-\d{2}$/.test(id || "");
  }

  function zztjArticles() {
    const list = [];
    ((state.zztj && state.zztj.volumes) || []).forEach(function (vol) {
      vol.articles.forEach(function (art) { list.push(art); });
    });
    return list;
  }

  function shijiArticles() {
    const list = [];
    ((state.shiji && state.shiji.volumes) || []).forEach(function (vol) {
      vol.articles.forEach(function (art) { list.push(art); });
    });
    return list;
  }

  function isShijiId(id) {
    return /^s\d{3}$/.test(id || "");
  }

  function isZztjId(id) {
    return /^z\d{2}-\d{2}$/.test(id || "");
  }

  function isDaodeId(id) {
    return /^d\d{2}-\d{2}$/.test(id || "");
  }

  function isLunyuId(id) {
    return /^l\d{2}-\d{2}$/.test(id || "");
  }

  function classicArticles(which) {
    const data = which === "daode" ? state.daode : state.lunyu;
    const list = [];
    ((data && data.volumes) || []).forEach(function (vol) {
      vol.articles.forEach(function (art) { list.push(art); });
    });
    return list;
  }

  function articleList(id) {
    if (isZztjId(id)) return zztjArticles();
    if (isShijiId(id)) return shijiArticles();
    if (isRenjianId(id)) return renjianArticles();
    if (isDaodeId(id)) return classicArticles("daode");
    if (isLunyuId(id)) return classicArticles("lunyu");
    return flatArticles();
  }

  function bookNameFor(id) {
    if (isZztjId(id)) return "资治通鉴";
    if (isShijiId(id)) return "史记";
    if (isRenjianId(id)) return "人间词话";
    if (isDaodeId(id)) return "道德经";
    if (isLunyuId(id)) return "论语";
    return "古文观止";
  }

  function learnedIn(list) {
    return list.filter(function (art) { return state.progress.learned[art.id]; }).length;
  }

  function findArticleMeta(id) {
    const lists = [articleList(id), flatArticles(), renjianArticles(), zztjArticles(), shijiArticles()];
    for (let i = 0; i < lists.length; i += 1) {
      const found = lists[i].find(function (art) { return art.id === id; });
      if (found) return found;
    }
    return null;
  }

  function neighbors(id) {
    const list = articleList(id);
    const i = list.findIndex(function (art) { return art.id === id; });
    return { prev: i > 0 ? list[i - 1] : null, next: i >= 0 && i < list.length - 1 ? list[i + 1] : null };
  }

  function skeleton(label) {
    main.innerHTML =
      "<div class='loading' aria-busy='true' aria-live='polite'>" +
      "<div class='sk sk-kicker'></div><div class='sk sk-title'></div>" +
      "<div class='sk sk-line'></div><div class='sk sk-line'></div><div class='sk sk-line short'></div>" +
      "<p>" + label + "</p></div>";
  }

  async function boot() {
    skeleton("正在载入");
    const [catalog, books] = await Promise.all([
      fetchJson("data/catalog.json"), fetchJson("data/books.json"),
    ]);
    state.catalog = catalog;
    state.books = books;
    const last = state.progress.last;
    if (last && ARTICLE_ID.test(last) && !isShijiId(last)) state.openVol = Number(last.slice(1, 3));
    return route();
  }

  function bookKey(id) {
    if (isZztjId(id)) return "zztj";
    if (isShijiId(id)) return "shiji";
    if (isRenjianId(id)) return "renjian";
    if (isDaodeId(id)) return "daode";
    if (isLunyuId(id)) return "lunyu";
    return null;
  }

  // Share in-flight requests across navigation. Failed requests are retryable.
  const pendingData = new Map();
  function loadData(key, name = key) {
    if (state[key]) return Promise.resolve(state[key]);
    if (!pendingData.has(key)) {
      const request = fetchJson("data/" + name + ".json").then(function (data) {
        state[key] = key === "dict" ? data.chars : data;
        return state[key];
      }).finally(function () { pendingData.delete(key); });
      pendingData.set(key, request);
    }
    return pendingData.get(key);
  }

  function optionalData(key, name) {
    return loadData(key, name).catch(function () { return null; });
  }

  function loadFilters() {
    return Promise.all([optionalData("grades"), optionalData("famousIndex", "reader/famous-index")]);
  }

  function refreshPopup() {
    const open = state.popupTok;
    if (!open) return;
    const anchor = open.anchor && open.anchor.isConnected ? open.anchor : null;
    openPopup(open.tok, open.index, anchor);
  }

  const POETRY = {
    tang: { label: "唐诗", unit: "首" },
    ci: { label: "宋词", unit: "首" },
    ke: { label: "课文", unit: "篇" },
  };

  async function fetchJson(path) {
    const response = await fetch(assetUrl(path));
    if (!response.ok) throw new Error("HTTP " + response.status + ": " + path);
    return response.json();
  }
