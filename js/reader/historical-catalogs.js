  function zztjPiece(art) {
    const a = document.createElement("a");
    a.className = "piece";
    a.href = "#/read/" + art.id;
    const idx = document.createElement("span");
    idx.className = "idx";
    idx.textContent = String(art.index);
    const title = document.createElement("span");
    title.className = "title";
    title.textContent = art.title;
    const date = document.createElement("small");
    date.textContent = art.date || "";
    a.appendChild(idx);
    a.appendChild(title);
    if (date.textContent) a.appendChild(date);
    if (state.progress.learned[art.id]) {
      const mark = document.createElement("span");
      mark.className = "done";
      mark.textContent = "已读";
      a.appendChild(mark);
    }
    return a;
  }

  function showZztj() {
    loadToken += 1;
    closePopup();
    state.view = "zztj";
    state.article = null;
    const data = state.zztj;
    const wrap = document.createElement("article");
    wrap.className = "home";
    const h1 = document.createElement("h1");
    h1.textContent = "资治通鉴";
    const articles = zztjArticles();
    const lead = document.createElement("p");
    lead.className = "lead";
    lead.textContent = data
      ? "司马光。周纪、秦纪、汉纪、魏纪、晋纪 " + articles.length + " 年，已读 " + learnedIn(articles) + "。卷八十五起陆续添加。"
      : "目录还没有载入。";
    wrap.appendChild(h1);
    wrap.appendChild(lead);
    prependSyncTip(wrap);
    appendCatalogTools(wrap, "zztj");
    if (state.gradeFilter || state.famousOnly) {
      appendGradeHits(wrap, articles, function (art) { return pieceLink(art, false); });
      main.replaceChildren(wrap);
      document.title = "资治通鉴 · 古文";
      syncChrome();
      return;
    }
    if (!data) {
      main.replaceChildren(wrap);
      document.title = "资治通鉴 · 古文";
      syncChrome();
      return;
    }
    [
      { era: "zhou", label: "周纪" },
      { era: "qin", label: "秦纪" },
      { era: "han", label: "汉纪" },
      { era: "wei", label: "魏纪" },
      { era: "jin", label: "晋纪" },
    ].forEach(function (group) {
      const volumes = data.volumes.filter(function (vol) { return vol.era === group.era; });
      if (!volumes.length) return;
      const block = document.createElement("section");
      block.className = "era-block";
      const h2 = document.createElement("h2");
      h2.textContent = group.label;
      block.appendChild(h2);
      const list = document.createElement("div");
      list.className = "vol-rows";
      volumes.forEach(function (vol) {
        const a = document.createElement("a");
        a.className = "vol-row";
        a.href = "#/zztj/" + vol.volume;
        const strong = document.createElement("strong");
        strong.textContent = vol.title;
        const span = document.createElement("span");
        span.textContent = vol.articles[0].title + "起";
        const em = document.createElement("em");
        em.textContent = vol.articles.length + " 年";
        a.appendChild(strong);
        a.appendChild(span);
        a.appendChild(em);
        list.appendChild(a);
      });
      block.appendChild(list);
      wrap.appendChild(block);
    });
    const laterHead = document.createElement("h2");
    laterHead.className = "later-head";
    laterHead.textContent = "以后各纪";
    wrap.appendChild(laterHead);
    const chips = document.createElement("div");
    chips.className = "later-list";
    (data.later || []).forEach(function (era) {
      const chip = document.createElement("span");
      chip.className = "later-chip";
      const name = document.createElement("b");
      name.textContent = era.title;
      const note = document.createElement("span");
      note.textContent = era.note || "待添加";
      chip.appendChild(name);
      chip.appendChild(note);
      chips.appendChild(chip);
    });
    wrap.appendChild(chips);
    main.replaceChildren(wrap);
    document.title = "资治通鉴 · 古文";
    syncChrome();
  }

  function showShiji() {
    loadToken += 1;
    closePopup();
    state.view = "shiji";
    state.article = null;
    const data = state.shiji;
    const wrap = document.createElement("article");
    wrap.className = "home";
    const h1 = document.createElement("h1");
    h1.textContent = "史记";
    const articles = shijiArticles();
    const lead = document.createElement("p");
    lead.className = "lead";
    lead.textContent = data
      ? "司马迁。一百三十篇，已收 " + articles.length + " 篇，已读 " + learnedIn(articles) + "。" + (articles.length < 130 ? "其余待添加。" : "")
      : "目录还没有载入。";
    wrap.appendChild(h1);
    wrap.appendChild(lead);
    prependSyncTip(wrap);
    appendCatalogTools(wrap, "shiji");
    if (state.gradeFilter || state.famousOnly) {
      appendGradeHits(wrap, articles, function (art) { return pieceLink(art, false); });
      main.replaceChildren(wrap);
      document.title = "史记 · 古文";
      syncChrome();
      return;
    }
    ((data && data.volumes) || []).forEach(function (vol) {
      const block = document.createElement("section");
      block.className = "era-block shiji-block";
      const h2 = document.createElement("h2");
      h2.textContent = vol.title;
      const small = document.createElement("small");
      small.textContent = vol.entries.length + " 篇";
      h2.appendChild(small);
      block.appendChild(h2);
      const list = document.createElement("div");
      list.className = "shiji-grid";
      vol.entries.forEach(function (item) {
        const el = document.createElement(item.id ? "a" : "span");
        el.className = item.id ? "shiji-item" : "shiji-item pending";
        if (item.id) el.href = "#/read/" + item.id;
        const num = document.createElement("i");
        num.textContent = String(item.juan);
        const name = document.createElement("b");
        name.textContent = item.title;
        el.appendChild(num);
        el.appendChild(name);
        if (item.id && state.progress.learned[item.id]) {
          const mark = document.createElement("em");
          mark.textContent = "已读";
          el.appendChild(mark);
        } else if (!item.id) {
          const note = document.createElement("em");
          note.textContent = item.note || "待添加";
          el.appendChild(note);
        }
        list.appendChild(el);
      });
      block.appendChild(list);
      wrap.appendChild(block);
    });
    main.replaceChildren(wrap);
    document.title = "史记 · 古文";
    syncChrome();
  }

  function showZztjJuan(num) {
    loadToken += 1;
    closePopup();
    state.view = "zjuan";
    state.article = null;
    state.openVol = num;
    const vol = state.zztj && state.zztj.volumes.find(function (item) { return item.volume === num; });
    const wrap = document.createElement("article");
    wrap.className = "home";
    if (!vol) {
      const p = document.createElement("p");
      p.className = "empty";
      p.textContent = "没有这一卷。";
      wrap.appendChild(p);
      main.replaceChildren(wrap);
      document.title = "资治通鉴 · 古文";
      syncChrome();
      return;
    }
    const done = vol.articles.filter(function (art) { return state.progress.learned[art.id]; }).length;
    const h1 = document.createElement("h1");
    h1.textContent = vol.title;
    const lead = document.createElement("p");
    lead.className = "lead";
    lead.textContent = vol.subtitle + " · " + vol.articles.length + " 年 · 已读 " + done;
    wrap.appendChild(h1);
    wrap.appendChild(lead);
    prependSyncTip(wrap);
    const list = document.createElement("div");
    list.className = "piece-list";
    vol.articles.forEach(function (art) { list.appendChild(zztjPiece(art)); });
    wrap.appendChild(list);
    main.replaceChildren(wrap);
    document.title = vol.title + " · 资治通鉴";
    syncChrome();
  }

  function renderZztjRail() {
    const vol = state.zztj && state.zztj.volumes.find(function (item) { return item.volume === state.openVol; });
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
      }
      li.appendChild(a);
      list.appendChild(li);
    });
    root.appendChild(list);
    catalogEl.replaceChildren(root);
  }
