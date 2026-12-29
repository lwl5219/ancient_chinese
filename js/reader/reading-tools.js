  function sentenceMode() {
    return !!state.progress.sentence;
  }

  function syncReadTools(mode) {
    const bar = document.getElementById("read-tools");
    if (!bar) return;
    const show = mode === "article" || mode === "piece";
    bar.hidden = !show;
    bar.classList.toggle("for-article", mode === "article");
    bar.classList.toggle("for-piece", mode === "piece");
    document.querySelector(".top").classList.toggle("has-tools", show);
    if (!show) return;
    const py = document.getElementById("tool-py");
    py.classList.toggle("on", !!state.progress.pinyin);
    py.setAttribute("aria-pressed", state.progress.pinyin ? "true" : "false");
    const fontBtn = document.getElementById("tool-font");
    const trad = state.progress.font === "t";
    fontBtn.classList.toggle("on", trad);
    fontBtn.setAttribute("aria-pressed", trad ? "true" : "false");
    bar.querySelectorAll(".tool-seg button").forEach(function (btn) {
      const on = (btn.dataset.mode === "sentence") === sentenceMode();
      btn.classList.toggle("on", on);
      btn.setAttribute("aria-pressed", on ? "true" : "false");
    });
  }

  function eventElement(event) {
    const target = event.target;
    if (!target) return null;
    return target.nodeType === 1 ? target : target.parentElement;
  }

  function setSentenceGloss(unit, open) {
    unit.classList.toggle("gloss-open", open);
    const gloss = unit.querySelector(".sent-gloss");
    if (gloss) gloss.hidden = !open;
    unit.querySelectorAll(".sent-tap").forEach(function (stop) {
      stop.setAttribute("aria-expanded", open ? "true" : "false");
      stop.setAttribute("aria-label", open ? "收起这一句译文" : "展开这一句译文");
    });
  }

  function toggleSentenceGloss(unit) {
    if (Date.now() - lastSwipeAt < 450) return;
    const sel = window.getSelection && window.getSelection();
    if (sel && !sel.isCollapsed && unit.contains(sel.anchorNode)) return;
    const open = !unit.classList.contains("gloss-open");
    const scope = unit.closest(".body") || unit.parentElement;
    if (scope) {
      scope.querySelectorAll(".sent-unit.gloss-open").forEach(function (other) {
        if (other !== unit) setSentenceGloss(other, false);
      });
    }
    setSentenceGloss(unit, open);
    if (open) {
      const gloss = unit.querySelector(".sent-gloss");
      if (gloss && gloss.scrollIntoView) gloss.scrollIntoView({ block: "nearest" });
    }
  }

  function appendInlineGloss(unit, translation) {
    const gloss = document.createElement("span");
    gloss.className = "sent-gloss";
    gloss.hidden = true;
    const lab = document.createElement("i");
    lab.textContent = "译文";
    gloss.appendChild(lab);
    gloss.appendChild(document.createTextNode(translation));
    unit.appendChild(gloss);
    unit.querySelectorAll(".punct-stop").forEach(function (stop) {
      stop.classList.add("sent-tap");
      stop.setAttribute("role", "button");
      stop.tabIndex = 0;
      stop.setAttribute("aria-expanded", "false");
      stop.setAttribute("aria-label", "展开这一句译文");
      stop.addEventListener("keydown", function (event) {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        toggleSentenceGloss(unit);
      });
    });
    unit.addEventListener("click", function (event) {
      const el = eventElement(event);
      if (el && el.closest(".zi, .famous-mark, a")) return;
      toggleSentenceGloss(unit);
    });
  }

  function appendSentenceGloss(pair, translation) {
    if (translation) {
      const vern = document.createElement("p");
      vern.className = "vern";
      const lab = document.createElement("i");
      lab.textContent = "译文";
      vern.appendChild(lab);
      vern.appendChild(document.createTextNode(translation));
      pair.appendChild(vern);
      return;
    }
    const missing = document.createElement("p");
    missing.className = "pair-missing";
    missing.textContent = "这一句还没有译文。";
    pair.appendChild(missing);
  }

  function pieceMeta() {
    return state.notes && state.notes.meta;
  }

  function fillVersePanel(panel, tab) {
    panel.replaceChildren();
    const meta = pieceMeta();
    const author = meta && authorRecord(meta.author);
    if (!meta) {
      panel.textContent = "这一首的注释还没有写好。";
      return;
    }
    if (tab === "vernacular") {
      meta.vernacular.forEach(function (line) {
        const p = document.createElement("p");
        p.className = "sheet-line";
        p.textContent = bi(line);
        panel.appendChild(p);
      });
      return;
    }
    if (tab === "notes") {
      const list = document.createElement("ul");
      list.className = "sheet-notes";
      meta.notes.forEach(function (item) {
        const li = document.createElement("li");
        const term = document.createElement("b");
        term.textContent = bi(item.term);
        li.appendChild(term);
        li.appendChild(document.createTextNode(bi(item.gloss)));
        list.appendChild(li);
      });
      panel.appendChild(list);
      return;
    }
    if (tab === "author" && author) {
      const h = document.createElement("h2");
      h.textContent = state.progress.font === "t" ? state.piece.author.t : state.piece.author.s;
      const sub = document.createElement("p");
      sub.className = "sheet-sub";
      sub.textContent = [bi(author.era), author.years, bi(author.card)].filter(Boolean).join(" · ");
      const bio = document.createElement("p");
      bio.textContent = bi(author.bio);
      panel.appendChild(h);
      panel.appendChild(sub);
      panel.appendChild(bio);
      appendProvenance(panel, state.piece.id);
      return;
    }
    const p = document.createElement("p");
    p.textContent = bi(tab === "analysis" ? meta.analysis : meta.background);
    panel.appendChild(p);
    if (meta.review) {
      const flag = document.createElement("p");
      flag.className = "reading-flag";
      flag.textContent = "这一首里有拿不准的字句，已标待复核。";
      panel.appendChild(flag);
    }
    if (tab === "background") {
      const credit = document.createElement("p");
      credit.className = "sheet-credit";
      credit.textContent = bi(state.credits && state.credits.credit);
      panel.appendChild(credit);
      appendProvenance(panel, state.piece.id);
    }
  }

  function refreshReading() {
    if (state.view === "article") renderArticle(true);
    else renderPiece(true);
  }

  function readingTabs() {
    if (state.view !== "article") return VERSE_TABS;
    return VERSE_TABS.filter(function (item) { return item[0] !== "vernacular"; });
  }

  function appendReadingBar(wrap) {
    const bar = document.createElement("nav");
    bar.className = "verse-bar";
    bar.setAttribute("aria-label", "注释和赏析");
    readingTabs().forEach(function (item) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = item[1];
      btn.classList.toggle("on", state.verseTab === item[0]);
      btn.addEventListener("click", function () {
        state.verseTab = state.verseTab === item[0] ? "" : item[0];
        refreshReading();
      });
      bar.appendChild(btn);
    });
    wrap.appendChild(bar);
    const panel = document.createElement("section");
    panel.className = "verse-panel";
    panel.hidden = !state.verseTab;
    if (state.verseTab) {
      if (state.view === "article") fillArticlePanel(panel, state.verseTab);
      else fillVersePanel(panel, state.verseTab);
    }
    wrap.appendChild(panel);
  }

  function sheetP(text) {
    const p = document.createElement("p");
    p.textContent = text;
    return p;
  }

  function appendSourceReference(parent, label, value) {
    let url;
    try {
      if (typeof value === "string" && !/[\u0000-\u0020\u007f]/.test(value)) {
        const parsed = new URL(value);
        if ((parsed.protocol === "http:" || parsed.protocol === "https:") && !parsed.username && !parsed.password) url = parsed.href;
      }
    } catch (_) { /* Invalid or non-web sources remain readable as plain text. */ }
    if (!url) {
      parent.appendChild(document.createTextNode(label || ""));
      return;
    }
    const a = document.createElement("a");
    a.href = url;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.textContent = label;
    parent.appendChild(a);
  }

  function appendSourceLine(parent, id) {
    const src = state.provenance && state.provenance.pieces && state.provenance.pieces[id];
    if (!src || !src.edition) return;
    const p = document.createElement("p");
    p.className = "source-line";
    p.appendChild(document.createTextNode("出处 "));
    appendSourceReference(p, src.edition, src.url);
    parent.appendChild(p);
  }

  function appendProvenance(panel, id) {
    const src = state.view === "piece" && state.piece && state.piece.id === id
      ? state.notes && state.notes.source
      : state.provenance && state.provenance.pieces && state.provenance.pieces[id];
    if (!src) return;
    const p = document.createElement("p");
    p.className = "sheet-credit";
    const b = document.createElement("b");
    b.textContent = "出处 ";
    p.appendChild(b);
    appendSourceReference(p, src.edition, src.url);
    if (src.note) p.appendChild(document.createTextNode(" " + src.note));
    panel.appendChild(p);
    const tr = src.translation;
    if (!tr) return;
    const q = document.createElement("p");
    q.className = "sheet-credit";
    const label = document.createElement("b");
    label.textContent = "译文参考 ";
    q.appendChild(label);
    q.appendChild(document.createTextNode(tr.edition + (tr.status ? "。" + tr.status + "。" : "")));
    panel.appendChild(q);
  }

  function readingNote(ch) {
    const chars = state.readingPolicy && state.readingPolicy.chars;
    return chars ? chars[ch] : null;
  }

  function glossCredit(kind, word) {
    const pieces = state.glossSources && state.glossSources.pieces;
    const art = state.article;
    if (!pieces || !art) return null;
    const piece = pieces[art.id];
    return piece ? piece[kind + "|" + word] : null;
  }

  function appendGlossCredit(parent, kind, word) {
    const src = glossCredit(kind, word);
    if (!src) return;
    const p = document.createElement("p");
    p.className = "gloss-source";
    p.appendChild(document.createTextNode("出处 "));
    appendSourceReference(p, src.source, src.url);
    parent.appendChild(p);
  }

  function sheetH(text) {
    const h = document.createElement("h3");
    h.textContent = text;
    return h;
  }

  function addSheetNotes(panel, title, items) {
    if (!items || !items.length) return false;
    panel.appendChild(sheetH(title));
    const list = document.createElement("ul");
    list.className = "sheet-notes";
    items.forEach(function (item) {
      const li = document.createElement("li");
      const term = document.createElement("b");
      term.textContent = item.term;
      li.appendChild(term);
      li.appendChild(document.createTextNode(item.gloss));
      if (item.kind && item.word) appendGlossCredit(li, item.kind, item.word);
      list.appendChild(li);
    });
    panel.appendChild(list);
    return true;
  }

  function proseAuthor(art) {
    const known = state.proseAuthors && state.proseAuthors[art.author];
    return {
      name: known && known.name ? bi(known.name) : art.author,
      years: known && known.years ? known.years : "",
      card: known ? bi(known.card) : "",
      bio: known ? bi(known.bio) : "",
    };
  }

  function fillArticlePanel(panel, tab) {
    panel.replaceChildren();
    const art = state.article;
    const font = state.progress.font;
    const book = font === "t" ? art.book.t : art.book.s;
    const head = font === "t" ? art.sourceHead.t : art.sourceHead.s;
    const info = proseAuthor(art);
    const lesson = art.lesson;
    if (tab === "vernacular") {
      let any = false;
      art.paragraphs.forEach(function (para, pi) {
        const text = para.sentences.map(function (sent) { return sent.tr || ""; }).join("");
        if (!text) return;
        const add = addendumStart(art.paragraphs, pi);
        if (add) panel.appendChild(addendumBanner(add));
        any = true;
        panel.appendChild(sheetP(text));
      });
      if (!any) panel.appendChild(sheetP("这一篇还没有逐句白话。可以先读原文，点开字看《说文》。"));
      return;
    }
    if (tab === "notes") {
      let any = false;
      if (lesson) {
        any = addSheetNotes(panel, "实词", (lesson.keyContentWords || []).map(function (item) {
          return { term: item.word, gloss: (item.reading ? item.reading + "　" : "") + item.note, kind: "实词", word: item.word };
        })) || any;
        any = addSheetNotes(panel, "虚词", (lesson.keyFunctionWords || []).map(function (item) {
          return { term: item.word, gloss: (item.reading ? item.reading + "　" : "") + item.note, kind: "虚词", word: item.word };
        })) || any;
        any = addSheetNotes(panel, "古今异义", (lesson.ancientModern || []).map(function (item) {
          return { term: item.word, gloss: item.note, kind: "古今异义", word: item.word };
        })) || any;
        any = addSheetNotes(panel, "通假", (lesson.phoneticLoans || []).map(function (item) {
          const term = item.loan ? item.word + " / " + item.loan : item.word;
          const gloss = (item.reading ? item.reading + "　" : "") + item.note;
          return { term: term, gloss: gloss, kind: "通假", word: item.word };
        })) || any;
        any = addSheetNotes(panel, "活用", (lesson.flexibleUsage || []).map(function (item) {
          return { term: item.word, gloss: item.note, kind: "活用", word: item.word };
        })) || any;
        any = addSheetNotes(panel, "句式", (lesson.specialSyntax || []).map(function (item) {
          return { term: item.name, gloss: item.note, kind: "句式", word: item.name };
        })) || any;
      }
      if (!any) panel.appendChild(sheetP("这一篇还没有逐句注释。点开字，看《说文》本义，不等于已经核定的句中义。"));
      return;
    }
    if (tab === "author") {
      const h = document.createElement("h2");
      h.textContent = info.name;
      const sub = document.createElement("p");
      sub.className = "sheet-sub";
      sub.textContent = [info.years, book, head].filter(Boolean).join(" · ");
      panel.appendChild(h);
      if (sub.textContent) panel.appendChild(sub);
      panel.appendChild(sheetP(info.bio || ("选本题「" + art.author + "」。")));
      appendProvenance(panel, art.id);
      return;
    }
    if (tab === "background") {
      if (lesson && lesson.background) panel.appendChild(sheetP(lesson.background));
      else panel.appendChild(sheetP("本篇选自《" + book + "》·" + head + "。《古文观止》题" + info.name + "。"));
      appendProvenance(panel, art.id);
      return;
    }
    if (lesson && lesson.theme) panel.appendChild(sheetP(lesson.theme));
    if (lesson && lesson.technique) panel.appendChild(sheetP(lesson.technique));
    const comment = bi(art.classicComment);
    if (comment) {
      panel.appendChild(sheetH("选本评点"));
      panel.appendChild(sheetP(comment));
    }
    const credit = document.createElement("p");
    credit.className = "sheet-credit";
    if (isShijiId(art.id)) {
      credit.textContent = "白话、注释和赏析是本书编写的。正文用维基文库《史记》本文和太史公曰，不收三家注和索隐述赞。部分多音字按句中意思标读音。";
    } else if (isZztjId(art.id)) {
      credit.textContent = "白话、注释和赏析是本书编写的。正文用司马光《资治通鉴》周纪、秦纪（卷一至卷八）。标明增补或移入的段落没有收。";
    } else if (isRenjianId(art.id)) {
      credit.textContent = "白话、注释和赏析是本书编写的。正文用王国维《人间词话》一九〇八年至一九〇九年《国粹学报》已刊六十四则。";
    } else if (isDaodeId(art.id)) {
      credit.textContent = "白话和逐字注是本书编写的。正文用王弼注所依的华亭张氏本，简体按通行归并。校释参考中华书局楼宇烈《老子道德经注校释》和陈鼓应《老子注译及评介》，没有逐句抄录。";
    } else if (isLunyuId(art.id)) {
      credit.textContent = "白话和逐字注是本书编写的。正文用维基文库《论语》主文。译注参考中华书局杨伯峻《论语译注》，没有逐句抄录。";
    } else {
      credit.textContent = lesson
        ? "主旨、手法和白话是本书编写的。选本评点是《古文观止》所附的旧评，不是现代赏析网站的原文。"
        : "选本评点是《古文观止》所附的旧评，不是现代赏析网站的原文。";
    }
    panel.appendChild(credit);
  }
