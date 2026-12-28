  async function showArticle(id) {
    const token = ++loadToken;
    closePopup();
    pageReader = historyUser;
    state.view = "article";
    state.verseTab = "";
    state.article = null;
    state.openVol = Number(id.slice(1, 3));
    skeleton("正在打开篇目");
    syncChrome();
    const key = bookKey(id);
    const content = Promise.all([
      fetchJson("data/articles/" + id + ".json"), key && optionalData(key),
    ]);
    const details = Promise.all([
      optionalData("proseAuthors", "prose-authors"), optionalData("provenance"),
      optionalData("glossSources", "gloss-sources"), optionalData("dict"), optionalData("famous"),
    ]);
    const [article] = await content;
    if (token !== loadToken) return;
    state.article = article;
    state.openVol = state.article.volume;
    if (pageReader === historyUser) {
      state.progress.last = id;
      if (/^v\d{2}-\d{2}$/.test(id)) state.progress.lastGwgz = id;
      saveProgress();
    }
    const missing = ["proseAuthors", "provenance", "glossSources", "dict", "famous"].filter(key => !state[key]);
    renderArticle();
    // Coalesce late decorations into one redraw, skipping cached or failed data.
    if (missing.length) details.then(function () {
      if (token !== loadToken || !missing.some(key => state[key])) return;
      renderArticle(true);
      refreshPopup();
    });
  }

  function fontOf(tok) {
    if (tok.punct) return tok.t;
    return state.progress.font === "t" ? tok.t : tok.s;
  }

  function renderArticle(keepScroll) {
    const y = keepScroll ? window.scrollY : 0;
    const art = state.article;
    const font = state.progress.font;
    const title = font === "t" ? art.title.t : art.title.s;
    const book = font === "t" ? art.book.t : art.book.s;
    const head = font === "t" ? art.sourceHead.t : art.sourceHead.s;
    const info = proseAuthor(art);
    const list = articleList(art.id);
    const pos = list.findIndex(function (item) { return item.id === art.id; });
    const nav = neighbors(art.id);
    const wrap = document.createElement("article");
    wrap.className = "reader prose-reader";
    const kicker = document.createElement("p");
    kicker.className = "kicker";
    kicker.textContent = art.volumeTitle + " · " + art.volumeSubtitle;
    if (pos >= 0) kicker.textContent += " · " + (pos + 1) + " / " + list.length;
    const h1 = document.createElement("h1");
    h1.textContent = title;
    wrap.appendChild(kicker);
    wrap.appendChild(h1);
    const card = document.createElement("button");
    card.type = "button";
    card.className = "author-card";
    const name = document.createElement("strong");
    name.textContent = info.name;
    const sub = document.createElement("span");
    sub.textContent = [book, head, info.years].filter(Boolean).join(" · ");
    card.appendChild(name);
    if (sub.textContent) card.appendChild(sub);
    if (info.card) {
      const blurb = document.createElement("em");
      blurb.textContent = info.card;
      card.appendChild(blurb);
    }
    card.addEventListener("click", function () {
      state.verseTab = state.verseTab === "author" ? "" : "author";
      refreshReading();
    });
    wrap.appendChild(card);
    appendSourceLine(wrap, art.id);
    wrap.appendChild(renderProseBody(art));
    wrap.appendChild(readerFoot(art, font, nav));
    appendReadingBar(wrap);
    const pager = document.createElement("nav");
    pager.className = "pager";
    pager.appendChild(pagerLink(nav.prev, "上一篇"));
    pager.appendChild(pagerLink(nav.next, "下一篇"));
    wrap.appendChild(pager);
    main.replaceChildren(wrap);
    document.title = title + " · 古文";
    syncChrome();
    window.scrollTo(0, y);
    scheduleBalance();
    if (!keepScroll && pageReader === historyUser) trackAccount({ type: "page_view", pieceId: art.id });
    beginReading();
  }

  function textLink(label, fn) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "text-link";
    btn.textContent = label;
    btn.addEventListener("click", fn);
    return btn;
  }

  function readerFoot(art, font, nav) {
    const foot = document.createElement("div");
    foot.className = "reader-foot";
    const learned = !!state.progress.learned[art.id];
    const mark = document.createElement("button");
    mark.type = "button";
    mark.className = "mark" + (learned ? " done" : "");
    mark.textContent = learned ? "已读完" : "这篇读完了";
    mark.addEventListener("click", function () {
      if (state.progress.learned[art.id]) delete state.progress.learned[art.id];
      else state.progress.learned[art.id] = Date.now();
      saveProgress();
      renderArticle(true);
    });
    foot.appendChild(mark);
    const prefs = document.createElement("div");
    prefs.className = "foot-links";
    prefs.appendChild(textLink(font === "t" ? "看简体" : "看繁体", function () {
      state.progress.font = font === "t" ? "s" : "t";
      saveProgress();
      renderArticle(true);
    }));
    foot.appendChild(prefs);
    const turn = document.createElement("p");
    turn.className = "verse-turn";
    turn.appendChild(articleTurn(nav.prev, "上一篇"));
    turn.appendChild(articleTurn(nav.next, "下一篇"));
    foot.appendChild(turn);
    const note = document.createElement("p");
    note.className = "py-hint";
    note.textContent = sentenceMode()
      ? "点一个字查义。这一页按句对照译文。左右滑动换一篇。"
      : "点一个字查义。点标点或字间空白，只展开这一句译文。左右滑动换一篇。";
    foot.appendChild(note);
    return foot;
  }

  function articleTurn(meta, label) {
    const a = document.createElement("a");
    a.textContent = label;
    if (!meta) {
      a.className = "off";
      return a;
    }
    a.href = "#/read/" + meta.id;
    return a;
  }

  // 后人补写的段落（褚少孙补、班固《秦纪论》）：在每段补写开头标明出处。
  function addendumStart(paras, index) {
    const add = paras[index] && paras[index].addendum;
    if (!add) return null;
    const prev = index > 0 ? paras[index - 1].addendum : null;
    if (prev && prev.label === add.label) return null;
    return add;
  }

  function addendumBanner(add) {
    const p = document.createElement("p");
    p.className = "pair-missing addendum-note";
    const b = document.createElement("strong");
    b.textContent = "【" + add.label + "】";
    p.appendChild(b);
    p.appendChild(document.createTextNode(add.note));
    return p;
  }

  // 十表：表格按 at（排在第几段之前）插进正文；同一处相邻的几张表做成切换页。
  function appendBiaoAt(body, art, at) {
    if (!art.biao) return;
    const group = art.biao.filter(function (tb) { return tb.at === at; });
    if (!group.length) return;
    const font = state.progress.font === "t" ? "t" : "s";
    const box = document.createElement("section");
    box.className = "biao-block";
    if (group[0].addendum) box.appendChild(addendumBanner(group[0].addendum));
    const tabs = document.createElement("div");
    tabs.className = "biao-tabs";
    const hint = document.createElement("p");
    hint.className = "biao-hint";
    hint.textContent = "← 左右滑动看各栏 · 首栏和表头固定 →";
    const hasDao = group.some(function (tb) { return JSON.stringify(tb.rows.s || []).indexOf("〖") >= 0; });
    if (hasDao) hint.textContent += "　· 加框斜体是原表「倒书」，记大臣薨卒、罢免";
    const scroller = document.createElement("div");
    scroller.className = "biao-scroll";
    scroller.tabIndex = 0;
    function show(k) {
      const tb = group[k];
      const table = document.createElement("table");
      table.className = "biao";
      const rows = tb.rows[font] || tb.rows.s;
      let thead = null;
      const tbody = document.createElement("tbody");
      const yrRe = /^前?\d/;
      const nYr = rows.filter(function (r) { return r[0] && yrRe.test(r[0].x || ""); }).length;
      const markYr = nYr * 2 < rows.length;
      rows.forEach(function (row, ri) {
        const tr = document.createElement("tr");
        const isHead = ri === 0 && row.every(function (c) { return c.h; });
        if (markYr && !isHead && row[0] && yrRe.test(row[0].x || "")) tr.className = "biao-yr";
        row.forEach(function (c, ci) {
          const cell = document.createElement(c.h || ci === 0 ? "th" : "td");
          if (ci === 0) cell.className = "biao-k";
          else if (!isHead) {
            const plain = (c.x || "").replace(/。$/, "");
            cell.className = /^[一二三四五六七八九十〇]*$/.test(plain) ? "biao-n" : "biao-ev";
          }
          if (c.c) cell.colSpan = c.c;
          if (c.r) cell.rowSpan = c.r;
          (c.x || "").split("\n").forEach(function (line, li) {
            if (li) cell.appendChild(document.createElement("br"));
            // 〖…〗是原表倒书（卷二十二记薨卒、罢免），另排样式。
            line.split(/(〖[^〗]*〗)/).forEach(function (seg) {
              if (!seg) return;
              if (seg.charAt(0) === "〖" && seg.charAt(seg.length - 1) === "〗") {
                const d = document.createElement("span");
                d.className = "biao-dao";
                d.title = "原表倒书";
                d.textContent = seg.slice(1, -1);
                cell.appendChild(d);
              } else cell.appendChild(document.createTextNode(seg));
            });
          });
          tr.appendChild(cell);
        });
        if (isHead) {
          thead = document.createElement("thead");
          thead.appendChild(tr);
        } else tbody.appendChild(tr);
      });
      if (thead) table.appendChild(thead);
      table.appendChild(tbody);
      scroller.replaceChildren(table);
      scroller.scrollLeft = 0;
      Array.prototype.forEach.call(tabs.children, function (b, i) { b.classList.toggle("on", i === k); });
    }
    if (group.length > 1) {
      group.forEach(function (tb, k) {
        const b = document.createElement("button");
        b.type = "button";
        b.textContent = tb.name[font] || ("表" + (k + 1));
        b.addEventListener("click", function () { show(k); });
        tabs.appendChild(b);
      });
      box.appendChild(tabs);
    } else if (group[0].name[font]) {
      const h = document.createElement("h3");
      h.className = "biao-title";
      h.textContent = group[0].name[font];
      box.appendChild(h);
    }
    box.appendChild(hint);
    box.appendChild(scroller);
    show(0);
    body.appendChild(box);
  }

  function renderProseBody(art) {
    const body = document.createElement("div");
    const hasTr = art.paragraphs.some(function (para) {
      return para.sentences.some(function (sent) { return !!(sent.tr || "").trim(); });
    });
    if (!sentenceMode()) {
      body.className = "body prose";
      art.paragraphs.forEach(function (para, pi) {
        appendBiaoAt(body, art, pi);
        const add = addendumStart(art.paragraphs, pi);
        if (add) body.appendChild(addendumBanner(add));
        const p = document.createElement("p");
        p.className = "orig para" + (state.progress.pinyin ? " with-py" : "");
        para.sentences.forEach(function (sent) {
          const tr = (sent.tr || "").trim();
          const unit = document.createElement("span");
          unit.className = "sent-unit";
          appendMarked(unit, sent.tokens, art.id, tr);
          if (tr) appendInlineGloss(unit, tr);
          p.appendChild(unit);
        });
        body.appendChild(p);
      });
      appendBiaoAt(body, art, art.paragraphs.length);
      return body;
    }
    body.className = "body prose sentence";
    if (!hasTr) {
      const banner = document.createElement("p");
      banner.className = "pair-missing";
      banner.textContent = "这一篇还没有逐句译文。下面按句断开，点开字看《说文》。注释在底部。";
      body.appendChild(banner);
    }
    art.paragraphs.forEach(function (para, pi) {
      appendBiaoAt(body, art, pi);
      const add = addendumStart(art.paragraphs, pi);
      if (add) body.appendChild(addendumBanner(add));
      para.sentences.forEach(function (sent, index) {
        const pair = document.createElement("div");
        pair.className = "pair" + (index === para.sentences.length - 1 ? " para-end" : "");
        const orig = document.createElement("p");
        orig.className = "orig" + (state.progress.pinyin ? " with-py" : "");
        appendMarked(orig, sent.tokens, art.id, (sent.tr || "").trim());
        if (sent.grade) {
          const tag = document.createElement("span");
          tag.className = "sent-grade";
          tag.textContent = sent.grade;
          orig.appendChild(tag);
        }
        pair.appendChild(orig);
        if (hasTr) appendSentenceGloss(pair, (sent.tr || "").trim());
        body.appendChild(pair);
      });
    });
    appendBiaoAt(body, art, art.paragraphs.length);
    return body;
  }

  function renderBody(art, mode) {
    const body = document.createElement("div");
    body.className = "body";
    art.paragraphs.forEach(function (para, pi) {
      appendBiaoAt(body, art, pi);
      const add = addendumStart(art.paragraphs, pi);
      if (add) body.appendChild(addendumBanner(add));
      if (mode === "parallel") {
        para.sentences.forEach(function (sent) {
          const pair = document.createElement("div");
          pair.className = "pair";
          const orig = document.createElement("p");
          orig.className = "orig" + (state.progress.pinyin ? " with-py" : "");
          appendTokens(orig, sent.tokens);
          pair.appendChild(orig);
          if (sent.tr) {
            const vern = document.createElement("p");
            vern.className = "vern";
            vern.textContent = sent.tr;
            pair.appendChild(vern);
          }
          body.appendChild(pair);
        });
      } else {
        const p = document.createElement("p");
        p.className = "orig para" + (state.progress.pinyin ? " with-py" : "");
        para.sentences.forEach(function (sent) {
          appendTokens(p, sent.tokens);
        });
        body.appendChild(p);
      }
    });
    appendBiaoAt(body, art, art.paragraphs.length);
    return body;
  }

  function renderLesson(art) {
    const box = document.createElement("div");
    box.className = "lesson";
    if (!art.lesson) {
      const p = document.createElement("p");
      p.className = "banner";
      p.textContent = art.annotated
        ? "译文在每一句下面。点开字，看它在这一句里的意思。"
        : "本篇的系统讲解还没有写入。下面是原文，点开每个字可看《说文》本义。";
      box.appendChild(p);
      return box;
    }
    const lesson = art.lesson;
    addProse(box, "作者与背景", lesson.background);
    addGloss(box, "重点实词", lesson.keyContentWords, function (item) {
      return { term: item.word, reading: item.reading, note: item.note, kind: "实词", word: item.word };
    });
    addGloss(box, "重点虚词", lesson.keyFunctionWords, function (item) {
      return { term: item.word, reading: item.reading, note: item.note, kind: "虚词", word: item.word };
    });
    addGloss(box, "古今异义", lesson.ancientModern, function (item) {
      return { term: item.word, note: item.note, kind: "古今异义", word: item.word };
    });
    addGloss(box, "通假字", lesson.phoneticLoans, function (item) {
      return { term: item.loan ? item.word + " / " + item.loan : item.word, note: item.note, kind: "通假", word: item.word };
    });
    addGloss(box, "词类活用", lesson.flexibleUsage, function (item) {
      return { term: item.word, note: item.note, kind: "活用", word: item.word };
    });
    addGloss(box, "特殊句式", lesson.specialSyntax, function (item) {
      return { term: item.name, note: item.note, kind: "句式", word: item.name };
    });
    addProse(box, "文章主旨", lesson.theme);
    addProse(box, "写作手法", lesson.technique);

    const card = document.createElement("section");
    card.className = "note-card";
    const h2 = document.createElement("h2");
    h2.textContent = "逐句白话";
    card.appendChild(h2);
    const ol = document.createElement("ol");
    ol.className = "sentence-list";
    art.paragraphs.forEach(function (para, pi) {
      const add = addendumStart(art.paragraphs, pi);
      if (add) {
        const li = document.createElement("li");
        li.appendChild(addendumBanner(add));
        ol.appendChild(li);
      }
      para.sentences.forEach(function (sent) {
        if (!sent.tr) return;
        const li = document.createElement("li");
        const orig = document.createElement("div");
        orig.className = "orig compact" + (state.progress.pinyin ? " with-py" : "");
        appendTokens(orig, sent.tokens);
        const vern = document.createElement("div");
        vern.className = "vern";
        vern.textContent = sent.tr;
        li.appendChild(orig);
        li.appendChild(vern);
        ol.appendChild(li);
      });
    });
    card.appendChild(ol);
    box.appendChild(card);
    return box;
  }

  function addProse(box, title, text) {
    const sec = document.createElement("section");
    sec.className = "note-card";
    const h2 = document.createElement("h2");
    h2.textContent = title;
    const p = document.createElement("p");
    p.textContent = text;
    sec.appendChild(h2);
    sec.appendChild(p);
    box.appendChild(sec);
  }

  function addGloss(box, title, items, map) {
    const sec = document.createElement("section");
    sec.className = "note-card";
    const h2 = document.createElement("h2");
    h2.textContent = title;
    const ul = document.createElement("ul");
    ul.className = "gloss-list";
    (items || []).forEach(function (item) {
      const row = map(item);
      const li = document.createElement("li");
      const term = document.createElement("span");
      term.className = "term";
      term.textContent = row.term;
      li.appendChild(term);
      if (row.reading) {
        const reading = document.createElement("span");
        reading.className = "reading";
        reading.textContent = row.reading;
        li.appendChild(reading);
      }
      const note = document.createElement("p");
      note.textContent = row.note;
      li.appendChild(note);
      if (row.kind && row.word) appendGlossCredit(li, row.kind, row.word);
      ul.appendChild(li);
    });
    sec.appendChild(h2);
    sec.appendChild(ul);
    box.appendChild(sec);
  }

  function pagerLink(meta, label) {
    const a = document.createElement("a");
    const small = document.createElement("small");
    small.textContent = label;
    a.appendChild(small);
    a.href = meta ? "#/read/" + meta.id : "#/";
    a.appendChild(document.createTextNode(meta ? meta.title : "返回目录"));
    return a;
  }
