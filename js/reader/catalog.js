  function renderRail(volumeNumber) {
    const vol = state.catalog.volumes.find(function (item) { return item.volume === volumeNumber; });
    if (!vol) {
      shell.classList.remove("has-rail");
      catalogEl.replaceChildren();
      return;
    }
    shell.classList.add("has-rail");
    const root = document.createElement("div");
    const head = document.createElement("p");
    head.className = "rail-title";
    head.textContent = vol.title + " · " + vol.subtitle;
    root.appendChild(head);
    const list = document.createElement("ol");
    list.className = "vol-list";
    vol.articles.forEach(function (art) {
      const li = document.createElement("li");
      const a = document.createElement("a");
      a.href = "#/read/" + art.id;
      if (state.article && state.article.id === art.id) a.className = "active";
      const idx = document.createElement("span");
      idx.className = "idx";
      idx.textContent = String(art.index);
      const title = document.createElement("span");
      title.className = "title";
      title.textContent = art.title;
      a.appendChild(idx);
      a.appendChild(title);
      if (state.progress.learned[art.id]) {
        const mark = document.createElement("span");
        mark.className = "done";
        mark.textContent = "已读";
        a.appendChild(mark);
      } else appendSeen(a, art.id);
      li.appendChild(a);
      list.appendChild(li);
    });
    root.appendChild(list);
    catalogEl.replaceChildren(root);
  }

  function renderRenjianRail() {
    const articles = renjianArticles();
    if (!articles.length) {
      shell.classList.remove("has-rail");
      catalogEl.replaceChildren();
      return;
    }
    shell.classList.add("has-rail");
    const root = document.createElement("div");
    const head = document.createElement("p");
    head.className = "rail-title";
    head.textContent = "人间词话 · 六十四则";
    root.appendChild(head);
    const list = document.createElement("ol");
    list.className = "vol-list";
    articles.forEach(function (art) {
      const li = document.createElement("li");
      const a = document.createElement("a");
      a.href = "#/read/" + art.id;
      if (state.article && state.article.id === art.id) a.className = "active";
      const idx = document.createElement("span");
      idx.className = "idx";
      idx.textContent = String(art.index);
      const title = document.createElement("span");
      title.className = "title";
      title.textContent = art.title;
      a.appendChild(idx);
      a.appendChild(title);
      if (state.progress.learned[art.id]) {
        const mark = document.createElement("span");
        mark.className = "done";
        mark.textContent = "已读";
        a.appendChild(mark);
      }
      li.appendChild(a);
      list.appendChild(li);
    });
    root.appendChild(list);
    catalogEl.replaceChildren(root);
  }

  function bookList() {
    if (state.books && state.books.books) return state.books.books;
    return [
      { id: "gwgz", title: "古文观止", href: "#/gwgz", meta: "十二卷 · 二百二十二篇", detail: "先读这一本。" },
      { id: "zztj", title: "资治通鉴", href: "#/zztj", meta: "至卷八十四", detail: "卷八十五起陆续添加。" },
      { id: "shiji", title: "史记", href: "#/shiji", meta: "司马迁 · 一百三十篇", detail: "先收项羽本纪。" },
      { id: "daode", title: "道德经", href: "#/daode", meta: "王弼本 · 八十一章", detail: "道经、德经。" },
      { id: "lunyu", title: "论语", href: "#/lunyu", meta: "二十篇", detail: "从《学而》读起。" },
      { id: "tang", title: "唐诗", href: "#/tang", meta: "精选名篇", detail: "从《静夜思》读起。" },
      { id: "ci", title: "宋词", href: "#/ci", meta: "精选名篇", detail: "从《水调歌头》读起。" },
      { id: "rjch", title: "人间词话", href: "#/rjch", meta: "王国维 · 六十四则", detail: "一九〇八年至一九〇九年《国粹学报》本。" },
      { id: "ke", title: "课文", href: "#/ke", meta: "统编教材", detail: "三百首和古文观止未收的课文。" },
    ];
  }

  function showHub() {
    loadToken += 1;
    closePopup();
    state.view = "hub";
    state.article = null;
    const first = state.catalog.volumes[0].articles[0];
    const key = bookKey(state.progress.last);
    if (key && !state[key]) {
      const token = loadToken;
      optionalData(key).then(function (data) {
        if (data && token === loadToken && state.view === "hub") showHub();
      });
    }
    const last = state.progress.last ? findArticleMeta(state.progress.last) : null;
    const wrap = document.createElement("article");
    wrap.className = "home";
    const h1 = document.createElement("h1");
    h1.textContent = (state.books && state.books.title) || "古文";
    const lead = document.createElement("p");
    lead.className = "lead";
    lead.textContent = (state.books && state.books.lead) || "按原书次序读。点开字，看读音和本义。";
    wrap.appendChild(h1);
    wrap.appendChild(lead);
    prependSyncTip(wrap);

    if (last) {
      const resume = document.createElement("a");
      resume.className = "resume";
      resume.href = "#/read/" + last.id;
      enableResume(resume, last.id);
      const copy = document.createElement("div");
      const rk = document.createElement("p");
      rk.className = "kicker";
      rk.textContent = "继续读";
      const rh = document.createElement("h2");
      rh.textContent = last.title;
      const rs = document.createElement("p");
      const resumeList = articleList(last.id);
      const resumeBook = bookNameFor(last.id);
      rs.textContent = resumeBook + " · 已读 " + learnedIn(resumeList) + " / " + resumeList.length;
      const go = document.createElement("span");
      go.className = "go";
      go.textContent = "继续";
      copy.appendChild(rk);
      copy.appendChild(rh);
      copy.appendChild(rs);
      resume.appendChild(copy);
      resume.appendChild(go);
      wrap.appendChild(resume);
    }

    appendRecent(wrap);
    const list = document.createElement("div");
    list.className = "book-list";
    bookList().forEach(function (book) {
      const card = document.createElement("a");
      card.className = "book-row";
      card.href = book.href;
      const strong = document.createElement("strong");
      strong.textContent = book.title;
      const meta = document.createElement("span");
      meta.textContent = book.meta;
      const detail = document.createElement("em");
      if (book.id === "gwgz" && !last) detail.textContent = "从《" + first.title + "》开始";
      else detail.textContent = book.detail;
      card.appendChild(strong);
      card.appendChild(meta);
      card.appendChild(detail);
      list.appendChild(card);
    });
    wrap.appendChild(list);
    main.replaceChildren(wrap);
    document.title = "古文 · 逐句注译 · lucca";
    syncChrome();
  }

  function showClassic(which) {
    loadToken += 1;
    closePopup();
    state.view = which;
    state.article = null;
    const data = which === "daode" ? state.daode : state.lunyu;
    const title = which === "daode" ? "道德经" : "论语";
    const wrap = document.createElement("article");
    wrap.className = "home";
    const h1 = document.createElement("h1");
    h1.textContent = title;
    const lead = document.createElement("p");
    lead.className = "lead";
    const articles = classicArticles(which);
    lead.textContent = data
      ? (data.lead || "") + " 已读 " + learnedIn(articles) + " / " + articles.length + "。"
      : "目录还没有载入。";
    wrap.appendChild(h1);
    wrap.appendChild(lead);
    prependSyncTip(wrap);
    appendCatalogTools(wrap, which);
    if (!data) {
      main.replaceChildren(wrap);
      document.title = title + " · 古文";
      syncChrome();
      return;
    }
    data.volumes.forEach(function (vol) {
      const block = document.createElement("section");
      block.className = "era-block";
      const h2 = document.createElement("h2");
      h2.textContent = vol.title;
      block.appendChild(h2);
      const list = document.createElement("div");
      list.className = "piece-list";
      vol.articles.filter(function (art) {
        return gradeMatches(art.id) && famousMatches(art.id);
      }).forEach(function (art) {
        list.appendChild(pieceLink(art, false));
      });
      if (!list.childElementCount) {
        const empty = document.createElement("p");
        empty.className = "catalog-empty";
        empty.textContent = "这一卷没有符合筛选的篇目。";
        block.appendChild(empty);
      }
      block.appendChild(list);
      wrap.appendChild(block);
    });
    main.replaceChildren(wrap);
    document.title = title + " · 古文";
    syncChrome();
  }

  function catalogSearch(label, field, update) {
    const input = document.createElement("input");
    input.className = "catalog-search";
    input.placeholder = label;
    input.value = state[field];
    input.setAttribute("aria-label", label);
    input.addEventListener("input", function () {
      state[field] = input.value;
      update();
    });
    return input;
  }

  function showBook() {
    loadToken += 1;
    closePopup();
    state.view = "book";
    state.article = null;
    const total = state.catalog.articleCount;
    const articles = flatArticles();
    const n = learnedIn(articles);
    const recent = historyState.recent.find(function (item) { return /^v\d{2}-\d{2}$/.test(item.id); });
    const lastId = /^v\d{2}-\d{2}$/.test(state.progress.last) ? state.progress.last :
      (state.progress.lastGwgz || (recent && recent.id));
    const last = articles.find(function (art) { return art.id === lastId; });
    const first = state.catalog.volumes[0].articles[0];
    const wrap = document.createElement("article");
    wrap.className = "home";
    const h1 = document.createElement("h1");
    h1.textContent = "古文观止";
    const lead = document.createElement("p");
    lead.className = "lead";
    lead.textContent = "十二卷，二百二十二篇。选一卷，再选篇目。已读 " + n + " / " + total + "。";
    wrap.appendChild(h1);
    wrap.appendChild(lead);
    prependSyncTip(wrap);

    const resume = document.createElement("a");
    resume.className = "resume";
    resume.href = "#/read/" + (last ? last.id : first.id);
    if (last) enableResume(resume, last.id);
    const copy = document.createElement("div");
    const rk = document.createElement("p");
    rk.className = "kicker";
    rk.textContent = last ? "继续这一本" : "从卷一开始";
    const rh = document.createElement("h2");
    rh.textContent = last ? last.title : first.title;
    copy.appendChild(rk);
    copy.appendChild(rh);
    const go = document.createElement("span");
    go.className = "go";
    go.textContent = last ? "继续" : "开始";
    resume.appendChild(copy);
    resume.appendChild(go);
    wrap.appendChild(resume);
    appendRecent(wrap, "v");

    const results = document.createElement("div");
    function update() {
      results.replaceChildren();
      appendBookResults(results, articles);
    }
    wrap.appendChild(catalogSearch("搜索篇名", "query", update));
    appendCatalogTools(wrap, "gwgz");
    wrap.appendChild(results);
    update();
    main.replaceChildren(wrap);
    document.title = "古文观止 · 古文";
    syncChrome();
  }

  function appendBookResults(wrap, articles) {
    if ((state.gradeFilter || state.famousOnly) && !state.query.trim()) {
      appendGradeHits(wrap, articles, function (art) {
        return pieceLink(art, true);
      });
      return;
    }

    const q = state.query.trim();
    if (q) {
      const hits = articles.filter(function (art) {
        return (art.title + (art.titleT || "") + art.author).indexOf(q) >= 0 && gradeMatches(art.id) && famousMatches(art.id);
      });
      const box = document.createElement("div");
      box.className = "piece-list";
      if (!hits.length) {
        const empty = document.createElement("p");
        empty.className = "catalog-empty";
        empty.textContent = "没有匹配的篇目。";
        box.appendChild(empty);
      }
      hits.slice(0, 40).forEach(function (art) {
        box.appendChild(pieceLink(art, true));
      });
      wrap.appendChild(box);
    } else {
      const label = document.createElement("p");
      label.className = "section-label";
      label.textContent = "十二卷";
      wrap.appendChild(label);
      const rows = document.createElement("div");
      rows.className = "vol-rows";
      state.catalog.volumes.forEach(function (vol) {
        const done = vol.articles.filter(function (art) { return state.progress.learned[art.id]; }).length;
        const a = document.createElement("a");
        a.className = "vol-row";
        a.href = "#/gwgz/" + vol.volume;
        const strong = document.createElement("strong");
        strong.textContent = vol.title;
        const sub = document.createElement("span");
        sub.textContent = vol.subtitle;
        const count = document.createElement("em");
        count.textContent = done + "/" + vol.articles.length;
        a.appendChild(strong);
        a.appendChild(sub);
        a.appendChild(count);
        rows.appendChild(a);
      });
      wrap.appendChild(rows);
    }
  }

  function pieceLink(art, withVol) {
    const a = document.createElement("a");
    a.className = "piece";
    a.href = "#/read/" + art.id;
    const idx = document.createElement("span");
    idx.className = "idx";
    idx.textContent = String(art.index);
    const title = document.createElement("span");
    title.className = "title";
    title.textContent = art.title;
    a.appendChild(idx);
    a.appendChild(title);
    if (withVol) {
      const vol = state.catalog.volumes.find(function (item) { return item.volume === Number(art.id.slice(1, 3)); });
      const sub = document.createElement("small");
      sub.textContent = vol ? vol.title : "";
      a.appendChild(sub);
    }
    appendGradeTag(a, art.id);
    if (state.progress.learned[art.id]) {
      const mark = document.createElement("span");
      mark.className = "done";
      mark.textContent = "已读";
      a.appendChild(mark);
    } else appendSeen(a, art.id);
    return a;
  }

  function showVolume(num) {
    loadToken += 1;
    closePopup();
    state.view = "volume";
    state.article = null;
    state.openVol = num;
    const vol = state.catalog.volumes.find(function (item) { return item.volume === num; });
    const wrap = document.createElement("article");
    wrap.className = "home";
    if (!vol) {
      const p = document.createElement("p");
      p.className = "empty";
      p.textContent = "没有这一卷。";
      wrap.appendChild(p);
      main.replaceChildren(wrap);
      syncChrome();
      return;
    }
    const done = vol.articles.filter(function (art) { return state.progress.learned[art.id]; }).length;
    const next = vol.articles.find(function (art) { return !state.progress.learned[art.id]; });
    const h1 = document.createElement("h1");
    h1.textContent = vol.title + " · " + vol.subtitle;
    const lead = document.createElement("p");
    lead.className = "lead";
    lead.textContent = vol.articles.length + " 篇 · 已读 " + done;
    wrap.appendChild(h1);
    wrap.appendChild(lead);
    prependSyncTip(wrap);
    const list = document.createElement("div");
    list.className = "piece-list";
    vol.articles.forEach(function (art) {
      const link = pieceLink(art, false);
      if (next && art.id === next.id) {
        link.classList.add("next-up");
        const badge = document.createElement("span");
        badge.className = "up";
        badge.textContent = "接着读";
        link.appendChild(badge);
      }
      list.appendChild(link);
    });
    wrap.appendChild(list);
    main.replaceChildren(wrap);
    document.title = vol.title + " · 古文观止";
    syncChrome();
  }

  function showRenjian() {
    loadToken += 1;
    closePopup();
    state.view = "renjian";
    state.article = null;
    const articles = renjianArticles();
    const wrap = document.createElement("article");
    wrap.className = "home";
    const h1 = document.createElement("h1");
    h1.textContent = "人间词话";
    const lead = document.createElement("p");
    lead.className = "lead";
    lead.textContent = articles.length
      ? "王国维 · 六十四则。一九〇八年至一九〇九年刊于《国粹学报》。已读 " + learnedIn(articles) + " / " + articles.length + "。"
      : "目录还没有载入。";
    wrap.appendChild(h1);
    wrap.appendChild(lead);
    prependSyncTip(wrap);
    appendCatalogTools(wrap, "rjch");
    if (state.gradeFilter || state.famousOnly) {
      appendGradeHits(wrap, articles, function (art) { return pieceLink(art, false); });
      main.replaceChildren(wrap);
      document.title = "人间词话 · 古文";
      syncChrome();
      return;
    }
    if (!articles.length) {
      main.replaceChildren(wrap);
      document.title = "人间词话 · 古文";
      syncChrome();
      return;
    }
    const last = state.progress.last && isRenjianId(state.progress.last) ? findArticleMeta(state.progress.last) : null;
    const resume = document.createElement("a");
    resume.className = "resume";
    resume.href = "#/read/" + (last ? last.id : articles[0].id);
    const copy = document.createElement("div");
    const rk = document.createElement("p");
    rk.className = "kicker";
    rk.textContent = last ? "继续这一则" : "从第一则开始";
    const rh = document.createElement("h2");
    rh.textContent = last ? last.title : articles[0].title;
    copy.appendChild(rk);
    copy.appendChild(rh);
    const go = document.createElement("span");
    go.className = "go";
    go.textContent = last ? "继续" : "开始";
    resume.appendChild(copy);
    resume.appendChild(go);
    wrap.appendChild(resume);
    const list = document.createElement("div");
    list.className = "piece-list";
    function update() {
      const q = state.renjianQuery.trim();
      const shown = q ? articles.filter(function (art) {
        return (art.title + (art.titleT || "")).indexOf(q) >= 0;
      }) : articles;
      list.replaceChildren();
      if (!shown.length) {
        const empty = document.createElement("p");
        empty.className = "catalog-empty";
        empty.textContent = "没有匹配的条目。";
        list.appendChild(empty);
      }
      shown.forEach(function (art) { list.appendChild(pieceLink(art, false)); });
    }
    wrap.appendChild(catalogSearch("搜索条目", "renjianQuery", update));
    wrap.appendChild(list);
    update();
    main.replaceChildren(wrap);
    document.title = "人间词话 · 古文";
    syncChrome();
  }
