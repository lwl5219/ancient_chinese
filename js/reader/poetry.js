  async function showPiece(kind, id) {
    const token = ++loadToken;
    closePopup();
    pageReader = historyUser;
    state.view = "piece";
    state.kind = kind;
    state.article = null;
    state.piece = null;
    if (!(await ensureCollection(kind, token))) return;
    state.notes = null;
    state.verseTab = "";
    const piece = state.collections[kind].pieces.find(function (item) { return item.id === id; });
    if (!piece) {
      state.view = "collection";
      main.innerHTML = "<p class='empty'>没有这一首。</p>";
      syncChrome();
      return;
    }
    const path = "data/reader/" + kind + "/" + id;
    skeleton("正在打开" + pieceTitle(piece));
    const content = fetchJson(path + ".json");
    const notes = fetchJson(path + ".notes.json").catch(function () { return null; });
    const credits = optionalData("credits", "reader/authors");
    const body = await content;
    if (token !== loadToken) return;
    state.piece = Object.assign({}, body, piece);
    if (pageReader === historyUser) {
      state.progress.collections[kind] = id;
      saveProgress();
    }
    renderPiece(false);
    Promise.all([notes, credits]).then(function ([detail]) {
      if (token !== loadToken || !detail) return;
      state.notes = detail;
      renderPiece(true);
      refreshPopup();
    });
  }

  function pieceNeighbors(kind, id) {
    const list = (state.collections[kind] && state.collections[kind].pieces) || [];
    const i = list.findIndex(function (item) { return item.id === id; });
    return {
      prev: i > 0 ? list[i - 1] : null,
      next: i >= 0 && i < list.length - 1 ? list[i + 1] : null,
      index: i,
      total: list.length,
    };
  }

  function pieceTitle(item) {
    if (!item) return "";
    return state.progress.font === "t" ? item.title.t : item.title.s;
  }

  const VERSE_TABS = [
    ["vernacular", "译文"],
    ["notes", "注释"],
    ["analysis", "赏析"],
    ["background", "背景"],
    ["author", "作者"],
  ];
  const STANZA_LABELS = {
    s: ["上阕", "下阕"],
    t: ["上闋", "下闋"],
  };

  function bi(node) {
    if (!node) return "";
    if (typeof node === "string") return node;
    return state.progress.font === "t" ? (node.t || node.s || "") : (node.s || node.t || "");
  }

  function clauseRows(tokens) {
    const rows = [];
    let current = [];
    tokens.forEach(function (tok) {
      current.push(tok);
      if (tok.punct && "，。！？；".indexOf(tok.t) >= 0) {
        rows.push(current);
        current = [];
      }
    });
    if (current.length) rows.push(current);
    return rows;
  }

  function sentenceRows(tokens) {
    const rows = [];
    let current = [];
    tokens.forEach(function (tok) {
      current.push(tok);
      const shown = tok.s || tok.t || "";
      if (tok.punct && "。！？".indexOf(shown) >= 0) {
        rows.push(current);
        current = [];
      }
    });
    if (current.length) rows.push(current);
    return rows;
  }

  function addVerseLines(parent, tokens) {
    const rows = clauseRows(tokens);
    const nodes = rows.map(function (row) {
      const p = document.createElement("p");
      p.className = "orig verse-line" + (state.progress.pinyin ? " with-py" : "");
      const text = document.createElement("span");
      text.className = "verse-text";
      appendTokens(text, row);
      p.appendChild(text);
      parent.appendChild(p);
      return text;
    });
    if (state.piece) decorateFamous(nodes, state.piece.id, "");
  }

  function renderVerseBody(piece, kind, meta) {
    const body = document.createElement("div");
    if (piece.form === "prose") {
      body.className = "body prose";
      piece.lines.forEach(function (line) {
        const p = document.createElement("p");
        p.className = "orig para" + (state.progress.pinyin ? " with-py" : "");
        sentenceRows(line.tokens).forEach(function (row) {
          if (state.piece) appendMarked(p, row, state.piece.id, "");
          else appendTokens(p, row);
        });
        body.appendChild(p);
      });
      return body;
    }
    body.className = "body verse " + (piece.form === "ci" || kind === "ci" ? "ci" : "shi");
    const counts = kind === "ci" && meta && meta.stanzas && meta.stanzas.length > 1 ? meta.stanzas : null;
    if (!counts) {
      piece.lines.forEach(function (line) { addVerseLines(body, line.tokens); });
      return body;
    }
    const labels = STANZA_LABELS[state.progress.font === "t" ? "t" : "s"];
    let cursor = 0;
    counts.forEach(function (count, index) {
      const block = document.createElement("section");
      block.className = "stanza";
      const label = document.createElement("p");
      label.className = "stanza-label";
      label.textContent = labels[index] || "";
      block.appendChild(label);
      piece.lines.slice(cursor, cursor + count).forEach(function (line) {
        addVerseLines(block, line.tokens);
      });
      cursor += count;
      body.appendChild(block);
    });
    return body;
  }

  function placeFamousMarks(body) {
    if (!body) return;
    body.querySelectorAll(".verse-line").forEach(function (line) {
      const text = line.querySelector(".verse-text");
      const mark = line.querySelector(".famous-mark.at-end");
      if (!text || !mark) return;
      const lineBox = line.getBoundingClientRect();
      const anchor = mark._anchor || text;
      const anchorBox = anchor.getBoundingClientRect();
      const zi = text.querySelector(".zi");
      const ziBox = zi ? zi.getBoundingClientRect() : text.getBoundingClientRect();
      if (!ziBox.height || !lineBox.width) return;
      const cs = zi ? getComputedStyle(zi) : null;
      const padTop = cs ? (parseFloat(cs.paddingTop) || 0) : 0;
      const padBot = cs ? (parseFloat(cs.paddingBottom) || 0) : 0;
      const glyphTop = ziBox.top + padTop;
      const glyphH = Math.max(12, ziBox.height - padTop - padBot);
      let left = anchorBox.right - lineBox.left + 2;
      const maxLeft = Math.max(0, line.clientWidth - 44);
      if (left > maxLeft) left = maxLeft;
      mark.style.left = left + "px";
      mark.style.top = (glyphTop - lineBox.top + (glyphH - 44) / 2) + "px";
    });
  }

  function fitVerse(body) {
    if (!body) return;
    const lines = body.querySelectorAll(".verse-line");
    if (!lines.length) return;
    body.style.fontSize = "";
    const limit = body.clientWidth;
    const side = body.querySelector(".famous-mark") ? 48 : 0;
    let widest = 0;
    lines.forEach(function (line) {
      const text = line.querySelector(".verse-text") || line;
      widest = Math.max(widest, text.scrollWidth);
    });
    const room = Math.max(1, limit - side * 2);
    if (widest > room + 1) {
      const current = parseFloat(getComputedStyle(body).fontSize);
      body.style.fontSize = Math.max(14, current * room / widest) + "px";
    }
    placeFamousMarks(body);
  }

  function renderPiece(keepScroll) {
    const y = keepScroll ? window.scrollY : 0;
    const piece = state.piece;
    const kind = state.kind;
    const data = state.collections[kind];
    const font = state.progress.font;
    const nav = pieceNeighbors(kind, piece.id);
    const title = pieceTitle(piece);
    const meta = pieceMeta();
    const wrap = document.createElement("article");
    const prose = piece.form === "prose";
    wrap.className = "reader " + (prose ? "prose-reader" : (kind === "tang" || piece.form === "shi" ? "shi-reader" : "ci-reader"));
    const kicker = document.createElement("p");
    kicker.className = "kicker";
    kicker.textContent = (font === "t" ? data.title.t : data.title.s) + " · " + (nav.index + 1) + " / " + nav.total;
    const h1 = document.createElement("h1");
    h1.textContent = title;
    wrap.appendChild(kicker);
    wrap.appendChild(h1);
    const author = meta && authorRecord(meta.author);
    if (author) {
      const card = document.createElement("button");
      card.type = "button";
      card.className = "author-card";
      const name = document.createElement("strong");
      name.textContent = font === "t" ? piece.author.t : piece.author.s;
      const sub = document.createElement("span");
      sub.textContent = [bi(author.era), author.years, bi(meta.form)].filter(Boolean).join(" · ");
      const blurb = document.createElement("em");
      blurb.textContent = bi(author.card);
      card.appendChild(name);
      card.appendChild(sub);
      card.appendChild(blurb);
      card.addEventListener("click", function () {
        state.verseTab = state.verseTab === "author" ? "" : "author";
        refreshReading();
      });
      wrap.appendChild(card);
    }
    const body = renderVerseBody(piece, kind, meta);
    wrap.appendChild(body);
    const foot = document.createElement("div");
    foot.className = "reader-foot";
    const turn = document.createElement("p");
    turn.className = "verse-turn";
    const step = prose ? "篇" : "首";
    turn.appendChild(pieceTurn(kind, nav.prev, "上一" + step));
    turn.appendChild(pieceTurn(kind, nav.next, "下一" + step));
    foot.appendChild(turn);
    const hint = document.createElement("p");
    hint.className = "py-hint";
    hint.textContent = "点一个字，看《说文》。左右滑动可以换一首。";
    foot.appendChild(hint);
    wrap.appendChild(foot);
    appendReadingBar(wrap);
    const pager = document.createElement("nav");
    pager.className = "pager";
    pager.appendChild(piecePager(kind, nav.prev, "上一" + step));
    pager.appendChild(piecePager(kind, nav.next, "下一" + step));
    wrap.appendChild(pager);
    main.replaceChildren(wrap);
    fitVerse(body);
    if (document.fonts && document.fonts.status !== "loaded") {
      document.fonts.ready.then(function () {
        if (body.isConnected) fitVerse(body);
      });
    }
    document.title = title + " · 古文";
    syncChrome();
    window.scrollTo(0, y);
    if (!keepScroll && pageReader === historyUser) trackAccount({ type: "page_view", pieceId: kind + ":" + piece.id });
    beginReading();
  }

  function pieceTurn(kind, item, label) {
    const a = document.createElement("a");
    a.textContent = item ? label : "";
    if (!item) {
      a.className = "off";
      a.textContent = label;
      return a;
    }
    a.href = "#/" + kind + "/" + item.id;
    return a;
  }

  function piecePager(kind, item, label) {
    const a = document.createElement("a");
    const small = document.createElement("small");
    small.textContent = label;
    a.appendChild(small);
    if (!item) {
      a.href = "#/" + kind;
      a.appendChild(document.createTextNode("返回目录"));
      return a;
    }
    a.href = "#/" + kind + "/" + item.id;
    a.appendChild(document.createTextNode(pieceTitle(item)));
    return a;
  }
