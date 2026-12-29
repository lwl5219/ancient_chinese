  async function ensureCollection(kind, token) {
    if (state.collections[kind]) return token === loadToken;
    const meta = POETRY[kind];
    skeleton("正在打开" + meta.label);
    syncChrome();
    const data = await fetchJson("data/reader/" + kind + "/index.json");
    if (token !== loadToken) return false;
    state.collections[kind] = data;
    return true;
  }

  function renderAuthorIndex(list, kind, pieces) {
    const groups = [];
    const index = {};
    pieces.forEach(function (item) {
      const name = state.progress.font === "t" ? item.author.t : item.author.s;
      if (!index[name]) {
        index[name] = { name: name, key: item.author.s, items: [] };
        groups.push(index[name]);
      }
      index[name].items.push(item);
    });
    groups.forEach(function (group) {
      const link = document.createElement("a");
      link.className = "piece";
      link.href = "#/" + kind + "/author/" + encodeURIComponent(group.key);
      const title = document.createElement("span");
      title.className = "title";
      title.textContent = group.name;
      const sub = document.createElement("small");
      sub.textContent = group.items.length + " " + (POETRY[kind].unit || "首");
      link.appendChild(title);
      link.appendChild(sub);
      list.appendChild(link);
    });
  }

  async function showCollection(kind) {
    const token = ++loadToken;
    closePopup();
    state.view = "collection";
    state.kind = kind;
    state.article = null;
    state.piece = null;
    await Promise.all([ensureCollection(kind, token), loadFilters()]);
    if (token === loadToken) renderCollection(kind);
  }

  function renderCollection(kind) {
    const data = state.collections[kind];
    const font = state.progress.font;
    const meta = POETRY[kind];
    const wrap = document.createElement("article");
    wrap.className = "home";
    const h1 = document.createElement("h1");
    h1.textContent = font === "t" ? data.title.t : data.title.s;
    const lead = document.createElement("p");
    lead.className = "lead";
    const unit = meta.unit || "首";
    lead.textContent = data.pieces.length + " " + unit + "。点开一篇，字上是今读，底下有译文和赏析。";
    wrap.appendChild(h1);
    wrap.appendChild(lead);
    prependSyncTip(wrap);
    const lastId = state.progress.collections && state.progress.collections[kind];
    const last = lastId ? data.pieces.find(function (item) { return item.id === lastId; }) : null;
    if (last) {
      const resume = document.createElement("a");
      resume.className = "resume";
      resume.href = "#/" + kind + "/" + last.id;
      enableResume(resume, kind + ":" + last.id);
      const copy = document.createElement("div");
      const rk = document.createElement("p");
      rk.className = "kicker";
      rk.textContent = "继续读";
      const rh = document.createElement("h2");
      rh.textContent = font === "t" ? last.title.t : last.title.s;
      const rs = document.createElement("p");
      rs.textContent = meta.label + " · " + (font === "t" ? last.author.t : last.author.s);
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
    if (kind === "tang" || kind === "ci") appendRecent(wrap, kind);
    appendCatalogTools(wrap, kind);
    const list = document.createElement("div");
    list.className = "piece-list";
    const visible = data.pieces.filter(function (item) { return gradeMatches(item.id) && famousMatches(item.id); });
    if (!visible.length) {
      const empty = document.createElement("p");
      empty.className = "catalog-empty";
      empty.textContent = state.famousOnly && !state.gradeFilter
        ? "没有标成名篇的篇目。"
        : "没有标上「" + (state.gradeFilter || "名篇") + "」的篇目。";
      wrap.appendChild(empty);
      main.replaceChildren(wrap);
      document.title = meta.label + " · 古文";
      syncChrome();
      return;
    }
    if (state.listMode === "author") {
      renderAuthorIndex(list, kind, visible);
      wrap.appendChild(list);
      main.replaceChildren(wrap);
      document.title = meta.label + " · 古文";
      syncChrome();
      return;
    }
    visible.forEach(function (item, index) {
      const link = document.createElement("a");
      link.className = "piece";
      link.href = "#/" + kind + "/" + item.id;
      const idx = document.createElement("span");
      idx.className = "idx";
      idx.textContent = String(index + 1);
      const title = document.createElement("span");
      title.className = "title";
      title.textContent = font === "t" ? item.title.t : item.title.s;
      const sub = document.createElement("small");
      sub.textContent = font === "t" ? item.author.t : item.author.s;
      link.appendChild(idx);
      link.appendChild(title);
      link.appendChild(sub);
      appendGradeTag(link, item.id);
      if (kind === "tang" || kind === "ci") appendSeen(link, kind + ":" + item.id);
      list.appendChild(link);
    });
    wrap.appendChild(list);
    main.replaceChildren(wrap);
    document.title = meta.label + " · 古文";
    syncChrome();
  }

  async function showAuthor(kind, name) {
    const token = ++loadToken;
    closePopup();
    state.view = "author";
    state.kind = kind;
    await Promise.all([ensureCollection(kind, token), loadFilters(), optionalData("credits", "reader/authors")]);
    if (token !== loadToken) return;
    const data = state.collections[kind];
    const pieces = data.pieces.filter(function (item) {
      return item.author.s === name || item.author.t === name;
    }).filter(function (item) { return gradeMatches(item.id) && famousMatches(item.id); });
    const wrap = document.createElement("article");
    wrap.className = "home";
    const font = state.progress.font;
    const h1 = document.createElement("h1");
    h1.textContent = pieces[0]
      ? (font === "t" ? pieces[0].author.t : pieces[0].author.s)
      : name;
    wrap.appendChild(h1);
    const author = authorRecord(name);
    if (author) {
      const sub = document.createElement("p");
      sub.className = "lead";
      sub.textContent = [bi(author.era), author.years, bi(author.card)].filter(Boolean).join(" · ");
      const bio = document.createElement("p");
      bio.textContent = bi(author.bio);
      wrap.appendChild(sub);
      wrap.appendChild(bio);
    } else {
      const bio = document.createElement("p");
      bio.className = "lead";
      bio.textContent = "生卒和仕履还没有核定。这里只列出本书收录的作品。";
      wrap.appendChild(bio);
    }
    const back = document.createElement("a");
    back.className = "resume";
    back.href = "#/" + kind;
    back.textContent = "回到目录";
    wrap.appendChild(back);
    const list = document.createElement("div");
    list.className = "piece-list";
    pieces.forEach(function (item) {
      const link = document.createElement("a");
      link.className = "piece";
      link.href = "#/" + kind + "/" + item.id;
      const title = document.createElement("span");
      title.className = "title";
      title.textContent = font === "t" ? item.title.t : item.title.s;
      link.appendChild(title);
      appendGradeTag(link, item.id);
      if (kind === "tang" || kind === "ci") appendSeen(link, kind + ":" + item.id);
      list.appendChild(link);
    });
    wrap.appendChild(list);
    main.replaceChildren(wrap);
    document.title = name + " · 古文";
    syncChrome();
  }

  function authorRecord(name) {
    const authors = state.credits && state.credits.authors;
    return authors && Object.prototype.hasOwnProperty.call(authors, name) ? authors[name] : null;
  }
