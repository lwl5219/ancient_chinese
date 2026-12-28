  function openPopup(tok, index, anchor) {
    closeFamous();
    if (!state.dict) optionalData("dict").then(function (dict) {
      if (!dict) state.dict = {};
      refreshPopup();
    });
    if (!state.readingPolicy) optionalData("readingPolicy", "reading-policy").then(function (policy) {
      if (policy) refreshPopup();
    });
    loadAudioManifest().catch(function () {});
    state.popupTok = { tok: tok, index: index, anchor: anchor };
    document.querySelectorAll(".zi.on, .tz.on").forEach(function (el) { el.classList.remove("on"); });
    if (anchor) anchor.classList.add("on");
    const trad = Array.from(tok.t);
    const shown = shownChars(tok);
    const focus = trad[index] || trad[0];
    const focusShown = shown[index] || shown[0] || focus;
    const entry = lookup(focus) || {};
    const reading = readingOf(tok);
    const syllable = reading.parts[index] || reading.parts[0] || "";
    const dictPy = entry.pending ? "" : normalizePy(entry.py);
    popup.hidden = false;
    scrim.hidden = false;
    popup.innerHTML = "";

    const head = document.createElement("header");
    const titles = document.createElement("div");
    const h3 = document.createElement("h3");
    h3.id = "popup-title";
    h3.textContent = focusShown;
    const speak = document.createElement("button");
    speak.type = "button";
    speak.className = "speak";
    speak.setAttribute("aria-label", syllable ? "朗读 " + syllable : "没有读音");
    speak.innerHTML = "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M4 9.5v5h3.2L12 19V5L7.2 9.5H4z\"/><path d=\"M15.2 9.2a3.6 3.6 0 010 5.6\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\"/><path d=\"M17.4 7a6.2 6.2 0 010 10\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\"/></svg>";
    const missingAudio = !!state.audioManifest && !audioPath(syllable);
    speak.disabled = !syllable || missingAudio;
    speak.title = !syllable ? "没有读音" : missingAudio ? "这个读音暂无录音" : "朗读 " + syllable;
    speak.setAttribute("aria-label", speak.title);
    speak.addEventListener("click", function (event) {
      event.stopPropagation();
      playSyllable(syllable);
    });
    const nameRow = document.createElement("div");
    nameRow.className = "char-name";
    nameRow.appendChild(h3);
    nameRow.appendChild(speak);
    const pyEl = document.createElement("p");
    pyEl.className = "py";
    if (syllable) pyEl.textContent = syllable;
    else if (entry.pending) pyEl.textContent = "读音载入中";
    else pyEl.textContent = "读音未收";
    if (syllable && missingAudio) pyEl.textContent += " · 暂无录音";
    titles.appendChild(nameRow);
    titles.appendChild(pyEl);
    const close = document.createElement("button");
    close.type = "button";
    close.className = "close-x";
    close.textContent = "×";
    close.setAttribute("aria-label", "关闭");
    close.addEventListener("click", closePopup);
    head.appendChild(titles);
    head.appendChild(close);
    popup.appendChild(head);
    const pieceId = state.article ? state.article.id : (state.piece && state.kind ? state.kind + ":" + state.piece.id : "");
    if (focusShown || focus) trackAccount({ type: "char_lookup", pieceId: pieceId, payload: { ch: String(focusShown || focus).slice(0, 4) } });

    if (trad.length > 1) {
      const wordLine = document.createElement("p");
      wordLine.className = "word-py";
      const lab = document.createElement("span");
      lab.textContent = "词";
      const name = document.createElement("b");
      name.textContent = state.progress.font === "t" ? tok.t : (tok.s || tok.t);
      const wp = document.createElement("i");
      wp.textContent = reading.text || "读音未收";
      wordLine.appendChild(lab);
      wordLine.appendChild(name);
      wordLine.appendChild(wp);
      popup.appendChild(wordLine);

      const row = document.createElement("div");
      row.className = "syl-row";
      trad.forEach(function (ch, i) {
        const chip = document.createElement("button");
        chip.type = "button";
        chip.className = "syl" + (i === index ? " on" : "");
        const glyph = document.createElement("b");
        glyph.textContent = shown[i] || ch;
        const syl = document.createElement("i");
        syl.textContent = reading.parts[i] || "·";
        chip.appendChild(glyph);
        chip.appendChild(syl);
        chip.addEventListener("click", function (event) {
          event.stopPropagation();
          openPopup(tok, i, anchor);
        });
        row.appendChild(chip);
      });
      popup.appendChild(row);
    }

    const tags = document.createElement("div");
    tags.className = "tags";
    if (reading.source === "sentence") tags.appendChild(tag("本句读音", "accent"));
    else if (reading.source === "title") tags.appendChild(tag("题中读音", "accent"));
    else tags.appendChild(tag("今读参考", ""));
    if (focusShown !== focus) tags.appendChild(tag(focus, ""));
    if (tok.pos) tags.appendChild(tag(tok.pos, ""));
    if (tok.extra) tags.appendChild(tag(tok.extra, "accent"));
    popup.appendChild(tags);

    const sense = document.createElement("section");
    sense.className = "pop-sec";
    const senseLabel = document.createElement("p");
    senseLabel.className = "pop-label";
    senseLabel.textContent = tok.titleText ? "标题" : "本句";
    const ctx = document.createElement("p");
    ctx.className = "ctx";
    if (tok.ctx) ctx.textContent = tok.ctx;
    else if (tok.titleText) ctx.textContent = "「" + tok.titleText + "」" + (syllable ? "里读 " + syllable + "，按题意标注。" : "。") + "标题不做逐字释义，下面是《说文》本义。";
    else ctx.textContent = "这一篇还没有逐句审定的义项。下面的《说文》本义用来帮助判断，不等于已经核定的句中义。";
    sense.appendChild(senseLabel);
    sense.appendChild(ctx);
    popup.appendChild(sense);

    const dictSec = document.createElement("section");
    dictSec.className = "pop-sec";
    const dictLabel = document.createElement("p");
    dictLabel.className = "pop-label";
    dictLabel.textContent = "说文";
    dictSec.appendChild(dictLabel);
    const block = document.createElement("div");
    block.className = "char-block focus";
    const h4 = document.createElement("h4");
    h4.textContent = focusShown + (focusShown !== focus ? "（" + focus + "）" : "");
    const sub = document.createElement("p");
    sub.className = "sub";
    const bits = [];
    if (dictPy && !samePy(dictPy, syllable)) bits.push("常用 " + dictPy);
    const swPy = entry.pending ? "" : normalizePy(entry.pySw);
    if (swPy && !samePy(swPy, syllable) && !samePy(swPy, dictPy)) bits.push("说文 " + swPy);
    if (entry.fanqie) bits.push("反切 " + entry.fanqie);
    sub.textContent = bits.join(" · ");
    const ben = document.createElement("p");
    const benText = state.progress.font === "t" ? (entry.ben || "") : (entry.benS || entry.ben || "");
    if (entry.pending) ben.textContent = "字典正在载入。";
    else if (!benText) ben.textContent = "《说文解字》未收此字。";
    else ben.textContent = benText;
    block.appendChild(h4);
    if (bits.length) block.appendChild(sub);
    block.appendChild(ben);
    const note = readingNote(focus);
    if (note && note.status === "review") {
      const flag = document.createElement("p");
      flag.className = "reading-flag";
      flag.textContent = "待复核：汉典文言缓存列了 " + (note.han || []).join("、") + "，说文音 " + (note.shuowen || "") + " 不在其中。这一处仍用现在的读音。";
      block.appendChild(flag);
    }
    dictSec.appendChild(block);
    popup.appendChild(dictSec);
    const famousNode = anchor && anchor.closest(".famous-phrase");
    const famous = famousNode && famousNode._famous;
    if (famous && famous.hit) {
      const jump = document.createElement("button");
      jump.type = "button";
      jump.className = "famous-jump";
      jump.textContent = "名句 · 赏析 ›";
      jump.addEventListener("click", function (event) {
        event.preventDefault();
        event.stopPropagation();
        openLineCard(famous.hit, famous.translation || "");
      });
      popup.insertBefore(jump, popup.firstChild);
    }
    placePopup(anchor);
  }

  function tag(text, kind) {
    const span = document.createElement("span");
    span.className = "tag" + (kind ? " " + kind : "");
    span.textContent = text;
    return span;
  }

  function placePopup(anchor) {
    if (!anchor || window.matchMedia("(max-width: 860px)").matches) {
      popup.style.left = "0";
      popup.style.top = "auto";
      return;
    }
    const rect = anchor.getBoundingClientRect();
    const width = popup.offsetWidth;
    const height = popup.offsetHeight;
    let left = rect.left;
    let top = rect.bottom + 8;
    if (left + width > window.innerWidth - 16) left = window.innerWidth - width - 16;
    if (left < 16) left = 16;
    if (top + height > window.innerHeight - 16) top = Math.max(16, rect.top - height - 8);
    popup.style.left = left + "px";
    popup.style.top = top + "px";
  }

  function closePopup() {
    popup.hidden = true;
    scrim.hidden = true;
    popup.innerHTML = "";
    state.popupTok = null;
    closeFamous();
    document.querySelectorAll(".zi.on, .tz.on").forEach(function (el) { el.classList.remove("on"); });
  }

  scrim.addEventListener("click", closePopup);
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") closePopup();
  });
  document.addEventListener("click", function (event) {
    if (popup.hidden) return;
    if (popup.contains(event.target)) return;
    if (scrim.contains(event.target)) return;
    if (event.target.closest && event.target.closest(".zi, .word button")) return;
    closePopup();
  });
