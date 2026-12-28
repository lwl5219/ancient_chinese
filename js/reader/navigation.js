  function fillDock(btn, small, mainText) {
    btn.replaceChildren();
    const s = document.createElement("small");
    s.textContent = small;
    btn.appendChild(s);
    if (mainText) {
      const b = document.createElement("b");
      b.textContent = mainText;
      btn.appendChild(b);
    }
  }

  function syncChrome() {
    const hash = location.hash || "#/";
    const onArticle = state.view === "article" && /^#\/read\//.test(hash);
    const onPiece = state.view === "piece" && !!state.piece;
    const reading = (onArticle && !!state.article) || onPiece;
    const crumbs = [];
    let rail = 0;
    let tab = "home";
    const poetry = POETRY[state.kind];
    if ((state.view === "collection" || onPiece) && poetry) {
      tab = state.kind;
      if (onPiece) crumbs.push({ href: "#/" + state.kind, label: poetry.label });
    } else if (state.view === "renjian" || hash === "#/rjch") {
      tab = "rjch";
    } else if (state.view === "zztj" || hash === "#/zztj") {
      tab = "zztj";
    } else if (state.view === "shiji" || hash === "#/shiji") {
      tab = "shiji";
    } else if (state.view === "daode" || hash === "#/daode") {
      tab = "daode";
    } else if (state.view === "lunyu" || hash === "#/lunyu") {
      tab = "lunyu";
    } else if (state.view === "zjuan") {
      tab = "zztj";
      crumbs.push({ href: "#/zztj", label: "资治通鉴" });
      rail = "z";
    } else if (state.view === "book" || hash === "#/gwgz") {
      tab = "gwgz";
    } else if (state.view === "volume") {
      tab = "gwgz";
      crumbs.push({ href: "#/gwgz", label: "古文观止" });
      rail = state.openVol;
    } else if (onArticle && state.article) {
      const renjian = isRenjianId(state.article.id);
      const tongjian = isZztjId(state.article.id);
      const daode = isDaodeId(state.article.id);
      const lunyu = isLunyuId(state.article.id);
      const shiji = isShijiId(state.article.id);
      tab = shiji ? "shiji" : tongjian ? "zztj" : renjian ? "rjch" : daode ? "daode" : lunyu ? "lunyu" : "gwgz";
      if (shiji) {
        crumbs.push({ href: "#/shiji", label: "史记" });
      } else if (daode) {
        crumbs.push({ href: "#/daode", label: "道德经" });
      } else if (lunyu) {
        crumbs.push({ href: "#/lunyu", label: "论语" });
      } else if (tongjian) {
        const vol = state.openVol || 1;
        const volMeta = state.zztj && state.zztj.volumes.find(function (item) { return item.volume === vol; });
        crumbs.push({ href: "#/zztj", label: "资治通鉴" });
        crumbs.push({ href: "#/zztj/" + vol, label: volMeta ? volMeta.title : "本卷" });
        rail = "z";
      } else if (renjian) {
        crumbs.push({ href: "#/rjch", label: "人间词话" });
        rail = "rj";
      } else {
        const vol = state.openVol || 1;
        const volMeta = state.catalog && state.catalog.volumes.find(function (item) { return item.volume === vol; });
        crumbs.push({ href: "#/gwgz", label: "古文观止" });
        crumbs.push({ href: "#/gwgz/" + vol, label: volMeta ? volMeta.title : "本卷" });
        rail = vol;
      }
    }
    const crumbEl = document.getElementById("crumb");
    crumbEl.replaceChildren();
    crumbs.forEach(function (item) {
      const a = document.createElement("a");
      a.href = item.href;
      a.textContent = item.label;
      crumbEl.appendChild(a);
    });
    document.querySelector(".top").classList.toggle("has-back", crumbs.length > 0);
    syncReadTools(onArticle && state.article ? "article" : (onPiece ? "piece" : ""));
    const tabbar = document.getElementById("tabbar");
    const dock = document.getElementById("dock");
    tabbar.hidden = reading;
    dock.hidden = true;
    document.body.classList.toggle("is-reading", reading);
    document.body.classList.toggle("is-piece", onPiece);
    document.body.classList.toggle("sheet-open", reading && !!state.verseTab);
    tabbar.querySelectorAll("a").forEach(function (a) {
      a.classList.toggle("on", a.dataset.tab === tab);
    });
    const onRenjian = tab === "rjch";
    const onZztj = tab === "zztj";
    const onDaode = tab === "daode";
    const onLunyu = tab === "lunyu";
    const onShiji = tab === "shiji";
    const total = onShiji ? shijiArticles().length : onZztj ? zztjArticles().length : onRenjian ? renjianArticles().length : onDaode ? classicArticles("daode").length : onLunyu ? classicArticles("lunyu").length : (state.catalog ? state.catalog.articleCount : 0);
    const n = onShiji ? learnedIn(shijiArticles()) : onZztj ? learnedIn(zztjArticles()) : onRenjian ? learnedIn(renjianArticles()) : onDaode ? learnedIn(classicArticles("daode")) : onLunyu ? learnedIn(classicArticles("lunyu")) : learnedIn(flatArticles());
    const showMeter = (tab === "gwgz" || tab === "rjch" || tab === "zztj" || tab === "shiji" || tab === "daode" || tab === "lunyu") && total;
    topProgress.textContent = showMeter ? "已读 " + n + " / " + total : "";
    meter.style.width = showMeter ? Math.round((n / total) * 100) + "%" : "0%";
    if (rail === "rj") renderRenjianRail();
    else if (rail === "z") renderZztjRail();
    else if (rail) renderRail(rail);
    else {
      shell.classList.remove("has-rail");
      catalogEl.replaceChildren();
    }
    if (onPiece) {
      const nav = pieceNeighbors(state.kind, state.piece.id);
      const prev = document.getElementById("dock-prev");
      const next = document.getElementById("dock-next");
      prev.disabled = !nav.prev;
      next.disabled = !nav.next;
      fillDock(prev, "上一首", nav.prev ? pieceTitle(nav.prev) : "");
      fillDock(next, "下一首", nav.next ? pieceTitle(nav.next) : "已是末首");
      prev.onclick = function () {
        if (nav.prev) location.hash = "#/" + state.kind + "/" + nav.prev.id;
      };
      next.onclick = function () {
        if (nav.next) location.hash = "#/" + state.kind + "/" + nav.next.id;
      };
    } else if (reading) {
      const nav = neighbors(state.article.id);
      const prev = document.getElementById("dock-prev");
      const next = document.getElementById("dock-next");
      prev.disabled = !nav.prev;
      next.disabled = !nav.next;
      fillDock(prev, "上一篇", nav.prev ? nav.prev.title : "");
      fillDock(next, "下一篇", nav.next ? nav.next.title : "已是末篇");
      prev.onclick = function () {
        if (nav.prev) location.hash = "#/read/" + nav.prev.id;
      };
      next.onclick = function () {
        if (nav.next) location.hash = "#/read/" + nav.next.id;
      };
    }
  }

  window.addEventListener("hashchange", route);
  window.addEventListener("scroll", rememberY, { passive: true });
  window.addEventListener("storage", syncStoredProgress);
  window.addEventListener("resize", function () {
    if (!popup.hidden && state.popupTok) placePopup(state.popupTok.anchor);
    fitVerse(document.querySelector(".body.verse"));
    scheduleBalance();
  });

  let swipe = null;
  let lastSwipeAt = 0;
  function ownsHorizontalSwipe(target) {
    if (target.closest && target.closest("table, .biao-scroll, .verse-panel, .verse-bar, .author-card, .verse-turn, .foot-links, .mark, .read-tools")) return true;
    for (let el = target; el && el !== main; el = el.parentElement) {
      if (el.scrollWidth > el.clientWidth && /^(auto|scroll|overlay)$/.test(getComputedStyle(el).overflowX)) return true;
    }
    return false;
  }

  // A second finger may land outside main, then lift before the first one.
  window.addEventListener("touchstart", function (event) {
    if (event.touches.length !== 1) swipe = null;
  }, { capture: true, passive: true });
  main.addEventListener("touchstart", function (event) {
    swipe = null;
    if (event.touches.length !== 1 || ownsHorizontalSwipe(event.target)) return;
    swipe = event.touches[0];
  }, { passive: true });
  main.addEventListener("touchcancel", function () { swipe = null; }, { passive: true });
  main.addEventListener("touchend", function (event) {
    const start = swipe;
    swipe = null;
    if (!start || event.touches.length || event.changedTouches.length !== 1) return;
    const touch = event.changedTouches[0];
    if (touch.identifier !== start.identifier) return;
    const readingPiece = state.view === "piece" && !!state.piece;
    const readingArticle = state.view === "article" && !!state.article;
    if (!readingPiece && !readingArticle) return;
    const dx = touch.clientX - start.clientX;
    const dy = touch.clientY - start.clientY;
    if (Math.abs(dx) < 72 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
    lastSwipeAt = Date.now();
    if (readingPiece) {
      const nav = pieceNeighbors(state.kind, state.piece.id);
      if (dx < 0 && nav.next) location.hash = "#/" + state.kind + "/" + nav.next.id;
      if (dx > 0 && nav.prev) location.hash = "#/" + state.kind + "/" + nav.prev.id;
      return;
    }
    const nav = neighbors(state.article.id);
    if (dx < 0 && nav.next) location.hash = "#/read/" + nav.next.id;
    if (dx > 0 && nav.prev) location.hash = "#/read/" + nav.prev.id;
  }, { passive: true });

  document.getElementById("tool-font").addEventListener("click", function () {
    state.progress.font = state.progress.font === "t" ? "s" : "t";
    saveProgress();
    if (state.view === "piece" && state.piece) renderPiece(true);
    else if (state.view === "article" && state.article) renderArticle(true);
  });
  document.getElementById("tool-py").addEventListener("click", function () {
    state.progress.pinyin = !state.progress.pinyin;
    state.progress.pinyinSet = true;
    saveProgress();
    if (state.view === "article" && state.article) renderArticle(true);
    else if (state.view === "piece" && state.piece) renderPiece(true);
  });
  document.querySelectorAll("#read-tools .tool-seg button").forEach(function (btn) {
    btn.addEventListener("click", function () {
      const next = btn.dataset.mode === "sentence";
      if (sentenceMode() === next) return;
      state.progress.sentence = next;
      state.progress.sentenceSet = true;
      saveProgress();
      if (state.view === "article" && state.article) renderArticle(true);
    });
  });
