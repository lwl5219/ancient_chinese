  const NO_LINE_START = "，。！？；、：」』）】》〉〕〗､”’";
  const NO_LINE_END = "「『（【《〈〔〖“‘";
  const PUNCT_OPEN = "「『（【《〈〔〖“‘";
  const PUNCT_CLOSE = "」』）】》〉〕〗”’";
  const PUNCT_STOP = "。！？";
  const PUNCT_PAUSE = "，、；：､";

  function classifyPunct(span, text) {
    Array.from(text).forEach(function (ch) {
      if (PUNCT_OPEN.indexOf(ch) >= 0) span.classList.add("punct-open");
      else if (PUNCT_CLOSE.indexOf(ch) >= 0) span.classList.add("punct-close");
      else if (PUNCT_STOP.indexOf(ch) >= 0) span.classList.add("punct-stop");
      else if (PUNCT_PAUSE.indexOf(ch) >= 0) span.classList.add("punct-pause");
    });
  }

  function rubyUnits(orig) {
    const units = [];
    Array.from(orig.children).forEach(function (child) {
      if (!child.classList) return;
      if (child.classList.contains("keep") || child.classList.contains("punct")) {
        units.push(child);
        return;
      }
      if (child.classList.contains("word")) {
        Array.from(child.children).forEach(function (el) {
          if (!el.classList) return;
          if (el.classList.contains("zi") || el.classList.contains("keep") || el.classList.contains("punct")) units.push(el);
        });
      }
    });
    return units;
  }

  function hanziOf(el) {
    if (!el || !el.classList) return 0;
    if (el.classList.contains("zi")) return 1;
    return el.querySelectorAll(".zi").length;
  }

  function hanziSpan(units, start, end) {
    let n = 0;
    for (let i = start; i <= end; i++) n += hanziOf(units[i]);
    return n;
  }

  function lineGroups(units) {
    const lines = [];
    let current = null;
    let bottom = null;
    units.forEach(function (el, index) {
      const rect = el.getBoundingClientRect();
      if (!rect.width && !rect.height) return;
      const y = rect.bottom;
      if (bottom === null || y > bottom + 10) {
        current = [];
        lines.push(current);
        bottom = y;
      } else if (y > bottom) {
        bottom = y;
      }
      current.push(index);
    });
    return lines;
  }

  function shiftOrphan(orig) {
    const units = rubyUnits(orig);
    if (units.length < 4) return false;
    const lines = lineGroups(units);
    if (lines.length < 2) return false;
    const last = lines[lines.length - 1];
    const prev = lines[lines.length - 2];
    const lastHan = hanziSpan(units, last[0], last[last.length - 1]);
    const prevHan = hanziSpan(units, prev[0], prev[prev.length - 1]);
    if (lastHan >= 3 || prevHan < 4) return false;
    const total = prevHan + lastHan;
    let desired = Math.max(3, Math.round(total / 2));
    if (total - desired < 3) desired = total - 3;
    if (desired < 3) return false;
    const need = desired - lastHan;
    if (need < 1) return false;
    let breakAt = last[0];
    let pulled = 0;
    while (breakAt > prev[0] && pulled < need) {
      breakAt -= 1;
      pulled += hanziOf(units[breakAt]);
    }
    if (pulled < 1) return false;
    while (breakAt < last[0] && hanziOf(units[breakAt]) === 0) breakAt += 1;
    if (hanziSpan(units, prev[0], breakAt - 1) < 3) return false;
    const br = document.createElement("br");
    br.className = "balance";
    units[breakAt].before(br);
    return true;
  }

  function balanceOrig(orig) {
    orig.querySelectorAll("br.balance").forEach(function (br) { br.remove(); });
    let guard = 0;
    while (guard < 4 && shiftOrphan(orig)) guard += 1;
  }

  function balanceProse(root) {
    if (!root) return;
    root.querySelectorAll(".body.prose .orig").forEach(balanceOrig);
  }

  let balanceToken = 0;
  function scheduleBalance() {
    const token = ++balanceToken;
    const run = function () {
      if (token !== balanceToken) return;
      if (state.view !== "article") return;
      balanceProse(main);
    };
    const kick = function () { requestAnimationFrame(run); };
    if (document.fonts && document.fonts.status !== "loaded") document.fonts.ready.then(kick);
    else kick();
  }

  function takeEdgeChar(word, edge) {
    if (!word || !word.classList || !word.classList.contains("word")) return null;
    const zi = edge === "last" ? word.lastElementChild : word.firstElementChild;
    if (!zi) return null;
    return zi;
  }

  function bindKinsoku(parent) {
    const puncts = Array.from(parent.querySelectorAll(":scope > .punct"));
    puncts.forEach(function (el) {
      const text = el.textContent || "";
      const chars = Array.from(text);
      const glueLeft = chars.some(function (ch) { return NO_LINE_START.indexOf(ch) >= 0; });
      const glueRight = chars.some(function (ch) { return NO_LINE_END.indexOf(ch) >= 0; });
      if (!glueLeft && !glueRight) return;
      const prev = el.previousElementSibling;
      const next = el.nextElementSibling;
      const left = glueLeft ? takeEdgeChar(prev, "last") : null;
      const right = glueRight ? takeEdgeChar(next, "first") : null;
      if (!left && !right) return;
      const keep = document.createElement("span");
      keep.className = "keep";
      if (left) {
        left.replaceWith(keep);
        keep.appendChild(left);
        if (prev && prev.classList.contains("word") && !prev.childElementCount) prev.remove();
      } else {
        el.replaceWith(keep);
      }
      if (!keep.contains(el)) keep.appendChild(el);
      if (right) {
        keep.appendChild(right);
        if (next && next.classList.contains("word") && !next.childElementCount) next.remove();
      }
    });
  }

  function appendTokens(parent, tokens) {
    tokens.forEach(function (tok) {
      if (tok.punct) {
        const span = document.createElement("span");
        span.className = "punct";
        const text = state.progress.font === "t" ? tok.t : (tok.s || tok.t);
        span.textContent = text;
        classifyPunct(span, text);
        parent.appendChild(span);
        return;
      }
      const word = document.createElement("span");
      word.className = "word";
      const chars = Array.from(tok.t);
      const shown = Array.from(fontOf(tok));
      const glyphs = shown.length ? shown : chars;
      const reading = readingOf(tok);
      const aligned = glyphs.length === chars.length && reading.parts.length === chars.length;
      glyphs.forEach(function (glyph, index) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "zi";
        const simpChars = Array.from(tok.s || tok.t || "");
        btn.dataset.han = simpChars[index] || glyph;
        const syllable = aligned ? reading.parts[index] : "";
        if (state.progress.pinyin && syllable) {
          const ruby = document.createElement("i");
          ruby.className = "py-ruby";
          ruby.textContent = syllable;
          btn.appendChild(ruby);
          // 字格按拼音宽度撑开，长音节不再和邻字的拼音挤在一起。
          btn.dataset.py = syllable;
        }
        btn.appendChild(document.createTextNode(glyph));
        btn.addEventListener("click", function () {
          if (Date.now() - lastSwipeAt < 450) return;
          openPopup(tok, aligned ? index : Math.min(index, chars.length - 1), btn);
        });
        word.appendChild(btn);
      });
      parent.appendChild(word);
    });
    bindKinsoku(parent);
  }
